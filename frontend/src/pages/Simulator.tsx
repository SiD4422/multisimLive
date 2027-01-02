import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { track } from '@vercel/analytics';
import SEO from '../components/SEO';

import LZString from 'lz-string';
import { MousePointer2, Settings, ZoomIn, ZoomOut, Undo, Redo, PanelLeftClose, PanelLeftOpen, FileCode, X, FolderOpen, CheckCircle2, AlertTriangle, BookOpen, Globe, Play, Square, RotateCw, Activity, Loader2, GitFork } from 'lucide-react';
import { importSpiceNetlist, looksLikeSpiceNetlist } from '../utils/spiceImporter';
import { importLtspiceAsc, looksLikeLtspiceAsc } from '../utils/ltspiceAscImporter';
import SchematicEditor from '../components/SchematicEditor';
import { useSchematicStore } from '../store/useSchematicStore';
import { useShallow } from 'zustand/react/shallow';
import { generateNetlist, getComponentPins } from '../utils/netlister';
import { useCircuitBoot } from '../hooks/useCircuitBoot';
import { RestoreBanner } from '../components/RestoreBanner';
import { DemoBanner } from '../components/DemoBanner';
import { PostSimStarBanner } from '../components/PostSimStarBanner';
import { ComponentPalette } from '../components/ComponentPalette';
import { SimulatorHeader } from '../components/SimulatorHeader';
import { AccountMenu } from '../components/AccountMenu';
import { downloadKiCadNetlist } from '../utils/exportKiCad';
import { StatusBar } from '../components/StatusBar';
import { resolveGlobalShortcut, SHORTCUT_CATEGORIES, SHORTCUT_DEFINITIONS } from '../utils/keyboardShortcuts';
import { dismissCloudImportPrompt, importPendingLocalCircuitsToCloud, saveCircuitDual, useCloudSync } from '../utils/cloudSync';
import { formatForkAttributionLabel } from '../utils/forkAttribution';
import { warmUpSpiceEngine } from '../utils/spiceEngine';
import { SimulationControls } from '../components/SimulationControls';
import { ChunkErrorBoundary } from '../components/ChunkErrorBoundary';
import { lazyWithRetry } from '../utils/lazyWithRetry';

// Lazily loaded panels — not needed at initial paint
const Grapher = lazyWithRetry(() => import('../components/Grapher'));
const ComponentInspectorPanel = lazyWithRetry(() => import('../components/ComponentInspectorPanel').then(m => ({ default: m.ComponentInspectorPanel })));
const ExampleLibraryModal = lazyWithRetry(() => import('../components/ExampleLibraryModal').then(m => ({ default: m.ExampleLibraryModal })));
const AiExplainerPanel = lazyWithRetry(() => import('../components/AiExplainerPanel'));
const OpPointTable = lazyWithRetry(() => import('../components/OpPointTable').then(m => ({ default: m.OpPointTable })));
const CircuitLibrary = lazyWithRetry(() => import('../components/CircuitLibrary').then(m => ({ default: m.CircuitLibrary })));
const EmbedModal = lazyWithRetry(() => import('../components/EmbedModal').then(m => ({ default: m.EmbedModal })));
const ShareModal = lazyWithRetry(() => import('../components/ShareModal').then(m => ({ default: m.ShareModal })));
const WelcomeTour = lazyWithRetry(() => import('../components/WelcomeTour').then(m => ({ default: m.WelcomeTour })));
const LabReportModal = lazyWithRetry(() => import('../components/LabReportModal').then(m => ({ default: m.LabReportModal })));
const PublishModal = lazyWithRetry(() => import('../components/PublishModal').then(m => ({ default: m.PublishModal })));
const CustomModelPanel = lazyWithRetry(() => import('../components/CustomModelPanel').then(m => ({ default: m.CustomModelPanel })));
const SavedCircuitsModal = lazyWithRetry(() => import('../components/SavedCircuitsModal').then(m => ({ default: m.SavedCircuitsModal })));
import '../index.css';

const MODAL_LOADING_FALLBACK = (
  <div
    role="status"
    aria-live="polite"
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9998,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(3px)',
      pointerEvents: 'none',
    }}
  >
    <div
      style={{
        background: '#0f172a',
        color: '#e2e8f0',
        border: '1px solid rgba(148, 163, 184, 0.3)',
        borderRadius: 10,
        padding: '10px 18px',
        fontSize: 13,
        fontWeight: 600,
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.35)',
      }}
    >
      Opening workspace tool...
    </div>
  </div>
);

// Error boundary to prevent Grapher crashes from blanking the whole screen
class GrapherErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: string}> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: unknown) {
    return { hasError: true, error: error instanceof Error ? error.message : String(error) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f9fafb', color: '#6b7280', padding: '2rem' }}>
          <div style={{ fontSize: '2.25rem', marginBottom: '1rem' }}>⚠️</div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#dc2626', marginBottom: '0.5rem' }}>Grapher Error</h3>
          <p style={{ fontSize: '0.875rem', textAlign: 'center', maxWidth: '28rem', color: '#4b5563', marginBottom: '1rem' }}>{this.state.error}</p>
          <button
            onClick={() => this.setState({ hasError: false, error: '' })}
            style={{ background: '#16a34a', color: '#fff', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: 600, border: 'none', cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}


function Simulator() {
  const {
    components, wires, probes, undo, redo, canUndo, canRedo, scale, setScale, stagePos, setStagePos,
    setPendingComponent, selectedComponentId, updateComponentRotation,
    runSimulation, stopSimulation, isSimulating, isLiveMode, setLiveMode, isLiveUpdating, isPlaying, simulationProgress, exportState, importState,
    isConfigOpen, setIsConfigOpen,
    simulationError, analysisMode, forkedFrom, setForkedFrom
  } = useSchematicStore(useShallow((s) => ({
    components: s.components,
    wires: s.wires,
    probes: s.probes,
    undo: s.undo,
    redo: s.redo,
    canUndo: s.past.length > 0,
    canRedo: s.future.length > 0,
    scale: s.scale,
    setScale: s.setScale,
    stagePos: s.stagePos,
    setStagePos: s.setStagePos,
    setPendingComponent: s.setPendingComponent,
    selectedComponentId: s.selectedComponentId,
    updateComponentRotation: s.updateComponentRotation,
    runSimulation: s.runSimulation,
    stopSimulation: s.stopSimulation,
    isSimulating: s.isSimulating,
    isLiveMode: s.isLiveMode,
    setLiveMode: s.setLiveMode,
    isLiveUpdating: s.isLiveUpdating,
    isPlaying: s.isPlaying,
    simulationProgress: s.simulationProgress,
    exportState: s.exportState,
    importState: s.importState,
    isConfigOpen: s.isConfigOpen,
    setIsConfigOpen: s.setIsConfigOpen,
    simulationError: s.simulationError,
    analysisMode: s.analysisMode,
    forkedFrom: s.forkedFrom,
    setForkedFrom: s.setForkedFrom,
  })));

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cirFileInputRef = useRef<HTMLInputElement>(null);
  const [circuitName, setCircuitName] = useState('Untitled Circuit');
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEmbedModalOpen, setIsEmbedModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const isEmbed = new URLSearchParams(window.location.search).get('embed') === 'true';
  const bootSource = useCircuitBoot();
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth > 768);
  const [activeView, setActiveView] = useState<'schematic' | 'grapher' | 'split'>(() =>
    typeof window !== 'undefined' && !isEmbed && bootSource === 'demo' && window.innerWidth >= 1024
      ? 'split'
      : 'schematic',
  );
  const [toast, setToast] = useState<{message: string, type: 'success' | 'warning'} | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [isCustomModelOpen, setIsCustomModelOpen] = useState(false);
  const [isMyCktOpen, setIsMyCktOpen] = useState(false);
  const [lastSimMs, setLastSimMs] = useState<number | null>(null);
  const [simSuccessCount, setSimSuccessCount] = useState(0);
  const [isShortcutModalOpen, setIsShortcutModalOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isSavesOpen, setIsSavesOpen] = useState(false);
  const cloudSync = useCloudSync();
  const [isLabReportModalOpen, setIsLabReportModalOpen] = useState(false);
  const [schematicSnapshot, setSchematicSnapshot] = useState<string | undefined>();
  const [graphSnapshot, setGraphSnapshot] = useState<string | undefined>();

  useEffect(() => {
    interface WindowWithStore extends Window {
      useSchematicStore?: typeof useSchematicStore;
    }
    (window as WindowWithStore).useSchematicStore = useSchematicStore;
  }, []);

  // Defer SPICE WASM pre-warm slightly after initial paint so first simulation clicks feel instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      warmUpSpiceEngine();
    }, 400);
    return () => window.clearTimeout(timer);
  }, []);

  // ── Circuit DRC ────────────────────────────────────────────────────────────────
  // Pre-flight checks before simulation to surface common mistakes
  const drcIssues: string[] = useMemo(() => {
    const issues: string[] = [];
    if (components.length === 0) return issues;
    // 1. No ground
    const hasGround = components.some(c => c.type === 'Ground');
    if (!hasGround) issues.push('No Ground (GND) symbol found');
    // 2. No voltage/current source
    const hasSrc = components.some(c =>
      c.type.includes('Voltage') || c.type.includes('Current') ||
      c.type === 'DCSource' || c.type === 'ACSource'
    );
    if (!hasSrc) issues.push('No voltage or current source in circuit');
    // 3. Floating components — check if ANY pin is connected
    const allWirePoints = wires.flatMap(w => w.points);
    
    // Pre-calculate all component pins to avoid re-evaluating
    const allComponentPins = components.flatMap(c => {
      if (c.type === 'TextAnnotation') return [];
      try {
        return getComponentPins(c).map(p => ({ compId: c.id, pos: p.p }));
      } catch {
        return [{ compId: c.id, pos: c.position }];
      }
    }).filter(p => p.pos);

    const isPinConnected = (pos: {x:number,y:number}, compId: string) => {
      // a) Near a wire vertex?
      if (allWirePoints.some(p => Math.abs(p.x - pos.x) < 15 && Math.abs(p.y - pos.y) < 15)) return true;
      // b) Near another component's pin? (direct connection)
      if (allComponentPins.some(other => other.compId !== compId && other.pos && Math.abs(other.pos.x - pos.x) < 15 && Math.abs(other.pos.y - pos.y) < 15)) return true;
      // c) On a wire segment?
      for (const w of wires) {
        for (let i = 0; i < w.points.length - 1; i++) {
          const p1 = w.points[i];
          const p2 = w.points[i+1];
          const l2 = (p1.x - p2.x)**2 + (p1.y - p2.y)**2;
          if (l2 === 0) continue;
          let t = ((pos.x - p1.x)*(p2.x - p1.x) + (pos.y - p1.y)*(p2.y - p1.y)) / l2;
          t = Math.max(0, Math.min(1, t));
          const projX = p1.x + t * (p2.x - p1.x);
          const projY = p1.y + t * (p2.y - p1.y);
          if ((pos.x - projX)**2 + (pos.y - projY)**2 < 15*15) return true;
        }
      }
      return false;
    };

    const floating = components.filter(c => {
      if (c.type === 'Ground' || c.type === 'TextAnnotation') return false;
      try {
        const pins = getComponentPins(c);
        if (pins.length === 0) return !isPinConnected(c.position, c.id);
        return !pins.some(pin => pin.p && isPinConnected(pin.p, c.id));
      } catch {
        return !isPinConnected(c.position, c.id);
      }
    });

    if (floating.length > 0) issues.push(`${floating.length} component(s) not connected to any wire`);
    // 4. No voltage probe placed — user won't see any output in the Grapher
    const hasVoltageProbe = probes.length > 0;
    if (!hasVoltageProbe) issues.push('No Voltage Probe placed — add one to see waveforms in the Grapher');
    return issues;
  }, [components, wires, probes]);

  const showToast = useCallback((message: string, type: 'success' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleRunSimulation = useCallback(() => {
    const { components } = useSchematicStore.getState();
    if (components.length === 0) {
      setIsSidebarOpen(true);
      showToast('Add components from the left palette or load Examples before simulating.', 'warning');
      return;
    }
    setActiveView((prev) => {
      if (prev !== 'schematic') return prev;
      return typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'split' : 'grapher';
    });
    runSimulation();
  }, [runSimulation, showToast]);

  // Listen for toast notifications dispatched from anywhere
  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ message?: string; type?: 'success' | 'warning' }>;
      if (customEvent.detail?.message) {
        showToast(customEvent.detail.message, customEvent.detail.type || 'warning');
      }
    };
    window.addEventListener('nodesim-toast', handleToastEvent);
    const handleRunSimEvent = () => handleRunSimulation();
    window.addEventListener('run-simulation', handleRunSimEvent);
    const handleFocusSchematicEvent = () => {
      setActiveView((prev) => {
        if (prev !== 'grapher') return prev;
        return typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'split' : 'schematic';
      });
      showToast('Ground (GND) selected — click on the canvas to place it.', 'success');
    };
    window.addEventListener('nodesim-focus-schematic', handleFocusSchematicEvent);
    const handleOpenAnalysisEvent = () => {
      useSchematicStore.getState().setConfigActiveTab('simulation');
      setIsConfigOpen(true);
    };
    window.addEventListener('open-analysis-settings', handleOpenAnalysisEvent);
    const handleOpenExamplesEvent = () => setIsLibraryOpen(true);
    window.addEventListener('open-examples', handleOpenExamplesEvent);
    return () => {
      window.removeEventListener('nodesim-toast', handleToastEvent);
      window.removeEventListener('run-simulation', handleRunSimEvent);
      window.removeEventListener('nodesim-focus-schematic', handleFocusSchematicEvent);
      window.removeEventListener('open-analysis-settings', handleOpenAnalysisEvent);
      window.removeEventListener('open-examples', handleOpenExamplesEvent);
    };
  }, [handleRunSimulation, setIsConfigOpen, showToast]);

  // Load circuit from share URL hash: /simulator#circuit=<lz-encoded>
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#circuit=')) {
      const encoded = hash.slice('#circuit='.length);
      try {
        const json = LZString.decompressFromEncodedURIComponent(encoded);
        if (json) importState(json);
      } catch { /* ignore malformed hashes */ }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load pending circuit from sessionStorage (bridged from marketing routes)
  useEffect(() => {
    try {
      const pending = sessionStorage.getItem('nodesim-pending-circuit');
      if (pending) {
        sessionStorage.removeItem('nodesim-pending-circuit');
        const state = JSON.parse(pending);
        useSchematicStore.getState().importState(JSON.stringify(state));
        if (typeof state?.name === 'string' && state.name.trim()) {
          void Promise.resolve(state.name.trim()).then((n) => setCircuitName(n));
        }
      }
    } catch (err) {
      console.warn('Failed to restore pending circuit from sessionStorage:', err);
    }
  }, []);


  // Global Keyboard Shortcuts
  useEffect(() => {
    const isModalOpen =
      isSavesOpen ||
      isLibraryOpen ||
      isEmbedModalOpen ||
      isShareModalOpen ||
      isCustomModelOpen ||
      isMyCktOpen ||
      isPublishModalOpen ||
      isLabReportModalOpen;

    const handleKey = (e: KeyboardEvent) => {
      const match = resolveGlobalShortcut(e, {
        isShortcutModalOpen,
        isModalOpen,
      });
      if (!match) return;
      if (match.preventDefault) e.preventDefault();

      switch (match.action) {
        case 'toggleShortcuts':
          setIsShortcutModalOpen(prev => !prev);
          break;
        case 'escape': {
          if (isShortcutModalOpen) {
            setIsShortcutModalOpen(false);
            break;
          }
          if (isSavesOpen) {
            setIsSavesOpen(false);
            break;
          }
          const state = useSchematicStore.getState();
          if (state.isWireMode) {
            state.setWireMode(false);
          }
          state.clearSelection();
          break;
        }
        case 'saveAs':
          setIsSavesOpen(true);
          break;
        case 'quickSave': {
          const state = useSchematicStore.getState();
          void saveCircuitDual({
            name: circuitName,
            stateJson: state.exportState(),
            componentCount: state.components.length,
            forkedFrom: state.forkedFrom ?? undefined,
          }).then(({ saved, syncedToCloud }) => {
            if (saved.name !== circuitName) {
              setCircuitName(saved.name);
            }
            showToast(
              syncedToCloud ? `Saved "${saved.name}" to cloud ✓` : `Saved "${saved.name}" locally`,
              'success',
            );
          });
          break;
        }
        case 'rotate': {
          const state = useSchematicStore.getState();
          if (state.selectedComponentId) {
            const comp = state.components.find(c => c.id === state.selectedComponentId);
            if (comp) {
              const currentRotation = comp.rotation || 0;
              const newRotation = (currentRotation + 90) % 360;
              state.updateComponentRotation(state.selectedComponentId, newRotation);
            }
          }
          break;
        }
        case 'toggleWireMode': {
          const state = useSchematicStore.getState();
          const next = !state.isWireMode;
          state.setWireMode(next);
          showToast(next ? 'Wire Mode enabled (click pins or grid, Esc to exit)' : 'Wire Mode exited', 'success');
          break;
        }
        case 'copy': {
          const hasTextSelection = typeof window !== 'undefined' && Boolean(window.getSelection()?.toString());
          const state = useSchematicStore.getState();
          if (!hasTextSelection && state.selectedComponentId) {
            e.preventDefault();
            state.copyComponent(state.selectedComponentId);
          }
          break;
        }
        case 'delete': {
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
          break;
        }
        case 'undo':
          useSchematicStore.getState().undo();
          break;
        case 'redo':
          useSchematicStore.getState().redo();
          break;
        case 'clearCanvas':
          if (window.confirm('Clear the canvas? This cannot be undone.')) {
            useSchematicStore.getState().importState(JSON.stringify({ components: [], wires: [], probes: [] }));
            showToast('Canvas cleared', 'success');
          }
          break;
        case 'runSimulation':
          handleRunSimulation();
          break;
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    circuitName,
    isShortcutModalOpen,
    isSavesOpen,
    isLibraryOpen,
    isEmbedModalOpen,
    isShareModalOpen,
    isCustomModelOpen,
    isMyCktOpen,
    isPublishModalOpen,
    isLabReportModalOpen,
    handleRunSimulation,
    showToast,
  ]);

  // Prevent accidental refresh if there are components placed
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const state = useSchematicStore.getState();
      if (state.components.length > 0 || state.wires.length > 0) {
        e.preventDefault();
        e.returnValue = 'Changes you made may not be saved.';
        return 'Changes you made may not be saved.';
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload, { capture: true });
    return () => window.removeEventListener('beforeunload', handleBeforeUnload, { capture: true });
  }, []);

  const handleExportKiCad = () => {
    const { components, wires } = useSchematicStore.getState();
    track('Export_Clicked', { format: 'kicad', componentCount: components.length });
    downloadKiCadNetlist(components, wires);
  };

  const handleExportNetlist = () => {
    const netlist = generateNetlist(components, wires, useSchematicStore.getState().probes);
    track('Export_Clicked', { format: 'cir', componentCount: components.length });
    const blob = new Blob([netlist], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${circuitName || 'circuit'}.cir`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('SPICE netlist exported as .cir file!', 'success');
  };

  const handleCopyNetlist = async () => {
    const netlist = generateNetlist(components, wires, useSchematicStore.getState().probes);
    try {
      await navigator.clipboard.writeText(netlist);
      track('Export_Clicked', { format: 'cir_clipboard', componentCount: components.length });
      showToast('SPICE netlist copied to clipboard!', 'success');
    } catch {
      showToast('Could not copy to clipboard — check browser permissions.', 'warning');
    }
  };

  const handleImportCirClick = () => {
    if (cirFileInputRef.current) cirFileInputRef.current.click();
  };

  const handleCirFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;
      const isAsc = looksLikeLtspiceAsc(text) || /\.asc$/i.test(file.name);
      if (!isAsc && !looksLikeSpiceNetlist(text)) {
        showToast('Unsupported file. Drop a SPICE netlist (.cir) or LTspice schematic (.asc).', 'warning');
        return;
      }
      const result = isAsc ? importLtspiceAsc(text) : importSpiceNetlist(text);
      const upperCmd = (result.analysisCommand || '').toUpperCase();
      const analysisMode = upperCmd.startsWith('.AC')
        ? 'ac'
        : upperCmd.startsWith('.DC')
          ? 'dc'
          : upperCmd === '.OP'
            ? 'op'
            : 'transient';

      const stateJson = JSON.stringify({
        components: result.components,
        wires: result.wires,
        probes: [],
        stagePos: { x: 0, y: 0 },
        scale: 0.9,
        analysisMode,
      });
      importState(stateJson);
      if (result.models && Object.keys(result.models).length > 0) {
        useSchematicStore.getState().addCustomModels(result.models);
      }
      track('File_Imported', {
        format: isAsc ? 'ltspice_asc' : 'spice_cir',
        componentCount: result.componentCount,
      });
      const sourceLabel = isAsc ? 'LTspice (.asc)' : 'SPICE netlist';
      const topologySummary = result.netLabelCount > 0
        ? `${result.wireCount} wires and ${result.netLabelCount} net labels`
        : `${result.wireCount} wires`;
      const msg = result.warnings.length > 0
        ? `Imported ${result.componentCount} components (${topologySummary}) from ${sourceLabel}. Note: ${result.warnings[0]}`
        : `Imported ${result.componentCount} components with ${topologySummary} from ${sourceLabel}.`;
      showToast(msg, result.warnings.length > 0 ? 'warning' : 'success');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSelectComponent = useCallback((type: string, value: string) => {
    setPendingComponent({ type, value });
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      setIsSidebarOpen(false);
      setActiveView('schematic');
    }
  }, [setPendingComponent]);

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarOpen(o => !o);
  }, []);

  const handleSave = () => {
    track('Export_Clicked', { format: 'json', componentCount: components.length });
    const jsonStr = exportState();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${circuitName || 'nodesim_circuit'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLoadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const jsonStr = event.target?.result as string;
      if (jsonStr) {
        importState(jsonStr);
      }
    };
    reader.readAsText(file);
    // Reset input so the same file can be loaded again if needed
    e.target.value = '';
  };

  const handleShare = () => {
    setIsShareModalOpen(true);
  };

  const captureReportSnapshot = useCallback(
    (
      requestEvent: string,
      responseEvent: string,
      onCapture: (dataUrl: string | undefined) => void,
    ) => {
      let settled = false;
      let timer = 0;
      const handler = (e: Event) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        window.removeEventListener(responseEvent, handler);
        onCapture((e as CustomEvent).detail?.dataUrl);
      };
      timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener(responseEvent, handler);
      }, 1500);
      window.addEventListener(responseEvent, handler);
      window.dispatchEvent(new CustomEvent(requestEvent, { detail: { returnDataUrl: true } }));
    },
    [],
  );

  const handleLabReport = useCallback(() => {
    setSchematicSnapshot(undefined);
    setGraphSnapshot(undefined);
    track('Export_Clicked', { format: 'lab_report', componentCount: useSchematicStore.getState().components.length });
    // Open immediately so users never experience a 2.5s freeze in schematic-only view
    setIsLabReportModalOpen(true);

    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        captureReportSnapshot('export-schematic', 'schematic-exported', setSchematicSnapshot);
        captureReportSnapshot('export-graph', 'graph-exported', setGraphSnapshot);
      }, 0);
    });
  }, [captureReportSnapshot]);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(e => console.error(e));
    } else {
      if (document.exitFullscreen) {
        void document.exitFullscreen().catch((e) => console.error(e));
      }
    }
  };

  // Track simulation duration for the status bar
  const simStartRef = useRef<number | null>(null);
  useEffect(() => {
    if (isSimulating) {
      simStartRef.current = Date.now();
    } else if (simStartRef.current !== null) {
      setLastSimMs(Date.now() - simStartRef.current);
      simStartRef.current = null;
      const st = useSchematicStore.getState();
      const hasResults = Boolean((st.simulationBuffer && st.simulationBuffer.length > 0) || (st.opData && st.opData.length > 0));
      if (!st.simulationError && hasResults) {
        setSimSuccessCount((c) => c + 1);
      }
    }
  }, [isSimulating]);

  return (
    <>
      <SEO 
        title="NodeSim | Online SPICE Circuit Simulator & Schematic Editor" 
        description="Free browser SPICE simulator via ngspice WebAssembly: 277 models, PTM CMOS, .tran/.ac/.dc/.noise/.step sweeps, LTspice .asc import, and AI debugger."
        url="https://www.nodesimapp.com/simulator"
        canonical="https://www.nodesimapp.com/simulator"
        keywords={['circuit simulator', 'online circuit simulator', 'SPICE simulator online', 'multisim online free', 'schematic editor', 'ngspice browser', 'transient analysis', 'ac sweep', 'waveform grapher']}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Simulator', path: '/simulator' }
        ]}
      />
      <div className="app-container">
        <RestoreBanner show={bootSource === 'restored'} />
        <DemoBanner show={bootSource === 'demo' && !isEmbed} onCleared={() => setActiveView('schematic')} />
        <PostSimStarBanner
          show={
            !isEmbed &&
            !(cloudSync.uid && cloudSync.pendingLocalImport.length > 0 && !isSavesOpen) &&
            simSuccessCount >= (bootSource === 'demo' ? 2 : 1)
          }
        />
        {!isEmbed && cloudSync.uid && cloudSync.pendingLocalImport.length > 0 && !isSavesOpen && (
          <div
            role="status"
            className="sim-floating-banner sim-floating-banner--top"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              padding: '7px 14px',
              background: 'linear-gradient(90deg, rgba(12, 74, 110, 0.95), rgba(15, 23, 42, 0.95))',
              border: '1px solid rgba(56, 189, 248, 0.42)',
              color: '#e0f2fe',
              fontSize: 12,
            }}
          >
            <span>
              Found <strong>{cloudSync.pendingLocalImport.length}</strong> local circuit{cloudSync.pendingLocalImport.length === 1 ? '' : 's'} in this browser. Import to your cloud account?
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                disabled={cloudSync.isImporting || !cloudSync.isOnline}
                onClick={() => {
                  void importPendingLocalCircuitsToCloud().then((count) => {
                    if (count > 0) {
                      showToast(`Imported ${count} local circuit${count === 1 ? '' : 's'} to cloud ✓`, 'success');
                    }
                  });
                }}
                style={{
                  background: '#0284c7',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: cloudSync.isImporting || !cloudSync.isOnline ? 'not-allowed' : 'pointer',
                }}
              >
                {cloudSync.isImporting ? 'Importing...' : `Import ${cloudSync.pendingLocalImport.length} to Cloud`}
              </button>
              <button
                type="button"
                onClick={dismissCloudImportPrompt}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(148, 163, 184, 0.35)',
                  color: '#cbd5e1',
                  borderRadius: 6,
                  padding: '4px 9px',
                  fontSize: 11.5,
                  cursor: 'pointer',
                }}
              >
                Not now
              </button>
            </div>
          </div>
        )}
      {/* Hidden File Input for Loading Circuits */}
      <input 
        type="file" 
        accept=".json" 
        style={{ display: 'none' }} 
        ref={fileInputRef}
        onChange={handleFileChange}
      />
      {/* Hidden File Input for Importing SPICE .cir / LTspice .asc */}
      <input
        type="file"
        accept=".cir,.sp,.net,.spice,.spi,.asc"
        style={{ display: 'none' }}
        ref={cirFileInputRef}
        onChange={handleCirFileChange}
      />

      {/* Example Library Modal */}
      <ChunkErrorBoundary compact><React.Suspense fallback={null}><WelcomeTour /></React.Suspense></ChunkErrorBoundary>
      {isEmbedModalOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsEmbedModalOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><EmbedModal
          isOpen={isEmbedModalOpen} 
          onClose={() => setIsEmbedModalOpen(false)} 
          circuitData={LZString.compressToEncodedURIComponent(exportState())}
        /></React.Suspense></ChunkErrorBoundary>
      )}
      {isLibraryOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsLibraryOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><ExampleLibraryModal
          isOpen={isLibraryOpen}
          onClose={() => setIsLibraryOpen(false)}
        /></React.Suspense></ChunkErrorBoundary>
      )}
      {isAiPanelOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsAiPanelOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><AiExplainerPanel
          isOpen={isAiPanelOpen}
          onClose={() => setIsAiPanelOpen(false)}
          onFocusNode={(_node) => { setActiveView('grapher'); }}
        /></React.Suspense></ChunkErrorBoundary>
      )}
      {isCustomModelOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsCustomModelOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><CustomModelPanel
          isOpen={isCustomModelOpen}
          onClose={() => setIsCustomModelOpen(false)}
        /></React.Suspense></ChunkErrorBoundary>
      )}

      {/* My Circuit Library (localStorage) */}
      {isMyCktOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsMyCktOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><CircuitLibrary
          isOpen={isMyCktOpen}
          onClose={() => setIsMyCktOpen(false)}
          onSaveRequest={() => {
            // Grab Konva stage via the canvas element for thumbnail
            try {
              const canvas = document.querySelector('#canvas-wrapper canvas') as HTMLCanvasElement;
              return canvas?.toDataURL('image/jpeg', 0.6) || '';
            } catch { return ''; }
          }}
        /></React.Suspense></ChunkErrorBoundary>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed', top: '64px', left: '50%', transform: 'translateX(-50%)',
            zIndex: 1000, pointerEvents: 'none', padding: '0.75rem 1rem', borderRadius: '0.5rem',
            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
            border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fde68a'}`,
            background: toast.type === 'success' ? '#f0fdf4' : '#fffbeb',
            color: toast.type === 'success' ? '#166534' : '#92400e',
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            transition: 'all 0.2s',
          }}
        >
          {toast.type === 'success'
            ? <CheckCircle2 size={20} style={{ color: '#16a34a' }} />
            : <AlertTriangle size={20} style={{ color: '#d97706' }} />}
          <span style={{ fontWeight: 500 }}>{toast.message}</span>
        </div>
      )}

      {/* Top Header */}
      <SimulatorHeader
        circuitName={circuitName}
        isEditingName={isEditingName}
        onEditName={() => setIsEditingName(true)}
        onNameChange={setCircuitName}
        onNameBlur={() => setIsEditingName(false)}
        isEmbed={isEmbed}
        onShare={handleShare}
        onSave={handleSave}
        onLoadClick={handleLoadClick}
        onExportNetlist={handleExportNetlist}
        onCopyNetlist={handleCopyNetlist}
        onImportCir={handleImportCirClick}
        onToggleFullscreen={toggleFullScreen}
        isSimulating={isSimulating}
        lastSimMs={lastSimMs}
        setIsLibraryOpen={setIsLibraryOpen}
        setIsEmbedModalOpen={setIsEmbedModalOpen}
        setIsShortcutModalOpen={setIsShortcutModalOpen}
        onOpenAi={() => setIsAiPanelOpen(true)}
        onExportKiCad={handleExportKiCad}
        onLabReport={handleLabReport}
      />

      {/* Toolbar */}
      <div className="header-bottom">
        {/* Toggle sidebar */}
        <button
          title="Toggle Component Palette"
          aria-label="Toggle Component Library"
          aria-expanded={isSidebarOpen}
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '34px', height: '34px', background: 'transparent',
            border: '1px solid transparent', borderRadius: '6px',
            cursor: 'pointer', color: 'rgba(255,255,255,0.7)', flexShrink: 0,
            transition: 'all 0.12s ease', marginRight: '8px',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; }}
        >
          {isSidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>

        {/* Real Interactive Live Auto-Resim Toggle */}
        <button
          type="button"
          className="sim-desktop-only"
          aria-pressed={isLiveMode}
          onClick={() => {
            const next = !isLiveMode;
            setLiveMode(next);
            showToast(
              next ? 'Live Mode ON — slider & switch edits auto-resimulate (300ms)' : 'Live Mode OFF — click Run to simulate edits',
              'success',
            );
          }}
          title={
            isLiveMode
              ? 'Live Mode Active: component & switch changes auto-simulate (300ms debounce). Click to switch to Manual.'
              : 'Manual Mode: click to enable Live auto re-simulation on component changes.'
          }
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '6px',
            background: isLiveMode ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255,255,255,0.08)',
            border: `1px solid ${isLiveMode ? 'rgba(52, 211, 153, 0.45)' : 'rgba(255,255,255,0.14)'}`,
            fontSize: '11px',
            fontWeight: 700,
            color: isLiveMode ? '#6ee7b7' : 'rgba(255,255,255,0.7)',
            letterSpacing: '0.03em',
            marginRight: '8px',
            cursor: 'pointer',
            userSelect: 'none',
            whiteSpace: 'nowrap',
            transition: 'all 0.15s ease',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: isLiveUpdating ? '#fbbf24' : isLiveMode ? '#10b981' : '#64748b',
              boxShadow: isLiveMode ? '0 0 6px #10b981' : 'none',
            }}
          />
          <span key={isLiveUpdating ? 'updating' : isLiveMode ? 'live' : 'manual'}>
            {isLiveUpdating ? 'Live Updating…' : isLiveMode ? 'Live Interactive' : 'Manual Mode'}
          </span>
        </button>

        <div className="sim-desktop-only" style={{ display: 'flex', alignItems: 'center' }}>
          <SimulationControls drcIssues={drcIssues} onRun={handleRunSimulation} />
        </div>

        {/* View tabs */}
        <div role="tablist" aria-label="Workspace view mode" style={{ display: 'flex', marginLeft: '8px', gap: '2px' }}>
          <button type="button" role="tab" aria-selected={activeView === 'schematic'} className={`tab ${activeView === 'schematic' ? 'active' : ''}`} onClick={() => {
            if (activeView === 'schematic') {
              if (typeof window !== 'undefined' && window.innerWidth <= 768 && isSidebarOpen) {
                setIsSidebarOpen(false);
                showToast('Returned to Schematic canvas.', 'success');
              } else {
                showToast(
                  components.length > 0
                    ? 'Schematic view active — drag components or click Run.'
                    : 'Schematic view active — pick parts on the left or open Examples.',
                  'success',
                );
              }
              return;
            }
            setActiveView('schematic');
          }}>
            <MousePointer2 size={14} /> <span style={{ pointerEvents: 'none' }}>Schematic</span>
          </button>
          <button type="button" role="tab" aria-selected={activeView === 'grapher'} className={`tab ${activeView === 'grapher' ? 'active' : ''}`} onClick={() => {
            if (activeView === 'grapher') {
              showToast('Waveform Grapher active — adjust cursors, FFT, or Analysis settings.', 'success');
              return;
            }
            setActiveView('grapher');
          }}>
            <span style={{ pointerEvents: 'none' }}>Grapher</span>
          </button>
          <button type="button" role="tab" aria-selected={activeView === 'split'} className={`tab sim-split-tab ${activeView === 'split' ? 'active' : ''}`} onClick={() => {
            if (activeView === 'split') {
              showToast('Split view active — edit circuit on left and waveforms on right.', 'success');
              return;
            }
            setActiveView('split');
          }}>
            <span style={{ pointerEvents: 'none' }}>Split</span>
          </button>
        </div>

        <div className="sim-toolbar-right" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {forkedFrom && (
            <span
              title={`${formatForkAttributionLabel(forkedFrom)}${forkedFrom.sourceAuthor ? ` by ${forkedFrom.sourceAuthor}` : ''}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 9px',
                borderRadius: 999,
                background: 'rgba(22, 163, 74, 0.14)',
                border: '1px solid rgba(74, 222, 128, 0.35)',
                color: '#86efac',
                fontSize: 11.5,
                fontWeight: 600,
                maxWidth: 220,
              }}
            >
              <GitFork size={12} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {formatForkAttributionLabel(forkedFrom)}
              </span>
              <button
                type="button"
                aria-label="Clear fork attribution"
                onClick={() => setForkedFrom(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#86efac',
                  cursor: 'pointer',
                  padding: 0,
                  lineHeight: 1,
                  opacity: 0.75,
                }}
              >
                ×
              </button>
            </span>
          )}
          <AccountMenu variant="simulator" />
          <button
            type="button"
            onClick={() => setIsSavesOpen(true)}
            title="My Saved Circuits"
            style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 12px', borderRadius:8, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.12)', color:'rgba(255,255,255,0.85)', fontSize:12, fontWeight:600, cursor:'pointer' }}
          >
            <FolderOpen size={14} />
            <span>Saves</span>
          </button>
          <button
            type="button"
            onClick={() => setIsPublishModalOpen(true)}
            title="Publish to Community Gallery"
            style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 12px', borderRadius:8, background:'#10b98120', border:'1px solid #10b98140', color:'#10b981', fontSize:12, fontWeight:600, cursor:'pointer' }}
          >
            <Globe size={14} />
            <span>Publish</span>
          </button>
          <button
            title="Custom SPICE Models"
            onClick={() => setIsCustomModelOpen(true)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '32px', height: '32px', background: isCustomModelOpen ? 'rgba(255,255,255,0.15)' : 'transparent',
              border: '1px solid transparent', borderRadius: '6px',
              cursor: 'pointer', color: 'rgba(255,255,255,0.7)', transition: 'all 0.12s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = isCustomModelOpen ? 'rgba(255,255,255,0.15)' : 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; }}
          >
            <BookOpen size={16} />
          </button>
          <button
            title="Simulation Settings"
            onClick={() => setIsConfigOpen(!isConfigOpen)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '32px', height: '32px', background: isConfigOpen ? 'rgba(255,255,255,0.15)' : 'transparent',
              border: '1px solid transparent', borderRadius: '6px',
              cursor: 'pointer', color: 'rgba(255,255,255,0.7)', transition: 'all 0.12s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = isConfigOpen ? 'rgba(255,255,255,0.15)' : 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; }}
          >
            <Settings size={16} />
          </button>
        </div>
      </div>

      <div className="main-area">
        {isSimulating && simulationProgress && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'absolute',
              top: 12,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
              pointerEvents: 'none',
              background: 'rgba(15, 23, 42, 0.94)',
              border: '1px solid rgba(34, 197, 94, 0.35)',
              borderRadius: 10,
              padding: '8px 14px',
              minWidth: 260,
              boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
              color: '#f8fafc',
              fontSize: 12,
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, gap: 12 }}>
              <span style={{ fontWeight: 600 }}>{simulationProgress.label}</span>
              <span style={{ fontFamily: 'monospace', color: '#4ade80', fontWeight: 700 }}>{simulationProgress.percent}%</span>
            </div>
            <div style={{ width: '100%', height: 4, background: '#1e293b', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.min(100, Math.max(5, simulationProgress.percent))}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #22c55e, #4ade80)',
                  transition: 'width 180ms ease-out',
                }}
              />
            </div>
          </div>
        )}
        {simulationError && (
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50,
            background: 'linear-gradient(to right, #fef2f2, #fff5f5)',
            borderBottom: '1px solid #fca5a5',
            padding: '10px 16px',
            display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px',
            boxShadow: '0 2px 8px rgba(220,38,38,0.1)',
            animation: 'fadeIn 0.15s ease',
          }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flex: 1 }}>
              <AlertTriangle size={16} style={{ color: '#dc2626', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <p style={{ margin: 0, fontWeight: 600, fontSize: '13px', color: '#991b1b', marginBottom: '2px' }}>
                  Simulation failed — check your circuit
                </p>
                <p style={{ margin: 0, fontSize: '12px', color: '#b91c1c', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                  {simulationError}
                </p>
                {/(?:ground|singular matrix|reference node)/i.test(simulationError) && (
                  <button
                    type="button"
                    onClick={() => {
                      const state = useSchematicStore.getState();
                      state.setPendingComponent({ type: 'Ground', value: '0' });
                      state.setSimulationError(null);
                      setActiveView((prev) => (prev === 'grapher' ? 'schematic' : prev));
                      showToast('Ground (GND) selected — click on the canvas to place it.', 'success');
                    }}
                    style={{
                      marginTop: 8,
                      background: '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 6,
                      padding: '5px 11px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Select Ground (GND) to Place
                  </button>
                )}
              </div>
            </div>
            <button
              onClick={() => useSchematicStore.setState({ simulationError: null })}
              style={{
                background: 'transparent', border: 'none', cursor: 'pointer',
                color: '#b91c1c', padding: '2px', borderRadius: '4px',
                display: 'flex', alignItems: 'center', flexShrink: 0,
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="main-content">
        {/* Mobile backdrop — closes palette when tapping outside on narrow screens */}
          {isSidebarOpen && (activeView === 'schematic' || activeView === 'split') && (
            <div
              className="mobile-palette-backdrop"
              onClick={() => setIsSidebarOpen(false)}
              aria-hidden="true"
            />
          )}
        {/* Multisim Dark Vertical Toolbar */}
          {isSidebarOpen && (activeView === 'schematic' || activeView === 'split') && (
            <ComponentPalette 
              isOpen={isSidebarOpen} 
              onToggle={handleToggleSidebar} 
              onSelect={handleSelectComponent} 
              isEmbed={isEmbed} 
            />
          
          )}


          {/* Canvas Area */}
          <div id="main-content" className="canvas-container flex-1 flex flex-col md:flex-row overflow-hidden">
            {(activeView === 'schematic' || activeView === 'split') && (
              <div 
                className={`canvas-wrapper relative ${activeView === 'split' ? 'w-1/2 border-r border-gray-300' : 'w-full'}`} 
                id="canvas-wrapper"
                
              >
                
                <div className="floating-toolbar" role="toolbar" aria-label="Canvas quick controls">
                  <button
                    type="button"
                    aria-label="Export SPICE Netlist"
                    title="Export SPICE Netlist (.cir)"
                    onClick={handleExportNetlist}
                  >
                    <FileCode size={18} />
                  </button>
                  <div className="floating-toolbar-sep" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label="Undo"
                    title={canUndo ? 'Undo (Ctrl+Z)' : 'Nothing to undo'}
                    disabled={!canUndo}
                    onClick={undo}
                  >
                    <Undo size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Redo"
                    title={canRedo ? 'Redo (Ctrl+Y)' : 'Nothing to redo'}
                    disabled={!canRedo}
                    onClick={redo}
                  >
                    <Redo size={18} />
                  </button>
                  <div className="floating-toolbar-sep" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label="Zoom out"
                    title="Zoom out"
                    disabled={scale <= 0.5}
                    onClick={() => setScale(Math.max(0.5, Number((scale - 0.1).toFixed(2))))}
                  >
                    <ZoomOut size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Reset zoom or toggle overview"
                    translate="no"
                    title={scale !== 1 || stagePos.x !== 0 || stagePos.y !== 0 ? 'Reset zoom to 100% and center view' : 'Zoom to 90% overview'}
                    onClick={() => {
                      if (scale !== 1 || stagePos.x !== 0 || stagePos.y !== 0) {
                        setScale(1);
                        setStagePos({ x: 0, y: 0 });
                      } else {
                        setScale(0.9);
                      }
                    }}
                    className="floating-toolbar-zoom"
                  >
                    {Math.round(scale * 100)}%
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    title="Zoom in"
                    disabled={scale >= 2}
                    onClick={() => setScale(Math.min(2, Number((scale + 0.1).toFixed(2))))}
                  >
                    <ZoomIn size={18} />
                  </button>
                </div>

                <SchematicEditor />
              </div>
            )}
            
            {(activeView === 'grapher' || activeView === 'split') && (
              <div className={`canvas-wrapper relative ${activeView === 'split' ? 'w-1/2' : 'w-full'}`} id="grapher-wrapper">
                {analysisMode === 'op' ? (
                  <ChunkErrorBoundary compact><React.Suspense fallback={<div style={{padding:16,color:'#64748b'}}>Loading...</div>}><OpPointTable /></React.Suspense></ChunkErrorBoundary>
                ) : (
                  <GrapherErrorBoundary><React.Suspense fallback={<div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:'#64748b'}}>Loading Grapher...</div>}>
                    <Grapher />
                  </React.Suspense></GrapherErrorBoundary>
                )}
              </div>
            )}
          </div>

          {/* Right Configuration Panel */}
          <ChunkErrorBoundary compact onDismiss={() => setIsConfigOpen(false)}><React.Suspense fallback={null}><ComponentInspectorPanel /></React.Suspense></ChunkErrorBoundary>
        </div>
      </div>

      {/* AnalysisSettings is shown as a modal via the gear icon — no bottom panel */}

      {/* Status Bar */}
      <StatusBar
        onShare={handleShare}
        onOpenSaves={() => setIsSavesOpen(true)}
        onRun={handleRunSimulation}
        onOpenGrapher={() => setActiveView(window.innerWidth >= 1024 ? 'split' : 'grapher')}
      />

      {/* Mobile Bottom Action Toolbar (≤ 768px) */}
      <nav className="mobile-bottom-bar" aria-label="Mobile Simulator Actions">
        <button
          type="button"
          className={`mobile-bar-btn ${isSidebarOpen ? 'active' : ''}`}
          aria-label="Parts"
          onClick={() => {
            setIsSidebarOpen(o => !o);
            setActiveView('schematic');
          }}
        >
          {isSidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          <span>Parts</span>
        </button>

        <button
          type="button"
          className={`mobile-bar-btn mobile-bar-primary ${isPlaying ? 'stop' : 'run'}`}
          aria-label={isPlaying ? 'Stop Simulation' : 'Run Simulation'}
          aria-disabled={isSimulating || undefined}
          style={{ opacity: isSimulating ? 0.72 : 1 }}
          onClick={() => {
            if (isSimulating) {
              showToast('Simulation is running — waiting for ngspice...', 'warning');
              return;
            }
            if (isPlaying) {
              stopSimulation();
            } else {
              handleRunSimulation();
            }
          }}
        >
          {isSimulating ? (
            <Loader2 size={18} style={{ animation: 'spin 1s linear infinite', pointerEvents: 'none' }} />
          ) : isPlaying ? (
            <Square size={16} fill="currentColor" style={{ pointerEvents: 'none' }} />
          ) : (
            <Play size={16} fill="currentColor" style={{ pointerEvents: 'none' }} />
          )}
          <span style={{ pointerEvents: 'none' }}>{isSimulating ? 'Running' : isPlaying ? 'Stop' : 'Run'}</span>
        </button>

        <button
          type="button"
          className={`mobile-bar-btn ${activeView === 'grapher' ? 'active' : ''}`}
          aria-label={activeView === 'grapher' ? 'Switch to Schematic' : 'Switch to Grapher'}
          onClick={() => setActiveView(activeView === 'grapher' ? 'schematic' : 'grapher')}
        >
          {activeView === 'grapher' ? <MousePointer2 size={18} /> : <Activity size={18} />}
          <span>{activeView === 'grapher' ? 'Circuit' : 'Grapher'}</span>
        </button>

        <button
          type="button"
          className="mobile-bar-btn"
          aria-label={selectedComponentId ? 'Rotate selected component' : 'Reset canvas zoom'}
          onClick={() => {
            if (selectedComponentId) {
              const sel = components.find(c => c.id === selectedComponentId);
              if (sel) {
                updateComponentRotation(sel.id, ((sel.rotation || 0) + 90) % 360);
              }
            } else {
              setScale(0.9);
              setStagePos({ x: 0, y: 0 });
            }
          }}
        >
          {selectedComponentId ? <RotateCw size={18} /> : <ZoomIn size={18} />}
          <span>{selectedComponentId ? 'Rotate' : 'Fit View'}</span>
        </button>

        <button
          type="button"
          className="mobile-bar-btn"
          aria-label="Undo last action"
          aria-disabled={!canUndo ? true : undefined}
          style={{ opacity: canUndo ? 1 : 0.4, cursor: canUndo ? 'pointer' : 'not-allowed' }}
          onClick={() => (canUndo ? undo() : showToast('Nothing to undo yet', 'warning'))}
        >
          <Undo size={18} />
          <span>Undo</span>
        </button>

        <button
          type="button"
          className={`mobile-bar-btn ${isConfigOpen ? 'active' : ''}`}
          aria-label="Settings and Inspector"
          onClick={() => setIsConfigOpen(!isConfigOpen)}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>
      </nav>

      {/* Keyboard Shortcuts Modal */}
      {isShortcutModalOpen && (
        <div
          role="presentation"
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={e => { if (e.target === e.currentTarget) setIsShortcutModalOpen(false); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-modal-title"
            style={{ background: '#ffffff', borderRadius: 12, padding: 24, maxWidth: 560, width: '100%', maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 24px 48px rgba(0,0,0,0.3)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 id="shortcuts-modal-title" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Keyboard Shortcuts</h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>Press <kbd style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: 4, padding: '1px 5px', fontSize: 11 }}>?</kbd> or <kbd style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: 4, padding: '1px 5px', fontSize: 11 }}>Esc</kbd> to toggle</p>
              </div>
              <button
                type="button"
                aria-label="Close keyboard shortcuts"
                onClick={() => setIsShortcutModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, lineHeight: 1, color: '#6b7280', padding: 4 }}
              >
                ×
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {SHORTCUT_CATEGORIES.map((category) => (
                <div key={category}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', marginBottom: 6 }}>
                    {category}
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <tbody>
                      {SHORTCUT_DEFINITIONS.filter((item) => item.category === category).map((item) => (
                        <tr key={item.keys} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '6px 12px 6px 0', width: '44%', fontFamily: 'monospace' }}>
                            <kbd style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 4, padding: '2px 7px', fontSize: 11, color: '#0f172a', whiteSpace: 'nowrap' }}>
                              {item.keys}
                            </kbd>
                          </td>
                          <td style={{ padding: '6px 0', color: '#334155' }}>{item.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {isLabReportModalOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsLabReportModalOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><LabReportModal
          isOpen={isLabReportModalOpen}
          onClose={() => setIsLabReportModalOpen(false)}
          schematicDataUrl={schematicSnapshot}
          graphDataUrl={graphSnapshot}
        /></React.Suspense></ChunkErrorBoundary>
      )}
      {isShareModalOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsShareModalOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><ShareModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} circuitName={circuitName} /></React.Suspense></ChunkErrorBoundary>
      )}
      {isPublishModalOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsPublishModalOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><PublishModal isOpen={isPublishModalOpen} onClose={() => setIsPublishModalOpen(false)} /></React.Suspense></ChunkErrorBoundary>
      )}
      {isSavesOpen && (
        <ChunkErrorBoundary compact onDismiss={() => setIsSavesOpen(false)}><React.Suspense fallback={MODAL_LOADING_FALLBACK}><SavedCircuitsModal isOpen={isSavesOpen} onClose={() => setIsSavesOpen(false)} circuitName={circuitName} onNameChange={setCircuitName} /></React.Suspense></ChunkErrorBoundary>
      )}
      {/* Viral Embed Badge — shows only in embedded iframe mode */}
      {isEmbed && (
        <a
          href="https://www.nodesimapp.com/simulator"
          target="_blank"
          rel="noopener noreferrer"
          title="Open full NodeSim Circuit Editor"
          style={{
            position: 'fixed',
            bottom: 14,
            right: 14,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '7px 13px',
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.82)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(22, 163, 74, 0.45)',
            color: '#ffffff',
            textDecoration: 'none',
            fontSize: 12,
            fontWeight: 600,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            letterSpacing: '0.01em',
            boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
            transition: 'all 0.2s ease',
            cursor: 'pointer',
            userSelect: 'none',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(22, 163, 74, 0.92)';
            (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(22, 163, 74, 0.9)';
            (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 6px 24px rgba(22,163,74,0.35)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(15, 23, 42, 0.82)';
            (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(22, 163, 74, 0.45)';
            (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.35)';
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span style={{ color: '#e2e8f0' }}>Simulated in</span>
          <span style={{ color: '#4ade80', fontWeight: 700 }}>NodeSim</span>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: 2 }}>
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
        </a>
      )}
    </div>
    </>
  );
}

export default Simulator;
