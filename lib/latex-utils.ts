
import { InsertType } from '../types';

// A lightweight regex-based LaTeX to HTML converter for client-side preview.
// Math processing is now delegated to MathJax (via CDN script in index.html)
// which scans the 'latex-preview' class.

// Fix #3: Sanitize image URLs to prevent XSS via includegraphics
function sanitizeImageSrc(src: string): string {
    const trimmed = src.trim();
    // Allow data: URIs (base64 images) and http(s) URLs only
    if (trimmed.startsWith('data:image/') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        // Strip any characters that could break out of the attribute
        return trimmed.replace(/['"<>]/g, '');
    }
    // For relative paths, strip dangerous characters
    return trimmed.replace(/['"<>&]/g, '');
}

export const latexToHtml = (latex: string): string => {
    let html = latex;

    // Fix #6: Protect math environments BEFORE escaping HTML entities.
    // Extract math blocks so ampersand escaping doesn't destroy alignment (&).
    const mathPlaceholders: string[] = [];
    const saveMath = (match: string): string => {
        mathPlaceholders.push(match);
        return `%%MATH_PLACEHOLDER_${mathPlaceholders.length - 1}%%`;
    };

    // Protect display math: $$...$$ and \[...\]
    html = html.replace(/\$\$[\s\S]*?\$\$/g, saveMath);
    html = html.replace(/\\\[[\s\S]*?\\\]/g, saveMath);
    // Protect inline math: $...$  and \(...\)
    html = html.replace(/\$(?!\$)([^\$]+?)\$/g, saveMath);
    html = html.replace(/\\\([\s\S]*?\\\)/g, saveMath);
    // Protect math environments: aligned, array, tabular, equation, etc.
    html = html.replace(/\\begin\{(aligned|align|array|tabular|equation\*?|gather\*?|multline\*?|pmatrix|bmatrix|vmatrix|matrix|cases)\}[\s\S]*?\\end\{\1\}/g, saveMath);

    // 1. Escape HTML special characters to prevent injection
    html = html
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    // 2. Structural Elements
    // Sections
    html = html.replace(/\\section\*?\{(.+?)\}/g, "<h1>$1</h1>");
    html = html.replace(/\\subsection\*?\{(.+?)\}/g, "<h2>$1</h2>");
    html = html.replace(/\\subsubsection\*?\{(.+?)\}/g, "<h3>$1</h3>");

    // Formatting
    html = html.replace(/\\textbf\{(.+?)\}/g, "<strong>$1</strong>");
    html = html.replace(/\\textit\{(.+?)\}/g, "<em>$1</em>");
    html = html.replace(/\\underline\{(.+?)\}/g, "<u>$1</u>");
    html = html.replace(/\\sout\{(.+?)\}/g, "<s>$1</s>");
    html = html.replace(/\\texttt\{(.+?)\}/g, "<code>$1</code>");

    // Environments
    // Center
    html = html.replace(/\\begin\{center\}([\s\S]*?)\\end\{center\}/g, "<div style='text-align:center'>$1</div>");
    // Flush Right
    html = html.replace(/\\begin\{flushright\}([\s\S]*?)\\end\{flushright\}/g, "<div style='text-align:right'>$1</div>");

    // Lists (Itemize)
    html = html.replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, (match, content) => {
        const items = content.split('\\item').slice(1).map((i: string) => `<li>${i.trim()}</li>`).join('');
        return `<ul>${items}</ul>`;
    });

    // Lists (Enumerate)
    html = html.replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g, (match, content) => {
        const items = content.split('\\item').slice(1).map((i: string) => `<li>${i.trim()}</li>`).join('');
        return `<ol>${items}</ol>`;
    });

    // Quote
    html = html.replace(/\\begin\{quote\}([\s\S]*?)\\end\{quote\}/g, "<blockquote>$1</blockquote>");

    // Verbatim/Code
    html = html.replace(/\\begin\{verbatim\}([\s\S]*?)\\end\{verbatim\}/g, "<pre><code>$1</code></pre>");

    // Images (Fix #3: sanitize src attribute to prevent XSS)
    html = html.replace(/\\includegraphics\[.*?\]\{(.+?)\}/g, (_, src) =>
        `<img src="${sanitizeImageSrc(src)}" style="max-width:100%" />`);
    html = html.replace(/\\includegraphics\{(.+?)\}/g, (_, src) =>
        `<img src="${sanitizeImageSrc(src)}" style="max-width:100%" />`);

    // Line breaks
    html = html.replace(/\\\\/g, "<br/>");
    // Paragraphs (Double newline)
    html = html.replace(/\n\n+/g, "</p><p>");

    // Restore math placeholders (Fix #6: raw ampersands preserved for MathJax)
    html = html.replace(/%%MATH_PLACEHOLDER_(\d+)%%/g, (_, idx) => mathPlaceholders[parseInt(idx)]);

    // Wrap content with class for MathJax targeting
    return `<div class="latex-preview">${html}</div>`;
};

export const insertLatex = (
    text: string,
    type: InsertType,
    selectionStart: number,
    selectionEnd: number
): { text: string; newCursor: number } => {
    const before = text.substring(0, selectionStart);
    const selected = text.substring(selectionStart, selectionEnd);
    const after = text.substring(selectionEnd);

    let insertion = '';
    let cursorOffset = 0;

    switch (type) {
        case 'bold':
            insertion = `\\textbf{${selected || 'bold text'}}`;
            cursorOffset = selected ? 8 + selected.length + 1 : 8 + 9 + 1;
            break;
        case 'italic':
            insertion = `\\textit{${selected || 'italic text'}}`;
            cursorOffset = selected ? 8 + selected.length + 1 : 8 + 11 + 1;
            break;
        case 'strike':
            insertion = `\\sout{${selected || 'strikethrough'}}`; // Common package syntax
            cursorOffset = selected ? 6 + selected.length + 1 : 6 + 13 + 1;
            break;
        case 'h1':
            insertion = `\\section{${selected || 'Heading 1'}}`;
            cursorOffset = 9 + (selected || 'Heading 1').length + 1;
            break;
        case 'h2':
            insertion = `\\subsection{${selected || 'Heading 2'}}`;
            cursorOffset = 12 + (selected || 'Heading 2').length + 1;
            break;
        case 'h3':
            insertion = `\\subsubsection{${selected || 'Heading 3'}}`;
            cursorOffset = 15 + (selected || 'Heading 3').length + 1;
            break;
        case 'align-left':
            insertion = `\\begin{flushleft}\n${selected || 'Left text'}\n\\end{flushleft}`;
            cursorOffset = 18 + (selected || 'Left text').length + 16;
            break;
        case 'align-center':
            insertion = `\\begin{center}\n${selected || 'Centered text'}\n\\end{center}`;
            cursorOffset = 15 + (selected || 'Centered text').length + 13;
            break;
        case 'align-right':
            insertion = `\\begin{flushright}\n${selected || 'Right text'}\n\\end{flushright}`;
            cursorOffset = 19 + (selected || 'Right text').length + 17;
            break;
        case 'align-justify':
            // LaTeX justifies by default, but we can explicit wrapper if needed
            insertion = `\n${selected || 'Justified text'}\n`;
            cursorOffset = 1 + (selected || 'Justified text').length + 1;
            break;
        case 'link':
            insertion = `\\href{url}{${selected || 'link text'}}`;
            cursorOffset = 6;
            break;
        case 'image':
            insertion = `\\includegraphics[width=\\textwidth]{${selected || 'image.png'}}`;
            cursorOffset = 29 + (selected || 'image.png').length + 1;
            break;
        case 'quote':
            insertion = `\\begin{quote}\n${selected || 'Blockquote'}\n\\end{quote}`;
            cursorOffset = 14 + (selected || 'Blockquote').length + 12;
            break;
        case 'code':
            insertion = `\\texttt{${selected || 'code'}}`;
            cursorOffset = 8 + (selected || 'code').length + 1;
            break;
        case 'code-block':
            insertion = `\\begin{verbatim}\n${selected || 'code block'}\n\\end{verbatim}`;
            cursorOffset = 17 + (selected || 'code block').length + 15;
            break;
        case 'math':
            insertion = `\n\\[\n${selected || 'E = mc^2'}\n\\]\n`;
            cursorOffset = 4 + (selected || 'E = mc^2').length + 4;
            break;
        case 'ul':
            insertion = `\\begin{itemize}\n  \\item ${selected || 'Item'}\n\\end{itemize}`;
            cursorOffset = 17 + (selected || 'Item').length;
            break;
        case 'ol':
            insertion = `\\begin{enumerate}\n  \\item ${selected || 'Item'}\n\\end{enumerate}`;
            cursorOffset = 19 + (selected || 'Item').length;
            break;
        case 'check':
            // Requires enumitem package usually, simulating with symbols
            insertion = `\\begin{itemize}\n  \\item[$\\square$] ${selected || 'Task'}\n\\end{itemize}`;
            cursorOffset = 28 + (selected || 'Task').length;
            break;
        case 'table':
            insertion = `
\\begin{tabular}{|c|c|}
  \\hline
  Header 1 & Header 2 \\\\
  \\hline
  Cell 1 & Cell 2 \\\\
  \\hline
\\end{tabular}`;
            cursorOffset = insertion.length;
            break;
        case 'line':
            insertion = `\n\\hrule\n`;
            cursorOffset = 8;
            break;
    }

    return {
        text: before + insertion + after,
        newCursor: selectionStart + cursorOffset,
    };
};

export const defaultLatex = `\\section{Welcome to LaTeX Mode}

MathMark2PDF now supports **LaTeX** editing with automatic preamble management.

\\subsection{Features}

\\begin{itemize}
  \\item \\textbf{Rich Editor}: Write standard LaTeX syntax.
  \\item \\textbf{Live Preview}: See your document compile in real-time.
  \\item \\textbf{Auto-Preamble}: We handle the \\texttt{\\usepackage} commands for you based on the Toolbar settings.
\\end{itemize}

\\subsection{Mathematics}

The Schrödinger equation:
\\[
i\\hbar\\frac{\\partial}{\\partial t} \\Psi(\\mathbf{r},t) = \\left [ - \\frac{\\hbar^2}{2m}\\nabla^2 + V(\\mathbf{r},t) \\right ] \\Psi(\\mathbf{r},t)
\\]

\\subsection{Formatting}

You can change fonts, margins, and paper size using the **Toolbar** above, and we will update the virtual preamble automatically!

\\begin{quote}
"LaTeX is the standard for scientific documentation."
\\end{quote}
`;
