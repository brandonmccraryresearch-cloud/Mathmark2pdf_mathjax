
import React, { useState, useEffect, useRef } from 'react';
import { 
  Bold, Italic, Strikethrough, Heading1, Heading2, Heading3, 
  Link as LinkIcon, Image as ImageIcon, Quote, Code, Terminal, 
  List, ListOrdered, CheckSquare, Table, Minus, Sigma,
  Eye, Columns, PenLine, Undo2, Redo2, Bookmark, Plus, Trash2, X,
  FileText, Scaling, LayoutTemplate, Type, Maximize, Minimize,
  Moon, Sun, SpellCheck, ZoomIn, ZoomOut, RotateCcw,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, ChevronDown, Settings2, CaseSensitive, SlidersHorizontal
} from 'lucide-react';
import { InsertType, ViewMode, Preset, PageSize, Template, FontSize, PDFSettings, PreviewLayout } from '../types';

interface ToolbarProps {
  onInsert: (type: InsertType) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  presets: Preset[];
  onSavePreset: (name: string) => void;
  onLoadPreset: (content: string) => void;
  onDeletePreset: (id: string) => void;
  pageSize: PageSize;
  onPageSizeChange: (size: PageSize) => void;
  template: Template;
  onTemplateChange: (template: Template) => void;
  fontSize: FontSize;
  onFontSizeChange: (size: FontSize) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  spellCheck: boolean;
  onToggleSpellCheck: () => void;
  zoomLevel: number;
  onZoomChange: (zoom: number) => void;
  pdfSettings: PDFSettings;
  onFontChange: (type: 'text' | 'math' | 'both', font: string) => void;
  onMathSettingChange: (key: keyof PDFSettings, value: any) => void;
  previewLayout: PreviewLayout;
  onPreviewLayoutChange: (layout: PreviewLayout) => void;
}

const TEXT_FONTS = [
    'Noto Sans', 'Inter', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Raleway',
    'Fira Sans', 'Fira Code', 'Merriweather', 'PT Serif', 'Playfair Display', 
    'Lora', 'Nunito', 'Ubuntu', 'Oswald', 'Quicksand', 'Rubik', 'Work Sans',
    'Inconsolata', 'Source Code Pro', 'Crimson Text', 'Libre Baskerville',
    'Space Mono', 'IBM Plex Sans', 'IBM Plex Mono', 'Source Serif 4', 
    'DM Sans', 'Manrope', 'Bitter', 'Arvo', 'Barlow', 'Cabin', 'Dosis',
    'Hind', 'Josefin Sans', 'Kanit', 'Libre Franklin', 'Mukta', 'Nanum Gothic',
    'Oxygen', 'PT Sans', 'Teko', 'Titillium Web', 'Yantramanav', 
    'Arial', 'Times New Roman', 'Verdana'
].sort();

const MATH_FONTS = [
    'Noto Sans Math', 'Fira Sans Math', 'STIX Two Math', 'KaTeX_Main', 'Roboto Mono', 
    'Fira Code', 'JetBrains Mono', 'Inconsolata', 'Source Code Pro', 
    'IBM Plex Mono', 'Space Mono', 'Ubuntu', 'Courier New', 'Crimson Text',
    'Liberation Serif', 'Cambria Math'
].sort();

const Toolbar: React.FC<ToolbarProps> = ({ 
  onInsert, viewMode, onViewModeChange, onUndo, onRedo, canUndo, canRedo, presets, onSavePreset, onLoadPreset, onDeletePreset,
  pageSize, onPageSizeChange, template, onTemplateChange, fontSize, onFontSizeChange, theme, onToggleTheme, spellCheck,
  onToggleSpellCheck, zoomLevel, onZoomChange, pdfSettings, onFontChange, onMathSettingChange, previewLayout, onPreviewLayoutChange
}) => {
  const [activeMenu, setActiveMenu] = useState<'presets' | 'typography' | 'template' | 'pageSize' | 'fontSize' | null>(null);
  const [newPresetName, setNewPresetName] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAdvancedMath, setShowAdvancedMath] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else if (document.exitFullscreen) document.exitFullscreen();
  };

  const toggleMenu = (menu: 'presets' | 'typography' | 'template' | 'pageSize' | 'fontSize') => {
    setActiveMenu(activeMenu === menu ? null : menu);
  };

  const handleCreatePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPresetName.trim()) {
      onSavePreset(newPresetName);
      setNewPresetName('');
    }
  };

  const Button = ({ type, icon: Icon, tooltip }: { type: InsertType; icon: React.ElementType; tooltip: string }) => (
    <button onClick={() => onInsert(type)} className="p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 hover:text-brand-red rounded-lg transition-all" title={tooltip}>
      <Icon size={20} strokeWidth={2} />
    </button>
  );

  const Divider = () => <div className="w-px h-6 bg-gray-200 dark:bg-zinc-700 mx-1.5 self-center hidden sm:block" />;

  const weightToThickness = (w: number) => 1.0 + ((w - 100) / 800);
  const thicknessToWeight = (t: number) => Math.round(100 + (t - 1.0) * 800);

  return (
    <div className="flex flex-col border-b border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 no-print select-none shadow-sm relative z-20" ref={menuContainerRef}>
      
      {/* ROW 1: Editing & Formatting Tools */}
      <div className="flex items-center px-4 py-2 border-b border-gray-100 dark:border-zinc-800 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-zinc-700">
        <div className="flex items-center gap-0.5 min-w-max">
          <div className="flex gap-0.5 mr-1">
            <button onClick={onUndo} disabled={!canUndo} className={`p-2 rounded-lg ${!canUndo ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 hover:text-brand-red'}`} title="Undo">
              <Undo2 size={20} />
            </button>
            <button onClick={onRedo} disabled={!canRedo} className={`p-2 rounded-lg ${!canRedo ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 hover:text-brand-red'}`} title="Redo">
              <Redo2 size={20} />
            </button>
          </div>
          <Divider />
          <Button type="bold" icon={Bold} tooltip="Bold" />
          <Button type="italic" icon={Italic} tooltip="Italic" />
          <Button type="strike" icon={Strikethrough} tooltip="Strikethrough" />
          <Divider />
          <Button type="align-left" icon={AlignLeft} tooltip="Align Left" />
          <Button type="align-center" icon={AlignCenter} tooltip="Align Center" />
          <Button type="align-right" icon={AlignRight} tooltip="Align Right" />
          <Button type="align-justify" icon={AlignJustify} tooltip="Justify" />
          <Divider />
          <Button type="h1" icon={Heading1} tooltip="Heading 1" />
          <Button type="h2" icon={Heading2} tooltip="Heading 2" />
          <Button type="h3" icon={Heading3} tooltip="Heading 3" />
          <Divider />
          <Button type="ul" icon={List} tooltip="Bullet List" />
          <Button type="ol" icon={ListOrdered} tooltip="Numbered List" />
          <Button type="check" icon={CheckSquare} tooltip="Task List" />
          <Divider />
          <Button type="link" icon={LinkIcon} tooltip="Insert Link" />
          <Button type="image" icon={ImageIcon} tooltip="Insert Image" />
          <Button type="quote" icon={Quote} tooltip="Blockquote" />
          <Button type="table" icon={Table} tooltip="Insert Table" />
          <Divider />
          <Button type="code" icon={Code} tooltip="Inline Code" />
          <Button type="code-block" icon={Terminal} tooltip="Code Block" />
          <Button type="math" icon={Sigma} tooltip="Math Formula" />
          <Button type="line" icon={Minus} tooltip="Horizontal Line" />
        </div>
      </div>

      {/* ROW 2: Settings, View, Presets */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-gray-50 dark:bg-zinc-950/50 gap-y-2 w-full">
        <div className="flex flex-wrap items-center gap-2">
          
          <div className="relative">
            <button
              onClick={() => toggleMenu('presets')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeMenu === 'presets' ? 'bg-brand-red/10 text-brand-red ring-1 ring-brand-red/20' : 'bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 border border-gray-200 dark:border-zinc-700'}`}
            >
              <Bookmark size={16} />
              <span className="hidden sm:inline">Presets</span>
              <ChevronDown size={12} className={`transition-transform ${activeMenu === 'presets' ? 'rotate-180' : ''}`} />
            </button>
            
            {activeMenu === 'presets' && (
              <div className="absolute top-full left-0 mt-2 w-72 bg-white dark:bg-zinc-800 rounded-lg shadow-xl border border-gray-200 dark:border-zinc-700 p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="mb-3">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Save Selection</label>
                    <form onSubmit={handleCreatePreset} className="flex gap-2">
                      <input type="text" value={newPresetName} onChange={(e) => setNewPresetName(e.target.value)} placeholder="Preset name..." className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-zinc-600 rounded bg-white dark:bg-zinc-900 text-gray-900 dark:text-white focus:border-brand-gold outline-none" />
                      <button type="submit" disabled={!newPresetName.trim()} className="p-1.5 bg-brand-gold text-brand-black rounded hover:bg-yellow-400 disabled:opacity-50"><Plus size={16} /></button>
                    </form>
                </div>
                <div className="border-t border-gray-100 dark:border-zinc-700 my-2" />
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {presets.length === 0 ? <p className="text-xs text-gray-400 text-center py-2">No presets saved.</p> : presets.map(p => (
                      <div key={p.id} className="flex items-center justify-between group p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded cursor-pointer">
                        <button onClick={() => { onLoadPreset(p.content); setActiveMenu(null); }} className="flex-1 text-left text-sm text-gray-700 dark:text-gray-300 truncate">{p.name}</button>
                        <button onClick={(e) => { e.stopPropagation(); onDeletePreset(p.id); }} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 p-1"><Trash2 size={12} /></button>
                      </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Divider />

          {/* Typography (Fonts & Math) */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('typography')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeMenu === 'typography' ? 'bg-brand-red/10 text-brand-red ring-1 ring-brand-red/20' : 'bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 border border-gray-200 dark:border-zinc-700'}`}
            >
              <Type size={16} />
              <span className="hidden sm:inline">Fonts & Math</span>
              <ChevronDown size={12} className={`transition-transform ${activeMenu === 'typography' ? 'rotate-180' : ''}`} />
            </button>
            {activeMenu === 'typography' && (
              <div className="absolute top-full left-0 mt-2 w-80 bg-white dark:bg-zinc-800 rounded-lg shadow-xl border border-gray-200 dark:border-zinc-700 p-4 z-50 animate-in fade-in zoom-in-95 duration-100 max-h-[80vh] overflow-y-auto custom-scrollbar">
                  <div className="mb-4">
                      <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-widest">Document Font</label>
                      <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
                          {TEXT_FONTS.map(f => (
                              <button key={f} onClick={() => onFontChange('text', f)} className={`block w-full text-left px-2 py-1.5 rounded text-sm hover:bg-gray-100 dark:hover:bg-zinc-700 ${pdfSettings.textFont === f ? 'text-brand-red font-bold bg-red-50 dark:bg-red-900/10' : 'text-gray-700 dark:text-gray-300'}`} style={{ fontFamily: `"${f}", sans-serif` }}>{f}</button>
                          ))}
                      </div>
                  </div>
                  <div className="border-t border-gray-100 dark:border-zinc-700 my-3"></div>
                  <div className="mb-4">
                      <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-widest">Math Font</label>
                      <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
                          {MATH_FONTS.map(f => (
                              <button key={f} onClick={() => onFontChange('math', f)} className={`block w-full text-left px-2 py-1.5 rounded text-sm hover:bg-gray-100 dark:hover:bg-zinc-700 ${pdfSettings.mathFont === f ? 'text-brand-red font-bold bg-red-50 dark:bg-red-900/10' : 'text-gray-700 dark:text-gray-300'}`}>{f}</button>
                          ))}
                      </div>
                  </div>
                  
                  <div className="border-t border-gray-100 dark:border-zinc-700 my-3"></div>
                  
                  <div>
                      <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-widest">Math Styling</label>
                      
                      {/* Scale Control */}
                      <div className="flex flex-col mb-3">
                          <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-600 dark:text-gray-400">Size %</span>
                              <input 
                                  type="number"
                                  min="25" max="500"
                                  value={pdfSettings.mathScale}
                                  onChange={(e) => onMathSettingChange('mathScale', Math.min(500, Math.max(25, parseInt(e.target.value) || 100)))}
                                  className="w-14 text-right text-xs p-1 bg-gray-50 dark:bg-zinc-700 border border-gray-200 dark:border-zinc-600 rounded outline-none focus:border-brand-red"
                              />
                          </div>
                          <input 
                            type="range" min="25" max="500" step="5" 
                            value={pdfSettings.mathScale} 
                            onChange={(e) => onMathSettingChange('mathScale', parseInt(e.target.value))}
                            className="w-full accent-brand-red h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                          />
                      </div>

                      {/* Weight Control (Thickness) */}
                      <div className="flex flex-col mb-2">
                          <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-gray-600 dark:text-gray-400">Thickness</span>
                              <span className="text-xs text-gray-500 font-mono">{weightToThickness(pdfSettings.mathWeight).toFixed(1)}</span>
                          </div>
                          <input 
                            type="range" min="1.0" max="2.0" step="0.1" 
                            value={weightToThickness(pdfSettings.mathWeight)} 
                            onChange={(e) => onMathSettingChange('mathWeight', thicknessToWeight(parseFloat(e.target.value)))}
                            className="w-full accent-brand-red h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                          />
                      </div>
                  </div>

                  <div className="border-t border-gray-100 dark:border-zinc-700 my-3"></div>

                  {/* Advanced Layout Section */}
                  <div>
                      <button 
                        onClick={() => setShowAdvancedMath(!showAdvancedMath)} 
                        className="flex items-center justify-between w-full text-[10px] font-bold text-gray-400 uppercase tracking-widest hover:text-brand-red transition-colors"
                      >
                          <span>Advanced Options (Spacing)</span>
                          <SlidersHorizontal size={14} className={showAdvancedMath ? "text-brand-red" : ""} />
                      </button>
                      
                      {showAdvancedMath && (
                          <div className="mt-3 bg-gray-50 dark:bg-zinc-900/50 p-2 rounded-md border border-gray-200 dark:border-zinc-700 animate-in slide-in-from-top-2 duration-200">
                              <div className="flex flex-col mb-3">
                                  <div className="flex items-center justify-between mb-1">
                                      <span className="text-xs text-gray-600 dark:text-gray-400">Body Line Height</span>
                                      <span className="text-xs text-gray-500 font-mono">{pdfSettings.lineHeight.toFixed(2)}</span>
                                  </div>
                                  <input 
                                    type="range" min="1.0" max="3.0" step="0.1" 
                                    value={pdfSettings.lineHeight} 
                                    onChange={(e) => onMathSettingChange('lineHeight', parseFloat(e.target.value))}
                                    className="w-full accent-brand-red h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                                  />
                              </div>

                              <div className="flex flex-col mb-3">
                                  <div className="flex items-center justify-between mb-1">
                                      <span className="text-xs text-gray-600 dark:text-gray-400">Math Line Height</span>
                                      <span className="text-xs text-gray-500 font-mono">{pdfSettings.mathLineHeight.toFixed(2)}</span>
                                  </div>
                                  <input 
                                    type="range" min="1.0" max="3.0" step="0.1" 
                                    value={pdfSettings.mathLineHeight} 
                                    onChange={(e) => onMathSettingChange('mathLineHeight', parseFloat(e.target.value))}
                                    className="w-full accent-brand-red h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                                  />
                              </div>

                              <div className="flex flex-col">
                                  <div className="flex items-center justify-between mb-1">
                                      <span className="text-xs text-gray-600 dark:text-gray-400">Math Spacing (em)</span>
                                      <span className="text-xs text-gray-500 font-mono">{pdfSettings.mathLetterSpacing.toFixed(3)}</span>
                                  </div>
                                  <input 
                                    type="range" min="-0.05" max="0.2" step="0.005" 
                                    value={pdfSettings.mathLetterSpacing} 
                                    onChange={(e) => onMathSettingChange('mathLetterSpacing', parseFloat(e.target.value))}
                                    className="w-full accent-brand-red h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                                  />
                              </div>
                          </div>
                      )}
                  </div>
              </div>
            )}
          </div>

          {/* ... Rest of toolbar (Template, Page Size, etc.) ... */}
          {/* Re-using existing layout logic below for Template/PageSize/FontSize menus */}

          <div className="relative">
            <button
              onClick={() => toggleMenu('template')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeMenu === 'template' ? 'bg-brand-red/10 text-brand-red ring-1 ring-brand-red/20' : 'bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 border border-gray-200 dark:border-zinc-700'}`}
            >
              <LayoutTemplate size={16} />
              <span className="hidden sm:inline">{template}</span>
              <ChevronDown size={12} className={`transition-transform ${activeMenu === 'template' ? 'rotate-180' : ''}`} />
            </button>
            {activeMenu === 'template' && (
              <div className="absolute top-full left-0 mt-2 w-40 bg-white dark:bg-zinc-800 rounded-lg shadow-xl border border-gray-200 dark:border-zinc-700 py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                  {['Standard', 'Academic', 'Business', 'Typewriter', 'Modern', 'Elegant'].map((tmpl) => (
                      <button key={tmpl} onClick={() => { onTemplateChange(tmpl as Template); setActiveMenu(null); }} className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-zinc-700 ${template === tmpl ? 'text-brand-red font-semibold bg-red-50 dark:bg-red-900/10' : 'text-gray-700 dark:text-gray-300'}`}>{tmpl}</button>
                  ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => toggleMenu('pageSize')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeMenu === 'pageSize' ? 'bg-brand-red/10 text-brand-red ring-1 ring-brand-red/20' : 'bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 border border-gray-200 dark:border-zinc-700'}`}
            >
              <FileText size={16} />
              <span className="hidden sm:inline">{pageSize}</span>
              <ChevronDown size={12} className={`transition-transform ${activeMenu === 'pageSize' ? 'rotate-180' : ''}`} />
            </button>
            {activeMenu === 'pageSize' && (
              <div className="absolute top-full left-0 mt-2 w-32 bg-white dark:bg-zinc-800 rounded-lg shadow-xl border border-gray-200 dark:border-zinc-700 py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                  {['A4', 'Letter', 'Legal'].map((size) => (
                      <button key={size} onClick={() => { onPageSizeChange(size as PageSize); setActiveMenu(null); }} className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-zinc-700 ${pageSize === size ? 'text-brand-red font-semibold bg-red-50 dark:bg-red-900/10' : 'text-gray-700 dark:text-gray-300'}`}>{size}</button>
                  ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => toggleMenu('fontSize')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeMenu === 'fontSize' ? 'bg-brand-red/10 text-brand-red ring-1 ring-brand-red/20' : 'bg-white dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 border border-gray-200 dark:border-zinc-700'}`}
              title="Editor Font Size"
            >
              <CaseSensitive size={18} />
              <ChevronDown size={12} className={`transition-transform ${activeMenu === 'fontSize' ? 'rotate-180' : ''}`} />
            </button>
            {activeMenu === 'fontSize' && (
              <div className="absolute top-full left-0 mt-2 w-32 bg-white dark:bg-zinc-800 rounded-lg shadow-xl border border-gray-200 dark:border-zinc-700 py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                  {['Small', 'Medium', 'Large', 'Extra Large'].map((size) => (
                      <button key={size} onClick={() => { onFontSizeChange(size as FontSize); setActiveMenu(null); }} className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-zinc-700 ${fontSize === size ? 'text-brand-red font-semibold bg-red-50 dark:bg-red-900/10' : 'text-gray-700 dark:text-gray-300'}`}>{size}</button>
                  ))}
              </div>
            )}
          </div>

          <Divider />

          <div className="flex items-center bg-white dark:bg-zinc-800 rounded-md border border-gray-200 dark:border-zinc-700 overflow-hidden">
            <button onClick={() => onZoomChange(Math.max(50, zoomLevel - 10))} className="p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-600 dark:text-gray-400"><ZoomOut size={14} /></button>
            <span className="text-xs font-mono w-9 text-center text-gray-600 dark:text-gray-400">{zoomLevel}%</span>
            <button onClick={() => onZoomChange(Math.min(200, zoomLevel + 10))} className="p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-600 dark:text-gray-400"><ZoomIn size={14} /></button>
          </div>

          <button onClick={onToggleSpellCheck} className={`p-1.5 rounded-md border ${spellCheck ? 'bg-green-100 border-green-200 text-green-700 dark:bg-green-900/30 dark:border-green-800 dark:text-green-400' : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-400 hover:text-gray-600'}`} title="Toggle Spellcheck">
            <SpellCheck size={16} />
          </button>

        </div>

        <div className="flex items-center gap-3 pl-4 sm:border-l border-gray-200 dark:border-zinc-700 mt-2 sm:mt-0">
           
           <div className="flex items-center bg-white dark:bg-zinc-800 rounded-md border border-gray-200 dark:border-zinc-700 p-0.5 ml-2">
              <button onClick={() => onViewModeChange('editor')} className={`p-1.5 rounded ${viewMode === 'editor' ? 'bg-gray-100 dark:bg-zinc-700 text-brand-red' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`} title="Editor Only"><PenLine size={16}/></button>
              <button onClick={() => onViewModeChange('split')} className={`p-1.5 rounded ${viewMode === 'split' ? 'bg-gray-100 dark:bg-zinc-700 text-brand-red' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`} title="Split View"><Columns size={16}/></button>
              <button onClick={() => onViewModeChange('preview')} className={`p-1.5 rounded ${viewMode === 'preview' ? 'bg-gray-100 dark:bg-zinc-700 text-brand-red' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`} title="Preview Only"><Eye size={16}/></button>
           </div>

           <div className="flex items-center gap-1">
             <button onClick={onToggleTheme} className="p-2 text-gray-500 hover:text-brand-gold hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-all">
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
             </button>
             <button onClick={toggleFullscreen} className="p-2 text-gray-500 hover:text-brand-red hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-all">
                {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
             </button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Toolbar;
