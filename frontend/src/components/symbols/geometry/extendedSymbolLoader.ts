import type { SchematicComponent } from '../../../store/useSchematicStore';
import type { SymbolPrimitiveGeometry } from '../symbolGeometryTypes';

export type ExtendedSymbolBuilder = (
  component: SchematicComponent,
  strokeColor: string,
) => SymbolPrimitiveGeometry | null;

let cachedBuilder: ExtendedSymbolBuilder | null = null;
let inflightLoad: Promise<ExtendedSymbolBuilder> | null = null;
const listeners = new Set<() => void>();

export function getCachedExtendedSymbolBuilder(): ExtendedSymbolBuilder | null {
  return cachedBuilder;
}

export function loadExtendedSymbolBuilder(): Promise<ExtendedSymbolBuilder> {
  if (cachedBuilder) return Promise.resolve(cachedBuilder);
  if (!inflightLoad) {
    inflightLoad = import('./extendedIcSymbols').then((mod) => {
      cachedBuilder = mod.buildExtendedSymbolGeometry;
      listeners.forEach((cb) => cb());
      return cachedBuilder;
    });
  }
  return inflightLoad;
}

export function subscribeExtendedSymbols(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
