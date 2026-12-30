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


def apply_rollback_if_requested(data_dir: Path) -> None:
    """Atomically swap back to app-server-prev when user clicks Rollback in the UI."""
    req_file = data_dir / "rollback-requested.json"
    override_dir = data_dir / "app-server-override"
    prev_dir = data_dir / "app-server-prev"
    tmp_dir = data_dir / "app-server-swap-tmp"
    if not req_file.is_file():
        return
    try:
        if (prev_dir / "server.js").is_file() and (prev_dir / "public" / "index.html").is_file():
            if tmp_dir.exists():
                shutil.rmtree(tmp_dir, ignore_errors=True)
            if override_dir.exists():
                override_dir.rename(tmp_dir)
            prev_dir.rename(override_dir)
            if tmp_dir.exists():
                tmp_dir.rename(prev_dir)
    except Exception:
        if not override_dir.exists() and tmp_dir.exists():
            try:
                tmp_dir.rename(override_dir)
            except Exception:
                pass
    finally:
        req_file.unlink(missing_ok=True)


def _append_update_log(data_dir: Path, message: str) -> None:
    try:
        log_file = data_dir / "update.log"
        stamp = time.strftime("%Y-%m-%d %H:%M:%S")
        with log_file.open("a", encoding="utf-8") as fh:
            fh.write(f"[{stamp}] {message}\n")
    except Exception:
        pass


def _launch_detached_installer(exe_path: Path, app_exe: Path, data_dir: Path) -> bool:
    """Spawn Inno Setup installer completely outside KhmerAnimatorStudio.exe's process tree, wait, and relaunch."""
    updates_dir = data_dir / "updates"
    updates_dir.mkdir(parents=True, exist_ok=True)
    if sys.platform != "win32":
        try:
            subprocess.Popen([str(exe_path)], cwd=str(exe_path.parent), close_fds=True)
            return True
        except Exception as exc:
            _append_update_log(data_dir, f"Non-Windows installer spawn failed: {exc}")
            return False

    def _ps_esc(s: str) -> str:
        return s.replace("'", "''")

    script_path = updates_dir / "apply-update.ps1"
    log_path = data_dir / "update.log"
    inno_log = data_dir / "inno-install.log"
    app_dir = app_exe.parent
    ps_body = "\r\n".join([
        '$ErrorActionPreference = "SilentlyContinue"',
        f"$logFile = '{_ps_esc(str(log_path))}'",
        'function Write-UpdLog($m) { try { Add-Content -LiteralPath $logFile -Value ("[" + (Get-Date -Format "yyyy-MM-dd HH:mm:ss") + "] " + $m) -Encoding UTF8 } catch {} }',
        f'Write-UpdLog "=== Python detached updater start: {_ps_esc(str(exe_path))} ==="',
        '$deadline = (Get-Date).AddSeconds(6)',
        'while ((Get-Process -Name KhmerAnimatorStudio -ErrorAction SilentlyContinue) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 300 }',
        'if (Get-Process -Name KhmerAnimatorStudio -ErrorAction SilentlyContinue) {',
        '  Write-UpdLog "Force stopping lingering KhmerAnimatorStudio.exe"',
        '  & taskkill.exe /F /IM KhmerAnimatorStudio.exe 2>$null | Out-Null',
        '  Start-Sleep -Milliseconds 600',
        '}',
        f"$appDirPrefix = '{_ps_esc(str(app_dir))}'.TrimEnd('\\') + '\\'",
        'Get-CimInstance Win32_Process -Filter "Name=\'node.exe\'" | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($appDirPrefix, [System.StringComparison]::OrdinalIgnoreCase) } | ForEach-Object {',
        '  Write-UpdLog ("Stopping app-local node.exe PID=" + $_.ProcessId)',
        '  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue',
        '}',
        'Start-Sleep -Milliseconds 600',
        f"$argsList = @('/SP-','/SILENT','/SUPPRESSMSGBOXES','/NORESTART','/CLOSEAPPLICATIONS','/FORCECLOSEAPPLICATIONS','/KAS_NO_RELAUNCH','/LOG={_ps_esc(str(inno_log))}')",
        'Write-UpdLog "Launching installer..."',
        f"$p = Start-Process -FilePath '{_ps_esc(str(exe_path))}' -ArgumentList $argsList -WorkingDirectory '{_ps_esc(str(exe_path.parent))}' -Wait -PassThru",
        '$exitCode = if ($p) { $p.ExitCode } else { -1 }',
        'Write-UpdLog ("Installer exited with code=" + $exitCode)',
        'Start-Sleep -Milliseconds 700',
        f"$targetExe = '{_ps_esc(str(app_exe))}'",
        'if (-not (Test-Path -LiteralPath $targetExe)) { $fallbackExe = Join-Path $env:LOCALAPPDATA "Programs\\KhmerAnimatorStudio\\KhmerAnimatorStudio.exe"; if (Test-Path -LiteralPath $fallbackExe) { $targetExe = $fallbackExe } }',
        'if ((Test-Path -LiteralPath $targetExe) -and -not (Get-Process -Name KhmerAnimatorStudio -ErrorAction SilentlyContinue)) {',
        '  Write-UpdLog ("Relaunching app: " + $targetExe)',
        "  Start-Process -FilePath $targetExe -ArgumentList @('--wait-lock') -WorkingDirectory (Split-Path -Parent $targetExe)",
        '} else {',
        '  Write-UpdLog ("Skip relaunch (exists=" + (Test-Path -LiteralPath $targetExe) + ")")',
        '}',
        f"Remove-Item -LiteralPath '{_ps_esc(str(script_path))}' -Force -ErrorAction SilentlyContinue",
    ]) + "\r\n"
    script_path.write_text(ps_body, encoding="utf-8")

    escaped_script = str(script_path).replace("'", "''")
    ps_cmd = (
        "try { "
        "$r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ "
        f"CommandLine = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"{escaped_script}\"' "
        "}; if ($r.ReturnValue -ne 0) { exit 2 } } catch { exit 1 }"
    )
    try:
        res = subprocess.run(
            ["powershell.exe", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps_cmd],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW,
            timeout=8,
            check=False,
        )
        if res.returncode == 0:
            _append_update_log(data_dir, "Launched apply-update.ps1 via WMI")
            return True
    except Exception as exc:
        _append_update_log(data_dir, f"WMI launch failed: {exc}")

    # Fallback: detached cmd /c start so installer still runs outside Python shutdown
    try:
        subprocess.Popen(
            ["cmd.exe", "/c", "start", "", "powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", str(script_path)],
            cwd=str(updates_dir),
            close_fds=True,
            creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP,
        )
        _append_update_log(data_dir, "Launched apply-update.ps1 via cmd fallback")
        return True
    except Exception as exc:
        _append_update_log(data_dir, f"Fallback installer launch failed: {exc}")
        return False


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
        _append_update_log(data_dir, "Applied staged in-place update successfully")
    except Exception as exc:
        _append_update_log(data_dir, f"Failed to apply staged in-place update: {exc}")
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
                if parse_semver(override_ver) > parse_semver(bundled_ver):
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


def find_ffmpeg_binary(app_root: Path) -> str | None:
    exe_name = "ffmpeg.exe" if sys.platform == "win32" else "ffmpeg"
    candidates = [
        app_root.parent / "ffmpeg" / exe_name,
        app_root.parent / exe_name,
    ]
    if is_frozen():
        exe_dir = Path(sys.executable).resolve().parent
        candidates.extend([exe_dir / "ffmpeg" / exe_name, exe_dir / exe_name])
    for bundled in candidates:
        if bundled.is_file():
            return str(bundled)
    return shutil.which("ffmpeg")


class SingleInstanceLock:
    def __init__(self, lock_path: Path) -> None:
        self.lock_path = lock_path
        self._fh: Any = None

    def _try_acquire_once(self) -> bool:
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

    def acquire(self, wait_seconds: float = 0.0) -> bool:
        if self._try_acquire_once():
            return True
        if wait_seconds <= 0:
            return False
        deadline = time.monotonic() + wait_seconds
        while time.monotonic() < deadline:
            time.sleep(0.2)
            if self._try_acquire_once():
                return True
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


def wait_for_health(url: str, timeout_s: float = 25.0, cancel_event: threading.Event | None = None) -> bool:
    deadline = time.monotonic() + timeout_s
    health_url = f"{url.rstrip('/')}/api/health"
    with httpx.Client(timeout=1.2) as client:
        while time.monotonic() < deadline:
            if cancel_event is not None and cancel_event.is_set():
                return False
            try:
                resp = client.get(health_url)
                if 200 <= resp.status_code < 500:
                    return True
            except Exception:
                pass
            if cancel_event is not None:
                if cancel_event.wait(0.1):
                    return False
            else:
                time.sleep(0.1)
    return False


def _kill_pid_tree(pid: int, timeout_s: float = 4.0) -> None:
    if pid <= 0:
        return
    try:
        if sys.platform == "win32":
            subprocess.run(
                ["taskkill", "/PID", str(pid), "/T", "/F"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NO_WINDOW,
                timeout=timeout_s,
                check=False,
            )
        else:
            os.kill(pid, 15)
    except Exception:
        pass


def _cleanup_orphan_backend(data_dir: Path) -> None:
    """Terminate a stale backend node/cluster tree left behind by an abrupt previous crash."""
    pid_file = data_dir / "backend.pid"
    if not pid_file.is_file():
        return
    try:
        raw = json.loads(pid_file.read_text(encoding="utf-8"))
        old_pid = int(raw.get("pid") or 0)
        if old_pid > 0 and psutil.pid_exists(old_pid):
            try:
                pname = psutil.Process(old_pid).name().lower()
                if "node" in pname:
                    _kill_pid_tree(old_pid, timeout_s=3.5)
            except Exception:
                pass
    except Exception:
        pass
    finally:
        pid_file.unlink(missing_ok=True)


def _load_window_state(data_dir: Path) -> dict[str, int]:
    defaults = {"width": 1360, "height": 860}
    state_file = data_dir / "window-state.json"
    if not state_file.is_file():
        return defaults
    try:
        data = json.loads(state_file.read_text(encoding="utf-8"))
        w = max(980, min(3840, int(data.get("width") or 1360)))
        h = max(640, min(2160, int(data.get("height") or 860)))
        out = {"width": w, "height": h}
        x = data.get("x")
        y = data.get("y")
        if isinstance(x, int) and isinstance(y, int) and -100 <= x <= 3800 and -50 <= y <= 2000:
            out["x"] = x
            out["y"] = y
        return out
    except Exception:
        return defaults


def _save_window_bounds(data_dir: Path, bounds: dict[str, int | None]) -> None:
    try:
        w = int(bounds.get("width") or 0)
        h = int(bounds.get("height") or 0)
        if w < 600 or h < 400:
            return
        payload: dict[str, int] = {"width": w, "height": h}
        x = bounds.get("x")
        y = bounds.get("y")
        if isinstance(x, (int, float)) and isinstance(y, (int, float)):
            ix, iy = int(x), int(y)
            if -100 <= ix <= 3800 and -50 <= iy <= 2000:
                payload["x"] = ix
                payload["y"] = iy
        state_file = data_dir / "window-state.json"
        tmp_file = data_dir / "window-state.json.tmp"
        tmp_file.write_text(json.dumps(payload), encoding="utf-8")
        tmp_file.replace(state_file)
    except Exception:
        pass


def _save_window_state(data_dir: Path, win: Any) -> None:
    try:
        _save_window_bounds(data_dir, {
            "width": int(win.width),
            "height": int(win.height),
            "x": getattr(win, "x", None),
            "y": getattr(win, "y", None),
        })
    except Exception:
        pass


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

        ffmpeg_bin = find_ffmpeg_binary(self.app_root)
        path_val = os.environ.get("PATH", "")
        if ffmpeg_bin:
            ffmpeg_dir = str(Path(ffmpeg_bin).resolve().parent)
            if ffmpeg_dir.lower() not in path_val.lower():
                path_val = f"{ffmpeg_dir}{os.pathsep}{path_val}"

        import importlib.util
        embedded_edge = "1" if importlib.util.find_spec("edge_tts") else "0"
        env = {
            **os.environ,
            "PATH": path_val,
            "HOST": "127.0.0.1",
            "PORT": str(self.port),
            "KAS_RUNTIME_MODE": "python-desktop",
            "KAS_EDGE_TTS_EMBEDDED": embedded_edge,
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
            **({"FFMPEG_BIN": ffmpeg_bin} if ffmpeg_bin else {}),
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
        try:
            (self.data_dir / "backend.pid").write_text(
                json.dumps({"pid": self.proc.pid, "port": self.port, "startedAt": time.time()}),
                encoding="utf-8",
            )
        except Exception:
            pass

    def stop(self) -> None:
        proc = self.proc
        self.proc = None
        pid = proc.pid if (proc is not None and proc.poll() is None) else 0
        if pid:
            try:
                if sys.platform == "win32":
                    _kill_pid_tree(pid, timeout_s=4.0)
                else:
                    proc.terminate()  # type: ignore[union-attr]
                    proc.wait(timeout=4)  # type: ignore[union-attr]
            except Exception:
                try:
                    proc.kill()  # type: ignore[union-attr]
                except Exception:
                    pass
        try:
            (self.data_dir / "backend.pid").unlink(missing_ok=True)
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


def _confirm_native_yes_no(title: str, message: str) -> bool:
    if sys.platform == "win32":
        try:
            import ctypes
            # MB_YESNO (0x04) | MB_ICONWARNING (0x30) | MB_DEFBUTTON2 (0x100)
            res = ctypes.windll.user32.MessageBoxW(0, message, title, 0x134)
            return int(res) == 6  # IDYES
        except Exception:
            return True
    return True


def _build_splash_html(version: str) -> str:
    return f"""<!doctype html>
<html lang="km">
<head>
<meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; }}
  html, body {{
    margin: 0; height: 100%; overflow: hidden;
    background: radial-gradient(circle at 50% 35%, #1d2846 0%, #0e1220 70%);
    color: #eef3fb; font-family: "Kantumruy Pro", "Segoe UI", system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
  }}
  .card {{ text-align: center; padding: 36px 44px; border-radius: 20px; border: 1px solid rgba(246,200,76,.22); background: rgba(15,21,38,.78); box-shadow: 0 24px 64px rgba(0,0,0,.55); }}
  .logo {{ width: 68px; height: 68px; margin: 0 auto 16px; border-radius: 16px; background: linear-gradient(135deg,#f6c84c,#d97706); display: flex; align-items: center; justify-content: center; font-size: 32px; box-shadow: 0 12px 32px rgba(246,200,76,.28); }}
  h1 {{ margin: 0 0 6px; font-size: 22px; color: #ffe97a; letter-spacing: .3px; }}
  .ver {{ font-size: 12px; color: #94a3b8; margin-bottom: 18px; }}
  .bar {{ width: 220px; height: 5px; border-radius: 999px; background: #1f2942; margin: 0 auto 12px; overflow: hidden; position: relative; }}
  .bar::after {{ content: ""; position: absolute; inset: 0 auto 0 0; width: 42%; border-radius: 999px; background: linear-gradient(90deg,#f59e0b,#fde68a); animation: slide 1.15s ease-in-out infinite; }}
  @keyframes slide {{ 0% {{ transform: translateX(-100%); }} 100% {{ transform: translateX(300%); }} }}
  .msg {{ font-size: 13px; color: #cbd5e1; }}
</style>
</head>
<body>
  <div class="card">
    <div class="logo">🎬</div>
    <h1>Khmer Animator AI Studio</h1>
    <div class="ver">Desktop Edition · v{version}</div>
    <div class="bar"></div>
    <div class="msg" id="splashMsg">កំពុងរៀបចំប្រព័ន្ធស្ទូឌីយោ... សូមរង់ចាំបន្តិច</div>
  </div>
</body>
</html>"""


def _run_pywebview(
    url: str | None,
    title: str,
    version: str,
    data_dir: Path,
    app_root: Path | None = None,
    on_window: Any = None,
    on_closed: Any = None,
    on_restart: Any = None,
    on_install_update: Any = None,
    on_notify: Any = None,
    boot_target_loader: Any = None,
    win_ctl: dict[str, Any] | None = None,
) -> tuple[bool, str]:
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

    win_ref: dict[str, Any] = {"win": None, "allow_close": False, "busy": False}
    wstate = _load_window_state(data_dir)
    win_bounds: dict[str, int | None] = {
        "width": wstate["width"],
        "height": wstate["height"],
        "x": wstate.get("x"),
        "y": wstate.get("y"),
    }

    class KasPythonBridge:
        isPythonApp = True

        def getVersion(self) -> str:
            return version

        def getAppMode(self) -> str:
            return "python-desktop"

        def setBusyState(self, busy: bool) -> bool:
            win_ref["busy"] = bool(busy)
            return True

        def checkForUpdates(self) -> dict[str, Any]:
            return check_github_updates(version)

        def checkSetupHealth(self) -> dict[str, Any]:
            root = get_app_root()
            ff = find_ffmpeg_binary(root)
            return {
                "node": bool(find_node_binary(root)),
                "ffmpeg": bool(ff),
                "ffmpegBundled": bool(ff and str(root.parent).lower() in str(ff).lower()),
                "python": bool(shutil.which("python") or is_frozen()),
                "dataDir": str(data_dir),
            }

        def notifyUser(self, note_title: str, note_body: str = "") -> bool:
            if on_notify:
                try:
                    return bool(on_notify(str(note_title or "Khmer Animator AI Studio"), str(note_body or "")))
                except Exception:
                    return False
            return False

        def openExternal(self, target_url: str) -> None:
            if (
                isinstance(target_url, str)
                and target_url.startswith(("https://", "http://"))
                and "github.com" not in target_url.lower()
            ):
                webbrowser.open(target_url)

        def restartApp(self) -> bool:
            win_ref["allow_close"] = True
            if on_restart:
                on_restart()
                return True
            return False

        def installUpdateAndQuit(self, file_name: str) -> bool:
            updates_dir = (data_dir / "updates").resolve()
            safe_name = Path(str(file_name or "")).name
            if not safe_name.lower().endswith(".exe"):
                return False
            target = (updates_dir / safe_name).resolve()
            if target.parent != updates_dir or not target.is_file():
                return False
            win_ref["allow_close"] = True
            if on_install_update:
                on_install_update(str(target))
                return True
            return False

    try:
        storage_dir = data_dir / "webview-profile"
        storage_dir.mkdir(parents=True, exist_ok=True)
        create_kwargs: dict[str, Any] = {
            "width": wstate["width"],
            "height": wstate["height"],
            "min_size": (980, 640),
            "background_color": "#0e1220",
            "js_api": KasPythonBridge(),
            "text_select": True,
        }
        if "x" in wstate and "y" in wstate:
            create_kwargs["x"] = wstate["x"]
            create_kwargs["y"] = wstate["y"]
        if url:
            win = webview.create_window(title, url, **create_kwargs)
        else:
            win = webview.create_window(title, html=_build_splash_html(version), **create_kwargs)
        win_ref["win"] = win
        if win_ctl is not None:
            win_ctl["force_close"] = lambda: win_ref.__setitem__("allow_close", True)

        def _on_resized(width: int, height: int) -> None:
            if isinstance(width, (int, float)) and isinstance(height, (int, float)):
                if int(width) >= 600 and int(height) >= 400:
                    win_bounds["width"] = int(width)
                    win_bounds["height"] = int(height)

        def _on_moved(x: int, y: int) -> None:
            if isinstance(x, (int, float)) and isinstance(y, (int, float)):
                ix, iy = int(x), int(y)
                if -100 <= ix <= 3800 and -50 <= iy <= 2000:
                    win_bounds["x"] = ix
                    win_bounds["y"] = iy

        # IMPORTANT: Never call win.evaluate_js() or win.hide() inside events.closing!
        # On pywebview edgechromium (WinForms), events.closing runs synchronously on the UI thread,
        # and evaluate_js() blocks that same thread waiting for its WebView2 continuation -> deadlock ("Not Responding").
        def _on_closing() -> bool:
            if not win_ref["allow_close"] and win_ref["busy"]:
                if not _confirm_native_yes_no(
                    "Khmer Animator AI Studio",
                    "កម្មវិធីកំពុង Export វីដេអូ ឬបង្កើតសម្លេង!\nតើអ្នកពិតជាចង់បិទកម្មវិធីឥឡូវនេះមែនទេ?",
                ):
                    return False  # False cancels close in pywebview
            _save_window_bounds(data_dir, win_bounds)
            return True

        win.events.resized += _on_resized
        win.events.moved += _on_moved
        win.events.closing += _on_closing
        if on_window:
            on_window(win)
        if on_closed:
            win.events.closed += on_closed

        def _on_start() -> None:
            if not boot_target_loader:
                return
            try:
                def _set_splash(msg: str) -> None:
                    safe = msg.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ")
                    try:
                        win.evaluate_js(f"const el=document.getElementById('splashMsg'); if(el) el.textContent='{safe}';")
                    except Exception:
                        pass

                _set_splash("កំពុងភ្ជាប់ផ្ទាំងស្ទូឌីយោ...")
                target_url = boot_target_loader()
                if target_url:
                    win.load_url(target_url)
            except Exception as exc:
                if win_ctl is not None and callable(win_ctl.get("is_closing")) and win_ctl["is_closing"]():
                    return
                msg = str(exc).replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ")
                try:
                    win.evaluate_js(f"const el=document.getElementById('splashMsg'); if(el){{ el.style.color='#fca5a5'; el.textContent='⚠ មានបញ្ហាក្នុងការចាប់ផ្តើម៖ {msg}'; }}")
                except Exception:
                    pass
                _show_native_error("Khmer Animator AI Studio", f"មិនអាចចាប់ផ្តើម Backend បានទេ៖\n\n{exc}")
                win_ref["allow_close"] = True
                try:
                    win.destroy()
                except Exception:
                    pass

        webview.start(
            _on_start if boot_target_loader else None,
            gui="edgechromium" if sys.platform == "win32" else None,
            debug=False,
            private_mode=False,
            storage_path=str(storage_dir),
            icon=icon_file,
        )
        return True, ""
    except Exception as exc:
        return False, str(exc)


def _start_optional_tray(server_mgr: StudioServerManager, version: str, on_quit: Any, on_show: Any) -> Any:
    try:
        import pystray  # type: ignore[import-not-found]
        from PIL import Image
    except Exception:
        return None

    img = None
    for cand in (server_mgr.app_root.parent / "app.ico", server_mgr.app_root / "python-app" / "app.ico", server_mgr.app_root / "public" / "icon.png"):
        if cand.is_file():
            try:
                img = Image.open(cand).resize((32, 32))
                break
            except Exception:
                continue
    if img is None:
        img = Image.new("RGBA", (32, 32), (255, 233, 122, 255))

    tray_stopped = threading.Event()

    def _safe_stop_tray(icon: Any) -> None:
        if tray_stopped.is_set():
            return
        tray_stopped.set()
        try:
            icon.stop()
        except Exception:
            pass

    def _restart(_icon: Any, _item: Any) -> None:
        server_mgr.start()
        wait_for_health(server_mgr.url, timeout_s=20.0)

    def _quit(icon: Any, _item: Any) -> None:
        _safe_stop_tray(icon)
        on_quit()

    menu = pystray.Menu(
        pystray.MenuItem("Open Khmer Animator Studio", lambda _i, _m: on_show()),
        pystray.MenuItem("Restart Backend", _restart),
        pystray.MenuItem("Quit", _quit),
    )
    tray = pystray.Icon("KhmerAnimatorStudio", img, f"Khmer Animator AI Studio v{version}", menu)
    tray._kas_safe_stop = lambda: _safe_stop_tray(tray)  # type: ignore[attr-defined]
    threading.Thread(target=tray.run, daemon=True).start()
    return tray


def main(argv: list[str] | None = None) -> int:
    ensure_safe_stdio()
    parser = argparse.ArgumentParser(description="Khmer Animator AI Studio — Python Desktop App")
    parser.add_argument("--app-root", default=None, help="Override khmer-animator-studio root path")
    parser.add_argument("--preferred-port", type=int, default=4173)
    parser.add_argument("--profile", default=os.environ.get("KAS_HARDWARE_PROFILE", "auto"))
    parser.add_argument("--smoke-test", action="store_true")
    parser.add_argument("--check-updates", action="store_true")
    parser.add_argument("--no-window", action="store_true")
    parser.add_argument("--wait-lock", action="store_true", help="Wait briefly for previous instance lock on restart")
    args = parser.parse_args(argv)

    data_dir = get_data_dir()
    if not args.smoke_test and not args.check_updates:
        apply_rollback_if_requested(data_dir)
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
    lock_wait = 12.0 if args.wait_lock else 0.8
    if not lock.acquire(wait_seconds=lock_wait):
        if not _focus_existing_window("Khmer Animator AI Studio"):
            _show_native_error(
                "Khmer Animator AI Studio",
                "កម្មវិធី Khmer Animator AI Studio កំពុងបើករួចហើយ!",
            )
        return 0

    _cleanup_orphan_backend(data_dir)
    port = find_free_loopback_port(args.preferred_port)
    mgr = StudioServerManager(app_root, port, hw, version, data_dir=data_dir)
    stop_event = threading.Event()
    win_holder: dict[str, Any] = {"win": None}
    win_ctl: dict[str, Any] = {"is_closing": stop_event.is_set}
    relaunch_flag: dict[str, bool] = {"yes": False}
    pending_installer: dict[str, str] = {"path": ""}

    if not find_node_binary(app_root):
        lock.release()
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

    def _destroy_window_cleanly(force: bool = True) -> None:
        if force and callable(win_ctl.get("force_close")):
            try:
                win_ctl["force_close"]()
            except Exception:
                pass
        stop_event.set()
        win = win_holder.get("win")
        if win is not None:
            def _do_destroy() -> None:
                try:
                    win.destroy()
                except Exception:
                    pass
            threading.Thread(target=_do_destroy, daemon=True).start()

    def _request_quit() -> None:
        _destroy_window_cleanly(force=True)

    def _request_restart() -> None:
        relaunch_flag["yes"] = True
        _destroy_window_cleanly(force=True)

    def _request_install_update(installer_path: str) -> None:
        pending_installer["path"] = installer_path
        _destroy_window_cleanly(force=True)

    tray_ref = _start_optional_tray(mgr, version, _request_quit, _show_window)

    def _notify_user(note_title: str, note_body: str) -> bool:
        if tray_ref is None:
            return False
        try:
            tray_ref.notify(note_body or note_title, note_title)
            return True
        except Exception:
            return False

    try:
        if args.no_window:
            mgr.start()
            if not wait_for_health(mgr.url, timeout_s=25.0):
                raise RuntimeError(f"Could not reach Khmer Animator backend at {mgr.url}")
            while not stop_event.is_set():
                stop_event.wait(0.5)
        else:
            # Start backend in parallel while Edge WebView2 initializes (saves 1-2s on every launch!)
            boot_err: dict[str, Exception | None] = {"exc": None}
            boot_done = threading.Event()

            def _parallel_boot() -> None:
                try:
                    mgr.start()
                    if not wait_for_health(mgr.url, timeout_s=25.0, cancel_event=stop_event):
                        if not stop_event.is_set():
                            raise RuntimeError(f"Could not reach Khmer Animator backend at {mgr.url}")
                except Exception as exc:
                    if not stop_event.is_set():
                        boot_err["exc"] = exc
                finally:
                    boot_done.set()

            threading.Thread(target=_parallel_boot, daemon=True).start()

            def _boot_backend_and_url() -> str:
                deadline = time.monotonic() + 28.0
                while not boot_done.is_set():
                    if stop_event.is_set():
                        return ""
                    if time.monotonic() >= deadline:
                        raise RuntimeError("Backend startup timed out.")
                    boot_done.wait(timeout=0.15)
                if stop_event.is_set():
                    return ""
                if boot_err["exc"] is not None:
                    raise boot_err["exc"]
                shell_path = app_root / "public" / "desktop-shell.html"
                return f"{mgr.url}/desktop-shell.html" if shell_path.is_file() else mgr.url

            ok, err_msg = _run_pywebview(
                None,
                f"Khmer Animator AI Studio v{version}",
                version,
                data_dir,
                app_root=app_root,
                on_window=lambda w: win_holder.__setitem__("win", w),
                on_closed=stop_event.set,
                on_restart=_request_restart,
                on_install_update=_request_install_update,
                on_notify=_notify_user,
                boot_target_loader=_boot_backend_and_url,
                win_ctl=win_ctl,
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
        if tray_ref is not None:
            try:
                safe_stop = getattr(tray_ref, "_kas_safe_stop", None)
                if callable(safe_stop):
                    safe_stop()
                else:
                    tray_ref.stop()
            except Exception:
                pass
        mgr.stop()
        lock.release()
    if pending_installer["path"]:
        try:
            exe_path = Path(pending_installer["path"])
            if exe_path.is_file():
                target_app_exe = Path(sys.executable).resolve() if is_frozen() else (Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "KhmerAnimatorStudio" / "KhmerAnimatorStudio.exe")
                _launch_detached_installer(exe_path, target_app_exe, data_dir)
        except Exception as exc:
            _append_update_log(data_dir, f"pending_installer error: {exc}")
    elif relaunch_flag["yes"]:
        try:
            time.sleep(0.35)
            cmd = [sys.executable, "--wait-lock"] if is_frozen() else [sys.executable, str(Path(__file__).resolve()), "--wait-lock"]
            flags = (subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP) if sys.platform == "win32" else 0
            subprocess.Popen(
                cmd,
                cwd=str(Path(sys.executable).resolve().parent if is_frozen() else app_root),
                close_fds=True,
                creationflags=flags,
            )
            _append_update_log(data_dir, "Relaunched app after in-place update")
        except Exception as exc:
            _append_update_log(data_dir, f"In-place relaunch failed: {exc}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
