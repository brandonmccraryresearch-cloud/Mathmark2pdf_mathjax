
import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, BrainCircuit, Image as ImageIcon, X, Check, Wand2, Loader2, MessageSquare, Send, ChevronDown, ChevronRight, CheckSquare, Square, ScanSearch, UserCircle, Fingerprint, ShieldAlert, ShieldCheck, Download, Trash2, Sliders, ToggleLeft, ToggleRight, MessageCircleQuestion, Copy, ArrowRightCircle, AlertCircle, Info, Ghost, Microscope, Users, BookOpen, Code2, Search, GraduationCap, Gavel } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { analyzeMarkdown, generateFigure, chatWithAI, chatAboutDetection, scanForFigures, detectAI, humanizeMarkdown, generateRefinementPrompt, AnalysisMode, activeResearchChat, identifyReviewers, simulatePeerReview, critiqueReviewPrompt, generateResearchEdits } from '../lib/gemini';
import { ChatMessage, FigureSuggestion, AIDetectionResult, AnalysisSection, ChangeSuggestion, DetectionSettings, DetectionSegment, ReviewerPersona, PeerReview } from '../types';

interface AISidebarProps {
  isOpen: boolean;
  onClose: () => void;
  markdown: string;
  onApplyFixes: (newMarkdown: string) => void;
  onInsertImage: (base64: string) => void;
  onInsertText: (text: string) => void;
}

interface ChangeSectionComponentProps {
    section: AnalysisSection;
    onApplySection: (changes: ChangeSuggestion[], id: string) => void;
    onDownloadSection: () => void;
}

const CopyAction = ({ text, className = "" }: { text: string, className?: string }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = (e: React.MouseEvent) => {
        e.stopPropagation();
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <button 
            onClick={handleCopy}
            className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-all hover:bg-black/10 dark:hover:bg-white/10 ${className}`}
            title="Copy content"
        >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
        </button>
    );
};

// Section Component for Change Lists
const ChangeSectionComponent: React.FC<ChangeSectionComponentProps> = ({ 
    section, 
    onApplySection,
    onDownloadSection
}) => {
    const [isExpanded, setIsExpanded] = useState(true);
    const [selectedChanges, setSelectedChanges] = useState<Set<number>>(new Set(section.changes.map((_, i) => i)));
    const [expandedChange, setExpandedChange] = useState<number | null>(null);

    const toggleChangeSelection = (index: number) => {
        const newSet = new Set(selectedChanges);
        if (newSet.has(index)) newSet.delete(index);
        else newSet.add(index);
        setSelectedChanges(newSet);
    };

    if (section.changes.length === 0) return null;

    return (
        <div className={`border rounded-xl overflow-hidden shadow-sm mt-2 transition-all ${section.isApplied ? 'bg-gray-50 border-gray-100 opacity-60 dark:bg-zinc-900/30 dark:border-zinc-800' : 'bg-white border-gray-200 dark:bg-zinc-900 dark:border-zinc-800'}`}>
            <div 
                className="bg-gray-50 dark:bg-zinc-800/50 px-3 py-2 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between cursor-pointer"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <h3 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-2">
                    <Wand2 size={14} className={section.isApplied ? "text-gray-400" : "text-brand-red"} /> 
                    {section.title} 
                    {section.isApplied && <span className="ml-2 px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-[9px]">APPLIED</span>}
                </h3>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-gray-400">{section.changes.length} changes</span>
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
            </div>
            
            {isExpanded && (
                <>
                    <div className="p-3 bg-blue-50/50 dark:bg-blue-900/5 border-b border-gray-100 dark:border-zinc-800">
                        <p className="text-[11px] text-gray-600 dark:text-gray-400 italic leading-snug">{section.summary}</p>
                    </div>
                    <div className="p-2 space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                        {section.changes.map((change, idx) => (
                            <div key={idx} className={`bg-white dark:bg-zinc-950 border rounded-lg transition-colors ${selectedChanges.has(idx) ? 'border-brand-red/40 shadow-sm' : 'border-gray-200 dark:border-zinc-800'}`}>
                                <div className="flex items-center p-2 gap-3 cursor-pointer select-none group" onClick={() => toggleChangeSelection(idx)}>
                                    <div className={`flex-shrink-0 transition-colors ${selectedChanges.has(idx) ? 'text-brand-red' : 'text-gray-300 dark:text-gray-600 group-hover:text-gray-400'}`}>
                                        {selectedChanges.has(idx) ? <CheckSquare size={16} /> : <Square size={16} />}
                                    </div>
                                    <div className="flex-1 text-xs font-medium text-gray-800 dark:text-gray-200 leading-snug line-clamp-2">{change.description}</div>
                                    <button onClick={(e) => { e.stopPropagation(); setExpandedChange(expandedChange === idx ? null : idx); }} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                                        {expandedChange === idx ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                    </button>
                                </div>
                                {expandedChange === idx && (
                                    <div className="px-3 pb-3 pt-0 border-t border-dashed border-gray-100 dark:border-zinc-800 text-[10px]">
                                        <div className="mt-2 space-y-1">
                                            <div className="bg-red-50 dark:bg-red-900/10 p-2 rounded text-gray-600 dark:text-gray-300 font-mono overflow-x-auto">
                                                <span className="font-bold text-red-500 block mb-1">Original</span>
                                                {change.originalText}
                                            </div>
                                            <div className="bg-green-50 dark:bg-green-900/10 p-2 rounded text-gray-600 dark:text-gray-300 font-mono overflow-x-auto">
                                                <span className="font-bold text-green-500 block mb-1">Replacement</span>
                                                {change.replacementText}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="p-2 bg-gray-50 dark:bg-zinc-800/50 border-t border-gray-100 dark:border-zinc-800 flex gap-2">
                        <button
                            onClick={() => onApplySection(section.changes.filter((_, i) => selectedChanges.has(i)), section.id)}
                            disabled={selectedChanges.size === 0 || section.isApplied}
                            className="flex-1 py-2 bg-brand-red text-white rounded-lg font-bold text-xs hover:bg-red-700 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:bg-gray-400"
                        >
                            <Check size={14} /> {section.isApplied ? 'Applied' : `Apply ${selectedChanges.size} Changes`}
                        </button>
                        <button
                            onClick={onDownloadSection}
                            className="py-2 px-3 bg-zinc-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-zinc-300 dark:hover:bg-zinc-700"
                            title="Download with Changes Applied"
                        >
                            <Download size={14} />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

// Segment Component for Detection
const DetectionSegmentComponent: React.FC<{ 
    segment: DetectionSegment; 
    idx: number; 
    mode: string;
    onSuggestClick: (suggestion: string) => void;
}> = ({ 
    segment, 
    idx, 
    mode,
    onSuggestClick
}) => {
    const [isOpen, setIsOpen] = useState(false);
    
    // Dynamic color calculation based on score
    // Score 0 = Bad (Red), Score 100 = Good (Green)
    const getSegmentColor = (score: number) => {
        // HSL: 0 is Red, 120 is Green.
        // We map 0-100 score to 0-120 hue
        const hue = Math.max(0, Math.min(120, score * 1.2));
        return `hsla(${hue}, 85%, 45%, 1)`;
    };

    const borderColor = getSegmentColor(segment.score);

    return (
        <div className="mb-2 transition-all">
            <div 
                onClick={() => setIsOpen(!isOpen)}
                className={`p-3 rounded-lg border-l-4 cursor-pointer transition-all hover:shadow-md ${isOpen ? 'shadow-md bg-white dark:bg-zinc-900' : 'bg-gray-50 dark:bg-zinc-900/30'}`}
                style={{ borderLeftColor: borderColor }}
            >
                <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                        Segment {idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                        {segment.score < 50 && <AlertCircle size={14} className="text-brand-red animate-pulse" />}
                        <span className="text-xs font-mono font-bold" style={{ color: borderColor }}>
                            {segment.score}/100
                        </span>
                    </div>
                </div>
                
                <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed line-clamp-3 italic mb-2">
                    "{segment.text.substring(0, 150)}..."
                </p>

                {isOpen && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-zinc-800 animate-in slide-in-from-top-2">
                        <div className="mb-3">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Analysis</span>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{segment.explanation}</p>
                        </div>
                        
                        {segment.suggestion && (
                             <div 
                                className="bg-blue-50 dark:bg-blue-900/10 p-2 rounded-lg border border-blue-100 dark:border-blue-900/20 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSuggestClick(segment.suggestion);
                                }}
                             >
                                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase flex items-center gap-1">
                                    <Sparkles size={10} /> Recommended Fix (Click to Prompt)
                                </span>
                                <p className="text-xs text-blue-800 dark:text-blue-200 mt-1 font-medium">{segment.suggestion}</p>
                             </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};


const AISidebar: React.FC<AISidebarProps> = ({ isOpen, onClose, markdown, onApplyFixes, onInsertImage, onInsertText }) => {
  const [activeTab, setActiveTab] = useState<'analysis' | 'humanize' | 'detection' | 'research' | 'review' | 'visuals'>('analysis');
  
  // Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState('');
  const [analysisSections, setAnalysisSections] = useState<AnalysisSection[]>([]);
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('manuscript');
  const [auditInstruction, setAuditInstruction] = useState('');
  
  // Humanize State
  const [humanizeMode, setHumanizeMode] = useState<'ghost' | 'professor'>('ghost');
  const [isHumanizing, setIsHumanizing] = useState(false);
  const [humanizeProgress, setHumanizeProgress] = useState('');
  const [humanizeSections, setHumanizeSections] = useState<AnalysisSection[]>([]);
  const [humanizeInstruction, setHumanizeInstruction] = useState('');

  // Professor Mode State (within Humanize tab)
  const [profChatHistory, setProfChatHistory] = useState<ChatMessage[]>([]);
  const [profChatInput, setProfChatInput] = useState('');
  const [isProfChatLoading, setIsProfChatLoading] = useState(false);

  // Detection State
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionResult, setDetectionResult] = useState<AIDetectionResult | null>(null);
  const [detectionProgress, setDetectionProgress] = useState('');
  const [criticResult, setCriticResult] = useState<{ severity: string, rationale: string } | null>(null);
  const [detectionSettings, setDetectionSettings] = useState<DetectionSettings>({
      mode: 'forensic',
      register: 'academic',
      sensitivity: 'level2',
      criteria: {
          stylistic: true,
          numerology: true,
          logic: true,
          facts: true,
          bias: false
      },
      customPrompt: ''
  });
  const [showDetectionSettings, setShowDetectionSettings] = useState(false);
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [isGeneratingRefinement, setIsGeneratingRefinement] = useState(false);
  
  // Detection Follow-up Chat State
  const [detectionChatHistory, setDetectionChatHistory] = useState<ChatMessage[]>([]);
  const [detectionChatInput, setDetectionChatInput] = useState('');
  const [isDetectionChatLoading, setIsDetectionChatLoading] = useState(false);

  // Active Research State (Chat with Tools)
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [researchEdits, setResearchEdits] = useState<AnalysisSection[]>([]);

  // Peer Review State
  const [personas, setPersonas] = useState<ReviewerPersona[]>([]);
  const [reviews, setReviews] = useState<PeerReview[]>([]);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewProgress, setReviewProgress] = useState('');
  const [unifiedReviewOutput, setUnifiedReviewOutput] = useState('');

  // Visuals State
  const [isScanning, setIsScanning] = useState(false);
  const [figureSuggestions, setFigureSuggestions] = useState<FigureSuggestion[]>([]);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const profChatEndRef = useRef<HTMLDivElement>(null);
  const detectionChatEndRef = useRef<HTMLDivElement>(null);

  // Load state from localStorage on mount
  useEffect(() => {
      const savedAnalysis = localStorage.getItem('md2pdf_analysis_sections');
      const savedHumanize = localStorage.getItem('md2pdf_humanize_sections');
      if (savedAnalysis) {
          try { setAnalysisSections(JSON.parse(savedAnalysis)); } catch(e) { console.warn("Failed to parse saved analysis sections:", e); }
      }
      if (savedHumanize) {
          try { setHumanizeSections(JSON.parse(savedHumanize)); } catch(e) { console.warn("Failed to parse saved humanize sections:", e); }
      }
  }, []);

  // Save state to localStorage whenever it changes
  useEffect(() => {
      localStorage.setItem('md2pdf_analysis_sections', JSON.stringify(analysisSections));
  }, [analysisSections]);

  useEffect(() => {
      localStorage.setItem('md2pdf_humanize_sections', JSON.stringify(humanizeSections));
  }, [humanizeSections]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  useEffect(() => {
    profChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [profChatHistory, humanizeMode]);

  useEffect(() => {
    if (activeTab === 'detection') {
        detectionChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [detectionChatHistory, activeTab]);

  const handleAnalyze = async () => {
    // Immediate reset for new audit run
    setIsAnalyzing(true);
    setAnalysisSections([]); 
    try {
      const results = await analyzeMarkdown(
          markdown, 
          auditInstruction, 
          analysisMode,
          (status) => setAnalysisProgress(status)
      );
      setAnalysisSections(results);
    } catch (e) { alert("Analysis failed."); }
    finally { setIsAnalyzing(false); setAnalysisProgress(''); }
  };

  const handleHumanize = async () => {
      // Immediate reset for new humanization run
      setIsHumanizing(true);
      setHumanizeSections([]);
      try {
          const results = await humanizeMarkdown(
              markdown, 
              undefined, 
              (status) => setHumanizeProgress(status),
              humanizeInstruction
          );
          setHumanizeSections(results);
      } catch (e) { alert("Humanization failed."); }
      finally { setIsHumanizing(false); setHumanizeProgress(''); }
  };

  const handleProfessorChatSend = async () => {
      if (!profChatInput.trim()) return;
      const input = profChatInput;
      setProfChatInput('');
      setProfChatHistory(prev => [...prev, { role: 'user', text: input }]);
      setIsProfChatLoading(true);
      try {
          const res = await activeResearchChat(profChatHistory, input, markdown);
          setProfChatHistory(prev => [...prev, { role: 'model', text: res.text, toolCalls: res.toolCalls }]);
      } catch (e) { alert("Professor chat failed."); }
      finally { setIsProfChatLoading(false); }
  }

  const handleDetect = async () => {
      setIsDetecting(true);
      setDetectionResult(null);
      setCriticResult(null); // Reset critic
      setDetectionChatHistory([]); 
      setRefinementPrompt(''); 
      setDetectionProgress('Initializing Chunk Engine...');
      try {
          const result = await detectAI(
              markdown, 
              detectionSettings,
              (status) => setDetectionProgress(status)
          );
          setDetectionResult(result);

          // Trigger Devil's Advocate if in Accuracy Mode
          if (detectionSettings.mode === 'accuracy') {
              setDetectionProgress('Summoning Devil\'s Advocate...');
              const critique = await critiqueReviewPrompt(markdown, result.detailedAnalysis, detectionSettings);
              setCriticResult({ severity: critique.severity, rationale: critique.rationale });
              
              if (critique.severity !== 'minor') {
                  // Auto-switch to Researcher for Critical/Major issues
                  setChatInput(critique.revisedPrompt);
                  setActiveTab('research');
              }
          }

      } catch (e) { alert("Detection failed."); }
      finally { setIsDetecting(false); setDetectionProgress(''); }
  };

  const handleGenerateRefinement = async () => {
    if(!detectionResult) return;
    setIsGeneratingRefinement(true);
    try {
        const prompt = await generateRefinementPrompt(detectionResult);
        setRefinementPrompt(prompt);
        
        // Logic: Accuracy -> Researcher, Forensic -> Ghostwriter
        if (detectionSettings.mode === 'accuracy') {
             setActiveTab('research');
             setChatInput(prompt);
        } else {
             setActiveTab('humanize');
             setHumanizeMode('ghost');
             setHumanizeInstruction(prompt);
        }
    } catch(e) { alert("Failed to generate prompt"); }
    finally { setIsGeneratingRefinement(false); }
  };

  const handleSuggestionClick = (suggestion: string) => {
      const prompt = `Fix the following issue: ${suggestion}`;
      // Logic: Accuracy -> Researcher, Forensic -> Ghostwriter
      if (detectionSettings.mode === 'accuracy') {
          setActiveTab('research');
          setChatInput(prompt);
      } else {
          setActiveTab('humanize');
          setHumanizeMode('ghost');
          setHumanizeInstruction(prompt);
      }
  };

  const handleApplySection = (changes: ChangeSuggestion[], sectionId: string, type: 'analysis' | 'humanize' | 'research') => {
      let newMarkdown = markdown;
      let appliedCount = 0;
      
      const sortedChanges = [...changes].sort((a, b) => b.originalText.length - a.originalText.length);

      for (const change of sortedChanges) {
          if (newMarkdown.includes(change.originalText)) {
              // Fix #11: replaceAll to handle duplicate text occurrences
              newMarkdown = newMarkdown.replaceAll(change.originalText, change.replacementText);
              appliedCount++;
          }
      }
      
      if (appliedCount > 0) {
          onApplyFixes(newMarkdown);
          if (type === 'analysis') {
              setAnalysisSections(prev => prev.map(s => s.id === sectionId ? { ...s, isApplied: true } : s));
          } else if (type === 'humanize') {
              setHumanizeSections(prev => prev.map(s => s.id === sectionId ? { ...s, isApplied: true } : s));
          } else {
              setResearchEdits(prev => prev.map(s => s.id === sectionId ? { ...s, isApplied: true } : s));
          }
      } else {
          alert("Could not find original text for these changes. The document may have been modified manually.");
      }
  };

  const handleApplyAll = (sections: AnalysisSection[], type: 'analysis' | 'humanize' | 'research') => {
      let newMarkdown = markdown;
      const allChanges = sections.flatMap(s => s.changes).filter((_, i, arr) => {
         return true; 
      });

      allChanges.sort((a, b) => b.originalText.length - a.originalText.length);
      
      let appliedCount = 0;
      for (const change of allChanges) {
          if (newMarkdown.includes(change.originalText)) {
              newMarkdown = newMarkdown.replaceAll(change.originalText, change.replacementText);
              appliedCount++;
          }
      }

      if (appliedCount > 0) {
          onApplyFixes(newMarkdown);
          if (type === 'analysis') setAnalysisSections(prev => prev.map(s => ({ ...s, isApplied: true })));
          else if (type === 'humanize') setHumanizeSections(prev => prev.map(s => ({ ...s, isApplied: true })));
          else setResearchEdits(prev => prev.map(s => ({ ...s, isApplied: true })));
      } else {
          alert("No changes could be applied.");
      }
  };

  const handleClearResults = (type: 'analysis' | 'humanize' | 'research') => {
      if (type === 'analysis') setAnalysisSections([]);
      else if (type === 'humanize') setHumanizeSections([]);
      else setResearchEdits([]);
  };

  const handleDownloadPatched = (sections: AnalysisSection[]) => {
      let patchedMarkdown = markdown;
      const allChanges = sections.flatMap(s => s.changes);
      // Simple replace logic - robust logic would need offsets but string matching is safer for now
      allChanges.sort((a, b) => b.originalText.length - a.originalText.length);
      for (const change of allChanges) {
          if (patchedMarkdown.includes(change.originalText)) {
              patchedMarkdown = patchedMarkdown.replaceAll(change.originalText, change.replacementText);
          }
      }
      
      const blob = new Blob([patchedMarkdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `patched_document_${Date.now()}.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  // Peer Review Logic
  const handleIdentifyReviewers = async () => {
      setIsIdentifying(true);
      try {
          const result = await identifyReviewers(markdown);
          setPersonas(result);
      } catch(e) { alert("Failed to identify reviewers."); }
      finally { setIsIdentifying(false); }
  }

  const handleRunPeerReview = async () => {
      if(personas.length === 0) return;
      setIsReviewing(true);
      setReviews([]);
      setUnifiedReviewOutput('');
      
      try {
          setReviewProgress('Simulating reviews concurrently...');
          
          const reviewPromises = personas.map(persona => 
              simulatePeerReview(markdown, persona, (s) => {})
          );
          
          const results = await Promise.all(reviewPromises);
          setReviews(results);
          
          // Generate Unified Chat Output
          const output = results.map(r => `
### REVIEWER: ${r.reviewerName}
**Score:** ${r.score}/10
**Decision:** ${r.decision.toUpperCase()}

"${r.comments}"

**CRITIQUES:**
${r.critiques.map(c => `- [${c.severity.toUpperCase()}] ${c.section}: ${c.issue}`).join('\n')}
--------------------------------------------------
`).join('\n');
          
          setUnifiedReviewOutput(output.trim());

      } catch(e) { alert("Peer review failed."); }
      finally { setIsReviewing(false); setReviewProgress(''); }
  }

  // Active Research Chat
  async function handleSendChat() {
      if (!chatInput.trim()) return;
      const input = chatInput;
      setChatInput('');
      setChatHistory(prev => [...prev, { role: 'user', text: input }]);
      setIsChatLoading(true);
      try {
          // Use Active Research Chat
          const res = await activeResearchChat(chatHistory, input, markdown);
          setChatHistory(prev => [...prev, { role: 'model', text: res.text, toolCalls: res.toolCalls }]);
          
          // Generate Edits from the Conversation Context
          if (res.text.length > 50) { // Only generate edits if response is substantial
              const edits = await generateResearchEdits(res.text, markdown);
              if (edits.changes.length > 0) {
                  setResearchEdits(prev => [...prev, edits]);
              }
          }
      } catch (e) { alert("Chat failed."); }
      finally { setIsChatLoading(false); }
  }

  if (!isOpen) return null;

  return (
    <div className="w-[450px] h-full bg-white dark:bg-zinc-950 border-l border-gray-200 dark:border-zinc-800 flex flex-col shadow-2xl z-40 transition-all absolute right-0 top-0">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-zinc-800 bg-brand-gold/10">
        <div className="flex items-center gap-2 text-brand-black dark:text-brand-gold">
          <Sparkles size={18} fill="currentColor" />
          <h2 className="font-bold font-mono tracking-tight text-sm">Gemini Science Engine</h2>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-black/10 rounded-full transition-colors"><X size={18} /></button>
      </div>

      <div className="flex border-b border-gray-200 dark:border-zinc-800 shrink-0 bg-gray-50/50 dark:bg-zinc-900/50 overflow-x-auto no-scrollbar">
        {[
            { id: 'analysis', icon: BrainCircuit, label: 'Audit' },
            { id: 'humanize', icon: Ghost, label: 'Humanizer' },
            { id: 'detection', icon: Fingerprint, label: 'Detect' },
            { id: 'research', icon: Microscope, label: 'Research' },
            { id: 'review', icon: Users, label: 'Review' },
            { id: 'visuals', icon: ImageIcon, label: 'Visual' }
        ].map(tab => (
            <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)} 
                className={`flex-1 min-w-max px-3 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${activeTab === tab.id ? 'text-brand-red border-b-2 border-brand-red bg-red-50/50 dark:bg-red-900/10' : 'text-gray-400 hover:text-gray-700'}`}
            >
                <tab.icon size={14} /> {tab.label}
            </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50/30 dark:bg-zinc-900/30 flex flex-col space-y-4">
        
        {activeTab === 'analysis' && (
          <div className="space-y-4 pb-12">
            <div className="bg-white dark:bg-zinc-800 p-1 rounded-lg border border-gray-200 dark:border-zinc-700 flex">
                <button onClick={() => setAnalysisMode('manuscript')} className={`flex-1 py-2 text-[10px] font-bold rounded ${analysisMode === 'manuscript' ? 'bg-brand-red text-white' : 'text-gray-500'}`}>Manuscript</button>
                <button onClick={() => setAnalysisMode('conceptual')} className={`flex-1 py-2 text-[10px] font-bold rounded ${analysisMode === 'conceptual' ? 'bg-brand-red text-white' : 'text-gray-500'}`}>Conceptual</button>
            </div>
            
            <textarea
                value={auditInstruction}
                onChange={(e) => setAuditInstruction(e.target.value)}
                placeholder="Optional: Provide specific focus instructions for the audit..."
                className="w-full p-3 text-xs bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg outline-none focus:border-brand-red min-h-[80px] resize-none"
            />

            <button onClick={handleAnalyze} disabled={isAnalyzing} className="w-full py-3 bg-brand-black dark:bg-white text-white dark:text-black rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all hover:scale-[1.02]">
                {isAnalyzing ? <Loader2 size={16} className="animate-spin" /> : <BrainCircuit size={16} />}
                {isAnalyzing ? (analysisProgress || 'Running Audit...') : 'Run Full Document Audit'}
            </button>
            
            {/* Render Segments */}
            {analysisSections.map((section) => (
                <ChangeSectionComponent 
                    key={section.id} 
                    section={section} 
                    onApplySection={(changes, id) => handleApplySection(changes, id, 'analysis')}
                    onDownloadSection={() => handleDownloadPatched([section])}
                />
            ))}

            {analysisSections.length > 0 && (
                <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-zinc-700">
                    <button 
                        onClick={() => handleApplyAll(analysisSections, 'analysis')}
                        className="flex-1 py-2 bg-brand-red text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 hover:bg-red-700"
                    >
                        <Check size={14} /> Apply All
                    </button>
                    <button 
                        onClick={() => handleDownloadPatched(analysisSections)}
                        className="py-2 px-3 bg-zinc-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-zinc-300 dark:hover:bg-zinc-700"
                        title="Download All Changes"
                    >
                        <Download size={14} />
                    </button>
                    <button 
                        onClick={() => handleClearResults('analysis')}
                        className="py-2 px-4 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold hover:bg-red-200 dark:hover:bg-red-900/40"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            )}
          </div>
        )}

        {activeTab === 'humanize' && (
            <div className="space-y-4 pb-12 h-full flex flex-col">
                <div className="flex bg-gray-100 dark:bg-zinc-800 rounded-lg p-1 text-[10px] font-bold shrink-0">
                    <button 
                        onClick={() => setHumanizeMode('ghost')}
                        className={`flex-1 py-2 rounded-md transition-all flex items-center justify-center gap-2 ${humanizeMode === 'ghost' ? 'bg-white dark:bg-zinc-700 shadow-sm text-brand-red' : 'text-gray-500'}`}
                    >
                        <Ghost size={14} /> GhostWriter
                    </button>
                    <button 
                        onClick={() => setHumanizeMode('professor')}
                        className={`flex-1 py-2 rounded-md transition-all flex items-center justify-center gap-2 ${humanizeMode === 'professor' ? 'bg-white dark:bg-zinc-700 shadow-sm text-brand-red' : 'text-gray-500'}`}
                    >
                        <GraduationCap size={14} /> Active Researcher
                    </button>
                </div>

                {humanizeMode === 'ghost' ? (
                    <div className="space-y-4">
                        <div className="bg-brand-red/5 p-4 rounded-xl border border-brand-red/10">
                            <h3 className="text-xs font-bold text-brand-red mb-2 uppercase flex items-center gap-2">
                                <Ghost size={16} /> GhostWriter Entropy Engine
                            </h3>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed mb-4">
                                Defeats high-fidelity detection via Perplexity Elevation, Burstiness Enforcement, and Linguistic Re-balancing.
                            </p>
                            
                            <textarea
                                value={humanizeInstruction}
                                onChange={(e) => setHumanizeInstruction(e.target.value)}
                                placeholder="Optional: Provide specific focus instructions for the humanizer..."
                                className="w-full p-3 text-xs bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg outline-none focus:border-brand-red min-h-[80px] resize-none mb-4"
                            />

                            <button onClick={handleHumanize} disabled={isHumanizing} className="w-full py-3 bg-brand-red text-white rounded-lg font-bold text-xs flex items-center justify-center gap-2 hover:bg-red-700 transition-all">
                                {isHumanizing ? <Loader2 size={16} className="animate-spin" /> : <Ghost size={16} />}
                                {isHumanizing ? (humanizeProgress || 'Injecting Entropy...') : 'Humanize Manuscript'}
                            </button>
                        </div>
                        
                        {humanizeSections.map((section) => (
                            <ChangeSectionComponent 
                                key={section.id} 
                                section={section} 
                                onApplySection={(changes, id) => handleApplySection(changes, id, 'humanize')}
                                onDownloadSection={() => handleDownloadPatched([section])}
                            />
                        ))}

                        {humanizeSections.length > 0 && (
                            <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-zinc-700">
                                <button 
                                    onClick={() => handleApplyAll(humanizeSections, 'humanize')}
                                    className="flex-1 py-2 bg-brand-red text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 hover:bg-red-700"
                                >
                                    <Check size={14} /> Apply All
                                </button>
                                <button 
                                    onClick={() => handleDownloadPatched(humanizeSections)}
                                    className="py-2 px-3 bg-zinc-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-zinc-300 dark:hover:bg-zinc-700"
                                >
                                    <Download size={14} />
                                </button>
                                <button 
                                    onClick={() => handleClearResults('humanize')}
                                    className="py-2 px-4 bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold hover:bg-red-200 dark:hover:bg-red-900/40"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    // Professor Mode (Active Researcher Chat)
                    <div className="flex flex-col h-full flex-1 min-h-0">
                         <div className="bg-purple-50 dark:bg-purple-900/10 p-3 rounded-lg border border-purple-100 dark:border-purple-800 mb-2 shrink-0">
                            <h3 className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2 mb-1">
                                <GraduationCap size={14} /> Berkeley Professor Mode
                            </h3>
                            <p className="text-[10px] text-purple-600 dark:text-purple-400">
                                Hyper-literal formalism enabled. Active tools: <span className="font-mono bg-purple-100 dark:bg-purple-900/50 px-1 rounded">code_exec</span>, <span className="font-mono bg-purple-100 dark:bg-purple-900/50 px-1 rounded">google_search</span>.
                            </p>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4 px-1">
                            {profChatHistory.map((msg, i) => (
                                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                    <div className={`p-3 rounded-2xl max-w-[95%] text-sm ${msg.role === 'user' ? 'bg-purple-600 text-white' : 'bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700'}`}>
                                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                                        {msg.toolCalls && msg.toolCalls.length > 0 && (
                                            <div className="mt-2 pt-2 border-t border-gray-100 dark:border-zinc-700/50 space-y-1">
                                                {msg.toolCalls.map((tool, ti) => (
                                                    <div key={ti} className="text-[10px] font-mono flex items-center gap-1.5 text-gray-500 bg-gray-50 dark:bg-zinc-900 p-1.5 rounded">
                                                        {tool.name === 'googleSearch' ? <Search size={10} /> : <Code2 size={10} />}
                                                        Called: {tool.name}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        <div className={`flex justify-end mt-2 pt-2 border-t ${msg.role === 'user' ? 'border-white/20' : 'border-gray-100 dark:border-zinc-700'}`}>
                                            <CopyAction text={msg.text} className={msg.role === 'user' ? 'text-white/80 hover:text-white' : 'text-gray-400 hover:text-purple-600'} />
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {isProfChatLoading && (
                                <div className="flex items-center gap-2 text-xs text-purple-500 animate-pulse">
                                    <BrainCircuit size={14} /> Thinking...
                                </div>
                            )}
                            <div ref={profChatEndRef} />
                        </div>
                        
                        <div className="flex gap-2 mt-auto pt-2">
                            <input value={profChatInput} onChange={e => setProfChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleProfessorChatSend()} placeholder="Ask the Professor..." className="flex-1 p-3 text-sm bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg outline-none focus:border-purple-500" />
                            <button onClick={() => handleProfessorChatSend()} className="p-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700"><Send size={18} /></button>
                        </div>
                    </div>
                )}
            </div>
        )}

        {activeTab === 'detection' && (
            <div className="space-y-4 pb-8">
                {/* Detection Config Section */}
                <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl p-4 space-y-4 shadow-sm">
                    {/* Mode Selection */}
                    <div className="flex bg-gray-100 dark:bg-zinc-800 rounded-lg p-1 text-[10px] font-bold">
                        <button 
                            onClick={() => setDetectionSettings(s => ({...s, mode: 'forensic'}))}
                            className={`flex-1 py-1.5 rounded-md transition-all ${detectionSettings.mode === 'forensic' ? 'bg-white dark:bg-zinc-700 shadow-sm text-brand-red' : 'text-gray-500'}`}
                        >
                            Forensic AI
                        </button>
                        <button 
                            onClick={() => setDetectionSettings(s => ({...s, mode: 'accuracy'}))}
                            className={`flex-1 py-1.5 rounded-md transition-all ${detectionSettings.mode === 'accuracy' ? 'bg-white dark:bg-zinc-700 shadow-sm text-brand-red' : 'text-gray-500'}`}
                        >
                            Accuracy
                        </button>
                    </div>

                    <button 
                        onClick={() => setShowDetectionSettings(!showDetectionSettings)}
                        className="flex items-center justify-between w-full text-xs font-bold text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                        <div className="flex items-center gap-2">
                           <Sliders size={14} />
                           Fine-Grained Parameters
                        </div>
                        {showDetectionSettings ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    {showDetectionSettings && (
                        <div className="space-y-4 pt-2 animate-in slide-in-from-top-2">
                             {/* Register & Sensitivity */}
                             <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1">Register</label>
                                    <select 
                                        value={detectionSettings.register}
                                        onChange={(e) => setDetectionSettings(s => ({...s, register: e.target.value as any}))}
                                        className="w-full p-2 text-xs bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded outline-none focus:border-brand-red"
                                    >
                                        <option value="general">General</option>
                                        <option value="academic">Academic</option>
                                        <option value="technical">Technical</option>
                                        <option value="creative">Creative</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1">Sensitivity</label>
                                    <select 
                                        value={detectionSettings.sensitivity}
                                        onChange={(e) => setDetectionSettings(s => ({...s, sensitivity: e.target.value as any}))}
                                        className="w-full p-2 text-xs bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded outline-none focus:border-brand-red"
                                    >
                                        <option value="level1">Standard</option>
                                        <option value="level2">High</option>
                                        <option value="level3">Maximum</option>
                                    </select>
                                </div>
                             </div>

                             {/* Criteria Checkboxes */}
                             <div>
                                <label className="block text-[10px] text-gray-400 uppercase font-bold mb-2">Detection Criteria</label>
                                <div className="space-y-2">
                                    {[
                                        { id: 'stylistic', label: 'Stylistic Patterns' },
                                        { id: 'numerology', label: 'Statistical Anomalies' },
                                        { id: 'logic', label: 'Logical Consistency' },
                                        { id: 'facts', label: 'Factual Accuracy' }
                                    ].map((c) => (
                                        <label key={c.id} className="flex items-center gap-2 text-xs cursor-pointer select-none">
                                            <input 
                                                type="checkbox"
                                                checked={detectionSettings.criteria[c.id as keyof typeof detectionSettings.criteria]}
                                                onChange={(e) => setDetectionSettings(s => ({
                                                    ...s,
                                                    criteria: { ...s.criteria, [c.id]: e.target.checked }
                                                }))}
                                                className="w-4 h-4 rounded border-gray-300 text-brand-red focus:ring-brand-red"
                                            />
                                            <span className="text-gray-700 dark:text-gray-300">{c.label}</span>
                                        </label>
                                    ))}
                                </div>
                             </div>
                        </div>
                    )}
                </div>

                <button onClick={handleDetect} disabled={isDetecting} className="w-full py-4 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-black rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition-all border-b-4 border-brand-red">
                    {isDetecting ? <Loader2 size={16} className="animate-spin" /> : <Fingerprint size={16} />}
                    {isDetecting ? (detectionProgress || 'Scanning...') : `Run ${detectionSettings.mode} Scan`}
                </button>
                
                {/* Devil's Advocate Critic Status */}
                {criticResult && (
                    <div className={`p-3 rounded-lg border flex items-start gap-3 ${
                        criticResult.severity === 'minor' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
                        criticResult.severity === 'major' ? 'bg-orange-50 border-orange-200 text-orange-800' :
                        'bg-red-50 border-red-200 text-red-800'
                    } animate-in slide-in-from-top-2`}>
                        <Gavel size={18} className="mt-0.5" />
                        <div>
                            <h4 className="text-[10px] font-bold uppercase tracking-widest mb-1">Devil's Advocate Critic</h4>
                            <div className="text-xs font-bold mb-1">Severity: {criticResult.severity.toUpperCase()}</div>
                            <p className="text-xs opacity-90">{criticResult.rationale}</p>
                            <div className="mt-2 text-[10px] bg-black/5 p-1 rounded font-mono">
                                Action: {criticResult.severity === 'minor' ? 'Refining Prompt' : criticResult.severity === 'major' ? 'Deep Edit Mode' : 'Complete Rewrite Mandated'}
                            </div>
                        </div>
                    </div>
                )}

                {detectionResult && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                        {/* Result Header */}
                        <div className={`p-4 rounded-xl border flex items-center gap-4 ${detectionResult.score < 50 ? 'bg-red-50 border-red-100 text-red-700 dark:bg-red-900/10' : 'bg-green-50 border-green-100 text-green-700 dark:bg-green-900/10'}`}>
                            <div className="p-3 bg-white dark:bg-zinc-900 rounded-full shadow-sm">
                                {detectionSettings.mode === 'accuracy' ? <Check size={24} /> : <ShieldAlert size={24} />}
                            </div>
                            <div>
                                <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-60">Verdict</h4>
                                <div className="text-xl font-black">{detectionResult.verdict}</div>
                                <div className="text-xs font-medium opacity-80">{detectionResult.score}/100 Score</div>
                            </div>
                        </div>

                        {/* Meta Synthesis Button */}
                        <button 
                            onClick={handleGenerateRefinement} 
                            disabled={isGeneratingRefinement}
                            className="w-full py-3 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 border border-blue-500/30 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all"
                        >
                             {isGeneratingRefinement ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
                             Generate Meta Synthesis Prompt
                        </button>

                        {/* Segment Heat Map */}
                        <div>
                             <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Segment Heat Map</h4>
                             <div className="space-y-1">
                                {detectionResult.segments?.map((segment, i) => (
                                    <DetectionSegmentComponent 
                                        key={i} 
                                        segment={segment} 
                                        idx={i} 
                                        mode={detectionSettings.mode}
                                        onSuggestClick={handleSuggestionClick}
                                    />
                                ))}
                             </div>
                        </div>

                        {/* Analysis Body */}
                        <div className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg">
                            <h4 className="text-[10px] font-bold text-gray-400 uppercase mb-2">Detailed Analysis</h4>
                            <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{detectionResult.detailedAnalysis}</p>
                        </div>
                    </div>
                )}
            </div>
        )}

        {activeTab === 'research' && (
            <div className="flex flex-col h-full space-y-4 pb-12">
                <div className="bg-blue-50 dark:bg-blue-900/10 p-3 rounded-lg border border-blue-100 dark:border-blue-800 shrink-0">
                    <h3 className="text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center gap-2 mb-1">
                        <Microscope size={14} /> Active Research Mode
                    </h3>
                    <p className="text-[10px] text-blue-600 dark:text-blue-400">
                        Enhanced with <span className="font-bold">Google Search</span>. 
                        Ask to find citations, verify facts, or explore related work.
                    </p>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-4 px-1">
                    {/* Research Chat Logs */}
                    {chatHistory.map((msg, i) => (
                        <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className={`p-3 rounded-2xl max-w-[95%] text-sm ${msg.role === 'user' ? 'bg-brand-red text-white' : 'bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700'}`}>
                                <ReactMarkdown>{msg.text}</ReactMarkdown>
                                
                                {msg.toolCalls && msg.toolCalls.length > 0 && (
                                    <div className="mt-2 pt-2 border-t border-gray-100 dark:border-zinc-700/50 space-y-1">
                                        {msg.toolCalls.map((tool, ti) => (
                                            <div key={ti} className="text-[10px] font-mono flex items-center gap-1.5 text-gray-500 bg-gray-50 dark:bg-zinc-900 p-1.5 rounded">
                                                {tool.name === 'googleSearch' ? <Search size={10} /> : <Code2 size={10} />}
                                                Called: {tool.name}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className={`flex justify-end mt-2 pt-2 border-t ${msg.role === 'user' ? 'border-white/20' : 'border-gray-100 dark:border-zinc-700'}`}>
                                    <CopyAction text={msg.text} className={msg.role === 'user' ? 'text-white/80 hover:text-white' : 'text-gray-400 hover:text-brand-red'} />
                                </div>
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>

                {/* Research Action Items (Edits) */}
                {researchEdits.length > 0 && (
                    <div className="bg-gray-50 dark:bg-zinc-900 border-t border-gray-200 dark:border-zinc-800 p-2 max-h-[40%] overflow-y-auto">
                        <div className="flex items-center justify-between mb-2 px-1">
                            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Research Action Items</h4>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => handleApplyAll(researchEdits, 'research')}
                                    className="text-[10px] font-bold text-brand-red hover:underline"
                                >
                                    Apply All
                                </button>
                                <button
                                    onClick={() => handleDownloadPatched(researchEdits)}
                                    className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                                >
                                    <Download size={10} /> Download
                                </button>
                            </div>
                        </div>
                        {researchEdits.map((section) => (
                            <ChangeSectionComponent 
                                key={section.id} 
                                section={section} 
                                onApplySection={(changes, id) => handleApplySection(changes, id, 'research')}
                                onDownloadSection={() => handleDownloadPatched([section])}
                            />
                        ))}
                    </div>
                )}

                <div className="flex gap-2 shrink-0">
                    <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendChat()} placeholder="Ask research question..." className="flex-1 p-3 text-sm bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg outline-none focus:border-brand-red" />
                    <button onClick={() => handleSendChat()} className="p-3 bg-brand-red text-white rounded-lg"><Send size={18} /></button>
                </div>
            </div>
        )}

        {activeTab === 'review' && (
            <div className="space-y-4 pb-12">
                <div className="bg-purple-50 dark:bg-purple-900/10 p-4 rounded-xl border border-purple-100 dark:border-purple-800">
                    <h3 className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2 mb-2">
                        <Users size={16} /> Fierce Peer Review Simulation
                    </h3>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400 mb-4">
                        Algorithmic persona generation creates a board of 3 hyper-critical reviewers to simulate the real submission process.
                    </p>
                    
                    {personas.length === 0 ? (
                        <button onClick={handleIdentifyReviewers} disabled={isIdentifying} className="w-full py-2 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 transition-all flex items-center justify-center gap-2">
                            {isIdentifying ? <Loader2 size={14} className="animate-spin" /> : <ScanSearch size={14} />}
                            Step 1: Identify Review Board
                        </button>
                    ) : (
                         <div className="space-y-3">
                            <div className="grid grid-cols-1 gap-2">
                                {personas.map(p => (
                                    <div key={p.id} className="bg-white dark:bg-zinc-900 p-2 rounded border border-purple-200 dark:border-purple-800/30">
                                        <div className="font-bold text-xs">{p.name}</div>
                                        <div className="text-[10px] text-gray-500 italic">{p.bias}</div>
                                    </div>
                                ))}
                            </div>
                            <button onClick={handleRunPeerReview} disabled={isReviewing} className="w-full py-3 bg-brand-red text-white rounded-lg text-xs font-bold hover:bg-red-700 transition-all flex items-center justify-center gap-2">
                                {isReviewing ? <Loader2 size={14} className="animate-spin" /> : <BookOpen size={14} />}
                                {isReviewing ? (reviewProgress || 'Reviewing...') : 'Step 2: Start Concurrent Peer Review Simulation'}
                            </button>
                         </div>
                    )}
                </div>

                {/* Unified Copyable Review Box */}
                {unifiedReviewOutput && (
                    <div className="animate-in slide-in-from-bottom-2">
                         <div className="flex justify-between items-center mb-2">
                             <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Review Report</h4>
                             <CopyAction text={unifiedReviewOutput} className="text-gray-500 hover:text-purple-600" />
                         </div>
                         <textarea 
                            readOnly 
                            value={unifiedReviewOutput} 
                            className="w-full h-[400px] p-4 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-lg outline-none resize-none text-gray-700 dark:text-gray-300 custom-scrollbar"
                         />
                    </div>
                )}
            </div>
        )}

        {activeTab === 'visuals' && (
            <div className="space-y-4">
                <button onClick={async () => {
                    setIsScanning(true);
                    const res = await scanForFigures(markdown);
                    setFigureSuggestions(res);
                    setIsScanning(false);
                }} className="w-full py-3 bg-brand-gold text-brand-black rounded-lg font-bold text-xs flex items-center justify-center gap-2 hover:bg-yellow-400 transition-all">
                    {isScanning ? <Loader2 size={16} className="animate-spin" /> : <ScanSearch size={16} />}
                    Scan Resonance Patterns for Visuals
                </button>
                {figureSuggestions.map((s, i) => (
                    <div key={i} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 p-3 rounded-lg">
                        <h4 className="text-xs font-bold mb-1">{s.title}</h4>
                        <p className="text-[10px] text-gray-500 mb-3 italic">"{s.caption}"</p>
                        <button onClick={async () => {
                            setGeneratingId(s.id);
                            const base64 = await generateFigure(s.description, '1K');
                            onInsertImage(base64);
                            setGeneratingId(null);
                        }} className="w-full py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded text-[10px] font-bold hover:bg-zinc-200 transition-colors">
                            {generatingId === s.id ? 'Crystallizing...' : 'Crystallize Figure'}
                        </button>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

export default AISidebar;
