# -*- mode: python ; coding: utf-8 -*-
"""Lean PyInstaller --onedir spec for Khmer Animator AI Studio (Python Desktop Shell)."""

from pathlib import Path
from PyInstaller.utils.hooks import collect_all, collect_data_files

SPEC_DIR = Path(SPECPATH).resolve()
ROOT = SPEC_DIR.parent

datas = []
binaries = []
hiddenimports = [
    "zoneinfo",
    "tzdata",
    "certifi",
    "psutil",
    "httpx",
    "bottle",
    "proxy_tools",
    "pystray",
    "PIL",
]

datas += collect_data_files("certifi")
datas += collect_data_files("tzdata")

for pkg in ("webview", "pythonnet", "clr_loader", "pystray"):
    p_datas, p_bins, p_hiddens = collect_all(pkg)
    datas += p_datas
    binaries += p_bins
    hiddenimports += p_hiddens

excludes = [
    "torch",
    "torchaudio",
    "torchvision",
    "transformers",
    "numpy",
    "pandas",
    "scipy",
    "matplotlib",
    "sklearn",
    "numba",
    "llvmlite",
    "cv2",
    "PySide6",
    "PyQt5",
    "gradio",
    "playwright",
    "faster_whisper",
    "onnxruntime",
    "ctranslate2",
]

a = Analysis(
    [str(SPEC_DIR / "app.py")],
    pathex=[str(SPEC_DIR)],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[str(SPEC_DIR / "runtime_utf8.py")],
    excludes=excludes,
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="KhmerAnimatorStudio",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,
    icon=str(SPEC_DIR / "app.ico") if (SPEC_DIR / "app.ico").is_file() else None,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name="KhmerAnimatorStudio",
)
