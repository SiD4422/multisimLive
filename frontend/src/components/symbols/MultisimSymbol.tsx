import { useEffect, useState } from 'react';
import type Konva from 'konva';
import { Group, Path, Circle, Line, Text, Rect } from 'react-konva';
import type { SchematicComponent } from '../../store/useSchematicStore';
import { useSchematicStore } from '../../store/useSchematicStore';
import { InteractiveSlider } from './InteractiveSlider';
import { standardICLibrary } from '../../data/components';
import { createEmptySymbolGeometry, formatRefDes, type SymbolPrimitiveGeometry } from './symbolGeometryTypes';
import { buildCoreSymbolGeometry } from './geometry/coreSymbols';
import { formatMosfet4DisplayValue, isFourTerminalMosfetType } from '../../data/ptmModels';
import {
  getCachedExtendedSymbolBuilder,
  loadExtendedSymbolBuilder,
  subscribeExtendedSymbols,
} from './geometry/extendedSymbolLoader';

// Module-level debounce timers keyed by component id for interactive slider updates
const sliderDebounceTimers = new Map<string, ReturnType<typeof setTimeout>>();

function triggerDebouncedSliderSim(componentId: string) {
  const existing = sliderDebounceTimers.get(componentId);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(() => {
    useSchematicStore.getState().runSimulation(true);
    sliderDebounceTimers.delete(componentId);
  }, 150);
  sliderDebounceTimers.set(componentId, timer);
}

interface MultisimSymbolProps {
  component: SchematicComponent;
  selected?: boolean;
  onSelect?: () => void;
  onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragStart?: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onNodeClick: (e: Konva.KonvaEventObject<MouseEvent | PointerEvent>, pos: { x: number; y: number }) => void;
  updateComponentValue?: (id: string, value: string) => void;
}

function buildFallbackSymbolGeometry(type: string, id: string): SymbolPrimitiveGeometry {
  const geom = createEmptySymbolGeometry();
  const libDef = standardICLibrary.find((c) => c.id === type);
  if (libDef && libDef.pins && libDef.pins.length > 0) {
    geom.rects.push({ x: -15, y: -25, width: 60, height: 50, fill: '#ffffff' });
    geom.texts.push({ text: formatRefDes(id, type), x: 2, y: -4, size: 8, fill: '#334155' });
    geom.pins = libDef.pins.map((p) => ({ x: p.x, y: p.y }));
  } else {
    geom.paths.push({ data: 'M 0 0 L 15 0 M 15 -10 L 45 -10 L 45 10 L 15 10 Z M 45 0 L 60 0', fill: '#fff' });
    geom.pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  return geom;
}

export default function MultisimSymbol({
  component,
  selected,
  onSelect,
  onDragMove,
  onDragEnd,
  onDragStart,
  onNodeClick,
  updateComponentValue,
}: MultisimSymbolProps) {
  const highlightedComponentIds = useSchematicStore((s) => s.highlightedComponentIds);
  const isHighlighted = highlightedComponentIds.includes(component.id);
  const strokeColor = selected ? '#3b82f6' : '#000000';
  const type = component.type;

  const [, setExtendedVersion] = useState(0);
  const symbolComponent = type === 'IC74HC164' ? { ...component, type: 'ic_74hc164' } : component;
  const coreGeom = buildCoreSymbolGeometry(symbolComponent, strokeColor);
  const cachedExtended = coreGeom ? null : getCachedExtendedSymbolBuilder();
  const needsExtendedLoad = coreGeom === null && cachedExtended === null;

  useEffect(() => {
    if (!needsExtendedLoad) return;
    const unsubscribe = subscribeExtendedSymbols(() => {
      setExtendedVersion((v) => v + 1);
    });
    void loadExtendedSymbolBuilder();
    return unsubscribe;
  }, [needsExtendedLoad]);

  const geom: SymbolPrimitiveGeometry =
    coreGeom ??
    cachedExtended?.(symbolComponent, strokeColor) ??
    buildFallbackSymbolGeometry(symbolComponent.type, component.id);

  const { paths, circles, rects, lines, texts, labelOffset, valueOffset } = geom;
  let { pins } = geom;

  // Fallback: ensure pins match standardICLibrary length whenever present
  const libDef = standardICLibrary.find((c) => c.id === symbolComponent.type);
  if (libDef && libDef.pins && libDef.pins.length > 0) {
    if (pins.length === 0 || pins.length !== libDef.pins.length) {
      pins = libDef.pins.map((p) => ({ x: p.x, y: p.y }));
    }
  }

  return (
    <Group
      x={component.position.x}
      y={component.position.y}
      draggable
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onPointerDown={(e) => {
        if (type === 'switch_spst') {
          e.cancelBubble = true;
          const isClosed = component.props?.closed === true;
          useSchematicStore.getState().updateComponentProp(component.id, 'closed', !isClosed);
          setTimeout(() => {
            const state = useSchematicStore.getState();
            if ((state.simulationBuffer && state.simulationBuffer.length > 0) || (state.simulationData && state.simulationData.length > 0)) {
              state.runSimulation(true);
            }
          }, 50);
          return;
        }
        if (type === 'SwitchSPST' || type === 'PushButton' || type === 'DigitalSwitch' || type === 'SPDTSwitch') {
          e.cancelBubble = true;
          let newVal: string;
          let closedProp: boolean | undefined;
          if (type === 'DigitalSwitch') {
            newVal = component.value === '1' ? '0' : '1';
          } else if (type === 'SPDTSwitch') {
            const nextNC = component.value !== 'NC';
            newVal = nextNC ? 'NC' : 'NO';
            closedProp = nextNC;
          } else if (type === 'PushButton') {
            const nextClosed = component.value !== 'Closed';
            newVal = nextClosed ? 'Closed' : 'Open';
            closedProp = nextClosed;
          } else {
            const nextClosed = component.value === 'Open';
            newVal = nextClosed ? 'Closed' : 'Open';
            closedProp = nextClosed;
          }
          if (updateComponentValue) updateComponentValue(component.id, newVal);
          if (closedProp !== undefined) {
            useSchematicStore.getState().updateComponentProp(component.id, 'closed', closedProp);
          }
          setTimeout(() => useSchematicStore.getState().runSimulation(true), 50);
          return;
        }
        if (onSelect) onSelect();
      }}
    >
      {/* Rotated Component Graphics */}
      <Group rotation={component.rotation || 0}>
        <Group scaleX={1.5} scaleY={1.5}>
          {/* Invisible expanded hit area for easy selection */}
          <Path data="M -30 -25 L 70 -25 L 70 25 L -30 25 Z" fill="transparent" />
          {/* AI Debugger: amber highlight ring — pulses when component is flagged */}
          {isHighlighted && (
            <Rect
              x={-14} y={-24} width={88} height={48}
              stroke="#f59e0b" strokeWidth={2.5} fill="rgba(245,158,11,0.08)"
              cornerRadius={8} listening={false}
              opacity={0.9}
            />
          )}

          {rects.map((r, i) => (
            <Rect
              key={`r${i}`}
              x={r.x}
              y={r.y}
              width={r.width}
              height={r.height}
              stroke={r.stroke || strokeColor}
              strokeWidth={r.strokeWidth || 2}
              fill={r.fill || 'transparent'}
              cornerRadius={r.cornerRadius || 0}
            />
          ))}

          {circles.map((c, i) => (
            <Circle key={`c${i}`} x={c.x} y={c.y} radius={c.r} stroke={strokeColor} strokeWidth={2} fill={c.fill || 'transparent'} />
          ))}

          {lines.map((l, i) => (
            <Line key={`l${i}`} points={l.points} stroke={strokeColor} strokeWidth={2} lineCap="round" lineJoin="round" />
          ))}

          {paths.map((p, i) => (
            <Path key={`p${i}`} data={p.data} stroke={strokeColor} strokeWidth={2} fill={p.fill || 'transparent'} lineCap="round" lineJoin="round" />
          ))}

          {texts.map((t, i) => (
            <Text key={`t${i}`} text={t.text} x={t.x} y={t.y} fontSize={t.size || 10} fontFamily="monospace" fill={t.fill || '#666'} />
          ))}
        </Group>

        {/* Interaction nodes (Terminals) */}
        {pins.map((pin, i) => {
          const scaledX = pin.x * 1.5;
          const scaledY = pin.y * 1.5;
          const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
          const handlePinHit = (e: Konva.KonvaEventObject<PointerEvent>) => {
            e.cancelBubble = true;
            const rad = (component.rotation || 0) * Math.PI / 180;
            const rotX = scaledX * Math.cos(rad) - scaledY * Math.sin(rad);
            const rotY = scaledX * Math.sin(rad) + scaledY * Math.cos(rad);
            onNodeClick(e, { x: component.position.x + rotX, y: component.position.y + rotY });
          };

          return (
            <Circle
              key={`pin${i}`}
              x={scaledX} y={scaledY} radius={5} fill="#fff" stroke={strokeColor} strokeWidth={2} hitStrokeWidth={isTouch ? 56 : 15}
              onPointerDown={handlePinHit}
              onMouseDown={(e) => { e.cancelBubble = true; }}
              onMouseEnter={(e) => { e.target.getStage()!.container().style.cursor = 'crosshair'; (e.target as Konva.Circle).fill('#e5e7eb'); }}
              onMouseLeave={(e) => { e.target.getStage()!.container().style.cursor = 'default'; (e.target as Konva.Circle).fill('#fff'); }}
            />
          );
        })}

        {/* Labels — counter-rotated with readable background pills */}
        {(() => {
          const rot = component.rotation || 0;
          const idLocalX = labelOffset.x * 1.5;
          const idLocalY = labelOffset.y * 1.5;
          const valLocalX = valueOffset.x * 1.5;
          const valLocalY = valueOffset.y * 1.5;
          const refDes = component.label || formatRefDes(component.id, type);
          const valText = isFourTerminalMosfetType(type)
            ? formatMosfet4DisplayValue(component)
            : (component.value || '');

          const simBuffer = useSchematicStore.getState().simulationBuffer;
          let ledGlowColor: string | null = null;
          if (type === 'LED' && simBuffer && simBuffer.length > 0) {
            const ledCurrentKey = Object.keys(simBuffer[0]).find((k) =>
              k.toLowerCase().includes(`d_${component.id.toLowerCase()}`),
            );
            if (ledCurrentKey) {
              const avgCurrent = simBuffer.reduce((sum, row) => sum + Math.abs(row[ledCurrentKey] || 0), 0) / simBuffer.length;
              if (avgCurrent > 0.005) {
                const v = valText.toLowerCase();
                if (v.includes('red')) ledGlowColor = '#ff2222';
                else if (v.includes('green')) ledGlowColor = '#22ff44';
                else if (v.includes('blue')) ledGlowColor = '#2244ff';
                else if (v.includes('yellow') || v.includes('amber')) ledGlowColor = '#ffcc00';
                else if (v.includes('white')) ledGlowColor = '#ffffff';
                else ledGlowColor = '#ff4400';
              }
            }
          }

          let overloaded = false;
          if ((type === 'Resistor' || type === 'Fuse' || type === 'Load') && simBuffer && simBuffer.length > 0) {
            const rStr = (component.value || '1k').replace(/Meg/gi, 'e6').replace(/k/gi, 'e3').replace(/m/gi, 'e-3');
            const R = parseFloat(rStr) || 1000;
            const compId = component.id.toLowerCase();
            const vKeys = Object.keys(simBuffer[0]).filter((k) => k.startsWith('v(') && k.toLowerCase().includes(compId));
            if (vKeys.length > 0) {
              const avgV = simBuffer.reduce((s, row) => s + Math.abs(row[vKeys[0]] || 0), 0) / simBuffer.length;
              if ((avgV * avgV) / R > 0.25) overloaded = true;
            }
          }

          let relayActive = false;
          if (type === 'Relay' && simBuffer && simBuffer.length > 0) {
            const compIdLow = component.id.toLowerCase();
            const coilKey = Object.keys(simBuffer[0]).find((k) => {
              const kl = k.toLowerCase();
              return (
                kl.includes(`k_${compIdLow}`) ||
                kl.includes(`i(v_${compIdLow}`) ||
                kl.includes(`v_${compIdLow}_sense#branch`)
              );
            });
            if (coilKey) {
              const avgI = simBuffer.reduce((s, row) => s + Math.abs(row[coilKey] || 0), 0) / simBuffer.length;
              if (avgI > 0.01) relayActive = true;
            }
          }

          let segmentVoltages: boolean[] = [false, false, false, false, false, false, false];
          if (type === 'SevenSegment' && simBuffer && simBuffer.length > 0) {
            const lastRow = simBuffer[simBuffer.length - 1];
            const compIdLow = component.id.toLowerCase();
            segmentVoltages = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((seg) => {
              const nodeKey = Object.keys(lastRow).find((k) =>
                k.toLowerCase().includes(`seg_${compIdLow}_${seg}`) ||
                k.toLowerCase().includes(`v(seg_${compIdLow}_${seg})`),
              );
              if (nodeKey) return (lastRow[nodeKey] || 0) > 1.5;
              const pinKey = Object.keys(lastRow).find((k) => k.toLowerCase().includes(compIdLow) && k.toLowerCase().includes(seg));
              return pinKey ? (lastRow[pinKey] || 0) > 2.5 : false;
            });
          }

          return (
            <>
              {ledGlowColor && (
                <Circle
                  x={45} y={0} radius={22} fill={ledGlowColor} opacity={0.35}
                  shadowColor={ledGlowColor} shadowBlur={20} shadowOpacity={0.9} listening={false}
                />
              )}

              {type === 'SevenSegment' && (
                <Group scaleX={1.5} scaleY={1.5}>
                  <Rect x={0} y={-55} width={60} height={110} fill="#111" cornerRadius={4} />
                  <Rect x={8} y={-50} width={22} height={6} fill={segmentVoltages[0] ? '#ff3300' : '#330000'} cornerRadius={2} />
                  <Rect x={32} y={-48} width={6} height={22} fill={segmentVoltages[1] ? '#ff3300' : '#330000'} cornerRadius={2} />
                  <Rect x={32} y={-2} width={6} height={22} fill={segmentVoltages[2] ? '#ff3300' : '#330000'} cornerRadius={2} />
                  <Rect x={8} y={24} width={22} height={6} fill={segmentVoltages[3] ? '#ff3300' : '#330000'} cornerRadius={2} />
                  <Rect x={2} y={-2} width={6} height={22} fill={segmentVoltages[4] ? '#ff3300' : '#330000'} cornerRadius={2} />
                  <Rect x={2} y={-48} width={6} height={22} fill={segmentVoltages[5] ? '#ff3300' : '#330000'} cornerRadius={2} />
                  <Rect x={8} y={-4} width={22} height={6} fill={segmentVoltages[6] ? '#ff3300' : '#330000'} cornerRadius={2} />
                  <Rect x={42} y={24} width={6} height={6} fill="#330000" cornerRadius={2} />
                </Group>
              )}

              {overloaded && (
                <>
                  <Circle
                    x={30} y={0} radius={20} fill="#ff4400" opacity={0.22}
                    shadowColor="#ff4400" shadowBlur={18} shadowOpacity={0.8} listening={false}
                  />
                  <Group x={48} y={-18} listening={false}>
                    <Circle radius={9} fill="#ef4444" />
                    <Text text="!" x={-3} y={-7} fontSize={13} fontStyle="bold" fill="#fff" />
                  </Group>
                </>
              )}

              {relayActive && (
                <Group x={30} y={-22} listening={false}>
                  <Rect x={-14} y={-8} width={28} height={14} fill="#10b981" cornerRadius={4} opacity={0.9} />
                  <Text text="ON" x={-10} y={-6} fontSize={11} fontStyle="bold" fill="#fff" fontFamily="Inter, sans-serif" />
                </Group>
              )}

              {component.id !== 'preview' && type !== 'NetLabel' && (
                <Group x={idLocalX} y={idLocalY} rotation={-rot}>
                  <Rect
                    x={-(refDes.length * 8 + 6) / 2} y={-12}
                    width={refDes.length * 8 + 6} height={16}
                    fill="rgba(255,255,255,0.82)" cornerRadius={3} listening={false}
                  />
                  <Text
                    text={refDes} x={-(refDes.length * 8) / 2} y={-11}
                    fontSize={13} fontFamily="Inter, Arial, sans-serif" fill="#1a1a2e" fontStyle="bold" align="center"
                  />
                </Group>
              )}

              {valText.length > 0 && type !== 'NetLabel' && (
                <Group x={valLocalX} y={valLocalY} rotation={-rot}>
                  <Rect
                    x={-(valText.length * 7 + 6) / 2} y={-11}
                    width={valText.length * 7 + 6} height={15}
                    fill="rgba(255,255,255,0.78)" cornerRadius={3} listening={false}
                  />
                  <Text
                    text={valText} x={-(valText.length * 7) / 2} y={-10}
                    fontSize={12} fontFamily="Inter, Arial, sans-serif" fill="#555" align="center"
                  />
                </Group>
              )}
            </>
          );
        })()}

        {type === 'Potentiometer' && (
          <Group rotation={-(component.rotation || 0)} x={-45} y={-65}>
            <InteractiveSlider
              min={100}
              max={parseFloat((component.value || '10k').replace('k', '000').replace('M', '000000').replace('m', '0.001')) || 10000}
              value={(() => {
                const v = component.value || '10k';
                if (v.endsWith('M')) return parseFloat(v) * 1e6;
                if (v.endsWith('k')) return parseFloat(v) * 1e3;
                if (v.endsWith('m')) return parseFloat(v) * 1e-3;
                return parseFloat(v) || 10000;
              })()}
              width={100}
              onChange={(newVal) => {
                const display = newVal >= 1e6
                  ? `${(newVal / 1e6).toPrecision(3)}Meg`
                  : newVal >= 1e3
                    ? `${(newVal / 1e3).toPrecision(3)}k`
                    : `${newVal.toPrecision(3)}`;
                useSchematicStore.getState().updateComponentValue(component.id, display);
                triggerDebouncedSliderSim(component.id);
              }}
              onChangeEnd={(newVal) => {
                const display = newVal >= 1e6
                  ? `${(newVal / 1e6).toPrecision(3)}Meg`
                  : newVal >= 1e3
                    ? `${(newVal / 1e3).toPrecision(3)}k`
                    : `${newVal.toPrecision(3)}`;
                useSchematicStore.getState().updateComponentValue(component.id, display);
                const existing = sliderDebounceTimers.get(component.id);
                if (existing) clearTimeout(existing);
                sliderDebounceTimers.delete(component.id);
                setTimeout(() => useSchematicStore.getState().runSimulation(true), 20);
              }}
            />
          </Group>
        )}
      </Group>
    </Group>
  );
}
