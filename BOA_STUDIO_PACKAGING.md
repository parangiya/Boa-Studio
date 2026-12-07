# BOA Studio — Architecture, Branding & Cross-Platform Packaging Guide

**Product:** BOA Studio v0.1  
**Interactive Shell:** BOA IDLE (`Boa Interactive Shell v0.1`)  
**Language:** Boa (`.boa` source, `.boc` bytecode)

---

## 1. Logo Extraction & Brand Assets

The official BOA Studio snake emblem was extracted cleanly without any "BOA" wordmark underneath or beside it into transparent PNG and Windows ICO files:

- Web favicon, menu header, sidebar branding, splash screen & About modal: `public/assets/boa-emblem.png` (and `public/assets/boa-icon.png`)
- Native Tauri application icons:
  - `src-tauri/icons/32x32.png`
  - `src-tauri/icons/128x128.png`
  - `src-tauri/icons/128x128@2x.png`
  - `src-tauri/icons/icon.ico`

---

## 2. Boa Language Engine Architecture

Because this web container does not include `rustc`, `cargo`, or pre-existing Rust `boa-*` crates on disk, BOA Studio ships a genuine Boa v0.1 compiler/runtime stack in `src/boa/` wired to the Express API server (`server.ts`, `server/workspace.ts`):

- **Lexer (`src/boa/lexer.ts`)**: Tokenizes Boa keywords (`let`, `const`, `fn`, `return`, `if`, `else`, `for`, `in`, `while`, `import`, `true`, `false`, `null`, `break`, `continue`), operators, comments, and indented / braced blocks.
- **Parser (`src/boa/parser.ts`)**: Recursive-descent + Pratt parser producing typed ASTs with exact line/column spans.
- **Semantic Analyzer (`src/boa/semantic.ts`)**: Checks undeclared identifiers, `const` immutability, duplicate declarations, control-flow placement, and stdlib imports.
- **AST Interpreter & BOA IDLE (`src/boa/interpreter.ts`)**: Tree-walking evaluator + persistent `BoaReplSession`.
- **Bytecode Compiler, Disassembler & Stack VM (`src/boa/compiler.ts`, `src/boa/disassembler.ts`, `src/boa/vm.ts`)**: Emits `BOA\x01` `.boc` binaries, disassembles opcodes, and executes on a step-guarded stack VM.
- **Standard Library (`src/boa/stdlib.ts`)**: Implements `math`, `strings`, `collections`, `files`, `time`, `random`, `json`, `system`, `os`, `processes`, and `networking`.

---

## 3. Native Desktop Packaging (Windows, Linux, macOS via Tauri 2)

> **Important Truthfulness Note:** Native `.exe`, `.msi`, `.AppImage`, `.deb`, `.rpm`, and `.dmg` binaries cannot be compiled inside this cloud web container because `rustc`/`cargo` and platform SDKs are absent. Complete Tauri 2 configurations (`src-tauri/`), local build scripts (`scripts/`), and GitHub Actions CI (`.github/workflows/release.yml`) are included to build them cleanly on target machines or CI runners.

### A. Windows (`.exe` NSIS Installer & `.msi`)
1. Install **Rust** (`x86_64-pc-windows-msvc`), **Microsoft C++ Build Tools**, and **Node.js 22+**.
2. Run:
   ```powershell
   ./scripts/build-desktop.ps1
   ```
3. Outputs:
   - `src-tauri/target/x86_64-pc-windows-msvc/release/boa-studio.exe`
   - `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/BOA Studio_0.1.0_x64-setup.exe`
   - `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/msi/BOA Studio_0.1.0_x64_en-US.msi`

### B. Linux (`.AppImage`, `.deb`, `.rpm`)
1. Install Tauri system prerequisites (Ubuntu/Debian):
   ```bash
   sudo apt-get update && sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf
   ```
2. Run:
   ```bash
   chmod +x scripts/build-desktop.sh && ./scripts/build-desktop.sh
   ```
3. Outputs under `src-tauri/target/release/bundle/`:
   - `appimage/BOA Studio_0.1.0_amd64.AppImage`
   - `deb/boa-studio_0.1.0_amd64.deb`
   - `rpm/boa-studio-0.1.0-1.x86_64.rpm`

### C. macOS (`.app`, `.dmg` — Apple Silicon & Intel)
1. Install Xcode Command Line Tools (`xcode-select --install`) and Rust (`aarch64-apple-darwin` and/or `x86_64-apple-darwin`).
2. Run `npx tauri build --target aarch64-apple-darwin` (or `--target universal-apple-darwin`).
3. Outputs under `src-tauri/target/<arch>/release/bundle/`:
   - `macos/BOA Studio.app`
   - `dmg/BOA Studio_0.1.0_aarch64.dmg`
4. **Signing & Notarization**: For public macOS Gatekeeper distribution outside local builds, configure `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, and `APPLE_TEAM_ID` in CI or local environment variables before `tauri build`.

### D. Automated Multi-OS Builds (GitHub Actions)
Push a tag `v0.1.0` (or trigger `workflow_dispatch`) to run `.github/workflows/release.yml`, which builds Windows, Linux, and macOS ARM64/x64 installers in parallel.
