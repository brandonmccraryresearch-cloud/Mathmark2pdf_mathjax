
# 1. Architecture & Bridge Design

## Strategy: The "Wrapper" Approach
We will serve the existing Vite build (`dist/`) inside a native Android WebView via Capacitor. This ensures 100% visual fidelity for the LaTeX rendering and CSS Print styles.

## Native Bridge Layers

### A. File System Bridge
*   **Web Behavior:** `URL.createObjectURL(blob)` -> `<a download>`
*   **Android Behavior:** `Capacitor.Plugins.Filesystem.writeFile` -> `Capacitor.Plugins.Share`
*   **Solution:** Implement a `FileSystemAdapter` class that checks `Capacitor.isNativePlatform()` to switch strategies at runtime.

### B. Configuration Bridge (API Keys)
*   **Web Behavior:** `process.env.API_KEY` or `window.aistudio`
*   **Android Behavior:** `Capacitor.Plugins.Preferences` (Persistent Key-Value Store)
*   **Solution:** On app boot, check Native Preferences. If missing, show a native prompt or a React Modal to input the key manually, then save it to Preferences.

### C. Context Bridge (Print/Export)
*   **Web Behavior:** `window.print()`
*   **Android Behavior:** `window.print()` works in newer WebViews but is flaky.
*   **Solution:** Use `html2pdf.js` (client-side generation) and save the binary to the device Documents folder, effectively bypassing the Android Print Spooler for reliability.

## UI/UX Adaptations
*   **Status Bar:** The top header needs `padding-top: env(safe-area-inset-top)` to avoid overlap with the Android status bar.
*   **Input Handling:** `window.addEventListener('keyboardWillShow')` must handle viewport resizing to prevent the keyboard from covering the editor.
