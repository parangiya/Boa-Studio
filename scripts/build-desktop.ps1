$ErrorActionPreference = "Stop"

Write-Host "=== BOA Studio Windows Desktop Build (.exe / .msi) ==="
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    Write-Error "Rust toolchain (cargo/rustc) is not installed. Install via https://rustup.rs/"
}

npm ci
npm run build

npx tauri build --target x86_64-pc-windows-msvc
Write-Host "Windows installers generated under src-tauri/target/x86_64-pc-windows-msvc/release/bundle/"
