
# 📱 Project Blueprint: MathMark2PDF Android Port

**Target Architecture:** Hybrid Mobile App (Capacitor 6.0)  
**Base Stack:** React 19, Vite, TypeScript, TailwindCSS  
**Executor:** Jules (Gemini 3.0 Ultra)  

## Overview
This blueprint outlines the technical strategy to port the MathMark2PDF web application to a native Android APK. 

The application relies heavily on DOM-specific rendering libraries (`rehype-katex`, `html-docx-js`) and CSS print media queries. Therefore, a **Hybrid Architecture** using **Capacitor** is selected over React Native to avoid rewriting the core rendering engine.

## Directory Structure
- `1_ARCHITECTURE.md`: Technical decisions and bridge design.
- `2_EXECUTION_PLAN.md`: Step-by-step shell commands and build process.
- `3_CODE_CHANGES.md`: Specific TypeScript code adaptations required.
- `android_manifest.xml`: Required permission configurations.

## Critical Paths
1.  **File System Access:** Browsers use `Blob` URLs; Android requires Native FileSystem API.
2.  **API Key Security:** `process.env` is not secure/available in APKs; we must use Native Preferences.
3.  **UI Adaptation:** The `AISidebar` and `Toolbar` need "Safe Area" insets for mobile notches.
