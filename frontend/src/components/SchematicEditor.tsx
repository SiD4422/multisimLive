import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { getTouchPointer, getPinchState, computePinchTransform, type PinchState } from '../utils/touchAdapter';
import { isEditableEventTarget } from '../utils/keyboardShortcuts';
import { isSweepableComponent } from '../utils/parametricSweep';

import type Konva from 'konva';
import { Stage, Layer, Line, Group, Text, Circle, Rect, Path, Arc } from 'react-konva';
import { useSchematicStore, type Point, type SchematicComponent } from '../store/useSchematicStore';
import { useShallow } from 'zustand/react/shallow';
import TextAnnotation from './symbols/TextAnnotation';
import { VoltageProbe } from './symbols/VoltageProbe';
import { CurrentProbe } from './symbols/CurrentProbe';
import { DigitalProbe } from './symbols/DigitalProbe';
import MultisimSymbol from './symbols/MultisimSymbol';
import { getComponentPins } from '../utils/netlister';
import { findOrthogonalPath } from '../utils/autoRouter';
import { buildWireNodeMap, buildWireVoltageResult, voltageToStrokeWidth, getPointAlongPolyline } from '../utils/wireVoltageMap';
import { computeWireCrossings } from '../utils/wireCrossings';
import { CurrentFlowOverlay } from './CurrentFlowOverlay';
import { InlineQuickEditor } from './InlineQuickEditor';
import { getPinoutStubNote, standardICLibrary } from '../data/components';
import { findPtmMosfetPreset, isFourTerminalMosfetType } from '../data/ptmModels';

const SNAP_GRID = 10;
const VISUAL_GRID = 45;
const PIN_SNAP_RADIUS_DESKTOP = 10;
const PIN_SNAP_RADIUS_TOUCH = 28;
const EDGE_ZONE = 40; // px from edge for mobile auto-pan
const PAN_SPEED = 5; // px per frame

const isTouchDevice = () => {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
};

type CanvasInputEvent = Konva.KonvaEventObject<MouseEvent | TouchEvent | PointerEvent | DragEvent>;

let wireIdSequence = 0;

function nextWireId(): string {
  wireIdSequence += 1;
  return `W${Date.now()}_${wireIdSequence}`;
}

const isTouchInteraction = (e?: CanvasInputEvent): boolean => {
  const evt = e?.evt;
  if (evt && 'pointerType' in evt) {
    if (evt.pointerType === 'mouse') return false;
    if (evt.pointerType === 'touch') return true;
  }
  if (evt && 'touches' in evt && evt.touches.length > 0) return true;
  return isTouchDevice();
};

const getSnapRadius = (e?: CanvasInputEvent): number => {
  return isTouchInteraction(e) ? PIN_SNAP_RADIUS_TOUCH : PIN_SNAP_RADIUS_DESKTOP;
};

export default function SchematicEditor() {
  const [isFlowMode, setIsFlowMode] = useState(false);
  const {
    components, wires, addComponent, updateComponentPosition,
    selectedComponentId, setSelectedComponent, pendingComponent, setPendingComponent,
    addWire, scale, setScale, stagePos, setStagePos, setIsConfigOpen,
    selectedWireId, setSelectedWire, clearSelection,
    deleteComponent, updateComponentRotation, copyComponent,
    editingComponentId, setEditingComponentId,
    isPlaying, simulationBuffer, playbackTime, opData,
    selectedComponentIds, setSelectedComponentIds, toggleSelectedComponentId,
    isWireMode, setWireMode, updateComponentValue
  } = useSchematicStore(useShallow((s) => ({
    components: s.components,
    wires: s.wires,
    addComponent: s.addComponent,
    updateComponentPosition: s.updateComponentPosition,
    selectedComponentId: s.selectedComponentId,
    setSelectedComponent: s.setSelectedComponent,
    pendingComponent: s.pendingComponent,
    setPendingComponent: s.setPendingComponent,
    addWire: s.addWire,
    scale: s.scale,
    setScale: s.setScale,
    stagePos: s.stagePos,
    setStagePos: s.setStagePos,
    setIsConfigOpen: s.setIsConfigOpen,
    selectedWireId: s.selectedWireId,
    setSelectedWire: s.setSelectedWire,
    clearSelection: s.clearSelection,
    deleteComponent: s.deleteComponent,
    updateComponentRotation: s.updateComponentRotation,
    copyComponent: s.copyComponent,
    editingComponentId: s.editingComponentId,
    setEditingComponentId: s.setEditingComponentId,
    isPlaying: s.isPlaying,
    simulationBuffer: s.simulationBuffer,
    playbackTime: s.playbackTime,
    opData: s.opData,
    selectedComponentIds: s.selectedComponentIds,
    setSelectedComponentIds: s.setSelectedComponentIds,
    toggleSelectedComponentId: s.toggleSelectedComponentId,
    isWireMode: s.isWireMode,
    setWireMode: s.setWireMode,
    updateComponentValue: s.updateComponentValue,
  })));
  const prevWireModeRef = useRef(isWireMode);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [dashOffset, setDashOffset] = useState(0);
  const stageRef = useRef<Konva.Stage | null>(null);
  
  const dragStateRef = useRef<{ 
    compId: string, 
    startX: number, 
    startY: number, 
    attachedWires: { wireId: string, pointIndex: number, startX: number, startY: number }[] 
  } | null>(null);

  const [wirePoints, setWirePoints] = useState<Point[] | null>(null);
  const [mousePos, setMousePos] = useState<Point | null>(null);
  const [wireDirOverride, setWireDirOverride] = useState<'auto' | 'h' | 'v'>('auto');

  const [selectionBox, setSelectionBox] = useState<{sx: number, sy: number, ex: number, ey: number} | null>(null);
  // Right-click context menu for wire deletion and component actions
  const [wireContextMenu, setWireContextMenu] = useState<{ wireId: string; x: number; y: number } | null>(null);
  const [compContextMenu, setCompContextMenu] = useState<{ compId: string; x: number; y: number } | null>(null);
  // Hovered wire DC voltage tooltip
  const [hoveredWireInfo, setHoveredWireInfo] = useState<{
    wireId: string;
    voltage: number;
    x: number;
    y: number;
  } | null>(null);
  // Hovered pin for glow effect during wire drawing
  const [hoveredPinPos, setHoveredPinPos] = useState<Point | null>(null);
  // Mobile Touch Tap-to-Connect & Pinch state
  const [touchWireStart, setTouchWireStart] = useState<Point | null>(null);
  const [touchPulseScale, setTouchPulseScale] = useState(1.0);
  const [isPinching, setIsPinching] = useState(false);
  const shiftHeldRef = useRef(false);
  const hasWarnedPinoutStubRef = useRef(false);

  // Pulse animation for selected first pin in tap-to-connect mode (scale 1.0 -> 1.4 -> 1.0)
  useEffect(() => {
    if (!touchWireStart) return;
    let animId: number;
    const startTime = performance.now();
    const animate = (time: number) => {
      const elapsed = (time - startTime) / 1000;
      const cycle = (elapsed % 0.8) / 0.8;
      const s = 1.0 + 0.4 * (0.5 - 0.5 * Math.cos(cycle * 2 * Math.PI));
      setTouchPulseScale(s);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [touchWireStart]);

  // ── Voltage Heatmap ────────────────────────────────────────────────────────
  // MEMO 1: Expensive schema-level net resolution — only recomputes on topology change
  const wireNodeMap = useMemo(
    () => buildWireNodeMap(wires, components as SchematicComponent[]),
    [wires, components]
  );

  // MEMO 2: Cheap per-frame voltage lookup — recomputes on playback time
  const { wireColorMap, wireVoltageMap, maxV } = useMemo(
    () => buildWireVoltageResult(wireNodeMap, simulationBuffer, playbackTime),
    [wireNodeMap, simulationBuffer, playbackTime]
  );

  // DC operating point node voltages for hover tooltips
  const dcNodeVoltages = useMemo(() => {
    const voltages: Record<string, number> = { '0': 0 };
    if (simulationBuffer && simulationBuffer.length > 0) {
      const row = simulationBuffer[0];
      for (const [key, val] of Object.entries(row)) {
        if (typeof val !== 'number') continue;
        const match = key.match(/^v\((.+)\)$/i);
        if (match) {
          voltages[match[1]] = val;
          voltages[match[1].toLowerCase()] = val;
        } else {
          voltages[key] = val;
          voltages[key.toLowerCase()] = val;
        }
      }
    } else if (opData && opData.length > 0) {
      for (const item of opData) {
        if (typeof item.value !== 'number') continue;
        const match = item.node.match(/^v\((.+)\)$/i);
        if (match) {
          voltages[match[1]] = item.value;
          voltages[match[1].toLowerCase()] = item.value;
        } else {
          voltages[item.node] = item.value;
          voltages[item.node.toLowerCase()] = item.value;
        }
      }
    }
    return voltages;
  }, [simulationBuffer, opData]);

  // Dot animation phase (0..1, loops via requestAnimationFrame)
  const [dotPhase, setDotPhase] = useState(0);
  const dotAnimRef = useRef<number | null>(null);
  const dotStartRef = useRef<number | null>(null);
  const DOT_SPEED = 0.12; // full wire traversal per second

  useEffect(() => {
    if (!simulationBuffer || simulationBuffer.length === 0) {
      if (dotAnimRef.current) cancelAnimationFrame(dotAnimRef.current);
      return;
    }
    // When SVG overlay (CurrentFlowOverlay) is active, skip the Konva-layer dot animation
    // entirely — the overlay already animates at 30fps. Running both wastes 60fps React
    // re-renders on the 1600-line SchematicEditor component tree.
    if (isFlowMode) {
      if (dotAnimRef.current) cancelAnimationFrame(dotAnimRef.current);
      return;
    }
    const animate = (ts: number) => {
      if (dotStartRef.current === null) dotStartRef.current = ts;
      const elapsed = (ts - dotStartRef.current) / 1000;
      setDotPhase((elapsed * DOT_SPEED) % 1);
      dotAnimRef.current = requestAnimationFrame(animate);
    };
    dotStartRef.current = null;
    dotAnimRef.current = requestAnimationFrame(animate);
    return () => { if (dotAnimRef.current) cancelAnimationFrame(dotAnimRef.current); };
  }, [isPlaying, simulationBuffer, isFlowMode]);

  // Auto-enable flow mode when simulation data first arrives
  const prevSimBufferRef = useRef<typeof simulationBuffer>(null);
  useEffect(() => {
    const hadData = prevSimBufferRef.current && prevSimBufferRef.current.length > 0;
    const hasData = simulationBuffer && simulationBuffer.length > 0;
    if (!hadData && hasData) {
      setIsFlowMode(true);
    }
    prevSimBufferRef.current = simulationBuffer;
  }, [simulationBuffer]);

  useEffect(() => {
    const wrapper = document.getElementById('canvas-wrapper');
    if (!wrapper) return;
    
    // Initial size deferred via rAF; ResizeObserver also tracks subsequent sidebar changes
    const initialWidth = wrapper.clientWidth;
    const initialHeight = wrapper.clientHeight;
    const initRaf = requestAnimationFrame(() => {
      setDimensions({ width: initialWidth, height: initialHeight });
    });
    
    const currentStagePos = useSchematicStore.getState().stagePos;
    if (currentStagePos.x === 0 && currentStagePos.y === 0) {
      useSchematicStore.getState().setStagePos({ x: initialWidth / 2, y: initialHeight / 2 });
    }
    
    // Use ResizeObserver to detect when sidebars/flyouts push the width
    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        setDimensions({ 
          width: entry.contentRect.width, 
          height: entry.contentRect.height 
        });
      }
    });
    
    resizeObserver.observe(wrapper);
    return () => {
      cancelAnimationFrame(initRaf);
      resizeObserver.disconnect();
    };
  }, []);

  // Animation Loop for Current Flow (Cosmetic)
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();

    const animate = (time: number) => {
      if (isPlaying) {
        const delta = time - lastTime;
        // ~20 pixels per second flow rate
        setDashOffset(prev => prev - (delta * 0.05));
      }
      lastTime = time;
      animationFrameId = requestAnimationFrame(animate);
    };

    if (isPlaying) {
      lastTime = performance.now();
      animationFrameId = requestAnimationFrame(animate);
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isPlaying]);

  // Handle Schematic Export with intelligent auto-bounding box framing
  useEffect(() => {
    const handleExport = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const stage = stageRef.current;
      if (!stage) return;

      const { components, wires } = useSchematicStore.getState();

      let dataURL: string;

      if (components.length > 0 || wires.length > 0) {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const comp of components) {
          minX = Math.min(minX, comp.position.x - 25);
          minY = Math.min(minY, comp.position.y - 25);
          maxX = Math.max(maxX, comp.position.x + 110);
          maxY = Math.max(maxY, comp.position.y + 110);
        }

        for (const wire of wires) {
          for (const pt of wire.points) {
            minX = Math.min(minX, pt.x);
            minY = Math.min(minY, pt.y);
            maxX = Math.max(maxX, pt.x);
            maxY = Math.max(maxY, pt.y);
          }
        }

        const padding = 60;
        const boxX = minX - padding;
        const boxY = minY - padding;
        const boxW = Math.max(maxX - minX + padding * 2, 240);
        const boxH = Math.max(maxY - minY + padding * 2, 180);

        // Save current view state
        const origScaleX = stage.scaleX();
        const origScaleY = stage.scaleY();
        const origX = stage.x();
        const origY = stage.y();
        const origW = stage.width();
        const origH = stage.height();

        // Target high-definition export resolution
        const targetW = 1280;
        const targetH = 800;
        const fitScale = Math.min((targetW - 60) / boxW, (targetH - 60) / boxH, 2.2);

        const offsetX = (targetW - boxW * fitScale) / 2;
        const offsetY = (targetH - boxH * fitScale) / 2;

        stage.width(targetW);
        stage.height(targetH);
        stage.scale({ x: fitScale, y: fitScale });
        stage.position({ x: -boxX * fitScale + offsetX, y: -boxY * fitScale + offsetY });
        stage.batchDraw();

        dataURL = stage.toDataURL({ pixelRatio: 1.5, mimeType: 'image/png' });

        // Immediately restore original view
        stage.width(origW);
        stage.height(origH);
        stage.scale({ x: origScaleX, y: origScaleY });
        stage.position({ x: origX, y: origY });
        stage.batchDraw();
      } else {
        dataURL = stage.toDataURL({ pixelRatio: 2 });
      }

      if (detail?.returnDataUrl) {
        window.dispatchEvent(new CustomEvent('schematic-exported', { detail: { dataUrl: dataURL } }));
        return;
      }
      const link = document.createElement('a');
      link.download = 'schematic_snapshot.png';
      link.href = dataURL;
      link.click();
    };
    window.addEventListener('export-schematic', handleExport);
    return () => window.removeEventListener('export-schematic', handleExport);
  }, []);

  useEffect(() => {
    if (prevWireModeRef.current && !isWireMode) {
      setWirePoints(null);
      setTouchWireStart(null);
      setMousePos(null);
    }
    prevWireModeRef.current = isWireMode;
  }, [isWireMode]);

  // Keyboard shortcuts (Escape to cancel/commit, Space to flip wire elbow)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e.target)) return;

      if (e.key === 'Escape') {
        if (wirePoints && wirePoints.length > 1) {
          addWire({ id: nextWireId(), points: wirePoints });
        }
        setWirePoints(null);
        setTouchWireStart(null);
        setPendingComponent(null);
        setWireMode(false);
        setWireContextMenu(null);
        setCompContextMenu(null);
        setMousePos(null);
      }
      if (e.key === ' ') {
        e.preventDefault();
        // Cycle: auto → h → v → auto
        setWireDirOverride(prev => prev === 'auto' ? 'h' : prev === 'h' ? 'v' : 'auto');
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => { if (e.key === 'Shift') shiftHeldRef.current = false; };
    const trackShiftDown = (e: KeyboardEvent) => { if (e.key === 'Shift') shiftHeldRef.current = true; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('keydown', trackShiftDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('keydown', trackShiftDown, { capture: true });
    };
  }, [setPendingComponent, setWireMode, wirePoints, addWire]);

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const scaleBy = 1.1;
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    
    const oldScale = stage.scaleX();
    const mousePointTo = {
      x: pointer.x / oldScale - stage.x() / oldScale,
      y: pointer.y / oldScale - stage.y() / oldScale,
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    setScale(newScale);
    setStagePos({
      x: -(mousePointTo.x - pointer.x / newScale) * newScale,
      y: -(mousePointTo.y - pointer.y / newScale) * newScale,
    });
  };

  // Dynamic Pin Snap Finder: uses 28px snap on touch devices, 10px on desktop
  const findNearestPin = useCallback((pos: Point, radius?: number): Point | null => {
    const snapRadius = radius ?? (isTouchDevice() ? PIN_SNAP_RADIUS_TOUCH : PIN_SNAP_RADIUS_DESKTOP);
    let nearest: Point | null = null;
    let nearestDist = snapRadius;
    for (const comp of components) {
      const pins = getComponentPins(comp as SchematicComponent);
      for (const pin of pins) {
        if (!pin.p) continue;
        const px = pin.p.x;
        const py = pin.p.y;
        const d = Math.hypot(pos.x - px, pos.y - py);
        if (d <= nearestDist) {
          nearestDist = d;
          nearest = { x: px, y: py };
        }
      }
    }
    return nearest;
  }, [components]);

  const resolveSnappedStagePoint = useCallback(
    (e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>, allowPinSnap = false): { point: Point; gridPoint: Point; snapPin: Point | null } | null => {
      const stage = stageRef.current;
      if (!stage) return null;
      const pointer = stage.getPointerPosition();
      if (!pointer) return null;

      const relativeX = (pointer.x - stage.x()) / scale;
      const relativeY = (pointer.y - stage.y()) / scale;
      const gridPoint = {
        x: Math.round(relativeX / SNAP_GRID) * SNAP_GRID,
        y: Math.round(relativeY / SNAP_GRID) * SNAP_GRID,
      };
      const snapRadius = e ? getSnapRadius(e) : PIN_SNAP_RADIUS_DESKTOP;
      const snapPin = allowPinSnap ? findNearestPin({ x: relativeX, y: relativeY }, snapRadius) : null;
      return {
        point: snapPin ?? gridPoint,
        gridPoint,
        snapPin,
      };
    },
    [scale, findNearestPin],
  );

  const handleMouseMove = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (!wirePoints && !pendingComponent && !isWireMode && !selectionBox) {
      return; 
    }
    const resolved = resolveSnappedStagePoint(e, Boolean(wirePoints || isWireMode));
    if (!resolved) return;
    
    if (!mousePos || mousePos.x !== resolved.point.x || mousePos.y !== resolved.point.y) {
      setMousePos(resolved.point);
      setHoveredPinPos(resolved.snapPin);
    }

    if (selectionBox) {
      setSelectionBox(prev => prev ? { ...prev, ex: resolved.gridPoint.x, ey: resolved.gridPoint.y } : null);
    }
  }, [wirePoints, pendingComponent, isWireMode, mousePos, resolveSnappedStagePoint, selectionBox]);

  const getPreviewPoints = useCallback(() => {
    if (!wirePoints || !mousePos) return [];
    const last = wirePoints[wirePoints.length - 1];
    const dx = Math.abs(mousePos.x - last.x);
    const dy = Math.abs(mousePos.y - last.y);
    
    // Determine direction: go horizontal-first if moving more horizontally, else vertical-first
    // Unless user has manually overridden with Spacebar
    let goHFirst: boolean;
    if (wireDirOverride === 'h') goHFirst = true;
    else if (wireDirOverride === 'v') goHFirst = false;
    else goHFirst = dx >= dy; // auto: go in dominant axis first
    
    const corner = goHFirst
      ? { x: mousePos.x, y: last.y }
      : { x: last.x, y: mousePos.y };
    // If corner is same as start, just go straight
    if (corner.x === last.x && corner.y === last.y) return [...wirePoints, mousePos];
    // If corner is same as end, just go straight
    if (corner.x === mousePos.x && corner.y === mousePos.y) return [...wirePoints, mousePos];
    return [...wirePoints, corner, mousePos];
  }, [wirePoints, mousePos, wireDirOverride]);


  const placePendingComponentAt = useCallback((placePos: Point) => {
    const currentPending = useSchematicStore.getState().pendingComponent;
    if (!currentPending) return false;
    const typeStr = currentPending.type;

    if (typeStr === 'ProbeVoltage' || typeStr === 'ProbeCurrent' || typeStr === 'ProbeDigital') {
      const id = `PR${useSchematicStore.getState().probes.length + 1}`;
      let probeType = 'Voltage';
      if (typeStr === 'ProbeCurrent') probeType = 'Current';
      if (typeStr === 'ProbeDigital') probeType = 'Digital';
      useSchematicStore.getState().addProbe({
        id,
        type: probeType,
        position: placePos,
      });
      setPendingComponent(null);
      setMousePos(null);
      return true;
    }

    let prefix = 'U';
    if (typeStr === 'Resistor' || typeStr === 'Potentiometer' || typeStr === 'potentiometer' || typeStr === 'Load') prefix = 'R';
    else if (typeStr === 'Capacitor') prefix = 'C';
    else if (typeStr === 'Fuse') prefix = 'F';
    else if (typeStr === 'Inductor') prefix = 'L';
    else if (typeStr === 'Diode' || typeStr === 'DiodeZener' || typeStr === 'DiodeSchottky' || typeStr === 'LED' || typeStr === 'BridgeRectifier') prefix = 'D';
    else if (typeStr === 'TransistorNPN' || typeStr === 'TransistorPNP' || typeStr === 'IGBT') prefix = 'Q';
    else if (typeStr === 'MosfetN' || typeStr === 'MosfetP' || typeStr === 'MosfetN4' || typeStr === 'MosfetP4') prefix = 'M';
    else if (typeStr === 'JFET') prefix = 'J';
    else if (typeStr === 'SwitchSPST' || typeStr === 'switch_spst' || typeStr === 'SPDTSwitch' || typeStr === 'PushButton' || typeStr === 'Relay') prefix = 'S';
    else if (typeStr.includes('Opamp') || typeStr.includes('Comparator')) prefix = 'U';
    else if (typeStr === 'Timer555') prefix = 'A';
    else if (typeStr.includes('Voltage') || (typeStr.includes('Source') && !typeStr.includes('Current')) || typeStr.includes('Phase') || typeStr.includes('Noise')) prefix = 'V';
    else if (typeStr.includes('Current')) prefix = 'I';
    else if (typeStr.startsWith('Transformer') || typeStr === 'Transformers') prefix = 'T';
    else if (typeStr === 'CoupledInductors') prefix = 'K';
    else if (typeStr === 'LosslessTransmissionLine') prefix = 'T';
    else if (typeStr === 'LossyTransmissionLine') prefix = 'O';
    else if (typeStr === 'Resistors') prefix = 'RN';
    else if (typeStr === 'Ground') prefix = 'GND';
    else if (typeStr === 'NetLabel') prefix = 'LBL';

    let nextNum = 1;
    while (components.some(c => c.id === `${prefix}${nextNum}`)) {
      nextNum++;
    }

    const libComp = standardICLibrary.find(c => c.id === typeStr);
    const ptmPreset = isFourTerminalMosfetType(typeStr)
      ? findPtmMosfetPreset(currentPending.value || (typeStr === 'MosfetP4' ? 'PTM_45NM_PMOS' : 'PTM_45NM_NMOS'))
      : undefined;
    const defaultProps = ptmPreset
      ? { w: ptmPreset.defaultW, l: ptmPreset.defaultL }
      : isFourTerminalMosfetType(typeStr)
        ? { w: typeStr === 'MosfetP4' ? '2u' : '1u', l: '45n' }
        : libComp
          ? { ...libComp.defaultProps }
          : undefined;
    addComponent({
      id: `${prefix}${nextNum}`,
      type: typeStr,
      position: placePos,
      value: currentPending.value,
      rotation: 0,
      props: defaultProps,
    });
    const stubNote = getPinoutStubNote(typeStr);
    if (stubNote && !hasWarnedPinoutStubRef.current) {
      hasWarnedPinoutStubRef.current = true;
      window.dispatchEvent(new CustomEvent('nodesim-toast', {
        detail: {
          message: `${libComp?.name || typeStr} is a pinout stub (no functional SPICE model): provides schematic pin layout and passive terminal loads only.`,
          type: 'warning',
        },
      }));
    }
    setPendingComponent(null);
    setMousePos(null);
    return true;
  }, [components, addComponent, setPendingComponent]);

  const handleStageMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    // Right click cancels everything
    if ('button' in e.evt && e.evt.button === 2) {
      setWirePoints(null);
      setTouchWireStart(null);
      setPendingComponent(null);
      setMousePos(null);
      return;
    }

    if (touchWireStart) {
      setTouchWireStart(null);
      return;
    }

    const pendingTarget = mousePos ?? resolveSnappedStagePoint(e, false)?.point ?? null;
    if (pendingTarget && placePendingComponentAt(pendingTarget)) {
      return;
    }

    // Clicking on the stage background OR the paper/grid rect deselects everything
    const targetName = e.target.getClassName?.() || '';
    const isBackground = e.target === e.target.getStage() || targetName === 'Rect' || targetName === 'Line';
    if (isBackground && !wirePoints) {
      clearSelection();
      setWireContextMenu(null); // dismiss context menu on background click
      setCompContextMenu(null);
      if (touchWireStart) setTouchWireStart(null);
    }
    
    if (!wirePoints && isWireMode && !pendingComponent && !isTouchInteraction(e)) {
      const startPos = mousePos ?? resolveSnappedStagePoint(e, true)?.point ?? null;
      if (startPos) {
        const snappedStart = findNearestPin(startPos, getSnapRadius(e)) ?? startPos;
        clearSelection();
        setWirePoints([snappedStart]);
        setWireDirOverride('auto');
        setMousePos(snappedStart);
        return;
      }
    }

    if (!wirePoints || !mousePos) {
      // Start rubber-band selection on desktop mouse drag only (touch pan uses Stage.draggable)
      if (!isTouchInteraction(e) && !wirePoints && !pendingComponent && isBackground) {
        const boxStart = mousePos ?? resolveSnappedStagePoint(e, false)?.gridPoint ?? null;
        if (boxStart) {
          setSelectionBox({ sx: boxStart.x, sy: boxStart.y, ex: boxStart.x, ey: boxStart.y });
        }
      }
      return;
    }

    // If clicking on or near a pin while drawing, snap and complete wire
    const pinTarget = hoveredPinPos ?? findNearestPin(mousePos, getSnapRadius(e));
    if (pinTarget && (pinTarget.x !== wirePoints[0].x || pinTarget.y !== wirePoints[0].y)) {
      const preview = getPreviewPoints();
      preview[preview.length - 1] = pinTarget;
      const cleaned: Point[] = [];
      for (const p of preview) {
        if (cleaned.length > 0) {
          const last = cleaned[cleaned.length - 1];
          if (last.x === p.x && last.y === p.y) continue;
        }
        cleaned.push(p);
      }
      if (cleaned.length >= 2) {
        addWire({ id: nextWireId(), points: cleaned });
      }
      setWirePoints(null);
      setMousePos(null);
      setHoveredPinPos(null);
      return;
    }
    
    const preview = getPreviewPoints();
    const corner = preview[preview.length - 2];
    
    // Check if corner is essentially duplicate
    const last = wirePoints[wirePoints.length - 1];
    if (corner.x === last.x && corner.y === last.y) {
       setWirePoints([...wirePoints, mousePos]);
    } else {
       setWirePoints([...wirePoints, corner, mousePos]);
    }
  }, [touchWireStart, setPendingComponent, clearSelection, wirePoints, mousePos, pendingComponent, hoveredPinPos, findNearestPin, getPreviewPoints, addWire, placePendingComponentAt, isWireMode, resolveSnappedStagePoint]);

  const handleStageDoubleClick = (_e: Konva.KonvaEventObject<MouseEvent>) => {
    if (wirePoints && wirePoints.length > 1) {
      addWire({ id: nextWireId(), points: wirePoints });
      setWirePoints(null);
    }
  };

  const handleStageMouseUp = useCallback(() => {
    if (!selectionBox) return;
    const minX = Math.min(selectionBox.sx, selectionBox.ex);
    const maxX = Math.max(selectionBox.sx, selectionBox.ex);
    const minY = Math.min(selectionBox.sy, selectionBox.ey);
    const maxY = Math.max(selectionBox.sy, selectionBox.ey);
    if (maxX - minX > 10 || maxY - minY > 10) {
      const inside = components.filter(c =>
        c.position.x >= minX && c.position.x <= maxX &&
        c.position.y >= minY && c.position.y <= maxY
      );
      setSelectedComponentIds(inside.map(c => c.id));
    }
    setSelectionBox(null);
  }, [selectionBox, components, setSelectedComponentIds]);

  // ── Touch / Pinch Support ──────────────────────────────────────────────────
  const lastPinchRef = useRef<PinchState | null>(null);
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);

  // ── Mobile Edge Auto-Pan ──────────────────────────────────────────────────
  const applyEdgeAutoPan = useCallback((e: CanvasInputEvent) => {
    if (!stageRef.current) return;
    const isDragging = dragStateRef.current !== null;
    const isDrawingWire = wirePoints !== null || touchWireStart !== null;
    if (!isDragging && !isDrawingWire) return;

    if (!isTouchInteraction(e)) return;

    const container = stageRef.current.container();
    if (!container) return;
    const canvasRect = container.getBoundingClientRect();
    const evt = e.evt;
    if (!evt) return;
    const touch = 'touches' in evt && evt.touches.length > 0
      ? evt.touches[0]
      : ('clientX' in evt ? evt : null);
    if (!touch) return;
    const { clientX, clientY } = touch;

    let dx = 0, dy = 0;
    if (clientX - canvasRect.left < EDGE_ZONE) dx = PAN_SPEED;
    if (canvasRect.right - clientX < EDGE_ZONE) dx = -PAN_SPEED;
    if (clientY - canvasRect.top < EDGE_ZONE) dy = PAN_SPEED;
    if (canvasRect.bottom - clientY < EDGE_ZONE) dy = -PAN_SPEED;

    if (dx !== 0 || dy !== 0) {
      const stage = stageRef.current;
      const pos = stage.position();
      const nextPos = { x: pos.x + dx, y: pos.y + dy };
      stage.position(nextPos);
      setStagePos(nextPos);
      stage.batchDraw();
    }
  }, [setStagePos, touchWireStart, wirePoints]);

  // ── Mobile Tap-to-Connect Wiring ───────────────────────────────────────────
  const handleTouchTap = useCallback((pos: Point) => {
    if (pendingComponent) return;

    if (!touchWireStart) {
      // Tap 1 on a pin: Enter "wire start" mode
      setTouchWireStart(pos);
      clearSelection();
    } else {
      // Tap 2: If same pin tapped again, cancel
      if (touchWireStart.x === pos.x && touchWireStart.y === pos.y) {
        setTouchWireStart(null);
        return;
      }

      // Automatically route an orthogonal wire from start pin to end pin and commit it
      let route = findOrthogonalPath(touchWireStart, pos, components as SchematicComponent[]);
      if (!route || route.length < 2) {
        const dx = Math.abs(pos.x - touchWireStart.x);
        const dy = Math.abs(pos.y - touchWireStart.y);
        if (dx >= dy) {
          route = [touchWireStart, { x: pos.x, y: touchWireStart.y }, pos];
        } else {
          route = [touchWireStart, { x: touchWireStart.x, y: pos.y }, pos];
        }
      }

      const cleaned: Point[] = [];
      for (const pt of route) {
        if (cleaned.length > 0) {
          const last = cleaned[cleaned.length - 1];
          if (last.x === pt.x && last.y === pt.y) continue;
        }
        cleaned.push(pt);
      }

      if (cleaned.length >= 2) {
        addWire({
          id: nextWireId(),
          points: cleaned
        });
      }

      setTouchWireStart(null);
      setHoveredPinPos(null);
    }
  }, [pendingComponent, touchWireStart, components, addWire, clearSelection]);

  const handleTouchStart = useCallback((e: Konva.KonvaEventObject<TouchEvent>) => {
    const nativeEvt: TouchEvent = e.evt;
    nativeEvt.preventDefault();
    const stage = stageRef.current;

    if (nativeEvt.touches.length === 2) {
      stage?.stopDrag();
      setIsPinching(true);
      lastPinchRef.current = getPinchState(nativeEvt.touches);
      return;
    }
    const pointer = getTouchPointer(nativeEvt);
    if (!pointer) return;
    lastTouchRef.current = { x: pointer.clientX, y: pointer.clientY };

    if (stage) {
      const rect = stage.container().getBoundingClientRect();
      const stagePointer = stage.getPointerPosition() ?? {
        x: pointer.clientX - rect.left,
        y: pointer.clientY - rect.top,
      };
      const relX = (stagePointer.x - stage.x()) / scale;
      const relY = (stagePointer.y - stage.y()) / scale;

      if (useSchematicStore.getState().pendingComponent) {
        const snapPos = {
          x: Math.round(relX / SNAP_GRID) * SNAP_GRID,
          y: Math.round(relY / SNAP_GRID) * SNAP_GRID,
        };
        placePendingComponentAt(snapPos);
        return;
      }

      const nearestPin = findNearestPin({ x: relX, y: relY }, PIN_SNAP_RADIUS_TOUCH);
      if (nearestPin) {
        // Tapped on or near a pin
        handleTouchTap(nearestPin);
        return;
      } else if (isWireMode) {
        const snapPos = {
          x: Math.round(relX / SNAP_GRID) * SNAP_GRID,
          y: Math.round(relY / SNAP_GRID) * SNAP_GRID,
        };
        handleTouchTap(snapPos);
        return;
      } else if (touchWireStart) {
        // Tap anywhere else cancels wire drawing
        setTouchWireStart(null);
        return;
      }
    }

    // Simulate mousedown on the stage
    handleStageMouseDown(e);
  }, [handleStageMouseDown, scale, touchWireStart, findNearestPin, handleTouchTap, placePendingComponentAt, isWireMode]);

  const handleTouchMove = useCallback((e: Konva.KonvaEventObject<TouchEvent>) => {
    const nativeEvt: TouchEvent = e.evt;
    nativeEvt.preventDefault();

    // Pinch-to-zoom
    if (nativeEvt.touches.length === 2) {
      const stage = stageRef.current;
      const pinch = getPinchState(nativeEvt.touches);
      if (!stage || !pinch) return;
      if (!lastPinchRef.current) {
        stage.stopDrag();
        setIsPinching(true);
        lastPinchRef.current = pinch;
        return;
      }
      const next = computePinchTransform(
        lastPinchRef.current,
        pinch,
        scale,
        stagePos,
        stage.container().getBoundingClientRect(),
        0.25,
        4,
      );
      setScale(next.scale);
      setStagePos(next.stagePos);
      lastPinchRef.current = pinch;
      return;
    }

    if (isPinching) return;

    // Auto-pan when dragging near canvas edge
    applyEdgeAutoPan(e);

    // Single-finger pan / wire drawing
    handleMouseMove(e);
  }, [scale, stagePos, isPinching, setScale, setStagePos, handleMouseMove, applyEdgeAutoPan]);

  const handleTouchEnd = useCallback((e: Konva.KonvaEventObject<TouchEvent>) => {
    const remainingTouches = e.evt?.touches?.length ?? 0;
    if (remainingTouches < 2) {
      lastPinchRef.current = null;
      setIsPinching(false);
    }
    if (remainingTouches === 0) {
      lastTouchRef.current = null;
    }
    handleStageMouseUp();

    // If user touched Pin 1 and dragged to Pin 2 on touch screen
    if (touchWireStart && stageRef.current) {
      const stage = stageRef.current;
      const stagePointer = stage.getPointerPosition();
      if (stagePointer) {
        const relX = (stagePointer.x - stage.x()) / scale;
        const relY = (stagePointer.y - stage.y()) / scale;
        const nearestPin = findNearestPin({ x: relX, y: relY }, PIN_SNAP_RADIUS_TOUCH);
        if (nearestPin && (nearestPin.x !== touchWireStart.x || nearestPin.y !== touchWireStart.y)) {
          handleTouchTap(nearestPin);
        }
      }
    }
  }, [handleStageMouseUp, touchWireStart, scale, findNearestPin, handleTouchTap]);

  const handleNodeClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | PointerEvent>, pos: Point) => {
    if (useSchematicStore.getState().pendingComponent) {
      placePendingComponentAt(pos);
      return;
    }

    // Touch tap-to-connect mode
    if (isTouchInteraction(e)) {
      handleTouchTap(pos);
      return;
    }

    if (!wirePoints) {
      // Start drawing
      setWirePoints([pos]);
      setWireDirOverride('auto');
    } else {
      // Finish drawing
      const preview = getPreviewPoints();
      preview[preview.length - 1] = pos;
      
      const cleaned: Point[] = [];
      for (const p of preview) {
        if (cleaned.length > 0) {
          const last = cleaned[cleaned.length - 1];
          if (last.x === p.x && last.y === p.y) continue;
        }
        cleaned.push(p);
      }
      
      addWire({
        id: nextWireId(),
        points: cleaned
      });
      setWirePoints(null);
      setMousePos(null);
    }
  }, [handleTouchTap, getPreviewPoints, addWire, placePendingComponentAt, wirePoints]);

  // Background Grid and Paper limits
  const PAPER_WIDTH = 3000;
  const PAPER_HEIGHT = 2000;
  const paperX = -PAPER_WIDTH / 2;
  const paperY = -PAPER_HEIGHT / 2;

  // Dot grid — one circle per intersection (much cheaper visually than line grid)
  const gridDots: React.ReactNode[] = [];
  for (let gy = paperY; gy <= paperY + PAPER_HEIGHT; gy += VISUAL_GRID) {
    for (let gx = paperX; gx <= paperX + PAPER_WIDTH; gx += VISUAL_GRID) {
      const isMainDot = (Math.abs(gy) % (VISUAL_GRID * 5) < 1) && (Math.abs(gx) % (VISUAL_GRID * 5) < 1);
      gridDots.push(
        <Circle
          key={`d${gx},${gy}`}
          x={gx} y={gy}
          radius={isMainDot ? 2 : 1}
          fill={isMainDot ? '#b0b8c8' : '#ccd5e0'}
          listening={false}
        />
      );
    }
  }


  const previewPath = getPreviewPoints();

  const junctionDots: Point[] = React.useMemo(() => {
    const dots = new Set<string>();
    
    // Helper to check if point p is on segment a-b
    const isPointOnSegment = (p: Point, a: Point, b: Point) => {
      const crossProduct = (p.y - a.y) * (b.x - a.x) - (p.x - a.x) * (b.y - a.y);
      if (Math.abs(crossProduct) > 0.1) return false;
      const dotProduct = (p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y);
      if (dotProduct < 0) return false;
      const squaredLength = (b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y);
      if (dotProduct > squaredLength) return false;
      return true;
    };

    wires.forEach((wire1, idx1) => {
      if (!wire1.points || wire1.points.length === 0) return;
      const endpoints = [wire1.points[0], wire1.points[wire1.points.length - 1]];
      endpoints.forEach(ep => {
        let touchesOther = false;
        for (let i = 0; i < wires.length; i++) {
          if (i === idx1) continue;
          const wire2 = wires[i];
          for (let j = 0; j < wire2.points.length - 1; j++) {
            if (isPointOnSegment(ep, wire2.points[j], wire2.points[j+1])) {
              touchesOther = true;
              break;
            }
          }
          if (touchesOther) break;
        }
        if (touchesOther) {
          dots.add(`${ep.x},${ep.y}`);
        }
      });
    });

    return Array.from(dots).map(d => {
      const [x, y] = d.split(',').map(Number);
      return { x, y };
    });
  }, [wires]);

  // ── Wire Crossing Jump Arcs ────────────────────────────────────────────────
  // Recomputes only when wires or junctions change
  const wireCrossings = React.useMemo(
    () => computeWireCrossings(wires, junctionDots),
    [wires, junctionDots]
  );

  const handleCompSelect = useCallback((compId: string) => {
    if (shiftHeldRef.current) {
      toggleSelectedComponentId(compId);
    } else {
      setSelectedComponent(compId);
      setSelectedComponentIds([]);
    }
  }, [toggleSelectedComponentId, setSelectedComponent, setSelectedComponentIds]);

  const handleCompDragStart = useCallback((comp: SchematicComponent) => {
    setSelectedComponent(comp.id);

    const pins = getComponentPins(comp);
    const attachedWires: { wireId: string; pointIndex: number; startX: number; startY: number }[] = [];

    const stateWires = useSchematicStore.getState().wires;
    pins.forEach(pin => {
      const pinP = pin.p;
      if (!pinP) return;
      stateWires.forEach(wire => {
        if (wire.points.length > 0) {
          const first = wire.points[0];
          const last = wire.points[wire.points.length - 1];
          if (Math.abs(first.x - pinP.x) < 2 && Math.abs(first.y - pinP.y) < 2) {
            attachedWires.push({ wireId: wire.id, pointIndex: 0, startX: first.x, startY: first.y });
          }
          if (Math.abs(last.x - pinP.x) < 2 && Math.abs(last.y - pinP.y) < 2) {
            attachedWires.push({ wireId: wire.id, pointIndex: wire.points.length - 1, startX: last.x, startY: last.y });
          }
        }
      });
    });

    dragStateRef.current = {
      compId: comp.id,
      startX: comp.position.x,
      startY: comp.position.y,
      attachedWires,
    };
  }, [setSelectedComponent]);

  const handleCompDragMove = useCallback((comp: SchematicComponent, e: Konva.KonvaEventObject<DragEvent>) => {
    applyEdgeAutoPan(e);
    const x = Math.round(e.target.x() / SNAP_GRID) * SNAP_GRID;
    const y = Math.round(e.target.y() / SNAP_GRID) * SNAP_GRID;
    e.target.position({ x, y });

    const dragInfo = dragStateRef.current;
    if (dragInfo && dragInfo.compId === comp.id) {
      const dx = x - dragInfo.startX;
      const dy = y - dragInfo.startY;

      if (dragInfo.attachedWires.length > 0) {
        const stateWires = useSchematicStore.getState().wires;
        const updatesByWire = new Map<string, { id: string; points: Point[] }>();

        dragInfo.attachedWires.forEach(aw => {
          if (!updatesByWire.has(aw.wireId)) {
            const w = stateWires.find(ws => ws.id === aw.wireId);
            if (w) updatesByWire.set(aw.wireId, { id: w.id, points: [...w.points] });
          }
          const update = updatesByWire.get(aw.wireId);
          if (update) {
            update.points[aw.pointIndex] = { x: aw.startX + dx, y: aw.startY + dy };
          }
        });

        useSchematicStore.getState().updateComponentAndWires(comp.id, { x, y }, Array.from(updatesByWire.values()));
      }
    }
  }, [applyEdgeAutoPan]);

  const handleCompDragEnd = useCallback((comp: SchematicComponent, e: Konva.KonvaEventObject<DragEvent>) => {
    const x = Math.round(e.target.x() / SNAP_GRID) * SNAP_GRID;
    const y = Math.round(e.target.y() / SNAP_GRID) * SNAP_GRID;
    e.target.position({ x, y });

    const dragInfo = dragStateRef.current;
    if (dragInfo && dragInfo.attachedWires.length > 0) {
      useSchematicStore.getState().commitDrag();
    } else {
      updateComponentPosition(comp.id, { x, y });
    }
    dragStateRef.current = null;
  }, [updateComponentPosition]);

  const noopDrag = useCallback((_e: Konva.KonvaEventObject<DragEvent>) => {}, []);
  const noopNodeClick = useCallback((_e: Konva.KonvaEventObject<MouseEvent | PointerEvent>, _pos: Point) => {}, []);

  const renderComponent = (comp: SchematicComponent, isPreview = false) => {
    const isSelected = !isPreview && (selectedComponentId === comp.id || selectedComponentIds.includes(comp.id));
    const el = comp.type === 'TextAnnotation' ? (
      <TextAnnotation
        key={comp.id}
        component={comp}
        selected={isSelected}
        onSelect={isPreview ? undefined : () => handleCompSelect(comp.id)}
        onDragMove={isPreview ? noopDrag : (e) => handleCompDragMove(comp, e)}
        onDragEnd={isPreview ? noopDrag : (e) => handleCompDragEnd(comp, e)}
        updateComponentValue={updateComponentValue}
      />
    ) : (
      <MultisimSymbol
        key={comp.id}
        component={comp}
        selected={isSelected}
        onSelect={isPreview ? undefined : () => handleCompSelect(comp.id)}
        onDragStart={isPreview ? undefined : () => handleCompDragStart(comp)}
        onDragMove={isPreview ? noopDrag : (e) => handleCompDragMove(comp, e)}
        onDragEnd={isPreview ? noopDrag : (e) => handleCompDragEnd(comp, e)}
        onNodeClick={isPreview ? noopNodeClick : handleNodeClick}
        updateComponentValue={updateComponentValue}
      />
    );

    if (isPreview) {
      return (
        <Group key="preview-group" opacity={0.5} listening={false}>
          {el}
        </Group>
      );
    }
    return (
      <Group
        key={comp.id}
        onClick={(e) => {
          if (comp.type === 'switch_spst') {
            e.cancelBubble = true;
            const newClosed = !comp.props?.closed;
            useSchematicStore.getState().updateComponentProp(comp.id, 'closed', newClosed);
          }
        }}
        onTap={(e) => {
          if (comp.type === 'switch_spst') {
            e.cancelBubble = true;
            const newClosed = !comp.props?.closed;
            useSchematicStore.getState().updateComponentProp(comp.id, 'closed', newClosed);
          }
        }}
        onDblClick={(e) => {
          e.cancelBubble = true;
          setSelectedComponent(comp.id);
          if (comp.type === 'Ground' || comp.type === 'TextAnnotation') {
            setIsConfigOpen(true);
          } else {
            setEditingComponentId(comp.id);
          }
        }}
        onDblTap={(e) => {
          e.cancelBubble = true;
          setSelectedComponent(comp.id);
          if (comp.type === 'Ground' || comp.type === 'TextAnnotation') {
            setIsConfigOpen(true);
          } else {
            setEditingComponentId(comp.id);
          }
        }}
        onContextMenu={(e) => {
          e.evt.preventDefault();
          e.cancelBubble = true;
          const pos = e.target.getStage()?.getPointerPosition();
          if (!pos) return;
          setSelectedComponent(comp.id);
          setWireContextMenu(null);
          setCompContextMenu({ compId: comp.id, x: pos.x, y: pos.y });
        }}
      >
        {el}
      </Group>
    );
  };

  // ── Floating 3-button action ring ─────────────────────────────────────────
  // Buttons orbit the component center: Delete (top-left), Rotate (top-right), Copy (bottom-right)
  const renderActionMenu = () => {
    if (!selectedComponentId || pendingComponent || wirePoints || touchWireStart) return null;
    const comp = components.find(c => c.id === selectedComponentId);
    if (!comp) return null;

    const cx = comp.position.x;
    const cy = comp.position.y;
    const ORBIT = 52;  // distance from component center to button center
    const R    = 14;   // button circle radius (small)

    // Positions: top-left (-45°), top-right (+45°), bottom-right (+135°)
    const positions = [
      { angle: -135, id: 'delete',  color: '#fff1f2', border: '#f43f5e', iconColor: '#be123c', label: 'Del',
        icon: 'M -5 -5 L 5 5 M 5 -5 L -5 5',
        action: () => { deleteComponent(selectedComponentId); clearSelection(); } },
      { angle: -45,  id: 'rotate',  color: '#f0fdf4', border: '#22c55e', iconColor: '#15803d', label: 'Rot',
        icon: 'M 1 -6 A 6 6 0 1 1 -6 1 L -3.5 1 L -6 4.5 L -8.5 1 L -6 1 A 7.5 7.5 0 1 0 1 -7.5 Z',
        action: () => {
          const cur = comp.rotation || 0;
          updateComponentRotation(selectedComponentId, (cur + 90) % 360);
        } },
      { angle: 45,   id: 'copy',    color: '#fdf4ff', border: '#a855f7', iconColor: '#7e22ce', label: 'Copy',
        icon: 'M -3 -5 L 3 -5 L 5 -3 L 5 4 L -3 4 Z M -5 -3 L -5 6 L 3 6 L 3 4 L -3 4 L -3 -3 Z',
        action: () => copyComponent(selectedComponentId) },
      ...(comp.type !== 'Ground' && comp.type !== 'TextAnnotation'
        ? [{
            angle: 135,
            id: 'edit',
            color: '#eff6ff',
            border: '#3b82f6',
            iconColor: '#1d4ed8',
            label: 'Edit',
            icon: 'M -4 3 L 3 -4 L 5 -2 L -2 5 L -5 5 Z',
            action: () => setEditingComponentId(selectedComponentId),
          }]
        : []),
    ];

    return (
      <Group listening={true}>
        {/* Thin selection ring around the component */}
        <Circle
          x={cx} y={cy}
          radius={ORBIT - R - 4}
          stroke="#3b82f6" strokeWidth={1.5}
          dash={[4, 4]} fill="transparent"
          listening={false}
        />
        {positions.map(btn => {
          const rad = (btn.angle * Math.PI) / 180;
          const bx = cx + ORBIT * Math.cos(rad);
          const by = cy + ORBIT * Math.sin(rad);
          return (
            <Group
              key={btn.id}
              x={bx} y={by}
              onClick={(e) => { e.cancelBubble = true; btn.action(); }}
              onTap={(e)   => { e.cancelBubble = true; btn.action(); }}
            >
              {/* Drop shadow */}
              <Circle radius={R + 1.5} fill="rgba(0,0,0,0.12)" offsetY={1.5} listening={false} />
              {/* Button fill */}
              <Circle radius={R} fill={btn.color} stroke={btn.border} strokeWidth={1.5} />
              {/* Icon */}
              <Path data={btn.icon} fill="none" stroke={btn.iconColor} strokeWidth={1.5}
                lineCap="round" lineJoin="round" listening={false} />
            </Group>
          );
        })}
      </Group>
    );
  };
    return (
      <div style={{
        width: '100%', height: '100%', backgroundColor: '#a3a3a3', position: 'absolute',
        cursor: wirePoints || touchWireStart ? 'none' : pendingComponent || isWireMode ? 'crosshair' : 'grab',
        touchAction: 'none'
      }}>
        {dimensions.width > 0 && (
        <Stage 
          width={dimensions.width} 
          height={dimensions.height} 
          scaleX={scale}
          scaleY={scale}
          x={stagePos.x}
          y={stagePos.y}
          style={{ touchAction: 'none' }}
          draggable={!isPinching && !wirePoints && !pendingComponent && !touchWireStart && !isWireMode}
          onDragStart={() => setHoveredWireInfo(null)}
          onDragEnd={(e) => {
            if (e.target === stageRef.current) {
              setStagePos({ x: e.target.x(), y: e.target.y() });
            }
          }}
          onWheel={(e) => { setHoveredWireInfo(null); handleWheel(e); }}
          onMouseMove={handleMouseMove}
          onMouseDown={handleStageMouseDown}
          onMouseUp={handleStageMouseUp}
          onDblClick={handleStageDoubleClick}
          onContextMenu={(e) => e.evt.preventDefault()}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onPointerMove={(e) => {
            if (isTouchInteraction(e)) applyEdgeAutoPan(e);
          }}
          ref={stageRef}
          >
          <Layer>
            {/* Paper Background */}
            <Rect 
              x={paperX} 
              y={paperY} 
              width={PAPER_WIDTH} 
              height={PAPER_HEIGHT} 
              fill="#fbfaf6" 
              shadowColor="#000"
              shadowBlur={10}
              shadowOpacity={0.15}
              shadowOffset={{ x: 2, y: 5 }}
            />
            {gridDots}

          </Layer>
          <Layer>
            {/* Committed Wires */}
            {wires.map(wire => {
              const hasSimData = simulationBuffer && simulationBuffer.length > 0;
              const heatColor = wireColorMap.get(wire.id);
              const wireVoltage = wireVoltageMap.get(wire.id) ?? 0;
              const strokeColor = selectedWireId === wire.id
                ? '#3b82f6'
                : (heatColor ?? '#dc2626');
              const strokeW = selectedWireId === wire.id
                ? 3
                : (hasSimData && heatColor ? voltageToStrokeWidth(wireVoltage, maxV) : 2);

              return (
                <Group key={wire.id}>
                <Line 
                  points={wire.points.flatMap(p => [p.x, p.y])}
                  stroke={strokeColor}
                  strokeWidth={strokeW}
                  dash={hasSimData && isPlaying ? [5, 10] : undefined}
                  dashOffset={isPlaying ? dashOffset : 0}
                  lineCap="round"
                  lineJoin="round"
                  hitStrokeWidth={20}
                  onMouseEnter={(e) => {
                    const hasSimRan = (simulationBuffer && simulationBuffer.length > 0) || (opData && opData.length > 0);
                    if (!hasSimRan) return;
                    const stage = e.target.getStage();
                    const pos = stage?.getPointerPosition();
                    if (!pos) return;
                    const nodeName = wireNodeMap.get(wire.id);
                    let voltage = nodeName !== undefined
                      ? (dcNodeVoltages[nodeName] ?? dcNodeVoltages[nodeName.toLowerCase()])
                      : undefined;
                    if (voltage === undefined && nodeName === '0') voltage = 0;
                    if (voltage === undefined) voltage = wireVoltageMap.get(wire.id);
                    if (voltage !== undefined) {
                      setHoveredWireInfo({
                        wireId: wire.id,
                        voltage,
                        x: pos.x,
                        y: pos.y,
                      });
                    }
                  }}
                  onMouseMove={(e) => {
                    const hasSimRan = (simulationBuffer && simulationBuffer.length > 0) || (opData && opData.length > 0);
                    if (!hasSimRan) return;
                    const stage = e.target.getStage();
                    const pos = stage?.getPointerPosition();
                    if (pos) {
                      setHoveredWireInfo(prev => prev && prev.wireId === wire.id ? { ...prev, x: pos.x, y: pos.y } : prev);
                    }
                  }}
                  onMouseLeave={() => setHoveredWireInfo(null)}
                  onClick={(e) => { e.cancelBubble = true; setSelectedWire(wire.id); }}
                  onContextMenu={(e) => {
                    e.evt.preventDefault();
                    e.cancelBubble = true;
                    const stage = stageRef.current;
                    if (!stage) return;
                    const pos = stage.getPointerPosition();
                    if (!pos) return;
                    setWireContextMenu({ wireId: wire.id, x: pos.x, y: pos.y });
                  }}
                  onMouseDown={(e) => {
                    e.cancelBubble = true;
                    const wireClickPos = resolveSnappedStagePoint(e, false)?.point ?? mousePos;
                    if (useSchematicStore.getState().pendingComponent) {
                      if (wireClickPos) {
                        placePendingComponentAt(wireClickPos);
                      }
                      return;
                    }
                    if (!wirePoints && isWireMode && wireClickPos) {
                      setWirePoints([wireClickPos]);
                      setWireDirOverride('auto');
                    } else if (wirePoints && (wireClickPos || mousePos)) {
                      const preview = getPreviewPoints();
                      preview[preview.length - 1] = wireClickPos ?? mousePos!;
                      const cleaned: Point[] = [];
                      for (const p of preview) {
                        if (cleaned.length > 0) {
                          const last = cleaned[cleaned.length - 1];
                          if (last.x === p.x && last.y === p.y) continue;
                        }
                        cleaned.push(p);
                      }
                      addWire({ id: nextWireId(), points: cleaned });
                      setWirePoints(null);
                      setMousePos(null);
                    }
                  }}
                />
                {/* Current-flow dot — travels parametrically along the polyline (hidden when SVG overlay is active) */}
                {hasSimData && !isFlowMode && wire.points.length >= 2 && (() => {
                  const voltage = wireVoltageMap.get(wire.id) ?? 0;
                  if (Math.abs(voltage) < 0.01) return null; // no dot on GND/dead nets
                  // Direction: positive voltage → forward, negative → reverse
                  const activeDotPhase = simulationBuffer && simulationBuffer.length > 0 ? dotPhase : 0;
                  const phase = voltage < 0 ? 1 - activeDotPhase : activeDotPhase;
                  const pt = getPointAlongPolyline(wire.points, phase);
                  return (
                    <Circle
                      key={`dot-${wire.id}`}
                      x={pt.x}
                      y={pt.y}
                      radius={3}
                      fill="#ffffff"
                      stroke={strokeColor}
                      strokeWidth={1}
                      listening={false}
                    />
                  );
                })()}

                {/* Node Voltage Label (DMM style) */}
                {hasSimData && wire.points.length > 0 && (() => {
                  const voltage = wireVoltageMap.get(wire.id) ?? 0;
                  if (Math.abs(voltage) < 0.01) return null; // Skip ground/dead nets to avoid clutter
                  
                  const midPt = getPointAlongPolyline(wire.points, 0.5);
                  const currentProbes = useSchematicStore.getState().probes;
                  const nearProbe = currentProbes.some(
                    (pr) => Math.abs(pr.position.x - midPt.x) < 42 && Math.abs(pr.position.y - midPt.y) < 36,
                  );
                  if (nearProbe) return null;
                  const vStr = Math.abs(voltage) >= 1000 ? `${(voltage/1000).toPrecision(3)}kV` 
                    : Math.abs(voltage) < 0.1 ? `${(voltage*1000).toPrecision(3)}mV`
                    : `${voltage.toPrecision(3)}V`;
                    
                  // Calculate dynamic width based on string length to look nice
                  const boxW = vStr.length * 6 + 10;
                  
                  return (
                    <Group key={`vlbl-${wire.id}`} x={midPt.x} y={midPt.y - 12} listening={false}>
                      <Rect
                        x={-boxW/2} y={-8}
                        width={boxW} height={16}
                        fill="rgba(255, 255, 255, 0.9)"
                        cornerRadius={4}
                        stroke={strokeColor}
                        strokeWidth={1}
                      />
                      <Text
                        text={vStr}
                        x={-boxW/2} y={-5}
                        width={boxW}
                        align="center"
                        fontSize={10}
                        fontFamily="Inter, monospace"
                        fontStyle="bold"
                        fill={strokeColor}
                      />
                    </Group>
                  );
                })()}
              </Group>
            );
            })}

            {/* Junction Dots */}
            {junctionDots.map((dot, idx) => (
              <Circle 
                key={`jdot-${idx}`}
                x={dot.x}
                y={dot.y}
                radius={4}
                fill="#000"
                listening={false}
              />
            ))}

            {/* Wire Crossing Jump Arcs — rendered after junction dots so they appear on top */}
            {wireCrossings.map((cross, idx) => (
              <Group key={`xing-${idx}`} x={cross.x} y={cross.y} rotation={cross.angle} listening={false}>
                {/* White eraser to break the wire behind */}
                <Circle radius={6} fill="#f8f8f2" stroke="none" listening={false} />
                {/* Schematic bridge arc */}
                <Arc
                  innerRadius={0}
                  outerRadius={6}
                  angle={180}
                  rotation={180}
                  stroke="#dc2626"
                  strokeWidth={2}
                  fill="transparent"
                  listening={false}
                />
              </Group>
            ))}

            {/* Rubber-band selection rectangle */}
            {selectionBox && (
              <Rect
                x={Math.min(selectionBox.sx, selectionBox.ex)}
                y={Math.min(selectionBox.sy, selectionBox.ey)}
                width={Math.abs(selectionBox.ex - selectionBox.sx)}
                height={Math.abs(selectionBox.ey - selectionBox.sy)}
                fill="rgba(59,130,246,0.07)"
                stroke="#3b82f6"
                strokeWidth={1}
                dash={[6, 4]}
                listening={false}
              />
            )}

            {/* Active Drawing Wire — red dashed preview */}
            {previewPath.length > 0 && (
              <Line 
                points={previewPath.flatMap(p => [p.x, p.y])}
                stroke="#dc2626"
                strokeWidth={2}
                dash={[6, 4]}
                lineCap="round"
                lineJoin="round"
                listening={false}
              />
            )}

            {/* Crosshair cursor indicator at mouse position while wiring */}
            {wirePoints && mousePos && (
              <>
                {/* Start node marker */}
                <Circle
                  x={wirePoints[wirePoints.length - 1].x}
                  y={wirePoints[wirePoints.length - 1].y}
                  radius={5}
                  fill="#dc2626"
                  opacity={0.7}
                  listening={false}
                />
                {/* Crosshair at cursor */}
                <Line points={[mousePos.x - 10, mousePos.y, mousePos.x + 10, mousePos.y]} stroke="#dc2626" strokeWidth={1.5} listening={false} />
                <Line points={[mousePos.x, mousePos.y - 10, mousePos.x, mousePos.y + 10]} stroke="#dc2626" strokeWidth={1.5} listening={false} />
                <Circle x={mousePos.x} y={mousePos.y} radius={4} stroke="#dc2626" strokeWidth={1.5} fill="transparent" listening={false} />
              </>
            )}

            {/* Pin Snap Glow — bright green pulsing ring when wire is near a pin */}
            {wirePoints && hoveredPinPos && (
              <>
                <Circle
                  x={hoveredPinPos.x} y={hoveredPinPos.y}
                  radius={9}
                  fill="rgba(34,197,94,0.18)"
                  stroke="#22c55e"
                  strokeWidth={2.5}
                  listening={false}
                />
                <Circle
                  x={hoveredPinPos.x} y={hoveredPinPos.y}
                  radius={4}
                  fill="#22c55e"
                  listening={false}
                />
              </>
            )}

            {/* Mobile Touch Tap-to-Connect: Visual Indicator on Start Pin */}
            {touchWireStart && (
              <Group x={touchWireStart.x} y={touchWireStart.y} listening={false}>
                <Circle
                  radius={15}
                  fill="#84cc16"
                  opacity={0.4}
                  stroke="#65a30d"
                  strokeWidth={2}
                  scaleX={touchWireStart ? touchPulseScale : 1.0}
                  scaleY={touchWireStart ? touchPulseScale : 1.0}
                  listening={false}
                />
                <Circle
                  radius={4}
                  fill="#65a30d"
                  listening={false}
                />
              </Group>
            )}

            {/* Components */}
            {components.map(comp => renderComponent(comp, false))}

            {/* Floating action menu for selected component */}
            {renderActionMenu()}
            
            {useSchematicStore.getState().probes.map(probe => {
                if (probe.type === 'Current') {
                  return <CurrentProbe key={probe.id} id={probe.id} position={probe.position} />;
                } else if (probe.type === 'Digital') {
                  return <DigitalProbe key={probe.id} id={probe.id} position={probe.position} />;
                } else {
                  return <VoltageProbe key={probe.id} id={probe.id} position={probe.position} />;
                }
              })}

            {/* Pending Component Preview */}
            {pendingComponent && mousePos && (
              renderComponent({
                id: 'preview',
                type: pendingComponent.type,
                position: mousePos,
                value: pendingComponent.value,
                rotation: 0
              }, true)
            )}
          </Layer>
        </Stage>
        )}

        {components.length === 0 && !pendingComponent && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 15,
              background: 'rgba(15, 23, 42, 0.88)',
              color: '#f8fafc',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              borderRadius: 14,
              padding: '18px 22px',
              maxWidth: 340,
              width: 'calc(100% - 32px)',
              textAlign: 'center',
              boxShadow: '0 14px 30px rgba(0,0,0,0.28)',
              backdropFilter: 'blur(8px)',
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Start Building Your Circuit</div>
            <p style={{ margin: '0 0 14px', fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.5 }}>
              Pick components from the left palette or open a ready-to-simulate SPICE starter.
            </p>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-examples'))}
              style={{
                background: '#16a34a',
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span style={{ pointerEvents: 'none' }}>Browse Circuit Examples →</span>
            </button>
          </div>
        )}

        {/* Floating Flow Button */}
        {(() => {
          const hasSimData = Boolean(simulationBuffer && simulationBuffer.length > 0);
          return (
            <div className="floating-flow-btn">
              <button
                type="button"
                data-flow-active={isFlowMode ? 'true' : 'false'}
                onClick={() => {
                  if (!hasSimData) {
                    const state = useSchematicStore.getState();
                    if (state.components.length === 0) {
                      window.dispatchEvent(new CustomEvent('nodesim-toast', {
                        detail: { message: 'Add components first, then enable Flow.', type: 'warning' },
                      }));
                      return;
                    }
                    setIsFlowMode(true);
                    if (state.isSimulating) {
                      window.dispatchEvent(new CustomEvent('nodesim-toast', {
                        detail: { message: 'Simulation in progress — current flow will appear when ready.', type: 'success' },
                      }));
                      return;
                    }
                    window.dispatchEvent(new CustomEvent('nodesim-toast', {
                      detail: { message: 'Simulating circuit with animated current flow...', type: 'success' },
                    }));
                    void state.runSimulation();
                    return;
                  }
                  setIsFlowMode(prev => {
                    const next = !prev;
                    window.dispatchEvent(new CustomEvent('nodesim-toast', {
                      detail: {
                        message: next ? 'Animated current flow ON — particles show current direction.' : 'Animated current flow OFF.',
                        type: 'success',
                      },
                    }));
                    return next;
                  });
                }}
                aria-pressed={isFlowMode}
                title={
                  !hasSimData
                    ? 'Run simulation & show animated current flow'
                    : isFlowMode
                      ? 'Stop current flow animation'
                      : 'Show animated current flow (Falstad-style)'
                }
                style={{
                  background: isFlowMode ? '#dcfce7' : '#ffffff',
                  color: isFlowMode ? '#16a34a' : '#334155',
                  border: `1px solid ${isFlowMode ? '#16a34a' : '#d1d5db'}`,
                  borderRadius: 8,
                  padding: '6px 11px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <circle cx="5" cy="12" r="2.5"/>
                  <circle cx="12" cy="12" r="2.5" opacity="0.6"/>
                  <circle cx="19" cy="12" r="2.5" opacity="0.3"/>
                  <path d="M7.5 12 H9.5 M14.5 12 H16.5" stroke="currentColor" strokeWidth="1.5"/>
                </svg>
                <span style={{ pointerEvents: 'none' }}>{isFlowMode ? '⚡ Flow: ON' : '⚡ Flow'}</span>
              </button>
            </div>
          );
        })()}

        {isFlowMode && (
          <CurrentFlowOverlay
            isActive={isFlowMode}
            canvasOffset={stagePos}
            canvasScale={scale}
            svgWidth={dimensions.width}
            svgHeight={dimensions.height}
          />
        )}

        {/* Mobile Tap-to-Place Guidance Banner */}
        {pendingComponent && (
          <div
            style={{
              position: 'absolute',
              top: 10,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 95,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'rgba(15, 23, 42, 0.92)',
              color: '#f8fafc',
              border: '1px solid rgba(34, 197, 94, 0.45)',
              borderRadius: 999,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              maxWidth: 'calc(100% - 24px)',
              whiteSpace: 'nowrap',
            }}
          >
            <span>Tap canvas to place {pendingComponent.value || pendingComponent.type}</span>
            <button
              type="button"
              onClick={() => setPendingComponent(null)}
              aria-label="Cancel component placement"
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#cbd5e1',
                borderRadius: 999,
                padding: '2px 8px',
                cursor: 'pointer',
                pointerEvents: 'auto',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* Active Wire Mode Guidance Banner (W to toggle, Esc to exit) */}
        {isWireMode && !pendingComponent && !touchWireStart && (
          <div
            role="status"
            style={{
              position: 'absolute',
              top: 10,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 95,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'rgba(15, 23, 42, 0.9)',
              color: '#f8fafc',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              borderRadius: 999,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 500,
              boxShadow: '0 4px 16px rgba(0,0,0,0.28)',
              whiteSpace: 'nowrap',
            }}
          >
            <span>Wire Mode — Click pins or grid to draw · Space flips elbow</span>
            <button
              type="button"
              onClick={() => setWireMode(false)}
              aria-label="Exit wire mode"
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#cbd5e1',
                borderRadius: 999,
                padding: '2px 8px',
                cursor: 'pointer',
                pointerEvents: 'auto',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              Exit (W)
            </button>
          </div>
        )}

        {/* Mobile Component Context Menu */}
        {(() => {
          let compId = null;
          if (selectedComponentIds.length === 1) {
            compId = selectedComponentIds[0];
          } else if (selectedComponentId && selectedComponentIds.length === 0) {
            compId = selectedComponentId;
          }
          
          if (!compId || pendingComponent || wirePoints || touchWireStart || editingComponentId === compId) return null;

          const comp = components.find(c => c.id === compId);
          if (!comp) return null;

          const rawX = comp.position.x * scale + stagePos.x;
          const rawY = comp.position.y * scale + stagePos.y - (40 * scale) - 20;
          const screenX = dimensions.width > 0 ? Math.min(Math.max(rawX, 68), dimensions.width - 68) : rawX;
          const screenY = dimensions.height > 0 ? Math.min(Math.max(rawY, 54), dimensions.height - 72) : rawY;

          return (
            <div
              role="toolbar"
              aria-label={`Actions for ${comp.id}`}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                left: screenX,
                top: screenY,
                transform: 'translate(-50%, -100%)',
                background: '#1f2937',
                color: '#f9fafb',
                borderRadius: '8px',
                padding: '3px',
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                zIndex: 1000,
                pointerEvents: 'auto'
              }}
            >
              {comp.type !== 'Ground' && comp.type !== 'TextAnnotation' && (
                <>
                  <button
                    type="button"
                    translate="no"
                    aria-label="Quick edit value"
                    title="Quick edit value"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingComponentId(comp.id);
                    }}
                    style={{
                      background: 'rgba(22, 163, 74, 0.22)',
                      border: '1px solid rgba(74, 222, 128, 0.4)',
                      color: '#86efac',
                      cursor: 'pointer',
                      padding: '6px 9px',
                      minHeight: '32px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      borderRadius: '5px',
                      fontSize: '12px',
                      fontWeight: 700,
                      fontFamily: 'monospace',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>{comp.value || comp.id}</span>
                    <span aria-hidden="true">✎</span>
                  </button>
                  <div style={{ width: '1px', height: '18px', background: '#374151', margin: '0 2px', pointerEvents: 'none' }} aria-hidden="true"></div>
                </>
              )}
              <button
                type="button"
                aria-label="Inspect or edit component properties"
                onClick={(e) => {
                  e.stopPropagation();
                  const state = useSchematicStore.getState();
                  const alreadyOpenProps = state.isConfigOpen && state.configActiveTab === 'properties';
                  state.setConfigActiveTab('properties');
                  setIsConfigOpen(true);
                  if (alreadyOpenProps) {
                    window.dispatchEvent(new CustomEvent('nodesim-toast', {
                      detail: { message: `Editing ${comp.id} properties in the inspector panel.`, type: 'success' },
                    }));
                  }
                  if (typeof window !== 'undefined') {
                    window.requestAnimationFrame(() => {
                      const panel = document.querySelector<HTMLElement>('.right-panel-wrapper');
                      panel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      const firstField = panel?.querySelector<HTMLElement>('input, select, button');
                      firstField?.focus({ preventScroll: true });
                    });
                  }
                }}
                style={{
                  background: 'transparent', border: 'none', color: '#93c5fd',
                  cursor: 'pointer', padding: '8px', minWidth: '34px', minHeight: '34px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '4px'
                }}
                title="Edit Properties"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" />
                  <line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" />
                  <line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />
                </svg>
              </button>
              <div style={{ width: '1px', height: '18px', background: '#374151', margin: '0 2px', pointerEvents: 'none' }} aria-hidden="true"></div>
              <button
                type="button"
                aria-label="Rotate component 90 degrees"
                onClick={(e) => {
                  e.stopPropagation();
                  const cur = comp.rotation || 0;
                  updateComponentRotation(comp.id, (cur + 90) % 360);
                }}
                style={{
                  background: 'transparent', border: 'none', color: 'inherit',
                  cursor: 'pointer', padding: '8px', minWidth: '34px', minHeight: '34px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '4px'
                }}
                title="Rotate"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 2v6h-6"></path>
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                </svg>
              </button>
              <div style={{ width: '1px', height: '18px', background: '#374151', margin: '0 2px', pointerEvents: 'none' }} aria-hidden="true"></div>
              <button
                type="button"
                aria-label="Delete component"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteComponent(comp.id);
                  clearSelection();
                }}
                style={{
                  background: 'transparent', border: 'none', color: '#f87171',
                  cursor: 'pointer', padding: '8px', minWidth: '34px', minHeight: '34px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '4px'
                }}
                title="Delete"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            </div>
          );
        })()}

        {/* Component right-click context menu */}
        {compContextMenu && (() => {
          const targetComp = components.find((c) => c.id === compContextMenu.compId);
          if (!targetComp) return null;
          const sweepable = isSweepableComponent(targetComp);
          return (
            <div
              role="menu"
              tabIndex={0}
              aria-label="Component context menu"
              style={{
                position: 'absolute',
                left: compContextMenu.x,
                top: compContextMenu.y,
                background: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: 8,
                boxShadow: '0 8px 24px rgba(0,0,0,0.16)',
                zIndex: 1000,
                minWidth: 195,
                overflow: 'hidden',
              }}
              onMouseLeave={() => setCompContextMenu(null)}
            >
              <div style={{ padding: '6px 0', fontSize: 13 }}>
                <div style={{ padding: '4px 14px 6px', fontSize: 11, fontWeight: 700, color: '#64748b', borderBottom: '1px solid #f1f5f9' }}>
                  {targetComp.id} ({targetComp.type})
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedComponent(targetComp.id);
                    setIsConfigOpen(true);
                    setCompContextMenu(null);
                  }}
                  style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#1e293b', fontWeight: 500 }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f3f4f6')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  Edit Properties
                </button>
                {sweepable && (
                  <button
                    type="button"
                    onClick={() => {
                      useSchematicStore.getState().openParametricSweepForComponent(targetComp.id);
                      setCompContextMenu(null);
                    }}
                    style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#0284c7', fontWeight: 700 }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f9ff')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                  >
                    Parametric Sweep (.step)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    updateComponentRotation(targetComp.id, ((targetComp.rotation || 0) + 90) % 360);
                    setCompContextMenu(null);
                  }}
                  style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#374151' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f3f4f6')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  Rotate 90° (R)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    copyComponent(targetComp.id);
                    setCompContextMenu(null);
                  }}
                  style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#374151' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f3f4f6')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteComponent(targetComp.id);
                    clearSelection();
                    setCompContextMenu(null);
                  }}
                  style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontWeight: 600 }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fef2f2')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })()}

        {/* Wire right-click context menu */}
        {wireContextMenu && (
          <div
            style={{
              position: 'absolute',
              left: wireContextMenu.x,
              top: wireContextMenu.y,
              background: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
              zIndex: 1000,
              minWidth: 160,
              overflow: 'hidden',
            }}
            onMouseLeave={() => setWireContextMenu(null)}
          >
            <div style={{ padding: '6px 0', fontSize: 13 }}>
              <button
                onClick={() => {
                  useSchematicStore.getState().deleteWire(wireContextMenu.wireId);
                  setWireContextMenu(null);
                }}
                style={{
                  width: '100%', textAlign: 'left', padding: '8px 14px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: '#dc2626', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8,
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#fef2f2')}
                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                </svg>
                Delete Wire
              </button>
              <button
                onClick={() => {
                  useSchematicStore.getState().setSelectedWire(wireContextMenu.wireId);
                  setWireContextMenu(null);
                }}
                style={{
                  width: '100%', textAlign: 'left', padding: '8px 14px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: '#374151', display: 'flex', alignItems: 'center', gap: 8,
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#f3f4f6')}
                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                </svg>
                Select Wire
              </button>
            </div>
          </div>
        )}

        {/* DC Operating Point Hover Tooltip */}
        {hoveredWireInfo && ((simulationBuffer && simulationBuffer.length > 0) || (opData && opData.length > 0)) && (
          <div style={{
            position: 'absolute',
            left: hoveredWireInfo.x + 12,
            top: hoveredWireInfo.y - 20,
            background: '#1e293b',
            color: '#38bdf8',
            border: '1px solid #38bdf8',
            borderRadius: 6,
            padding: '4px 10px',
            fontSize: 12,
            fontFamily: 'monospace',
            pointerEvents: 'none',
            zIndex: 1000,
            whiteSpace: 'nowrap',
            boxShadow: '0 2px 8px rgba(0,0,0,0.5)'
          }}>
            {hoveredWireInfo.voltage >= 0 ? '+' : ''}{hoveredWireInfo.voltage.toFixed(3)} V
          </div>
        )}

        {/* Inline Value Quick-Edit Popover (EveryCircuit / Falstad tactile workflow) */}
        {editingComponentId && selectedComponentId === editingComponentId && (() => {
          const quickComp = components.find((c) => c.id === editingComponentId);
          if (!quickComp) return null;
          return (
            <InlineQuickEditor
              key={quickComp.id}
              component={quickComp}
              stagePos={stagePos}
              scale={scale}
              viewport={dimensions}
              onCommitValue={(compId, nextVal) => updateComponentValue(compId, nextVal)}
              onOpenInspector={(compId) => {
                setSelectedComponent(compId);
                setEditingComponentId(null);
                setIsConfigOpen(true);
              }}
              onClose={() => setEditingComponentId(null)}
            />
          );
        })()}
      </div>
    );
  }

