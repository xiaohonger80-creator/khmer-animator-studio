$ErrorActionPreference = "Stop"
$SpecDir = $PSScriptRoot
$Root = Split-Path -Parent $SpecDir
Set-Location $Root

if (Test-Path "$Root\build-license-manager") { Remove-Item -Recurse -Force "$Root\build-license-manager" }
if (Test-Path "$Root\dist-license-manager") { Remove-Item -Recurse -Force "$Root\dist-license-manager" }

python -m PyInstaller --clean --noconfirm `
  --workpath "$Root\build-license-manager" `
  --distpath "$Root\dist-license-manager" `
  "$SpecDir\license_manager.spec"
if ($LASTEXITCODE -ne 0) { throw "PyInstaller build failed" }

& "$Root\dist-license-manager\LicenseManager\LicenseManager.exe" --smoke-test
if ($LASTEXITCODE -ne 0) { throw "Smoke test failed" }

Remove-Item -Recurse -Force "$Root\build-license-manager" -ErrorAction SilentlyContinue
Write-Host "LicenseManager.exe built cleanly at dist-license-manager\LicenseManager\LicenseManager.exe"
