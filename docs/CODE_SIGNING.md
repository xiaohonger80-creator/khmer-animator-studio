# Windows Code Signing Setup (Fix Smart App Control Warnings)

Windows 11 **Smart App Control** blocks any `.exe` installer that is not digitally signed by a trusted publisher.

## Recommended Providers
- **Azure Trusted Signing** (best low-cost option for indie developers)
- **Certum Open Source / Standard Code Signing**
- **DigiCert / Sectigo OV or EV Certificate**

## Enable Automatic Signing in GitHub Actions
The workflow [`.github/workflows/release.yml`](../.github/workflows/release.yml) is already configured to sign every release automatically once these two **GitHub Repository Secrets** are set:

1. Open your repo on GitHub → **Settings → Secrets and variables → Actions**
2. Add:
   - `CSC_LINK`: Base64-encoded contents of your `.pfx` / `.p12` certificate file (or HTTPS URL)
   - `CSC_KEY_PASSWORD`: Password for that certificate file
3. Run `push_to_git.bat` and bump the version (`p` / `m` / `M`).
4. GitHub Actions will build, sign, and publish `Khmer-Animator-Studio-Setup-x.x.x.exe` cleanly.

## Without a Certificate
Users can run **`start-app-window.bat`** (uses Microsoft Edge / Google Chrome `--app` mode, which is already signed by Microsoft/Google and never blocked by Smart App Control).
