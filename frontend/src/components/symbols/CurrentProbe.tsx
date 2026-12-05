import type Konva from 'konva';
import { Group, Text, Path, Rect } from 'react-konva';
import type { Point } from '../../store/useSchematicStore';
import { useSchematicStore } from '../../store/useSchematicStore';
import { useShallow } from 'zustand/react/shallow';
import { formatProbeBadge, summarizeSignalSeries } from '../../utils/probeMetrics';

interface CurrentProbeProps {
  id: string;
  position: Point;
}

export const CurrentProbe: React.FC<CurrentProbeProps> = ({ id, position }) => {
  const { simulationBuffer, playbackTime, isPlaying, selectedProbeId, setSelectedProbe, updateProbePosition } =
    useSchematicStore(
      useShallow((s) => ({
        simulationBuffer: s.simulationBuffer,
        playbackTime: s.playbackTime,
        isPlaying: s.isPlaying,
        selectedProbeId: s.selectedProbeId,
        setSelectedProbe: s.setSelectedProbe,
        updateProbePosition: s.updateProbePosition,
      })),
    );
  
  // ngspice outputs branch current for a voltage source "V_PROBE_PR2" as "v_probe_pr2#branch"
  const idLower = id.toLowerCase();
  const currentKey1 = `v_probe_${idLower}#branch`;   // most common ngspice format
  const currentKey2 = `i(v_probe_${idLower})`;        // alternative format
  const currentKey3 = `v_probe_${id}#branch`;          // uppercase id variant
  
  let currentDisplay = "A: --";
  
  if (simulationBuffer && simulationBuffer.length > 0) {
    const isAc = simulationBuffer.__plotType === 'ac';
    const isScrubbing = isPlaying || (Number.isFinite(playbackTime) && playbackTime > 0);
    const summary = summarizeSignalSeries(
      simulationBuffer,
      [currentKey1, currentKey2, currentKey3],
      playbackTime,
    );
    if (summary) {
      currentDisplay = formatProbeBadge(summary, 'current', isAc, isScrubbing);
    }
  }

  const isSelected = selectedProbeId === id;

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const x = Math.round(e.target.x() / 10) * 10;
    const y = Math.round(e.target.y() / 10) * 10;
    e.target.position({ x, y });
    updateProbePosition(id, { x, y });
  };

  return (
    <Group
      x={position.x}
      y={position.y}
      draggable
      onDragEnd={handleDragEnd}
      onMouseDown={(e) => {
        e.cancelBubble = true;
        setSelectedProbe(id);
      }}
    >
      {/* Selection Box */}
      {isSelected && (
        <Rect
          x={-42}
          y={-58}
          width={84}
          height={60}
          stroke="#3b82f6"
          strokeWidth={2}
          dash={[4, 4]}
        />
      )}
      
      {/* Probe pointer (Anchor Arrow) */}
      <Path
        data="M 0 0 L -10 -20 L 10 -20 Z"
        fill="#10b981"
        stroke="#047857"
        strokeWidth={1}
      />
      
      {/* Value Box (Matches VoltageProbe but offset for the circle) */}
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
        text={currentDisplay}
        fontSize={11}
        fontFamily="monospace"
        fill="#065f46"
        align="center"
        fontStyle="bold"
      />
      
      {/* ID Label */}
      <Text
        x={-35}
        y={-60}
        width={70}
        text={id}
        fontSize={10}
        fill="#6b7280"
        align="center"
      />
    </Group>
  );
};
