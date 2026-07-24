# Aircimpco IDE

**Aircimpco Organizations IDE** — A powerful, customizable code editor built for modern development teams.

Built on open-source foundations with a modern Electron + TypeScript architecture. Designed, developed, and maintained by **Aircimpco Organizations**.

## Features

- **Lightning-fast editor** — Optimized for large projects and monorepos
- **Intelligent code completion** — AI-assisted suggestions
- **Integrated terminal** — Built-in shell access
- **Extension ecosystem** — Compatible with a growing library of extensions
- **Git integration** — Visual diff, branching, and merge tools
- **Custom themes** — Dark and light themes designed for readability

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+
- Windows 10/11 (for Windows build)

### Development

```bash
npm install
npm run build
npm start
```

### Production Build (Windows)

```bash
npm run dist
```

Output will be in `dist/`:

- `Aircimpco IDE-Setup-1.0.0-x64.exe` (NSIS installer)
- `Aircimpco IDE-Portable-1.0.0-x64.exe` (portable executable)

## Project Structure

```
aircimpco-ide/
├── src/
│   ├── main/          # Electron main process
│   │   ├── main.ts
│   │   └── preload.ts
│   ├── renderer/       # Renderer process (UI)
│   │   ├── index.html
│   │   ├── renderer.ts
│   │   └── styles.css
│   └── shared/         # Shared constants & types
│       └── constants.ts
├── resources/          # Branding assets
│   ├── logo.png        # Full logo (1024x1024)
│   ├── splash.png      # Splash screen (1280x720)
│   ├── watermark.png   # Watermark
│   └── icons/          # App icons (PNG, ICO)
├── build/              # Build configs
│   └── installer.nsh   # NSIS customizations
├── scripts/            # Build scripts
├── dist/               # Build output
└── package.json        # Project manifest & electron-builder config
```

## License

MIT © 2024 Aircimpco Organizations
