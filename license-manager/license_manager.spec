# -*- mode: python ; coding: utf-8 -*-
"""Lean PyInstaller --onedir spec for standalone Admin License Manager."""

from pathlib import Path

SPEC_DIR = Path(SPECPATH).resolve()

a = Analysis(
    [str(SPEC_DIR / "app.py")],
    pathex=[str(SPEC_DIR)],
    binaries=[],
    datas=[(str(SPEC_DIR / "ui"), "ui")],
    hiddenimports=["cryptography", "sqlite3", "csv"],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[str(SPEC_DIR / "runtime_utf8.py")],
    excludes=[
        "torch", "torchaudio", "torchvision", "transformers", "numpy", "pandas",
        "scipy", "matplotlib", "sklearn", "numba", "llvmlite", "cv2",
        "PySide6", "PyQt5", "gradio", "playwright", "faster_whisper", "onnxruntime",
    ],
    noarchive=False,
)

pyz = PYZ(a.pure)
exe = EXE(
    pyz, a.scripts, [], exclude_binaries=True, name="LicenseManager",
    debug=False, bootloader_ignore_signals=False, strip=False, upx=False, console=False,
)
coll = COLLECT(exe, a.binaries, a.datas, strip=False, upx=False, name="LicenseManager")
