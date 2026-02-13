
import { InsertType } from '../types';

export const insertMarkdown = (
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
      insertion = `**${selected || 'bold text'}**`;
      cursorOffset = selected ? 2 + selected.length + 2 : 2 + 9 + 2; 
      break;
    case 'italic':
      insertion = `*${selected || 'italic text'}*`;
      cursorOffset = selected ? 1 + selected.length + 1 : 1 + 11 + 1;
      break;
    case 'strike':
      insertion = `~~${selected || 'strikethrough'}~~`;
      cursorOffset = selected ? 2 + selected.length + 2 : 2 + 13 + 2;
      break;
    case 'h1':
      insertion = `# ${selected || 'Heading 1'}`;
      cursorOffset = 2 + (selected || 'Heading 1').length;
      break;
    case 'h2':
      insertion = `## ${selected || 'Heading 2'}`;
      cursorOffset = 3 + (selected || 'Heading 2').length;
      break;
    case 'h3':
      insertion = `### ${selected || 'Heading 3'}`;
      cursorOffset = 4 + (selected || 'Heading 3').length;
      break;
    case 'align-left':
      insertion = `\n<div align="left">\n${selected || 'Left aligned text'}\n</div>\n`;
      cursorOffset = 13 + (selected || 'Left aligned text').length + 7;
      break;
    case 'align-center':
      insertion = `\n<div align="center">\n${selected || 'Centered text'}\n</div>\n`;
      cursorOffset = 15 + (selected || 'Centered text').length + 7;
      break;
    case 'align-right':
      insertion = `\n<div align="right">\n${selected || 'Right aligned text'}\n</div>\n`;
      cursorOffset = 14 + (selected || 'Right aligned text').length + 7;
      break;
    case 'align-justify':
      insertion = `\n<div align="justify">\n${selected || 'Justified text'}\n</div>\n`;
      cursorOffset = 16 + (selected || 'Justified text').length + 7;
      break;
    case 'link':
      insertion = `[${selected || 'link text'}](url)`;
      cursorOffset = 1 + (selected || 'link text').length + 1; // Position cursor at 'url'
      break;
    case 'image':
      insertion = `![${selected || 'alt text'}](image_url)`;
      cursorOffset = 2 + (selected || 'alt text').length + 1;
      break;
    case 'quote':
      insertion = `\n> ${selected || 'Blockquote'}\n`;
      cursorOffset = 3 + (selected || 'Blockquote').length + 1;
      break;
    case 'code':
      insertion = `\`${selected || 'code'}\``;
      cursorOffset = 1 + (selected || 'code').length + 1;
      break;
    case 'code-block':
      insertion = `\n\`\`\`\n${selected || 'code block'}\n\`\`\`\n`;
      cursorOffset = 5 + (selected || 'code block').length + 4;
      break;
    case 'math':
        insertion = `\n$$\n${selected || 'E = mc^2'}\n$$\n`;
        cursorOffset = 4 + (selected || 'E = mc^2').length + 4;
        break;
    case 'ul':
      insertion = `\n- ${selected || 'List item'}`;
      cursorOffset = 3 + (selected || 'List item').length;
      break;
    case 'ol':
      insertion = `\n1. ${selected || 'List item'}`;
      cursorOffset = 4 + (selected || 'List item').length;
      break;
    case 'check':
      insertion = `\n- [ ] ${selected || 'Task item'}`;
      cursorOffset = 7 + (selected || 'Task item').length;
      break;
    case 'table':
      insertion = `\n| Header 1 | Header 2 |\n| -------- | -------- |\n| Cell 1   | Cell 2   |\n`;
      cursorOffset = insertion.length;
      break;
    case 'line':
      insertion = `\n---\n`;
      cursorOffset = 5;
      break;
  }

  return {
    text: before + insertion + after,
    newCursor: selectionStart + cursorOffset,
  };
};

export const defaultMarkdown = `# Welcome to MathMark2PDF

**MathMark2PDF** is a powerful markdown editor and converter with first-class support for mathematics and clean export options.

## Features

- **Rich Editor**: Syntax highlighting and LaTeX math support.
- **Export Power**: Save as \`.md\`, \`.html\`, or print to \`.pdf\`.
- **Theme**: Striking Black, Red, and Gold design.

<div align="center">

## Math Capabilities

We use **MathJax** for fast and beautiful math rendering.

### The ARO Field

$$
\\phi_{ARO}\\left(\\tau\\right) = A e^{i \\Omega_P \\tau}
$$

</div>

### The Hamiltonian of the Vacuum

$$
\\mathcal{H} = \\frac{1}{2} M^* \\dot{\\Phi}^2 + \\frac{1}{2} J \\left(\\nabla \\Phi\\right)^2 + \\frac{1}{2} \\dot{\\phi}_{ARO}^2 + \\frac{1}{2} \\Omega_P^2 \\phi_{ARO}^2 + \\frac{c^3}{2 G L_P^4} \\Phi^2 \\phi_{ARO}
$$

### The Lepton Mass Equation (Koide Formula)

$$
m_n = m_{scale} \\left[ 1 + \\sqrt{2} \\cos \\left( \\theta_0 + \\frac{2n\\pi}{3} \\right) \\right]^2
$$

### The Master Partition Function

$$
\\mathcal{Z}_{IRH} = \\int \\mathcal{D}\\left[\\Phi\\right] \\exp \\left( \\frac{i}{\\hbar} \\int d^4x \\sqrt{-g} \\left[ \\frac{R + \\Lambda}{16\\pi G} + \\mathcal{L}_{SM} + \\mathcal{L}_{torsion} \\right] \\right)
$$

## Code Blocks

\`\`\`javascript
const greeting = "Hello, World!";
console.log(greeting);
\`\`\`

## Tables

| Metric | Value |
| :--- | :---: |
| Speed | Fast |
| Design | Bold |
| Cost | Free |

> "Mathematics is the language with which God has written the universe." 
> — Galileo Galilei

---

Start typing to create your document!
`;
