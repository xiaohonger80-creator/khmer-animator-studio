"""Lightweight Python Desktop App wrapper for Khmer Animator AI Studio.

Reuses the exact same Web UI (`public/`) and backend (`server.js` / `cluster-server.js`)
with zero feature drift, hardware-adaptive scaling via `psutil`, single-instance lock,
free loopback port fallback, Edge WebView2 (`pywebview`) / Chrome `--app=` window,
optional System Tray (`pystray`), and GitHub Releases update checking.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import certifi
import httpx
import psutil

GITHUB_OWNER = "xiaohonger80-creator"
GITHUB_REPO = "khmer-animator-studio"
RELEASES_API_URL = f"https://api.github.com/repos/{GITHUB_OWNER}/{GITHUB_REPO}/releases/latest"
RELEASES_PAGE_URL = f"https://github.com/{GITHUB_OWNER}/{GITHUB_REPO}/releases/latest"
MAIN_PACKAGE_URL = f"https://raw.githubusercontent.com/{GITHUB_OWNER}/{GITHUB_REPO}/main/package.json"


class _NullStream:
    """Safe stream replacement for PyInstaller console=False / pythonw.exe (Windows nul reports isatty()==True)."""

    encoding = "utf-8"
    errors = "replace"

    def write(self, data: str) -> int:
        return len(data) if data else 0

    def writelines(self, lines: Any) -> None:
        pass

    def flush(self) -> None:
        pass

    def isatty(self) -> bool:
        return False

    def reconfigure(self, **_kwargs: Any) -> None:
        pass


def ensure_safe_stdio() -> None:
    if sys.stdout is None:
        sys.stdout = _NullStream()  # type: ignore[assignment]
    if sys.stderr is None:
        sys.stderr = _NullStream()  # type: ignore[assignment]
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def is_frozen() -> bool:
    return bool(getattr(sys, "frozen", False))


def apply_staged_update(data_dir: Path) -> None:
    """Atomically activate a downloaded in-place app-server update before backend starts."""
    ready_file = data_dir / "staged-ready.json"
    staged_dir = data_dir / "staged-app-server"
    override_dir = data_dir / "app-server-override"
    prev_dir = data_dir / "app-server-prev"
    if not ready_file.is_file() or not (staged_dir / "server.js").is_file() or not (staged_dir / "public" / "index.html").is_file():
        return
    try:
        if prev_dir.exists():
            shutil.rmtree(prev_dir, ignore_errors=True)
        if override_dir.exists():
            override_dir.rename(prev_dir)
        staged_dir.rename(override_dir)
        ready_file.unlink(missing_ok=True)
    except Exception:
        # Roll back gracefully if rename failed
        if not override_dir.exists() and prev_dir.exists():
            try:
                prev_dir.rename(override_dir)
            except Exception:
                pass


def get_app_root() -> Path:
    """Resolve the khmer-animator-studio root directory (dev, packaged --onedir, or newer staged override)."""
    env_root = os.environ.get("KAS_APP_ROOT", "").strip()
    if env_root:
        return Path(env_root).resolve()
    if is_frozen():
        exe_dir = Path(sys.executable).resolve().parent
        bundled: Path | None = None
        for candidate in (exe_dir / "app-server", exe_dir / "_internal" / "app-server", exe_dir.parent):
            if (candidate / "server.js").is_file():
                bundled = candidate.resolve()
                break
        override_dir = get_data_dir() / "app-server-override"
        if (override_dir / "server.js").is_file() and (override_dir / "public" / "index.html").is_file():
            try:
                bundled_ver = read_app_version(bundled) if bundled else "0.0.0"
                override_ver = read_app_version(override_dir)
                if parse_semver(override_ver) >= parse_semver(bundled_ver):
                    return override_dir.resolve()
            except Exception:
                pass
        return bundled if bundled is not None else exe_dir
    return Path(__file__).resolve().parent.parent


def get_data_dir() -> Path:
    override = os.environ.get("KAS_DATA_DIR", "").strip()
    if override:
        p = Path(override).expanduser().resolve()
    elif sys.platform == "win32":
        lad = os.environ.get("LOCALAPPDATA") or os.environ.get("APPDATA")
        p = (Path(lad) / "KhmerAnimatorStudio").resolve() if lad else (Path.home() / "KhmerAnimatorStudio")
    else:
        xdg = os.environ.get("XDG_DATA_HOME", "").strip()
        p = (Path(xdg) / "khmer-animator-studio").resolve() if xdg else (Path.home() / ".local" / "share" / "khmer-animator-studio")
    p.mkdir(parents=True, exist_ok=True)
    return p


def read_app_version(app_root: Path) -> str:
    pkg = app_root / "package.json"
    if pkg.is_file():
        try:
            data = json.loads(pkg.read_text(encoding="utf-8"))
            ver = str(data.get("version") or "").strip()
            if ver:
                return ver
        except Exception:
            pass
    return "0.0.0"


def parse_semver(version: str) -> tuple[int, int, int]:
    cleaned = str(version or "0.0.0").strip().lstrip("vV").split("-", 1)[0].split("+", 1)[0]
    parts = cleaned.split(".")
    nums: list[int] = []
    for i in range(3):
        try:
            nums.append(int(parts[i]) if i < len(parts) else 0)
        except ValueError:
            nums.append(0)
    return nums[0], nums[1], nums[2]


@dataclass(frozen=True)
class HardwareProfile:
    active: str
    ram_total_gb: float
    cpu_cores: int
    use_cluster: bool
    web_concurrency: int
    job_worker_concurrency: int
    tts_concurrency: int
    tts_mem_cache_mb: int
    static_cache_mb: int


def detect_hardware_profile(requested: str = "auto") -> HardwareProfile:
    ram_gb = round(psutil.virtual_memory().total / (1024**3), 2)
    cores = os.cpu_count() or 1
    req = requested.strip().lower()
    if req in ("low", "balanced", "high"):
        active = req
    elif ram_gb <= 8.5 or cores <= 4:
        active = "low"
    elif ram_gb >= 15.5 and cores >= 8:
        active = "high"
    else:
        active = "balanced"

    if active == "low":
        return HardwareProfile(active, ram_gb, cores, False, 1, 2, 4, 24, 32)
    if active == "high":
        return HardwareProfile(active, ram_gb, cores, True, min(cores, 8), 12, 16, 64, 128)
    return HardwareProfile(active, ram_gb, cores, True, min(cores, 4), 6, 8, 48, 64)


def find_free_loopback_port(preferred: int = 4173) -> int:
    for candidate in (preferred, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                sock.bind(("127.0.0.1", candidate))
                return int(sock.getsockname()[1])
            except OSError:
                continue
    raise RuntimeError("No free loopback port available on 127.0.0.1")


def find_node_binary(app_root: Path) -> str | None:
    candidates = [app_root.parent / "node" / ("node.exe" if sys.platform == "win32" else "node")]
    if is_frozen():
        candidates.append(Path(sys.executable).resolve().parent / "node" / ("node.exe" if sys.platform == "win32" else "node"))
    for bundled in candidates:
        if bundled.is_file():
            return str(bundled)
    found = shutil.which("node")
    if found:
        return found
    if sys.platform == "win32":
        for candidate in (
            r"C:\Program Files\nodejs\node.exe",
            r"C:\Program Files (x86)\nodejs\node.exe",
        ):
            if Path(candidate).is_file():
                return candidate
    return None


class SingleInstanceLock:
    def __init__(self, lock_path: Path) -> None:
        self.lock_path = lock_path
        self._fh: Any = None

    def acquire(self) -> bool:
        self.lock_path.parent.mkdir(parents=True, exist_ok=True)
        fh = self.lock_path.open("a+b")
        try:
            if sys.platform == "win32":
                import msvcrt

                fh.seek(0)
                fh.write(b"1")
                fh.flush()
                fh.seek(0)
                msvcrt.locking(fh.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl

                fcntl.flock(fh.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            self._fh = fh
            return True
        except OSError:
            fh.close()
            return False

    def release(self) -> None:
        if self._fh is None:
            return
        try:
            if sys.platform == "win32":
                import msvcrt

                self._fh.seek(0)
                msvcrt.locking(self._fh.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                import fcntl

                fcntl.flock(self._fh.fileno(), fcntl.LOCK_UN)
        except OSError:
            pass
        finally:
            self._fh.close()
            self._fh = None


def verify_sha256(file_path: Path, expected_hex: str) -> bool:
    expected = expected_hex.strip().lower()
    if len(expected) != 64:
        return False
    digest = hashlib.sha256()
    with file_path.open("rb") as fh:
        while True:
            chunk = fh.read(1024 * 1024)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest().lower() == expected


def check_github_updates(current_version: str) -> dict[str, Any]:
    headers = {
        "User-Agent": f"KhmerAnimatorStudio-Python/{current_version}",
        "Accept": "application/vnd.github+json",
    }
    try:
        with httpx.Client(timeout=8.0, follow_redirects=True) as client:
            resp = client.get(RELEASES_API_URL, headers=headers)
            resp.raise_for_status()
            rel = resp.json()
    except Exception as exc:
        # Fallback to GitHub main/package.json when no Release artifact is published yet (e.g. HTTP 404).
        try:
            with httpx.Client(timeout=8.0, follow_redirects=True) as client:
                pkg_resp = client.get(f"{MAIN_PACKAGE_URL}?t={int(time.time())}", headers=headers)
                pkg_resp.raise_for_status()
                pkg = pkg_resp.json()
            latest_ver = str(pkg.get("version") or "").strip().lstrip("vV")
            return {
                "ok": True,
                "source": "github-main",
                "currentVersion": current_version,
                "latestVersion": latest_ver or current_version,
                "updateAvailable": bool(latest_ver) and parse_semver(latest_ver) > parse_semver(current_version),
                "releaseUrl": RELEASES_PAGE_URL,
                "notes": "",
                "assets": [],
            }
        except Exception:
            return {
                "ok": False,
                "currentVersion": current_version,
                "updateAvailable": False,
                "releaseUrl": RELEASES_PAGE_URL,
                "error": str(exc),
            }

    latest_tag = str(rel.get("tag_name") or "").strip()
    latest_ver = latest_tag.lstrip("vV")
    update_available = bool(latest_ver) and parse_semver(latest_ver) > parse_semver(current_version)
    assets = [
        {"name": a.get("name", ""), "url": a.get("browser_download_url", ""), "size": a.get("size", 0)}
        for a in (rel.get("assets") or [])
    ]
    return {
        "ok": True,
        "currentVersion": current_version,
        "latestVersion": latest_ver or current_version,
        "updateAvailable": update_available,
        "releaseUrl": rel.get("html_url") or RELEASES_PAGE_URL,
        "notes": str(rel.get("body") or "")[:1200],
        "assets": assets,
    }


def wait_for_health(url: str, timeout_s: float = 25.0) -> bool:
    deadline = time.monotonic() + timeout_s
    health_url = f"{url.rstrip('/')}/api/health"
    with httpx.Client(timeout=1.5) as client:
        while time.monotonic() < deadline:
            try:
                resp = client.get(health_url)
                if 200 <= resp.status_code < 500:
                    return True
            except Exception:
                pass
            time.sleep(0.25)
    return False


def migrate_legacy_desktop_data(app_root: Path, data_dir: Path) -> Path:
    """One-time copy of legacy {app}/app-server/cache/studio-shared.db into %LOCALAPPDATA% (preserves original)."""
    target_db = data_dir / "studio-shared.db"
    if target_db.is_file():
        return target_db
    legacy_db = app_root / "cache" / "studio-shared.db"
    if legacy_db.is_file():
        try:
            data_dir.mkdir(parents=True, exist_ok=True)
            for suffix in ("", "-wal", "-shm"):
                src = Path(f"{legacy_db}{suffix}")
                dst = Path(f"{target_db}{suffix}")
                if src.is_file() and not dst.exists():
                    shutil.copy2(src, dst)
        except Exception:
            pass
    return target_db


class StudioServerManager:
    def __init__(self, app_root: Path, port: int, hw: HardwareProfile, version: str, data_dir: Path | None = None) -> None:
        self.app_root = app_root
        self.port = port
        self.hw = hw
        self.version = version
        self.data_dir = data_dir or get_data_dir()
        self.proc: subprocess.Popen[bytes] | None = None
        self.url = f"http://127.0.0.1:{port}"

    def start(self) -> None:
        self.stop()
        node_bin = find_node_binary(self.app_root)
        if not node_bin:
            raise RuntimeError("រកមិនឃើញ Node.js 22+ ទេ! សូមដំឡើងពី https://nodejs.org ជាមុនសិន។")

        entry = self.app_root / ("cluster-server.js" if self.hw.use_cluster else "server.js")
        if not entry.is_file():
            entry = self.app_root / "server.js"
        if not entry.is_file():
            raise RuntimeError(f"Server entry not found: {entry}")

        db_path = migrate_legacy_desktop_data(self.app_root, self.data_dir)
        cache_dir = self.data_dir / "cache"
        updates_dir = self.data_dir / "updates"
        cache_dir.mkdir(parents=True, exist_ok=True)
        updates_dir.mkdir(parents=True, exist_ok=True)

        env = {
            **os.environ,
            "HOST": "127.0.0.1",
            "PORT": str(self.port),
            "KAS_RUNTIME_MODE": "python-desktop",
            "KAS_DATA_DIR": str(self.data_dir),
            "STUDIO_DB_PATH": str(db_path),
            "KAS_CACHE_DIR": str(cache_dir),
            "KAS_UPDATES_DIR": str(updates_dir),
            "KAS_HARDWARE_PROFILE": self.hw.active,
            "WEB_CONCURRENCY": str(self.hw.web_concurrency),
            "JOB_WORKER": "1" if self.hw.use_cluster else "0",
            "JOB_WORKER_CONCURRENCY": str(self.hw.job_worker_concurrency),
            "TTS_CONCURRENCY": str(self.hw.tts_concurrency),
            "TTS_MEM_CACHE_MB": str(self.hw.tts_mem_cache_mb),
            "STATIC_CACHE_MB": str(self.hw.static_cache_mb),
            "PYTHONUTF8": "1",
        }
        creationflags = subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
        self.proc = subprocess.Popen(
            [node_bin, str(entry)],
            cwd=str(self.app_root),
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=creationflags,
        )

    def stop(self) -> None:
        if self.proc is None:
            return
        proc = self.proc
        self.proc = None
        if proc.poll() is not None:
            return
        try:
            if sys.platform == "win32" and proc.pid:
                subprocess.run(
                    ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    creationflags=subprocess.CREATE_NO_WINDOW,
                    check=False,
                )
            else:
                proc.terminate()
                proc.wait(timeout=5)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass


def _find_chromium_app_browser() -> str | None:
    candidates = [
        shutil.which("msedge"),
        shutil.which("chrome"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    ]
    for path in candidates:
        if path and Path(path).is_file():
            return path
    return None


def _focus_existing_window(title_prefix: str = "Khmer Animator AI Studio") -> bool:
    if sys.platform != "win32":
        return False
    try:
        import ctypes
        from ctypes import wintypes

        user32 = ctypes.windll.user32
        found: list[int] = []
        enum_proc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

        def _cb(hwnd: int, _lparam: int) -> bool:
            if not user32.IsWindowVisible(hwnd):
                return True
            length = user32.GetWindowTextLengthW(hwnd)
            if length <= 0:
                return True
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            if title_prefix in buf.value:
                found.append(hwnd)
                return False
            return True

        user32.EnumWindows(enum_proc(_cb), 0)
        if found:
            hwnd = found[0]
            user32.ShowWindow(hwnd, 9)  # SW_RESTORE
            user32.SetForegroundWindow(hwnd)
            return True
    except Exception:
        pass
    return False


def _show_native_error(title: str, message: str) -> None:
    if sys.platform == "win32":
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(0, message, title, 0x10)
            return
        except Exception:
            pass
    print(f"{title}: {message}", file=sys.stderr)


def _run_pywebview(url: str, title: str, version: str, data_dir: Path, app_root: Path | None = None, on_window: Any = None, on_closed: Any = None, on_restart: Any = None) -> tuple[bool, str]:
    try:
        import webview  # type: ignore[import-not-found]
    except Exception as exc:
        return False, f"pywebview is not available: {exc}"

    if sys.platform == "win32":
        try:
            import ctypes
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("KhmerAnimatorStudio.DesktopApp")
        except Exception:
            pass

    icon_file: str | None = None
    if app_root is not None:
        for cand in (app_root.parent / "app.ico", app_root / "python-app" / "app.ico", app_root / "public" / "icon.png"):
            if cand.is_file():
                icon_file = str(cand)
                break

    class KasPythonBridge:
        isPythonApp = True

        def getVersion(self) -> str:
            return version

        def getAppMode(self) -> str:
            return "python-desktop"

        def checkForUpdates(self) -> dict[str, Any]:
            return check_github_updates(version)

        def checkSetupHealth(self) -> dict[str, Any]:
            return {
                "node": bool(find_node_binary(get_app_root())),
                "ffmpeg": bool(shutil.which("ffmpeg")),
                "python": bool(shutil.which("python") or is_frozen()),
                "dataDir": str(data_dir),
            }

        def openExternal(self, target_url: str) -> None:
            if (
                isinstance(target_url, str)
                and target_url.startswith(("https://", "http://"))
                and "github.com" not in target_url.lower()
            ):
                webbrowser.open(target_url)

        def restartApp(self) -> bool:
            if on_restart:
                on_restart()
                return True
            return False

    try:
        storage_dir = data_dir / "webview-profile"
        storage_dir.mkdir(parents=True, exist_ok=True)
        win = webview.create_window(
            title,
            url,
            width=1360,
            height=860,
            min_size=(980, 640),
            background_color="#0e1220",
            js_api=KasPythonBridge(),
            text_select=True,
        )
        if on_window:
            on_window(win)
        if on_closed:
            win.events.closed += on_closed
        webview.start(
            gui="edgechromium" if sys.platform == "win32" else None,
            debug=False,
            private_mode=False,
            storage_path=str(storage_dir),
            icon=icon_file,
        )
        return True, ""
    except Exception as exc:
        return False, str(exc)


def _start_optional_tray(server_mgr: StudioServerManager, version: str, on_quit: Any, on_show: Any) -> None:
    try:
        import pystray  # type: ignore[import-not-found]
        from PIL import Image
    except Exception:
        return

    icon_path = server_mgr.app_root / "public" / "icon.png"
    if icon_path.is_file():
        img = Image.open(icon_path).resize((32, 32))
    else:
        img = Image.new("RGBA", (32, 32), (255, 233, 122, 255))

    def _restart(_icon: Any, _item: Any) -> None:
        server_mgr.start()
        wait_for_health(server_mgr.url, timeout_s=20.0)

    menu = pystray.Menu(
        pystray.MenuItem("Open Khmer Animator Studio", lambda _i, _m: on_show()),
        pystray.MenuItem("Restart Backend", _restart),
        pystray.MenuItem("Quit", lambda icon, _m: (icon.stop(), on_quit())),
    )
    tray = pystray.Icon("KhmerAnimatorStudio", img, f"Khmer Animator AI Studio v{version}", menu)
    threading.Thread(target=tray.run, daemon=True).start()


def main(argv: list[str] | None = None) -> int:
    ensure_safe_stdio()
    parser = argparse.ArgumentParser(description="Khmer Animator AI Studio — Python Desktop App")
    parser.add_argument("--app-root", default=None, help="Override khmer-animator-studio root path")
    parser.add_argument("--preferred-port", type=int, default=4173)
    parser.add_argument("--profile", default=os.environ.get("KAS_HARDWARE_PROFILE", "auto"))
    parser.add_argument("--smoke-test", action="store_true")
    parser.add_argument("--check-updates", action="store_true")
    parser.add_argument("--no-window", action="store_true")
    args = parser.parse_args(argv)

    data_dir = get_data_dir()
    if not args.smoke_test and not args.check_updates:
        apply_staged_update(data_dir)
    app_root = Path(args.app_root).resolve() if args.app_root else get_app_root()
    version = read_app_version(app_root)
    hw = detect_hardware_profile(args.profile)

    if args.check_updates:
        print(json.dumps(check_github_updates(version), ensure_ascii=False, indent=2))
        return 0

    if args.smoke_test:
        ZoneInfo("Asia/Phnom_Penh")
        assert Path(certifi.where()).is_file(), "certifi CA bundle missing"
        assert (app_root / "server.js").is_file(), f"server.js missing in {app_root}"
        assert (app_root / "public" / "index.html").is_file(), f"public/index.html missing in {app_root}"
        # Verify _NullStream safety for windowed PyInstaller builds
        null_s = _NullStream()
        assert not null_s.isatty(), "_NullStream.isatty() must be False"
        import importlib.util
        has_webview = bool(importlib.util.find_spec("webview"))
        port = find_free_loopback_port(args.preferred_port)
        print(
            json.dumps(
                {
                    "ok": True,
                    "mode": "python-desktop",
                    "version": version,
                    "app_root": str(app_root),
                    "node_found": bool(find_node_binary(app_root)),
                    "pywebview_ready": has_webview,
                    "allocated_port": port,
                    "hardware": asdict(hw),
                },
                ensure_ascii=False,
            )
        )
        return 0

    lock = SingleInstanceLock(data_dir / "desktop.lock")
    if not lock.acquire():
        if not _focus_existing_window("Khmer Animator AI Studio"):
            _show_native_error(
                "Khmer Animator AI Studio",
                "កម្មវិធី Khmer Animator AI Studio កំពុងបើករួចហើយ!",
            )
        return 0

    port = find_free_loopback_port(args.preferred_port)
    mgr = StudioServerManager(app_root, port, hw, version, data_dir=data_dir)
    stop_event = threading.Event()
    win_holder: dict[str, Any] = {"win": None}

    if not find_node_binary(app_root):
        _show_native_error(
            "Khmer Animator AI Studio",
            "មិនទាន់បានដំឡើង Node.js 22+ លើម៉ាស៊ីននេះទេ!\nសូមដំឡើង Node.js ពី https://nodejs.org រួចបើកកម្មវិធីម្តងទៀត។",
        )
        return 1

    def _show_window() -> None:
        win = win_holder.get("win")
        if win is not None:
            try:
                win.show()
                win.restore()
            except Exception:
                pass
        _focus_existing_window("Khmer Animator AI Studio")

    def _request_restart() -> None:
        relaunch_flag["yes"] = True
        win = win_holder.get("win")
        if win is not None:
            try:
                win.destroy()
            except Exception:
                pass
        stop_event.set()

    relaunch_flag: dict[str, bool] = {"yes": False}
    _start_optional_tray(mgr, version, stop_event.set, _show_window)

    try:
        mgr.start()
        if not wait_for_health(mgr.url, timeout_s=25.0):
            raise RuntimeError(f"Could not reach Khmer Animator backend at {mgr.url}")
        target_url = mgr.url

        if args.no_window:
            while not stop_event.is_set():
                stop_event.wait(0.5)
        else:
            shell_path = app_root / "public" / "desktop-shell.html"
            window_url = f"{target_url}/desktop-shell.html" if shell_path.is_file() else target_url
            ok, err_msg = _run_pywebview(
                window_url,
                f"Khmer Animator AI Studio v{version}",
                version,
                data_dir,
                app_root=app_root,
                on_window=lambda w: win_holder.__setitem__("win", w),
                on_closed=stop_event.set,
                on_restart=_request_restart,
            )
            if not ok:
                _show_native_error(
                    "Khmer Animator AI Studio",
                    f"មិនអាចបើកផ្ទាំង Python Desktop Window (WebView2) បានទេ។\nសូមពិនិត្យថា Microsoft Edge WebView2 Runtime ត្រូវបានដំឡើង។\n\n{err_msg}",
                )
                return 1
    except KeyboardInterrupt:
        pass
    finally:
        stop_event.set()
        mgr.stop()
        lock.release()
    if relaunch_flag["yes"]:
        try:
            cmd = [sys.executable] if is_frozen() else [sys.executable, str(Path(__file__).resolve())]
            subprocess.Popen(cmd, cwd=str(Path(sys.executable).resolve().parent if is_frozen() else app_root))
        except Exception:
            pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
