import React from 'react';
import type Konva from 'konva';
import { Group, Rect, Text, Path } from 'react-konva';
import { useSchematicStore } from '../../store/useSchematicStore';
import { useShallow } from 'zustand/react/shallow';
import { getSpiceNodeForPoint } from '../../utils/netlister';
import { formatProbeBadge, summarizeSignalSeries } from '../../utils/probeMetrics';

interface VoltageProbeProps {
  id: string;
  position: { x: number, y: number };
}

export const VoltageProbe: React.FC<VoltageProbeProps> = ({ id, position }) => {
  const { simulationBuffer, playbackTime, isPlaying, components, wires, selectedProbeId, setSelectedProbe } =
    useSchematicStore(
      useShallow((s) => ({
        simulationBuffer: s.simulationBuffer,
        playbackTime: s.playbackTime,
        isPlaying: s.isPlaying,
        components: s.components,
        wires: s.wires,
        selectedProbeId: s.selectedProbeId,
        setSelectedProbe: s.setSelectedProbe,
      })),
    );
  
  // Calculate Spice Node at this position
  const spiceNode = React.useMemo(() => {
    return getSpiceNodeForPoint(position, components, wires);
  }, [position, components, wires]);

  let valueDisplay = "V: --";
  
  if (simulationBuffer && simulationBuffer.length > 0) {
    const isAc = simulationBuffer.__plotType === 'ac';
    const isScrubbing = isPlaying || (Number.isFinite(playbackTime) && playbackTime > 0);
    const summary = summarizeSignalSeries(
      simulationBuffer,
      [`v(${spiceNode})`, `V(${spiceNode})`, `v(${spiceNode.toLowerCase()})`],
      playbackTime,
    );
    if (summary) {
      valueDisplay = formatProbeBadge(summary, 'voltage', isAc, isScrubbing);
    } else if (spiceNode === '0') {
      valueDisplay = '0.00V';
    }
  } else if (spiceNode === '0') {
    valueDisplay = '0.00V'; // Ground is always 0
  }

  return (
    <Group 
      x={position.x} 
      y={position.y} 
      draggable
      onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
        const x = Math.round(e.target.x() / 10) * 10; // SNAP_GRID
        const y = Math.round(e.target.y() / 10) * 10;
        e.target.position({ x, y });
        useSchematicStore.getState().updateProbePosition(id, { x, y });
      }}
      onClick={(e: Konva.KonvaEventObject<MouseEvent>) => {
        e.cancelBubble = true;
        setSelectedProbe(id);
      }}
    >
      {/* Selection Box */}
      {selectedProbeId === id && (
        <Rect
          x={-42}
          y={-48}
          width={84}
          height={50}
          stroke="#3b82f6"
          strokeWidth={2}
          dash={[4, 4]}
        />
      )}
      {/* Probe pointer */}
      <Path
        data="M 0 0 L -10 -20 L 10 -20 Z"
        fill="#10b981" // Emerald green
        stroke="#047857"
        strokeWidth={1}
      />
      {/* Value Box */}
      <Rect
        x={-39}
        y={-45}
        width={78}
        height={22}
        fill="#ecfdf5"
        stroke="#10b981"
        strokeWidth={2}
        cornerRadius={4}
        shadowColor="rgba(0,0,0,0.2)"
        shadowBlur={4}
        shadowOffsetY={2}
      />
      <Text
        x={-39}
        y={-40}
        width={78}
        text={valueDisplay}
        fontSize={11}
        fontFamily="monospace"
        fill="#065f46"
        align="center"
        fontStyle="bold"
      />
      {/* ID Label */}
      <Text
        x={-39}
        y={-60}
        width={78}
        text={id}
        fontSize={10}
        fill="#6b7280"
        align="center"
      />
    </Group>
  );
};
