# BOA Studio

**The official development environment for the Boa programming language.**

Boa is a beginner-friendly, general-purpose programming language project intended to grow from everyday scripting and learning into professional software development and, over time, AI-related development. BOA Studio brings the Boa development experience into a cross-platform desktop application.

> **Status: Early development — v0.1.0**
>
> BOA Studio and the Boa language are actively evolving. Features, APIs, project formats and installation steps may change between releases. Do not assume every planned capability (including full AI model training, GPU acceleration or production deployment tooling) is available in this version.


## Official documentation and downloads

- **Documentation website:** [Boa Documentation](https://parangiya.github.io/Boa-Studio/)
- **Download BOA Studio:** [Official downloads page](https://parangiya.github.io/Boa-Studio/downloads.html)
- **GitHub Releases:** [Download installers and read release notes](https://github.com/parangiya/Boa-Studio/releases)

The documentation source is maintained in the [`docs/` folder](docs/). To publish the website, configure GitHub Pages to deploy from the `main` branch and the `/docs` folder in the repository's Pages settings.

---

---

## Contents

- [What is BOA Studio?](#what-is-boa-studio)
- [Current capabilities](#current-capabilities)
- [Downloads](#downloads)
- [Installation](#installation)
- [System requirements](#system-requirements)
- [Optional Gemini AI configuration](#optional-gemini-ai-configuration)
- [For developers](#for-developers)
- [Documentation & Learning](#Documentation-&-Learning)
- [Project structure](#project-structure)
- [Boa project files](#boa-project-files)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing and support](#contributing-and-support)
- [BOA Studio Preview](#BOA-Studio-Preview)

---

## What is BOA Studio?

BOA Studio is the official IDE and interactive development environment for Boa. The repository contains the Boa language implementation under `src/boa/`, the Studio frontend, and a Tauri 2 desktop application shell.

The long-term goal of Boa is to offer one approachable language and toolchain for:

- Learning programming and writing everyday scripts.
- Building utilities and desktop software.
- Developing backend services and developer tools.
- Working with data and, as the ecosystem matures, building AI-powered applications and machine-learning projects.

These are project goals, not a claim that every listed use case is fully supported by v0.1.0.

## Current capabilities

The current codebase includes:

- A Boa lexer, parser and abstract syntax tree.
- Semantic checking and diagnostics.
- A Boa interpreter and stack-based virtual machine.
- Compilation to the Boa `.boc` bytecode format and bytecode disassembly.
- A standard-library documentation catalog.
- Boa IDLE / REPL session support.
- Project and file management in the Studio workspace.
- A Tauri 2 desktop application for Windows, Linux and macOS.
- Optional Gemini-powered features when a server-side API key is configured.

See the source in [`src/boa/`](src/boa/) for the language implementation. Exact language syntax and supported standard-library modules should be checked against the current source and documentation.

## Downloads

**Official downloads:** [GitHub Releases](https://github.com/parangiya/Boa-Studio/releases)

Choose the installer for your operating system from the latest published release.

| Platform | Available release formats |
|---|---|
| Windows x64 | NSIS installer (`.exe`) and MSI installer (`.msi`) |
| Linux x64 | AppImage (`.AppImage`) and Debian package (`.deb`) |
| macOS Apple silicon | DMG for ARM64 |
| macOS Intel | DMG for x64 |

If there are no published releases yet, visit the [Actions page](https://github.com/parangiya/Boa-Studio/actions) for development build artifacts. Actions artifacts are intended for testing and are not the same as a stable public release.

### Which download should I choose?

- **Windows:** Choose the NSIS `.exe` for a guided installer, or the `.msi` if you prefer Windows Installer.
- **Linux:** Choose AppImage for a portable application package, or `.deb` for Debian/Ubuntu-based distributions.
- **macOS:** Choose ARM64 for Apple silicon Macs (M-series) and x64 for Intel Macs.

Only download BOA Studio from the official GitHub repository or another distribution page linked by the project.

## Installation

### Windows

1. Download the `.exe` or `.msi` from [GitHub Releases](https://github.com/parangiya/Boa-Studio/releases).
2. Open the installer and follow its instructions.
3. Launch **BOA Studio** from the Start menu or desktop shortcut, if created.

The Windows desktop app uses Microsoft Edge WebView2. Most supported Windows installations already include the WebView2 Runtime. If Windows reports that it is missing, install the official [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

### Linux

**AppImage**

1. Download the `.AppImage` file.
2. Make it executable:
   ```bash
   chmod +x ./BOA-Studio*.AppImage
   ```
3. Run it:
   ```bash
   ./BOA-Studio*.AppImage
   ```

**Debian / Ubuntu**

1. Download the `.deb` package.
2. Install it:
   ```bash
   sudo apt install ./BOA-Studio*.deb
   ```
3. Launch BOA Studio from your applications menu.

Linux systems need the WebKitGTK and GTK runtime libraries required by Tauri applications. The exact packages vary by distribution. If the app does not start, see the [Tauri Linux prerequisites](https://v2.tauri.app/start/prerequisites/#linux).

### macOS

1. Download the correct `.dmg` for your Mac (ARM64 for Apple silicon, x64 for Intel).
2. Open the DMG.
3. Drag BOA Studio into Applications if the installer window provides that option.
4. Open BOA Studio from Applications.

The current Tauri configuration specifies macOS 10.15 or later. Unsigned or unnotarized builds may display a macOS security warning. Only proceed if you downloaded the app from the official project release and trust that build.

---

## System requirements

### Running the desktop application

| Platform | Requirement |
|---|---|
| Windows | Supported 64-bit Windows; Microsoft Edge WebView2 Runtime |
| Linux | 64-bit Linux distribution with the Tauri/WebKitGTK runtime dependencies |
| macOS | macOS 10.15 or later; select the correct CPU architecture |

A modern computer with at least 4 GB RAM is recommended for comfortable use. Larger projects may need more memory. These are practical recommendations, not a verified minimum hardware specification.

### Building from source

The repository currently uses:

- **Node.js 22** (the CI workflow uses Node 22).
- **npm** and the repository's `package-lock.json`.
- **Rust stable** and Cargo.
- **Tauri 2**.
- A supported C/C++ build toolchain for the host operating system.

Additional platform prerequisites:

- **Windows:** Microsoft C++ Build Tools / Visual Studio Build Tools and WebView2 development prerequisites. Follow the [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/#windows).
- **macOS:** Xcode Command Line Tools. Follow the [Tauri macOS prerequisites](https://v2.tauri.app/start/prerequisites/#macos).
- **Linux (Ubuntu/Debian):** the CI workflow installs `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev` and `patchelf`. Other distributions may use different package names. See the [Tauri Linux prerequisites](https://v2.tauri.app/start/prerequisites/#linux).

The desktop release workflow also installs the Rust targets `aarch64-apple-darwin` and `x86_64-apple-darwin` for macOS builds.

## Optional Gemini AI configuration

The codebase includes optional Gemini integration through Google's `@google/genai` package. AI-powered server features require a Google Gemini API key.

1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Configure it as the server environment variable `GEMINI_API_KEY`.
3. Keep the key on the server. **Never commit API keys, passwords or other secrets to GitHub, and never put a private API key in frontend code.**

Example local `.env` entry:

```dotenv
GEMINI_API_KEY=your_api_key_here
```

The API key is optional for the core Boa language tools. AI functionality will not be available unless the server is configured with a valid key. Usage may be subject to Google's model availability, quotas and billing terms.

## For developers

### 1. Get the source

You can download the repository as a ZIP from GitHub, or clone it with Git:

```bash
git clone https://github.com/parangiya/Boa-Studio.git
cd Boa-Studio
```

### 2. Install JavaScript dependencies

```bash
npm ci
```

### 3. Start the development server

```bash
npm run dev
```

The Vite development server is configured for port **3000**. Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build the frontend

```bash
npm run build
```

### 5. Run the TypeScript check

```bash
npm run lint
```

### 6. Build the desktop application

Install the Tauri 2 CLI and the platform prerequisites first. Then use the Tauri CLI from the repository root:

```bash
cargo install tauri-cli --version "^2"
cargo tauri build
```

For development inside the native desktop window:

```bash
cargo tauri dev
```

If a build fails, check that Node.js, Rust, the native platform dependencies and the Tauri CLI are installed and available in your terminal.

### Useful commands

| Command | Description |
|---|---|
| `npm ci` | Install locked JavaScript dependencies |
| `npm run dev` | Start the web development server |
| `npm run build` | Build the frontend |
| `npm run preview` | Preview the production frontend build |
| `npm run lint` | Run the TypeScript compiler check |
| `cargo tauri dev` | Run the native desktop app in development |
| `cargo tauri build` | Build native desktop bundles |

## Project structure

The main folders include:

| Path | Purpose |
|---|---|
| `src/boa/` | Boa language implementation |
| `src-tauri/` | Tauri desktop application and Rust configuration |
| `server/` | Server-side workspace and project utilities |
| `public/` | Static public assets |
| `.github/workflows/` | GitHub Actions automation, including desktop builds |

The repository may gain or reorganize folders as development continues.

## Boa project files

Boa source files use the `.boa` extension. Compiled Boa bytecode artifacts use the `.boc` extension.

A Boa Studio project can include a `boa.toml` project manifest. A basic manifest has this general shape:

```toml
[package]
name = "hello-world"
version = "0.1.0"
entry = "src/main.boa"
description = "My first Boa project"
capabilities = ["fs.project_sandbox"]
```

This is an illustrative project manifest. Check the current project parser and templates for the exact supported fields and capabilities.

## Documentation & Learning

Explore the official documentation and learning resources for Boa and BOA Studio.

### 📚 Official Resources

| Resource | Description |
|---|---|
| [BOA Studio Complete User Manual](docs/BOA_Studio_Complete_User_Manual.pdf) | Installation, interface, features and workflows |
| [Boa Programming Complete Course](docs/Boa_Programming_Complete_Course.pdf) | A beginner-to-advanced programming course |
| [Online Documentation](https://parangiya.github.io/Boa-Studio/) | Official BOA documentation website |
| [Download BOA Studio](https://parangiya.github.io/Boa-Studio/downloads.html) | Download installers for Windows, Linux and macOS |

### 🚀 Start Building with Boa

Learn the language, explore BOA Studio, and start building your own projects.

## Troubleshooting

**The app does not open on Windows**
- Confirm that WebView2 Runtime is installed.
- Try the other Windows installer format (NSIS or MSI).
- Download a fresh copy from the official Releases page.

**The app does not open on Linux**
- Check the distribution's Tauri/WebKitGTK runtime dependencies.
- Run the AppImage from a terminal to view diagnostic output.
- Check file permissions and make sure the AppImage is executable.

**The macOS app is blocked**
- Confirm that the DMG came from the official repository.
- Early development builds may not be signed or notarized.

**The AI feature reports that the API key is missing**
- Set `GEMINI_API_KEY` in the server environment.
- Restart the server after changing environment variables.
- Do not share your API key in an issue, screenshot or public message.

**A Boa program fails to run**
- Check the error message in BOA Studio.
- Verify the syntax against the language examples and current standard-library documentation.
- If you believe it is a bug, open an issue and include a small reproducible example. Remove passwords, private keys and personal data first.

## Roadmap

The long-term direction of Boa includes:

- A stable and well-documented general-purpose language.
- A beginner-friendly learning experience and reliable developer tooling.
- Package management and a growing library ecosystem.
- Stronger application, networking, database and testing capabilities.
- Python interoperability and a more capable AI/ML development ecosystem.
- Cross-platform application development.
- Continued exploration of the separate BOA OS project.

Roadmap items are goals and are not promises of availability in the current release.

## Contributing and support

Boa is in early development. Bug reports, clear feature suggestions and reproducible examples are useful.

- **Source code:** [GitHub repository](https://github.com/parangiya/Boa-Studio)
- **Downloads:** [GitHub Releases](https://github.com/parangiya/Boa-Studio/releases)
- **Bug reports and feature requests:** [GitHub Issues](https://github.com/parangiya/Boa-Studio/issues)

Before opening an issue, check whether it has already been reported. Include your operating system, BOA Studio version, steps to reproduce and relevant error messages. Do not include secrets or private data.

## License

A license has not been specified in this README. Check the repository for a `LICENSE` file before redistributing, modifying or using the source code commercially. If you maintain this project, add the intended license and its terms to the repository.

## BOA Studio Preview

![BOA Studio Screenshot](docs/assets/wdfweqwe.png)

---

**BOA — Build Beyond.**
