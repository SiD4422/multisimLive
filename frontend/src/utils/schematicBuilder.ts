import { getComponentPins } from './netlister/getComponentPins';
import type { Point, Probe, SchematicComponent, Wire } from '../store/useSchematicStore';

export type SchematicAnalysisMode = 'transient' | 'ac' | 'dc' | 'op';

export interface TransientAnalysisSettings {
  endTime: string;
  step: string;
}

export interface AcAnalysisSettings {
  fStart: string;
  fStop: string;
  points: string;
}

export interface DcAnalysisSettings {
  source: string;
  start: string;
  stop: string;
  step: string;
}

export interface BuiltSchematicPayload {
  components: SchematicComponent[];
  wires: Wire[];
  probes: Probe[];
  scale: number;
  stagePos: Point;
  analysisMode: SchematicAnalysisMode;
  transientSettings?: TransientAnalysisSettings;
  acSettings?: AcAnalysisSettings;
  dcSettings?: DcAnalysisSettings;
}

export type PinRef = readonly [compId: string, pinId: string];

function samePoint(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;
}

/**
 * Fluent helper for constructing pin-accurate, netlister-verified schematics
 * without manual pixel arithmetic.
 */
export class SchematicBuilder {
  private readonly components: SchematicComponent[] = [];
  private readonly wires: Wire[] = [];
  private readonly probes: Probe[] = [];
  private readonly compMap = new Map<string, SchematicComponent>();
  private readonly pinCache = new Map<string, Map<string, Point>>();
  private wireSeq = 0;
  private groundSeq = 0;
  private probeSeq = 0;
  private labelSeq = 0;

  add(
    id: string,
    type: string,
    x: number,
    y: number,
    value = '',
    rotation = 0,
    extra: Partial<Omit<SchematicComponent, 'id' | 'type' | 'position' | 'value' | 'rotation'>> = {},
  ): this {
    if (this.compMap.has(id)) {
      throw new Error(`Duplicate component ID "${id}" in schematic.`);
    }
    const comp: SchematicComponent = {
      id,
      type,
      position: { x, y },
      ...(value ? { value } : {}),
      rotation,
      ...extra,
    };
    this.components.push(comp);
    this.compMap.set(id, comp);
    this.pinCache.delete(id);
    return this;
  }

  pin(compId: string, pinId: string): Point {
    let map = this.pinCache.get(compId);
    if (!map) {
      const comp = this.compMap.get(compId);
      if (!comp) {
        throw new Error(`Unknown component "${compId}".`);
      }
      map = new Map<string, Point>();
      for (const p of getComponentPins(comp)) {
        if (p.p) {
          map.set(p.id, { x: Math.round(p.p.x), y: Math.round(p.p.y) });
        }
      }
      this.pinCache.set(compId, map);
    }
    const pt = map.get(pinId);
    if (!pt) {
      const available = [...map.keys()].join(', ');
      throw new Error(`Unknown pin "${pinId}" on component "${compId}" (available: ${available}).`);
    }
    return { x: pt.x, y: pt.y };
  }

  wirePts(...points: Point[]): this {
    const deduped: Point[] = [];
    for (const pt of points) {
      const rounded = { x: Math.round(pt.x), y: Math.round(pt.y) };
      const last = deduped[deduped.length - 1];
      if (!last || !samePoint(last, rounded)) {
        deduped.push(rounded);
      }
    }
    if (deduped.length >= 2) {
      this.wires.push({ id: `W${++this.wireSeq}`, points: deduped });
    }
    return this;
  }

  connect(
    fromCompId: string,
    fromPinId: string,
    toCompId: string,
    toPinId: string,
    route: 'hv' | 'vh' | 'direct' = 'hv',
  ): this {
    const p1 = this.pin(fromCompId, fromPinId);
    const p2 = this.pin(toCompId, toPinId);
    if (samePoint(p1, p2) || p1.x === p2.x || p1.y === p2.y || route === 'direct') {
      return this.wirePts(p1, p2);
    }
    const corner = route === 'hv' ? { x: p2.x, y: p1.y } : { x: p1.x, y: p2.y };
    return this.wirePts(p1, corner, p2);
  }

  /**
   * Routes out horizontally to `viaX`, moves vertically, then enters `toPinId`,
   * keeping away from stacked IC pin columns.
   */
  connectViaX(
    fromCompId: string,
    fromPinId: string,
    toCompId: string,
    toPinId: string,
    viaX: number,
  ): this {
    const p1 = this.pin(fromCompId, fromPinId);
    const p2 = this.pin(toCompId, toPinId);
    return this.wirePts(p1, { x: viaX, y: p1.y }, { x: viaX, y: p2.y }, p2);
  }

  /**
   * Routes vertically to `viaY`, moves horizontally, then enters `toPinId`.
   */
  connectViaY(
    fromCompId: string,
    fromPinId: string,
    toCompId: string,
    toPinId: string,
    viaY: number,
  ): this {
    const p1 = this.pin(fromCompId, fromPinId);
    const p2 = this.pin(toCompId, toPinId);
    return this.wirePts(p1, { x: p1.x, y: viaY }, { x: p2.x, y: viaY }, p2);
  }

  connectNet(hub: Point, ...pins: PinRef[]): this {
    for (const [compId, pinId] of pins) {
      const target = this.pin(compId, pinId);
      if (samePoint(target, hub)) continue;
      if (target.x === hub.x || target.y === hub.y) {
        this.wirePts(target, hub);
      } else {
        this.wirePts(target, { x: target.x, y: hub.y }, hub);
      }
    }
    return this;
  }

  gnd(x: number, y: number): this {
    return this.add(`G${++this.groundSeq}`, 'Ground', x, y, '', 0);
  }

  gndPin(compId: string, pinId = '2', dy = 40): this {
    const p = this.pin(compId, pinId);
    const gx = p.x;
    const gy = p.y + dy;
    this.gnd(gx, gy);
    if (dy !== 0) {
      this.wirePts(p, { x: gx, y: gy });
    }
    return this;
  }

  netLabel(compId: string, pinId: string, name: string, offsetX = 0, offsetY = 0): this {
    const p = this.pin(compId, pinId);
    const lx = p.x + offsetX;
    const ly = p.y + offsetY;
    this.add(`LBL${++this.labelSeq}`, 'NetLabel', lx, ly, name, 0);
    if (offsetX !== 0 || offsetY !== 0) {
      this.wirePts(p, { x: lx, y: ly });
    }
    return this;
  }

  probeV(compId: string, pinId: string): this {
    const p = this.pin(compId, pinId);
    this.probes.push({ id: `PRB${++this.probeSeq}`, position: p, type: 'Voltage' });
    return this;
  }

  probeAt(x: number, y: number): this {
    this.probes.push({ id: `PRB${++this.probeSeq}`, position: { x: Math.round(x), y: Math.round(y) }, type: 'Voltage' });
    return this;
  }

  componentCount(): number {
    return this.components.length;
  }

  build(options: {
    analysisMode?: SchematicAnalysisMode;
    transientSettings?: TransientAnalysisSettings;
    acSettings?: AcAnalysisSettings;
    dcSettings?: DcAnalysisSettings;
    scale?: number;
  } = {}): BuiltSchematicPayload {
    return {
      components: this.components,
      wires: this.wires,
      probes: this.probes,
      scale: options.scale ?? 1,
      stagePos: { x: 0, y: 0 },
      analysisMode: options.analysisMode ?? 'transient',
      ...(options.transientSettings ? { transientSettings: options.transientSettings } : {}),
      ...(options.acSettings ? { acSettings: options.acSettings } : {}),
      ...(options.dcSettings ? { dcSettings: options.dcSettings } : {}),
    };
  }
}
