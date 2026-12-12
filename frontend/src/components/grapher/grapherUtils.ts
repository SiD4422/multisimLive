import type { SimulationData, SimulationRow, SweepMetadata } from '../../utils/spiceTypes';
import { getSweepTraceKey } from '../../utils/parametricSweep';

export const COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316',
];

export const OSC_COLORS = [
  '#39ff14', '#00ffff', '#ff00ff', '#ffff00', '#ff4500', '#00bfff',
];

export const EXPR_COLORS = [
  '#ec4899', '#8b5cf6', '#06b6d4', '#f59e0b', '#10b981', '#f43f5e', '#a855f7',
];

function formatScalarTraceName(s: string): string {
  const sl = s.toLowerCase();

  const dupMatch = s.match(/^(v\(.+\)|i\(.+\))_(\d+)$/i);
  if (dupMatch) {
    return `${formatScalarTraceName(dupMatch[1])} #${dupMatch[2]}`;
  }

  const normDup = s.match(/^([vi]_.+_)_(\d+)$/i);
  if (normDup) {
    return `${formatScalarTraceName(normDup[1])} #${normDup[2]}`;
  }

  const normV = s.match(/^v_(.+)_$/i);
  if (normV) {
    return formatScalarTraceName(`v(${normV[1]})`);
  }

  const normI = s.match(/^i_(.+)_$/i);
  if (normI) {
    return formatScalarTraceName(`i(${normI[1]})`);
  }

  const autoNode = sl.match(/^v\(n(\d+)\)$/);
  if (autoNode) return `Node ${parseInt(autoNode[1], 10)} Voltage`;

  const numNode = sl.match(/^v\((\d+)\)$/);
  if (numNode) return `Node ${numNode[1]} Voltage`;

  const srcCurrent = sl.match(/^i\(v_([^)]+)\)$/);
  if (srcCurrent) return `I through ${srcCurrent[1].toUpperCase()}`;

  const compCurrent = sl.match(/^i\(([a-z])_([^)]+)\)$/);
  if (compCurrent) return `I through ${compCurrent[1].toUpperCase()}${compCurrent[2].toUpperCase()}`;

  const namedNode = sl.match(/^v\(([^)]+)\)$/);
  if (namedNode) return `${namedNode[1].toUpperCase()} Voltage`;

  if (sl === 'onoise_spectrum' || sl === 'v(onoise_spectrum)') return 'Output Noise (V/√Hz)';
  if (sl === 'inoise_spectrum' || sl === 'v(inoise_spectrum)') return 'Input-Referred Noise (V/√Hz)';
  if (sl === 'frequency' || sl === 'freq') return 'Frequency (Hz)';
  if (sl === 'time') return 'Time (s)';
  if (sl === 'v_sweep') return 'Sweep Voltage (V)';

  return s;
}

export function formatTraceName(t: string): string {
  const s = t.trim();
  const sl = s.toLowerCase();

  if (sl.endsWith('_db')) return formatScalarTraceName(s.slice(0, -3)) + ' (dB)';
  if (sl.endsWith('_phase')) return formatScalarTraceName(s.slice(0, -6)) + ' Phase (°)';
  if (sl.endsWith('_mag')) return formatScalarTraceName(s.slice(0, -4)) + ' (Mag)';

  return formatScalarTraceName(s);
}

export function stripAcSuffix(traceKey: string): string {
  return traceKey.replace(/_(db|phase|mag)$/i, '');
}

/**
 * Normalizes SPICE variable names across `v(node)` and spiceWorker's AC `v_node_` forms
 * so Bode filtering and probe label lookup match both formats deterministically.
 */
export function normalizeSpiceTraceKey(traceKey: string): string {
  return stripAcSuffix(traceKey.trim()).replace(/[()]/g, '_').toLowerCase();
}

export function filterAcProbedDbKeys(
  dbKeys: readonly string[],
  probeMap: Record<string, string>,
  probeTraceKeys?: readonly string[],
): string[] {
  const candidates =
    probeTraceKeys && probeTraceKeys.length > 0
      ? probeTraceKeys
      : Object.keys(probeMap).filter((k) => /^[vi](?:\(|_)/i.test(k));
  const targetKeys = candidates.length > 0 ? candidates : Object.keys(probeMap);
  const normalizedSet = new Set(targetKeys.map((k) => normalizeSpiceTraceKey(k)));
  return dbKeys.filter((dbKey) => normalizedSet.has(normalizeSpiceTraceKey(dbKey)));
}

export function resolveProbeDisplayName(
  traceKey: string,
  probeMap: Record<string, string>,
  includeAcSuffix = false,
): string {
  const suffixMatch = traceKey.match(/_(db|phase|mag)$/i);
  const suffixLabel =
    includeAcSuffix && suffixMatch
      ? suffixMatch[1].toLowerCase() === 'db'
        ? ' (dB)'
        : suffixMatch[1].toLowerCase() === 'phase'
          ? ' Phase (°)'
          : ' (Mag)'
      : '';

  const baseName = stripAcSuffix(traceKey);
  const direct = probeMap[baseName] || probeMap[baseName.toLowerCase()];
  if (direct) {
    return `${direct}${suffixLabel}`;
  }

  const normBase = normalizeSpiceTraceKey(baseName);
  const signalKeys = Object.keys(probeMap).filter((k) => /^[vi](?:\(|_)/i.test(k));
  const lookupPool = signalKeys.length > 0 ? signalKeys : Object.keys(probeMap);
  const normalizedHit = lookupPool.find((k) => normalizeSpiceTraceKey(k) === normBase);
  if (normalizedHit) {
    return `${probeMap[normalizedHit]}${suffixLabel}`;
  }

  return includeAcSuffix ? formatTraceName(traceKey) : formatTraceName(baseName);
}

export function formatHz(val: number): string {
  if (!Number.isFinite(val)) return '';
  if (val >= 1e6) return `${(val / 1e6).toFixed(1)}MHz`;
  if (val >= 1e3) return `${(val / 1e3).toFixed(1)}kHz`;
  return `${val.toFixed(0)}Hz`;
}

export function formatTime(val: number): string {
  if (!Number.isFinite(val)) return '';
  const abs = Math.abs(val);
  if (abs > 0 && abs < 1e-3) return `${(val * 1e6).toFixed(0)}µs`;
  return `${(val * 1000).toFixed(2)}ms`;
}

export function fmtNum(value: number): string {
  if (!Number.isFinite(value)) return '-';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 10000 || abs < 0.001) return value.toExponential(3);
  return Number(value.toFixed(4)).toString();
}

export function fmtSI(value: number): string {
  if (!Number.isFinite(value)) return '';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toPrecision(3)}G`;
  if (abs >= 1e6) return `${(value / 1e6).toPrecision(3)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toPrecision(3)}k`;
  if (abs >= 1) return `${Number(value.toPrecision(3))}`;
  if (abs >= 1e-3) return `${(value * 1e3).toPrecision(3)}m`;
  if (abs >= 1e-6) return `${(value * 1e6).toPrecision(3)}µ`;
  if (abs >= 1e-9) return `${(value * 1e9).toPrecision(3)}n`;
  return value.toExponential(2);
}

export function getYAxisLabel(
  traces: string[],
  isAcMagnitude: boolean = false,
  isAcPhase: boolean = false,
): string {
  if (isAcMagnitude) return 'Magnitude (dB)';
  if (isAcPhase) return 'Phase (°)';
  if (traces.some((t) => t.toLowerCase().includes('noise_spectrum'))) return 'Noise Density (V/√Hz)';
  const hasV = traces.some((t) => t.toLowerCase().startsWith('v('));
  const hasI = traces.some((t) => t.toLowerCase().startsWith('i('));
  if (hasV && hasI) return 'Value';
  if (hasV) return 'Voltage (V)';
  if (hasI) return 'Current (A)';
  return 'Value';
}

export function expandRenderTraces(
  traceList: string[],
  sweepMeta: SweepMetadata | undefined,
  colors: string[],
  getLabel: (trace: string) => string,
): Array<{ dataKey: string; name: string; color: string }> {
  if (!sweepMeta || sweepMeta.steps.length === 0) {
    return traceList.map((t, i) => ({
      dataKey: t,
      name: getLabel(t),
      color: colors[i % colors.length],
    }));
  }
  const expanded: Array<{ dataKey: string; name: string; color: string }> = [];
  traceList.forEach((t, ti) => {
    const baseLabel = getLabel(t);
    sweepMeta.steps.forEach((step, si) => {
      expanded.push({
        dataKey: getSweepTraceKey(t, step.stepIndex),
        name: `${baseLabel} (${sweepMeta.componentId}=${step.label})`,
        color: colors[(ti * sweepMeta.steps.length + si) % colors.length],
      });
    });
  });
  return expanded;
}

export function formatBufferRows(
  buffer: SimulationData | null,
  probeAliases: { key: string; base: string }[],
  playbackTime: number,
  isPlaying: boolean,
): SimulationRow[] {
  if (!buffer || buffer.length === 0) return [];

  const plotType = buffer.__plotType || 'transient';
  const isAcOrDc = plotType === 'ac' || plotType === 'dc' || plotType === 'noise';
  const safePlaybackTime = Number.isFinite(playbackTime) && playbackTime > 0 ? playbackTime : Infinity;
  const activeData =
    isAcOrDc || !isPlaying
      ? buffer
      : buffer.filter((row) => Number.isFinite(row.time as number) && (row.time as number) <= safePlaybackTime);

  const visible = activeData.length === 0 && buffer.length > 0 ? [buffer[0]] : activeData;
  let processed: SimulationRow[] = visible.filter((row) =>
    plotType === 'ac' || plotType === 'noise' ? row.frequency > 0 : true,
  );

  if (probeAliases.length > 0 && processed.length > 0) {
    processed = processed.map((row) => {
      const next: SimulationRow = { ...row };
      for (const { key, base } of probeAliases) {
        const val = row[base] ?? row[base.toLowerCase()];
        if (val !== undefined) next[key] = val;
        if (plotType === 'ac') {
          const safeBase = base.replace(/[()]/g, '_');
          const dbVal =
            row[`${base}_db`] ??
            row[`${base.toLowerCase()}_db`] ??
            row[`${safeBase}_db`] ??
            row[`${safeBase.toLowerCase()}_db`];
          if (dbVal !== undefined) next[`${key}_db`] = dbVal;
          const phaseVal =
            row[`${base}_phase`] ??
            row[`${base.toLowerCase()}_phase`] ??
            row[`${safeBase}_phase`] ??
            row[`${safeBase.toLowerCase()}_phase`];
          if (phaseVal !== undefined) next[`${key}_phase`] = phaseVal;
        }
      }
      return next;
    });
  }

  // Canvas uPlot renders high density smoothly; cap only extreme buffers (> 6000 pts).
  const MAX_POINTS = 6000;
  if (processed.length > MAX_POINTS) {
    const step = Math.ceil(processed.length / MAX_POINTS);
    const decimated: SimulationRow[] = [];
    for (let i = 0; i < processed.length; i += step) {
      decimated.push(processed[i]);
    }
    if (decimated[decimated.length - 1] !== processed[processed.length - 1]) {
      decimated.push(processed[processed.length - 1]);
    }
    processed = decimated;
  }

  return processed;
}

export function applyDigitalSnap(rows: SimulationRow[], isDigitalMode: boolean): SimulationRow[] {
  if (!isDigitalMode || rows.length === 0) return rows;
  return rows.map((row) => {
    const snapped: SimulationRow = {};
    Object.keys(row).forEach((k) => {
      const v = row[k];
      snapped[k] = typeof v === 'number' && k !== 'time' && k !== 'frequency' ? (v > 2.5 ? 5 : 0) : v;
    });
    return snapped;
  });
}
