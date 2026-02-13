
# 2. Execution Plan

## Phase 1: Environment Initialization
Run these commands in the project root:

```bash
# 1. Install Capacitor Core & CLI
npm install @capacitor/core @capacitor/cli
npx cap init MathMark2PDF com.mathmark2pdf.app --web-dir=dist

# 2. Install Android Platform
npm install @capacitor/android
npx cap add android

# 3. Install Critical Native Plugins
# File System (Saving files)
npm install @capacitor/filesystem
# Share (Exporting files to other apps)
npm install @capacitor/share
# Preferences (Storing API Keys)
npm install @capacitor/preferences
# UI Utils
npm install @capacitor/status-bar @capacitor/keyboard
```

## Phase 2: Build & Sync
After implementing code changes (see `3_CODE_CHANGES.md`):

```bash
# 1. Build React App
npm run build

# 2. Sync Web Assets to Native Project
npx cap sync

# 3. Open Android Studio to Sign/Build APK
npx cap open android
```

## Phase 3: Runtime Verification
1.  **Boot:** Ensure "Select API Key" screen appears.
2.  **Input:** Enter key -> Verify storage in `Preferences`.
3.  **Editor:** Type LaTeX -> Verify rendering.
4.  **Export:** Click "Export PDF" -> Verify Native Share Sheet opens.
