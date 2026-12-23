import type { SchematicComponent } from '../../../store/useSchematicStore';
import { createEmptySymbolGeometry, type SymbolPrimitiveGeometry } from '../symbolGeometryTypes';

export function buildCoreSymbolGeometry(
  component: SchematicComponent,
  strokeColor: string,
): SymbolPrimitiveGeometry | null {
  const type = component.type;
  const geom = createEmptySymbolGeometry();
  const { paths, circles, rects, lines, texts } = geom;
  let { pins, labelOffset, valueOffset } = geom;

  // --- PASSIVES ---
  if (type === 'Resistor' || type === 'Potentiometer') {
    // Exact Multisim Translated Polyline
    lines.push({ points: [0, 0, 16.5, 0] }); // Lead 1
    lines.push({ points: [16.5,0, 19.5,-5, 23.5,4, 28.5,-5, 32.5,4, 37.5,-5, 41.5,4, 43.5,0] }); // Zigzag
    lines.push({ points: [43.5, 0, 60, 0] }); // Lead 2
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    if (type === 'Potentiometer') {
      paths.push({ data: "M 30 -20 L 30 -11", fill: "transparent" }); // Wiper line
      paths.push({ data: "M 26.5 -11 L 30 -5 L 33.5 -11 Z", fill: "transparent" }); // Empty arrow head
      pins.push({ x: 30, y: -20 });
      labelOffset = { x: 5, y: -45 }; // Move label further up for slider
    }
  }
  else if (type === 'Load') {
    lines.push({ points: [0, 0, 15, 0] }); // Lead 1
    paths.push({ data: "M 15 -10 L 45 -10 L 45 10 L 15 10 Z", fill: "transparent" }); // Hollow box
    texts.push({ x: 30, y: 3, text: 'LOAD', size: 8 }); // Text inside box
    lines.push({ points: [45, 0, 60, 0] }); // Lead 2
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  else if (type === 'Fuse') {
    // Fuse with large S-curve and small circles
    lines.push({ points: [0, 0, 15, 0] }); // Left wire
    lines.push({ points: [45, 0, 60, 0] }); // Right wire
    circles.push({ x: 17, y: 0, r: 2, fill: "transparent" }); // Left circle
    circles.push({ x: 43, y: 0, r: 2, fill: "transparent" }); // Right circle
    paths.push({ data: "M 19 0 A 6 6 0 0 0 31 0 A 6 6 0 0 1 43 0", fill: "transparent" }); // S-curve
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  else if (type === 'Capacitor') {
    paths.push({ data: "M 0 0 L 25 0 M 25 -10 L 25 10 M 35 -10 L 35 10 M 35 0 L 60 0", fill: "transparent" });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  else if (type === 'Inductor') {
    // Exact Multisim Translated Arcs
    lines.push({ points: [0, 0, 17.5, 0] }); // Lead 1
    paths.push({ data: "M 23.5 0 A 3 4 0 0 0 17.5 0", fill: "transparent" });
    paths.push({ data: "M 29.5 0 A 3 4 0 0 0 23.5 0", fill: "transparent" });
    paths.push({ data: "M 35.5 0 A 3 4 0 0 0 29.5 0", fill: "transparent" });
    paths.push({ data: "M 41.5 0 A 3 4 0 0 0 35.5 0", fill: "transparent" });
    lines.push({ points: [41.5, 0, 60, 0] }); // Lead 2
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  // --- DIODES ---
  else if (type === 'Diode' || type === 'LED' || type === 'DiodeZener' || type === 'DiodeSchottky') {
    // Exact Multisim Translated Diode
    paths.push({ data: "M 23 8 L 36 0 L 23 -8 Z", fill: strokeColor });
    lines.push({ points: [36, 8, 36, -8] });
    lines.push({ points: [0, 0, 23, 0] });
    lines.push({ points: [36, 0, 60, 0] });
    
    if (type === 'DiodeZener') {
      paths.push({ data: "M 32 -8 L 36 -8 L 36 8 L 40 8", fill: "transparent" });
    } else if (type === 'DiodeSchottky') {
      paths.push({ data: "M 32 -8 L 36 -8 L 36 8 L 32 8 M 32 -8 L 32 -4 M 32 8 L 32 4", fill: "transparent" });
    } else if (type === 'LED') {
      paths.push({ data: "M 25 -15 L 18 -22 M 18 -22 L 22 -22 M 18 -22 L 18 -18", fill: "transparent" });
      paths.push({ data: "M 32 -15 L 25 -22 M 25 -22 L 29 -22 M 25 -22 L 25 -18", fill: "transparent" });
      labelOffset = { x: 15, y: -35 };
      valueOffset = { x: 15, y: 15 };
    }
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  // --- SCR / THYRISTOR ---
  else if (type === 'ThyristorSCR') {
    // Diode body: anode → cathode
    paths.push({ data: "M 20 8 L 36 0 L 20 -8 Z", fill: strokeColor }); // Triangle (anode side)
    lines.push({ points: [36, 8, 36, -8] });  // Cathode bar
    lines.push({ points: [0, 0, 20, 0] });    // Anode lead
    lines.push({ points: [36, 0, 55, 0] });   // Cathode lead
    // Gate: angled line from cathode bar downward
    lines.push({ points: [36, 8, 55, 20] });  // Gate wire diagonal
    lines.push({ points: [55, 20, 55, 28] }); // Gate lead down
    pins = [{ x: 0, y: 0 }, { x: 55, y: 0 }, { x: 55, y: 28 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 25 };
  }
  // --- OPTOCOUPLER ---
  else if (type === 'Optocoupler') {
    // Outer box
    paths.push({ data: "M -20 -30 L 40 -30 L 40 30 L -20 30 Z", fill: "#fff" });
    // LED on left side
    paths.push({ data: "M -10 -20 L -2 -12 L -10 -4 Z", fill: strokeColor }); // LED triangle
    lines.push({ points: [-2, -20, -2, -4] }); // LED cathode bar
    lines.push({ points: [-30, -20, -10, -20] }); // Anode lead
    lines.push({ points: [-30, -4, -2, -4] });  // Cathode lead
    // Light arrows going right
    paths.push({ data: "M 4 -16 L 12 -10 M 12 -10 L 9 -10 M 12 -10 L 12 -13", fill: "transparent" });
    paths.push({ data: "M 4 -12 L 12 -6 M 12 -6 L 9 -6 M 12 -6 L 12 -9", fill: "transparent" });
    // Phototransistor on right side
    lines.push({ points: [20, -20, 20, 20] }); // Base vertical line
    lines.push({ points: [20, -16, 30, -20] }); // Collector angle
    lines.push({ points: [30, -20, 30, -30] }); // Collector lead
    lines.push({ points: [20, 16, 30, 20] }); // Emitter angle
    lines.push({ points: [30, 20, 30, 30] }); // Emitter lead
    paths.push({ data: "M 27 12 L 28 17 L 24 17 Z", fill: strokeColor }); // NPN arrow out
    // External leads
    pins = [{ x: -30, y: -20 }, { x: -30, y: -4 }, { x: 30, y: 30 }, { x: 30, y: -30 }];
    labelOffset = { x: 45, y: -35 };
    valueOffset = { x: 45, y: 35 };
  }
  else if (type === 'BridgeRectifier') {
    paths.push({ data: "M 40 -40 L 0 0 L 40 40 L 80 0 Z", fill: "transparent" });
    
    // Diodes
    paths.push({ data: "M 25 -25 L 20 -10 L 10 -20 Z", fill: strokeColor });
    paths.push({ data: "M 30 -20 L 20 -30", fill: "transparent" });
    paths.push({ data: "M 65 15 L 60 30 L 50 20 Z", fill: strokeColor });
    paths.push({ data: "M 70 20 L 60 10", fill: "transparent" });
    paths.push({ data: "M 55 -25 L 70 -20 L 60 -10 Z", fill: strokeColor });
    paths.push({ data: "M 60 -30 L 50 -20", fill: "transparent" });
    paths.push({ data: "M 15 15 L 30 20 L 20 30 Z", fill: strokeColor });
    paths.push({ data: "M 20 10 L 10 20", fill: "transparent" });

    // Leads strictly ordered [Left AC, Right AC, Top +, Bottom -] matching getComponentPins
    paths.push({ data: "M 0 0 L -20 0", fill: "transparent" });
    pins.push({ x: -20, y: 0 });
    paths.push({ data: "M 80 0 L 100 0", fill: "transparent" });
    pins.push({ x: 100, y: 0 });
    paths.push({ data: "M 40 -40 L 40 -60", fill: "transparent" });
    pins.push({ x: 40, y: -60 });
    paths.push({ data: "M 40 40 L 40 60", fill: "transparent" });
    pins.push({ x: 40, y: 60 });

    texts.push({ text: '+', x: 45, y: -55, size: 14 });
    texts.push({ text: '-', x: 47, y: 45, size: 16 });
    texts.push({ text: '~', x: -15, y: -20, size: 14 });
    texts.push({ text: '~', x: 85, y: -20, size: 14 });

    labelOffset = { x: 90, y: -60 };
    valueOffset = { x: 90, y: 60 };
  }
  // --- THREE-PHASE SOURCES ---
  else if (type === 'ThreePhaseDelta' || type === 'ThreePhaseWye') {
    paths.push({ data: "M 15 -25 L 45 -25 L 45 25 L 15 25 Z", fill: "#fff" });
    texts.push({ text: type === 'ThreePhaseWye' ? 'Y' : 'Δ', x: 22, y: -8, size: 22 });
    paths.push({ data: "M 0 -20 L 15 -20 M 45 -20 L 60 -20 M 0 20 L 15 20 M 45 20 L 60 20", fill: "transparent" });
    pins = [{ x: 0, y: -20 }, { x: 60, y: -20 }, { x: 0, y: 20 }, { x: 60, y: 20 }];
    texts.push({ text: 'A', x: 2, y: -29, size: 9 });
    texts.push({ text: 'B', x: 50, y: -29, size: 9 });
    texts.push({ text: 'C', x: 2, y: 12, size: 9 });
    texts.push({ text: 'N', x: 50, y: 12, size: 9 });
    labelOffset = { x: 20, y: -38 };
    valueOffset = { x: 20, y: 30 };
  }
  // --- SOURCES ---
  else if (type === 'DCSource') {
    // Exact Multisim Translated Battery (Rotated)
    lines.push({ points: [0, 0, 21, 0] });
    lines.push({ points: [21, -12, 21, 12] });
    lines.push({ points: [27, -6, 27, 6] });
    lines.push({ points: [33, -12, 33, 12] });
    lines.push({ points: [39, -6, 39, 6] });
    lines.push({ points: [39, 0, 60, 0] });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  else if ((type.includes('Voltage') || type.includes('Current') || type === 'DCCurrent' || type.includes('Noise') || type.includes('Source')) && !type.startsWith('VoltageRegulator') && type !== 'CurrentMirror' && !type.startsWith('Probe')) {
    circles.push({ x: 30, y: 0, r: 18, fill: "#fff" }); // Circle body
    lines.push({ points: [0, 0, 12, 0] });
    lines.push({ points: [48, 0, 60, 0] });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    
    if (type === 'DCCurrent' || type.includes('Current')) {
      // Arrow pointing right (DC current direction)
      paths.push({ data: "M 20 0 L 40 0 M 36 -4 L 40 0 L 36 4", fill: "transparent" });
    } else if (type === 'PulseVoltage' || type === 'ClockVoltage' || type === 'StepVoltage' || type === 'PulseCurrent' || type === 'ClockCurrent' || type === 'StepCurrent') {
      // Square/pulse wave for pulse/clock/step sources
      paths.push({ data: "M 22 4 L 22 -4 L 27 -4 L 27 4 L 32 4 L 32 -4 L 37 -4 L 37 4", fill: "transparent" });
      lines.push({ points: [30, -15, 30, -9] }); // + Vertical
      lines.push({ points: [27, -12, 33, -12] }); // + Horizontal
      lines.push({ points: [27, 12, 33, 12] }); // - Horizontal
    } else if (type === 'ACSource' || type.includes('Voltage') || type.includes('Noise')) {
      // Sine wave for AC/voltage sources
      paths.push({ data: "M 24 0 Q 27 -6 30 0 T 36 0", fill: "transparent" });
      lines.push({ points: [30, -15, 30, -9] }); // + Vertical
      lines.push({ points: [27, -12, 33, -12] }); // + Horizontal
      lines.push({ points: [27, 12, 33, 12] }); // - Horizontal
    }
  }
  // --- TRANSISTORS ---
  else if (type === 'TransistorNPN' || type === 'TransistorPNP') {
    lines.push({ points: [15, -12, 15, 12] }); // Base vertical
    lines.push({ points: [15, -8, 38, -20] }); // Collector angle
    lines.push({ points: [38, -20, 38, -30] }); // Collector lead
    lines.push({ points: [15, 8, 38, 20] }); // Emitter angle
    lines.push({ points: [38, 20, 38, 30] }); // Emitter lead
    lines.push({ points: [0, 0, 15, 0] }); // Base lead
    
    if (type === 'TransistorNPN') {
      paths.push({ data: "M 32 13 L 34 18 L 28 19 Z", fill: strokeColor }); // arrow out
    } else {
      paths.push({ data: "M 22 7 L 17 9 L 21 12 Z", fill: strokeColor }); // arrow in
    }
    pins = [{ x: 0, y: 0 }, { x: 38, y: -30 }, { x: 38, y: 30 }];
    labelOffset = { x: 48, y: -25 };
    valueOffset = { x: 48, y: 20 };
  }
  else if (type === 'MosfetN4' || type === 'MosfetP4') {
    const isPmos = type === 'MosfetP4';
    // 4-terminal IC MOSFET (Gate=left, Drain/Source=top-bottom right, independent Bulk=middle right)
    lines.push({ points: [0, 0, 12, 0] }); // Gate lead
    lines.push({ points: [12, -12, 12, 12] }); // Insulated gate plate
    paths.push({ data: "M 16 -12 L 16 -6 M 16 -3 L 16 3 M 16 6 L 16 12", fill: "transparent" }); // Enhancement channel
    paths.push({ data: "M 40 -20 L 40 -9 L 16 -9", fill: "transparent" }); // Top terminal (D for NMOS, S for PMOS)
    paths.push({ data: "M 40 20 L 40 9 L 16 9", fill: "transparent" }); // Bottom terminal (S for NMOS, D for PMOS)
    lines.push({ points: [16, 0, 40, 0] }); // Independent 4th Bulk (B) lead

    if (!isPmos) {
      // NMOS substrate-to-channel arrow pointing left (inward)
      paths.push({ data: "M 24 -3 L 17 0 L 24 3 Z", fill: strokeColor });
      texts.push({ x: 30, y: -18, text: 'D', size: 7, fill: strokeColor });
      texts.push({ x: 30, y: -9, text: 'B', size: 7, fill: strokeColor });
      texts.push({ x: 30, y: 11, text: 'S', size: 7, fill: strokeColor });
      pins = [{ x: 0, y: 0 }, { x: 40, y: -20 }, { x: 40, y: 20 }, { x: 40, y: 0 }];
    } else {
      // PMOS channel-to-nwell arrow pointing right (outward)
      paths.push({ data: "M 21 -3 L 28 0 L 21 3 Z", fill: strokeColor });
      texts.push({ x: 30, y: -18, text: 'S', size: 7, fill: strokeColor });
      texts.push({ x: 30, y: -9, text: 'B', size: 7, fill: strokeColor });
      texts.push({ x: 30, y: 11, text: 'D', size: 7, fill: strokeColor });
      // Pin order strictly matches getComponentPins [G, D, S, B]
      pins = [{ x: 0, y: 0 }, { x: 40, y: 20 }, { x: 40, y: -20 }, { x: 40, y: 0 }];
    }
    labelOffset = { x: 10, y: -26 };
    valueOffset = { x: -16, y: 21 };
  }
  else if (type === 'MosfetN' || type === 'MosfetP') {
    paths.push({ data: "M 0 0 L 12 0 M 12 -12 L 12 12", fill: "transparent" });
    paths.push({ data: "M 16 -12 L 16 -6 M 16 -3 L 16 3 M 16 6 L 16 12", fill: "transparent" });
    paths.push({ data: "M 38 -30 L 38 -9 L 16 -9", fill: "transparent" });
    paths.push({ data: "M 38 30 L 38 9 L 16 9", fill: "transparent" });
    paths.push({ data: "M 16 0 L 38 0 M 38 0 L 38 30", fill: "transparent" });
    
    if (type === 'MosfetN') {
      paths.push({ data: "M 24 -3 L 16 0 L 24 3 Z", fill: strokeColor }); // arrow in on bulk
    } else {
      paths.push({ data: "M 21 -3 L 29 0 L 21 3 Z", fill: strokeColor }); // arrow out on bulk
    }
    pins = [{ x: 0, y: 0 }, { x: 38, y: -30 }, { x: 38, y: 30 }];
    labelOffset = { x: 48, y: -25 };
    valueOffset = { x: 48, y: 20 };
  }
  else if (type === 'JFET') {
    paths.push({ data: "M 0 0 L 15 0 M 15 -12 L 15 12", fill: "transparent" });
    paths.push({ data: "M 15 -10 L 38 -10 L 38 -30", fill: "transparent" }); // Drain
    paths.push({ data: "M 15 10 L 38 10 L 38 30", fill: "transparent" }); // Source
    paths.push({ data: "M 18 -2 L 15 0 L 18 2 Z", fill: strokeColor }); // Arrow N-Ch
    pins = [{ x: 0, y: 0 }, { x: 38, y: -30 }, { x: 38, y: 30 }];
    labelOffset = { x: 48, y: -25 };
    valueOffset = { x: 48, y: 20 };
  }
  else if (type === 'IGBT') {
    paths.push({ data: "M 0 0 L 10 0 M 10 -12 L 10 12", fill: "transparent" }); // Gate
    paths.push({ data: "M 15 -12 L 15 12", fill: "transparent" }); // Insulation line
    paths.push({ data: "M 15 -8 L 38 -20 L 38 -30", fill: "transparent" }); // Collector
    paths.push({ data: "M 15 8 L 38 20 L 38 30", fill: "transparent" }); // Emitter
    paths.push({ data: "M 32 13 L 34 18 L 28 19 Z", fill: strokeColor }); // Arrow out
    pins = [{ x: 0, y: 0 }, { x: 38, y: -30 }, { x: 38, y: 30 }];
    labelOffset = { x: 48, y: -25 };
    valueOffset = { x: 48, y: 20 };
  }
  // --- INSTRUMENTS ---
  else if (type === 'Voltmeter') {
    circles.push({ x: 0, y: 0, r: 10, fill: "#fff", stroke: strokeColor });
    texts.push({ text: 'V', x: -4, y: -4, size: 10, fill: strokeColor });
    lines.push({ points: [0, -10, 0, -20] });
    lines.push({ points: [0, 10, 0, 20] });
    pins = [{ x: 0, y: -20 }, { x: 0, y: 20 }];
    labelOffset = { x: 15, y: -25 };
  }
  else if (type === 'Ammeter') {
    circles.push({ x: 0, y: 0, r: 10, fill: "#fff", stroke: strokeColor });
    texts.push({ text: 'A', x: -4, y: -4, size: 10, fill: strokeColor });
    lines.push({ points: [-10, 0, -20, 0] });
    lines.push({ points: [10, 0, 20, 0] });
    pins = [{ x: -20, y: 0 }, { x: 20, y: 0 }];
    labelOffset = { x: 15, y: -25 };
  }
  else if (type === 'Wattmeter') {
    circles.push({ x: 0, y: 0, r: 10, fill: "#fff", stroke: strokeColor });
    texts.push({ text: 'W', x: -4, y: -4, size: 10, fill: strokeColor });
    lines.push({ points: [0, -10, 0, -20] });
    lines.push({ points: [0, 10, 0, 20] });
    lines.push({ points: [-9, -4.5, -20, -10] });
    lines.push({ points: [9, 4.5, 20, 10] });
    pins = [{ x: 0, y: -20 }, { x: 0, y: 20 }, { x: -20, y: -10 }, { x: 20, y: 10 }];
    labelOffset = { x: 15, y: -25 };
  }
  // --- GROUND ---
  else if (type === 'Ground') {
    paths.push({ data: "M 0 0 L 0 10 M -12 10 L 12 10 M -8 14 L 8 14 M -4 18 L 4 18", fill: "transparent" });
    pins = [{ x: 0, y: 0 }];
    labelOffset = { x: 15, y: 5 };
  }
  // --- ELECTRICAL NET LABEL ---
  else if (type === 'NetLabel') {
    const labelStr = (component.value || 'NET').trim();
    const flagW = Math.max(30, labelStr.length * 5.2 + 14);
    paths.push({
      data: `M 0 0 L 7 -7 L ${flagW} -7 L ${flagW} 7 L 7 7 Z`,
      fill: '#eff6ff',
      stroke: '#2563eb',
    });
    texts.push({ text: labelStr, x: 9, y: -3.5, size: 7.5, fill: '#1e40af' });
    pins = [{ x: 0, y: 0 }];
    labelOffset = { x: 0, y: -14 };
  }
  // --- JUNCTION (T-junction dot) ---
  else if (type === 'Junction') {
    // A junction is a T-connection node — cross lines with a dot
    lines.push({ points: [-12, 0, 12, 0] }); // Horizontal through-line
    lines.push({ points: [0, 0, 0, 12] });    // Downward stem
    circles.push({ x: 0, y: 0, r: 4, fill: strokeColor }); // Junction dot
    pins = [{ x: -12, y: 0 }, { x: 12, y: 0 }, { x: 0, y: 12 }];
    labelOffset = { x: 15, y: -15 };
  }
  // --- CONNECTOR ---
  else if (type === 'Connector') {
    // Simple 2-pin connector block
    paths.push({ data: "M 10 -10 L 30 -10 L 30 10 L 10 10 Z", fill: "#fff" }); // Box body
    lines.push({ points: [0, 0, 10, 0] });  // Left lead
    lines.push({ points: [30, 0, 40, 0] }); // Right lead
    circles.push({ x: 18, y: 0, r: 3, fill: strokeColor }); // Pin dot left
    circles.push({ x: 24, y: 0, r: 3, fill: strokeColor }); // Pin dot right
    pins = [{ x: 0, y: 0 }, { x: 40, y: 0 }];
    labelOffset = { x: 5, y: -22 };
  }
  // --- TRANSMISSION LINES ---
  else if (type === 'LosslessTransmissionLine' || type === 'LossyTransmissionLine') {
    paths.push({ data: "M 0 0 L 10 0 M 50 0 L 60 0", fill: "transparent" });
    paths.push({ data: "M 10 -15 L 50 -15 L 50 15 L 10 15 Z", fill: "#fdfdfd" }); // Box
    // Ground pins for transmission line
    paths.push({ data: "M 0 -10 L 10 -10 M 0 10 L 10 10 M 50 -10 L 60 -10 M 50 10 L 60 10", fill: "transparent" });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 60, y: -10 }, { x: 60, y: 10 }];
    labelOffset = { x: 20, y: -25 };
  }
  // --- OPAMPS & ANALOG ---
  else if (type.includes('Opamp') || type === 'Comparator' || type === 'OpampLM358' || type === 'OpampTL071') {
    paths.push({ data: "M 10 -20 L 50 0 L 10 20 Z", fill: "#fff" });
    // Inverting / Non-Inverting (+ on top, - on bottom)
    paths.push({ data: "M 0 -10 L 10 -10 M 13 -10 L 17 -10 M 15 -12 L 15 -8", fill: "transparent" }); // Non-inverting (+)
    paths.push({ data: "M 0 10 L 10 10 M 13 10 L 17 10", fill: "transparent" }); // Inverting (-)
    // Output
    paths.push({ data: "M 50 0 L 60 0", fill: "transparent" });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 60, y: 0 }];
    
    if (type === 'Opamp5' || type === 'OpampLM358' || type === 'OpampTL071') {
      paths.push({ data: "M 40 -5 L 40 -20 M 40 5 L 40 20", fill: "transparent" });
      if (type === 'Opamp5') {
        pins.push({ x: 40, y: -20 }, { x: 40, y: 20 });
      } else {
        // getComponentPins & spiceImporter expect [IN+, IN-, VCC, VEE, OUT] for LM358/TL071
        pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 40, y: -20 }, { x: 40, y: 20 }, { x: 60, y: 0 }];
      }
    }
    
    if (type === 'Comparator') {
      paths.push({ data: "M 25 -5 L 35 0 L 25 5", fill: "transparent" });
    }

    // Model label inside symbol body
    if (type === 'OpampLM358') texts.push({ text: 'LM358', x: 12, y: -2, size: 8 });
    if (type === 'OpampTL071') texts.push({ text: 'TL071', x: 12, y: -2, size: 8 });
    
    labelOffset = { x: 20, y: -35 };
    valueOffset = { x: 20, y: 25 };
  }
  // --- SCHMITT TRIGGER ---
  else if (type === 'SchmittTrigger') {
    paths.push({ data: "M 10 -20 L 50 0 L 10 20 Z", fill: "#fff" });
    // Hysteresis symbol inside (square-wave loop)
    paths.push({ data: "M 18 2 L 22 2 L 22 -4 L 28 -4 L 28 2 L 34 2 L 34 -4 L 38 -4", fill: "transparent" });
    // Input leads with +/-
    paths.push({ data: "M 0 -10 L 10 -10 M 13 -10 L 17 -10 M 15 -12 L 15 -8", fill: "transparent" });
    paths.push({ data: "M 0 10 L 10 10 M 13 10 L 17 10", fill: "transparent" });
    // Output
    paths.push({ data: "M 50 0 L 60 0", fill: "transparent" });
    // VCC/VEE supply stubs
    paths.push({ data: "M 40 -5 L 40 -20 M 40 5 L 40 20", fill: "transparent" });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 40, y: -20 }, { x: 40, y: 20 }, { x: 60, y: 0 }];
    labelOffset = { x: 20, y: -35 };
    valueOffset = { x: 20, y: 25 };
  }
  // --- VOLTAGE-CONTROLLED SWITCH ---
  else if (type === 'VCSwitch') {
    // Control port (left, vertical bar)
    paths.push({ data: "M 0 -20 L 20 -20 M 0 20 L 20 20 M 20 -20 L 20 20", fill: "transparent" });
    texts.push({ text: '+', x: 3, y: -24, size: 10 });
    texts.push({ text: '−', x: 3, y: 13, size: 12 });
    // Switch contacts
    paths.push({ data: "M -30 0 L -15 0 M 45 0 L 60 0", fill: "transparent" });
    circles.push({ x: -13, y: 0, r: 2, fill: "transparent" });
    circles.push({ x: 43, y: 0, r: 2, fill: "transparent" });
    paths.push({ data: "M -13 -3 L 40 -12", fill: "transparent" }); // open lever
    texts.push({ text: 'VC', x: 22, y: -17, size: 9 });
    pins = [{ x: 0, y: -20 }, { x: 0, y: 20 }, { x: -30, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 10, y: -45 };
  }
  // --- CONTROLLED SOURCES (VCCS, CCCS, VCVS, CCVS) ---
  else if (type === 'VCCS' || type === 'CCCS' || type === 'VCVS' || type === 'CCVS') {
    const isCurrentOut = type === 'VCCS' || type === 'CCCS';
    const isVoltageIn = type === 'VCCS' || type === 'VCVS';
    paths.push({ data: "M 0 -15 L 15 -15 M 0 15 L 15 15 M 15 -15 L 15 15", fill: "transparent" });
    texts.push({ text: isVoltageIn ? '+' : 'I+', x: 1, y: -23, size: 9 });
    texts.push({ text: isVoltageIn ? '−' : 'I−', x: 1, y: 10, size: 10 });
    // Diamond controlled source body centered at (42, 0)
    paths.push({ data: "M 42 -15 L 55 0 L 42 15 L 29 0 Z", fill: "#fff" });
    if (isCurrentOut) {
      paths.push({ data: "M 42 -7 L 42 7 M 39 -2 L 42 -7 L 45 -2", fill: "transparent" });
    } else {
      texts.push({ text: '+', x: 39, y: -11, size: 9 });
      texts.push({ text: '−', x: 39, y: 2, size: 10 });
    }
    paths.push({ data: "M 42 -15 L 60 -15 M 42 15 L 60 15", fill: "transparent" });
    texts.push({ text: type, x: 18, y: -3, size: 7, fill: '#333' });
    pins = [{ x: 0, y: -15 }, { x: 0, y: 15 }, { x: 60, y: -15 }, { x: 60, y: 15 }];
    labelOffset = { x: 12, y: -35 };
    valueOffset = { x: 12, y: 25 };
  }
  // --- INSTRUMENTATION AMPLIFIER ---
  else if (type === 'InstAmp') {
    paths.push({ data: "M 15 -22 L 45 -22 L 45 22 L 15 22 Z", fill: "#fff" });
    texts.push({ text: 'INA', x: 19, y: -4, size: 11 });
    paths.push({ data: "M 0 -15 L 15 -15 M 0 15 L 15 15", fill: "transparent" });
    texts.push({ text: '+', x: 3, y: -20, size: 10 });
    texts.push({ text: '−', x: 3, y: 10, size: 12 });
    paths.push({ data: "M 30 -22 L 30 -30", fill: "transparent" });
    texts.push({ text: 'REF', x: 20, y: -19, size: 7 });
    paths.push({ data: "M 45 0 L 60 0", fill: "transparent" });
    pins = [{ x: 0, y: -15 }, { x: 0, y: 15 }, { x: 30, y: -30 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -44 };
    valueOffset = { x: 15, y: 28 };
  }
  else if (type === 'Timer555') {
    paths.push({ data: "M 0 -50 L 80 -50 L 80 50 L 0 50 Z", fill: "#fff" });
    
    // Top pin (VCC)
    paths.push({ data: "M 40 -50 L 40 -70", fill: "transparent" });
    pins.push({ x: 40, y: -70 });
    texts.push({ text: 'VCC', x: 30, y: -45, size: 11 });
    
    // Bottom pin (GND)
    paths.push({ data: "M 40 50 L 40 70", fill: "transparent" });
    pins.push({ x: 40, y: 70 });
    texts.push({ text: 'GND', x: 30, y: 35, size: 11 });
    
    // Left pins: y = -40, -20, 0, 20, 40
    const leftYs = [-40, -20, 0, 20, 40];
    const leftLabels = ['RST', 'DIS', 'THR', 'TRI', 'CON'];
    for (let i = 0; i < 5; i++) {
      paths.push({ data: `M -20 ${leftYs[i]} L 0 ${leftYs[i]}`, fill: "transparent" });
      pins.push({ x: -20, y: leftYs[i] });
      texts.push({ text: leftLabels[i], x: 4, y: leftYs[i] - 5, size: 11 });
    }
    
    // Right pin: OUT
    paths.push({ data: `M 80 -20 L 100 -20`, fill: "transparent" });
    pins.push({ x: 100, y: -20 });
    texts.push({ text: 'OUT', x: 52, y: -25, size: 11 });

    labelOffset = { x: 90, y: -60 };
    valueOffset = { x: 90, y: 60 };
  }
  // --- SWITCHES ---
  else if (type === 'SwitchSPST' || type === 'PushButton') {
    const isClosed = type === 'PushButton'
      ? (component.props?.closed === true || /^(closed|on|pressed|1)$/i.test(String(component.value || '').trim()))
      : (component.props?.closed !== undefined ? component.props.closed === true : component.value !== 'Open');
    paths.push({ data: "M 0 0 L 15 0 M 45 0 L 60 0", fill: "transparent" });
    circles.push({ x: 17, y: 0, r: 2, fill: "transparent" });
    circles.push({ x: 43, y: 0, r: 2, fill: "transparent" });
    if (type === 'PushButton') {
      if (isClosed) {
        paths.push({ data: "M 17 0 L 43 0 M 30 0 L 30 -10 M 25 -10 L 35 -10", fill: "transparent" }); // Closed button
      } else {
        paths.push({ data: "M 17 -10 L 43 -10 M 30 -10 L 30 -15 M 25 -15 L 35 -15", fill: "transparent" }); // Open button top
      }
    } else {
      if (isClosed) {
        paths.push({ data: "M 17 0 L 43 0", fill: "transparent" }); // Closed lever
      } else {
        paths.push({ data: "M 17 -3 L 40 -12", fill: "transparent" }); // Open lever
      }
    }
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
  }
  else if (type === 'SPDTSwitch') {
    const isNC = component.props?.closed === true || /^(nc|closed|on|1)$/i.test(String(component.value || '').trim());
    paths.push({ data: "M -30 0 L -12 0 M 14 -20 L 30 -20 M 14 20 L 30 20", fill: "transparent" });
    circles.push({ x: -12, y: 0, r: 2.5, fill: "#fff" });
    circles.push({ x: 14, y: -20, r: 2.5, fill: "#fff" });
    circles.push({ x: 14, y: 20, r: 2.5, fill: "#fff" });
    lines.push({ points: [-10, 0, 14, isNC ? 18 : -18] });
    texts.push({ text: 'COM', x: -30, y: -12, size: 7 });
    texts.push({ text: 'NO', x: 18, y: -30, size: 7 });
    texts.push({ text: 'NC', x: 18, y: 24, size: 7 });
    pins = [{ x: -30, y: 0 }, { x: 30, y: -20 }, { x: 30, y: 20 }];
    labelOffset = { x: -5, y: -35 };
    valueOffset = { x: -5, y: 32 };
  }
  else if (type.startsWith('Transformer') || type === 'Transformers' || type === 'Relay' || type === 'CoupledInductors') {
    const pCount = (type === 'Transformer2P1S' || type === 'Transformer2P2S') ? 2 : 1;
    const sCount = (type === 'Transformer1P2S' || type === 'Transformer2P2S') ? 2 : 1;
    const isCT = type === 'Transformer1P1S_CT';

    // Base Y offset for top coils
    const topY = (pCount === 2 || sCount === 2) ? -50 : -30;
    
    // Primary Top
    paths.push({ data: `M 0 ${topY} L 15 ${topY} A 6 7.5 0 0 1 15 ${topY + 15} A 6 7.5 0 0 1 15 ${topY + 30} A 6 7.5 0 0 1 15 ${topY + 45} A 6 7.5 0 0 1 15 ${topY + 60} L 0 ${topY + 60}`, fill: "transparent" });
    circles.push({ x: 12, y: topY - 3, r: 2, fill: "transparent" });
    pins.push({ x: 0, y: topY }, { x: 0, y: topY + 60 });

    if (pCount === 2) {
      // Primary Bottom
      const botY = topY + 80; // Gap of 20 between coils
      paths.push({ data: `M 0 ${botY} L 15 ${botY} A 6 7.5 0 0 1 15 ${botY + 15} A 6 7.5 0 0 1 15 ${botY + 30} A 6 7.5 0 0 1 15 ${botY + 45} A 6 7.5 0 0 1 15 ${botY + 60} L 0 ${botY + 60}`, fill: "transparent" });
      circles.push({ x: 12, y: botY - 3, r: 2, fill: "transparent" });
      pins.push({ x: 0, y: botY }, { x: 0, y: botY + 60 });
    }

    // Secondary Top
    paths.push({ data: `M 60 ${topY} L 45 ${topY} A 6 7.5 0 0 0 45 ${topY + 15} A 6 7.5 0 0 0 45 ${topY + 30} A 6 7.5 0 0 0 45 ${topY + 45} A 6 7.5 0 0 0 45 ${topY + 60} L 60 ${topY + 60}`, fill: "transparent" });
    circles.push({ x: 48, y: topY - 3, r: 2, fill: "transparent" });
    pins.push({ x: 60, y: topY });
    if (isCT) {
      paths.push({ data: `M 45 ${topY + 30} L 60 ${topY + 30}`, fill: "transparent" });
      pins.push({ x: 60, y: topY + 30 });
    }
    pins.push({ x: 60, y: topY + 60 });

    if (sCount === 2) {
      // Secondary Bottom
      const botY = topY + 80;
      paths.push({ data: `M 60 ${botY} L 45 ${botY} A 6 7.5 0 0 0 45 ${botY + 15} A 6 7.5 0 0 0 45 ${botY + 30} A 6 7.5 0 0 0 45 ${botY + 45} A 6 7.5 0 0 0 45 ${botY + 60} L 60 ${botY + 60}`, fill: "transparent" });
      circles.push({ x: 48, y: botY - 3, r: 2, fill: "transparent" });
      pins.push({ x: 60, y: botY }, { x: 60, y: botY + 60 });
    }

    // Core lines
    const coreStartY = topY + 5;
    const coreEndY = (pCount === 2 || sCount === 2) ? (topY + 80 + 55) : (topY + 55);
    paths.push({ data: `M 26 ${coreStartY} L 26 ${coreEndY} M 34 ${coreStartY} L 34 ${coreEndY}`, fill: "transparent" });

    labelOffset = { x: 30, y: topY - 20 };
  }
  else if (type === 'Resistors') {
    // Two parallel resistors
    // Resistor 1 (Top)
    lines.push({ points: [0, -20, 15, -20] });
    lines.push({ points: [15, -20, 18, -25, 22, -16, 26, -25, 30, -16, 34, -25, 38, -16, 40, -20, 45, -20] });
    lines.push({ points: [45, -20, 60, -20] });

    // Resistor 2 (Bottom)
    lines.push({ points: [0, 20, 15, 20] });
    lines.push({ points: [15, 20, 18, 15, 22, 24, 26, 15, 30, 24, 34, 15, 38, 24, 40, 20, 45, 20] });
    lines.push({ points: [45, 20, 60, 20] });

    pins = [
      { x: 0, y: -20 },
      { x: 60, y: -20 },
      { x: 0, y: 20 },
      { x: 60, y: 20 }
    ];
    labelOffset = { x: 20, y: -40 };
    valueOffset = { x: 20, y: 40 };
  }
  // --- DIGITAL LOGIC GATES ---
  else if (type === 'GateAND') {
    // AND gate: flat left side, rounded right, 2 inputs, 1 output
    paths.push({ data: "M 5 -15 L 25 -15 Q 45 -15 45 0 Q 45 15 25 15 L 5 15 Z", fill: "#fff" });
    lines.push({ points: [0, -10, 5, -10] }); // Input A
    lines.push({ points: [0, 10, 5, 10] });  // Input B
    lines.push({ points: [45, 0, 55, 0] }); // Output Y
    texts.push({ text: '&', x: 14, y: -6, size: 12, fill: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'GateOR') {
    paths.push({ data: "M 5 -15 Q 15 -15 20 -15 Q 40 -15 45 0 Q 40 15 20 15 Q 15 15 5 15 Q 12 8 12 0 Q 12 -8 5 -15 Z", fill: "#fff" });
    lines.push({ points: [0, -10, 9, -10] }); // Input A
    lines.push({ points: [0, 10, 9, 10] });  // Input B
    lines.push({ points: [45, 0, 55, 0] }); // Output Y
    texts.push({ text: '≥1', x: 14, y: -6, size: 10, fill: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'GateNOT') {
    paths.push({ data: "M 5 -15 L 5 15 L 38 0 Z", fill: "#fff" });
    circles.push({ x: 41, y: 0, r: 3, fill: "#fff" });
    lines.push({ points: [0, 0, 5, 0] }); // Input A
    lines.push({ points: [44, 0, 55, 0] }); // Output Y
    texts.push({ text: '1', x: 12, y: -5, size: 11, fill: '#333' });
    pins = [{ x: 0, y: 0 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'GateNAND') {
    paths.push({ data: "M 5 -15 L 22 -15 Q 40 -15 40 0 Q 40 15 22 15 L 5 15 Z", fill: "#fff" });
    circles.push({ x: 43, y: 0, r: 3, fill: "#fff" });
    lines.push({ points: [0, -10, 5, -10] });
    lines.push({ points: [0, 10, 5, 10] });
    lines.push({ points: [46, 0, 55, 0] });
    texts.push({ text: '&', x: 12, y: -6, size: 12, fill: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'GateNOR') {
    paths.push({ data: "M 5 -15 Q 14 -15 18 -15 Q 36 -15 40 0 Q 36 15 18 15 Q 14 15 5 15 Q 11 8 11 0 Q 11 -8 5 -15 Z", fill: "#fff" });
    circles.push({ x: 43, y: 0, r: 3, fill: "#fff" });
    lines.push({ points: [0, -10, 8, -10] });
    lines.push({ points: [0, 10, 8, 10] });
    lines.push({ points: [46, 0, 55, 0] });
    texts.push({ text: '≥1', x: 12, y: -6, size: 10, fill: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'GateXOR') {
    paths.push({ data: "M 10 -15 Q 19 -15 23 -15 Q 43 -15 48 0 Q 43 15 23 15 Q 19 15 10 15 Q 16 8 16 0 Q 16 -8 10 -15 Z", fill: "#fff" });
    paths.push({ data: "M 5 -15 Q 11 -8 11 0 Q 11 8 5 15", fill: "transparent" }); // XOR extra arc
    lines.push({ points: [0, -10, 12, -10] });
    lines.push({ points: [0, 10, 12, 10] });
    lines.push({ points: [48, 0, 55, 0] });
    texts.push({ text: '=1', x: 17, y: -6, size: 10, fill: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'GateXNOR') {
    paths.push({ data: "M 10 -15 Q 18 -15 22 -15 Q 39 -15 43 0 Q 39 15 22 15 Q 18 15 10 15 Q 16 8 16 0 Q 16 -8 10 -15 Z", fill: "#fff" });
    paths.push({ data: "M 5 -15 Q 11 -8 11 0 Q 11 8 5 15", fill: "transparent" });
    circles.push({ x: 46, y: 0, r: 3, fill: "#fff" });
    lines.push({ points: [0, -10, 12, -10] });
    lines.push({ points: [0, 10, 12, 10] });
    lines.push({ points: [49, 0, 55, 0] });
    texts.push({ text: 'XNOR', x: 17, y: -4, size: 7, fill: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'GateBuffer') {
    paths.push({ data: "M 5 -15 L 5 15 L 42 0 Z", fill: "#fff" });
    lines.push({ points: [0, 0, 5, 0] });
    lines.push({ points: [42, 0, 55, 0] });
    texts.push({ text: '1', x: 12, y: -5, size: 11, fill: '#333' });
    pins = [{ x: 0, y: 0 }, { x: 55, y: 0 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 17 };
  }
  else if (type === 'IC74HC04') {
    // DIP rectangle body
    paths.push({ data: 'M 0 -12 L 60 -12 L 60 12 L 0 12 Z', fill: '#f0f4ff' });
    texts.push({ text: '74HC04', x: 30, y: -4, size: 7 });
    texts.push({ text: 'NOT', x: 30, y: 5, size: 6 });
    lines.push({ points: [-15, 0, 0, 0] }); // left lead
    lines.push({ points: [60, 0, 75, 0] }); // right lead
    pins = [{ x: -15, y: 0 }, { x: 75, y: 0 }];
    labelOffset = { x: 30, y: -25 };
    valueOffset = { x: 30, y: 22 };
  }
  else if (type === 'IC74HC00') {
    paths.push({ data: 'M 0 -18 L 60 -18 L 60 18 L 0 18 Z', fill: '#f0f4ff' });
    texts.push({ text: '74HC00', x: 30, y: -6, size: 7 });
    texts.push({ text: 'NAND', x: 30, y: 5, size: 6 });
    lines.push({ points: [-15, -10, 0, -10] });
    lines.push({ points: [-15, 10, 0, 10] });
    lines.push({ points: [60, 0, 75, 0] });
    texts.push({ text: 'A', x: -12, y: -17, size: 6 });
    texts.push({ text: 'B', x: -12, y: 3, size: 6 });
    texts.push({ text: 'Y', x: 64, y: -5, size: 6 });
    pins = [{ x: -15, y: -10 }, { x: -15, y: 10 }, { x: 75, y: 0 }];
    labelOffset = { x: 30, y: -32 };
    valueOffset = { x: 30, y: 30 };
  }
  else if (type === 'IC74HC86') {
    paths.push({ data: 'M 0 -18 L 60 -18 L 60 18 L 0 18 Z', fill: '#f0fff4' });
    texts.push({ text: '74HC86', x: 30, y: -6, size: 7 });
    texts.push({ text: 'XOR', x: 30, y: 5, size: 6 });
    lines.push({ points: [-15, -10, 0, -10] });
    lines.push({ points: [-15, 10, 0, 10] });
    lines.push({ points: [60, 0, 75, 0] });
    texts.push({ text: 'A', x: -12, y: -17, size: 6 });
    texts.push({ text: 'B', x: -12, y: 3, size: 6 });
    texts.push({ text: 'Y', x: 64, y: -5, size: 6 });
    pins = [{ x: -15, y: -10 }, { x: -15, y: 10 }, { x: 75, y: 0 }];
    labelOffset = { x: 30, y: -32 };
    valueOffset = { x: 30, y: 30 };
  }
  else if (type === 'IC74HC138') {
    paths.push({ data: 'M 0 -36 L 60 -36 L 60 36 L 0 36 Z', fill: '#fff0f4' });
    texts.push({ text: '74HC138', x: 30, y: -20, size: 7 });
    texts.push({ text: '3-to-4', x: 30, y: -10, size: 6 });
    texts.push({ text: 'Decoder', x: 30, y: 0, size: 6 });
    // Input leads (left side)
    lines.push({ points: [-15, -24, 0, -24] });
    lines.push({ points: [-15, 0, 0, 0] });
    lines.push({ points: [-15, 24, 0, 24] });
    // Output leads (right side)
    lines.push({ points: [60, -24, 75, -24] });
    lines.push({ points: [60, -8, 75, -8] });
    lines.push({ points: [60, 8, 75, 8] });
    lines.push({ points: [60, 24, 75, 24] });
    texts.push({ text: 'A', x: -12, y: -31, size: 6 });
    texts.push({ text: 'B', x: -12, y: -7, size: 6 });
    texts.push({ text: 'C', x: -12, y: 17, size: 6 });
    texts.push({ text: 'Y0', x: 62, y: -31, size: 6 });
    texts.push({ text: 'Y1', x: 62, y: -15, size: 6 });
    texts.push({ text: 'Y2', x: 62, y: 1, size: 6 });
    texts.push({ text: 'Y3', x: 62, y: 17, size: 6 });
    pins = [
      { x: -15, y: -24 }, { x: -15, y: 0 }, { x: -15, y: 24 },
      { x: 75, y: -24 }, { x: 75, y: -8 }, { x: 75, y: 8 }, { x: 75, y: 24 }
    ];
    labelOffset = { x: 30, y: -50 };
    valueOffset = { x: 30, y: 50 };
  }
  // --- 74XX STANDARD LOGIC GATES (4-pin: A, B, Y, GND; 3-pin: A, Y, GND) ---
  else if (type === 'logic_nand2') {
    paths.push({ data: "M 5 -15 L 22 -15 Q 40 -15 40 0 Q 40 15 22 15 L 5 15 Z", fill: "#fff" });
    circles.push({ x: 43, y: 0, r: 3, fill: "#fff" });
    lines.push({ points: [0, -10, 5, -10] }); // Input A
    lines.push({ points: [0, 10, 5, 10] });   // Input B
    lines.push({ points: [46, 0, 55, 0] });   // Output Y
    lines.push({ points: [25, 15, 25, 25] }); // GND stub
    texts.push({ text: '&', x: 12, y: -6, size: 12, fill: '#333' });
    texts.push({ text: 'GND', x: 28, y: 22, size: 7, fill: '#666' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 25 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 35 };
  }
  else if (type === 'logic_nor2') {
    paths.push({ data: "M 5 -15 Q 14 -15 18 -15 Q 36 -15 40 0 Q 36 15 18 15 Q 14 15 5 15 Q 11 8 11 0 Q 11 -8 5 -15 Z", fill: "#fff" });
    circles.push({ x: 43, y: 0, r: 3, fill: "#fff" });
    lines.push({ points: [0, -10, 8, -10] }); // Input A
    lines.push({ points: [0, 10, 8, 10] });   // Input B
    lines.push({ points: [46, 0, 55, 0] });   // Output Y
    lines.push({ points: [25, 15, 25, 25] }); // GND stub
    texts.push({ text: '≥1', x: 12, y: -6, size: 10, fill: '#333' });
    texts.push({ text: 'GND', x: 28, y: 22, size: 7, fill: '#666' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 25 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 35 };
  }
  else if (type === 'logic_not') {
    paths.push({ data: "M 5 -15 L 5 15 L 38 0 Z", fill: "#fff" });
    circles.push({ x: 41, y: 0, r: 3, fill: "#fff" });
    lines.push({ points: [0, 0, 5, 0] });     // Input A
    lines.push({ points: [44, 0, 55, 0] });   // Output Y
    lines.push({ points: [25, 9, 25, 25] });  // GND stub
    texts.push({ text: '1', x: 12, y: -5, size: 11, fill: '#333' });
    texts.push({ text: 'GND', x: 28, y: 22, size: 7, fill: '#666' });
    pins = [{ x: 0, y: 0 }, { x: 55, y: 0 }, { x: 25, y: 25 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 35 };
  }
  else if (type === 'logic_and2') {
    paths.push({ data: "M 5 -15 L 25 -15 Q 45 -15 45 0 Q 45 15 25 15 L 5 15 Z", fill: "#fff" });
    lines.push({ points: [0, -10, 5, -10] }); // Input A
    lines.push({ points: [0, 10, 5, 10] });   // Input B
    lines.push({ points: [45, 0, 55, 0] });   // Output Y
    lines.push({ points: [25, 15, 25, 25] }); // GND stub
    texts.push({ text: '&', x: 14, y: -6, size: 12, fill: '#333' });
    texts.push({ text: 'GND', x: 28, y: 22, size: 7, fill: '#666' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 25 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 35 };
  }
  else if (type === 'logic_or2') {
    paths.push({ data: "M 5 -15 Q 15 -15 20 -15 Q 40 -15 45 0 Q 40 15 20 15 Q 15 15 5 15 Q 12 8 12 0 Q 12 -8 5 -15 Z", fill: "#fff" });
    lines.push({ points: [0, -10, 9, -10] }); // Input A
    lines.push({ points: [0, 10, 9, 10] });   // Input B
    lines.push({ points: [45, 0, 55, 0] });   // Output Y
    lines.push({ points: [25, 15, 25, 25] }); // GND stub
    texts.push({ text: '≥1', x: 14, y: -6, size: 10, fill: '#333' });
    texts.push({ text: 'GND', x: 28, y: 22, size: 7, fill: '#666' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 25 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 35 };
  }
  else if (type === 'logic_xor2') {
    paths.push({ data: "M 10 -15 Q 19 -15 23 -15 Q 43 -15 48 0 Q 43 15 23 15 Q 19 15 10 15 Q 16 8 16 0 Q 16 -8 10 -15 Z", fill: "#fff" });
    paths.push({ data: "M 5 -15 Q 11 -8 11 0 Q 11 8 5 15", fill: "transparent" });
    lines.push({ points: [0, -10, 12, -10] }); // Input A
    lines.push({ points: [0, 10, 12, 10] });  // Input B
    lines.push({ points: [48, 0, 55, 0] });   // Output Y
    lines.push({ points: [25, 15, 25, 25] }); // GND stub
    texts.push({ text: '=1', x: 17, y: -6, size: 10, fill: '#333' });
    texts.push({ text: 'GND', x: 28, y: 22, size: 7, fill: '#666' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 25 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 35 };
  }
  // --- CORE LINEAR ICS ---
  else if (type === 'ic_lm358') {
    // 8-pin Dual Op-Amp IC body
    paths.push({ data: "M 0 -38 L 60 -38 L 60 38 L 0 38 Z", fill: "#fff" });
    paths.push({ data: "M 25 -38 A 5 5 0 0 0 35 -38", fill: "transparent" }); // Notch
    // Left pins: IN1+ (-25), IN1- (-10), IN2+ (+10), IN2- (+25)
    lines.push({ points: [-15, -25, 0, -25] });
    lines.push({ points: [-15, -10, 0, -10] });
    lines.push({ points: [-15, 10, 0, 10] });
    lines.push({ points: [-15, 25, 0, 25] });
    texts.push({ text: '1+', x: 3, y: -29, size: 7 });
    texts.push({ text: '1-', x: 3, y: -14, size: 7 });
    texts.push({ text: '2+', x: 3, y: 6, size: 7 });
    texts.push({ text: '2-', x: 3, y: 21, size: 7 });
    // Right pins: OUT1 (-18), OUT2 (+18)
    lines.push({ points: [60, -18, 75, -18] });
    lines.push({ points: [60, 18, 75, 18] });
    texts.push({ text: 'OUT1', x: 35, y: -22, size: 7 });
    texts.push({ text: 'OUT2', x: 35, y: 14, size: 7 });
    // Supply pins: VCC (top 30, -45), GND (bottom 30, 45)
    lines.push({ points: [30, -38, 30, -45] });
    lines.push({ points: [30, 38, 30, 45] });
    texts.push({ text: 'VCC', x: 21, y: -34, size: 7 });
    texts.push({ text: 'GND', x: 21, y: 28, size: 7 });
    texts.push({ text: 'LM358', x: 18, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -25 }, { x: -15, y: -10 }, { x: 75, y: -18 },
      { x: -15, y: 10 }, { x: -15, y: 25 }, { x: 75, y: 18 },
      { x: 30, y: -45 }, { x: 30, y: 45 }
    ];
    labelOffset = { x: 30, y: -58 };
    valueOffset = { x: 30, y: 58 };
  }
  else if (type === 'ic_lm555') {
    // 8-pin Timer IC
    paths.push({ data: "M 0 -40 L 60 -40 L 60 40 L 0 40 Z", fill: "#fff" });
    paths.push({ data: "M 25 -40 A 5 5 0 0 0 35 -40", fill: "transparent" }); // Notch
    // Left pins: RESET (-30), TRIG (-15), CTRL (0), THR (15)
    lines.push({ points: [-15, -30, 0, -30] });
    lines.push({ points: [-15, -15, 0, -15] });
    lines.push({ points: [-15, 0, 0, 0] });
    lines.push({ points: [-15, 15, 0, 15] });
    texts.push({ text: 'RST', x: 3, y: -34, size: 7 });
    texts.push({ text: 'TRG', x: 3, y: -19, size: 7 });
    texts.push({ text: 'CV',  x: 3, y: -4, size: 7 });
    texts.push({ text: 'THR', x: 3, y: 11, size: 7 });
    // Right pins: OUT (-10), DIS (15)
    lines.push({ points: [60, -10, 75, -10] });
    lines.push({ points: [60, 15, 75, 15] });
    texts.push({ text: 'OUT', x: 38, y: -14, size: 7 });
    texts.push({ text: 'DIS', x: 38, y: 11, size: 7 });
    // Supply pins: VCC (top 30, -50), GND (bottom 30, 50)
    lines.push({ points: [30, -40, 30, -50] });
    lines.push({ points: [30, 40, 30, 50] });
    texts.push({ text: 'VCC', x: 21, y: -36, size: 7 });
    texts.push({ text: 'GND', x: 21, y: 30, size: 7 });
    texts.push({ text: 'LM555', x: 18, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: 30, y: 50 }, { x: -15, y: -15 }, { x: 75, y: -10 },
      { x: -15, y: -30 }, { x: 30, y: -50 }, { x: 75, y: 15 },
      { x: -15, y: 15 }, { x: -15, y: 0 }
    ];
    labelOffset = { x: 30, y: -62 };
    valueOffset = { x: 30, y: 62 };
  }
  else if (type === 'ic_lm317') {
    paths.push({ data: "M 10 -15 L 50 -15 L 50 15 L 10 15 Z", fill: "#fff" });
    lines.push({ points: [0, 0, 10, 0] });     // IN
    lines.push({ points: [50, 0, 60, 0] });    // OUT
    lines.push({ points: [30, 15, 30, 25] });  // ADJ
    texts.push({ text: 'IN', x: 12, y: -5, size: 8, fill: '#333' });
    texts.push({ text: 'OUT', x: 32, y: -5, size: 8, fill: '#333' });
    texts.push({ text: 'ADJ', x: 21, y: 6, size: 8, fill: '#333' });
    texts.push({ text: 'LM317', x: 18, y: -13, size: 7, fill: '#666' });
    pins = [{ x: 30, y: 25 }, { x: 60, y: 0 }, { x: 0, y: 0 }];
    labelOffset = { x: 15, y: -30 };
    valueOffset = { x: 15, y: 35 };
  }
  else if (type === 'ic_zener_ref') {
    lines.push({ points: [30, -25, 30, -10] }); // Cathode lead
    lines.push({ points: [30, 10, 30, 25] });   // Anode lead
    lines.push({ points: [0, 0, 24, 0] });      // REF lead
    paths.push({ data: "M 22 10 L 38 10 L 30 -10 Z", fill: strokeColor });
    lines.push({ points: [22, -10, 38, -10] });
    lines.push({ points: [22, -10, 22, -6] });
    lines.push({ points: [38, -10, 38, -14] });
    texts.push({ text: 'REF', x: 4, y: -8, size: 7, fill: '#333' });
    texts.push({ text: 'TL431', x: 38, y: -2, size: 7, fill: '#666' });
    pins = [{ x: 0, y: 0 }, { x: 30, y: -25 }, { x: 30, y: 25 }];
    labelOffset = { x: 15, y: -35 };
    valueOffset = { x: 15, y: 35 };
  }
  // --- INTERACTIVE SPST SWITCH ---
  else if (type === 'switch_spst') {
    const isClosed = component.props?.closed === true;
    circles.push({ x: -20, y: 0, r: 3, fill: "#64748b" });
    circles.push({ x: 20, y: 0, r: 3, fill: "#64748b" });
    if (isClosed) {
      lines.push({ points: [-20, 0, 20, 0] });
    } else {
      lines.push({ points: [-20, 0, 15, -12] });
    }
    texts.push({
      text: isClosed ? 'CLOSED' : 'OPEN',
      x: -15,
      y: 10,
      size: 8,
      fill: isClosed ? '#22c55e' : '#ef4444'
    });
    pins = [{ x: -20, y: 0 }, { x: 20, y: 0 }];
    labelOffset = { x: 0, y: -22 };
    valueOffset = { x: 0, y: 22 };
  }
  // --- POTENTIOMETER (3-TERMINAL WITH WIPER) ---
  else if (type === 'potentiometer') {
    const pct = component.props?.wiper_position ?? 50;
    rects.push({ x: -20, y: -8, width: 40, height: 16, stroke: "#64748b", strokeWidth: 2, cornerRadius: 2 });
    lines.push({ points: [0, 8, 0, 20] });
    lines.push({ points: [-5, 13, 0, 8, 5, 13] });
    texts.push({ text: `${pct}%`, x: -12, y: 22, size: 8, fill: "#94a3b8" });
    pins = [{ x: -20, y: 0 }, { x: 20, y: 0 }, { x: 0, y: 20 }];
    labelOffset = { x: 0, y: -22 };
    valueOffset = { x: 0, y: 35 };
  }
  // --- FLIP FLOPS ---
  else if (type === 'DFlipFlop') {
    paths.push({ data: "M 10 -25 L 50 -25 L 50 25 L 10 25 Z", fill: "#fff" });
    texts.push({ text: 'D', x: 15, y: -15, size: 10, fill: '#333' });
    texts.push({ text: 'Q', x: 40, y: -15, size: 10, fill: '#333' });
    texts.push({ text: 'Q\'', x: 40, y: 15, size: 10, fill: '#333' });
    paths.push({ data: "M 10 10 L 15 15 L 10 20", fill: "transparent" }); // Clock triangle
    lines.push({ points: [0, -15, 10, -15] }); // D
    lines.push({ points: [0, 15, 10, 15] }); // CLK
    lines.push({ points: [50, -15, 60, -15] }); // Q
    lines.push({ points: [50, 15, 60, 15] }); // Q'
    pins = [{ x: 0, y: -15 }, { x: 0, y: 15 }, { x: 60, y: -15 }, { x: 60, y: 15 }];
    labelOffset = { x: 15, y: -40 }; valueOffset = { x: 15, y: 30 };
  }
  else if (type === 'JKFlipFlop') {
    paths.push({ data: "M 10 -25 L 50 -25 L 50 25 L 10 25 Z", fill: "#fff" });
    texts.push({ text: 'J', x: 15, y: -15, size: 10, fill: '#333' });
    texts.push({ text: 'K', x: 15, y: 15, size: 10, fill: '#333' });
    texts.push({ text: 'Q', x: 40, y: -15, size: 10, fill: '#333' });
    texts.push({ text: 'Q\'', x: 40, y: 15, size: 10, fill: '#333' });
    paths.push({ data: "M 10 -5 L 15 0 L 10 5", fill: "transparent" }); // Clock triangle
    lines.push({ points: [0, -15, 10, -15] }); // J
    lines.push({ points: [0, 0, 10, 0] }); // CLK
    lines.push({ points: [0, 15, 10, 15] }); // K
    lines.push({ points: [50, -15, 60, -15] }); // Q
    lines.push({ points: [50, 15, 60, 15] }); // Q'
    pins = [{ x: 0, y: -15 }, { x: 0, y: 0 }, { x: 0, y: 15 }, { x: 60, y: -15 }, { x: 60, y: 15 }];
    labelOffset = { x: 15, y: -40 }; valueOffset = { x: 15, y: 30 };
  }
  else if (type === 'SRFlipFlop' || type === 'TFlipFlop') {
    const isT = type === 'TFlipFlop';
    paths.push({ data: "M 10 -25 L 50 -25 L 50 25 L 10 25 Z", fill: "#fff" });
    texts.push({ text: isT ? 'T' : 'S', x: 15, y: -15, size: 10, fill: '#333' });
    texts.push({ text: isT ? 'CLK' : 'R', x: 15, y: 12, size: isT ? 8 : 10, fill: '#333' });
    texts.push({ text: 'Q', x: 40, y: -15, size: 10, fill: '#333' });
    texts.push({ text: 'Q\'', x: 40, y: 15, size: 10, fill: '#333' });
    if (isT) paths.push({ data: "M 10 10 L 15 15 L 10 20", fill: "transparent" });
    lines.push({ points: [0, -15, 10, -15] });
    lines.push({ points: [0, 15, 10, 15] });
    lines.push({ points: [50, -15, 60, -15] });
    lines.push({ points: [50, 15, 60, 15] });
    pins = [{ x: 0, y: -15 }, { x: 0, y: 15 }, { x: 60, y: -15 }, { x: 60, y: 15 }];
    labelOffset = { x: 15, y: -40 }; valueOffset = { x: 15, y: 30 };
  }
  else if (type === 'IC74HC595') {
    rects.push({ x: 0, y: -36, width: 60, height: 58, fill: "#fff", stroke: strokeColor });
    lines.push({ points: [-15, -24, 0, -24] });
    lines.push({ points: [-15, -8, 0, -8] });
    lines.push({ points: [-15, 8, 0, 8] });
    lines.push({ points: [60, -24, 75, -24] });
    texts.push({ text: 'SER', x: 3, y: -28, size: 7 });
    texts.push({ text: 'SRCLK', x: 3, y: -12, size: 7 });
    texts.push({ text: 'RCLK', x: 3, y: 4, size: 7 });
    texts.push({ text: 'QA', x: 44, y: -28, size: 7 });
    texts.push({ text: '74HC595', x: 10, y: 13, size: 7, fill: '#333' });
    pins = [{ x: -15, y: -24 }, { x: -15, y: -8 }, { x: -15, y: 8 }, { x: 75, y: -24 }];
    labelOffset = { x: 10, y: -50 }; valueOffset = { x: 10, y: 30 };
  }
  // --- LAMP ---
  else if (type === 'Lamp') {
    const isOn = component.value === '1'; // Natively we will use value for status, or purely visual
    circles.push({ x: 30, y: 0, r: 15, fill: isOn ? "#fef08a" : "#fff", stroke: strokeColor });
    paths.push({ data: "M 20 10 L 30 -5 L 40 10", fill: "transparent" });
    paths.push({ data: "M 30 -5 Q 30 -15 25 -10", fill: "transparent" }); // filament
    lines.push({ points: [0, 0, 15, 0] });
    lines.push({ points: [45, 0, 60, 0] });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -25 };
  }
  // --- DIGITAL SWITCH ---
  else if (type === 'DigitalSwitch') {
    const isHigh = component.value === '1';
    paths.push({ data: "M 0 -15 L 40 -15 L 40 15 L 0 15 Z", fill: isHigh ? "#ecfdf5" : "#f3f4f6" });
    texts.push({ text: isHigh ? '1' : '0', x: 20, y: -6, size: 16, fill: isHigh ? '#10b981' : '#6b7280' });
    lines.push({ points: [40, 0, 60, 0] }); // Output pin
    pins = [{ x: 60, y: 0 }];
    labelOffset = { x: 0, y: -30 };
  }
  // --- VOLTAGE REGULATORS ---
  else if (
    type === 'VoltageRegulator7805' ||
    type === 'VoltageRegulator7809' ||
    type === 'VoltageRegulator7812' ||
    type === 'VoltageRegulatorLM317' ||
    type === 'VoltageRegulatorAMS1117'
  ) {
    paths.push({ data: "M 10 -15 L 50 -15 L 50 15 L 10 15 Z", fill: "#fff" });
    lines.push({ points: [0, 0, 10, 0] }); // IN
    lines.push({ points: [30, 15, 30, 25] }); // GND/ADJ
    lines.push({ points: [50, 0, 60, 0] }); // OUT
    texts.push({ text: 'IN', x: 12, y: -5, size: 9, fill: '#333' });
    texts.push({ text: 'OUT', x: 33, y: -5, size: 9, fill: '#333' });
    texts.push({ text: (type === 'VoltageRegulatorLM317' || type === 'VoltageRegulatorAMS1117') ? 'ADJ' : 'GND', x: 20, y: 5, size: 9, fill: '#333' });
    pins = [{ x: 0, y: 0 }, { x: 30, y: 25 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -30 };
  }
  else if (type === 'BuckConverter') {
    paths.push({ data: "M 12 -20 L 48 -20 L 48 20 L 12 20 Z", fill: "#fff" });
    lines.push({ points: [0, -10, 12, -10] });
    lines.push({ points: [0, 10, 12, 10] });
    lines.push({ points: [48, -10, 60, -10] });
    lines.push({ points: [48, 10, 60, 10] });
    texts.push({ text: 'BUCK', x: 18, y: -4, size: 8, fill: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 60, y: -10 }, { x: 60, y: 10 }];
    labelOffset = { x: 15, y: -32 }; valueOffset = { x: 15, y: 25 };
  }
  else if (type === 'Thermistor' || type === 'LDR' || type === 'Varistor') {
    lines.push({ points: [0, 0, 16.5, 0] });
    lines.push({ points: [16.5, 0, 19.5, -5, 23.5, 4, 28.5, -5, 32.5, 4, 37.5, -5, 41.5, 4, 43.5, 0] });
    lines.push({ points: [43.5, 0, 60, 0] });
    if (type === 'Thermistor') {
      paths.push({ data: "M 18 10 L 42 -10 L 46 -10", fill: "transparent" });
      texts.push({ text: 'NTC', x: 22, y: -16, size: 7, fill: '#333' });
    } else if (type === 'LDR') {
      circles.push({ x: 30, y: 0, r: 15, fill: "transparent" });
      paths.push({ data: "M 14 -20 L 22 -12 M 22 -12 L 18 -12 M 22 -12 L 22 -16", fill: "transparent" });
      paths.push({ data: "M 20 -22 L 28 -14 M 28 -14 L 24 -14 M 28 -14 L 28 -18", fill: "transparent" });
    } else {
      paths.push({ data: "M 14 10 L 46 -10 M 43 -10 L 46 -10 L 46 -7 M 17 10 L 14 10 L 14 7", fill: "transparent" });
      texts.push({ text: 'MOV', x: 21, y: -16, size: 7, fill: '#333' });
    }
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -28 }; valueOffset = { x: 15, y: 18 };
  }
  else if (type === 'VaractorDiode' || type === 'TVSDiode') {
    if (type === 'VaractorDiode') {
      paths.push({ data: "M 22 8 L 35 0 L 22 -8 Z", fill: strokeColor });
      lines.push({ points: [35, 8, 35, -8] });
      lines.push({ points: [39, 8, 39, -8] });
      lines.push({ points: [0, 0, 22, 0] });
      lines.push({ points: [39, 0, 60, 0] });
    } else {
      paths.push({ data: "M 18 -8 L 30 0 L 18 8 Z", fill: strokeColor });
      paths.push({ data: "M 42 8 L 30 0 L 42 -8 Z", fill: strokeColor });
      paths.push({ data: "M 27 -8 L 30 -8 L 30 8 L 33 8", fill: "transparent" });
      lines.push({ points: [0, 0, 18, 0] });
      lines.push({ points: [42, 0, 60, 0] });
    }
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -25 }; valueOffset = { x: 15, y: 15 };
  }
  // --- 7-SEGMENT DISPLAY ---
  else if (type === 'SevenSegment') {
    // The SevenSegment is rendered as a special visual component below in JSX.
    // We set up minimal data here; the actual rendering is done after the main
    // return statement check below using early return.
    // Pins: A-G on left (y: -45 to +45 step 15), K on right (y: 0)
    lines.push({ points: [-15, -45, 0, -45] }); // A lead
    lines.push({ points: [-15, -30, 0, -30] }); // B lead
    lines.push({ points: [-15, -15, 0, -15] }); // C lead
    lines.push({ points: [-15,   0, 0,   0] }); // D lead
    lines.push({ points: [-15,  15, 0,  15] }); // E lead
    lines.push({ points: [-15,  30, 0,  30] }); // F lead
    lines.push({ points: [-15,  45, 0,  45] }); // G lead
    lines.push({ points: [60,    0, 75,  0] }); // K lead
    pins = [
      { x: -15, y: -45 }, { x: -15, y: -30 }, { x: -15, y: -15 },
      { x: -15, y:   0 }, { x: -15, y:  15 }, { x: -15, y:  30 },
      { x: -15, y:  45 }, { x:  75, y:   0 },
    ];
    labelOffset = { x: 30, y: -85 };
    valueOffset = { x: 30, y: 90 };
  }
  // --- CRYSTAL OSCILLATOR ---
  else if (type === 'CrystalOscillator') {
    lines.push({ points: [0, 0, 20, 0] }); // Left lead
    lines.push({ points: [20, -8, 20, 8] }); // Left plate
    paths.push({ data: "M 23 -6 L 29 -6 L 29 6 L 23 6 Z", fill: "transparent" }); // Crystal
    lines.push({ points: [32, -8, 32, 8] }); // Right plate
    lines.push({ points: [32, 0, 60, 0] }); // Right lead
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -25 };
  }
  // --- PHOTODIODE ---
  else if (type === 'Photodiode') {
    paths.push({ data: "M 23 8 L 36 0 L 23 -8 Z", fill: strokeColor });
    lines.push({ points: [36, 8, 36, -8] });
    lines.push({ points: [0, 0, 23, 0] });
    lines.push({ points: [36, 0, 60, 0] });
    // Light arrows pointing IN
    paths.push({ data: "M 15 -18 L 22 -12 M 22 -12 L 18 -12 M 22 -12 L 22 -16", fill: "transparent" });
    paths.push({ data: "M 20 -20 L 27 -14 M 27 -14 L 23 -14 M 27 -14 L 27 -18", fill: "transparent" });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -35 };
  }
  // --- PHOTOTRANSISTOR ---
  else if (type === 'Phototransistor') {
    lines.push({ points: [15, -12, 15, 12] }); // Base vertical
    lines.push({ points: [15, -8, 38, -20] }); // Collector angle
    lines.push({ points: [38, -20, 38, -30] }); // Collector lead
    lines.push({ points: [15, 8, 38, 20] }); // Emitter angle
    lines.push({ points: [38, 20, 38, 30] }); // Emitter lead
    // NO base wire.
    paths.push({ data: "M 32 13 L 34 18 L 28 19 Z", fill: strokeColor }); // arrow out
    // Light arrows pointing IN
    paths.push({ data: "M 0 -8 L 10 -2 M 10 -2 L 6 -2 M 10 -2 L 10 -6", fill: "transparent" });
    paths.push({ data: "M 5 -12 L 15 -6 M 15 -6 L 11 -6 M 15 -6 L 15 -10", fill: "transparent" });
    pins = [{ x: 38, y: -30 }, { x: 38, y: 30 }];
    labelOffset = { x: 48, y: -25 };
  }
  // --- DIP-14 ---
  else if (type === 'DIP14') {
    paths.push({ data: "M 15 -45 L 45 -45 L 45 45 L 15 45 Z", fill: "#fff" });
    paths.push({ data: "M 25 -45 A 5 5 0 0 0 35 -45", fill: "transparent" }); // Notch
    // 7 pins left
    for (let i=0; i<7; i++) {
      const py = -36 + i * 12;
      lines.push({ points: [0, py, 15, py] });
      texts.push({ text: `${i+1}`, x: 18, y: py - 4, size: 8, fill: '#333' });
      pins.push({ x: 0, y: py });
    }
    // 7 pins right
    for (let i=0; i<7; i++) {
      const py = 36 - i * 12;
      lines.push({ points: [45, py, 60, py] });
      texts.push({ text: `${i+8}`, x: 36, y: py - 4, size: 8, fill: '#333' });
      pins.push({ x: 60, y: py });
    }
    labelOffset = { x: 20, y: -56 };
  }
  // --- TRIAC ---
  else if (type === 'TRIAC') {
    paths.push({ data: "M 20 -8 L 36 0 L 20 8 Z", fill: strokeColor });
    paths.push({ data: "M 40 8 L 24 0 L 40 -8 Z", fill: strokeColor });
    lines.push({ points: [36, 8, 36, -8] });
    lines.push({ points: [24, 8, 24, -8] });
    lines.push({ points: [0, 0, 20, 0] });
    lines.push({ points: [40, 0, 60, 0] });
    lines.push({ points: [45, 10, 45, 20] }); // Gate
    lines.push({ points: [36, 8, 45, 10] }); // Gate wire
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 45, y: 20 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 25 };
  }
  // --- DIAC ---
  else if (type === 'DIAC') {
    paths.push({ data: "M 20 -8 L 36 0 L 20 8 Z", fill: strokeColor });
    paths.push({ data: "M 40 8 L 24 0 L 40 -8 Z", fill: strokeColor });
    lines.push({ points: [36, 8, 36, -8] });
    lines.push({ points: [24, 8, 24, -8] });
    lines.push({ points: [0, 0, 20, 0] });
    lines.push({ points: [40, 0, 60, 0] });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -25 };
  }
  // --- DARLINGTON ---
  else if (type === 'Darlington') {
    circles.push({ x: 22, y: 0, r: 18, fill: "transparent" });
    // Q1
    lines.push({ points: [10, -8, 10, 2] });
    lines.push({ points: [10, -5, 16, -8] });
    lines.push({ points: [16, -8, 22, -18] });
    lines.push({ points: [10, -1, 16, 2] });
    paths.push({ data: "M 14 0 L 16 3 L 12 2 Z", fill: strokeColor }); // arrow out
    // Q2
    lines.push({ points: [16, 2, 16, 12] });
    lines.push({ points: [16, 5, 22, 2] });
    lines.push({ points: [22, 2, 38, -14] });
    lines.push({ points: [16, 9, 38, 20] });
    paths.push({ data: "M 20 10 L 22 13 L 18 12 Z", fill: strokeColor }); // arrow out
    // Connection
    lines.push({ points: [0, 0, 10, -3] }); // Base
    lines.push({ points: [22, -18, 38, -18] }); // Collector tie
    lines.push({ points: [38, -14, 38, -30] }); // Collector lead
    lines.push({ points: [38, 20, 38, 30] }); // Emitter lead
    pins = [{ x: 0, y: 0 }, { x: 38, y: -30 }, { x: 38, y: 30 }];
    labelOffset = { x: 48, y: -25 };
  }
  // --- CURRENT MIRROR ---
  else if (type === 'CurrentMirror') {
    paths.push({ data: "M 5 -15 L 55 -15 L 55 15 L 5 15 Z", fill: "#fff" });
    texts.push({ text: 'I-Mirror', x: 10, y: -4, size: 10, fill: '#333' });
    lines.push({ points: [0, 0, 5, 0] }); // IN
    lines.push({ points: [30, -25, 30, -15] }); // VCC
    lines.push({ points: [55, 0, 60, 0] }); // OUT
    // Small arrows
    paths.push({ data: "M 0 5 L 4 5 L 2 8 Z", fill: strokeColor });
    paths.push({ data: "M 60 5 L 56 5 L 58 8 Z", fill: strokeColor });
    pins = [{ x: 0, y: 0 }, { x: 30, y: -25 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -30 };
  }
  // --- NPN BJT ---
  else if (type === 'bjt_npn') {
    lines.push({ points: [15, -12, 15, 12] }); // Base vertical line
    lines.push({ points: [15, -8,  25, -13] }); // Collector angle
    lines.push({ points: [25, -13, 25, -20] }); // Collector lead up
    lines.push({ points: [15,  8,  25,  13] }); // Emitter angle
    lines.push({ points: [25,  13, 25,  20] }); // Emitter lead down
    lines.push({ points: [0,   0,  15,   0] }); // Base lead left
    paths.push({ data: "M 22 8 L 23 12 L 19 13 Z", fill: strokeColor }); // NPN arrow out on emitter
    texts.push({ text: 'C', x: 27, y: -20, size: 8, fill: '#555' });
    texts.push({ text: 'B', x: -8, y: -4, size: 8, fill: '#555' });
    texts.push({ text: 'E', x: 27, y: 12, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 25, y: -20 }, { x: 25, y: 20 }];
    labelOffset = { x: 40, y: -25 };
    valueOffset = { x: 40, y: 20 };
  }
  // --- PNP BJT ---
  else if (type === 'bjt_pnp') {
    lines.push({ points: [15, -12, 15, 12] }); // Base vertical line
    lines.push({ points: [15, -8,  25, -13] }); // Collector angle
    lines.push({ points: [25, -13, 25, -20] }); // Collector lead
    lines.push({ points: [15,  8,  25,  13] }); // Emitter angle
    lines.push({ points: [25,  13, 25,  20] }); // Emitter lead
    lines.push({ points: [0,   0,  15,   0] }); // Base lead
    paths.push({ data: "M 18 2 L 15 3 L 20 6 Z", fill: strokeColor }); // PNP arrow in on emitter
    texts.push({ text: 'C', x: 27, y: -20, size: 8, fill: '#555' });
    texts.push({ text: 'B', x: -8, y: -4, size: 8, fill: '#555' });
    texts.push({ text: 'E', x: 27, y: 12, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 25, y: -20 }, { x: 25, y: 20 }];
    labelOffset = { x: 40, y: -25 };
    valueOffset = { x: 40, y: 20 };
  }
  // --- N-CHANNEL MOSFET ---
  else if (type === 'mosfet_n' || type === 'mosfet_2n7000' || type === 'mosfet_irf540') {
    // Gate, insulating gap, three-segment channel, bulk arrow inward
    paths.push({ data: "M 0 0 L 12 0 M 12 -12 L 12 12", fill: "transparent" }); // Gate line + body contact
    paths.push({ data: "M 16 -12 L 16 -6 M 16 -3 L 16 3 M 16 6 L 16 12", fill: "transparent" }); // Channel segments
    paths.push({ data: "M 25 -20 L 25 -9 L 16 -9", fill: "transparent" }); // Drain lead
    paths.push({ data: "M 25 20 L 25 9 L 16 9", fill: "transparent" }); // Source lead
    paths.push({ data: "M 16 0 L 25 0 M 25 0 L 25 20", fill: "transparent" }); // Bulk + source tie
    paths.push({ data: "M 22 -3 L 16 0 L 22 3 Z", fill: strokeColor }); // Arrow IN (N-ch)
    texts.push({ text: 'D', x: 27, y: -20, size: 8, fill: '#555' });
    texts.push({ text: 'G', x: -8, y: -4, size: 8, fill: '#555' });
    texts.push({ text: 'S', x: 27, y: 12, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 25, y: -20 }, { x: 25, y: 20 }];
    labelOffset = { x: 40, y: -25 };
    valueOffset = { x: 40, y: 20 };
  }
  // --- P-CHANNEL MOSFET ---
  else if (type === 'mosfet_p' || type === 'mosfet_irf9540') {
    paths.push({ data: "M 0 0 L 12 0 M 12 -12 L 12 12", fill: "transparent" });
    paths.push({ data: "M 16 -12 L 16 -6 M 16 -3 L 16 3 M 16 6 L 16 12", fill: "transparent" });
    paths.push({ data: "M 25 -20 L 25 -9 L 16 -9", fill: "transparent" });
    paths.push({ data: "M 25 20 L 25 9 L 16 9", fill: "transparent" });
    paths.push({ data: "M 16 0 L 25 0 M 25 0 L 25 20", fill: "transparent" });
    paths.push({ data: "M 19 -3 L 25 0 L 19 3 Z", fill: strokeColor }); // Arrow OUT (P-ch)
    texts.push({ text: 'D', x: 27, y: -20, size: 8, fill: '#555' });
    texts.push({ text: 'G', x: -8, y: -4, size: 8, fill: '#555' });
    texts.push({ text: 'S', x: 27, y: 12, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 25, y: -20 }, { x: 25, y: 20 }];
    labelOffset = { x: 40, y: -25 };
    valueOffset = { x: 40, y: 20 };
  }
  // --- SCHOTTKY DIODE ---
  else if (type === 'schottky_diode') {
    // Same triangle body as DiodeSchottky but self-contained
    paths.push({ data: "M 23 8 L 36 0 L 23 -8 Z", fill: strokeColor }); // Triangle (anode→cathode)
    lines.push({ points: [36, 8, 36, -8] }); // Cathode bar
    // Schottky S-hooks on cathode bar
    paths.push({ data: "M 32 -8 L 36 -8 L 36 8 L 32 8 M 32 -8 L 32 -4 M 32 8 L 32 4", fill: "transparent" });
    lines.push({ points: [0, 0, 23, 0] });  // Anode lead
    lines.push({ points: [36, 0, 60, 0] }); // Cathode lead
    texts.push({ text: 'A', x: 2, y: -6, size: 8, fill: '#555' });
    texts.push({ text: 'K', x: 50, y: -6, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -25 };
    valueOffset = { x: 15, y: 15 };
  }
  else {
    return null;
  }

  geom.pins = pins;
  geom.labelOffset = labelOffset;
  geom.valueOffset = valueOffset;
  return geom;
}
