import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  BookOpen, FolderOpen, Save, Share, Code,
  Camera, Upload, Download, Copy, Maximize, HelpCircle, Sparkles,
  Trash2, Undo2, Redo2, Trash, Layers, FileCheck2, MoreHorizontal
} from 'lucide-react';
import { useSchematicStore } from '../store/useSchematicStore';
import { downloadBOMCsv } from '../utils/bomExport';

export interface SimulatorHeaderProps {
  circuitName: string;
  isEditingName: boolean;
  onEditName: () => void;
  onNameChange: (name: string) => void;
  onNameBlur: () => void;
  isEmbed: boolean;
  onShare: () => void;
  onSave: () => void;
  onLoadClick: () => void;
  onExportNetlist: () => void;
  onCopyNetlist: () => void;
  onImportCir: () => void;
  onToggleFullscreen: () => void;
  isSimulating: boolean;
  lastSimMs: number | null;
  setIsLibraryOpen: (v: boolean) => void;
  setIsEmbedModalOpen: (v: boolean) => void;
  setIsShortcutModalOpen: (v: boolean) => void;
  onOpenAi: () => void;
  onExportKiCad: () => void;
  onLabReport: () => void;
}

interface HeaderActionItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  menuLabel?: string;
  action: () => void;
  color?: string;
  disabled?: boolean;
}

const kicadChipIcon = (
  <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <rect x="5" y="5" width="10" height="10" rx="1.5" />
    <line x1="8" y1="5" x2="8" y2="2" />
    <line x1="12" y1="5" x2="12" y2="2" />
    <line x1="8" y1="15" x2="8" y2="18" />
    <line x1="12" y1="15" x2="12" y2="18" />
    <line x1="5" y1="8" x2="2" y2="8" />
    <line x1="5" y1="12" x2="2" y2="12" />
    <line x1="15" y1="8" x2="18" y2="8" />
    <line x1="15" y1="12" x2="18" y2="12" />
  </svg>
);

export function SimulatorHeader({
  circuitName,
  isEditingName,
  onEditName,
  onNameChange,
  onNameBlur,
  isEmbed: _isEmbed,
  onShare,
  onSave,
  onLoadClick,
  onExportNetlist,
  onCopyNetlist,
  onImportCir,
  onToggleFullscreen,
  isSimulating: _isSimulating,
  lastSimMs: _lastSimMs,
  setIsLibraryOpen,
  setIsEmbedModalOpen,
  setIsShortcutModalOpen,
  onOpenAi,
  onExportKiCad,
  onLabReport,
}: SimulatorHeaderProps) {
  const canUndo = useSchematicStore(state => state.past.length > 0);
  const canRedo = useSchematicStore(state => state.future.length > 0);
  const hasSelection = useSchematicStore(
    state =>
      (state.selectedComponentIds && state.selectedComponentIds.length > 0) ||
      Boolean(state.selectedComponentId || state.selectedWireId || state.selectedProbeId),
  );
  const hasCanvasContent = useSchematicStore(
    state => state.components.length > 0 || state.wires.length > 0 || state.probes.length > 0,
  );

  const [moreAnchor, setMoreAnchor] = useState<{ top: number; left: number } | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditingName) {
      nameInputRef.current?.focus();
    }
  }, [isEditingName]);

  useEffect(() => {
    if (!moreAnchor) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (moreMenuRef.current?.contains(target) || moreBtnRef.current?.contains(target)) return;
      setMoreAnchor(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreAnchor(null);
    };
    const handleResize = () => setMoreAnchor(null);
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleResize);
    };
  }, [moreAnchor]);

  const handleExportBOM = () => {
    const { components } = useSchematicStore.getState();
    if (!components || components.length === 0) {
      alert('Cannot export BOM: Canvas has no components.');
      return;
    }
    downloadBOMCsv(components, circuitName);
  };

  const handleDeleteSelection = () => {
    const state = useSchematicStore.getState();
    if (state.selectedComponentIds && state.selectedComponentIds.length > 0) {
      state.deleteSelectedComponents();
    } else if (state.selectedComponentId) {
      state.deleteComponent(state.selectedComponentId);
    } else if (state.selectedWireId) {
      state.deleteWire(state.selectedWireId);
    } else if (state.selectedProbeId) {
      state.deleteProbe(state.selectedProbeId);
    }
  };

  const handleClearCanvas = () => {
    if (window.confirm('Clear the canvas? This cannot be undone.')) {
      useSchematicStore.getState().importState(
        JSON.stringify({ components: [], wires: [], probes: [] }),
      );
    }
  };

  const primaryActions: HeaderActionItem[] = [
    { id: 'undo', icon: <Undo2 size={16} />, label: canUndo ? 'Undo (Ctrl+Z)' : 'Nothing to undo', action: () => useSchematicStore.getState().undo(), disabled: !canUndo },
    { id: 'redo', icon: <Redo2 size={16} />, label: canRedo ? 'Redo (Ctrl+Y)' : 'Nothing to redo', action: () => useSchematicStore.getState().redo(), disabled: !canRedo },
    { id: 'delete', icon: <Trash size={16} />, label: hasSelection ? 'Delete selected (Del)' : 'Select a component or wire to delete', action: handleDeleteSelection, disabled: !hasSelection },
    { id: 'library', icon: <BookOpen size={16} />, label: 'Example Library', action: () => setIsLibraryOpen(true) },
  ];

  const overflowActions: HeaderActionItem[] = [
    { id: 'clear', icon: <Trash2 size={16} />, label: hasCanvasContent ? 'Clear Canvas' : 'Canvas is already empty', menuLabel: 'Clear Canvas', action: handleClearCanvas, color: '#f87171', disabled: !hasCanvasContent },
    { id: 'load', icon: <FolderOpen size={16} />, label: 'Load Circuit (.json)', action: onLoadClick },
    { id: 'save', icon: <Save size={16} />, label: 'Save Circuit (.json)', action: onSave },
    { id: 'share', icon: <Share size={16} />, label: 'Share Link', action: onShare },
    { id: 'embed', icon: <Code size={16} />, label: 'Embed Circuit', action: () => setIsEmbedModalOpen(true) },
    { id: 'snapshot', icon: <Camera size={16} />, label: 'Snapshot (PNG)', action: () => window.dispatchEvent(new CustomEvent('export-schematic')), color: '#4ade96' },
    { id: 'import-cir', icon: <Upload size={16} />, label: 'Import SPICE / LTspice (.cir, .asc)', action: onImportCir, color: '#60a5fa' },
    { id: 'export-cir', icon: <Download size={16} />, label: 'Export SPICE Netlist (.cir)', action: onExportNetlist, color: '#60a5fa' },
    { id: 'copy-cir', icon: <Copy size={16} />, label: 'Copy Netlist to Clipboard', action: onCopyNetlist, color: '#60a5fa' },
    { id: 'export-bom', icon: <Layers size={16} />, label: 'Export BOM (.csv)', action: handleExportBOM, color: '#38bdf8' },
  ];

  const triggerHeaderAction = (item: Pick<HeaderActionItem, 'action' | 'disabled' | 'label'>) => {
    if (item.disabled) {
      window.dispatchEvent(new CustomEvent('nodesim-toast', { detail: { message: item.label, type: 'warning' } }));
      return;
    }
    item.action();
  };

  const renderIconBtn = ({ id, icon, label, action, color, disabled }: HeaderActionItem, extraClass = '') => (
    <button
      key={id}
      type="button"
      className={extraClass || undefined}
      title={label}
      aria-label={label}
      aria-disabled={disabled ? true : undefined}
      onClick={() => triggerHeaderAction({ action, disabled, label })}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: '32px', height: '32px',
        background: 'transparent',
        border: '1px solid transparent',
        borderRadius: '6px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.35 : 1,
        color: color || 'rgba(255,255,255,0.65)',
        transition: 'all 0.12s ease',
        flexShrink: 0,
      }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = color || '#fff'; } }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.color = color || 'rgba(255,255,255,0.65)'; }}
    >
      {icon}
    </button>
  );

  const toggleMoreMenu = () => {
    if (moreAnchor) {
      setMoreAnchor(null);
      return;
    }
    const rect = moreBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 248;
    const viewportW = Math.min(
      window.innerWidth,
      document.documentElement.clientWidth || window.innerWidth,
    );
    setMoreAnchor({
      top: rect.bottom + 6,
      left: Math.max(8, Math.min(viewportW - menuWidth - 8, rect.right - menuWidth)),
    });
  };

  return (
    <header className="header-top relative" style={{ zIndex: 10 }}>
      <div className="flex items-center gap-4 sim-logo-wrap" style={{ flex: '0 0 auto', minWidth: 0 }}>
        <Link to="/" title="NodeSim Home" className="flex items-center">
          <img src="/logo_sim.png" alt="NodeSim" width={108} height={36} style={{ height: '36px', width: 'auto', objectFit: 'contain' }} />
        </Link>
      </div>

      <div className="sim-header-title-wrap" style={{ flex: '0 1 200px', minWidth: 64, display: 'flex', justifyContent: 'center', whiteSpace: 'nowrap', overflow: 'hidden', padding: '0 8px' }}>
        {isEditingName ? (
          <input
            ref={nameInputRef}
            aria-label="Circuit Name"
            className="header-title bg-white outline-none text-center px-2 py-1 rounded shadow-inner"
            value={circuitName}
            onChange={(e) => onNameChange(e.target.value)}
            onBlur={onNameBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onNameBlur();
            }}
            placeholder="Circuit Name"
            style={{ width: `${Math.max(15, circuitName.length)}ch`, color: '#0f172a' }}
          />
        ) : (
          <button
            type="button"
            className="header-title cursor-pointer hover:bg-green-700 hover:bg-opacity-50 px-3 py-1 rounded transition-colors text-center"
            onClick={onEditName}
            title="Click to rename"
            style={{ background: 'transparent', border: 'none', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {circuitName || 'Untitled Circuit'}
          </button>
        )}
      </div>

      <div
        className="sim-header-actions"
        style={{
          flex: '1 1 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: '4px',
          minWidth: 0,
          overflowX: 'auto',
          overflowY: 'hidden',
          scrollbarWidth: 'none',
        }}
      >
        <div style={{ flex: '1 0 0px' }} aria-hidden="true" />
        {/* AI Tutor button */}
        <button
          type="button"
          onClick={onOpenAi}
          title="AI Circuit Tutor — powered by Gemini"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 11px',
            background: 'linear-gradient(135deg, #16a34a, #15803d)',
            border: '1px solid #22c55e40',
            borderRadius: '8px',
            cursor: 'pointer',
            color: '#fff',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 4px rgba(22,163,74,0.3)',
            flexShrink: 0,
          }}
        >
          <Sparkles size={13} />
          <span className="sim-header-pill-text">AI Tutor</span>
        </button>

        <div className="sim-header-wide-only" style={{ width: '1px', height: '20px', background: 'rgba(255,255,255,0.12)', margin: '0 4px', flexShrink: 0 }} />

        {primaryActions.map((item) => renderIconBtn(item))}
        {overflowActions.map((item) => renderIconBtn(item, 'sim-header-wide-only'))}

        {/* KiCad Export — visible on wide screens, in More menu on <=1180px */}
        <button
          type="button"
          className="sim-header-wide-only"
          onClick={onExportKiCad}
          title="Export to KiCad (.net) — import in KiCad PCB Editor to start PCB layout"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 11px',
            background: 'rgba(139,92,246,0.18)',
            border: '1px solid rgba(139,92,246,0.45)',
            borderRadius: '8px',
            cursor: 'pointer',
            color: '#c4b5fd',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
            transition: 'all 0.15s ease',
            flexShrink: 0,
          }}
        >
          {kicadChipIcon}
          <span className="sim-header-pill-text">→ KiCad</span>
        </button>

        {/* Design Verification Report */}
        <button
          type="button"
          onClick={onLabReport}
          title="Generate Design Verification Report (PDF) — SPICE Netlist, Bias Point & Dynamic Sign-off"
          style={{
            display: 'flex', alignItems: 'center', gap: '5px',
            padding: '6px 10px',
            background: 'rgba(22,163,74,0.15)',
            border: '1px solid rgba(22,163,74,0.4)',
            borderRadius: '8px',
            cursor: 'pointer',
            color: '#86efac',
            fontSize: '12px', fontWeight: 700,
            whiteSpace: 'nowrap', transition: 'all 0.15s ease',
            flexShrink: 0,
          }}
        >
          <FileCheck2 size={13} />
          <span className="sim-header-pill-text">Design Report</span>
        </button>

        <div className="sim-header-wide-only" style={{ width: '1px', height: '20px', background: 'rgba(255,255,255,0.12)', margin: '0 4px', flexShrink: 0 }} />

        {renderIconBtn({ id: 'fullscreen', icon: <Maximize size={16} />, label: 'Fullscreen', action: onToggleFullscreen }, 'sim-header-wide-only')}
        {renderIconBtn({ id: 'shortcuts', icon: <HelpCircle size={16} />, label: 'Keyboard Shortcuts', action: () => setIsShortcutModalOpen(true) })}

        {/* Compact overflow trigger (shown <= 1180px) */}
        <button
          ref={moreBtnRef}
          type="button"
          className="sim-header-more-wrap"
          aria-label="More file and export tools"
          aria-haspopup="menu"
          aria-expanded={Boolean(moreAnchor)}
          onClick={toggleMoreMenu}
          title="Import, Export, Share & Canvas tools"
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            height: '32px',
            padding: '0 8px',
            background: moreAnchor ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.16)',
            borderRadius: '6px',
            cursor: 'pointer',
            color: '#f8fafc',
            fontSize: '11.5px',
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      {moreAnchor && typeof document !== 'undefined' && createPortal(
        <div
          ref={moreMenuRef}
          role="menu"
          aria-label="File and export menu"
          style={{
            position: 'fixed',
            top: moreAnchor.top,
            left: moreAnchor.left,
            width: 248,
            maxWidth: 'calc(100vw - 16px)',
            maxHeight: '72vh',
            overflowY: 'auto',
            background: '#0f172a',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            borderRadius: 10,
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45)',
            padding: '6px',
            zIndex: 9999,
          }}
        >
          {([
            ...overflowActions,
            { id: 'kicad-menu', icon: kicadChipIcon, label: 'Export to KiCad (.net)', action: onExportKiCad, color: '#c4b5fd' },
            { id: 'fullscreen-menu', icon: <Maximize size={16} />, label: 'Toggle Fullscreen', action: onToggleFullscreen },
          ] as HeaderActionItem[]).map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              aria-disabled={item.disabled ? true : undefined}
              onClick={() => {
                setMoreAnchor(null);
                triggerHeaderAction(item);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                background: 'transparent',
                border: 'none',
                borderRadius: 6,
                color: item.disabled ? 'rgba(148,163,184,0.45)' : item.color || '#e2e8f0',
                fontSize: 12.5,
                fontWeight: 500,
                textAlign: 'left',
                cursor: item.disabled ? 'not-allowed' : 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', width: 16, justifyContent: 'center', flexShrink: 0 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.menuLabel || item.label}</span>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </header>
  );
}
