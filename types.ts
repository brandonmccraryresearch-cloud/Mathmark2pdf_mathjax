
export type ViewMode = 'editor' | 'preview' | 'split';
export type PageSize = 'A4' | 'Letter' | 'Legal';
export type Template = 'Standard' | 'Academic' | 'Business' | 'Typewriter' | 'Modern' | 'Elegant';
export type FontSize = 'Small' | 'Medium' | 'Large' | 'Extra Large';
export type PreviewLayout = 'paginated' | 'continuous';
export type EditorMode = 'markdown' | 'latex';

export interface PDFSettings {
  orientation: 'portrait' | 'landscape';
  margins: number; // in mm
  textFont: string;
  mathFont: string;
  mathScale: number; // Percentage (e.g. 100)
  mathWeight: number; // 100 to 900
  mathLineHeight: number; // e.g. 1.5 to 3.0
  mathLetterSpacing: number; // in em, e.g. 0.05
  lineHeight: number; // Body text line height
  isFontOverridden: boolean;
}

export interface DocumentState {
  title: string;
  content: string; // Current active content
  markdownContent: string; // Persisted Markdown
  latexContent: string; // Persisted LaTeX
  mode: EditorMode;
  pageSize: PageSize;
  template: Template;
  fontSize: FontSize;
  pdfSettings: PDFSettings;
}

export interface Preset {
  id: string;
  name: string;
  content: string;
  mode: EditorMode; // Presets should know which mode they belong to
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isThinking?: boolean;
  toolCalls?: any[]; // For edit proposals or code execution results
}

export interface FigureSuggestion {
  id: string;
  context: string; // Text to insert after
  description: string;
  caption: string;
  title: string;
}

export interface DetectionSettings {
  mode: 'forensic' | 'accuracy' | 'combined';
  register: 'general' | 'academic' | 'casual' | 'creative' | 'technical';
  sensitivity: 'level1' | 'level2' | 'level3';
  criteria: {
    stylistic: boolean;
    numerology: boolean;
    logic: boolean;
    facts: boolean;
    bias: boolean;
  };
  customPrompt: string;
}

export interface DetectionSegment {
  text: string;
  score: number; // 0-100 (0 = AI/False, 100 = Human/Proven)
  explanation: string;
  suggestion: string;
}

export interface AIDetectionResult {
  score: number; // Global score
  verdict: string;
  segments: DetectionSegment[];
  detailedAnalysis: string;
  markers: {
    marker: string;
    description: string;
    evidence: string;
    type?: 'ai' | 'accuracy';
  }[];
}

export interface ChangeSuggestion {
  description: string;
  originalText: string;
  replacementText: string;
}

export interface AnalysisSection {
  id: string;
  title: string;
  summary: string;
  changes: ChangeSuggestion[];
  isApplied?: boolean; // UI state
}

export interface ReviewerPersona {
  id: string;
  name: string;
  role: string;
  expertise: string[];
  bias: string; // "Theoretical Purist", "Experimentalist", "Formatting Nazi"
}

export interface PeerReview {
  reviewerId: string;
  reviewerName: string;
  score: number; // 1-10
  decision: 'accept' | 'minor_revision' | 'major_revision' | 'reject';
  comments: string;
  critiques: {
    section: string;
    issue: string;
    severity: 'low' | 'medium' | 'high';
  }[];
}

export type InsertType = 
  | 'bold' 
  | 'italic' 
  | 'strike' 
  | 'h1' 
  | 'h2' 
  | 'h3' 
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'align-justify'
  | 'link' 
  | 'image' 
  | 'quote' 
  | 'code' 
  | 'code-block' 
  | 'math'
  | 'ul' 
  | 'ol' 
  | 'check' 
  | 'table' 
  | 'line';
