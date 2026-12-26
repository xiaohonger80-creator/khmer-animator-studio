$ErrorActionPreference = "Stop"

$SpecDir = $PSScriptRoot
$Root = Split-Path -Parent $SpecDir
Set-Location $Root

$Version = (node -e "console.log(require('./package.json').version)").Trim()
Write-Host "Building Khmer Animator AI Studio Python App v$Version (--onedir)..."

if (Test-Path "$Root\build-python") { Remove-Item -Recurse -Force "$Root\build-python" }
if (Test-Path "$Root\dist-python") { Remove-Item -Recurse -Force "$Root\dist-python" }

python -m PyInstaller --clean --noconfirm `
  --workpath "$Root\build-python" `
  --distpath "$Root\dist-python" `
  "$SpecDir\khmer_animator.spec"
if ($LASTEXITCODE -ne 0) { throw "PyInstaller build failed" }

# Copy shared Web/Node app-server into dist-python\KhmerAnimatorStudio\app-server so Web & Python App stay 100% identical
$AppServer = "$Root\dist-python\KhmerAnimatorStudio\app-server"
New-Item -ItemType Directory -Force -Path $AppServer | Out-Null
foreach ($f in @("package.json", "server.js", "cluster-server.js", "worker-jobs.js")) {
    Copy-Item "$Root\$f" "$AppServer\$f" -Force
}
Copy-Item "$Root\lib" "$AppServer\lib" -Recurse -Force
Get-ChildItem -Path "$AppServer\lib" -Recurse -Directory -Filter "__pycache__" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
# Strict safety guard: never ship Ed25519 private signing keys inside user builds!
Get-ChildItem -Path "$AppServer" -Recurse -File -Include "*private*.pem" -ErrorAction SilentlyContinue | ForEach-Object {
    throw "SECURITY ABORT: Private key file found inside build output: $($_.FullName)"
}
Copy-Item "$Root\public" "$AppServer\public" -Recurse -Force

$RuntimeMods = Join-Path $AppServer "node_modules"
New-Item -ItemType Directory -Force -Path $RuntimeMods | Out-Null
foreach ($dep in @("@anthropic-ai", "@fontsource", "mp4-muxer")) {
    $src = Join-Path "$Root\node_modules" $dep
    if (Test-Path $src) {
        Copy-Item $src (Join-Path $RuntimeMods $dep) -Recurse -Force
    }
}

Write-Host "Running packaged executable smoke test..."
& "$Root\dist-python\KhmerAnimatorStudio\KhmerAnimatorStudio.exe" --smoke-test
if ($LASTEXITCODE -ne 0) { throw "Packaged exe smoke test failed" }

$Iscc = Get-Command iscc -ErrorAction SilentlyContinue
if ($Iscc) {
    Write-Host "Compiling Inno Setup installer..."
    & $Iscc.Source "/DAppVersion=$Version" "$SpecDir\installer.iss"
    if ($LASTEXITCODE -ne 0) { throw "Inno Setup compilation failed" }
} else {
    Write-Host "Inno Setup (iscc) not found; skipping installer compilation (dist-python\KhmerAnimatorStudio is ready)."
}

Write-Host "Python desktop build completed successfully."
