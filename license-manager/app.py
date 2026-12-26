"""Standalone Admin License Manager Desktop App for Khmer Animator AI Studio.

Completely separate from the User Video Maker app (`KhmerAnimatorStudio.exe`).
- Uses the exact same Ed25519 private key in %LOCALAPPDATA%\\KhmerAnimatorStudio\\admin-keys\\ed25519-private.pem
- Stores issued license history strictly in %LOCALAPPDATA%\\KhmerAnimatorStudio\\admin-keys\\licenses.db
- Generates byte-for-byte compatible `KAS1.<payload>.<sig>` tokens for plans: 1w, 1m, 3m, 6m, lifetime.
- Never shipped inside the user video app or public GitHub Releases.
"""

from __future__ import annotations

import argparse
import base64
import csv
import io
import json
import os
import re
import secrets
import shutil
import socket
import sqlite3
import subprocess
import sys
import threading
import time
import webbrowser
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

APP_VERSION = "1.0.0"
MACHINE_ID_RE = re.compile(r"^KAS-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$")
PLANS: dict[str, dict[str, Any]] = {
    "1w": {"label": "1 Week", "days": 7},
    "1m": {"label": "1 Month", "days": 30},
    "3m": {"label": "3 Months", "days": 90},
    "6m": {"label": "6 Months", "days": 180},
    "lifetime": {"label": "Lifetime", "days": None},
}


class _NullStream:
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


def get_bundle_dir() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS).resolve()  # type: ignore[attr-defined]
    return Path(__file__).resolve().parent


def get_admin_keys_dir() -> Path:
    override = os.environ.get("KAS_ADMIN_KEYS_DIR", "").strip()
    if override:
        p = Path(override).expanduser().resolve()
    elif sys.platform == "win32":
        lad = os.environ.get("LOCALAPPDATA") or os.environ.get("APPDATA")
        p = (Path(lad) / "KhmerAnimatorStudio" / "admin-keys").resolve() if lad else (Path.home() / "KhmerAnimatorStudio" / "admin-keys")
    else:
        xdg = os.environ.get("XDG_DATA_HOME", "").strip()
        p = (Path(xdg) / "khmer-animator-studio" / "admin-keys").resolve() if xdg else (Path.home() / ".local" / "share" / "khmer-animator-studio" / "admin-keys")
    p.mkdir(parents=True, exist_ok=True)
    return p


def get_private_key_path() -> Path:
    override = os.environ.get("KAS_LICENSE_PRIVATE_KEY_PATH", "").strip()
    return Path(override).resolve() if override else (get_admin_keys_dir() / "ed25519-private.pem")


def get_public_key_export_path() -> Path:
    override = os.environ.get("KAS_LICENSE_PUBLIC_KEY_PATH", "").strip()
    if override:
        return Path(override).resolve()
    repo_pub = Path(__file__).resolve().parent.parent / "lib" / "keys" / "license-public.pem"
    return repo_pub if repo_pub.parent.parent.is_dir() else (get_admin_keys_dir() / "license-public.pem")


def get_db_path() -> Path:
    return get_admin_keys_dir() / "licenses.db"


def b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def b64url_decode(text: str) -> bytes:
    pad = "=" * ((4 - len(text) % 4) % 4)
    return base64.urlsafe_b64decode((text + pad).encode("ascii"))


def normalize_machine_id(mid: str) -> str:
    return re.sub(r"\s+", "", str(mid or "").strip().upper())


def init_db() -> None:
    conn = sqlite3.connect(str(get_db_path()))
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS issued_licenses (
                lid TEXT PRIMARY KEY,
                user_name TEXT NOT NULL,
                machine_id TEXT NOT NULL,
                plan TEXT NOT NULL,
                token TEXT NOT NULL,
                issued_at INTEGER NOT NULL,
                expires_at INTEGER,
                revoked INTEGER NOT NULL DEFAULT 0,
                notes TEXT NOT NULL DEFAULT ''
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


def init_keypair(force: bool = False) -> dict[str, Any]:
    priv_path = get_private_key_path()
    pub_path = get_public_key_export_path()
    if priv_path.is_file() and not force:
        priv = serialization.load_pem_private_key(priv_path.read_bytes(), password=None)
        pub_pem = priv.public_key().public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        )
        if not pub_path.is_file():
            pub_path.parent.mkdir(parents=True, exist_ok=True)
            pub_path.write_bytes(pub_pem)
        return {"created": False, "privateKeyPath": str(priv_path), "publicKeyPath": str(pub_path)}

    priv = Ed25519PrivateKey.generate()
    priv_pem = priv.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    pub_pem = priv.public_key().public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )
    priv_path.parent.mkdir(parents=True, exist_ok=True)
    pub_path.parent.mkdir(parents=True, exist_ok=True)
    priv_path.write_bytes(priv_pem)
    pub_path.write_bytes(pub_pem)
    return {"created": True, "privateKeyPath": str(priv_path), "publicKeyPath": str(pub_path)}


def _load_private_key() -> Ed25519PrivateKey:
    priv_path = get_private_key_path()
    if not priv_path.is_file():
        raise FileNotFoundError("Signing private key not found. Click 'Initialize Keypair' first.")
    key = serialization.load_pem_private_key(priv_path.read_bytes(), password=None)
    if not isinstance(key, Ed25519PrivateKey):
        raise ValueError("Invalid key type (expected Ed25519 private key)")
    return key


def generate_license(machine_id: str, name: str, plan: str, notes: str = "", issued_at_ms: int | None = None, persist: bool = True) -> dict[str, Any]:
    mid = normalize_machine_id(machine_id)
    if not MACHINE_ID_RE.match(mid):
        raise ValueError("Invalid Machine ID format (expected KAS-XXXX-XXXX-XXXX-XXXX)")
    clean_name = str(name or "").strip()
    if len(clean_name) < 2 or len(clean_name) > 80:
        raise ValueError("User name must be 2–80 characters")
    if plan not in PLANS:
        raise ValueError(f"Invalid plan '{plan}'. Allowed: {', '.join(PLANS.keys())}")

    now_ms = int(issued_at_ms if issued_at_ms is not None else time.time() * 1000)
    days = PLANS[plan]["days"]
    exp_ms = None if days is None else now_ms + int(days) * 86_400_000
    lid = f"lic_{secrets.token_hex(6)}"

    # Compact JSON matching Node.js JSON.stringify byte order cleanly
    payload = {
        "v": 1,
        "lid": lid,
        "name": clean_name,
        "mid": mid,
        "plan": plan,
        "iat": now_ms,
        "exp": exp_ms,
    }
    payload_bytes = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    payload_b64 = b64url_encode(payload_bytes)
    sig_bytes = _load_private_key().sign(payload_b64.encode("ascii"))
    token = f"KAS1.{payload_b64}.{b64url_encode(sig_bytes)}"

    if persist:
        init_db()
        conn = sqlite3.connect(str(get_db_path()))
        try:
            conn.execute(
                """
                INSERT INTO issued_licenses (lid, user_name, machine_id, plan, token, issued_at, expires_at, revoked, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
                """,
                (lid, clean_name, mid, plan, token, now_ms, exp_ms, str(notes or "")[:200]),
            )
            conn.commit()
        finally:
            conn.close()

    return {
        "lid": lid,
        "userName": clean_name,
        "machineId": mid,
        "plan": plan,
        "planLabel": PLANS[plan]["label"],
        "issuedAt": now_ms,
        "expiresAt": exp_ms,
        "token": token,
        "notes": str(notes or "")[:200],
    }


def verify_license(token: str, expected_name: str = "", expected_mid: str = "") -> dict[str, Any]:
    parts = str(token or "").strip().split(".")
    if len(parts) != 3 or parts[0] != "KAS1":
        return {"ok": False, "error": "Invalid license format"}
    _, payload_b64, sig_b64 = parts
    try:
        pub: Ed25519PublicKey = _load_private_key().public_key()
        pub.verify(b64url_decode(sig_b64), payload_b64.encode("ascii"))
    except Exception:
        return {"ok": False, "error": "Invalid or tampered signature"}

    try:
        payload = json.loads(b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        return {"ok": False, "error": "Corrupted payload"}

    if expected_mid and normalize_machine_id(payload.get("mid", "")) != normalize_machine_id(expected_mid):
        return {"ok": False, "error": "Machine ID mismatch"}
    if expected_name and str(payload.get("name", "")).strip().lower() != expected_name.strip().lower():
        return {"ok": False, "error": "User name mismatch"}

    exp = payload.get("exp")
    now_ms = int(time.time() * 1000)
    expired = exp is not None and int(exp) <= now_ms
    return {
        "ok": not expired,
        "expired": expired,
        "error": "License expired" if expired else "",
        "license": {
            **payload,
            "planLabel": PLANS.get(str(payload.get("plan")), {}).get("label", str(payload.get("plan"))),
            "daysLeft": None if exp is None else max(0, (int(exp) - now_ms + 86_399_999) // 86_400_000),
        },
    }


def list_licenses(query: str = "") -> list[dict[str, Any]]:
    init_db()
    conn = sqlite3.connect(str(get_db_path()))
    conn.row_factory = sqlite3.Row
    try:
        rows = conn.execute("SELECT * FROM issued_licenses ORDER BY issued_at DESC LIMIT 500").fetchall()
    finally:
        conn.close()
    q = query.strip().lower()
    now_ms = int(time.time() * 1000)
    out: list[dict[str, Any]] = []
    for r in rows:
        if q and q not in r["user_name"].lower() and q not in r["machine_id"].lower() and q not in r["plan"].lower():
            continue
        exp = r["expires_at"]
        expired = exp is not None and int(exp) <= now_ms
        status = "revoked" if r["revoked"] else ("expired" if expired else "active")
        out.append(
            {
                "lid": r["lid"],
                "userName": r["user_name"],
                "machineId": r["machine_id"],
                "plan": r["plan"],
                "planLabel": PLANS.get(r["plan"], {}).get("label", r["plan"]),
                "token": r["token"],
                "issuedAt": r["issued_at"],
                "expiresAt": exp,
                "daysLeft": None if exp is None else max(0, (int(exp) - now_ms + 86_399_999) // 86_400_000),
                "status": status,
                "revoked": bool(r["revoked"]),
                "notes": r["notes"],
            }
        )
    return out


def set_revoked(lid: str, revoked: bool) -> None:
    init_db()
    conn = sqlite3.connect(str(get_db_path()))
    try:
        conn.execute("UPDATE issued_licenses SET revoked = ? WHERE lid = ?", (1 if revoked else 0, lid))
        conn.commit()
    finally:
        conn.close()


def delete_license(lid: str) -> None:
    init_db()
    conn = sqlite3.connect(str(get_db_path()))
    try:
        conn.execute("DELETE FROM issued_licenses WHERE lid = ?", (lid,))
        conn.commit()
    finally:
        conn.close()


def export_csv() -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["lid", "user_name", "machine_id", "plan", "issued_at_iso", "expires_at_iso", "status", "notes", "token"])
    for item in list_licenses():
        iat_iso = datetime.fromtimestamp(item["issuedAt"] / 1000, timezone.utc).isoformat()
        exp_iso = "lifetime" if item["expiresAt"] is None else datetime.fromtimestamp(item["expiresAt"] / 1000, timezone.utc).isoformat()
        writer.writerow([item["lid"], item["userName"], item["machineId"], item["planLabel"], iat_iso, exp_iso, item["status"], item["notes"], item["token"]])
    return buf.getvalue()


class LicenseApiHandler(BaseHTTPRequestHandler):
    def log_message(self, _format: str, *_args: Any) -> None:
        return

    def _send_json(self, code: int, payload: Any) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(min(length, 256_000))
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/":
            ui_file = get_bundle_dir() / "ui" / "index.html"
            if not ui_file.is_file():
                self._send_json(500, {"error": "UI file missing"})
                return
            html = ui_file.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Content-Length", str(len(html)))
            self.end_headers()
            self.wfile.write(html)
            return

        if parsed.path == "/api/status":
            self._send_json(
                200,
                {
                    "version": APP_VERSION,
                    "hasPrivateKey": get_private_key_path().is_file(),
                    "privateKeyPath": str(get_private_key_path()),
                    "publicKeyPath": str(get_public_key_export_path()),
                    "dbPath": str(get_db_path()),
                    "plans": PLANS,
                },
            )
            return

        if parsed.path == "/api/licenses":
            q = ""
            if parsed.query.startswith("q="):
                from urllib.parse import unquote_plus
                q = unquote_plus(parsed.query[2:].split("&", 1)[0])
            self._send_json(200, {"licenses": list_licenses(q)})
            return

        if parsed.path == "/api/export-csv":
            data = export_csv().encode("utf-8-sig")
            self.send_response(200)
            self.send_header("Content-Type", "text/csv; charset=utf-8")
            self.send_header("Content-Disposition", 'attachment; filename="kas-licenses.csv"')
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        self._send_json(404, {"error": "Not found"})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        try:
            body = self._read_json()
        except Exception as exc:
            self._send_json(400, {"error": f"Invalid JSON: {exc}"})
            return

        try:
            if parsed.path == "/api/init-keys":
                self._send_json(200, init_keypair(force=False))
                return
            if parsed.path == "/api/generate":
                lic = generate_license(
                    machine_id=str(body.get("machineId") or ""),
                    name=str(body.get("name") or ""),
                    plan=str(body.get("plan") or "1m"),
                    notes=str(body.get("notes") or ""),
                )
                self._send_json(201, {"ok": True, "license": lic})
                return
            if parsed.path == "/api/verify":
                self._send_json(
                    200,
                    verify_license(
                        token=str(body.get("token") or ""),
                        expected_name=str(body.get("name") or ""),
                        expected_mid=str(body.get("machineId") or ""),
                    ),
                )
                return
            if parsed.path == "/api/revoke":
                set_revoked(str(body.get("lid") or ""), bool(body.get("revoked", True)))
                self._send_json(200, {"ok": True})
                return
            if parsed.path == "/api/delete":
                delete_license(str(body.get("lid") or ""))
                self._send_json(200, {"ok": True})
                return
            self._send_json(404, {"error": "Not found"})
        except Exception as exc:
            self._send_json(400, {"error": str(exc)})


def find_free_port(preferred: int = 4185) -> int:
    for candidate in (preferred, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                s.bind(("127.0.0.1", candidate))
                return int(s.getsockname()[1])
            except OSError:
                continue
    raise RuntimeError("No free loopback port")


def _find_browser() -> str | None:
    for c in (
        shutil.which("msedge"),
        shutil.which("chrome"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    ):
        if c and Path(c).is_file():
            return c
    return None


def main(argv: list[str] | None = None) -> int:
    ensure_safe_stdio()
    parser = argparse.ArgumentParser(description="Khmer Animator Studio — Admin License Manager")
    parser.add_argument("--smoke-test", action="store_true")
    parser.add_argument("--no-window", action="store_true")
    parser.add_argument("--port", type=int, default=4185)
    args = parser.parse_args(argv)

    init_db()
    if args.smoke_test:
        assert (get_bundle_dir() / "ui" / "index.html").is_file(), "UI index.html missing"
        print(
            json.dumps(
                {
                    "ok": True,
                    "app": "license-manager",
                    "version": APP_VERSION,
                    "hasPrivateKey": get_private_key_path().is_file(),
                    "plans": list(PLANS.keys()),
                }
            )
        )
        return 0

    port = find_free_port(args.port)
    url = f"http://127.0.0.1:{port}"
    server = ThreadingHTTPServer(("127.0.0.1", port), LicenseApiHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    try:
        if args.no_window:
            while True:
                time.sleep(0.5)
        try:
            import webview  # type: ignore[import-not-found]

            webview.create_window("KAS License Manager (Admin Only)", url, width=1060, height=760, min_size=(820, 580), background_color="#0b101b")
            webview.start()
        except Exception:
            browser = _find_browser()
            if browser:
                prof = get_admin_keys_dir() / "browser-profile"
                prof.mkdir(parents=True, exist_ok=True)
                started = time.monotonic()
                proc = subprocess.Popen(
                    [browser, f"--user-data-dir={prof}", "--no-first-run", "--no-default-browser-check", "--disable-extensions", f"--app={url}", "--window-size=1060,760"]
                )
                proc.wait()
                if (time.monotonic() - started) < 3.0:
                    while True:
                        time.sleep(0.5)
            else:
                webbrowser.open(url)
                while True:
                    time.sleep(0.5)
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
