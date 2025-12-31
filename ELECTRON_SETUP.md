# Electron Desktop App Setup

This document describes how to build Infinite Ideas as a desktop application using Electron.

## Prerequisites
- Node.js 18+
- npm or pnpm

## Setup Steps

### 1. Install Electron Dependencies
```bash
npm install --save-dev electron electron-builder concurrently wait-on
```

### 2. Create Electron Main Process
The `electron/` folder contains:
- `main.js` - Main Electron entry point
- `preload.js` - Secure preload script for IPC

### 3. Update package.json
Add these scripts:
```json
{
  "main": "electron/main.js",
  "scripts": {
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:3000 && electron .\"",
    "electron:build": "npm run build && electron-builder",
    "electron:pack": "electron-builder --dir"
  }
}
```

### 4. Build Configuration
Add to `package.json`:
```json
{
  "build": {
    "appId": "com.infiniteideas.app",
    "productName": "Infinite Ideas",
    "directories": {
      "output": "dist-electron"
    },
    "files": [
      "electron/**/*",
      ".next/**/*",
      "public/**/*",
      "package.json"
    ],
    "mac": {
      "category": "public.app-category.productivity",
      "target": ["dmg", "zip"]
    },
    "win": {
      "target": ["nsis", "portable"]
    },
    "linux": {
      "target": ["AppImage", "deb"]
    }
  }
}
```

## Running
```bash
# Development
npm run electron:dev

# Build for production
npm run electron:build
```

## Notes
- The app loads from `http://localhost:3000` in dev mode
- In production, it serves the Next.js build
- File menu includes native keyboard shortcuts
- Window state is persisted between sessions
