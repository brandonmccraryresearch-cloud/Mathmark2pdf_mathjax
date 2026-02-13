
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

export async function saveFile(filename: string, content: string | Blob, mimeType: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      let dataToWrite: string = "";
      
      if (content instanceof Blob) {
        dataToWrite = await blobToBase64(content);
      } else {
        dataToWrite = content;
      }

      // Write file to the Documents directory
      const result = await Filesystem.writeFile({
        path: filename,
        data: dataToWrite,
        directory: Directory.Documents,
        encoding: typeof content === 'string' ? Encoding.UTF8 : undefined
      });

      // Open the system share sheet
      // Ensure we share the FILE URI, not just text
      await Share.share({
        title: 'Export Document',
        url: result.uri, 
        dialogTitle: `Share ${filename}`,
      });
      
      return true;
    } catch (e) {
      console.error('Native save failed', e);
      alert('Failed to save file. Please check permissions.');
      return false;
    }
  } else {
    // Web Fallback
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  }
}

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // Remove "data:mime/type;base64," prefix
        resolve(reader.result.split(',')[1]); 
      } else {
        reject('Invalid blob');
      }
    };
    reader.readAsDataURL(blob);
  });
};
