
import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeMathjax from 'rehype-mathjax/browser';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import AISidebar from './components/AISidebar';
import { ViewMode, DocumentState, InsertType, Preset, PageSize, Template, FontSize, PDFSettings, PreviewLayout, EditorMode } from './types';
import { insertMarkdown, defaultMarkdown } from './lib/markdown-utils';
import { insertLatex, latexToHtml, defaultLatex } from './lib/latex-utils';
import { ArrowLeftRight, MousePointerClick, Key, Unlink, Link as LinkIcon } from 'lucide-react';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { saveFile } from './lib/filesystem-adapter';
import { setApiKey, getApiKey } from './lib/gemini';

declare const html2pdf: any;
declare global {
  interface Window {
    MathJax?: {
      typesetPromise?: (elements?: HTMLElement[]) => Promise<void>;
      typesetClear?: (elements?: HTMLElement[]) => void;
      startup?: { promise: Promise<void> };
    };
  }
}
const getHtmlDocx = () => (window as any).htmlDocx;

// Fix #5: IndexedDB persistence for large documents (localStorage has ~5MB limit)
const IDB_NAME = 'md2pdf_store';
const IDB_STORE = 'documents';
const IDB_KEY = 'autosave';

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(IDB_STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSave(data: any): Promise<void> {
  try {
    const db = await openIDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(data, IDB_KEY);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback to localStorage if IndexedDB fails
    try { localStorage.setItem('md2pdf_autosave', JSON.stringify(data)); } catch { /* quota exceeded, silently fail */ }
  }
}

async function idbLoad(): Promise<any | null> {
  try {
    const db = await openIDB();
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
    const result = await new Promise<any>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) return result;
  } catch { /* fall through */ }
  // Fallback: try localStorage (migration from old storage)
  const saved = localStorage.getItem('md2pdf_autosave');
  if (saved) {
    try { return JSON.parse(saved); } catch { /* corrupt data */ }
  }
  return null;
}

const fontSizeMap: Record<FontSize, string> = {
  'Small': 'text-xs', 'Medium': 'text-sm', 'Large': 'text-base', 'Extra Large': 'text-lg'
};

const templateDefaults: Record<Template, { text: string; math: string }> = {
  'Standard': { text: 'Noto Sans', math: 'Noto Sans Math' },
  'Academic': { text: 'Noto Serif', math: 'Noto Sans Math' },
  'Business': { text: 'Inter', math: 'Noto Sans Math' },
  'Typewriter': { text: 'JetBrains Mono', math: 'Roboto Mono' },
  'Modern': { text: 'Montserrat', math: 'Noto Sans Math' },
  'Elegant': { text: 'Playfair Display', math: 'Noto Serif' }
};

const rehypeInjectLineNumber = () => {
    return (tree: any) => {
        const visit = (node: any) => {
            if (node.type === 'element' && node.position && node.position.start) {
                node.properties = node.properties || {};
                node.properties['data-line'] = node.position.start.line;
            }
            if (node.children && node.children.length > 0) {
                node.children.forEach(visit);
            }
        };
        visit(tree);
    };
};

function App() {
  const [doc, setDoc] = useState<DocumentState>({
    title: 'Untitled Document',
    content: defaultMarkdown, // Active content
    markdownContent: defaultMarkdown,
    latexContent: defaultLatex,
    mode: 'markdown',
    pageSize: 'A4',
    template: 'Standard',
    fontSize: 'Medium',
    pdfSettings: {
        orientation: 'portrait',
        margins: 15,
        textFont: 'Noto Sans',
        mathFont: 'Noto Sans Math',
        mathScale: 100,
        mathWeight: 400,
        mathLineHeight: 1.6,
        mathLetterSpacing: 0.05,
        lineHeight: 1.6,
        isFontOverridden: false
    }
  });
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [previewLayout, setPreviewLayout] = useState<PreviewLayout>('continuous');
  const [isSyncActive, setIsSyncActive] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [spellCheck, setSpellCheck] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [isAISidebarOpen, setIsAISidebarOpen] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  
  const [history, setHistory] = useState<string[]>([defaultMarkdown]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [presets, setPresets] = useState<Preset[]>([]);

  const [hasApiKey, setHasApiKey] = useState(false);
  const [manualApiKey, setManualApiKey] = useState('');

  const debounceRef = useRef<any>(null);
  const saveTimeoutRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const isScrollingRef = useRef<'editor' | 'preview' | null>(null);

  const markdownComponents: Record<string, React.ComponentType<any>> = {
    a: ({node, ...props}: any) => <a {...props} className="text-brand-red hover:underline decoration-brand-gold/50 dark:text-red-400" target="_blank" rel="noopener noreferrer" />,
    img: ({node, ...props}: any) => <img {...props} className="rounded-lg shadow-md max-w-full inline-block" loading="lazy" />,
    table: ({node, ...props}: any) => <div className="overflow-x-auto my-4"><table {...props} className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border dark:border-gray-700" /></div>,
    thead: ({node, ...props}: any) => <thead {...props} className="bg-gray-50 dark:bg-zinc-800" />,
    th: ({node, ...props}: any) => <th {...props} className="px-6 py-3 text-left text-xs font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wider border-b border-brand-red/20 dark:border-red-900/30" />,
    td: ({node, ...props}: any) => <td {...props} className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 border-b dark:border-gray-700" />,
    code: ({node, ...props}: any) => {
        const { className, children, ...rest } = props;
        const match = /language-(\w+)/.exec(className || '');
        const isBlock = !!match;
        return isBlock ? (
            <pre className="bg-[#1e1e1e] text-gray-100 p-4 rounded-lg overflow-x-auto my-4 text-sm font-mono leading-normal shadow-inner border-l-4 border-brand-gold">
            <code className={className} {...rest}>{children}</code>
            </pre>
        ) : (
            <code className={`bg-gray-100 dark:bg-zinc-800 text-brand-red dark:text-red-400 px-1.5 py-0.5 rounded text-sm font-mono border border-gray-200 dark:border-zinc-700 ${className || ''}`} {...rest}>
            {children}
            </code>
        )
    },
    blockquote: ({node, ...props}: any) => <blockquote {...props} className="border-l-4 border-brand-gold pl-4 py-1 my-4 italic text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-zinc-800/50 rounded-r" />,
    ul: ({node, ...props}: any) => <ul {...props} className="list-disc pl-6 space-y-1 my-4 marker:text-brand-red" />,
    ol: ({node, ...props}: any) => <ol {...props} className="list-decimal pl-6 space-y-1 my-4 marker:text-brand-red" />,
    h1: ({node, ...props}: any) => <h1 {...props} className="text-3xl font-bold text-black dark:text-white border-b border-gray-200 dark:border-gray-700 pb-2 mt-8 mb-4" />,
    h2: ({node, ...props}: any) => <h2 {...props} className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-8 mb-4" />,
    h3: ({node, ...props}: any) => <h3 {...props} className="text-xl font-bold text-gray-800 dark:text-gray-200 mt-6 mb-3" />,
    h4: ({node, ...props}: any) => <h4 {...props} className="text-lg font-bold text-gray-800 dark:text-gray-200 mt-6 mb-3" />,
    h5: ({node, ...props}: any) => <h5 {...props} className="text-base font-bold text-gray-800 dark:text-gray-200 mt-4 mb-2" />,
    h6: ({node, ...props}: any) => <h6 {...props} className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-4 mb-2 uppercase tracking-wide text-brand-red" />,
    hr: ({node, ...props}: any) => <hr {...props} className="my-8 border-gray-300 dark:border-gray-700" />,
    p: ({node, ...props}: any) => <p {...props} className="mb-4 text-gray-700 dark:text-gray-300" style={{ lineHeight: doc.pdfSettings.lineHeight }} />,
    div: ({node, ...props}: any) => {
        const align = props.align;
        if (align) {
            return <div style={{ textAlign: align }} {...props} />;
        }
        return <div {...props} />;
    }
  };

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      Keyboard.addListener('keyboardWillShow', info => {
        setKeyboardHeight(info.keyboardHeight);
      });
      Keyboard.addListener('keyboardWillHide', () => {
        setKeyboardHeight(0);
      });
    }
    return () => {
      if (Capacitor.isNativePlatform()) Keyboard.removeAllListeners();
    };
  }, []);

  useEffect(() => {
    const checkApiKey = async () => {
      try {
        const { value } = await Preferences.get({ key: 'GEMINI_API_KEY' });
        if (value) {
            setApiKey(value);
            setHasApiKey(true);
            return;
        }
        const aistudio = (window as any).aistudio;
        if (aistudio && typeof aistudio.hasSelectedApiKey === 'function') {
            const hasKey = await aistudio.hasSelectedApiKey();
            setHasApiKey(hasKey);
        } else {
            if (getApiKey()) {
                setHasApiKey(true);
            }
        }
      } catch (e) {
          console.error("Failed to check API key status:", e);
          setHasApiKey(false);
      }
    };
    checkApiKey();
  }, []);

  useEffect(() => {
    // Fix #5: Load from IndexedDB (with localStorage fallback/migration)
    idbLoad().then(parsed => {
      if (parsed) {
        try {
            const mergedSettings = {
                orientation: 'portrait',
                margins: 15,
                textFont: 'Noto Sans',
                mathFont: 'Noto Sans Math',
                mathScale: 100,
                mathWeight: 400,
                mathLineHeight: 1.6,
                mathLetterSpacing: 0.05,
                lineHeight: 1.6,
                isFontOverridden: false,
                ...parsed.pdfSettings
            };

            // Migration for old saves that didn't have separate content buffers
            if (!parsed.markdownContent) parsed.markdownContent = parsed.content;
            if (!parsed.latexContent) parsed.latexContent = defaultLatex;
            if (!parsed.mode) parsed.mode = 'markdown';

            setDoc(prev => ({
              ...prev,
              ...parsed,
              pdfSettings: mergedSettings
            }));
            setHistory([parsed.content]);
            setHistoryIndex(0);
        } catch (e) { console.error("Autosave load failed", e); }
      }
    });
    const savedPresets = localStorage.getItem('md2pdf_presets');
    if (savedPresets) {
        try {
            const parsedPresets = JSON.parse(savedPresets);
            setPresets(Array.isArray(parsedPresets) && parsedPresets.length > 0 ? parsedPresets : []);
        } catch (e) { setPresets([]); }
    }
  }, []);

  useEffect(() => {
    setSaveStatus('saving');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
        // Fix #5: Save to IndexedDB (handles large docs with base64 images)
        idbSave(doc).then(() => setSaveStatus('saved'));
    }, 1000);
    return () => { if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current); };
  }, [doc]);

  useEffect(() => {
    localStorage.setItem('md2pdf_presets', JSON.stringify(presets));
  }, [presets]);

  // Trigger MathJax typesetting after content or mode changes
  useEffect(() => {
    const el = document.getElementById('markdown-preview');
    if (!el || !window.MathJax) return;
    const typeset = () => {
      if (window.MathJax.typesetClear) window.MathJax.typesetClear([el]);
      if (window.MathJax.typesetPromise) {
        window.MathJax.typesetPromise([el]).catch((err: any) => {
          console.warn('MathJax typeset error:', err);
        });
      }
    };
    // MathJax may still be loading; wait for its startup promise
    if (window.MathJax.startup?.promise) {
      window.MathJax.startup.promise.then(typeset);
    } else {
      typeset();
    }
  }, [doc.content, doc.mode]);

  const handleScroll = useCallback((source: 'editor' | 'preview') => {
    if (!isSyncActive) return;
    if (isScrollingRef.current && isScrollingRef.current !== source) return;

    isScrollingRef.current = source;
    const editor = editorContainerRef.current;
    const preview = previewContainerRef.current;
    if (editor && preview) {
      if (source === 'editor') {
        const percentage = editor.scrollTop / (editor.scrollHeight - editor.clientHeight);
        preview.scrollTop = percentage * (preview.scrollHeight - preview.clientHeight);
      } else {
        const percentage = preview.scrollTop / (preview.scrollHeight - preview.clientHeight);
        editor.scrollTop = percentage * (editor.scrollHeight - editor.clientHeight);
      }
    }
    setTimeout(() => { isScrollingRef.current = null; }, 50);
  }, [isSyncActive]);

  const toggleSync = () => {
    const nextState = !isSyncActive;
    setIsSyncActive(nextState);
    if (nextState) handleScroll('editor');
  };

  const handleTemplateChange = (newTemplate: Template) => {
    setDoc(prev => {
        const nextSettings = { ...prev.pdfSettings };
        if (!prev.pdfSettings.isFontOverridden) {
            nextSettings.textFont = templateDefaults[newTemplate].text;
            nextSettings.mathFont = templateDefaults[newTemplate].math;
        }
        return { ...prev, template: newTemplate, pdfSettings: nextSettings };
    });
  };

  const handleFontChange = (type: 'text' | 'math' | 'both', font: string) => {
    setDoc(prev => {
        const nextSettings = { ...prev.pdfSettings, isFontOverridden: true };
        if (type === 'text' || type === 'both') nextSettings.textFont = font;
        if (type === 'math' || type === 'both') nextSettings.mathFont = font;
        return { ...prev, pdfSettings: nextSettings };
    });
  };

  const handleMathSettingChange = (key: keyof PDFSettings, value: any) => {
      setDoc(prev => ({
          ...prev,
          pdfSettings: { ...prev.pdfSettings, [key]: value }
      }));
  };

  const handleModeChange = (newMode: EditorMode) => {
      setDoc(prev => {
          // Save current content to buffer before switching
          const updated = { ...prev, mode: newMode };
          if (prev.mode === 'markdown') {
              updated.markdownContent = prev.content;
              updated.content = prev.latexContent; // Switch to latex
          } else {
              updated.latexContent = prev.content;
              updated.content = prev.markdownContent; // Switch to markdown
          }
          // Reset history for new mode
          setHistory([updated.content]);
          setHistoryIndex(0);
          return updated;
      });
  };

  const handleContentChange = (newContent: string, immediate = false) => {
    setDoc(prev => {
        const updated = { ...prev, content: newContent };
        // Keep buffers in sync
        if (prev.mode === 'markdown') updated.markdownContent = newContent;
        else updated.latexContent = newContent;
        return updated;
    });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (immediate) {
        updateHistory(newContent);
    } else {
        debounceRef.current = setTimeout(() => updateHistory(newContent), 700);
    }
  };

  const updateHistory = (newContent: string) => {
    setHistory(prev => {
        if (prev[historyIndex] === newContent) return prev;
        const newHistory = prev.slice(0, historyIndex + 1);
        newHistory.push(newContent);
        if (newHistory.length > 100) newHistory.shift();
        return newHistory;
    });
    setHistoryIndex(prev => history[prev] === newContent ? prev : prev + 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setDoc(prev => ({ ...prev, content: history[newIndex] }));
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setDoc(prev => ({ ...prev, content: history[newIndex] }));
    }
  };

  const handleInsert = (type: InsertType) => {
    if (!textareaRef.current) return;
    
    let result;
    if (doc.mode === 'markdown') {
        result = insertMarkdown(doc.content, type, textareaRef.current.selectionStart, textareaRef.current.selectionEnd);
    } else {
        result = insertLatex(doc.content, type, textareaRef.current.selectionStart, textareaRef.current.selectionEnd);
    }

    handleContentChange(result.text, true);
    setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(result.newCursor, result.newCursor);
    }, 0);
  };

  const insertTextAtCursor = (textToInsert: string) => {
    if (!textareaRef.current) return;
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const newContent = doc.content.substring(0, start) + textToInsert + doc.content.substring(end);
    handleContentChange(newContent, true);
    setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(start + textToInsert.length, start + textToInsert.length);
    }, 0);
  };

  const handleAIInsertImage = (base64: string) => {
      const imgMarkdown = doc.mode === 'markdown' 
        ? `\n\n![Generated Figure](${base64})\n\n` 
        : `\n\n\\includegraphics[width=\\textwidth]{${base64}}\n\n`;
      insertTextAtCursor(imgMarkdown);
  };

  const handleAIApplyFixes = (newContent: string) => {
      handleContentChange(newContent, true);
  };

  const generateAutoPreamble = () => {
    return `
% Auto-generated Preamble by MathMark2PDF
\\documentclass[${doc.pageSize.toLowerCase()}, 12pt]{article}
\\usepackage[margin=${doc.pdfSettings.margins}mm]{geometry}
\\usepackage{amsmath, amssymb, amsthm}
\\usepackage{graphicx}
\\usepackage{ulem} % For strikethrough
\\usepackage{hyperref}
% Font settings (Simulated for Web, usually requires specific engines)
% Selected Font: ${doc.pdfSettings.textFont}
\\renewcommand{\\baselinestretch}{${doc.pdfSettings.lineHeight}}
\\begin{document}
`;
  };

  const handleExportLatex = async () => {
      const fullTex = `${generateAutoPreamble()}\n${doc.latexContent}\n\\end{document}`;
      const blob = new Blob([fullTex], { type: 'text/plain' });
      await saveFile(`${doc.title || 'document'}.tex`, blob, 'text/plain');
  };

  const handleExportMarkdown = async () => {
    const blob = new Blob([doc.markdownContent], { type: 'text/markdown' });
    await saveFile(`${doc.title || 'untitled'}.md`, blob, 'text/markdown');
  };

  const handleExportHTML = async () => {
    const element = document.getElementById('markdown-preview');
    if (!element) return;
    const fontLink = document.querySelector("link[href*='fonts.googleapis.com']")?.outerHTML || '';
    
    // Convert current content (MD or LaTeX) to HTML via the preview renderer logic
    // This ensures what you see is what you export
    const contentHtml = element.innerHTML;

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>${doc.title}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script>window.MathJax={tex:{inlineMath:[['$','$'],['\\\\(','\\\\)']],displayMath:[['$$','$$'],['\\\\[','\\\\]']],processEscapes:true},chtml:{scale:1}};</script>
    <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js"></script>
    ${fontLink}
    <style>
        body {
            font-family: '${doc.pdfSettings.textFont}', sans-serif;
            padding: 40px;
            max-width: 900px;
            margin: 0 auto;
            background: white;
            color: #111;
        }
        mjx-container {
             font-size: ${doc.pdfSettings.mathScale}% !important;
             line-height: ${doc.pdfSettings.mathLineHeight} !important;
             letter-spacing: ${doc.pdfSettings.mathLetterSpacing}em !important;
        }
        /* LaTeX Specific Styling matching the Preview */
        .latex-preview h1 { font-size: 2.25em; font-weight: bold; margin-top: 1.5em; border-bottom: 1px solid #ccc; }
        .latex-preview h2 { font-size: 1.75em; font-weight: bold; margin-top: 1.25em; }
        .latex-preview h3 { font-size: 1.25em; font-weight: bold; margin-top: 1em; }
        p { line-height: ${doc.pdfSettings.lineHeight}; margin-bottom: 1em; }
    </style>
</head>
<body class="prose max-w-none">
    ${contentHtml}
</body>
</html>`;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    await saveFile(`${doc.title || 'untitled'}.html`, blob, 'text/html');
  };

  // Fix #8: Implement DOCX export (was an empty stub)
  const handleExportDOCX = async () => {
    const element = document.getElementById('markdown-preview');
    if (!element) return;
    const htmlDocx = getHtmlDocx();
    if (!htmlDocx) {
      alert("DOCX library (html-docx-js) not loaded.");
      return;
    }
    const fontLink = document.querySelector("link[href*='fonts.googleapis.com']")?.outerHTML || '';
    const wrappedHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8">${fontLink}
      <style>body { font-family: '${doc.pdfSettings.textFont}', sans-serif; line-height: ${doc.pdfSettings.lineHeight}; }
      p { margin-bottom: 1em; } table { border-collapse: collapse; width: 100%; }
      th, td { border: 1px solid #ccc; padding: 8px; }</style>
      </head><body>${element.innerHTML}</body></html>`;
    const blob = htmlDocx.asBlob(wrappedHtml, { orientation: doc.pdfSettings.orientation });
    await saveFile(`${doc.title || 'document'}.docx`, blob, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  };
  
  const handleExportPDF = async () => {
    const element = document.getElementById('markdown-preview');
    if (!element) return;
    
    const clone = element.cloneNode(true) as HTMLElement;
    clone.style.width = '100%';
    clone.style.maxWidth = '90%';
    clone.style.margin = '0 auto';
    clone.style.padding = '0';
    clone.style.backgroundImage = 'none';
    clone.style.boxShadow = 'none';
    (clone.style as any).zoom = '1';
    clone.style.fontFamily = `"${doc.pdfSettings.textFont}", sans-serif`;
    
    const style = document.createElement('style');
    style.innerHTML = `
        mjx-container {
             font-size: ${doc.pdfSettings.mathScale}% !important;
             line-height: ${doc.pdfSettings.mathLineHeight} !important;
             letter-spacing: ${doc.pdfSettings.mathLetterSpacing}em !important;
        }
        p { line-height: ${doc.pdfSettings.lineHeight} !important; }
        /* LaTeX Preview Styling Injection for PDF */
        .latex-preview h1 { font-size: 24pt; font-weight: bold; margin-top: 20pt; border-bottom: 1px solid #000; margin-bottom: 10pt; }
        .latex-preview h2 { font-size: 18pt; font-weight: bold; margin-top: 16pt; margin-bottom: 8pt; }
        .latex-preview h3 { font-size: 14pt; font-weight: bold; margin-top: 14pt; margin-bottom: 6pt; }
        .latex-preview blockquote { border-left: 3px solid #ccc; padding-left: 10pt; font-style: italic; }
    `;
    clone.appendChild(style);

    const margin = doc.pdfSettings?.margins || 15;
    const opt = {
        margin: [20, margin, 25, margin],
        filename: `${doc.title || 'document'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: doc.pageSize.toLowerCase() as any, orientation: doc.pdfSettings?.orientation || 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };
    
    if (typeof html2pdf !== 'undefined') {
        const worker = html2pdf().set(opt).from(clone);
        if (Capacitor.isNativePlatform()) {
             const pdfBlob = await worker.output('blob');
             await saveFile(`${doc.title || 'document'}.pdf`, pdfBlob, 'application/pdf');
        } else {
             worker.save();
        }
    } else {
        alert("PDF library not loaded.");
    }
  };

  const handleSaveApiKey = async () => {
    if (manualApiKey.startsWith('AIza')) {
        if (Capacitor.isNativePlatform()) {
             await Preferences.set({ key: 'GEMINI_API_KEY', value: manualApiKey });
        }
        setApiKey(manualApiKey);
        setHasApiKey(true);
    } else {
        alert('Invalid API Key format. Must start with "AIza".');
    }
  };

  const handleOpenSelectKey = async () => {
    if (Capacitor.isNativePlatform()) {
         return; 
    }
    const aistudio = (window as any).aistudio;
    if (aistudio && typeof aistudio.openSelectKey === 'function') {
        await aistudio.openSelectKey();
        setHasApiKey(true);
    }
  };

  if (!hasApiKey) {
    return (
      <div className="h-screen bg-brand-black flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-zinc-900 border border-brand-red/30 rounded-2xl p-8 shadow-2xl text-center">
          <div className="w-16 h-16 bg-brand-red/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Key className="text-brand-red" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">API Configuration Required</h1>
          <p className="text-zinc-400 mb-8 leading-relaxed">
            MathMark2PDF utilizes Gemini 3 models for high-quality mathematical analysis. 
            Please select an API key from a <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-brand-gold hover:underline">paid GCP project</a>.
          </p>
          
          <div className="mb-4">
              <input 
                type="text" 
                placeholder="Enter AIza... Key manually"
                value={manualApiKey}
                onChange={(e) => setManualApiKey(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-800 text-white rounded-xl border border-zinc-700 focus:border-brand-red outline-none text-sm mb-2"
              />
          </div>

          <button
            onClick={handleSaveApiKey}
            className="w-full py-4 bg-brand-red hover:bg-red-700 text-white font-bold rounded-xl shadow-lg transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
          >
            <Key size={18} />
            Save API Key
          </button>
          
          {!Capacitor.isNativePlatform() && (
             <button onClick={handleOpenSelectKey} className="mt-4 text-xs text-gray-500 hover:text-white underline">
                 Or select via AI Studio (Web Only)
             </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-100 dark:bg-zinc-950 flex flex-col overflow-hidden transition-colors duration-200">
      <div className="flex flex-col h-full print:hidden">
        <Header 
            title={doc.title}
            onTitleChange={(title) => setDoc(prev => ({ ...prev, title }))}
            onExportMarkdown={handleExportMarkdown}
            onExportHTML={handleExportHTML}
            onExportPDF={handleExportPDF}
            onExportDOCX={handleExportDOCX}
            onExportLatex={handleExportLatex}
            saveStatus={saveStatus}
            pdfSettings={doc.pdfSettings}
            onPdfSettingsChange={(pdfSettings) => setDoc(prev => ({ ...prev, pdfSettings }))}
            onToggleAISidebar={() => setIsAISidebarOpen(!isAISidebarOpen)}
            isAISidebarOpen={isAISidebarOpen}
            mode={doc.mode}
            onModeChange={handleModeChange}
        />
        
        <div className="flex flex-col flex-1 overflow-hidden relative shadow-inner" style={{ paddingBottom: keyboardHeight > 0 ? keyboardHeight : 0 }}>
            <Toolbar 
              onInsert={handleInsert} viewMode={viewMode} onViewModeChange={setViewMode}
              previewLayout={previewLayout} onPreviewLayoutChange={setPreviewLayout}
              onUndo={undo} onRedo={redo} canUndo={historyIndex > 0} canRedo={historyIndex < history.length - 1}
              presets={presets} onSavePreset={(name) => {}} onLoadPreset={insertTextAtCursor}
              onDeletePreset={(id) => setPresets(prev => prev.filter(p => p.id !== id))}
              pageSize={doc.pageSize} onPageSizeChange={(size) => setDoc(prev => ({ ...prev, pageSize: size }))}
              template={doc.template} onTemplateChange={handleTemplateChange}
              fontSize={doc.fontSize} onFontSizeChange={(fontSize) => setDoc(prev => ({ ...prev, fontSize }))}
              theme={theme} onToggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
              spellCheck={spellCheck} onToggleSpellCheck={() => setSpellCheck(!spellCheck)}
              zoomLevel={zoomLevel} onZoomChange={setZoomLevel}
              pdfSettings={doc.pdfSettings} onFontChange={handleFontChange}
              onMathSettingChange={handleMathSettingChange}
            />
            
            <div className="flex flex-1 overflow-hidden relative">
                <div 
                    ref={editorContainerRef}
                    className={`flex flex-col h-full overflow-y-auto border-r border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all duration-300 ${
                        viewMode === 'editor' ? 'w-full' : viewMode === 'split' ? 'w-1/2' : 'w-0 hidden'
                    }`}
                    onScroll={() => handleScroll('editor')}
                >
                    <textarea
                        ref={textareaRef}
                        value={doc.content}
                        onChange={(e) => handleContentChange(e.target.value)}
                        className={`w-full h-full p-8 font-mono leading-relaxed resize-none outline-none text-gray-800 dark:text-gray-200 placeholder-gray-300 dark:placeholder-zinc-600 bg-transparent ${fontSizeMap[doc.fontSize]}`}
                        placeholder={doc.mode === 'markdown' ? "Start writing Markdown..." : "Start writing LaTeX body..."}
                        spellCheck={spellCheck}
                    />
                </div>

                {viewMode === 'split' && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
                        <button
                            onClick={toggleSync}
                            className={`pointer-events-auto p-2 rounded-full shadow-lg border transition-all duration-200 ${
                                isSyncActive ? 'bg-brand-red text-white border-brand-red scale-110' : 'bg-white dark:bg-zinc-800 text-gray-400 dark:text-gray-500 hover:text-brand-red'
                            }`}
                            title={isSyncActive ? "Syncing (Click to Unlink)" : "Unlinked (Click to Snap)"}
                        >
                            {isSyncActive ? <LinkIcon size={20} /> : <Unlink size={20} />}
                        </button>
                    </div>
                )}

                <div 
                    ref={previewContainerRef}
                    className={`flex flex-col h-full overflow-y-auto transition-all duration-300 ${
                        viewMode === 'preview' ? 'w-full' : viewMode === 'split' ? 'w-1/2' : 'w-0 hidden'
                    } bg-white dark:bg-zinc-900`}
                    onScroll={() => handleScroll('preview')}
                >
                    <div 
                        id="markdown-preview" 
                        className={`prose prose-red dark:prose-invert max-w-none markdown-body template-${doc.template}`}
                        style={{
                            width: '100%',
                            maxWidth: '900px', 
                            margin: '0 auto',
                            minHeight: '100%',
                            padding: '40px',
                            backgroundColor: 'white',
                            color: '#111',
                            transform: `scale(${zoomLevel / 100})`,
                            transformOrigin: 'top center',
                            fontFamily: `"${doc.pdfSettings.textFont}", sans-serif`,
                            transition: 'transform 0.2s ease-in-out',
                            lineHeight: doc.pdfSettings.lineHeight, // Applied to container
                            textRendering: 'optimizeLegibility',
                            fontFeatureSettings: '"kern" 1, "liga" 1, "calt" 1',
                        }}
                    >
                        {/* Custom Math Font & Style Injector for MathJax */}
                        <style>{`
                            /* Display math containers */
                            mjx-container[display="true"] {
                                font-size: 1.1em !important;
                                margin: 1em 0 !important;
                                overflow-x: auto;
                                overflow-y: hidden;
                                padding: 0.5em 0;
                                display: block !important;
                            }

                            /* Base settings for all MathJax containers */
                            mjx-container {
                                font-size: ${doc.pdfSettings.mathScale}% !important;
                                line-height: ${doc.pdfSettings.mathLineHeight} !important;
                                letter-spacing: ${doc.pdfSettings.mathLetterSpacing}em !important;
                            }
                        `}</style>
                        
                        {doc.mode === 'markdown' ? (
                            <ReactMarkdown
                                remarkPlugins={[remarkGfm, remarkMath]}
                                rehypePlugins={[rehypeMathjax, rehypeInjectLineNumber]}
                                components={markdownComponents}
                            >
                                {doc.content}
                            </ReactMarkdown>
                        ) : (
                            // LaTeX Preview Rendering
                            <div 
                                className="latex-preview"
                                dangerouslySetInnerHTML={{ __html: latexToHtml(doc.content) }}
                            />
                        )}
                    </div>
                </div>
                
                {/* AI Sidebar Component */}
                <AISidebar 
                    isOpen={isAISidebarOpen} 
                    onClose={() => setIsAISidebarOpen(false)}
                    markdown={doc.content}
                    onApplyFixes={handleAIApplyFixes}
                    onInsertImage={handleAIInsertImage}
                    onInsertText={insertTextAtCursor}
                />
            </div>
        </div>
      </div>
    </div>
  );
}

export default App;
