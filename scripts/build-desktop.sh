#!/usr/bin/env bash
set -euo pipefail

echo "=== BOA Studio Cross-Platform Desktop Build (Linux / macOS) ==="
command -v cargo >/dev/null 2>&1 || {
  echo "Error: Rust toolchain (cargo/rustc) is not installed. Install from https://rustup.rs/"
  exit 1
}
command -v npm >/dev/null 2>&1 || {
  echo "Error: Node.js / npm is not installed."
  exit 1
}

npm ci
npm run build

if ! npx tauri --version >/dev/null 2>&1; then
  echo "Installing @tauri-apps/cli..."
  npm install -D @tauri-apps/cli
fi

echo "Building native desktop bundle..."
npx tauri build
echo "Build artifacts written to src-tauri/target/release/bundle/"
