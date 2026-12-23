import type { Point, SchematicComponent, Wire } from '../../store/useSchematicStore';
import { getComponentPins } from './getComponentPins';
import { isPointOnSegment, PIN_TOLERANCE, toGridNode, type NetlistPoint } from './utils';

export interface ResolvedCircuitNets {
  getNodeId: (gridNode: string) => string;
}

/**
 * Resolves geometric wires, component pins, NetLabels, and Ground symbols into
 * deterministic SPICE node IDs ('0' for ground, '1'..N for active nets, 'NC_*' for unconnected).
 * Shared by both generateNetlist and getSpiceNodeForPoint so Voltage probes always match SPICE nodes.
 */
export function buildCircuitNetMap(
  components: SchematicComponent[],
  wires: Wire[],
  probePoint?: Point,
): ResolvedCircuitNets {
  const nets: Set<string>[] = [];

  const allPins: { id: string; gridNode: string; p: Point }[] = [];
  components.forEach((comp) => {
    if (comp.type === 'TextAnnotation' || comp.type === 'Ammeter') return;
    if (probePoint && comp.type === 'Ground') return;
    const pins = getComponentPins(comp);
    pins.forEach((pin) => {
      if (pin.p) {
        allPins.push({ id: pin.id, gridNode: pin.gridNode, p: pin.p });
      }
    });
  });

  const probeGridNode = probePoint ? toGridNode(probePoint) : null;

  wires.forEach((wire) => {
    const gridPoints = wire.points.map(toGridNode);

    for (let i = 0; i < wire.points.length - 1; i++) {
      const p1 = wire.points[i];
      const p2 = wire.points[i + 1];

      allPins.forEach((pin) => {
        if ((p1 as NetlistPoint)._isFake && Math.abs(pin.p.x - p1.x) < 1 && Math.abs(pin.p.y - p1.y) < 1) return;
        if (isPointOnSegment(pin.p, p1, p2, PIN_TOLERANCE)) {
          gridPoints.push(pin.gridNode);
        }
      });

      wires.forEach((otherWire) => {
        if (otherWire === wire) return;
        otherWire.points.forEach((otherPt) => {
          if ((otherPt as NetlistPoint)._isFake) return;
          if ((p1 as NetlistPoint)._isFake && Math.abs(otherPt.x - p1.x) < 1 && Math.abs(otherPt.y - p1.y) < 1) return;
          if (isPointOnSegment(otherPt, p1, p2, PIN_TOLERANCE)) {
            gridPoints.push(toGridNode(otherPt));
          }
        });
      });

      if (probePoint && probeGridNode && isPointOnSegment(probePoint, p1, p2)) {
        gridPoints.push(probeGridNode);
      }
    }

    const connectedNetIndices: number[] = [];
    gridPoints.forEach((gp) => {
      nets.forEach((net, idx) => {
        if (net.has(gp) && !connectedNetIndices.includes(idx)) {
          connectedNetIndices.push(idx);
        }
      });
    });

    if (connectedNetIndices.length > 0) {
      const masterNetIndex = connectedNetIndices[0];
      gridPoints.forEach((gp) => nets[masterNetIndex].add(gp));
      for (let i = 1; i < connectedNetIndices.length; i++) {
        const idxToMerge = connectedNetIndices[i];
        nets[idxToMerge].forEach((gp) => nets[masterNetIndex].add(gp));
        nets[idxToMerge].clear();
      }
    } else {
      nets.push(new Set(gridPoints));
    }
  });

  let finalNets = nets.filter((net) => net.size > 0);

  const mergeNetGroup = (currentNets: Set<string>[], groupNodes: Set<string>): Set<string>[] => {
    const merged = new Set<string>(groupNodes);
    const remaining: Set<string>[] = [];
    for (const net of currentNets) {
      let overlaps = false;
      for (const gn of net) {
        if (merged.has(gn)) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) {
        net.forEach((gp) => merged.add(gp));
      } else {
        remaining.push(net);
      }
    }
    remaining.push(merged);
    return remaining;
  };

  // Merge nets connected via 3-pin Junction components
  const junctionComponents = components.filter((c) => c.type === 'Junction');
  for (const junc of junctionComponents) {
    const jPins = getComponentPins(junc);
    const jGridSet = new Set(jPins.map((p) => p.gridNode));
    const groupNodes = new Set<string>();
    let hasConnection = false;

    for (const jPin of jPins) {
      for (const net of finalNets) {
        if (net.has(jPin.gridNode)) {
          hasConnection = true;
          net.forEach((gp) => groupNodes.add(gp));
        }
      }
      if (jPin.p) {
        for (const other of allPins) {
          if (!jGridSet.has(other.gridNode) && isPointOnSegment(other.p, jPin.p, jPin.p, PIN_TOLERANCE)) {
            hasConnection = true;
            groupNodes.add(other.gridNode);
          }
        }
      }
    }

    if (hasConnection) {
      jGridSet.forEach((gn) => groupNodes.add(gn));
      finalNets = mergeNetGroup(finalNets, groupNodes);
    }
  }

  // Merge nets connected via electrical NetLabel components sharing the same net name
  const labelComponents = components.filter((c) => c.type === 'NetLabel' && c.value?.trim());
  if (labelComponents.length > 0) {
    const labelGroups = new Map<string, Set<string>>();
    for (const lbl of labelComponents) {
      const lblName = (lbl.value || '').trim().toUpperCase();
      if (!lblName) continue;
      const pins = getComponentPins(lbl);
      const pin = pins[0];
      if (!pin) continue;

      let netIdx = finalNets.findIndex((net) => net.has(pin.gridNode));
      if (netIdx === -1) {
        const directMatches = [pin.gridNode];
        if (pin.p) {
          for (const other of allPins) {
            if (isPointOnSegment(other.p, pin.p, pin.p, PIN_TOLERANCE)) {
              directMatches.push(other.gridNode);
            }
          }
        }
        finalNets.push(new Set(directMatches));
        netIdx = finalNets.length - 1;
      }

      if (!labelGroups.has(lblName)) labelGroups.set(lblName, new Set());
      const groupNodes = labelGroups.get(lblName)!;
      finalNets[netIdx].forEach((gp) => groupNodes.add(gp));
      groupNodes.add(pin.gridNode);
    }

    for (const groupNodes of labelGroups.values()) {
      finalNets = mergeNetGroup(finalNets, groupNodes);
    }
  }

  // Find Ground nodes (Node 0)
  const groundNodes = new Set<string>();
  const isGroundLike = (c: SchematicComponent) =>
    c.type === 'Ground' || (c.type === 'NetLabel' && /^(0|GND)$/i.test(c.value?.trim() || ''));
  const hasGroundComponents = components.some(isGroundLike);

  components.filter(isGroundLike).forEach((c) => {
    const pins = getComponentPins(c);
    pins.forEach((pin) => {
      groundNodes.add(pin.gridNode);
      wires.forEach((wire) => {
        for (let i = 0; i < wire.points.length - 1; i++) {
          if (pin.p && isPointOnSegment(pin.p, wire.points[i], wire.points[i + 1])) {
            wire.points.forEach((wp) => groundNodes.add(toGridNode(wp)));
          }
        }
        wire.points.forEach((wp) => {
          if (toGridNode(wp) === pin.gridNode) {
            wire.points.forEach((wp2) => groundNodes.add(toGridNode(wp2)));
          }
        });
      });
    });
  });

  // Expand groundNodes transitively: any net containing a groundNode is entirely ground
  finalNets.forEach((net) => {
    let hasGround = false;
    net.forEach((gn) => {
      if (groundNodes.has(gn)) hasGround = true;
    });
    if (hasGround) net.forEach((gn) => groundNodes.add(gn));
  });

  // Assign stable node IDs: ground net -> "0", then numbered 1,2,3... for the rest
  let nodeCounter = 1;
  const netIdMap = new Map<number, string>();
  let groundNetIndex = -1;
  finalNets.forEach((net, idx) => {
    let isGround = false;
    net.forEach((gn) => {
      if (groundNodes.has(gn)) isGround = true;
    });
    if (isGround) {
      netIdMap.set(idx, '0');
      groundNetIndex = idx;
    }
  });
  if (!hasGroundComponents && groundNetIndex === -1 && finalNets.length > 0) {
    netIdMap.set(0, '0');
  }
  finalNets.forEach((_, idx) => {
    if (!netIdMap.has(idx)) {
      netIdMap.set(idx, `${nodeCounter++}`);
    }
  });

  const getNodeId = (gridNode: string): string => {
    if (groundNodes.has(gridNode)) return '0';
    const netIndex = finalNets.findIndex((net) => net.has(gridNode));
    if (netIndex !== -1) {
      return netIdMap.get(netIndex) ?? `NC_${gridNode.replace(',', '_')}`;
    }
    return `NC_${gridNode.replace(',', '_')}`;
  };

  return { getNodeId };
}
