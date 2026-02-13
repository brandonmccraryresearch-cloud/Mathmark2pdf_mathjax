
# 3. Required Code Modifications

## A. Create `lib/filesystem-adapter.ts`
This abstracts the file saving logic.

```typescript
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

export async function saveFile(filename: string, content: string | Blob, mimeType: string) {
  if (Capacitor.isNativePlatform()) {
    try {
      let dataToWrite: string = content as string;
      if (content instanceof Blob) {
        // Helper: Convert Blob to Base64 (Implementation needed)
        dataToWrite = await blobToBase64(content);
      }

      const result = await Filesystem.writeFile({
        path: filename,
        data: dataToWrite,
        directory: Directory.Documents,
        encoding: typeof content === 'string' ? Encoding.UTF8 : undefined
      });

      await Share.share({
        title: 'Export Document',
        url: result.uri,
      });
      return true;
    } catch (e) {
      console.error('Native save failed', e);
      return false;
    }
  } else {
    // Existing Web Logic
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }
}
```

## B. Update `App.tsx` (API Key Loading)
Modify the `useEffect` that checks for the API key.

```typescript
import { Preferences } from '@capacitor/preferences';

// Inside App component
useEffect(() => {
    const checkApiKey = async () => {
        // 1. Check Native Storage
        const { value } = await Preferences.get({ key: 'GEMINI_API_KEY' });
        if (value) {
            process.env.API_KEY = value; 
            setHasApiKey(true);
            return;
        }

        // 2. Fallback to Web AI Studio
        // ... existing logic ...
    };
    checkApiKey();
}, []);
```

## C. Update `components/Header.tsx` (Safe Area)
Add padding to the header to respect the notch.

```typescript
// Header.tsx return statement
<header className="pt-[env(safe-area-inset-top)] h-[calc(3.5rem+env(safe-area-inset-top))] ...">
  {/* Content */}
</header>
```
