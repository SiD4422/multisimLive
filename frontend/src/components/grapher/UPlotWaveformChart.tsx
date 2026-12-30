import React, { useEffect, useMemo, useRef, useState } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import type { SimulationRow } from '../../utils/spiceTypes';
import { fmtNum } from './grapherUtils';

export interface UPlotSeriesSpec {
  dataKey: string;
  label: string;
  color: string;
  dash?: number[];
  opacity?: number;
  width?: number;
  removableExprId?: string;
}

export interface UPlotWaveformChartProps {
  rows: readonly SimulationRow[];
  xKey: string;
  xLabel: string;
  xTickFormatter: (val: number) => string;
  xValueFormatter?: (val: number) => string;
  xLog?: boolean;
  yLabel: string;
  yTickFormatter: (val: number) => string;
  yValueUnit?: string;
  yLog?: boolean;
  fixedYRange?: [number, number];
  seriesList: UPlotSeriesSpec[];
  isOscilloscope?: boolean;
  isDigitalMode?: boolean;
  isCursorMode?: boolean;
  cursorA?: SimulationRow | null;
  cursorB?: SimulationRow | null;
  hoverRow?: SimulationRow | null;
  onChartClick?: (row: SimulationRow | null) => void;
  onChartMouseMove?: (row: SimulationRow | null) => void;
  onChartMouseLeave?: () => void;
  onRemoveExpression?: (id: string) => void;
  hRefLine?: { y: number; label?: string; color?: string } | null;
}

function colorWithAlpha(hex: string, alpha: number): string {
  if (alpha >= 0.99 || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const UPlotWaveformChart: React.FC<UPlotWaveformChartProps> = ({
  rows,
  xKey,
  xLabel,
  xTickFormatter,
  xValueFormatter,
  xLog = false,
  yLabel,
  yTickFormatter,
  yValueUnit = '',
  yLog = false,
  fixedYRange,
  seriesList,
  isOscilloscope = false,
  isDigitalMode = false,
  isCursorMode = false,
  cursorA = null,
  cursorB = null,
  hoverRow = null,
  onChartClick,
  onChartMouseMove,
  onChartMouseLeave,
  onRemoveExpression,
  hRefLine = null,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const uplotRef = useRef<uPlot | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [hiddenMap, setHiddenMap] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  // Align, validate, and monotonically sort rows so uPlot renders cleanly across all sweep directions.
  const { alignedRows, alignedData, xBounds } = useMemo(() => {
    const valid: SimulationRow[] = [];
    let ascending = true;
    let prevX = -Infinity;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const xv = r[xKey];
      if (typeof xv !== 'number' || !Number.isFinite(xv)) continue;
      if (xLog && xv <= 0) continue;
      if (xv < prevX) ascending = false;
      prevX = xv;
      valid.push(r);
    }

    const sorted = ascending ? valid : [...valid].sort((a, b) => Number(a[xKey]) - Number(b[xKey]));
    const xs = sorted.map((r) => Number(r[xKey]));
    const cols: (number | null)[][] = seriesList.map((s) =>
      sorted.map((r) => {
        const val = r[s.dataKey];
        if (typeof val !== 'number' || !Number.isFinite(val)) return null;
        if (yLog && val <= 0) return null;
        return val;
      }),
    );

    const bounds: [number, number] | null =
      xs.length >= 2 ? [xs[0], xs[xs.length - 1]] : xs.length === 1 ? [xs[0], xs[0] + 1] : null;

    return {
      alignedRows: sorted,
      alignedData: [xs, ...cols] as uPlot.AlignedData,
      xBounds: bounds,
    };
  }, [rows, xKey, xLog, yLog, seriesList]);

  // Keep fresh callbacks & cursor lines accessible inside uPlot hooks without recreating the chart
  const stateRef = useRef({
    alignedRows,
    xBounds,
    isCursorMode,
    cursorA,
    cursorB,
    hoverRow,
    hRefLine,
    xKey,
    onChartClick,
    onChartMouseMove,
    onChartMouseLeave,
  });
  useEffect(() => {
    stateRef.current = {
      alignedRows,
      xBounds,
      isCursorMode,
      cursorA,
      cursorB,
      hoverRow,
      hRefLine,
      xKey,
      onChartClick,
      onChartMouseMove,
      onChartMouseLeave,
    };
  });

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const w = Math.floor(el.clientWidth);
      const h = Math.floor(el.clientHeight);
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const gridColor = isOscilloscope ? '#0f3314' : '#e5e7eb';
  const textColor = isOscilloscope ? '#00ff00' : '#4b5563';

  // Signature that determines when uPlot instance options must rebuild
  const structureSig = useMemo(
    () =>
      JSON.stringify({
        xKey,
        xLabel,
        xLog,
        yLabel,
        yLog,
        fixedYRange,
        isOscilloscope,
        isDigitalMode,
        series: seriesList.map((s) => ({
          k: s.dataKey,
          l: s.label,
          c: s.color,
          d: s.dash,
          o: s.opacity,
          w: s.width,
        })),
      }),
    [xKey, xLabel, xLog, yLabel, yLog, fixedYRange, isOscilloscope, isDigitalMode, seriesList],
  );

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof window === 'undefined' || !Number.isFinite(size.w) || !Number.isFinite(size.h) || size.w < 40 || size.h < 40) return;

    uplotRef.current?.destroy();
    uplotRef.current = null;
    setIsZoomed(false);

    const stepPaths = isDigitalMode ? uPlot.paths.stepped?.({ align: 1 }) : undefined;

    const uSeries: uPlot.Series[] = [
      { label: xLabel },
      ...seriesList.map((s) => ({
        label: s.label,
        show: !hiddenMap[s.dataKey],
        spanGaps: true,
        stroke: colorWithAlpha(s.color, s.opacity ?? 1),
        width: s.width ?? (isOscilloscope ? 2.5 : 2),
        dash: s.dash,
        paths: stepPaths,
        points: { show: false },
      })),
    ];

    const opts: uPlot.Options = {
      width: size.w,
      height: size.h,
      padding: [8, 16, 4, 4],
      legend: { show: false },
      cursor: {
        drag: { x: true, y: false, setScale: true, dist: 6 },
        points: { size: 6, width: 2 },
      },
      scales: {
        x: {
          time: false,
          distr: xLog ? 3 : 1,
          log: xLog ? 10 : undefined,
          range: (_u, min, max) => {
            if (xLog) {
              const lo = Number.isFinite(min) && min > 0 ? min : 1;
              const hi = Number.isFinite(max) && max > lo ? max : lo * 1000;
              return uPlot.rangeLog(lo, hi, 10, false);
            }
            if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
            if (min === max) return [min - 0.5, max + 0.5];
            return [min, max];
          },
        },
        y: {
          time: false,
          distr: yLog ? 3 : 1,
          log: yLog ? 10 : undefined,
          range: fixedYRange
            ? () => fixedYRange
            : (_u, min, max) => {
                if (yLog) {
                  const lo = Number.isFinite(min) && min > 0 ? min : 1e-18;
                  const hi = Number.isFinite(max) && max > lo ? max : lo * 10;
                  return uPlot.rangeLog(lo, hi, 10, false);
                }
                if (!Number.isFinite(min) || !Number.isFinite(max)) return [-1, 1];
                if (min === max) {
                  const pad = Math.abs(min) > 1e-6 ? Math.abs(min) * 0.15 : 1;
                  return [min - pad, max + pad];
                }
                return uPlot.rangeNum(min, max, 0.1, true);
              },
        },
      },
      axes: [
        {
          scale: 'x',
          stroke: textColor,
          font: '11px Inter, system-ui, sans-serif',
          label: xLabel,
          labelSize: 18,
          labelFont: '600 11px Inter, system-ui, sans-serif',
          size: 32,
          grid: { stroke: gridColor, width: 1, dash: [3, 3] },
          ticks: { stroke: gridColor, width: 1 },
          values: (_u, vals) => vals.map((v) => xTickFormatter(v)),
        },
        {
          scale: 'y',
          stroke: textColor,
          font: '11px Inter, system-ui, sans-serif',
          label: yLabel,
          labelSize: 18,
          labelFont: '600 11px Inter, system-ui, sans-serif',
          size: 58,
          grid: { stroke: gridColor, width: 1, dash: [3, 3] },
          ticks: { stroke: gridColor, width: 1 },
          values: (_u, vals) => vals.map((v) => yTickFormatter(v)),
        },
      ],
      series: uSeries,
      hooks: {
        setScale: [
          (u, scaleKey) => {
            if (scaleKey !== 'x') return;
            const bounds = stateRef.current.xBounds;
            const sx = u.scales.x;
            if (!bounds || sx.min == null || sx.max == null) {
              setIsZoomed(false);
              return;
            }
            const span = bounds[1] - bounds[0];
            const zoomed = span > 0 && (sx.min > bounds[0] + span * 1e-4 || sx.max < bounds[1] - span * 1e-4);
            setIsZoomed(zoomed);
          },
        ],
        setCursor: [
          (u) => {
            const idx = u.cursor.idx;
            if (idx == null || idx < 0 || idx >= stateRef.current.alignedRows.length) {
              setHoverIdx(null);
              if (stateRef.current.isCursorMode) stateRef.current.onChartMouseLeave?.();
              return;
            }
            setHoverIdx(idx);
            if (stateRef.current.isCursorMode) {
              stateRef.current.onChartMouseMove?.(stateRef.current.alignedRows[idx] ?? null);
            }
          },
        ],
        draw: [
          (u) => {
            const { ctx, bbox } = u;
            const dpr = uPlot.pxRatio || 1;
            const { cursorA: cA, cursorB: cB, hoverRow: hRow, isCursorMode: cursorOn, hRefLine: refY, xKey: xk } =
              stateRef.current;

            ctx.save();
            ctx.beginPath();
            ctx.rect(bbox.left, bbox.top, bbox.width, bbox.height);
            ctx.clip();

            const drawVLine = (xVal: unknown, color: string, widthPx: number, dashPx: number[] = [], alpha = 1) => {
              if (typeof xVal !== 'number' || !Number.isFinite(xVal)) return;
              const px = u.valToPos(xVal, 'x', true);
              if (px < bbox.left || px > bbox.left + bbox.width) return;
              ctx.save();
              ctx.strokeStyle = color;
              ctx.globalAlpha = alpha;
              ctx.lineWidth = widthPx * dpr;
              ctx.setLineDash(dashPx.map((d) => d * dpr));
              ctx.beginPath();
              ctx.moveTo(px, bbox.top);
              ctx.lineTo(px, bbox.top + bbox.height);
              ctx.stroke();
              ctx.restore();
            };

            if (refY && Number.isFinite(refY.y)) {
              const py = u.valToPos(refY.y, 'y', true);
              if (py >= bbox.top && py <= bbox.top + bbox.height) {
                ctx.save();
                ctx.strokeStyle = refY.color || '#f59e0b';
                ctx.lineWidth = 1.5 * dpr;
                ctx.setLineDash([5 * dpr, 4 * dpr]);
                ctx.beginPath();
                ctx.moveTo(bbox.left, py);
                ctx.lineTo(bbox.left + bbox.width, py);
                ctx.stroke();
                if (refY.label) {
                  ctx.setLineDash([]);
                  ctx.fillStyle = refY.color || '#f59e0b';
                  ctx.font = `700 ${11 * dpr}px Inter, system-ui, sans-serif`;
                  ctx.textAlign = 'right';
                  ctx.fillText(refY.label, bbox.left + bbox.width - 6 * dpr, py - 4 * dpr);
                }
                ctx.restore();
              }
            }

            if (cursorOn) {
              if (cA) drawVLine(cA[xk], '#ff0000', 2);
              if (cB) drawVLine(cB[xk], '#ff00ff', 2, [4, 4]);
              if (cA && !cB && hRow) drawVLine(hRow[xk], '#ff00ff', 1.5, [3, 3], 0.65);
            }

            ctx.restore();
          },
        ],
      },
    };

    const instance = new uPlot(opts, alignedData, el);
    uplotRef.current = instance;

    let downX = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
    };
    const onClick = (e: MouseEvent) => {
      if (Math.abs(e.clientX - downX) >= 5) return;
      if (!stateRef.current.isCursorMode || !stateRef.current.onChartClick) return;
      const rect = instance.over.getBoundingClientRect();
      const idx = instance.posToIdx(e.clientX - rect.left);
      const row = stateRef.current.alignedRows[idx] ?? null;
      if (row) stateRef.current.onChartClick(row);
    };
    const onDblClick = () => {
      const b = stateRef.current.xBounds;
      if (b && b[1] > b[0]) {
        instance.setScale('x', { min: b[0], max: b[1] });
      }
    };
    const onWheel = (e: WheelEvent) => {
      const sx = instance.scales.x;
      const bounds = stateRef.current.xBounds;
      if (!bounds || sx.min == null || sx.max == null || bounds[1] <= bounds[0]) return;
      e.preventDefault();
      const rect = instance.over.getBoundingClientRect();
      const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const span = sx.max - sx.min;
      const factor = e.deltaY < 0 ? 0.85 : 1.18;
      if (xLog) {
        const logMin = Math.log10(Math.max(1e-18, sx.min));
        const logMax = Math.log10(Math.max(1e-17, sx.max));
        const logSpan = logMax - logMin;
        const focus = logMin + logSpan * pct;
        const nextSpan = logSpan * factor;
        const nextMin = Math.max(bounds[0], Math.pow(10, focus - nextSpan * pct));
        const nextMax = Math.min(bounds[1], Math.pow(10, focus + nextSpan * (1 - pct)));
        if (Number.isFinite(nextMin) && Number.isFinite(nextMax) && nextMax > nextMin) {
          instance.setScale('x', { min: nextMin, max: nextMax });
        }
      } else {
        const focus = sx.min + span * pct;
        const nextSpan = Math.max((bounds[1] - bounds[0]) * 1e-4, span * factor);
        const nextMin = Math.max(bounds[0], focus - nextSpan * pct);
        const nextMax = Math.min(bounds[1], focus + nextSpan * (1 - pct));
        if (Number.isFinite(nextMin) && Number.isFinite(nextMax) && nextMax > nextMin) {
          instance.setScale('x', { min: nextMin, max: nextMax });
        }
      }
    };

    const overEl = instance.over;
    overEl.addEventListener('pointerdown', onPointerDown);
    overEl.addEventListener('click', onClick);
    overEl.addEventListener('dblclick', onDblClick);
    overEl.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      overEl.removeEventListener('pointerdown', onPointerDown);
      overEl.removeEventListener('click', onClick);
      overEl.removeEventListener('dblclick', onDblClick);
      overEl.removeEventListener('wheel', onWheel);
      instance.destroy();
      uplotRef.current = null;
    };
    // Intentionally excludes alignedData (updated via fast setData) & hiddenMap (updated via setSeries)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structureSig, size.w, size.h]);

  // Fast data update without rebuilding canvas or losing pan/zoom during slider drags
  useEffect(() => {
    const u = uplotRef.current;
    if (!u) return;
    u.setData(alignedData, !isZoomed);
  }, [alignedData, isZoomed]);

  // Sync cursor & reference overlays redraws cleanly when Cursor A / Cursor B moves
  useEffect(() => {
    uplotRef.current?.redraw(false);
  }, [isCursorMode, cursorA, cursorB, hoverRow, hRefLine]);

  const activeRow = hoverIdx !== null ? alignedRows[hoverIdx] : null;

  const toggleSeries = (idx: number, key: string) => {
    const nextHidden = !hiddenMap[key];
    setHiddenMap((prev) => ({ ...prev, [key]: nextHidden }));
    uplotRef.current?.setSeries(idx + 1, { show: !nextHidden });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      {/* Interactive legend & live hover value bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: '4px 10px',
          minHeight: 28,
          fontSize: 11,
          borderBottom: isOscilloscope ? '1px solid rgba(34,197,94,0.18)' : '1px solid #f1f5f9',
          color: isOscilloscope ? '#4ade80' : '#334155',
          flexShrink: 0,
        }}
      >
        {activeRow && (
          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: isOscilloscope ? '#39ff14' : '#0f172a', marginRight: 4 }}>
            {(xValueFormatter || xTickFormatter)(Number(activeRow[xKey]))}
          </span>
        )}
        {seriesList.map((s, idx) => {
          const isHidden = Boolean(hiddenMap[s.dataKey]);
          const val = activeRow ? activeRow[s.dataKey] : undefined;
          return (
            <span
              key={s.dataKey}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                opacity: isHidden ? 0.4 : (s.opacity ?? 1),
                userSelect: 'none',
              }}
            >
              <button
                type="button"
                onClick={() => toggleSeries(idx, s.dataKey)}
                title={isHidden ? `Show ${s.label}` : `Hide ${s.label}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '1px 4px',
                  borderRadius: 4,
                  border: 'none',
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                <span
                  style={{
                    width: 12,
                    height: 0,
                    borderTop: `2.5px ${s.dash ? 'dashed' : 'solid'} ${s.color}`,
                    display: 'inline-block',
                  }}
                />
                <span>{s.label}</span>
                {typeof val === 'number' && Number.isFinite(val) && (
                  <span style={{ fontFamily: 'monospace', color: s.color }}>
                    {fmtNum(val)}
                    {yValueUnit}
                  </span>
                )}
              </button>
              {s.removableExprId && onRemoveExpression && (
                <button
                  type="button"
                  onClick={() => onRemoveExpression(s.removableExprId!)}
                  title="Remove expression trace"
                  aria-label={`Remove ${s.label}`}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#ef4444',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: 13,
                    padding: '0 2px',
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              )}
            </span>
          );
        })}
        {isZoomed && xBounds && (
          <button
            type="button"
            onClick={() => {
              if (uplotRef.current && xBounds[1] > xBounds[0]) {
                uplotRef.current.setScale('x', { min: xBounds[0], max: xBounds[1] });
              }
            }}
            style={{
              marginLeft: 'auto',
              padding: '2px 8px',
              borderRadius: 4,
              border: `1px solid ${isOscilloscope ? '#22c55e' : '#cbd5e1'}`,
              background: isOscilloscope ? '#052e16' : '#f8fafc',
              color: isOscilloscope ? '#4ade80' : '#0f172a',
              fontSize: 10.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reset Zoom
          </button>
        )}
      </div>

      {/* Canvas plot mount target */}
      <div
        ref={hostRef}
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          position: 'relative',
          cursor: isCursorMode ? 'crosshair' : undefined,
        }}
      />
    </div>
  );
};
