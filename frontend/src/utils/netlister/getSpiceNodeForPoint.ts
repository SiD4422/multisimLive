import type { SchematicComponent, Wire, Point } from '../../store/useSchematicStore';
import { buildCircuitNetMap } from './buildCircuitNetMap';
import { toGridNode } from './utils';

export function getSpiceNodeForPoint(p: Point, components: SchematicComponent[], wires: Wire[]): string {
  return buildCircuitNetMap(components, wires, p).getNodeId(toGridNode(p));
}
