import { importSpiceNetlist, type ImportResult } from './spiceImporter';

interface AscSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface AscFlag {
  x: number;
  y: number;
  name: string;
}

interface AscSymbolInstance {
  sym: string;
  x: number;
  y: number;
  orient: string;
  instName?: string;
  value?: string;
  value2?: string;
}

interface PinCandidateSet {
  spicePrefix: 'R' | 'C' | 'L' | 'V' | 'I' | 'D' | 'Q' | 'M' | 'X';
  modelOverride?: string;
  defaultValue: string;
  layouts: Array<Array<{ x: number; y: number }>>;
}

const SYMBOL_CATALOG: Record<string, PinCandidateSet> = {
  res: {
    spicePrefix: 'R',
    defaultValue: '1k',
    layouts: [
      [{ x: 16, y: 16 }, { x: 16, y: 96 }],
      [{ x: 0, y: -32 }, { x: 0, y: 32 }],
      [{ x: 0, y: 16 }, { x: 0, y: 96 }],
    ],
  },
  res2: {
    spicePrefix: 'R',
    defaultValue: '1k',
    layouts: [
      [{ x: 16, y: 16 }, { x: 16, y: 96 }],
      [{ x: 0, y: -32 }, { x: 0, y: 32 }],
    ],
  },
  cap: {
    spicePrefix: 'C',
    defaultValue: '1u',
    layouts: [
      [{ x: 16, y: 0 }, { x: 16, y: 64 }],
      [{ x: 0, y: -32 }, { x: 0, y: 32 }],
    ],
  },
  polcap: {
    spicePrefix: 'C',
    defaultValue: '10u',
    layouts: [
      [{ x: 16, y: 0 }, { x: 16, y: 64 }],
      [{ x: 0, y: -32 }, { x: 0, y: 32 }],
    ],
  },
  ind: {
    spicePrefix: 'L',
    defaultValue: '1m',
    layouts: [
      [{ x: 16, y: 16 }, { x: 16, y: 96 }],
      [{ x: 0, y: 0 }, { x: 0, y: 64 }],
    ],
  },
  ind2: {
    spicePrefix: 'L',
    defaultValue: '1m',
    layouts: [
      [{ x: 16, y: 16 }, { x: 16, y: 96 }],
      [{ x: 0, y: 0 }, { x: 0, y: 64 }],
    ],
  },
  voltage: {
    spicePrefix: 'V',
    defaultValue: '5',
    layouts: [
      [{ x: 0, y: 16 }, { x: 0, y: 96 }],
      [{ x: 0, y: -32 }, { x: 0, y: 32 }],
    ],
  },
  current: {
    spicePrefix: 'I',
    defaultValue: '1',
    layouts: [
      [{ x: 0, y: 0 }, { x: 0, y: 80 }],
      [{ x: 0, y: 16 }, { x: 0, y: 96 }],
    ],
  },
  diode: {
    spicePrefix: 'D',
    defaultValue: 'D',
    layouts: [
      [{ x: 16, y: 0 }, { x: 16, y: 64 }],
      [{ x: 0, y: 0 }, { x: 0, y: 64 }],
    ],
  },
  schottky: {
    spicePrefix: 'D',
    defaultValue: '1N5819',
    layouts: [
      [{ x: 16, y: 0 }, { x: 16, y: 64 }],
    ],
  },
  zener: {
    spicePrefix: 'D',
    defaultValue: 'BZX55C5V1',
    layouts: [
      [{ x: 16, y: 64 }, { x: 16, y: 0 }],
      [{ x: 16, y: 0 }, { x: 16, y: 64 }],
    ],
  },
  led: {
    spicePrefix: 'D',
    defaultValue: 'LED',
    layouts: [
      [{ x: 16, y: 0 }, { x: 16, y: 64 }],
    ],
  },
  npn: {
    spicePrefix: 'Q',
    defaultValue: '2N2222A',
    layouts: [
      [{ x: 64, y: 0 }, { x: 0, y: 48 }, { x: 64, y: 96 }],
    ],
  },
  pnp: {
    spicePrefix: 'Q',
    defaultValue: '2N2907A',
    layouts: [
      [{ x: 64, y: 96 }, { x: 0, y: 48 }, { x: 64, y: 0 }],
    ],
  },
  nmos: {
    spicePrefix: 'M',
    defaultValue: 'IRF540',
    layouts: [
      [{ x: 48, y: 0 }, { x: 0, y: 80 }, { x: 48, y: 96 }],
    ],
  },
  pmos: {
    spicePrefix: 'M',
    defaultValue: 'IRF9540',
    layouts: [
      [{ x: 48, y: 96 }, { x: 0, y: 80 }, { x: 48, y: 0 }],
    ],
  },
  opamp: {
    spicePrefix: 'X',
    modelOverride: 'IDEAL_OPAMP',
    defaultValue: 'IDEAL_OPAMP',
    layouts: [
      // LTspice opamp.asy: IN+=(-32,80), IN-=(-32,48), OUT=(32,64)
      [{ x: -32, y: 80 }, { x: -32, y: 48 }, { x: 32, y: 64 }],
    ],
  },
  opamp2: {
    spicePrefix: 'X',
    modelOverride: 'LM741',
    defaultValue: 'LM741',
    layouts: [
      // LTspice opamp2.asy: IN+=(-32,48), IN-=(-32,80), V+=(0,32), V-=(0,96), OUT=(32,64)
      [{ x: -32, y: 48 }, { x: -32, y: 80 }, { x: 0, y: 32 }, { x: 0, y: 96 }, { x: 32, y: 64 }],
    ],
  },
};

function transformOffset(dx: number, dy: number, orient: string): { dx: number; dy: number } {
  switch (orient.toUpperCase()) {
    case 'R90':
      return { dx: -dy, dy: dx };
    case 'R180':
      return { dx: -dx, dy: -dy };
    case 'R270':
      return { dx: dy, dy: -dx };
    case 'M0':
      return { dx: -dx, dy };
    case 'M90':
      return { dx: dy, dy: dx };
    case 'M180':
      return { dx: dx, dy: -dy };
    case 'M270':
      return { dx: -dy, dy: -dx };
    case 'R0':
    default:
      return { dx, dy };
  }
}

function pointKey(x: number, y: number): string {
  return `${Math.round(x)},${Math.round(y)}`;
}

function isPointOnAxisSegment(px: number, py: number, s: AscSegment): boolean {
  const minX = Math.min(s.x1, s.x2);
  const maxX = Math.max(s.x1, s.x2);
  const minY = Math.min(s.y1, s.y2);
  const maxY = Math.max(s.y1, s.y2);
  if (px < minX || px > maxX || py < minY || py > maxY) return false;
  if (s.x1 === s.x2 && s.y1 === s.y2) return px === s.x1 && py === s.y1;
  // Cross product zero for general orthogonal or diagonal segment
  const cross = (px - s.x1) * (s.y2 - s.y1) - (py - s.y1) * (s.x2 - s.x1);
  return Math.abs(cross) < 1e-3;
}

function normalizeAscValue(raw: string): string {
  return raw
    .trim()
    .replace(/\u00b5|\u03bc/g, 'u')
    .replace(/\u03a9|ohm/gi, '')
    .trim();
}

export function looksLikeLtspiceAsc(text: string): boolean {
  const lines = text.split(/\r?\n/);
  const hasVersion = lines.some((l) => /^\s*Version\s+\d+/i.test(l));
  const hasAscDirective = lines.some((l) => /^\s*(?:SHEET|WIRE|SYMBOL|FLAG)\s+/i.test(l));
  return hasVersion && hasAscDirective;
}

export function ltspiceAscToSpiceNetlist(ascText: string): {
  netlist: string;
  warnings: string[];
  directives: string[];
} {
  const wires: AscSegment[] = [];
  const flags: AscFlag[] = [];
  const symbols: AscSymbolInstance[] = [];
  const directives: string[] = [];
  const warnings: string[] = [];

  let currentSymbol: AscSymbolInstance | null = null;

  for (const rawLine of ascText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('WIRE ')) {
      currentSymbol = null;
      const parts = line.split(/\s+/);
      if (parts.length >= 5) {
        const [x1, y1, x2, y2] = parts.slice(1, 5).map(Number);
        if ([x1, y1, x2, y2].every(Number.isFinite)) {
          wires.push({ x1, y1, x2, y2 });
        }
      }
    } else if (line.startsWith('FLAG ')) {
      currentSymbol = null;
      const parts = line.split(/\s+/);
      if (parts.length >= 4) {
        const x = Number(parts[1]);
        const y = Number(parts[2]);
        const name = parts.slice(3).join('_').trim();
        if (Number.isFinite(x) && Number.isFinite(y) && name) {
          flags.push({ x, y, name });
        }
      }
    } else if (line.startsWith('SYMBOL ')) {
      const parts = line.split(/\s+/);
      if (parts.length >= 5) {
        const symRaw = parts[1];
        const symBase = symRaw.replace(/^.*[/\\]/, '').toLowerCase();
        const x = Number(parts[2]);
        const y = Number(parts[3]);
        const orient = parts[4] || 'R0';
        if (Number.isFinite(x) && Number.isFinite(y)) {
          currentSymbol = { sym: symBase, x, y, orient };
          symbols.push(currentSymbol);
        }
      }
    } else if (line.startsWith('SYMATTR ') && currentSymbol) {
      const rest = line.slice('SYMATTR '.length).trimStart();
      const splitIdx = rest.search(/\s/);
      if (splitIdx > 0) {
        const attrKey = rest.slice(0, splitIdx);
        const attrVal = rest.slice(splitIdx).trim();
        if (attrVal) {
          if (attrKey === 'InstName') currentSymbol.instName = attrVal;
          else if (attrKey === 'Value') currentSymbol.value = attrVal;
          else if (attrKey === 'Value2') currentSymbol.value2 = attrVal;
        }
      }
    } else if (line.startsWith('TEXT ')) {
      currentSymbol = null;
      const bangIdx = line.indexOf('!');
      if (bangIdx !== -1) {
        const dirText = line.slice(bangIdx + 1).trim();
        for (const chunk of dirText.split('\\n')) {
          for (const sub of chunk.split(/;\s*(?=\.)/)) {
            const clean = sub.replace(/^;\s*/, '').trim();
            if (clean.startsWith('.')) {
              directives.push(clean);
            }
          }
        }
      }
    } else if (line.startsWith('SHEET ') || line.startsWith('Version ')) {
      currentSymbol = null;
    }
  }

  // Collect all geometric vertices for union-find net clustering
  const coordIndex = new Map<string, number>();
  const coords: Array<{ x: number; y: number }> = [];
  const ensureVertex = (x: number, y: number): number => {
    const key = pointKey(x, y);
    const existing = coordIndex.get(key);
    if (existing !== undefined) return existing;
    const idx = coords.length;
    coordIndex.set(key, idx);
    coords.push({ x, y });
    return idx;
  };

  for (const w of wires) {
    ensureVertex(w.x1, w.y1);
    ensureVertex(w.x2, w.y2);
  }
  for (const f of flags) {
    ensureVertex(f.x, f.y);
  }

  // Resolve symbol pins using the layout whose pins best match wire/flag vertices or wire segments
  const knownPoints = new Set<string>(coordIndex.keys());
  const isConnectedPoint = (px: number, py: number) =>
    knownPoints.has(pointKey(px, py)) || wires.some((w) => isPointOnAxisSegment(px, py, w));

  const resolvedInstances: Array<{
    instName: string;
    spec: PinCandidateSet;
    pinVertices: number[];
    valueStr: string;
  }> = [];

  let autoCounter = 1;
  for (const sym of symbols) {
    const spec = SYMBOL_CATALOG[sym.sym];
    if (!spec) {
      warnings.push(`Unsupported LTspice symbol "${sym.sym}" (${sym.instName || 'unnamed'}) skipped.`);
      continue;
    }
    let bestPins: Array<{ x: number; y: number }> | null = null;
    let bestHits = -1;
    for (const candidateLayout of spec.layouts) {
      const worldPins = candidateLayout.map((offset) => {
        const t = transformOffset(offset.x, offset.y, sym.orient);
        return { x: sym.x + t.dx, y: sym.y + t.dy };
      });
      const hits = worldPins.filter((p) => isConnectedPoint(p.x, p.y)).length;
      if (hits > bestHits) {
        bestHits = hits;
        bestPins = worldPins;
      }
    }
    const chosenPins = bestPins ?? [];
    const pinVertices = chosenPins.map((p) => ensureVertex(p.x, p.y));
    const instName = sym.instName || `${spec.spicePrefix}${autoCounter++}`;
    const rawCombinedVal = [sym.value, sym.value2].filter(Boolean).join(' ').trim() || spec.defaultValue;
    const valueStr = normalizeAscValue(rawCombinedVal);
    resolvedInstances.push({ instName, spec, pinVertices, valueStr });
  }

  // Union-find across wires, T-junctions on wires, and identically named FLAGs
  const parent = coords.map((_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const unite = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (const w of wires) {
    const a = ensureVertex(w.x1, w.y1);
    const b = ensureVertex(w.x2, w.y2);
    unite(a, b);
    for (let i = 0; i < coords.length; i++) {
      if (i !== a && i !== b && isPointOnAxisSegment(coords[i].x, coords[i].y, w)) {
        unite(a, i);
      }
    }
  }

  const flagGroups = new Map<string, number[]>();
  for (const f of flags) {
    const idx = ensureVertex(f.x, f.y);
    const normalizedName = f.name === '0' || /^GND$/i.test(f.name) ? '0' : f.name;
    const list = flagGroups.get(normalizedName);
    if (list) list.push(idx);
    else flagGroups.set(normalizedName, [idx]);
  }

  const rootToName = new Map<number, string>();
  for (const [flagName, indices] of flagGroups.entries()) {
    const first = indices[0];
    for (let i = 1; i < indices.length; i++) {
      unite(first, indices[i]);
    }
    const root = find(first);
    if (flagName === '0' || !rootToName.has(root)) {
      rootToName.set(root, flagName);
    }
  }

  let nextNetIdx = 1;
  const netForVertex = (vertexIdx: number): string => {
    const root = find(vertexIdx);
    const named = rootToName.get(root);
    if (named) return named;
    const assigned = `N${String(nextNetIdx++).padStart(3, '0')}`;
    rootToName.set(root, assigned);
    return assigned;
  };

  const lines: string[] = ['* Imported from LTspice .asc'];
  for (const inst of resolvedInstances) {
    const netNames = inst.pinVertices.map(netForVertex);
    if (inst.spec.spicePrefix === 'X') {
      const subName = inst.spec.modelOverride || inst.valueStr || 'IDEAL_OPAMP';
      lines.push(`X_${inst.instName} ${netNames.join(' ')} ${subName}`);
    } else if (inst.spec.spicePrefix === 'M') {
      // M_ID D G S S_SUB MODEL (4 SPICE nodes + model)
      const [d = '0', g = '0', s = '0'] = netNames;
      lines.push(`${inst.instName} ${d} ${g} ${s} ${s} ${inst.valueStr}`);
    } else {
      lines.push(`${inst.instName} ${netNames.join(' ')} ${inst.valueStr}`);
    }
  }

  for (const d of directives) {
    lines.push(d);
  }
  lines.push('.end');

  return {
    netlist: lines.join('\n'),
    warnings,
    directives,
  };
}

export function importLtspiceAsc(ascText: string): ImportResult {
  const { netlist, warnings } = ltspiceAscToSpiceNetlist(ascText);
  const result = importSpiceNetlist(netlist);
  return {
    ...result,
    warnings: [...warnings, ...result.warnings],
  };
}
