
# MathMark2PDF

MathMark2PDF is a specialized Markdown & LaTeX editor designed for academic and technical writing. It features a split-view editor, real-time math rendering, "GhostWriter" AI humanization, and high-fidelity PDF export.

## Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm** (comes with Node.js)
- **Gemini API Key** (Required for AI features)

## Quick Start

### 1. Install Dependencies

Open your terminal in the project directory and run:

```bash
npm install
```

### 2. Configure Environment (Optional)

The application requires a Google Gemini API key. You can either:
1.  Enter it in the UI when the app starts.
2.  Or, set it in your environment to pre-fill it.

To set it via environment variable:

**Mac/Linux:**
```bash
export API_KEY="your_api_key_here"
```

**Windows (PowerShell):**
```powershell
$env:API_KEY="your_api_key_here"
```

### 3. Run Development Server

Start the local development server:

```bash
npm run dev
```

Open your browser to `http://localhost:5173`.

## Building for Production

To create an optimized build for deployment:

```bash
npm run build
```

The output will be in the `dist/` directory.

## Mobile Development (Android)

This project uses Capacitor to build for Android.

1.  Sync web assets:
    ```bash
    npx cap sync
    ```
2.  Open Android Studio:
    ```bash
    npx cap open android
    ```

## Troubleshooting

- **API Key Issues:** If the AI features aren't working, ensure your API key has billing enabled (required for Gemini 1.5 Pro/Flash). You can update the key in the UI by clicking the key icon or refreshing to get the prompt again.
- **PDF Export:** If PDF export fails locally, ensure the `html2pdf.js` library is loaded correctly (it is included via CDN in `index.html`).
