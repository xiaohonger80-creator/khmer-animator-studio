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
# Strict safety guard: never ship Ed25519 private signing keys or private voice clips inside user builds!
Get-ChildItem -Path "$AppServer" -Recurse -File -Include "*private*.pem" -ErrorAction SilentlyContinue | ForEach-Object {
    throw "SECURITY ABORT: Private key file found inside build output: $($_.FullName)"
}
if (Test-Path "$AppServer\voices") {
    Remove-Item -Recurse -Force "$AppServer\voices"
}
Copy-Item "$Root\public" "$AppServer\public" -Recurse -Force
if (Test-Path "$SpecDir\BUYER_README_KM.txt") {
    Copy-Item "$SpecDir\BUYER_README_KM.txt" "$Root\dist-python\KhmerAnimatorStudio\BUYER_README_KM.txt" -Force
}
if (Test-Path "$SpecDir\app.ico") {
    Copy-Item "$SpecDir\app.ico" "$Root\dist-python\KhmerAnimatorStudio\app.ico" -Force
}

# Bundle portable Node.js runtime so buyers do NOT need to install Node.js separately
$NodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($NodeCmd -and (Test-Path $NodeCmd.Source)) {
    $NodeDir = "$Root\dist-python\KhmerAnimatorStudio\node"
    New-Item -ItemType Directory -Force -Path $NodeDir | Out-Null
    Copy-Item $NodeCmd.Source (Join-Path $NodeDir "node.exe") -Force
    Write-Host "Bundled node.exe from $($NodeCmd.Source)"
}

# Bundle portable FFmpeg runtime when available (opt out via KAS_SKIP_FFMPEG=1)
if ($env:KAS_SKIP_FFMPEG -ne "1") {
    $FfmpegCmd = Get-Command ffmpeg -ErrorAction SilentlyContinue
    if ($FfmpegCmd -and (Test-Path $FfmpegCmd.Source)) {
        $FfmpegDir = "$Root\dist-python\KhmerAnimatorStudio\ffmpeg"
        New-Item -ItemType Directory -Force -Path $FfmpegDir | Out-Null
        Copy-Item $FfmpegCmd.Source (Join-Path $FfmpegDir "ffmpeg.exe") -Force
        Write-Host "Bundled ffmpeg.exe from $($FfmpegCmd.Source)"
    } else {
        Write-Host "ffmpeg.exe not found on PATH; skipping bundle."
    }
}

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

# Optional Authenticode Code Signing when certificate env vars are provided
$SignTool = Get-Command signtool -ErrorAction SilentlyContinue
if ($SignTool -and $env:KAS_SIGN_CERT_PFX -and (Test-Path $env:KAS_SIGN_CERT_PFX)) {
    Write-Host "Signing KhmerAnimatorStudio.exe..."
    & $SignTool.Source sign /f $env:KAS_SIGN_CERT_PFX /p $env:KAS_SIGN_CERT_PASS /tr http://timestamp.digicert.com /td sha256 /fd sha256 "$Root\dist-python\KhmerAnimatorStudio\KhmerAnimatorStudio.exe"
    if ($LASTEXITCODE -ne 0) { throw "Code signing failed for KhmerAnimatorStudio.exe" }
} else {
    Write-Host "Code signing skipped (set KAS_SIGN_CERT_PFX and KAS_SIGN_CERT_PASS to enable Authenticode signing)."
}

$Iscc = Get-Command iscc -ErrorAction SilentlyContinue
$IsccPath = if ($Iscc) { $Iscc.Source } else {
    @(
        "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe",
        "C:\Program Files (x86)\Inno Setup 6\ISCC.exe",
        "C:\Program Files\Inno Setup 6\ISCC.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if ($IsccPath) {
    Write-Host "Compiling Inno Setup installer using $IsccPath ..."
    & $IsccPath "/DAppVersion=$Version" "$SpecDir\installer.iss"
    if ($LASTEXITCODE -ne 0) { throw "Inno Setup compilation failed" }
    if ($SignTool -and $env:KAS_SIGN_CERT_PFX -and (Test-Path $env:KAS_SIGN_CERT_PFX)) {
        Get-ChildItem "$Root\installer_out\*.exe" | ForEach-Object {
            Write-Host "Signing installer $($_.Name)..."
            & $SignTool.Source sign /f $env:KAS_SIGN_CERT_PFX /p $env:KAS_SIGN_CERT_PASS /tr http://timestamp.digicert.com /td sha256 /fd sha256 $_.FullName
            if ($LASTEXITCODE -ne 0) { throw "Code signing failed for $($_.Name)" }
        }
    }
} else {
    Write-Host "Inno Setup (iscc) not found; skipping installer compilation (dist-python\KhmerAnimatorStudio is ready)."
}

Write-Host "Python desktop build completed successfully."
