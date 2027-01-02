import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import type { NoiseSummary, SimulationData, SimulationRow, SweepMetadata } from '../utils/spiceTypes';
import { formatRmsNoiseVoltage } from '../utils/noiseAnalysis';
import { useSchematicStore } from '../store/useSchematicStore';
import { useShallow } from 'zustand/react/shallow';
import { getSpiceNodeForPoint } from '../utils/netlister';
import { computeFFT } from '../utils/fftAnalyzer';
import { Activity, Download, Crosshair, Table2, BarChart2, Sparkles, ChevronDown, X, Plus } from 'lucide-react';
import { AiWaveformPanel } from './AiWaveformPanel';
import { toPng } from 'html-to-image';
import { generateCSV } from '../utils/csvExport';
import { evaluateMathExpression } from '../utils/evaluateMathExpression';
import { getGhostDataKey, mergeGhostTraces } from '../utils/ghostTraceMerge';
import { UPlotWaveformChart, type UPlotSeriesSpec } from './grapher/UPlotWaveformChart';
import { EmptyView, ErrorView, LoadingSpinner, MeasurementsPanel, OpPointView } from './grapher/MeasurementsPanel';
import {
  COLORS,
  OSC_COLORS,
  EXPR_COLORS,
  applyDigitalSnap,
  expandRenderTraces,
  filterAcProbedDbKeys,
  fmtNum,
  fmtSI,
  formatBufferRows,
  formatHz,
  formatTime,
  formatTraceName,
  getYAxisLabel,
  resolveProbeDisplayName,
} from './grapher/grapherUtils';

interface CursorChartHandlers {
  isCursorMode: boolean;
  cursorA: SimulationRow | null;
  cursorB: SimulationRow | null;
  hoverRow: SimulationRow | null;
  onChartClick?: (r: SimulationRow | null) => void;
  onChartMouseMove?: (r: SimulationRow | null) => void;
  onChartMouseLeave?: () => void;
}

function buildSweepAndGhostSeries({
  traces,
  sweepMeta,
  ghostTraces,
  colors,
  getLabel,
  mathExpressions,
  width,
  dash,
  ghostLabelSuffix = ' (prev)',
  ghostDash = [4, 4],
}: {
  traces: string[];
  sweepMeta?: SweepMetadata;
  ghostTraces: string[];
  colors: string[];
  getLabel: (trace: string) => string;
  mathExpressions?: { id: string; expr: string; color: string }[];
  width?: number;
  dash?: number[];
  ghostLabelSuffix?: string;
  ghostDash?: number[];
}): UPlotSeriesSpec[] {
  const list: UPlotSeriesSpec[] = [];

  if (!sweepMeta) {
    traces
      .filter((t) => ghostTraces.includes(t))
      .forEach((t, i) => {
        list.push({
          dataKey: getGhostDataKey(t),
          label: `${getLabel(t)}${ghostLabelSuffix}`,
          color: colors[i % colors.length],
          dash: ghostDash,
          opacity: 0.35,
          width: 1.75,
        });
      });
  }

  expandRenderTraces(traces, sweepMeta, colors, getLabel).forEach((item) => {
    list.push({
      dataKey: item.dataKey,
      label: item.name,
      color: item.color,
      width,
      dash,
    });
  });

  mathExpressions?.forEach((expr) => {
    list.push({
      dataKey: expr.id,
      label: expr.expr,
      color: expr.color,
      dash: [4, 2],
      width,
      removableExprId: expr.id,
    });
  });

  return list;
}

function FftPlot({
  simulationBuffer,
  traces,
  probeMap,
  isOscilloscope,
  isDigitalMode,
}: {
  simulationBuffer: SimulationData;
  traces: string[];
  probeMap: Record<string, string>;
  isOscilloscope: boolean;
  isDigitalMode?: boolean;
}) {
  const colors = isOscilloscope ? OSC_COLORS : COLORS;
  const bg = isOscilloscope ? '#001100' : '#fff';
  const textColor = isOscilloscope ? '#00ff00' : '#6b7280';

  const fftData = useMemo(() => {
    if (!simulationBuffer || simulationBuffer.length < 4 || traces.length === 0) return [];
    const times = simulationBuffer.map((r: SimulationRow) => r.time as number);
    const firstTrace = traces[0];
    const firstBins = computeFFT(times, simulationBuffer.map((r: SimulationRow) => (r[firstTrace] ?? 0) as number));
    if (firstBins.length === 0) return [];

    const allBins: SimulationRow[] = firstBins.map((bin) => ({ frequency: bin.frequency, [firstTrace]: bin.db }));
    traces.slice(1).forEach((trace) => {
      const bins = computeFFT(times, simulationBuffer.map((r: SimulationRow) => (r[trace] ?? 0) as number));
      bins.forEach((bin, i) => {
        if (allBins[i]) allBins[i][trace] = bin.db;
      });
    });
    return allBins;
  }, [simulationBuffer, traces]);

  if (fftData.length === 0) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: bg }}>
        <div style={{ textAlign: 'center', color: textColor, opacity: 0.5 }}>
          <BarChart2 size={40} style={{ margin: '0 auto 8px' }} />
          <p style={{ fontSize: 13 }}>Run a transient simulation to see FFT spectrum</p>
        </div>
      </div>
    );
  }

  const seriesList: UPlotSeriesSpec[] = traces.map((t, i) => ({
    dataKey: t,
    label: probeMap[t] || probeMap[t.toLowerCase()] || formatTraceName(t),
    color: colors[i % colors.length],
    width: isOscilloscope ? 2 : 1.5,
  }));

  return (
    <div style={{ position: 'absolute', inset: 0, background: bg, padding: 8, display: 'flex', flexDirection: 'column' }}>
      <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: textColor, marginBottom: 4, paddingLeft: 12 }}>
        Frequency Spectrum (dBV)
      </p>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <UPlotWaveformChart
          rows={fftData}
          xKey="frequency"
          xLabel="Frequency (Hz)"
          xTickFormatter={formatHz}
          xLog
          yLabel="Magnitude (dB)"
          yTickFormatter={fmtNum}
          yValueUnit=" dBV"
          seriesList={seriesList}
          isOscilloscope={isOscilloscope}
          isDigitalMode={isDigitalMode}
        />
      </div>
    </div>
  );
}

function BodePlot({
  data,
  traces,
  ghostTraces = [],
  sweepMeta,
  probeMap,
  isOscilloscope,
  isDigitalMode,
  ...cursorProps
}: {
  data: SimulationData;
  traces: string[];
  ghostTraces?: string[];
  sweepMeta?: SweepMetadata;
  probeMap: Record<string, string>;
  isOscilloscope: boolean;
  isDigitalMode?: boolean;
} & CursorChartHandlers) {
  const dbTraces = traces.filter((t) => t.endsWith('_db'));
  const phaseTraces = traces.filter((t) => t.endsWith('_phase'));
  const colors = isOscilloscope ? OSC_COLORS : COLORS;

  const getDisplayName = (name: string) => resolveProbeDisplayName(name, probeMap, false);

  const minus3DbLine = useMemo(() => {
    if (dbTraces.length === 0) return null;
    let peakDb = -Infinity;
    for (const row of data) {
      for (const t of dbTraces) {
        const v = row[t];
        if (typeof v === 'number' && Number.isFinite(v) && v > peakDb) {
          peakDb = v;
        }
      }
    }
    if (!Number.isFinite(peakDb)) return null;
    return { y: peakDb - 3, label: '-3dB', color: '#f59e0b' };
  }, [data, dbTraces]);

  const dbSeries = buildSweepAndGhostSeries({
    traces: dbTraces,
    sweepMeta,
    ghostTraces,
    colors,
    getLabel: getDisplayName,
    width: isOscilloscope ? 2.8 : 2,
  });

  const phaseSeries = buildSweepAndGhostSeries({
    traces: phaseTraces,
    sweepMeta,
    ghostTraces,
    colors,
    getLabel: (t) => `${getDisplayName(t)} phase`,
    width: isOscilloscope ? 2.8 : 2,
    dash: [5, 3],
    ghostLabelSuffix: ' phase (prev)',
    ghostDash: [3, 5],
  });

  return (
    <div style={{ position: 'absolute', inset: 0, background: isOscilloscope ? '#001100' : '#fff', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '4px 8px 0' }}>
        <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', paddingLeft: 10, color: isOscilloscope ? '#22c55e' : '#6b7280', margin: 0 }}>
          Magnitude (dB)
        </p>
        <div style={{ flex: 1, minHeight: 0 }}>
          <UPlotWaveformChart
            rows={data}
            xKey="frequency"
            xLabel="Frequency (Hz)"
            xTickFormatter={formatHz}
            xLog
            yLabel="Magnitude (dB)"
            yTickFormatter={fmtNum}
            yValueUnit=" dB"
            seriesList={dbSeries}
            isOscilloscope={isOscilloscope}
            isDigitalMode={isDigitalMode}
            hRefLine={minus3DbLine}
            {...cursorProps}
          />
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '4px 8px 4px', borderTop: isOscilloscope ? '1px solid #0f3314' : '1px solid #f1f5f9' }}>
        <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', paddingLeft: 10, color: isOscilloscope ? '#22c55e' : '#6b7280', margin: 0 }}>
          Phase (°)
        </p>
        <div style={{ flex: 1, minHeight: 0 }}>
          <UPlotWaveformChart
            rows={data}
            xKey="frequency"
            xLabel="Frequency (Hz)"
            xTickFormatter={formatHz}
            xLog
            yLabel="Phase (°)"
            yTickFormatter={fmtNum}
            yValueUnit="°"
            fixedYRange={[-180, 180]}
            seriesList={phaseSeries}
            isOscilloscope={isOscilloscope}
            isDigitalMode={isDigitalMode}
            {...cursorProps}
          />
        </div>
      </div>
    </div>
  );
}

function DcSweepPlot({
  data,
  traces,
  ghostTraces = [],
  sweepMeta,
  sweepKey,
  probeMap,
  isOscilloscope,
  isDigitalMode,
  mathExpressions,
  onRemoveExpression,
  ...cursorProps
}: {
  data: SimulationData;
  traces: string[];
  ghostTraces?: string[];
  sweepMeta?: SweepMetadata;
  sweepKey: string;
  probeMap: Record<string, string>;
  isOscilloscope: boolean;
  isDigitalMode?: boolean;
  mathExpressions?: { id: string; expr: string; color: string }[];
  onRemoveExpression?: (id: string) => void;
} & CursorChartHandlers) {
  const colors = isOscilloscope ? OSC_COLORS : COLORS;
  const seriesList = buildSweepAndGhostSeries({
    traces,
    sweepMeta,
    ghostTraces,
    colors,
    getLabel: (t) => probeMap[t] || probeMap[t.toLowerCase()] || formatTraceName(t),
    mathExpressions,
    width: isOscilloscope ? 2.8 : 2,
  });

  return (
    <div style={{ position: 'absolute', inset: 0, background: isOscilloscope ? '#001100' : '#fff', padding: 8, display: 'flex', flexDirection: 'column' }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: isOscilloscope ? '#00ff00' : '#374151', margin: '0 0 4px 8px' }}>DC Sweep Analysis</h3>
      <div style={{ flex: 1, minHeight: 0 }}>
        <UPlotWaveformChart
          rows={data}
          xKey={sweepKey}
          xLabel={`${sweepKey} (V)`}
          xTickFormatter={(v) => `${Number(v.toFixed(2))}V`}
          xValueFormatter={(v) => `${v.toFixed(3)}V`}
          yLabel={getYAxisLabel(traces)}
          yTickFormatter={fmtSI}
          seriesList={seriesList}
          isOscilloscope={isOscilloscope}
          isDigitalMode={isDigitalMode}
          onRemoveExpression={onRemoveExpression}
          {...cursorProps}
        />
      </div>
    </div>
  );
}

function TransientPlot({
  data,
  traces,
  ghostTraces = [],
  sweepMeta,
  probeMap,
  isOscilloscope,
  isDigitalMode,
  mathExpressions,
  onRemoveExpression,
  ...cursorProps
}: {
  data: SimulationData;
  traces: string[];
  ghostTraces?: string[];
  sweepMeta?: SweepMetadata;
  probeMap: Record<string, string>;
  isOscilloscope: boolean;
  isDigitalMode?: boolean;
  mathExpressions?: { id: string; expr: string; color: string }[];
  onRemoveExpression?: (id: string) => void;
} & CursorChartHandlers) {
  const colors = isOscilloscope ? OSC_COLORS : COLORS;
  const seriesList = buildSweepAndGhostSeries({
    traces,
    sweepMeta,
    ghostTraces,
    colors,
    getLabel: (t) => probeMap[t] || probeMap[t.toLowerCase()] || formatTraceName(t),
    mathExpressions,
    width: isOscilloscope ? 2.8 : 2,
  });

  return (
    <div style={{ position: 'absolute', inset: 0, background: isOscilloscope ? '#001100' : '#fff', padding: 8, display: 'flex', flexDirection: 'column' }}>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent('open-analysis-settings'))}
        title="Click to configure Transient stop time & step size"
        style={{
          alignSelf: 'flex-start',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: 'transparent',
          border: 'none',
          padding: '2px 8px',
          margin: '0 0 4px',
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 700,
          color: isOscilloscope ? '#00ff00' : '#374151',
          cursor: 'pointer',
        }}
      >
        Transient Analysis
        <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.65, pointerEvents: 'none' }}>· Configure</span>
      </button>
      {isOscilloscope && (
        <div style={{ position: 'absolute', top: 38, right: 24, color: '#39ff14', fontFamily: 'monospace', fontSize: 11, textAlign: 'right', pointerEvents: 'none', zIndex: 10, textShadow: '0 0 5px #39ff14' }}>
          <div>TEKTRONIX TBS1052B MODE</div>
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0 }}>
        <UPlotWaveformChart
          rows={data}
          xKey="time"
          xLabel="Time"
          xTickFormatter={formatTime}
          xValueFormatter={(v) => `${(v * 1000).toFixed(4)}ms`}
          yLabel={getYAxisLabel(traces)}
          yTickFormatter={fmtSI}
          seriesList={seriesList}
          isOscilloscope={isOscilloscope}
          isDigitalMode={isDigitalMode}
          onRemoveExpression={onRemoveExpression}
          {...cursorProps}
        />
      </div>
    </div>
  );
}

function NoisePlot({
  data,
  traces,
  noiseSummary,
  isOscilloscope,
  ...cursorProps
}: {
  data: SimulationData;
  traces: string[];
  noiseSummary?: NoiseSummary;
  isOscilloscope: boolean;
} & CursorChartHandlers) {
  const [useLogY, setUseLogY] = useState(true);
  const colors = isOscilloscope ? OSC_COLORS : COLORS;
  const textColor = isOscilloscope ? '#00ff00' : '#6b7280';

  const plotRows = useMemo(() => {
    if (!useLogY) return data;
    return data.filter((row) =>
      traces.every((t) => {
        const val = row[t];
        return val === undefined || (Number.isFinite(val) && val > 0);
      }),
    );
  }, [data, traces, useLogY]);

  const seriesList: UPlotSeriesSpec[] = traces.map((t, i) => ({
    dataKey: t,
    label: formatTraceName(t),
    color: colors[i % colors.length],
    width: isOscilloscope ? 2.8 : 2,
  }));

  return (
    <div style={{ position: 'absolute', inset: 0, background: isOscilloscope ? '#001100' : '#fff', padding: 8, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '0 8px 6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: 13, fontWeight: 700, color: isOscilloscope ? '#00ff00' : '#374151', margin: 0 }}>
            Noise Spectral Density
          </h3>
          {noiseSummary && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, fontFamily: 'monospace', color: isOscilloscope ? '#4ade80' : '#4b5563' }}>
              <span>
                V({noiseSummary.outputNode}) RMS: <strong style={{ color: '#7e22ce' }}>{formatRmsNoiseVoltage(noiseSummary.onoiseTotal)}</strong>
              </span>
              {noiseSummary.inoiseTotal > 0 && (
                <span>
                  Input-Referred ({noiseSummary.inputSource}): <strong>{formatRmsNoiseVoltage(noiseSummary.inoiseTotal)}</strong>
                </span>
              )}
            </div>
          )}
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: textColor, cursor: 'pointer' }}>
          <input type="checkbox" checked={useLogY} onChange={(e) => setUseLogY(e.target.checked)} />
          Log Y
        </label>
      </div>
      <div style={{ flex: 1, minHeight: 120 }}>
        <UPlotWaveformChart
          rows={plotRows}
          xKey="frequency"
          xLabel="Frequency (Hz)"
          xTickFormatter={formatHz}
          xLog
          yLabel="Noise (V/√Hz)"
          yTickFormatter={fmtSI}
          yLog={useLogY}
          seriesList={seriesList}
          isOscilloscope={isOscilloscope}
          onChartMouseLeave={cursorProps.onChartMouseLeave}
          isCursorMode={cursorProps.isCursorMode}
          cursorA={cursorProps.cursorA}
          cursorB={cursorProps.cursorB}
          hoverRow={cursorProps.hoverRow}
          onChartClick={cursorProps.onChartClick}
          onChartMouseMove={cursorProps.onChartMouseMove}
        />
      </div>
    </div>
  );
}

export default function Grapher() {
  const {
    simulationBuffer, previousSimulationBuffer, showPreviousTrace, setShowPreviousTrace, clearPreviousTrace,
    playbackTime, isSimulating, isLiveUpdating, simulationError,
    probes, components, wires, analysisMode, isPlaying, opData,
  } = useSchematicStore(useShallow((s) => ({
    simulationBuffer: s.simulationBuffer,
    previousSimulationBuffer: s.previousSimulationBuffer,
    showPreviousTrace: s.showPreviousTrace,
    setShowPreviousTrace: s.setShowPreviousTrace,
    clearPreviousTrace: s.clearPreviousTrace,
    playbackTime: s.playbackTime,
    isSimulating: s.isSimulating,
    isLiveUpdating: s.isLiveUpdating,
    simulationError: s.simulationError,
    probes: s.probes,
    components: s.components,
    wires: s.wires,
    analysisMode: s.analysisMode,
    isPlaying: s.isPlaying,
    opData: s.opData,
  })));

  const [isOscilloscope, setIsOscilloscope] = useState(false);
  const [isDigitalMode, setIsDigitalMode] = useState(false);
  const [isCursorMode, setIsCursorMode] = useState(false);
  const [showFft, setShowFft] = useState(false);
  const [cursorA, setCursorA] = useState<SimulationRow | null>(null);
  const [cursorB, setCursorB] = useState<SimulationRow | null>(null);
  const [hoverRow, setHoverRow] = useState<SimulationRow | null>(null);
  const [showDcBias, setShowDcBias] = useState(true);

  const [mathExpressions, setMathExpressions] = useState<{ id: string; expr: string; color: string }[]>([]);
  const [showExprInput, setShowExprInput] = useState(false);
  const [exprInput, setExprInput] = useState('');
  const [exprError, setExprError] = useState<string | null>(null);

  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const chartRef = useRef<HTMLDivElement>(null);
  const [prevSimulationBuffer, setPrevSimulationBuffer] = useState(simulationBuffer);
  if (simulationBuffer !== prevSimulationBuffer) {
    setPrevSimulationBuffer(simulationBuffer);
    setAiAnalysis(null);
    setAiLoading(false);
    setAiError(null);
    setShowAiPanel(false);
  }

  const handleChartClick = useCallback((r: SimulationRow | null) => {
    if (!r) return;
    if (!cursorA) {
      setCursorA(r);
    } else if (!cursorB) {
      setCursorB(r);
    } else {
      setCursorA(r);
      setCursorB(null);
    }
  }, [cursorA, cursorB]);

  const handleChartMouseMove = useCallback((r: SimulationRow | null) => setHoverRow(r), []);
  const handleChartMouseLeave = useCallback(() => setHoverRow(null), []);

  const { probeMap, probeAliases, probeTraceKeys } = useMemo(() => {
    const map: Record<string, string> = {};
    const aliases: { key: string; base: string }[] = [];
    const traceKeys: string[] = [];
    const nodeCount: Record<string, number> = {};

    probes.forEach((probe, idx) => {
      const name = probe.id || `${probe.type} Probe ${idx + 1}`;
      let base = '';
      if (probe.type === 'Voltage') {
        base = `v(${getSpiceNodeForPoint(probe.position, components, wires)})`;
      } else if (probe.type === 'Current') {
        base = `i(v_probe_${probe.id.toLowerCase()})`;
      }
      if (!base) return;
      const baseLower = base.toLowerCase();
      nodeCount[baseLower] = (nodeCount[baseLower] || 0) + 1;
      const count = nodeCount[baseLower];
      const key = count > 1 ? `${base}_${count}` : base;
      if (count > 1) aliases.push({ key, base });
      traceKeys.push(key);
      map[key] = name;
      map[key.toLowerCase()] = name;
      map[probe.id] = key;
    });

    return { probeMap: map, probeAliases: aliases, probeTraceKeys: traceKeys };
  }, [probes, components, wires]);

  const handleAddExpression = useCallback(() => {
    const trimmed = exprInput.trim();
    if (!trimmed) return;
    if (trimmed.length > 100) {
      setExprError('Expression must be 100 characters or less.');
      return;
    }
    if (!simulationBuffer || simulationBuffer.length === 0) {
      setExprError('Run a simulation first to evaluate expressions.');
      return;
    }
    let hasValid = false;
    for (let i = 0; i < Math.min(simulationBuffer.length, 10); i++) {
      const val = evaluateMathExpression(trimmed, simulationBuffer[i] as Record<string, number>, probeMap);
      if (val !== null && Number.isFinite(val)) {
        hasValid = true;
        break;
      }
    }
    if (!hasValid) {
      setExprError('Expression returned NaN — check probe names.');
      return;
    }
    setMathExpressions((prev) => [...prev, { id: `expr_${Date.now()}`, expr: trimmed, color: EXPR_COLORS[prev.length % EXPR_COLORS.length] }]);
    setExprInput('');
    setExprError(null);
    setShowExprInput(false);
  }, [exprInput, simulationBuffer, probeMap]);

  const handleRemoveExpression = useCallback((id: string) => {
    setMathExpressions((prev) => prev.filter((e) => e.id !== id));
  }, []);

  useEffect(() => {
    const handleExport = async (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (chartRef.current) {
        try {
          const dataUrl = await toPng(chartRef.current, { backgroundColor: '#0f172a', pixelRatio: 2, cacheBust: true });
          if (detail?.returnDataUrl) {
            window.dispatchEvent(new CustomEvent('graph-exported', { detail: { dataUrl } }));
          }
        } catch (err) {
          console.warn('Graph export error:', err);
        }
      }
    };
    window.addEventListener('export-graph', handleExport);
    return () => window.removeEventListener('export-graph', handleExport);
  }, []);

  const formattedData = useMemo(
    () => formatBufferRows(simulationBuffer, probeAliases, playbackTime, isPlaying),
    [simulationBuffer, playbackTime, isPlaying, probeAliases],
  );
  const displayData = useMemo(() => applyDigitalSnap(formattedData, isDigitalMode), [formattedData, isDigitalMode]);
  const displayPrevData = useMemo(() => {
    if (!showPreviousTrace || !previousSimulationBuffer || previousSimulationBuffer.length === 0) return [];
    const currPlot = simulationBuffer?.__plotType || 'transient';
    const prevPlot = previousSimulationBuffer.__plotType || 'transient';
    if (currPlot !== prevPlot) return [];
    return applyDigitalSnap(formatBufferRows(previousSimulationBuffer, probeAliases, Infinity, false), isDigitalMode);
  }, [showPreviousTrace, previousSimulationBuffer, simulationBuffer, probeAliases, isDigitalMode]);

  const displayDataWithExpr = useMemo(() => {
    if (!displayData.length || !mathExpressions.length) return displayData;
    return displayData.map((row) => {
      const augmented: SimulationRow = { ...row };
      for (const expr of mathExpressions) {
        const val = evaluateMathExpression(expr.expr, row as Record<string, number>, probeMap);
        if (val !== null) augmented[expr.id] = val;
      }
      return augmented;
    });
  }, [displayData, mathExpressions, probeMap]);

  const { traces, sweepKey } = useMemo(() => {
    if (displayData.length === 0) return { traces: [], sweepKey: 'time' };
    const allKeys = Object.keys(displayData[0]);
    const plotType = simulationBuffer?.__plotType || 'transient';

    if (plotType === 'ac') {
      const dbKeys = allKeys.filter((k) => k.endsWith('_db'));
      const phaseKeys = allKeys.filter((k) => k.endsWith('_phase'));
      if (probes.length > 0) {
        const probedDb = filterAcProbedDbKeys(dbKeys, probeMap, probeTraceKeys);
        if (probedDb.length > 0) {
          const probedPhase = probedDb.map((k) => k.replace('_db', '_phase')).filter((k) => phaseKeys.includes(k));
          return { traces: [...probedDb, ...probedPhase], sweepKey: 'frequency' };
        }
      }
      return { traces: [], sweepKey: 'frequency' };
    }

    if (plotType === 'noise') {
      const noiseKeys = ['onoise_spectrum', 'inoise_spectrum'].filter((k) => allKeys.some((ak) => ak.toLowerCase() === k));
      const resolved = noiseKeys.length > 0
        ? noiseKeys.map((k) => allKeys.find((ak) => ak.toLowerCase() === k)!).filter(Boolean)
        : allKeys.filter((k) => k !== 'frequency' && !k.startsWith('__'));
      return { traces: resolved, sweepKey: 'frequency' };
    }

    if (plotType === 'dc') {
      const xKey = allKeys[0];
      const valueKeys = allKeys.filter((k) => k !== xKey);
      if (probes.length > 0) {
        const pLow = Object.keys(probeMap).map((k) => k.toLowerCase());
        return { traces: valueKeys.filter((k) => pLow.includes(k.toLowerCase())), sweepKey: xKey };
      }
      return { traces: [], sweepKey: xKey };
    }

    let valueKeys = allKeys.filter((k) => k !== 'time' && !/^__/.test(k));
    const userKeys = valueKeys.filter((k) => !k.includes('.'));
    if (userKeys.length > 0) valueKeys = userKeys;
    if (probes.length > 0) {
      const pLow = Object.keys(probeMap).map((k) => k.toLowerCase());
      return { traces: valueKeys.filter((k) => pLow.includes(k.toLowerCase())), sweepKey: 'time' };
    }
    return { traces: [], sweepKey: 'time' };
  }, [displayData, probes, probeMap, probeTraceKeys, simulationBuffer]);

  const { rows: displayDataWithGhost, ghostTraces } = useMemo(() => {
    if (simulationBuffer?.__sweepMeta) return { rows: displayDataWithExpr, ghostTraces: [] as string[] };
    return mergeGhostTraces(displayDataWithExpr, displayPrevData, sweepKey, traces);
  }, [simulationBuffer, displayDataWithExpr, displayPrevData, sweepKey, traces]);

  if (isSimulating) return <div style={{ position: 'absolute', inset: 0 }}><LoadingSpinner /></div>;
  if (simulationError) return <div style={{ position: 'absolute', inset: 0 }}><ErrorView error={simulationError} /></div>;
  if (analysisMode === 'op' && opData) return <div style={{ position: 'absolute', inset: 0 }}><OpPointView data={opData} /></div>;
  if (!formattedData.length) return <div style={{ position: 'absolute', inset: 0 }}><EmptyView /></div>;
  if (probes.length > 0 && traces.length === 0) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: isOscilloscope ? '#001100' : '#f9fafb', color: isOscilloscope ? '#22c55e' : '#6b7280', padding: 24, textAlign: 'center' }}>
        <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: '#f59e0b' }}>⚠️ Voltage Probes Disconnected</p>
        <p style={{ fontSize: 13, maxWidth: 460, lineHeight: 1.6, color: isOscilloscope ? '#4ade80' : '#4b5563' }}>
          All placed voltage probes are currently floating or not connected to a circuit wire/pin. Connect the probe to an electrical junction on the canvas and click <strong>Run</strong> to view its waveform.
        </p>
      </div>
    );
  }
  if (traces.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12, color: '#64748b' }}>
        <span style={{ fontSize: 32 }}>📡</span>
        <p style={{ fontSize: 13, textAlign: 'center', maxWidth: 280 }}>No voltage probes connected.<br />Place a <strong>Probe</strong> on a wire to measure voltage.</p>
      </div>
    );
  }

  const plotType = simulationBuffer?.__plotType || analysisMode || 'transient';
  const sweepMeta = simulationBuffer?.__sweepMeta;
  const cursorProps: CursorChartHandlers = {
    isCursorMode, cursorA, cursorB, hoverRow,
    onChartClick: handleChartClick, onChartMouseMove: handleChartMouseMove, onChartMouseLeave: handleChartMouseLeave,
  };

  let PlotComponent: React.ReactNode;
  if (showFft && plotType === 'transient') {
    PlotComponent = <FftPlot simulationBuffer={simulationBuffer!} traces={traces} probeMap={probeMap} isOscilloscope={isOscilloscope} isDigitalMode={isDigitalMode} />;
  } else if (plotType === 'noise') {
    PlotComponent = <NoisePlot data={displayDataWithGhost} traces={traces} noiseSummary={simulationBuffer?.__noiseSummary} isOscilloscope={isOscilloscope} {...cursorProps} />;
  } else if (plotType === 'ac') {
    PlotComponent = <BodePlot data={displayDataWithGhost} traces={traces} ghostTraces={ghostTraces} sweepMeta={sweepMeta} probeMap={probeMap} isOscilloscope={isOscilloscope} isDigitalMode={isDigitalMode} {...cursorProps} />;
  } else if (plotType === 'dc') {
    PlotComponent = <DcSweepPlot data={displayDataWithGhost} traces={traces} ghostTraces={ghostTraces} sweepMeta={sweepMeta} sweepKey={sweepKey} probeMap={probeMap} isOscilloscope={isOscilloscope} isDigitalMode={isDigitalMode} mathExpressions={mathExpressions} onRemoveExpression={handleRemoveExpression} {...cursorProps} />;
  } else {
    PlotComponent = <TransientPlot data={displayDataWithGhost} traces={traces} ghostTraces={ghostTraces} sweepMeta={sweepMeta} probeMap={probeMap} isOscilloscope={isOscilloscope} isDigitalMode={isDigitalMode} mathExpressions={mathExpressions} onRemoveExpression={handleRemoveExpression} {...cursorProps} />;
  }

  const handleDownloadPng = async () => {
    if (!chartRef.current) return;
    try {
      const dataUrl = await toPng(chartRef.current, { backgroundColor: '#0f172a', pixelRatio: 2, cacheBust: true });
      const link = document.createElement('a');
      link.download = `nodesim-waveform-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error('PNG export failed:', e);
    }
  };

  const handleExportCSV = () => {
    if (!simulationBuffer) return;
    const blob = new Blob([generateCSV(simulationBuffer)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'simulation_data.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAiAnalyze = async () => {
    if (aiLoading) return;
    setShowAiPanel(true);
    setAiLoading(true);
    setAiError(null);
    setAiAnalysis(null);
    try {
      const traceSummaries = traces.map((trace) => {
        let minVal = Infinity;
        let maxVal = -Infinity;
        let sumVal = 0;
        let count = 0;
        for (const r of formattedData) {
          const v = r[trace];
          if (typeof v === 'number' && Number.isFinite(v)) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
            sumVal += v;
            count++;
          }
        }
        if (count === 0) return `${trace}: no data`;
        const mean = sumVal / count;
        return `${trace}: min=${minVal.toFixed(4)}, max=${maxVal.toFixed(4)}, mean=${mean.toFixed(4)}`;
      });
      const xKey = plotType === 'ac' ? 'frequency' : plotType === 'dc' ? sweepKey : 'time';
      const xVals = formattedData.map((r) => r[xKey] as number).filter((v) => typeof v === 'number');
      const prompt = `You are an expert electronics engineering tutor analyzing a SPICE simulation result for a student.\nSimulation type: ${plotType}\nTraces (${traces.length}):\n${traceSummaries.join('\n')}\nRange: ${xVals[0]?.toExponential(3)} to ${xVals[xVals.length - 1]?.toExponential(3)}\nSummarize signal behavior, key amplitude/frequency measurements, expected correctness, any issues, and one practical tip in plain text.`;
      const response = await fetch('/api/gemini', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gemini API error');
      setAiAnalysis(data.result);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to analyze waveform. Try again.');
    } finally {
      setAiLoading(false);
    }
  };

  const renderCursorPanel = () => {
    if (!isCursorMode || (!cursorA && !cursorB && !hoverRow)) return null;
    const xKey = plotType === 'ac' || plotType === 'noise' ? 'frequency' : plotType === 'dc' ? sweepKey : 'time';
    const effectiveB = cursorB ?? (cursorA ? hoverRow : null);
    const ax = cursorA ? cursorA[xKey] : null;
    const bx = effectiveB ? effectiveB[xKey] : null;
    const dx = ax !== null && bx !== null ? Math.abs(bx - ax) : null;
    const freq = xKey === 'time' && dx !== null && dx > 0 ? 1 / dx : null;
    const xLabel = xKey === 'time' ? 'Time (s)' : xKey === 'frequency' ? 'Freq (Hz)' : 'Voltage (V)';

    return (
      <div style={{
        position: 'absolute', left: 16, top: 52, zIndex: 20, padding: 12, borderRadius: 8,
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', maxWidth: 384, overflow: 'auto', maxHeight: 256,
        border: isOscilloscope ? '1px solid #22c55e' : '1px solid #e5e7eb', fontSize: 13,
        background: isOscilloscope ? '#002200' : '#ffffff', color: isOscilloscope ? '#4ade80' : '#1f2937',
      }}>
        <div style={{ fontWeight: 700, marginBottom: 8, borderBottom: '1px solid rgba(148,163,184,0.3)', paddingBottom: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span>Measurement Cursors</span>
          <button type="button" onClick={() => { setCursorA(null); setCursorB(null); setHoverRow(null); }} title="Clear Cursors" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '2px 4px', display: 'flex' }}>
            <X size={14} />
          </button>
        </div>
        <table style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th style={{ paddingRight: 8, fontWeight: 400, fontStyle: 'italic' }}>Signal</th>
              <th style={{ paddingRight: 8, color: '#ef4444' }}>A</th>
              <th style={{ paddingRight: 8, color: '#d946ef' }}>B{cursorB ? '' : hoverRow ? ' (hover)' : ''}</th>
              <th style={{ fontWeight: 700 }}>Δ</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ paddingRight: 8 }}>{xLabel}</td>
              <td style={{ paddingRight: 8 }}>{ax !== null ? fmtNum(ax) : '-'}</td>
              <td style={{ paddingRight: 8 }}>{bx !== null ? fmtNum(bx) : '-'}</td>
              <td style={{ fontWeight: 700 }}>{dx !== null ? fmtNum(dx) : '-'}</td>
            </tr>
            {xKey === 'time' && (
              <tr>
                <td style={{ paddingRight: 8 }}>1/ΔT (Freq)</td>
                <td style={{ paddingRight: 8 }}>-</td>
                <td style={{ paddingRight: 8 }}>-</td>
                <td style={{ fontWeight: 700, color: '#f59e0b' }}>{freq !== null ? formatHz(freq) : '-'}</td>
              </tr>
            )}
            {traces.map((t: string) => {
              const ay = cursorA ? cursorA[t] : null;
              const by = effectiveB ? effectiveB[t] : null;
              const dy = ay !== null && by !== null ? Math.abs(by - ay) : null;
              const displayName = resolveProbeDisplayName(t, probeMap, plotType === 'ac');
              return (
                <tr key={t}>
                  <td style={{ paddingRight: 8, maxWidth: 96, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={displayName}>{displayName}</td>
                  <td style={{ paddingRight: 8 }}>{ay !== null ? fmtNum(ay) : '-'}</td>
                  <td style={{ paddingRight: 8 }}>{by !== null ? fmtNum(by) : '-'}</td>
                  <td style={{ fontWeight: 700 }}>{dy !== null ? fmtNum(dy) : '-'}</td>
                </tr>
              );
            })}
            {mathExpressions.map((expr) => {
              const ay = cursorA ? ((cursorA[expr.id] as number) ?? null) : null;
              const by = effectiveB ? ((effectiveB[expr.id] as number) ?? null) : null;
              const dy = ay !== null && by !== null ? Math.abs(by - ay) : null;
              return (
                <tr key={expr.id}>
                  <td style={{ paddingRight: 8, maxWidth: 96, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: expr.color }} title={expr.expr}>{expr.expr}</td>
                  <td style={{ paddingRight: 8 }}>{ay !== null ? fmtNum(ay) : '-'}</td>
                  <td style={{ paddingRight: 8 }}>{by !== null ? fmtNum(by) : '-'}</td>
                  <td style={{ fontWeight: 700 }}>{dy !== null ? fmtNum(dy) : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#fff', display: 'flex', flexDirection: 'column' }}>
      {renderCursorPanel()}
      {showAiPanel && (
        <AiWaveformPanel onClose={() => setShowAiPanel(false)} onRetry={handleAiAnalyze} analysis={aiAnalysis} isLoading={aiLoading} error={aiError} />
      )}

      <div style={{ height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px', borderBottom: '1px solid #e5e7eb', background: '#fff', zIndex: 5, overflowX: 'auto' }}>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-analysis-settings'))}
          title="Configure or switch analysis mode (Transient, AC Sweep, DC Sweep, Noise)"
          style={{
            display: 'flex', alignItems: 'center', gap: 4, borderRadius: 6, padding: '5px 10px', minHeight: 30, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', cursor: 'pointer',
            background: plotType === 'ac' ? '#dbeafe' : plotType === 'dc' ? '#fef3c7' : plotType === 'noise' ? '#f3e8ff' : '#f0fdf4',
            color: plotType === 'ac' ? '#1d4ed8' : plotType === 'dc' ? '#92400e' : plotType === 'noise' ? '#7e22ce' : '#166534',
            border: `1px solid ${plotType === 'ac' ? '#bfdbfe' : plotType === 'dc' ? '#fde68a' : plotType === 'noise' ? '#e9d5ff' : '#bbf7d0'}`,
          }}
        >
          {plotType === 'ac' ? '∿ AC Sweep' : plotType === 'dc' ? '⎓ DC Sweep' : plotType === 'noise' ? '🔊 Noise' : '⚡ Transient'}
        </button>

        {plotType === 'transient' && (
          <label
            style={{
              display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap',
              minHeight: 30, padding: '4px 10px', borderRadius: 6,
              border: `1.5px solid ${showFft ? '#8b5cf6' : '#e5e7eb'}`,
              background: showFft ? '#f5f3ff' : '#f8fafc',
            }}
            title="FFT Spectrum Analyzer"
          >
            <input type="checkbox" checked={showFft} onChange={() => setShowFft(!showFft)} style={{ accentColor: '#8b5cf6', cursor: 'pointer' }} />
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: showFft ? '#8b5cf6' : '#6b7280', display: 'flex', alignItems: 'center', gap: 4, pointerEvents: 'none' }}>
              <BarChart2 size={13} /> FFT
            </span>
          </label>
        )}

        <label
          style={{
            display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap',
            minHeight: 30, padding: '4px 10px', borderRadius: 6,
            border: `1.5px solid ${isCursorMode ? '#2563eb' : '#e5e7eb'}`,
            background: isCursorMode ? '#eff6ff' : '#f8fafc',
          }}
          title="Measurement Cursors"
        >
          <input type="checkbox" checked={isCursorMode} onChange={() => { setIsCursorMode(!isCursorMode); setCursorA(null); setCursorB(null); setHoverRow(null); }} style={{ accentColor: '#2563eb', cursor: 'pointer' }} />
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: isCursorMode ? '#2563eb' : '#6b7280', display: 'flex', alignItems: 'center', gap: 4, pointerEvents: 'none' }}>
            <Crosshair size={13} /> Cursors
          </span>
        </label>

        <label
          style={{
            display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap',
            minHeight: 30, padding: '4px 10px', borderRadius: 6,
            border: `1.5px solid ${isOscilloscope ? '#16a34a' : '#e5e7eb'}`,
            background: isOscilloscope ? '#f0fdf4' : '#f8fafc',
          }}
          title="Oscilloscope Mode — CRT glow theme"
        >
          <input type="checkbox" checked={isOscilloscope} onChange={() => setIsOscilloscope(!isOscilloscope)} style={{ accentColor: '#16a34a', cursor: 'pointer' }} />
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: isOscilloscope ? '#16a34a' : '#6b7280', display: 'flex', alignItems: 'center', gap: 4, pointerEvents: 'none' }}>
            <Activity size={13} /> Scope
          </span>
        </label>

        <button
          type="button"
          onClick={() => setIsDigitalMode((d) => !d)}
          title="Digital Mode — snaps waveforms to HIGH/LOW"
          style={{
            display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', minHeight: 30, borderRadius: 6, fontSize: 12, fontWeight: 600,
            border: `1.5px solid ${isDigitalMode ? '#8b5cf6' : '#e5e7eb'}`,
            background: isDigitalMode ? '#ede9fe' : 'transparent', color: isDigitalMode ? '#7c3aed' : '#6b7280', cursor: 'pointer',
          }}
        >
          Digital
        </button>

        <button
          type="button"
          onClick={() => { setShowExprInput((s) => !s); setExprError(null); }}
          title="Add a computed math expression trace (e.g. V(PRB1) - V(PRB2))"
          style={{
            display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', minHeight: 30, borderRadius: 6, fontSize: 12, fontWeight: 600,
            border: `1.5px solid ${showExprInput ? '#ec4899' : '#e5e7eb'}`,
            background: showExprInput ? '#fdf2f8' : 'transparent', color: showExprInput ? '#db2777' : '#6b7280', cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >
          <Plus size={14} /> Add Expression
        </button>

        {previousSimulationBuffer && previousSimulationBuffer.length > 0 && (
          <div style={{ display: 'inline-flex', alignItems: 'center', borderRadius: 6, overflow: 'hidden', border: `1.5px solid ${showPreviousTrace ? '#0ea5e9' : '#e5e7eb'}`, background: showPreviousTrace ? '#f0f9ff' : '#fff', minHeight: 30 }}>
            <button
              type="button"
              onClick={() => setShowPreviousTrace(!showPreviousTrace)}
              title="Overlay faint dashed trace from the previous run to compare parameter changes"
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 9px', fontSize: 12, fontWeight: 600, border: 'none', background: 'transparent', color: showPreviousTrace ? '#0369a1' : '#6b7280', cursor: 'pointer' }}
            >
              Prev Diff
            </button>
            <button
              type="button"
              onClick={clearPreviousTrace}
              title="Clear previous trace overlay"
              aria-label="Clear previous trace overlay"
              style={{ border: 'none', borderLeft: '1px solid #cbd5e1', background: 'transparent', padding: '4px 6px', fontSize: 12, color: '#64748b', cursor: 'pointer', lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        )}

        {sweepMeta && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-analysis-settings'))}
            title="Edit parameter or temperature sweep settings"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 9px', minHeight: 30, borderRadius: 6,
              background: sweepMeta.kind === 'temp' ? '#fff7ed' : '#f0f9ff',
              border: `1px solid ${sweepMeta.kind === 'temp' ? '#fdba74' : '#bae6fd'}`,
              color: sweepMeta.kind === 'temp' ? '#c2410c' : '#0369a1',
              fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', cursor: 'pointer',
            }}
          >
            {sweepMeta.kind === 'temp'
              ? `.step temp ${sweepMeta.steps[0]?.label ?? ''}..${sweepMeta.steps[sweepMeta.steps.length - 1]?.label ?? ''} (${sweepMeta.steps.length} steps)`
              : `.step ${sweepMeta.componentId} (${sweepMeta.steps.length} steps)`}
          </button>
        )}

        {isLiveUpdating && (
          <span role="status" style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 9px', borderRadius: 999, background: '#fef3c7', color: '#b45309', fontSize: 11, fontWeight: 700 }}>
            Live Updating…
          </span>
        )}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={handleAiAnalyze}
            title="Analyze waveform with Gemini AI"
            style={{
              display: 'flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 6,
              border: `1px solid ${showAiPanel ? '#8b5cf6' : '#e5e7eb'}`,
              background: showAiPanel ? '#ede9fe' : '#fff', color: showAiPanel ? '#7c3aed' : '#374151',
              cursor: 'pointer', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
            }}
          >
            <Sparkles size={13} /> AI Analyze
          </button>
          <button type="button" onClick={handleDownloadPng} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#374151' }} title="Download PNG">
            <Download size={15} /> PNG
          </button>
          <button type="button" onClick={handleExportCSV} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#374151' }} title="Download CSV">
            <Table2 size={15} /> CSV
          </button>
        </div>
      </div>

      {showExprInput && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#1e293b', borderBottom: '1px solid #334155', color: '#f8fafc', fontSize: 12 }}>
          <span style={{ fontWeight: 600, color: '#f472b6' }}>Expr:</span>
          <input
            type="text"
            value={exprInput}
            maxLength={100}
            onChange={(e) => { setExprInput(e.target.value); setExprError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleAddExpression(); if (e.key === 'Escape') setShowExprInput(false); }}
            placeholder="e.g. V(PRB1) - V(PRB2) or V(PRB1) * 2"
            style={{ flex: '1 1 240px', maxWidth: 360, padding: '4px 8px', borderRadius: 4, border: `1px solid ${exprError ? '#ef4444' : '#475569'}`, background: '#0f172a', color: '#f8fafc', fontSize: 12, fontFamily: 'monospace', outline: 'none' }}
          />
          <button type="button" onClick={handleAddExpression} style={{ padding: '4px 12px', borderRadius: 4, border: 'none', background: '#ec4899', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Add Trace</button>
          <button type="button" onClick={() => { setShowExprInput(false); setExprError(null); }} style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid #475569', background: 'transparent', color: '#94a3b8', fontSize: 12, cursor: 'pointer' }}>Cancel</button>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>Supported: V(node), +, -, *, /, (, ). Max 100 chars.</span>
          {exprError && <div style={{ width: '100%', color: '#f87171', fontSize: 11, marginTop: 2 }}>{exprError}</div>}
        </div>
      )}

      {plotType === 'transient' && formattedData.length > 0 && traces.length > 0 && (
        <div style={{ background: '#0d1f0d', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setShowDcBias((s) => !s)}
            style={{ width: '100%', border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', gap: 6, padding: '4px 14px', cursor: 'pointer', userSelect: 'none', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}
          >
            <ChevronDown size={12} style={{ transform: showDcBias ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.15s ease', flexShrink: 0 }} />
            DC Bias (mean values)
          </button>
          {showDcBias && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '4px 14px 8px', overflowX: 'auto' }}>
              {traces.map((trace, i) => {
                const vals = formattedData.map((r) => r[trace] as number).filter((v) => typeof v === 'number' && Number.isFinite(v));
                if (!vals.length) return null;
                const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
                const fmtMean = Math.abs(mean) >= 1 ? mean.toFixed(3) : mean.toExponential(2);
                return (
                  <div key={trace} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '3px 10px', fontSize: 11, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0, display: 'inline-block' }} />
                    <span style={{ color: '#94a3b8' }}>{probeMap[trace] || formatTraceName(trace)}</span>
                    <span style={{ color: '#4ade80', fontWeight: 700 }}>{fmtMean} V</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div ref={chartRef} onContextMenu={isCursorMode ? (e) => { e.preventDefault(); setCursorA(null); setCursorB(null); setHoverRow(null); } : undefined} style={{ flex: 1, minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>{PlotComponent}</div>
        <MeasurementsPanel data={formattedData} traces={traces} plotType={plotType} probeMap={probeMap} isOscilloscope={isOscilloscope} />
      </div>
    </div>
  );
}
