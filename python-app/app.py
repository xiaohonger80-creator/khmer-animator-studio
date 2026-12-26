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


def get_app_root() -> Path:
    """Resolve the khmer-animator-studio root directory (dev or packaged --onedir)."""
    env_root = os.environ.get("KAS_APP_ROOT", "").strip()
    if env_root:
        return Path(env_root).resolve()
    if is_frozen():
        exe_dir = Path(sys.executable).resolve().parent
        # Inno Setup / PyInstaller layout: app-server alongside exe or inside _internal
        for candidate in (exe_dir / "app-server", exe_dir / "_internal" / "app-server", exe_dir.parent):
            if (candidate / "server.js").is_file():
                return candidate.resolve()
        return exe_dir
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
    bundled = app_root.parent / "node" / ("node.exe" if sys.platform == "win32" else "node")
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


class StudioServerManager:
    def __init__(self, app_root: Path, port: int, hw: HardwareProfile, version: str) -> None:
        self.app_root = app_root
        self.port = port
        self.hw = hw
        self.version = version
        self.proc: subprocess.Popen[bytes] | None = None
        self.url = f"http://127.0.0.1:{port}"

    def start(self) -> None:
        self.stop()
        node_bin = find_node_binary(self.app_root)
        if not node_bin:
            raise RuntimeError("Node.js 22+ is required. Install from https://nodejs.org")

        entry = self.app_root / ("cluster-server.js" if self.hw.use_cluster else "server.js")
        if not entry.is_file():
            entry = self.app_root / "server.js"
        if not entry.is_file():
            raise RuntimeError(f"Server entry not found: {entry}")

        env = {
            **os.environ,
            "HOST": "127.0.0.1",
            "PORT": str(self.port),
            "KAS_RUNTIME_MODE": "python-desktop",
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


def _run_pywebview(url: str, title: str, version: str) -> bool:
    try:
        import webview  # type: ignore[import-not-found]
    except Exception:
        return False

    class KasPythonBridge:
        isPythonApp = True

        def getVersion(self) -> str:
            return version

        def getAppMode(self) -> str:
            return "python-desktop"

        def checkForUpdates(self) -> dict[str, Any]:
            return check_github_updates(version)

        def openExternal(self, target_url: str) -> None:
            if isinstance(target_url, str) and target_url.startswith(("https://", "http://")):
                webbrowser.open(target_url)

    webview.create_window(
        title,
        url,
        width=1360,
        height=860,
        min_size=(980, 640),
        background_color="#0e1220",
        js_api=KasPythonBridge(),
    )
    webview.start()
    return True


def _start_optional_tray(server_mgr: StudioServerManager, version: str, on_quit: Any) -> None:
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

    def _open_updates(_icon: Any, _item: Any) -> None:
        # Open the local app window so update alerts stay inside the app without exposing repo links.
        webbrowser.open(server_mgr.url)

    menu = pystray.Menu(
        pystray.MenuItem("Open Khmer Animator Studio", lambda _i, _m: webbrowser.open(server_mgr.url)),
        pystray.MenuItem("Check Updates", _open_updates),
        pystray.MenuItem("Restart Server", _restart),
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
        port = find_free_loopback_port(args.preferred_port)
        print(
            json.dumps(
                {
                    "ok": True,
                    "mode": "python-desktop",
                    "version": version,
                    "app_root": str(app_root),
                    "node_found": bool(find_node_binary(app_root)),
                    "allocated_port": port,
                    "hardware": asdict(hw),
                },
                ensure_ascii=False,
            )
        )
        return 0

    data_dir = get_data_dir()
    lock = SingleInstanceLock(data_dir / "desktop.lock")
    if not lock.acquire():
        webbrowser.open(f"http://127.0.0.1:{args.preferred_port}")
        return 0

    port = find_free_loopback_port(args.preferred_port)
    mgr = StudioServerManager(app_root, port, hw, version)
    stop_event = threading.Event()
    _start_optional_tray(mgr, version, stop_event.set)

    try:
        already_up = wait_for_health(f"http://127.0.0.1:{args.preferred_port}", timeout_s=0.6)
        if already_up and port != args.preferred_port:
            target_url = f"http://127.0.0.1:{args.preferred_port}"
        else:
            mgr.start()
            if not wait_for_health(mgr.url, timeout_s=25.0):
                raise RuntimeError(f"Could not reach Khmer Animator backend at {mgr.url}")
            target_url = mgr.url

        if args.no_window:
            while not stop_event.is_set():
                stop_event.wait(0.5)
        elif not _run_pywebview(target_url, f"Khmer Animator AI Studio v{version}", version):
            browser = _find_chromium_app_browser()
            if browser:
                # Dedicated user-data-dir prevents Edge/Chrome from handing off to an existing
                # browser process and exiting immediately (which would kill the local server mid-load).
                browser_profile = data_dir / "browser-profile"
                browser_profile.mkdir(parents=True, exist_ok=True)
                started_at = time.monotonic()
                proc = subprocess.Popen(
                    [
                        browser,
                        f"--user-data-dir={browser_profile}",
                        "--no-first-run",
                        "--no-default-browser-check",
                        "--disable-extensions",
                        f"--app={target_url}",
                        "--window-size=1360,860",
                    ]
                )
                proc.wait()
                # Safety net: if the browser launcher still delegated and exited in <3s,
                # keep the local server alive until quit via tray/process stop.
                if (time.monotonic() - started_at) < 3.0 and not stop_event.is_set():
                    while not stop_event.is_set():
                        stop_event.wait(0.5)
            else:
                webbrowser.open(target_url)
                while not stop_event.is_set():
                    stop_event.wait(0.5)
    except KeyboardInterrupt:
        pass
    finally:
        stop_event.set()
        mgr.stop()
        lock.release()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
