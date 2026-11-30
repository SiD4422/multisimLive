import type { SchematicComponent } from '../../../store/useSchematicStore';
import { standardICLibrary } from '../../../data/components';
import { createEmptySymbolGeometry, type SymbolPrimitiveGeometry } from '../symbolGeometryTypes';

export function buildExtendedSymbolGeometry(
  component: SchematicComponent,
  strokeColor: string,
): SymbolPrimitiveGeometry | null {
  const type = component.type;
  const geom = createEmptySymbolGeometry();
  const { paths, circles, rects, lines, texts } = geom;
  let { pins, labelOffset, valueOffset } = geom;

  // --- LM741 SINGLE OP-AMP ---
  if (type === 'ic_lm741') {
    // Triangle op-amp body with 5 pins (IN+, IN-, VCC, VEE, OUT)
    paths.push({ data: "M 10 -25 L 50 0 L 10 25 Z", fill: "#fff" });
    // IN+ lead
    paths.push({ data: "M 0 -15 L 10 -15 M 13 -15 L 17 -15 M 15 -17 L 15 -13", fill: "transparent" });
    // IN- lead
    paths.push({ data: "M 0 15 L 10 15 M 13 15 L 17 15", fill: "transparent" });
    // OUT lead
    paths.push({ data: "M 50 0 L 60 0", fill: "transparent" });
    // VCC stub (top) and VEE stub (bottom)
    paths.push({ data: "M 40 -10 L 40 -35 M 40 10 L 40 35", fill: "transparent" });
    texts.push({ text: 'LM741', x: 12, y: -2, size: 8, fill: '#333' });
    pins = [
      { x: 0, y: -15 }, // INP
      { x: 0, y:  15 }, // INM
      { x: 40, y: -35 }, // VCC
      { x: 40, y:  35 }, // VEE
      { x: 60, y:   0 }, // OUT
    ];
    labelOffset = { x: 25, y: -48 };
    valueOffset = { x: 25, y: 42 };
  }
  // --- LM324 QUAD OP-AMP (shown as dual, same as LM358 body) ---
  else if (type === 'ic_lm324') {
    paths.push({ data: "M 0 -38 L 60 -38 L 60 38 L 0 38 Z", fill: "#fff" });
    paths.push({ data: "M 25 -38 A 5 5 0 0 0 35 -38", fill: "transparent" }); // Notch
    lines.push({ points: [-15, -25, 0, -25] });
    lines.push({ points: [-15, -10, 0, -10] });
    lines.push({ points: [-15,  10, 0,  10] });
    lines.push({ points: [-15,  25, 0,  25] });
    texts.push({ text: '1+', x: 3, y: -29, size: 7 });
    texts.push({ text: '1-', x: 3, y: -14, size: 7 });
    texts.push({ text: '2+', x: 3, y:   6, size: 7 });
    texts.push({ text: '2-', x: 3, y:  21, size: 7 });
    lines.push({ points: [60, -18, 75, -18] });
    lines.push({ points: [60,  18, 75,  18] });
    texts.push({ text: 'OUT1', x: 35, y: -22, size: 7 });
    texts.push({ text: 'OUT2', x: 35, y:  14, size: 7 });
    lines.push({ points: [30, -38, 30, -45] });
    lines.push({ points: [30,  38, 30,  45] });
    texts.push({ text: 'VCC', x: 21, y: -34, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  28, size: 7 });
    texts.push({ text: 'LM324', x: 16, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -25 }, { x: -15, y: -10 }, { x: 75, y: -18 },
      { x: -15, y:  10 }, { x: -15, y:  25 }, { x: 75, y:  18 },
      { x: 30, y: -45 }, { x: 30, y: 45 }
    ];
    labelOffset = { x: 30, y: -58 };
    valueOffset = { x: 30, y: 58 };
  }
  // --- NE5532 DUAL LOW-NOISE OP-AMP (same shape as LM358) ---
  else if (type === 'ic_ne5532') {
    paths.push({ data: "M 0 -38 L 60 -38 L 60 38 L 0 38 Z", fill: "#fff" });
    paths.push({ data: "M 25 -38 A 5 5 0 0 0 35 -38", fill: "transparent" });
    lines.push({ points: [-15, -25, 0, -25] });
    lines.push({ points: [-15, -10, 0, -10] });
    lines.push({ points: [-15,  10, 0,  10] });
    lines.push({ points: [-15,  25, 0,  25] });
    texts.push({ text: '1+', x: 3, y: -29, size: 7 });
    texts.push({ text: '1-', x: 3, y: -14, size: 7 });
    texts.push({ text: '2+', x: 3, y:   6, size: 7 });
    texts.push({ text: '2-', x: 3, y:  21, size: 7 });
    lines.push({ points: [60, -18, 75, -18] });
    lines.push({ points: [60,  18, 75,  18] });
    texts.push({ text: 'OUT1', x: 35, y: -22, size: 7 });
    texts.push({ text: 'OUT2', x: 35, y:  14, size: 7 });
    lines.push({ points: [30, -38, 30, -45] });
    lines.push({ points: [30,  38, 30,  45] });
    texts.push({ text: 'VCC', x: 21, y: -34, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  28, size: 7 });
    texts.push({ text: 'NE5532', x: 14, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -25 }, { x: -15, y: -10 }, { x: 75, y: -18 },
      { x: -15, y:  10 }, { x: -15, y:  25 }, { x: 75, y:  18 },
      { x: 30, y: -45 }, { x: 30, y: 45 }
    ];
    labelOffset = { x: 30, y: -58 };
    valueOffset = { x: 30, y: 58 };
  }
  // --- 7474 D FLIP-FLOP ---
  else if (type === 'ic_7474') {
    // IC rectangle body
    paths.push({ data: "M 0 -40 L 60 -40 L 60 40 L 0 40 Z", fill: "#fff" });
    paths.push({ data: "M 25 -40 A 5 5 0 0 0 35 -40", fill: "transparent" }); // Notch
    // Left pins: D (-20), CLK (0), /PRE (20)
    lines.push({ points: [-15, -20, 0, -20] });
    lines.push({ points: [-15,   0, 0,   0] });
    lines.push({ points: [-15,  20, 0,  20] });
    texts.push({ text: 'D',    x: 3, y: -24, size: 8 });
    texts.push({ text: 'CLK',  x: 3, y:  -4, size: 7 });
    texts.push({ text: '/PRE', x: 3, y:  16, size: 7 });
    paths.push({ data: "M 0 -4 L 7 0 L 0 4", fill: "transparent" }); // Clock triangle
    // Right pins: Q (-15), /Q (15)
    lines.push({ points: [60, -15, 75, -15] });
    lines.push({ points: [60,  15, 75,  15] });
    texts.push({ text: 'Q',  x: 42, y: -19, size: 8 });
    texts.push({ text: '/Q', x: 42, y:  11, size: 8 });
    // Bottom /CLR
    lines.push({ points: [30, 40, 30, 50] });
    texts.push({ text: '/CLR', x: 18, y: 32, size: 7 });
    // Supply stubs
    lines.push({ points: [30, -40, 30, -50] });
    texts.push({ text: 'VCC', x: 21, y: -36, size: 7 });
    texts.push({ text: '7474', x: 18, y:  -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -20 }, // D
      { x: -15, y:   0 }, // CLK
      { x: -15, y:  20 }, // /PRE
      { x:  30, y:  50 }, // /CLR
      { x:  75, y: -15 }, // Q
      { x:  75, y:  15 }, // /Q
      { x:  30, y: -50 }, // VCC
      { x:  30, y:  50 }, // GND (same as /CLR lead end — user connects GND here)
    ];
    labelOffset = { x: 30, y: -62 };
    valueOffset = { x: 30, y: 62 };
  }
  // --- L293D MOTOR DRIVER ---
  else if (type === 'ic_l293d') {
    paths.push({ data: "M 0 -50 L 60 -50 L 60 50 L 0 50 Z", fill: "#fff" });
    paths.push({ data: "M 25 -50 A 5 5 0 0 0 35 -50", fill: "transparent" }); // Notch
    // Left pins
    lines.push({ points: [-15, -35, 0, -35] });
    lines.push({ points: [-15, -20, 0, -20] });
    lines.push({ points: [-15,   0, 0,   0] });
    texts.push({ text: 'EN1', x: 2, y: -39, size: 7 });
    texts.push({ text: 'IN1', x: 2, y: -24, size: 7 });
    texts.push({ text: 'IN2', x: 2, y:  -4, size: 7 });
    // Right pins
    lines.push({ points: [60, -20, 75, -20] });
    lines.push({ points: [60,   0, 75,   0] });
    texts.push({ text: 'OUT1', x: 30, y: -24, size: 7 });
    texts.push({ text: 'OUT2', x: 30, y:  -4, size: 7 });
    // Supply stubs
    lines.push({ points: [30, -50, 30, -60] });
    lines.push({ points: [30,  50, 30,  60] });
    texts.push({ text: 'VCC1', x: 18, y: -46, size: 7 });
    texts.push({ text: 'VCC2', x: 18, y:  20, size: 7 });
    texts.push({ text: 'GND',  x: 20, y:  38, size: 7 });
    texts.push({ text: 'L293D', x: 14, y:  -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -35 }, // EN1
      { x: -15, y: -20 }, // IN1
      { x:  75, y: -20 }, // OUT1
      { x:  75, y:   0 }, // OUT2
      { x: -15, y:   0 }, // IN2
      { x:  30, y: -60 }, // VCC1
      { x:  30, y: -60 }, // VCC2 (tied together visually)
      { x:  30, y:  60 }, // GND
    ];
    labelOffset = { x: 30, y: -72 };
    valueOffset = { x: 30, y: 72 };
  }
  // --- LED ---
  else if (type === 'led') {
    // Filled diode triangle + cathode bar + two light-ray arrows
    paths.push({ data: "M 23 8 L 36 0 L 23 -8 Z", fill: strokeColor }); // Diode triangle
    lines.push({ points: [36, 8, 36, -8] });                              // Cathode bar
    lines.push({ points: [0, 0, 23, 0] });                                // Anode lead
    lines.push({ points: [36, 0, 60, 0] });                               // Cathode lead
    // Emission arrows pointing away from diode
    paths.push({ data: "M 40 -12 L 48 -20 M 48 -20 L 44 -20 M 48 -20 L 48 -16", fill: "transparent" });
    paths.push({ data: "M 44 -8  L 52 -16 M 52 -16 L 48 -16 M 52 -16 L 52 -12", fill: "transparent" });
    texts.push({ text: 'A', x: 2,  y: -8, size: 8, fill: '#555' });
    texts.push({ text: 'K', x: 49, y: -8, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -30 };
    valueOffset = { x: 15, y: 15 };
  }
  // --- ZENER DIODE ---
  else if (type === 'zener_diode') {
    paths.push({ data: "M 23 8 L 36 0 L 23 -8 Z", fill: strokeColor }); // Diode triangle
    // Zener bar with Z-hooks
    paths.push({ data: "M 32 -8 L 36 -8 L 36 8 L 40 8", fill: "transparent" });
    lines.push({ points: [0, 0, 23, 0] });
    lines.push({ points: [36, 0, 60, 0] });
    texts.push({ text: 'A', x: 2,  y: -8, size: 8, fill: '#555' });
    texts.push({ text: 'K', x: 49, y: -8, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -25 };
    valueOffset = { x: 15, y: 15 };
  }
  // --- QUARTZ CRYSTAL ---
  else if (type === 'crystal') {
    lines.push({ points: [0, 0, 18, 0] });                               // Left lead
    lines.push({ points: [18, -9, 18, 9] });                             // Left plate
    paths.push({ data: "M 22 -7 L 30 -7 L 30 7 L 22 7 Z", fill: "transparent" }); // Crystal body
    lines.push({ points: [34, -9, 34, 9] });                             // Right plate
    lines.push({ points: [34, 0, 60, 0] });                              // Right lead
    texts.push({ text: 'XTAL', x: 18, y: -16, size: 8, fill: '#555' });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -28 };
    valueOffset = { x: 15, y: 15 };
  }
  // --- VARIABLE CAPACITOR (TRIMMER) ---
  else if (type === 'variable_capacitor') {
    // Standard cap plates with diagonal arrow through (trimmer symbol)
    paths.push({ data: "M 0 0 L 25 0 M 25 -10 L 25 10 M 35 -10 L 35 10 M 35 0 L 60 0", fill: "transparent" });
    // Diagonal arrow indicating variability
    paths.push({ data: "M 15 12 L 45 -12 M 42 -12 L 45 -12 L 45 -9", fill: "transparent" });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -25 };
    valueOffset = { x: 15, y: 18 };
  }
  // --- SPDT RELAY ---
  else if (type === 'relay_spdt') {
    // Coil (left rectangle)
    paths.push({ data: "M -28 -10 L -8 -10 L -8 10 L -28 10 Z", fill: "#fff" });
    // Coil leads
    lines.push({ points: [-38, -15, -28, -15] });  // COIL+
    lines.push({ points: [-38,  15, -28,  15] });  // COIL-
    // Coil internal symbol (small horizontal lines)
    for (let i = 0; i < 3; i++) {
      lines.push({ points: [-25 + i*6, -10, -25 + i*6, 10] });
    }
    texts.push({ text: '+', x: -37, y: -20, size: 8, fill: '#555' });
    texts.push({ text: '−', x: -37, y:  10, size: 9, fill: '#555' });
    // Armature pivot dot
    circles.push({ x: 8, y: 0, r: 2, fill: strokeColor });
    // COM lead (centre)
    lines.push({ points: [8, 0, 30, 0] });
    // NO contact (above) — switch lever open
    lines.push({ points: [30, -20, 55, -20] });
    lines.push({ points: [30,  0,  50, -16] }); // lever
    circles.push({ x: 30, y: -20, r: 2, fill: "transparent" });
    // NC contact (below) — normally closed
    lines.push({ points: [30, 20, 55, 20] });
    circles.push({ x: 30, y: 20, r: 2, fill: "transparent" });
    texts.push({ text: 'NO', x: 57, y: -25, size: 8, fill: '#22c55e' });
    texts.push({ text: 'NC', x: 57, y:  15, size: 8, fill: '#ef4444' });
    texts.push({ text: 'COM', x: 56, y: -5, size: 7, fill: '#555' });
    pins = [
      { x: -38, y: -15 }, // COIL+
      { x: -38, y:  15 }, // COIL-
      { x:  55, y:   0 }, // COM
      { x:  55, y: -20 }, // NO
      { x:  55, y:  20 }, // NC
    ];
    labelOffset = { x: 5, y: -35 };
    valueOffset = { x: 5, y: 35 };
  }
  // --- LM386 AUDIO AMPLIFIER ---
  else if (type === 'ic_lm386') {
    paths.push({ data: "M 0 -38 L 60 -38 L 60 38 L 0 38 Z", fill: "#fff" });
    paths.push({ data: "M 25 -38 A 5 5 0 0 0 35 -38", fill: "transparent" }); // Notch
    lines.push({ points: [-15, -20, 0, -20] }); // IN+
    lines.push({ points: [-15,   0, 0,   0] }); // IN-
    lines.push({ points: [ 60,   0, 75,   0] }); // OUT
    lines.push({ points: [ 30, -38, 30, -45] }); // VS
    lines.push({ points: [ 30,  38, 30,  45] }); // GND
    lines.push({ points: [ 30,  25, 30,  38] }); // GAIN stub
    texts.push({ text: 'IN+',  x: 3,  y: -24, size: 7 });
    texts.push({ text: 'IN-',  x: 3,  y:  -4, size: 7 });
    texts.push({ text: 'OUT',  x: 38, y:  -4, size: 7 });
    texts.push({ text: 'VS',   x: 21, y: -34, size: 7 });
    texts.push({ text: 'GND',  x: 18, y:  22, size: 7 });
    texts.push({ text: 'GAIN', x: 18, y:  14, size: 7 });
    texts.push({ text: 'LM386', x: 14, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -20 }, // INP
      { x: -15, y:   0 }, // INM
      { x:  30, y: -45 }, // VS
      { x:  30, y:  45 }, // GND
      { x:  75, y:   0 }, // OUT
      { x:  30, y:  38 }, // GAIN
    ];
    labelOffset = { x: 30, y: -58 };
    valueOffset = { x: 30, y: 58 };
  }
  // --- LM393 DUAL COMPARATOR ---
  else if (type === 'ic_lm393') {
    paths.push({ data: "M 0 -38 L 60 -38 L 60 38 L 0 38 Z", fill: "#fff" });
    paths.push({ data: "M 25 -38 A 5 5 0 0 0 35 -38", fill: "transparent" });
    lines.push({ points: [-15, -25, 0, -25] });
    lines.push({ points: [-15, -10, 0, -10] });
    lines.push({ points: [-15,  10, 0,  10] });
    lines.push({ points: [-15,  25, 0,  25] });
    texts.push({ text: '1+', x: 3, y: -29, size: 7 });
    texts.push({ text: '1-', x: 3, y: -14, size: 7 });
    texts.push({ text: '2+', x: 3, y:   6, size: 7 });
    texts.push({ text: '2-', x: 3, y:  21, size: 7 });
    lines.push({ points: [60, -18, 75, -18] });
    lines.push({ points: [60,  18, 75,  18] });
    texts.push({ text: 'O1', x: 38, y: -22, size: 7 });
    texts.push({ text: 'O2', x: 38, y:  14, size: 7 });
    lines.push({ points: [30, -38, 30, -45] });
    lines.push({ points: [30,  38, 30,  45] });
    texts.push({ text: 'VCC', x: 21, y: -34, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  28, size: 7 });
    texts.push({ text: 'LM393', x: 14, y: -4, size: 9, fill: '#333' });
    // Open-collector marker on outputs
    circles.push({ x: 72, y: -18, r: 3, fill: "#fff" });
    circles.push({ x: 72, y:  18, r: 3, fill: "#fff" });
    pins = [
      { x: -15, y: -25 }, { x: -15, y: -10 }, { x: 75, y: -18 },
      { x: -15, y:  10 }, { x: -15, y:  25 }, { x: 75, y:  18 },
      { x:  30, y: -45 }, { x: 30, y: 45 }
    ];
    labelOffset = { x: 30, y: -58 };
    valueOffset = { x: 30, y: 58 };
  }
  // --- 7490 DECADE COUNTER ---
  else if (type === 'ic_7490') {
    paths.push({ data: "M 0 -45 L 60 -45 L 60 45 L 0 45 Z", fill: "#fff" });
    paths.push({ data: "M 25 -45 A 5 5 0 0 0 35 -45", fill: "transparent" });
    // Left pins
    lines.push({ points: [-15, -30, 0, -30] }); // CLKA
    lines.push({ points: [-15, -15, 0, -15] }); // CLKB
    lines.push({ points: [-15,   0, 0,   0] }); // R01
    lines.push({ points: [-15,  15, 0,  15] }); // R02
    texts.push({ text: 'CLKA', x: 2, y: -34, size: 7 });
    texts.push({ text: 'CLKB', x: 2, y: -19, size: 7 });
    texts.push({ text: 'R01',  x: 2, y:  -4, size: 7 });
    texts.push({ text: 'R02',  x: 2, y:  11, size: 7 });
    // Right pins
    lines.push({ points: [60, -30, 75, -30] }); // QA
    lines.push({ points: [60, -15, 75, -15] }); // QB
    lines.push({ points: [60,   0, 75,   0] }); // QC
    lines.push({ points: [60,  15, 75,  15] }); // QD
    texts.push({ text: 'QA', x: 38, y: -34, size: 7 });
    texts.push({ text: 'QB', x: 38, y: -19, size: 7 });
    texts.push({ text: 'QC', x: 38, y:  -4, size: 7 });
    texts.push({ text: 'QD', x: 38, y:  11, size: 7 });
    // Supply
    lines.push({ points: [30, -45, 30, -55] });
    lines.push({ points: [30,  45, 30,  55] });
    texts.push({ text: 'VCC', x: 21, y: -41, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  34, size: 7 });
    texts.push({ text: '7490', x: 18, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -30 }, { x: -15, y: -15 }, { x: -15, y: 0 }, { x: -15, y: 15 },
      { x: 75, y: -30 }, { x: 75, y: -15 }, { x: 75, y: 0 }, { x: 75, y: 15 },
      { x: 30, y: -55 }, { x: 30, y: 55 }
    ];
    labelOffset = { x: 30, y: -68 };
    valueOffset = { x: 30, y: 68 };
  }
  // --- ULN2003 DARLINGTON ARRAY ---
  else if (type === 'ic_uln2003') {
    paths.push({ data: "M 0 -45 L 60 -45 L 60 45 L 0 45 Z", fill: "#fff" });
    paths.push({ data: "M 25 -45 A 5 5 0 0 0 35 -45", fill: "transparent" });
    // Left: 4 inputs
    const uln_ys = [-30, -15, 0, 15];
    ['IN1','IN2','IN3','IN4'].forEach((lbl, i) => {
      lines.push({ points: [-15, uln_ys[i], 0, uln_ys[i]] });
      texts.push({ text: lbl, x: 2, y: uln_ys[i] - 4, size: 7 });
    });
    // Right: 4 outputs
    ['O1','O2','O3','O4'].forEach((lbl, i) => {
      lines.push({ points: [60, uln_ys[i], 75, uln_ys[i]] });
      texts.push({ text: lbl, x: 38, y: uln_ys[i] - 4, size: 7 });
    });
    // Supply
    lines.push({ points: [30, -45, 30, -55] }); // COM
    lines.push({ points: [30,  45, 30,  55] }); // GND
    texts.push({ text: 'COM', x: 18, y: -41, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  34, size: 7 });
    texts.push({ text: 'ULN2003', x: 9, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -30 }, { x: -15, y: -15 }, { x: -15, y: 0 }, { x: -15, y: 15 },
      { x: 75, y: -30 }, { x: 75, y: -15 }, { x: 75, y: 0 }, { x: 75, y: 15 },
      { x: 30, y: -55 }, { x: 30, y: 55 }
    ];
    labelOffset = { x: 30, y: -68 };
    valueOffset = { x: 30, y: 68 };
  }
  // --- 74HC595 SHIFT REGISTER ---
  else if (type === 'ic_74hc595') {
    paths.push({ data: "M 0 -45 L 60 -45 L 60 45 L 0 45 Z", fill: "#fff" });
    paths.push({ data: "M 25 -45 A 5 5 0 0 0 35 -45", fill: "transparent" });
    // Left pins
    const sr_lbls = ['SER','SRCLK','RCLK','/SRCLR','/OE'];
    const sr_ys   = [-35, -20, -5, 10, 25];
    sr_lbls.forEach((lbl, i) => {
      lines.push({ points: [-15, sr_ys[i], 0, sr_ys[i]] });
      texts.push({ text: lbl, x: 2, y: sr_ys[i] - 4, size: 6 });
    });
    // Right: Q7S cascade output
    lines.push({ points: [60, 25, 75, 25] });
    texts.push({ text: 'Q7S', x: 38, y: 21, size: 7 });
    // Supply
    lines.push({ points: [30, -45, 30, -55] });
    lines.push({ points: [30,  45, 30,  55] });
    texts.push({ text: 'VCC', x: 21, y: -41, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  34, size: 7 });
    texts.push({ text: '74HC595', x: 8, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -35 }, { x: -15, y: -20 }, { x: -15, y: -5 },
      { x: -15, y:  10 }, { x: -15, y:  25 },
      { x: 75, y: 25 },
      { x: 30, y: -55 }, { x: 30, y: 55 }
    ];
    labelOffset = { x: 30, y: -68 };
    valueOffset = { x: 30, y: 68 };
  }
  // --- 7805 / 7812 FIXED REGULATOR ---
  else if (type === 'ic_7805' || type === 'ic_7812') {
    const label = type === 'ic_7805' ? '7805' : '7812';
    const vout  = type === 'ic_7805' ? '+5V' : '+12V';
    paths.push({ data: "M 10 -15 L 50 -15 L 50 15 L 10 15 Z", fill: "#fff" }); // Body
    lines.push({ points: [0,  0, 10,  0] }); // IN lead
    lines.push({ points: [50, 0, 60,  0] }); // OUT lead
    lines.push({ points: [30,15, 30, 25] }); // GND lead
    texts.push({ text: 'IN',  x: 12, y: -5, size: 8, fill: '#333' });
    texts.push({ text: 'OUT', x: 33, y: -5, size: 8, fill: '#333' });
    texts.push({ text: 'GND', x: 21, y:  6, size: 8, fill: '#333' });
    texts.push({ text: label, x: 13, y:-13, size: 7, fill: '#666' });
    texts.push({ text: vout,  x: 14, y: 12, size: 7, fill: '#22c55e' });
    pins = [{ x: 0, y: 0 }, { x: 30, y: 25 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -30 };
    valueOffset = { x: 15, y: 38 };
  }
  // --- NTC THERMISTOR ---
  else if (type === 'thermistor') {
    // Resistor zigzag + diagonal arrow (like variable resistor) + NTC label
    lines.push({ points: [0, 0, 16.5, 0] });
    lines.push({ points: [16.5,0, 19.5,-5, 23.5,4, 28.5,-5, 32.5,4, 37.5,-5, 41.5,4, 43.5,0] });
    lines.push({ points: [43.5, 0, 60, 0] });
    // Diagonal arrow through body
    paths.push({ data: "M 10 12 L 50 -12 M 47 -12 L 50 -12 L 50 -9", fill: "transparent" });
    texts.push({ text: 'NTC', x: 18, y: -14, size: 8, fill: '#f59e0b' });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -28 };
    valueOffset = { x: 15, y: 18 };
  }
  // --- 7447 BCD TO 7-SEGMENT DECODER ---
  else if (type === 'ic_7447') {
    paths.push({ data: "M 0 -50 L 60 -50 L 60 50 L 0 50 Z", fill: "#fff" });
    paths.push({ data: "M 25 -50 A 5 5 0 0 0 35 -50", fill: "transparent" });
    // Left: BCD inputs A-D
    [['A',-35],['B',-20],['C',-5],['D',10]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number) - 4, size: 8 });
    });
    // Right: segment outputs a-g
    [['a',-35],['b',-22],['c',-9],['d',4],['e',17],['f',30],['g',43]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 40, y: (y as number) - 4, size: 8 });
    });
    lines.push({ points: [30, -50, 30, -60] });
    lines.push({ points: [30,  50, 30,  60] });
    texts.push({ text: 'VCC', x: 21, y: -46, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  38, size: 7 });
    texts.push({ text: '7447', x: 18, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -35 }, { x: -15, y: -20 }, { x: -15, y: -5 }, { x: -15, y: 10 },
      { x: 75, y: -35 }, { x: 75, y: -22 }, { x: 75, y: -9 },
      { x: 75, y: 4 }, { x: 75, y: 17 }, { x: 75, y: 30 }, { x: 75, y: 43 },
      { x: 30, y: -60 }, { x: 30, y: 60 }
    ];
    labelOffset = { x: 30, y: -72 };
    valueOffset = { x: 30, y: 72 };
  }
  // --- 74HC245 BUS TRANSCEIVER ---
  else if (type === 'ic_74hc245') {
    paths.push({ data: "M 0 -40 L 60 -40 L 60 40 L 0 40 Z", fill: "#fff" });
    paths.push({ data: "M 25 -40 A 5 5 0 0 0 35 -40", fill: "transparent" });
    [['DIR',-35],['/OE',-20],['A1',-5],['A2',10]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number) - 4, size: 7 });
    });
    [['B1',-5],['B2',10]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 40, y: (y as number) - 4, size: 7 });
    });
    // Bidirectional arrows in body
    paths.push({ data: "M 20 0 L 40 0 M 37 -3 L 40 0 L 37 3 M 23 -3 L 20 0 L 23 3", fill: "transparent" });
    lines.push({ points: [30, -40, 30, -50] });
    lines.push({ points: [30,  40, 30,  50] });
    texts.push({ text: 'VCC', x: 21, y: -36, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  28, size: 7 });
    texts.push({ text: '74HC245', x: 6, y: -14, size: 8, fill: '#333' });
    pins = [
      { x: -15, y: -35 }, { x: -15, y: -20 }, { x: -15, y: -5 }, { x: -15, y: 10 },
      { x: 75, y: -5 }, { x: 75, y: 10 },
      { x: 30, y: -50 }, { x: 30, y: 50 }
    ];
    labelOffset = { x: 30, y: -62 };
    valueOffset = { x: 30, y: 62 };
  }
  // --- MAX232 RS-232 LEVEL CONVERTER ---
  else if (type === 'ic_max232') {
    paths.push({ data: "M 0 -45 L 60 -45 L 60 45 L 0 45 Z", fill: "#fff" });
    paths.push({ data: "M 25 -45 A 5 5 0 0 0 35 -45", fill: "transparent" });
    [['T1IN',-30],['T2IN',-15],['R1OUT',0],['R2OUT',15]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number) - 4, size: 6 });
    });
    [['T1OUT',-30],['T2OUT',-15],['R1IN',0],['R2IN',15]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 32, y: (y as number) - 4, size: 6 });
    });
    lines.push({ points: [30, -45, 30, -55] });
    lines.push({ points: [30,  45, 30,  55] });
    texts.push({ text: 'VCC', x: 21, y: -41, size: 7 });
    texts.push({ text: 'GND', x: 21, y:  33, size: 7 });
    texts.push({ text: 'MAX232', x: 12, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -30 }, { x: -15, y: -15 }, { x: -15, y: 0 }, { x: -15, y: 15 },
      { x: 75, y: -30 }, { x: 75, y: -15 }, { x: 75, y: 0 }, { x: 75, y: 15 },
      { x: 30, y: -55 }, { x: 30, y: 55 }
    ];
    labelOffset = { x: 30, y: -68 };
    valueOffset = { x: 30, y: 68 };
  }
  // --- TL074 QUAD JFET OP-AMP (dual shown, same body as LM358) ---
  else if (type === 'ic_tl074') {
    paths.push({ data: "M 0 -38 L 60 -38 L 60 38 L 0 38 Z", fill: "#fff" });
    paths.push({ data: "M 25 -38 A 5 5 0 0 0 35 -38", fill: "transparent" });
    lines.push({ points: [-15,-25, 0,-25] }); lines.push({ points: [-15,-10, 0,-10] });
    lines.push({ points: [-15, 10, 0, 10] }); lines.push({ points: [-15, 25, 0, 25] });
    texts.push({ text: '1+', x: 3, y: -29, size: 7 }); texts.push({ text: '1-', x: 3, y: -14, size: 7 });
    texts.push({ text: '2+', x: 3, y:   6, size: 7 }); texts.push({ text: '2-', x: 3, y:  21, size: 7 });
    lines.push({ points: [60,-18,75,-18] }); lines.push({ points: [60, 18,75, 18] });
    texts.push({ text: 'O1', x: 38, y:-22, size: 7 }); texts.push({ text: 'O2', x: 38, y: 14, size: 7 });
    lines.push({ points: [30,-38,30,-45] }); lines.push({ points: [30, 38,30, 45] });
    texts.push({ text: 'VCC', x: 21, y:-34, size: 7 }); texts.push({ text: 'VEE', x: 21, y: 28, size: 7 });
    texts.push({ text: 'TL074', x: 14, y: -4, size: 9, fill: '#333' });
    // JFET arrow markers on input pins
    paths.push({ data: "M -7 -25 L -4 -22 M -7 -10 L -4 -7", fill: "transparent" });
    pins = [
      { x: -15, y: -25 }, { x: -15, y: -10 }, { x: 75, y: -18 },
      { x: -15, y:  10 }, { x: -15, y:  25 }, { x: 75, y:  18 },
      { x:  30, y: -45 }, { x: 30, y: 45 }
    ];
    labelOffset = { x: 30, y: -58 }; valueOffset = { x: 30, y: 58 };
  }
  // --- AD620 INSTRUMENTATION AMPLIFIER ---
  else if (type === 'ic_ad620') {
    paths.push({ data: "M 0 -45 L 60 -45 L 60 45 L 0 45 Z", fill: "#fff" });
    paths.push({ data: "M 25 -45 A 5 5 0 0 0 35 -45", fill: "transparent" });
    // IN+, IN-
    lines.push({ points: [-15,-20, 0,-20] }); texts.push({ text: 'IN+', x: 2, y:-24, size: 7 });
    lines.push({ points: [-15, 20, 0, 20] }); texts.push({ text: 'IN-', x: 2, y: 16, size: 7 });
    // RG pins (top/bottom for external gain resistor)
    lines.push({ points: [30,-45,30,-55] }); texts.push({ text: 'RG1', x: 18, y:-51, size: 7 });
    lines.push({ points: [30, 45,30, 55] }); texts.push({ text: 'RG2', x: 18, y: 40, size: 7 });
    // REF, OUT
    lines.push({ points: [60, 20,75, 20] }); texts.push({ text: 'REF', x: 38, y: 16, size: 7 });
    lines.push({ points: [60,-20,75,-20] }); texts.push({ text: 'OUT', x: 38, y:-24, size: 7 });
    // VS+/VS- supply stubs inside body
    texts.push({ text: 'VS+', x: 21, y:-36, size: 7 }); texts.push({ text: 'VS-', x: 21, y: 26, size: 7 });
    texts.push({ text: 'AD620', x: 14, y: -4, size: 9, fill: '#333' });
    // G= annotation
    texts.push({ text: 'G=1+49k/Rg', x: 5, y: 8, size: 6, fill: '#888' });
    pins = [
      { x: -15, y: -20 }, { x: -15, y: 20 },
      { x:  30, y: -55 }, { x:  30, y: 55 },
      { x:  75, y:  20 }, { x:  75, y: -20 },
      { x:  30, y: -55 }, { x:  30, y: 55 }
    ];
    labelOffset = { x: 30, y: -68 }; valueOffset = { x: 30, y: 68 };
  }
  // --- NE566 VCO ---
  else if (type === 'ic_ne566') {
    paths.push({ data: "M 0 -40 L 60 -40 L 60 40 L 0 40 Z", fill: "#fff" });
    paths.push({ data: "M 25 -40 A 5 5 0 0 0 35 -40", fill: "transparent" });
    // Left: MOD, R, C pins
    lines.push({ points: [-15,  0, 0,  0] }); texts.push({ text: 'MOD', x: 2, y: -4, size: 7 });
    lines.push({ points: [-15,-20, 0,-20] }); texts.push({ text: 'R',   x: 2, y:-24, size: 7 });
    lines.push({ points: [-15, 20, 0, 20] }); texts.push({ text: 'C',   x: 2, y: 16, size: 7 });
    // Right: SQ OUT, TRI OUT
    lines.push({ points: [60,-15,75,-15] }); texts.push({ text: 'SQ',  x: 38, y:-19, size: 7 });
    lines.push({ points: [60, 15,75, 15] }); texts.push({ text: 'TRI', x: 38, y: 11, size: 7 });
    // Sine wave visual inside body
    paths.push({ data: "M 18 2 Q 21 -5 24 2 T 30 2 T 36 2 T 42 2", fill: "transparent" });
    // Supply
    lines.push({ points: [30,-40,30,-50] }); texts.push({ text: 'VCC', x: 21, y:-36, size: 7 });
    lines.push({ points: [30, 40,30, 50] }); texts.push({ text: 'GND', x: 21, y: 28, size: 7 });
    texts.push({ text: 'NE566', x: 13, y:-14, size: 9, fill: '#333' });
    pins = [
      { x:  30, y:  50 }, // GND
      { x: -15, y:   0 }, // MODV
      { x:  75, y: -15 }, // SQOUT
      { x:  75, y:  15 }, // TRIOUT
      { x: -15, y: -20 }, // RTIM
      { x: -15, y:  20 }, // CTIM
      { x:  30, y: -50 }, // VCC
    ];
    labelOffset = { x: 30, y: -62 }; valueOffset = { x: 30, y: 62 };
  }
  // --- CD4017 JOHNSON DECADE COUNTER ---
  else if (type === 'ic_cd4017') {
    paths.push({ data: "M 0 -50 L 60 -50 L 60 50 L 0 50 Z", fill: "#fff" });
    paths.push({ data: "M 25 -50 A 5 5 0 0 0 35 -50", fill: "transparent" });
    // Left pins
    [['CLK',-35],['CLKINH',-20],['RST',-5]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number) - 4, size: 6 });
    });
    // Right pins Q0-Q4 + CO
    [['Q0',-35],['Q1',-22],['Q2',-9],['Q3',4],['Q4',17],['CO',30]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 40, y: (y as number) - 4, size: 7 });
    });
    lines.push({ points: [30,-50,30,-60] }); lines.push({ points: [30, 50,30, 60] });
    texts.push({ text: 'VDD', x: 21, y:-46, size: 7 }); texts.push({ text: 'VSS', x: 21, y: 38, size: 7 });
    texts.push({ text: 'CD4017', x: 10, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y: -35 }, { x: -15, y: -20 }, { x: -15, y: -5 },
      { x: 75, y: -35 }, { x: 75, y: -22 }, { x: 75, y: -9 },
      { x: 75, y:   4 }, { x: 75, y:  17 }, { x: 75, y:  30 },
      { x: 30, y: -60 }, { x: 30, y:  60 }
    ];
    labelOffset = { x: 30, y: -72 }; valueOffset = { x: 30, y: 72 };
  }
  // --- 4N35 OPTOCOUPLER ---
  else if (type === 'optocoupler_4n35') {
    // Outer box
    paths.push({ data: "M -28 -25 L 38 -25 L 38 25 L -28 25 Z", fill: "#fff" });
    // LED left side
    paths.push({ data: "M -18 -15 L -10 -7 L -18 1 Z", fill: strokeColor });
    lines.push({ points: [-10, -15, -10, 1] }); // Cathode bar
    lines.push({ points: [-38, -15, -18, -15] }); // Anode lead (A)
    lines.push({ points: [-38,   1, -10,   1] }); // Cathode lead (K)
    // Light arrows right
    paths.push({ data: "M -4 -13 L 4 -7 M 4 -7 L 1 -7 M 4 -7 L 4 -10", fill: "transparent" });
    paths.push({ data: "M -4 -9  L 4 -3 M 4 -3 L 1 -3 M 4 -3 L 4 -6",  fill: "transparent" });
    // Phototransistor right side
    lines.push({ points: [16, -15, 16, 15] }); // Base
    lines.push({ points: [16,  -10, 26, -14] }); // Collector angle
    lines.push({ points: [26, -14, 26, -25] }); // Collector lead (C)
    lines.push({ points: [16,  10, 26, 14] });  // Emitter angle
    lines.push({ points: [26, 14, 26, 25] });   // Emitter lead (E)
    paths.push({ data: "M 23 8 L 24 13 L 20 12 Z", fill: strokeColor }); // NPN arrow
    texts.push({ text: 'A', x: -36, y: -20, size: 8, fill: '#555' });
    texts.push({ text: 'K', x: -36, y:   4, size: 8, fill: '#555' });
    texts.push({ text: 'C', x:  28, y: -22, size: 8, fill: '#555' });
    texts.push({ text: 'E', x:  28, y:  16, size: 8, fill: '#555' });
    pins = [{ x: -38, y: -15 }, { x: -38, y: 1 }, { x: 26, y: -25 }, { x: 26, y: 25 }];
    labelOffset = { x: 40, y: -35 }; valueOffset = { x: 40, y: 35 };
  }
  // --- MOV VARISTOR ---
  else if (type === 'varistor') {
    // Resistor zigzag with diagonal bidirectional arrow
    lines.push({ points: [0, 0, 16.5, 0] });
    lines.push({ points: [16.5,0, 19.5,-5, 23.5,4, 28.5,-5, 32.5,4, 37.5,-5, 41.5,4, 43.5,0] });
    lines.push({ points: [43.5, 0, 60, 0] });
    paths.push({ data: "M 10 12 L 50 -12 M 47 -12 L 50 -12 L 50 -9 M 13 12 L 10 12 L 10 9", fill: "transparent" });
    texts.push({ text: 'MOV', x: 16, y: -16, size: 8, fill: '#f97316' });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }];
    labelOffset = { x: 15, y: -28 }; valueOffset = { x: 15, y: 18 };
  }
  // --- LM2596 BUCK CONVERTER ---
  else if (type === 'ic_lm2596') {
    paths.push({ data: "M 0 -35 L 60 -35 L 60 35 L 0 35 Z", fill: "#fff" });
    paths.push({ data: "M 25 -35 A 5 5 0 0 0 35 -35", fill: "transparent" });
    lines.push({ points: [-15,-20, 0,-20] }); texts.push({ text: 'VIN',    x: 2, y:-24, size: 7 });
    lines.push({ points: [-15, 20, 0, 20] }); texts.push({ text: 'ON/OFF', x: 2, y: 16, size: 6 });
    lines.push({ points: [ 60,-20,75,-20] }); texts.push({ text: 'VOUT',   x: 37, y:-24, size: 7 });
    lines.push({ points: [ 60, 20,75, 20] }); texts.push({ text: 'FB',     x: 40, y: 16, size: 7 });
    lines.push({ points: [ 30, 35,30, 45] }); texts.push({ text: 'GND',    x: 21, y: 28, size: 7 });
    // Buck arrow inside
    paths.push({ data: "M 15 0 L 45 0 M 40 -4 L 45 0 L 40 4", fill: "transparent" });
    texts.push({ text: 'LM2596', x: 10, y:-14, size: 8, fill: '#333' });
    texts.push({ text: 'BUCK', x: 16, y: -4, size: 9, fill: '#333' });
    pins = [{ x: -15, y: -20 }, { x: 75, y: -20 }, { x: 75, y: 20 }, { x: -15, y: 20 }, { x: 30, y: 45 }];
    labelOffset = { x: 30, y: -48 }; valueOffset = { x: 30, y: 58 };
  }
  // --- IR2110 GATE DRIVER ---
  else if (type === 'ic_ir2110') {
    paths.push({ data: "M 0 -45 L 60 -45 L 60 45 L 0 45 Z", fill: "#fff" });
    paths.push({ data: "M 25 -45 A 5 5 0 0 0 35 -45", fill: "transparent" });
    [['HIN',-30],['LIN',-15],['SD',0],['VDD',15]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number)-4, size: 7 });
    });
    [['HO',-30],['VS',-15],['VB',0],['LO',15]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 40, y: (y as number)-4, size: 7 });
    });
    lines.push({ points: [30,-45,30,-55] }); texts.push({ text: 'VCC', x: 21, y:-41, size: 7 });
    lines.push({ points: [30, 45,30, 55] }); texts.push({ text: 'COM', x: 21, y: 33, size: 7 });
    texts.push({ text: 'IR2110', x: 10, y: -4, size: 9, fill: '#333' });
    pins = [
      { x: -15, y:-30 }, { x:-15, y:-15 }, { x:-15, y:0 }, { x:-15, y:15 },
      { x:  75, y:-30 }, { x: 75, y:-15 }, { x: 75, y:0 }, { x: 75, y:15 },
      { x:  30, y:-55 }, { x: 30, y: 55 }
    ];
    labelOffset = { x: 30, y: -68 }; valueOffset = { x: 30, y: 68 };
  }
  // --- ACS712 CURRENT SENSOR ---
  else if (type === 'ic_acs712') {
    paths.push({ data: "M 0 -35 L 60 -35 L 60 35 L 0 35 Z", fill: "#fff" });
    paths.push({ data: "M 25 -35 A 5 5 0 0 0 35 -35", fill: "transparent" });
    lines.push({ points: [-15,-15, 0,-15] }); texts.push({ text: 'IP+',  x: 2, y:-19, size: 7 });
    lines.push({ points: [-15, 15, 0, 15] }); texts.push({ text: 'IP-',  x: 2, y: 11, size: 7 });
    lines.push({ points: [ 60,  0,75,  0] }); texts.push({ text: 'VOUT', x: 38, y: -4, size: 7 });
    lines.push({ points: [ 30,-35,30,-45] }); texts.push({ text: 'VCC',  x: 21, y:-31, size: 7 });
    lines.push({ points: [ 30, 35,30, 45] }); texts.push({ text: 'GND',  x: 21, y: 24, size: 7 });
    // Hall sensor symbol (H in a circle)
    circles.push({ x: 30, y: 0, r: 10, fill: "#f0f9ff" });
    texts.push({ text: 'H', x: 26, y: -4, size: 10, fill: '#0ea5e9' });
    texts.push({ text: 'ACS712', x: 9, y:-24, size: 7, fill: '#333' });
    pins = [{ x:-15,y:-15 }, { x:-15,y:15 }, { x:75,y:0 }, { x:30,y:-45 }, { x:30,y:45 }];
    labelOffset = { x: 30, y: -58 }; valueOffset = { x: 30, y: 58 };
  }
  // --- LM567 TONE DECODER ---
  else if (type === 'ic_lm567') {
    paths.push({ data: "M 0 -38 L 60 -38 L 60 38 L 0 38 Z", fill: "#fff" });
    paths.push({ data: "M 25 -38 A 5 5 0 0 0 35 -38", fill: "transparent" });
    lines.push({ points: [-15,-20, 0,-20] }); texts.push({ text: 'C1',  x: 2, y:-24, size: 7 });
    lines.push({ points: [-15,  0, 0,  0] }); texts.push({ text: 'IN',  x: 2, y: -4, size: 7 });
    lines.push({ points: [-15, 20, 0, 20] }); texts.push({ text: 'C2',  x: 2, y: 16, size: 7 });
    lines.push({ points: [ 60,-15,75,-15] }); texts.push({ text: 'OUT', x: 38, y:-19, size: 7 });
    lines.push({ points: [ 60, 15,75, 15] }); texts.push({ text: 'R',   x: 40, y: 11, size: 7 });
    lines.push({ points: [ 30,-38,30,-48] }); texts.push({ text: 'VCC', x: 21, y:-34, size: 7 });
    lines.push({ points: [ 30, 38,30, 48] }); texts.push({ text: 'GND', x: 21, y: 27, size: 7 });
    // PLL symbol
    texts.push({ text: 'PLL', x: 20, y: -8, size: 10, fill: '#7c3aed' });
    texts.push({ text: 'LM567', x: 13, y: -28, size: 8, fill: '#333' });
    pins = [{ x:75,y:-15 }, { x:30,y:-48 }, { x:-15,y:0 }, { x:30,y:48 }, { x:-15,y:-20 }, { x:-15,y:20 }, { x:75,y:15 }];
    labelOffset = { x: 30, y: -60 }; valueOffset = { x: 30, y: 60 };
  }
  // --- CD4051 8-CHANNEL ANALOG MUX ---
  else if (type === 'ic_cd4051') {
    paths.push({ data: "M 0 -50 L 60 -50 L 60 50 L 0 50 Z", fill: "#fff" });
    paths.push({ data: "M 25 -50 A 5 5 0 0 0 35 -50", fill: "transparent" });
    [['A',-35],['B',-20],['C',-5],['INH',10]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number)-4, size: 7 });
    });
    // Z common pin (right middle)
    lines.push({ points: [60, 0,75, 0] }); texts.push({ text: 'Z', x: 40, y: -4, size: 8 });
    // Y0-Y3 channel pins
    [['Y0',-35],['Y1',-22],['Y2',-9],['Y3',4]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 40, y: (y as number)-4, size: 7 });
    });
    lines.push({ points: [30,-50,30,-60] }); texts.push({ text: 'VDD', x: 21, y:-46, size: 7 });
    lines.push({ points: [30, 50,30, 60] }); texts.push({ text: 'VSS', x: 21, y: 38, size: 7 });
    texts.push({ text: 'CD4051', x: 8, y: -4, size: 9, fill: '#333' });
    texts.push({ text: '8-MUX', x: 11, y: 7, size: 8, fill: '#666' });
    pins = [
      { x:-15,y:-35 }, { x:-15,y:-20 }, { x:-15,y:-5 }, { x:-15,y:10 },
      { x: 75,y:  0 },
      { x: 75,y:-35 }, { x:75,y:-22 }, { x:75,y:-9 }, { x:75,y:4 },
      { x: 30,y:-60 }, { x:30,y: 60 }
    ];
    labelOffset = { x: 30, y: -72 }; valueOffset = { x: 30, y: 72 };
  }
  // --- 74HC32 QUAD OR GATE ---
  else if (type === 'ic_74hc32') {
    // OR gate body (same shape as logic_or2)
    paths.push({ data: "M 5 -15 Q 15 -15 20 -15 Q 40 -15 45 0 Q 40 15 20 15 Q 15 15 5 15 Q 12 8 12 0 Q 12 -8 5 -15 Z", fill: "#fff" });
    lines.push({ points: [0,-10, 9,-10] }); // A
    lines.push({ points: [0, 10, 9, 10] }); // B
    lines.push({ points: [45, 0,55,  0] }); // Y
    lines.push({ points: [25, 15,25, 25] }); // GND stub
    texts.push({ text: '≥1', x: 14, y: -6, size: 10, fill: '#333' });
    texts.push({ text: 'GND', x: 28, y: 22, size: 7, fill: '#666' });
    pins = [{ x:0,y:-10 }, { x:0,y:10 }, { x:55,y:0 }, { x:25,y:25 }];
    labelOffset = { x: 5, y: -25 }; valueOffset = { x: 5, y: 35 };
  }
  // --- TCA9548A I2C MULTIPLEXER ---
  else if (type === 'ic_tca9548') {
    paths.push({ data: "M 0 -40 L 60 -40 L 60 40 L 0 40 Z", fill: "#fff" });
    paths.push({ data: "M 25 -40 A 5 5 0 0 0 35 -40", fill: "transparent" });
    [['SDA',-20],['SCL',-5],['/RST',10]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number)-4, size: 7 });
    });
    [['SD0',-35],['SC0',-22],['SD1',-9],['SC1',4]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 40, y: (y as number)-4, size: 7 });
    });
    lines.push({ points: [30,-40,30,-50] }); texts.push({ text: 'VCC', x: 21, y:-36, size: 7 });
    lines.push({ points: [30, 40,30, 50] }); texts.push({ text: 'GND', x: 21, y: 28, size: 7 });
    texts.push({ text: 'I2C-MUX', x: 6, y: -14, size: 8, fill: '#333' });
    texts.push({ text: 'TCA9548', x: 7, y: -4,  size: 8, fill: '#333' });
    pins = [
      { x:-15,y:-20 }, { x:-15,y:-5 }, { x:-15,y:10 },
      { x:75,y:-35 }, { x:75,y:-22 }, { x:75,y:-9 }, { x:75,y:4 },
      { x:30,y:-50 }, { x:30,y: 50 }
    ];
    labelOffset = { x: 30, y: -62 }; valueOffset = { x: 30, y: 62 };
  }
  // --- ATMEGA328P MCU ---
  else if (type === 'ic_atmega328') {
    paths.push({ data: "M 0 -50 L 60 -50 L 60 50 L 0 50 Z", fill: "#eef2ff" });
    paths.push({ data: "M 25 -50 A 5 5 0 0 0 35 -50", fill: "transparent" });
    // Left: RESET, RX, TX, SDA, SCL
    [['RST',-30],['RX',-15],['TX',0],['SDA',15],['SCL',30]].forEach(([lbl, y]) => {
      lines.push({ points: [-15, y as number, 0, y as number] });
      texts.push({ text: lbl as string, x: 2, y: (y as number)-4, size: 7 });
    });
    // Right: MOSI, MISO, SCK
    [['MOSI',-30],['MISO',-15],['SCK',0]].forEach(([lbl, y]) => {
      lines.push({ points: [60, y as number, 75, y as number] });
      texts.push({ text: lbl as string, x: 37, y: (y as number)-4, size: 7 });
    });
    // Supply
    lines.push({ points: [30,-50,30,-60] }); texts.push({ text: 'VCC', x: 21, y:-46, size: 7 });
    lines.push({ points: [30, 50,30, 60] }); texts.push({ text: 'GND', x: 21, y: 38, size: 7 });
    texts.push({ text: 'ATmega', x: 12, y:-10, size: 9, fill: '#1d4ed8' });
    texts.push({ text: '328P',   x: 17, y:  2, size: 9, fill: '#1d4ed8' });
    // Arduino logo hint
    texts.push({ text: '⚡AVR', x: 14, y: 13, size: 7, fill: '#64748b' });
    pins = [
      { x:30,y:-60 }, { x:30,y: 60 },
      { x:-15,y:-30 }, { x:-15,y:-15 }, { x:-15,y:0 }, { x:-15,y:15 }, { x:-15,y:30 },
      { x: 75,y:-30 }, { x: 75,y:-15 }, { x: 75,y:  0 }
    ];
    labelOffset = { x: 30, y: -72 }; valueOffset = { x: 30, y: 72 };
  }
  // ── BATCH 5 ──────────────────────────────────────────────────────────────
  else if (type === 'triac') {
    lines.push({ points: [20, -25, 20,  25] });
    lines.push({ points: [ 0, -25, 20, -25] });
    lines.push({ points: [ 0,  25, 20,  25] });
    lines.push({ points: [20, -25, 40,   0] });
    lines.push({ points: [20,  25, 40,   0] });
    lines.push({ points: [40, -25, 20,   0] });
    lines.push({ points: [40,  25, 20,   0] });
    lines.push({ points: [40,   0, 60,   0] });
    lines.push({ points: [20,  15,-25,  15] });
    texts.push({ text: 'G', x: -30, y: 10, size: 9 });
    pins = [{ x: 0, y: 25 }, { x: 0, y: -25 }, { x: -25, y: 15 }];
    labelOffset = { x: 20, y: -40 }; valueOffset = { x: 20, y: 40 };
  }
  else if (type === 'diac') {
    lines.push({ points: [15, -20, 15,  20] });
    lines.push({ points: [ 0, -20, 15, -20] });
    lines.push({ points: [ 0,  20, 15,  20] });
    paths.push({ data: 'M 15 -20 L 35 0 L 15 0 Z', fill: '#333' });
    paths.push({ data: 'M 15 20 L 35 0 L 15 0 Z', fill: '#333' });
    lines.push({ points: [35, -5, 35, 5] });
    lines.push({ points: [35,  0, 50, 0] });
    pins = [{ x: 0, y: -20 }, { x: 0, y: 20 }];
    labelOffset = { x: 30, y: -35 }; valueOffset = { x: 30, y: 35 };
  }
  else if (type === 'igbt_n') {
    lines.push({ points: [ 0,  0, 12,  0] });
    lines.push({ points: [12,-20, 12, 20] });
    lines.push({ points: [16,-15, 16, 15] });
    lines.push({ points: [16,-10, 30,-10] });
    lines.push({ points: [16, 10, 30, 10] });
    lines.push({ points: [30,-10, 40,-30] });
    lines.push({ points: [30, 10, 40, 30] });
    lines.push({ points: [40,-30, 60,-30] });
    lines.push({ points: [40, 30, 60, 30] });
    paths.push({ data: 'M 34 22 L 30 10 L 26 18 Z', fill: '#333' });
    paths.push({ data: 'M 46 -24 L 54 -24 L 50 -18 Z', fill: '#333' });
    lines.push({ points: [50,-30, 50,-18] });
    lines.push({ points: [50,-18, 50,-10] });
    lines.push({ points: [47,-24, 53,-24] });
    texts.push({ text: 'G', x: -10, y: -5, size: 9 });
    texts.push({ text: 'C', x:  62, y: -35, size: 9 });
    texts.push({ text: 'E', x:  62, y:  25, size: 9 });
    pins = [{ x: 0, y: 0 }, { x: 60, y: -30 }, { x: 60, y: 30 }];
    labelOffset = { x: 30, y: -50 }; valueOffset = { x: 30, y: 50 };
  }
  else if (type === 'photo_resistor') {
    lines.push({ points: [ 0, 0, 15,  0] });
    lines.push({ points: [35, 0, 50,  0] });
    lines.push({ points: [18,-18, 22,-12] });
    lines.push({ points: [22,-12, 26,-18] });
    lines.push({ points: [26,-18, 30,-12] });
    lines.push({ points: [28,-18, 28,-22] });
    lines.push({ points: [30,-22, 28,-18] });
    rects.push({ x: 15, y: -8, width: 20, height: 16, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'LDR', x: 16, y: -3, size: 8 });
    pins = [{ x: 0, y: 0 }, { x: 50, y: 0 }];
    labelOffset = { x: 25, y: -30 }; valueOffset = { x: 25, y: 20 };
  }
  else if (type === 'ic_lm311') {
    paths.push({ data: 'M 5 -30 L 5 30 L 55 0 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [ 0,-10,  5,-10] });
    lines.push({ points: [ 0, 10,  5, 10] });
    lines.push({ points: [55,  0, 60,  0] });
    lines.push({ points: [30,-30, 30,-35] });
    lines.push({ points: [30, 30, 30, 35] });
    texts.push({ text: '+', x:  8, y: -14, size: 11 });
    texts.push({ text: '\u2212', x:  8, y:   6, size: 11 });
    circles.push({ x: 62, y: 0, r: 3, fill: '#fff', stroke: '#333' });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 65, y: 0 }, { x: 30, y: -35 }, { x: 30, y: 35 }, { x: 50, y: 35 }];
    labelOffset = { x: 30, y: -45 }; valueOffset = { x: 30, y: 45 };
  }
  else if (type === 'ic_l298n') {
    rects.push({ x: 0, y: -65, width: 70, height: 130, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'L298N', x: 14, y: -6, size: 10 });
    texts.push({ text: 'H-Bridge', x: 10, y: 8, size: 8 });
    ([['IN1',-40],['IN2',-25],['ENA',-10],['IN3',5],['IN4',20],['ENB',35]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['OUT1',-35],['OUT2',-20],['OUT3',5],['OUT4',20]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-65, 35,-75] });
    lines.push({ points: [55, 65, 55, 75] });
    lines.push({ points: [35, 65, 35, 75] });
    texts.push({ text: 'VCC', x: 20, y: -77, size: 8 });
    texts.push({ text: 'VSS', x: 20, y:  80, size: 8 });
    texts.push({ text: 'GND', x: 42, y:  80, size: 8 });
    pins = [
      { x: -15, y: -40 }, { x: -15, y: -25 }, { x: -15, y: -10 },
      { x: -15, y:   5 }, { x: -15, y:  20 }, { x: -15, y:  35 },
      { x:  85, y: -35 }, { x:  85, y: -20 }, { x:  85, y:   5 }, { x:  85, y:  20 },
      { x:  35, y: -75 }, { x:  35, y:  75 }, { x:  55, y:  75 },
    ];
    labelOffset = { x: 35, y: -90 }; valueOffset = { x: 35, y: 90 };
  }
  else if (type === 'ic_74hc08') {
    paths.push({ data: 'M 5 -20 L 5 20 Q 40 20 40 0 Q 40 -20 5 -20 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [ 0,-10,  5,-10] });
    lines.push({ points: [ 0, 10,  5, 10] });
    lines.push({ points: [40,  0, 55,  0] });
    lines.push({ points: [25, 20, 25, 28] });
    texts.push({ text: 'GND', x: 12, y: 30, size: 8 });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 28 }];
    labelOffset = { x: 25, y: -32 }; valueOffset = { x: 25, y: 35 };
  }
  else if (type === 'ic_74hc00') {
    paths.push({ data: 'M 5 -20 L 5 20 Q 40 20 40 0 Q 40 -20 5 -20 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 43, y: 0, r: 3, fill: '#fff', stroke: '#333' });
    lines.push({ points: [ 0,-10,  5,-10] });
    lines.push({ points: [ 0, 10,  5, 10] });
    lines.push({ points: [46,  0, 55,  0] });
    lines.push({ points: [25, 20, 25, 28] });
    texts.push({ text: 'GND', x: 12, y: 30, size: 8 });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 28 }];
    labelOffset = { x: 25, y: -32 }; valueOffset = { x: 25, y: 35 };
  }
  else if (type === 'ic_ds18b20') {
    paths.push({ data: 'M 10 -20 L 10 20 Q 45 20 45 0 Q 45 -20 10 -20 Z', fill: '#fff', stroke: '#333' });
    texts.push({ text: 'DS18B20', x: 11, y: -4, size: 7 });
    texts.push({ text: '1-Wire',  x: 13, y:  6, size: 7 });
    lines.push({ points: [ 0, 30, 22, 30] });
    lines.push({ points: [45,  0, 60,  0] });
    lines.push({ points: [ 0,-30, 22,-30] });
    texts.push({ text: 'GND', x:  1, y:  35, size: 8 });
    texts.push({ text: 'DQ',  x: 48, y:  -5, size: 8 });
    texts.push({ text: 'VDD', x:  1, y: -40, size: 8 });
    pins = [{ x: 0, y: 30 }, { x: 60, y: 0 }, { x: 0, y: -30 }];
    labelOffset = { x: 28, y: -45 }; valueOffset = { x: 28, y: 48 };
  }
  else if (type === 'ic_sg3525') {
    rects.push({ x: 0, y: -65, width: 70, height: 130, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'SG3525',   x: 14, y: -6, size: 10 });
    texts.push({ text: 'PWM CTRL', x: 10, y:  8, size: 7 });
    ([['INV',-40],['NINV',-25],['SYNC',-10],['OSC',5],['SD',20],['SS',35]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['OUT-A',-35],['OUT-B',-20],['VREF',20]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 48, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-65, 35,-75] });
    lines.push({ points: [35, 65, 35, 75] });
    texts.push({ text: 'VCC', x: 20, y: -77, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  80, size: 8 });
    pins = [
      { x: -15, y: -40 }, { x: -15, y: -25 }, { x: -15, y: -10 },
      { x: -15, y:   5 }, { x: -15, y:  20 }, { x: -15, y:  35 },
      { x:  85, y: -35 }, { x:  85, y: -20 },
      { x:  35, y: -75 }, { x:  35, y:  75 },
      { x:  85, y:  20 },
    ];
    labelOffset = { x: 35, y: -90 }; valueOffset = { x: 35, y: 90 };
  }
  // ── BATCH 6 ──────────────────────────────────────────────────────────────
  else if (type === 'tunnel_diode') {
    // Tunnel diode: diode triangle + T-bar on cathode
    paths.push({ data: 'M 20 0 L 36 -12 L 36 12 Z', fill: '#333' });
    lines.push({ points: [36, -12, 36, 12] });
    lines.push({ points: [36,  -5, 36,  5] }); // extra tick marks (T-bar)
    lines.push({ points: [ 0,   0, 20,  0] });
    lines.push({ points: [36,   0, 55,  0] });
    pins = [{ x: 0, y: 0 }, { x: 55, y: 0 }];
    labelOffset = { x: 27, y: -22 }; valueOffset = { x: 27, y: 18 };
  }
  else if (type === 'ic_74hc04') {
    // Single inverter: triangle + bubble
    paths.push({ data: 'M 5 -18 L 5 18 L 38 0 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 41, y: 0, r: 3, fill: '#fff', stroke: '#333' });
    lines.push({ points: [ 0,  0,  5,  0] });
    lines.push({ points: [44,  0, 55,  0] });
    lines.push({ points: [25, 18, 25, 26] });
    texts.push({ text: 'GND', x: 12, y: 28, size: 8 });
    pins = [{ x: 0, y: 0 }, { x: 55, y: 0 }, { x: 25, y: 26 }];
    labelOffset = { x: 25, y: -30 }; valueOffset = { x: 25, y: 35 };
  }
  else if (type === 'ic_74hc138') {
    // 74HC138 — wide IC box, 6 inputs left, 8 outputs right
    rects.push({ x: 0, y: -75, width: 70, height: 150, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC138', x: 10, y: -6, size: 9 });
    texts.push({ text: '3-8 DEC',  x: 12, y:  6, size: 8 });
    ([['A',-45],['B',-30],['C',-15],['G1',0],['/G2A',15],['/G2B',30]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['Y0',-45],['Y1',-30],['Y2',-15],['Y3',0],['Y4',15],['Y5',30],['Y6',45],['Y7',60]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35, -75, 35, -85] });
    lines.push({ points: [35,  75, 35,  85] });
    texts.push({ text: 'VCC', x: 20, y: -87, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  90, size: 8 });
    pins = [
      { x: -15, y: -45 }, { x: -15, y: -30 }, { x: -15, y: -15 },
      { x: -15, y:   0 }, { x: -15, y:  15 }, { x: -15, y:  30 },
      { x:  85, y: -45 }, { x:  85, y: -30 }, { x:  85, y: -15 }, { x:  85, y:   0 },
      { x:  85, y:  15 }, { x:  85, y:  30 }, { x:  85, y:  45 }, { x:  85, y:  60 },
      { x:  35, y: -85 }, { x:  35, y:  85 },
    ];
    labelOffset = { x: 35, y: -100 }; valueOffset = { x: 35, y: 100 };
  }
  else if (type === 'ic_74hc148') {
    // 74HC148 — 8-input priority encoder
    rects.push({ x: 0, y: -75, width: 70, height: 165, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC148', x: 10, y: -6, size: 9 });
    texts.push({ text: '8-3 ENC',  x: 12, y:  6, size: 8 });
    ([['I0',-40],['I1',-25],['I2',-10],['I3',5],['I4',20],['I5',35],['I6',50],['I7',65],['EI',80]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['A0',-25],['A1',-10],['A2',5],['GS',20],['EO',35]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35, -75, 35, -85] });
    lines.push({ points: [35,  90, 35, 100] });
    texts.push({ text: 'VCC', x: 20, y: -87, size: 8 });
    texts.push({ text: 'GND', x: 20, y: 105, size: 8 });
    pins = [
      { x: -15, y: -40 }, { x: -15, y: -25 }, { x: -15, y: -10 }, { x: -15, y:  5 },
      { x: -15, y:  20 }, { x: -15, y:  35 }, { x: -15, y:  50 }, { x: -15, y:  65 },
      { x: -15, y:  80 },
      { x:  85, y: -25 }, { x:  85, y: -10 }, { x:  85, y:   5 }, { x:  85, y:  20 }, { x:  85, y:  35 },
      { x:  35, y: -85 }, { x:  35, y: 100 },
    ];
    labelOffset = { x: 35, y: -100 }; valueOffset = { x: 35, y: 115 };
  }
  else if (type === 'ic_ne5534') {
    // NE5534 — op-amp triangle with COMP pin
    paths.push({ data: 'M 5 -30 L 5 30 L 55 0 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [ 0,-10,  5,-10] });
    lines.push({ points: [ 0, 10,  5, 10] });
    lines.push({ points: [55,  0, 60,  0] });
    lines.push({ points: [30,-30, 30,-35] });
    lines.push({ points: [30, 30, 30, 35] });
    lines.push({ points: [10,-30, 10,-38] }); // COMP pin
    texts.push({ text: '+',    x:  8, y: -14, size: 11 });
    texts.push({ text: '\u2212', x:  8, y:   6, size: 11 });
    texts.push({ text: 'COMP', x:  1, y: -48, size: 7 });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 60, y: 0 }, { x: 30, y: -35 }, { x: 30, y: 35 }, { x: 10, y: -38 }];
    labelOffset = { x: 30, y: -50 }; valueOffset = { x: 30, y: 50 };
  }
  else if (type === 'ic_lm337') {
    // LM337 — 3-pin voltage regulator (mirror of LM317 but for negative)
    rects.push({ x: 10, y: -18, width: 40, height: 36, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'LM337', x: 12, y: -5, size: 9 });
    texts.push({ text: 'NEG REG', x: 10, y:  7, size: 7 });
    lines.push({ points: [ 0,  0, 10,  0] }); // IN
    lines.push({ points: [50,  0, 60,  0] }); // OUT
    lines.push({ points: [30, 18, 30, 35] }); // ADJ
    texts.push({ text: 'IN',  x: -15, y: -4, size: 8 });
    texts.push({ text: 'OUT', x:  62, y: -4, size: 8 });
    texts.push({ text: 'ADJ', x:  20, y:  38, size: 8 });
    pins = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 30, y: 35 }];
    labelOffset = { x: 30, y: -32 }; valueOffset = { x: 30, y: 50 };
  }
  else if (type === 'ic_max7219') {
    // MAX7219 — IC box with SPI pins
    rects.push({ x: 0, y: -45, width: 70, height: 90, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'MAX7219', x: 8, y: -5, size: 9 });
    texts.push({ text: 'LED DRV', x: 10, y:  7, size: 8 });
    ([['DIN',-25],['CLK',-10],['CS',5]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    lines.push({ points: [70,-25, 85,-25] });
    texts.push({ text: 'DOUT', x: 48, y: -32, size: 8 });
    lines.push({ points: [35,-45, 35,-55] });
    lines.push({ points: [35, 45, 35, 55] });
    texts.push({ text: 'VCC', x: 20, y: -57, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  60, size: 8 });
    pins = [
      { x: -15, y: -25 }, { x: -15, y: -10 }, { x: -15, y:  5 },
      { x:  85, y: -25 }, { x:  35, y: -55 }, { x:  35, y:  55 },
    ];
    labelOffset = { x: 35, y: -70 }; valueOffset = { x: 35, y: 70 };
  }
  else if (type === 'ic_cd4060') {
    // CD4060 — counter IC box
    rects.push({ x: 0, y: -75, width: 70, height: 150, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'CD4060', x: 10, y: -6, size: 9 });
    texts.push({ text: 'OSC+CTR', x: 8, y:  6, size: 7 });
    ([['OSC1',-30],['OSC2',-15],['RST',0]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['Q4',-45],['Q5',-30],['Q6',-15],['Q7',0],['Q8',15],['Q9',30],['Q10',45],['Q14',60]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-75, 35,-85] });
    lines.push({ points: [35, 75, 35, 85] });
    texts.push({ text: 'VDD', x: 20, y: -87, size: 8 });
    texts.push({ text: 'VSS', x: 20, y:  90, size: 8 });
    pins = [
      { x: -15, y: -30 }, { x: -15, y: -15 }, { x: -15, y:   0 },
      { x:  85, y: -45 }, { x:  85, y: -30 }, { x:  85, y: -15 }, { x:  85, y:   0 },
      { x:  85, y:  15 }, { x:  85, y:  30 }, { x:  85, y:  45 }, { x:  85, y:  60 },
      { x:  35, y: -85 }, { x:  35, y:  85 },
    ];
    labelOffset = { x: 35, y: -100 }; valueOffset = { x: 35, y: 100 };
  }
  else if (type === 'ic_mcp3208') {
    // MCP3208 — wide IC box, 8 analog in left, SPI right
    rects.push({ x: 0, y: -75, width: 70, height: 150, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'MCP3208', x: 8, y: -6, size: 9 });
    texts.push({ text: '12b ADC', x: 10, y:  6, size: 8 });
    ([['CH0',-50],['CH1',-35],['CH2',-20],['CH3',-5],['CH4',10],['CH5',25],['CH6',40],['CH7',55]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['CS',-50],['DIN',-35],['DOUT',-20],['CLK',-5],['VREF',20]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 48, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-75, 35,-85] });
    lines.push({ points: [35, 75, 35, 85] });
    lines.push({ points: [55, 75, 55, 85] });
    texts.push({ text: 'VDD',  x: 20, y: -87, size: 8 });
    texts.push({ text: 'AGND', x: 20, y:  90, size: 8 });
    texts.push({ text: 'DGND', x: 42, y:  90, size: 8 });
    pins = [
      { x: -15, y: -50 }, { x: -15, y: -35 }, { x: -15, y: -20 }, { x: -15, y:  -5 },
      { x: -15, y:  10 }, { x: -15, y:  25 }, { x: -15, y:  40 }, { x: -15, y:  55 },
      { x:  85, y: -50 }, { x:  85, y: -35 }, { x:  85, y: -20 }, { x:  85, y:  -5 },
      { x:  85, y:  20 }, { x:  35, y: -85 }, { x:  35, y:  85 }, { x:  55, y:  85 },
    ];
    labelOffset = { x: 35, y: -100 }; valueOffset = { x: 35, y: 100 };
  }
  // -- BATCH 7 --
  else if (type === 'npn_darlington') {
    // NPN Darlington: double BJT arrow on emitter
    lines.push({ points: [20,-20, 20, 20] });
    lines.push({ points: [20,-15, 30,-20] });
    lines.push({ points: [30,-20, 30,-30] });
    lines.push({ points: [20, 15, 30, 20] });
    lines.push({ points: [30, 20, 30, 30] });
    lines.push({ points: [ 0,  0, 20,  0] });
    paths.push({ data: 'M 26 16 L 30 20 L 22 20 Z', fill: '#333' });
    paths.push({ data: 'M 23 11 L 27 15 L 19 15 Z', fill: '#333' });
    lines.push({ points: [16,-12, 16, 12] });
    texts.push({ text: 'B', x: -10, y: -5, size: 9 });
    texts.push({ text: 'C', x:  32, y: -32, size: 9 });
    texts.push({ text: 'E', x:  32, y:  25, size: 9 });
    pins = [{ x: 0, y: 0 }, { x: 30, y: -30 }, { x: 30, y: 30 }];
    labelOffset = { x: 15, y: -45 }; valueOffset = { x: 15, y: 45 };
  }
  else if (type === 'pnp_darlington') {
    // PNP Darlington: arrows pointing into base
    lines.push({ points: [20,-20, 20, 20] });
    lines.push({ points: [20,-15, 30,-20] });
    lines.push({ points: [30,-20, 30,-30] });
    lines.push({ points: [20, 15, 30, 20] });
    lines.push({ points: [30, 20, 30, 30] });
    lines.push({ points: [ 0,  0, 20,  0] });
    paths.push({ data: 'M 24 -16 L 20 -15 L 22 -10 Z', fill: '#333' });
    paths.push({ data: 'M 21 -11 L 17 -10 L 19 -5 Z', fill: '#333' });
    lines.push({ points: [16,-12, 16, 12] });
    texts.push({ text: 'B', x: -10, y: -5, size: 9 });
    texts.push({ text: 'E', x:  32, y: -32, size: 9 });
    texts.push({ text: 'C', x:  32, y:  25, size: 9 });
    pins = [{ x: 0, y: 0 }, { x: 30, y: 30 }, { x: 30, y: -30 }];
    labelOffset = { x: 15, y: -45 }; valueOffset = { x: 15, y: 45 };
  }
  else if (type === 'ic_lm35') {
    // LM35: TO-92 style half-circle + 3 pins
    paths.push({ data: 'M 10 -18 L 10 18 Q 42 18 42 0 Q 42 -18 10 -18 Z', fill: '#fff', stroke: '#333' });
    texts.push({ text: 'LM35', x: 12, y: -4, size: 9 });
    texts.push({ text: '10mV/C', x: 10, y:  6, size: 7 });
    lines.push({ points: [ 0,-25, 18,-25] });
    lines.push({ points: [42,  0, 60,  0] });
    lines.push({ points: [ 0, 25, 18, 25] });
    texts.push({ text: 'VCC', x:  1, y: -35, size: 8 });
    texts.push({ text: 'OUT', x: 48, y:  -5, size: 8 });
    texts.push({ text: 'GND', x:  1, y:  30, size: 8 });
    pins = [{ x: 0, y: -25 }, { x: 60, y: 0 }, { x: 0, y: 25 }];
    labelOffset = { x: 26, y: -40 }; valueOffset = { x: 26, y: 42 };
  }
  else if (type === 'hall_sensor') {
    // Hall sensor: rectangle with H label
    rects.push({ x: 5, y: -20, width: 40, height: 40, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'HALL', x: 8, y: -4, size: 9 });
    texts.push({ text: 'A3144', x: 6, y:  6, size: 7 });
    lines.push({ points: [ 0,-20, 5, -20] });
    lines.push({ points: [ 0, 20, 5,  20] });
    lines.push({ points: [45,  0, 60,  0] });
    texts.push({ text: 'VCC', x: -20, y: -25, size: 8 });
    texts.push({ text: 'GND', x: -20, y:  17, size: 8 });
    texts.push({ text: 'OUT', x:  48, y:  -5, size: 8 });
    pins = [{ x: 0, y: -20 }, { x: 0, y: 20 }, { x: 60, y: 0 }];
    labelOffset = { x: 25, y: -35 }; valueOffset = { x: 25, y: 35 };
  }
  else if (type === 'ic_74hc573') {
    rects.push({ x: 0, y: -80, width: 70, height: 190, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC573', x: 8, y: -5, size: 9 });
    texts.push({ text: 'D LATCH', x: 10, y:  6, size: 7 });
    ([['D0',-50],['D1',-35],['D2',-20],['D3',-5],['D4',10],['D5',25],['D6',40],['D7',55],['LE',70],['/OE',85]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['Q0',-50],['Q1',-35],['Q2',-20],['Q3',-5],['Q4',10],['Q5',25],['Q6',40],['Q7',55]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-80, 35,-90] });
    lines.push({ points: [35,110, 35,120] });
    texts.push({ text: 'VCC', x: 20, y: -92, size: 8 });
    texts.push({ text: 'GND', x: 20, y: 125, size: 8 });
    pins = [
      { x:-15,y:-50},{x:-15,y:-35},{x:-15,y:-20},{x:-15,y:-5},{x:-15,y:10},{x:-15,y:25},{x:-15,y:40},{x:-15,y:55},
      {x:-15,y:70},{x:-15,y:85},
      {x:85,y:-50},{x:85,y:-35},{x:85,y:-20},{x:85,y:-5},{x:85,y:10},{x:85,y:25},{x:85,y:40},{x:85,y:55},
      {x:35,y:-90},{x:35,y:120},
    ];
    labelOffset = { x: 35, y: -105 }; valueOffset = { x: 35, y: 135 };
  }
  else if (type === 'ic_74hc165') {
    rects.push({ x: 0, y: -75, width: 70, height: 155, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC165', x: 8, y: -5, size: 9 });
    texts.push({ text: 'PISO', x: 14, y:  6, size: 8 });
    ([['PL',-45],['CLK',-30],['CE',-15],['SER',0],['A',15],['B',30],['C',45],['D',60]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['E',60],['F',45],['G',30],['H',15],['QH',-30],['/QH',-45]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-75, 35,-85] });
    lines.push({ points: [35, 80, 35, 90] });
    texts.push({ text: 'VCC', x: 20, y: -87, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  95, size: 8 });
    pins = [
      {x:-15,y:-45},{x:-15,y:-30},{x:-15,y:-15},{x:-15,y:0},{x:-15,y:15},{x:-15,y:30},{x:-15,y:45},{x:-15,y:60},
      {x:85,y:60},{x:85,y:45},{x:85,y:30},{x:85,y:15},{x:85,y:-30},{x:85,y:-45},
      {x:35,y:-85},{x:35,y:90},
    ];
    labelOffset = { x: 35, y: -100 }; valueOffset = { x: 35, y: 105 };
  }
  else if (type === 'ic_pcf8574') {
    rects.push({ x: 0, y: -65, width: 70, height: 165, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'PCF8574', x: 8, y: -5, size: 9 });
    texts.push({ text: 'I2C GPIO', x: 8, y:  6, size: 7 });
    ([['SDA',-30],['SCL',-15],['A0',0],['A1',15],['A2',30],['/INT',45]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['P0',-30],['P1',-15],['P2',0],['P3',15],['P4',30],['P5',45],['P6',60],['P7',75]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-65, 35,-75] });
    lines.push({ points: [35,100, 35,110] });
    texts.push({ text: 'VCC', x: 20, y: -77, size: 8 });
    texts.push({ text: 'GND', x: 20, y: 115, size: 8 });
    pins = [
      {x:-15,y:-30},{x:-15,y:-15},{x:-15,y:0},{x:-15,y:15},{x:-15,y:30},{x:-15,y:45},
      {x:85,y:-30},{x:85,y:-15},{x:85,y:0},{x:85,y:15},{x:85,y:30},{x:85,y:45},{x:85,y:60},{x:85,y:75},
      {x:35,y:-75},{x:35,y:110},
    ];
    labelOffset = { x: 35, y: -90 }; valueOffset = { x: 35, y: 125 };
  }
  else if (type === 'ic_esp8266') {
    rects.push({ x: 0, y: -65, width: 70, height: 130, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'ESP8266', x: 8, y: -5, size: 9 });
    texts.push({ text: 'WiFi SoC', x: 8, y:  6, size: 7 });
    ([['TX',-40],['RX',-25],['/RST',-10],['EN',5],['GPIO0',20],['GPIO2',35]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    lines.push({ points: [70, 20, 85, 20] });
    texts.push({ text: 'ADC', x: 52, y: 13, size: 8 });
    lines.push({ points: [35,-65, 35,-75] });
    lines.push({ points: [35, 65, 35, 75] });
    texts.push({ text: 'VCC', x: 20, y: -77, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  80, size: 8 });
    pins = [
      {x:-15,y:-40},{x:-15,y:-25},{x:-15,y:-10},{x:-15,y:5},{x:-15,y:20},{x:-15,y:35},
      {x:85,y:20},{x:35,y:-75},{x:35,y:75},
    ];
    labelOffset = { x: 35, y: -90 }; valueOffset = { x: 35, y: 90 };
  }
  else if (type === 'ic_74hc86') {
    // XOR gate symbol: curved input side + output
    paths.push({ data: 'M 5 -20 L 5 20 Q 40 20 40 0 Q 40 -20 5 -20 Z', fill: '#fff', stroke: '#333' });
    paths.push({ data: 'M 2 -20 Q 10 0 2 20', fill: 'none', stroke: '#333' });
    lines.push({ points: [ 0,-10,  5,-10] });
    lines.push({ points: [ 0, 10,  5, 10] });
    lines.push({ points: [40,  0, 55,  0] });
    lines.push({ points: [25, 20, 25, 28] });
    texts.push({ text: 'GND', x: 12, y: 30, size: 8 });
    pins = [{ x: 0, y: -10 }, { x: 0, y: 10 }, { x: 55, y: 0 }, { x: 25, y: 28 }];
    labelOffset = { x: 25, y: -32 }; valueOffset = { x: 25, y: 35 };
  }
  else if (type === 'ic_uc3842') {
    rects.push({ x: 0, y: -50, width: 70, height: 100, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'UC3842', x: 10, y: -5, size: 9 });
    texts.push({ text: 'PWM', x: 18, y:  6, size: 8 });
    ([['COMP',-30],['FB',-15],['ISNS',0],['RT/CT',15],['GND',30]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['VCC',-30],['OUT',-15],['VREF',15]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    pins = [
      {x:-15,y:-30},{x:-15,y:-15},{x:-15,y:0},{x:-15,y:15},{x:-15,y:30},
      {x:85,y:-15},{x:85,y:-30},{x:85,y:15},
    ];
    labelOffset = { x: 35, y: -65 }; valueOffset = { x: 35, y: 65 };
  }
  // ── BATCH 8 ──────────────────────────────────────────────────────────────
  else if (type === 'scr') {
    // SCR: diode triangle + gate on cathode side
    paths.push({ data: 'M 5 -20 L 30 0 L 5 20 Z', fill: '#333' });
    lines.push({ points: [ 5,-20,  5, 20] });
    lines.push({ points: [ 0,-25,  5,-20] });
    lines.push({ points: [ 0, 25,  5, 25] });
    lines.push({ points: [30,  0, 50,  0] });
    lines.push({ points: [30, -8, 30,  8] });
    lines.push({ points: [30,  8,-25,  8] });
    texts.push({ text: 'G', x: -30, y:  4, size: 9 });
    texts.push({ text: 'A', x:  -8, y:-32, size: 9 });
    texts.push({ text: 'K', x:  -8, y: 32, size: 9 });
    pins = [{ x: 0, y: -25 }, { x: 0, y: 25 }, { x: -25, y: 8 }];
    labelOffset = { x: 20, y: -42 }; valueOffset = { x: 20, y: 42 };
  }
  else if (type === 'jfet_n') {
    // N-JFET: channel bar, gate arrow pointing in, D top, S bottom
    lines.push({ points: [20,-20, 20, 20] }); // channel
    lines.push({ points: [20,-12, 35,-12] }); // drain stub
    lines.push({ points: [35,-12, 35,-30] }); // drain wire
    lines.push({ points: [20, 12, 35, 12] }); // source stub
    lines.push({ points: [35, 12, 35, 30] }); // source wire
    lines.push({ points: [ 0,  0, 16,  0] }); // gate lead
    lines.push({ points: [16, -8, 16,  8] }); // gate bar
    paths.push({ data: 'M 16 0 L 20 -4 L 20 4 Z', fill: '#333' }); // gate arrow (N: arrow in)
    texts.push({ text: 'G', x: -10, y: -5, size: 9 });
    texts.push({ text: 'D', x:  37, y: -32, size: 9 });
    texts.push({ text: 'S', x:  37, y:  25, size: 9 });
    pins = [{ x: 0, y: 0 }, { x: 35, y: -30 }, { x: 35, y: 30 }];
    labelOffset = { x: 18, y: -45 }; valueOffset = { x: 18, y: 45 };
  }
  else if (type === 'jfet_p') {
    // P-JFET: gate arrow pointing out
    lines.push({ points: [20,-20, 20, 20] });
    lines.push({ points: [20,-12, 35,-12] });
    lines.push({ points: [35,-12, 35,-30] });
    lines.push({ points: [20, 12, 35, 12] });
    lines.push({ points: [35, 12, 35, 30] });
    lines.push({ points: [ 0,  0, 20,  0] });
    lines.push({ points: [16, -8, 16,  8] });
    paths.push({ data: 'M 20 0 L 16 -4 L 16 4 Z', fill: '#333' }); // gate arrow (P: arrow out)
    texts.push({ text: 'G', x: -10, y: -5, size: 9 });
    texts.push({ text: 'S', x:  37, y: -32, size: 9 });
    texts.push({ text: 'D', x:  37, y:  25, size: 9 });
    pins = [{ x: 0, y: 0 }, { x: 35, y: 30 }, { x: 35, y: -30 }];
    labelOffset = { x: 18, y: -45 }; valueOffset = { x: 18, y: 45 };
  }
  else if (type === 'ic_74hc244') {
    rects.push({ x: 0, y: -75, width: 70, height: 175, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC244', x: 8, y: -5, size: 9 });
    texts.push({ text: 'BUFFER',  x: 12, y:  6, size: 8 });
    ([['A1',-40],['A2',-25],['A3',-10],['A4',5],['A5',20],['A6',35],['A7',50],['A8',65],['/OE1',80]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['Y1',-40],['Y2',-25],['Y3',-10],['Y4',5],['Y5',20],['Y6',35],['Y7',50],['Y8',65]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-75, 35,-85] });
    lines.push({ points: [35,100, 35,110] });
    texts.push({ text: 'VCC', x: 20, y: -87, size: 8 });
    texts.push({ text: 'GND', x: 20, y: 115, size: 8 });
    pins = [
      {x:-15,y:-40},{x:-15,y:-25},{x:-15,y:-10},{x:-15,y:5},{x:-15,y:20},{x:-15,y:35},{x:-15,y:50},{x:-15,y:65},{x:-15,y:80},
      {x:85,y:-40},{x:85,y:-25},{x:85,y:-10},{x:85,y:5},{x:85,y:20},{x:85,y:35},{x:85,y:50},{x:85,y:65},
      {x:35,y:-85},{x:35,y:110},
    ];
    labelOffset = { x: 35, y: -100 }; valueOffset = { x: 35, y: 125 };
  }
  else if (type === 'ic_74hc374') {
    rects.push({ x: 0, y: -80, width: 70, height: 195, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC374', x: 8, y: -5, size: 9 });
    texts.push({ text: 'D-FF x8', x: 10, y:  6, size: 8 });
    ([['D1',-50],['D2',-35],['D3',-20],['D4',-5],['D5',10],['D6',25],['D7',40],['D8',55],['CLK',70],['/OE',85]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['Q1',-50],['Q2',-35],['Q3',-20],['Q4',-5],['Q5',10],['Q6',25],['Q7',40],['Q8',55]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-80, 35,-90] });
    lines.push({ points: [35,115, 35,125] });
    texts.push({ text: 'VCC', x: 20, y: -92, size: 8 });
    texts.push({ text: 'GND', x: 20, y: 130, size: 8 });
    pins = [
      {x:-15,y:-50},{x:-15,y:-35},{x:-15,y:-20},{x:-15,y:-5},{x:-15,y:10},{x:-15,y:25},{x:-15,y:40},{x:-15,y:55},{x:-15,y:70},{x:-15,y:85},
      {x:85,y:-50},{x:85,y:-35},{x:85,y:-20},{x:85,y:-5},{x:85,y:10},{x:85,y:25},{x:85,y:40},{x:85,y:55},
      {x:35,y:-90},{x:35,y:125},
    ];
    labelOffset = { x: 35, y: -105 }; valueOffset = { x: 35, y: 140 };
  }
  else if (type === 'ic_74hc151') {
    rects.push({ x: 0, y: -85, width: 70, height: 210, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC151', x: 8, y: -5, size: 9 });
    texts.push({ text: '8:1 MUX', x: 10, y:  6, size: 8 });
    ([['D0',-50],['D1',-35],['D2',-20],['D3',-5],['D4',10],['D5',25],['D6',40],['D7',55],['S0',70],['S1',85],['S2',100],['/E',115]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    lines.push({ points: [70,-25, 85,-25] });
    texts.push({ text: 'Y',  x: 52, y: -32, size: 8 });
    lines.push({ points: [70,-10, 85,-10] });
    texts.push({ text: '/W', x: 52, y: -17, size: 8 });
    lines.push({ points: [35,-85, 35,-95] });
    lines.push({ points: [35,125, 35,135] });
    texts.push({ text: 'VCC', x: 20, y: -97, size: 8 });
    texts.push({ text: 'GND', x: 20, y: 140, size: 8 });
    pins = [
      {x:-15,y:-50},{x:-15,y:-35},{x:-15,y:-20},{x:-15,y:-5},{x:-15,y:10},{x:-15,y:25},{x:-15,y:40},{x:-15,y:55},
      {x:-15,y:70},{x:-15,y:85},{x:-15,y:100},{x:-15,y:115},
      {x:85,y:-25},{x:85,y:-10},
      {x:35,y:-95},{x:35,y:135},
    ];
    labelOffset = { x: 35, y: -110 }; valueOffset = { x: 35, y: 150 };
  }
  else if (type === 'ic_74hc283') {
    rects.push({ x: 0, y: -70, width: 70, height: 175, fill: '#fff', stroke: '#333' });
    texts.push({ text: '74HC283', x: 8, y: -5, size: 9 });
    texts.push({ text: '4b ADDER', x: 8, y:  6, size: 7 });
    ([['A1',-40],['A2',-25],['A3',-10],['A4',5],['B1',20],['B2',35],['B3',50],['B4',65],['C0',80]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    ([['S1',-40],['S2',-25],['S3',-10],['S4',5],['C4',20]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [70, yy, 85, yy] });
      texts.push({ text: lbl, x: 52, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-70, 35,-80] });
    lines.push({ points: [35,105, 35,115] });
    texts.push({ text: 'VCC', x: 20, y: -82, size: 8 });
    texts.push({ text: 'GND', x: 20, y: 120, size: 8 });
    pins = [
      {x:-15,y:-40},{x:-15,y:-25},{x:-15,y:-10},{x:-15,y:5},{x:-15,y:20},{x:-15,y:35},{x:-15,y:50},{x:-15,y:65},{x:-15,y:80},
      {x:85,y:-40},{x:85,y:-25},{x:85,y:-10},{x:85,y:5},{x:85,y:20},
      {x:35,y:-80},{x:35,y:115},
    ];
    labelOffset = { x: 35, y: -95 }; valueOffset = { x: 35, y: 130 };
  }
  else if (type === 'ic_mcp4725') {
    rects.push({ x: 0, y: -45, width: 70, height: 90, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'MCP4725', x: 8, y: -5, size: 9 });
    texts.push({ text: '12b DAC', x: 10, y:  6, size: 8 });
    ([['SDA',-15],['SCL',0],['A0',15]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    lines.push({ points: [70, 0, 85, 0] });
    texts.push({ text: 'VOUT', x: 48, y: -7, size: 8 });
    lines.push({ points: [35,-45, 35,-55] });
    lines.push({ points: [35, 45, 35, 55] });
    texts.push({ text: 'VCC', x: 20, y: -57, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  60, size: 8 });
    pins = [{x:-15,y:-15},{x:-15,y:0},{x:-15,y:15},{x:85,y:0},{x:35,y:-55},{x:35,y:55}];
    labelOffset = { x: 35, y: -70 }; valueOffset = { x: 35, y: 70 };
  }
  else if (type === 'ic_ina219') {
    rects.push({ x: 0, y: -50, width: 70, height: 100, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'INA219', x: 10, y: -5, size: 9 });
    texts.push({ text: 'I/V MON', x: 8, y:  6, size: 8 });
    ([['IN+',-20],['IN-',-5],['SDA',10],['SCL',25]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    lines.push({ points: [70, 10, 85, 10] });
    texts.push({ text: 'A0', x: 52, y:  3, size: 8 });
    lines.push({ points: [70, 25, 85, 25] });
    texts.push({ text: 'A1', x: 52, y: 18, size: 8 });
    lines.push({ points: [35,-50, 35,-60] });
    lines.push({ points: [35, 50, 35, 60] });
    texts.push({ text: 'VCC', x: 20, y: -62, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  65, size: 8 });
    pins = [{x:-15,y:-20},{x:-15,y:-5},{x:-15,y:10},{x:-15,y:25},{x:85,y:10},{x:85,y:25},{x:35,y:-60},{x:35,y:60}];
    labelOffset = { x: 35, y: -75 }; valueOffset = { x: 35, y: 75 };
  }
  else if (type === 'ic_nrf24l01') {
    rects.push({ x: 0, y: -65, width: 70, height: 130, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'nRF24L01', x: 5, y: -5, size: 8 });
    texts.push({ text: '2.4GHz RF', x: 5, y:  6, size: 7 });
    ([['CE',-35],['CSN',-20],['SCK',-5],['MOSI',10],['MISO',25],['IRQ',40]] as [string,number][]).forEach(([lbl, yy]) => {
      lines.push({ points: [-15, yy, 0, yy] });
      texts.push({ text: lbl, x: 2, y: yy - 7, size: 8 });
    });
    lines.push({ points: [35,-65, 35,-75] });
    lines.push({ points: [35, 65, 35, 75] });
    texts.push({ text: 'VCC', x: 20, y: -77, size: 8 });
    texts.push({ text: 'GND', x: 20, y:  80, size: 8 });
    pins = [{x:-15,y:-35},{x:-15,y:-20},{x:-15,y:-5},{x:-15,y:10},{x:-15,y:25},{x:-15,y:40},{x:35,y:-75},{x:35,y:75}];
    labelOffset = { x: 35, y: -90 }; valueOffset = { x: 35, y: 90 };
  } else if (type === 'ic_tl431') {
    // TL431 shunt reference — triangular body with ref pin on top
    pins = [
      { x: -40, y: 20 },
      { x:  40, y: 20 },
      { x:   0, y: -30 },
    ];
    // Triangle body
    paths.push({ data: 'M -25 35 L 25 35 L 0 -10 Z', fill: '#fff', stroke: '#333' });
    // Anode lead
    lines.push({ points: [-40, 20, -25, 20] });
    lines.push({ points: [-25, 20, -25, 35] });
    // Cathode lead
    lines.push({ points: [40, 20, 25, 20] });
    lines.push({ points: [25, 20, 25, 35] });
    // Reference lead
    lines.push({ points: [0, -30, 0, -10] });
    // Cathode bar
    lines.push({ points: [15, 35, 35, 35] });
    texts.push({ text: 'TL431', x: -5, y: -22, size: 7 });
    labelOffset = { x: 0, y: 50 };
    valueOffset = { x: 0, y: 62 };

  } else if (type === 'ic_max485') {
    // MAX485 RS-485 — standard 8-pin DIP box
    const bx = -35, bw = 70, by = -45, bh = 90;
    rects.push({ x: bx, y: by, width: bw, height: bh, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'MAX485', x: -18, y: -38, size: 7 });
    // Left pins: RO, /RE, DE, DI
    const lPins = ['RO', '/RE', 'DE', 'DI'];
    lPins.forEach((n, i) => {
      const py = -30 + i * 20;
      lines.push({ points: [-55, py, -35, py] });
      texts.push({ text: n, x: -33, y: py - 4, size: 7 });
    });
    pins = [
      { x: -55, y: -30 },
      { x: -55, y: -10 },
      { x: -55, y:  10 },
      { x: -55, y:  30 },
      { x:  55, y:  30 },
      { x:  55, y:  10 },
      { x:  55, y: -10 },
      { x:  55, y: -30 },
    ];
    // Right pins: GND, A, B, VCC (bottom to top order matches pin ids)
    const rPins = ['VCC', 'B', 'A', 'GND'];
    rPins.forEach((n, i) => {
      const py = -30 + i * 20;
      lines.push({ points: [35, py, 55, py] });
      texts.push({ text: n, x: 4, y: py - 4, size: 7 });
    });
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'ic_si7021') {
    // SI7021 — compact sensor IC box
    rects.push({ x: -35, y: -35, width: 70, height: 70, fill: '#e8f4ff', stroke: '#0055aa', strokeWidth: 1.5, cornerRadius: 4 });
    texts.push({ text: 'SI7021', x: -18, y: -20, size: 8 });
    texts.push({ text: 'RH+T', x: -12, y: -4, size: 7 });
    lines.push({ points: [-50, -30, -35, -30] });
    lines.push({ points: [-50,  30, -35,  30] });
    lines.push({ points: [35, -10, 50, -10] });
    lines.push({ points: [35,  10, 50,  10] });
    texts.push({ text: 'VDD', x: -33, y: -38, size: 7 });
    texts.push({ text: 'GND', x: -33, y:  22, size: 7 });
    texts.push({ text: 'SDA', x:  2,  y: -18, size: 7 });
    texts.push({ text: 'SCL', x:  2,  y:   2, size: 7 });
    pins = [
      { x: -50, y:  30 },
      { x: -50, y: -30 },
      { x:  50, y: -10 },
      { x:  50, y:  10 },
    ];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_bmp280') {
    // BMP280 — small pressure sensor box
    rects.push({ x: -35, y: -40, width: 70, height: 80, fill: '#f0fff0', stroke: '#006600', strokeWidth: 1.5, cornerRadius: 4 });
    texts.push({ text: 'BMP280', x: -22, y: -30, size: 8 });
    texts.push({ text: 'P+T', x: -10, y: -12, size: 7 });
    lines.push({ points: [-50, -30, -35, -30] });
    lines.push({ points: [-50,  30, -35,  30] });
    lines.push({ points: [35, -20, 50, -20] });
    lines.push({ points: [35,   0, 50,   0] });
    lines.push({ points: [35,  20, 50,  20] });
    texts.push({ text: 'VDD', x: -33, y: -38, size: 7 });
    texts.push({ text: 'GND', x: -33, y:  22, size: 7 });
    texts.push({ text: 'SDA', x:  2,  y: -28, size: 7 });
    texts.push({ text: 'SCL', x:  2,  y:  -8, size: 7 });
    texts.push({ text: 'CSB', x:  2,  y:  12, size: 7 });
    pins = [
      { x: -50, y:  30 },
      { x: -50, y: -30 },
      { x:  50, y: -20 },
      { x:  50, y:   0 },
      { x:  50, y:  20 },
    ];
    labelOffset = { x: 0, y: 50 };
    valueOffset = { x: 0, y: 62 };

  } else if (type === 'ic_pca9685') {
    // PCA9685 — 16ch PWM driver, wider box
    rects.push({ x: -50, y: -55, width: 100, height: 120, fill: '#fff8e8', stroke: '#885500', strokeWidth: 1.5 });
    texts.push({ text: 'PCA9685', x: -28, y: -48, size: 8 });
    texts.push({ text: '16ch PWM', x: -26, y: -32, size: 7 });
    const lPinNames = ['VCC', 'SDA', 'SCL', '/OE', 'GND'];
    lPinNames.forEach((n, i) => {
      const py = -40 + i * 20;
      lines.push({ points: [-65, py, -50, py] });
      texts.push({ text: n, x: -48, y: py - 4, size: 6 });
    });
    const rPinNames = ['V+', 'PWM0', 'PWM1', 'PWM2', 'PWM3'];
    rPinNames.forEach((n, i) => {
      const py = -40 + i * 20;
      lines.push({ points: [50, py, 65, py] });
      texts.push({ text: n, x: 6, y: py - 4, size: 6 });
    });
    pins = [
      { x: -65, y: -40 },
      { x: -65, y: -20 },
      { x: -65, y:   0 },
      { x: -65, y:  20 },
      { x: -65, y:  40 },
      { x:  65, y: -40 },
      { x:  65, y: -20 },
      { x:  65, y:   0 },
      { x:  65, y:  20 },
      { x:  65, y:  40 },
    ];
    labelOffset = { x: 0, y: 72 };
    valueOffset = { x: 0, y: 84 };

  } else if (type === 'ic_ws2812') {
    // WS2812B — RGB LED square with RGB indicator circles
    rects.push({ x: -30, y: -30, width: 60, height: 60, fill: '#1a1a1a', stroke: '#666', strokeWidth: 1.5, cornerRadius: 3 });
    // RGB dot
    circles.push({ x: -8, y: 0, r: 6, fill: '#ff2020', stroke: '#ff2020' });
    circles.push({ x:  0, y: 0, r: 6, fill: '#20ff20', stroke: '#20ff20' });
    circles.push({ x:  8, y: 0, r: 6, fill: '#2040ff', stroke: '#2040ff' });
    texts.push({ text: 'WS2812B', x: -22, y: -22, size: 6 });
    lines.push({ points: [-50, -30, -30, -30] });
    lines.push({ points: [-50,  30, -30,  30] });
    lines.push({ points: [30, -10, 50, -10] });
    lines.push({ points: [30,  10, 50,  10] });
    texts.push({ text: 'VDD', x: -28, y: -38, size: 7 });
    texts.push({ text: 'GND', x: -28, y:  22, size: 7 });
    texts.push({ text: 'DIN',  x: 6, y: -18, size: 7 });
    texts.push({ text: 'DOUT', x: 6, y:   2, size: 7 });
    pins = [
      { x: -50, y: -30 },
      { x: -50, y:  30 },
      { x:  50, y: -10 },
      { x:  50, y:  10 },
    ];
    labelOffset = { x: 0, y: 40 };
    valueOffset = { x: 0, y: 52 };

  } else if (type === 'ujt') {
    // UJT (2N2646) — body bar with emitter diode arrow
    // Interbase bar (B1 to B2) vertical
    lines.push({ points: [0, -35, 0, 35] });
    // Emitter arrow from left
    lines.push({ points: [-40, 0, -8, 0] });
    // Arrow head pointing right-down to bar
    lines.push({ points: [-8, 0, -2, 10] });
    lines.push({ points: [-8, 0, -2, -10] });
    // B1 bottom
    lines.push({ points: [0, 35, 0, 40] });
    // B2 top
    lines.push({ points: [0, -35, 0, -40] });
    // Body circle
    circles.push({ x: 0, y: 0, r: 22, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'UJT', x: 12, y: -4, size: 7 });
    texts.push({ text: 'E',  x: -48, y: -4, size: 7 });
    texts.push({ text: 'B1', x:   4, y:  34, size: 7 });
    texts.push({ text: 'B2', x:   4, y: -38, size: 7 });
    pins = [
      { x: -40, y: 0 },
      { x:   0, y: 40 },
      { x:   0, y: -40 },
    ];
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'varactor') {
    // Varactor diode — standard diode symbol + capacitor lines at cathode
    // Anode line
    lines.push({ points: [-30, 0, -12, 0] });
    // Diode triangle
    paths.push({ data: 'M -12 -12 L -12 12 L 10 0 Z', fill: '#fff', stroke: '#333' });
    // Cathode bar
    lines.push({ points: [10, -12, 10, 12] });
    // Capacitor plates (parallel lines offset)
    lines.push({ points: [14, -10, 14, 10] });
    lines.push({ points: [19, -10, 19, 10] });
    // Cathode line
    lines.push({ points: [19, 0, 30, 0] });
    texts.push({ text: 'C(V)', x: -8, y: 18, size: 7 });
    pins = [
      { x: -30, y: 0 },
      { x:  30, y: 0 },
    ];
    labelOffset = { x: 0, y: 30 };
    valueOffset = { x: 0, y: 42 };

  } else if (type === 'ic_ne555_cmos') {
    // TLC555 — same layout as NE555 but labelled CMOS
    rects.push({ x: -45, y: -55, width: 90, height: 110, fill: '#f5f0ff', stroke: '#5500aa', strokeWidth: 1.5 });
    texts.push({ text: 'TLC555', x: -24, y: -48, size: 8 });
    texts.push({ text: 'CMOS', x: -16, y: -32, size: 7 });
    const l555 = ['GND', 'TRIG', 'OUT', 'RST'];
    l555.forEach((n, i) => {
      const py = -40 + i * 20;
      lines.push({ points: [-60, py, -45, py] });
      texts.push({ text: n, x: -43, y: py - 4, size: 7 });
    });
    const r555 = ['VCC', 'DISCH', 'THR', 'CTRL'];
    r555.forEach((n, i) => {
      const py = -40 + i * 20;
      lines.push({ points: [45, py, 60, py] });
      texts.push({ text: n, x: 6, y: py - 4, size: 7 });
    });
    pins = [
      { x: -60, y: -40 },
      { x: -60, y: -20 },
      { x: -60, y:   0 },
      { x: -60, y:  20 },
      { x:  60, y: -40 },
      { x:  60, y: -20 },
      { x:  60, y:   0 },
      { x:  60, y:  20 },
    ];
    labelOffset = { x: 0, y: 65 };
    valueOffset = { x: 0, y: 77 };

  } else if (type === 'ic_74hc590') {
    // 74HC590 — tall DIP box, 15 pins
    const boxH = 220;
    rects.push({ x: -50, y: -boxH/2, width: 100, height: boxH, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: '74HC590', x: -28, y: -boxH/2 + 12, size: 8 });
    // Right pins: QA..QH, RCO (9 pins)
    const rPins590 = ['QA','QB','QC','QD','QE','QF','QG','QH','RCO'];
    rPins590.forEach((n, i) => {
      const py = -90 + i * 22;
      lines.push({ points: [50, py, 65, py] });
      texts.push({ text: n, x: 4, y: py - 4, size: 7 });
    });
    // Left pins: CCLK, RCLK, /OE, MR, VCC, GND (6 pins)
    const lPins590 = ['CCLK','RCLK','/OE','MR','VCC','GND'];
    lPins590.forEach((n, i) => {
      const py = -60 + i * 24;
      lines.push({ points: [-65, py, -50, py] });
      texts.push({ text: n, x: -48, y: py - 4, size: 7 });
    });
    pins = [
      { x:  65, y: -90 },
      { x:  65, y: -68 },
      { x:  65, y: -46 },
      { x:  65, y: -24 },
      { x:  65, y:  -2 },
      { x:  65, y:  20 },
      { x:  65, y:  42 },
      { x:  65, y:  64 },
      { x:  65, y:  86 },
      { x: -65, y: -60 },
      { x: -65, y: -36 },
      { x: -65, y: -12 },
      { x: -65, y:  12 },
      { x: -65, y:  36 },
      { x: -65, y:  60 },
    ];
    labelOffset = { x: 0, y: 118 };
    valueOffset = { x: 0, y: 130 };

  } else if (type === 'ic_ads1115') {
    // ADS1115 — ADC sensor IC box
    rects.push({ x: -40, y: -45, width: 80, height: 90, fill: '#f0f8ff', stroke: '#004488', strokeWidth: 1.5, cornerRadius: 4 });
    texts.push({ text: 'ADS1115', x: -26, y: -38, size: 8 });
    texts.push({ text: '16-bit ADC', x: -28, y: -22, size: 7 });
    // Left pins: VDD, AIN0, AIN1, GND
    const lADS = [['VDD',-30],['AIN0',-10],['AIN1',10],['GND',30]] as [string,number][];
    lADS.forEach(([n,py]) => { lines.push({ points: [-55,py,-40,py] }); texts.push({ text: n, x: -38, y: py-5, size: 7 }); });
    // Right pins: SCL, SDA, ADDR, ALRT
    const rADS = [['SCL',-30],['SDA',-10],['ADDR',10],['ALRT',30]] as [string,number][];
    rADS.forEach(([n,py]) => { lines.push({ points: [40,py,55,py] }); texts.push({ text: n, x: 4, y: py-5, size: 7 }); });
    pins = [{x:-55,y:-30},{x:-55,y:-10},{x:-55,y:10},{x:-55,y:30},{x:55,y:-30},{x:55,y:-10},{x:55,y:10},{x:55,y:30}];
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'ic_mpu6050') {
    // MPU-6050 — IMU sensor box
    rects.push({ x: -38, y: -50, width: 76, height: 100, fill: '#fff5e8', stroke: '#884400', strokeWidth: 1.5, cornerRadius: 4 });
    texts.push({ text: 'MPU-6050', x: -28, y: -42, size: 8 });
    texts.push({ text: 'IMU', x: -10, y: -26, size: 7 });
    // Left: VCC, GND
    lines.push({ points: [-55,-40,-38,-40] }); texts.push({ text: 'VCC', x: -36, y: -48, size: 7 });
    lines.push({ points: [-55,40,-38,40] });   texts.push({ text: 'GND', x: -36, y:  32, size: 7 });
    // Right: SCL, SDA, AD0, INT
    const rMPU = [['SCL',-30],['SDA',-10],['AD0',10],['INT',30]] as [string,number][];
    rMPU.forEach(([n,py]) => { lines.push({ points: [38,py,55,py] }); texts.push({ text: n, x: 4, y: py-5, size: 7 }); });
    pins = [{x:-55,y:-40},{x:-55,y:40},{x:55,y:-30},{x:55,y:-10},{x:55,y:10},{x:55,y:30}];
    labelOffset = { x: 0, y: 60 };
    valueOffset = { x: 0, y: 72 };

  } else if (type === 'ic_hc05') {
    // HC-05 Bluetooth — module box with BT symbol
    rects.push({ x: -42, y: -50, width: 84, height: 100, fill: '#e8f0ff', stroke: '#0022cc', strokeWidth: 1.5, cornerRadius: 5 });
    texts.push({ text: 'HC-05', x: -18, y: -42, size: 9 });
    texts.push({ text: 'BT', x: -8, y: -24, size: 8 });
    // BT lightning bolt simplified
    lines.push({ points: [4,-18,-2,-4] });
    lines.push({ points: [-2,-4,4,4] });
    // Left: VCC, GND
    lines.push({ points: [-57,-40,-42,-40] }); texts.push({ text: 'VCC', x: -40, y: -48, size: 7 });
    lines.push({ points: [-57, 40,-42, 40] }); texts.push({ text: 'GND', x: -40, y:  32, size: 7 });
    // Right: TXD, RXD, EN, STATE
    const rHC = [['TXD',-20],['RXD',0],['EN',20],['STATE',40]] as [string,number][];
    rHC.forEach(([n,py]) => { lines.push({ points: [42,py,57,py] }); texts.push({ text: n, x: 5, y: py-5, size: 7 }); });
    pins = [{x:-57,y:-40},{x:-57,y:40},{x:57,y:-20},{x:57,y:0},{x:57,y:20},{x:57,y:40}];
    labelOffset = { x: 0, y: 60 };
    valueOffset = { x: 0, y: 72 };

  } else if (type === 'ic_74hc21') {
    // 74HC21 — AND gate body with 4 inputs
    // Gate body (D-shape)
    paths.push({ data: 'M -20 -35 L -20 35 L 0 35 Q 35 35 35 0 Q 35 -35 0 -35 Z', fill: '#fff', stroke: '#333' });
    // Input lines
    [[-30],[-10],[10],[30]].forEach(([py]) => lines.push({ points: [-40,py,-20,py] }));
    // Output
    lines.push({ points: [35,0,50,0] });
    texts.push({ text: '&', x: 2, y: -4, size: 12 });
    texts.push({ text: '×4', x: 4, y: 12, size: 7 });
    pins = [{x:-40,y:-30},{x:-40,y:-10},{x:-40,y:10},{x:-40,y:30},{x:50,y:0},{x:0,y:-50},{x:0,y:50}];
    labelOffset = { x: 0, y: 50 };
    valueOffset = { x: 0, y: 62 };

  } else if (type === 'ic_lm2575') {
    // LM2575 — buck converter box with arrow
    rects.push({ x: -40, y: -35, width: 80, height: 70, fill: '#f5ffe8', stroke: '#336600', strokeWidth: 1.5 });
    texts.push({ text: 'LM2575', x: -24, y: -28, size: 8 });
    texts.push({ text: 'BUCK', x: -14, y: -10, size: 8 });
    // Arrow body (step-down symbol)
    lines.push({ points: [-10,8,10,8] });
    lines.push({ points: [10,8,4,2] });
    lines.push({ points: [10,8,4,14] });
    // Left: VIN, /ON
    lines.push({ points: [-55,-20,-40,-20] }); texts.push({ text: 'VIN', x: -38, y: -28, size: 7 });
    lines.push({ points: [-55, 20,-40, 20] }); texts.push({ text: '/ON', x: -38, y:  12, size: 7 });
    // Right: VOUT, FB
    lines.push({ points: [40,-20,55,-20] }); texts.push({ text: 'VOUT', x: 4, y: -28, size: 7 });
    lines.push({ points: [40, 20,55, 20] }); texts.push({ text: 'FB', x: 4, y:  12, size: 7 });
    // Bottom: GND
    lines.push({ points: [0,35,0,45] }); texts.push({ text: 'GND', x: -10, y: 48, size: 7 });
    pins = [{x:-55,y:-20},{x:55,y:-20},{x:0,y:45},{x:55,y:20},{x:-55,y:20}];
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'ic_tps61023') {
    // TPS61023 — boost converter box with up-arrow
    rects.push({ x: -40, y: -35, width: 80, height: 70, fill: '#fff8e0', stroke: '#886600', strokeWidth: 1.5 });
    texts.push({ text: 'TPS61023', x: -30, y: -28, size: 7 });
    texts.push({ text: 'BOOST', x: -16, y: -10, size: 8 });
    // Up arrow
    lines.push({ points: [-10,8,10,8] });
    lines.push({ points: [0,8,0,2] });
    lines.push({ points: [-5,4,0,-2] });
    lines.push({ points: [5,4,0,-2] });
    // Left: VIN, EN
    lines.push({ points: [-55,-20,-40,-20] }); texts.push({ text: 'VIN', x: -38, y: -28, size: 7 });
    lines.push({ points: [-55, 20,-40, 20] }); texts.push({ text: 'EN',  x: -38, y:  12, size: 7 });
    // Right: VOUT, FB
    lines.push({ points: [40,-20,55,-20] }); texts.push({ text: 'VOUT', x: 4, y: -28, size: 7 });
    lines.push({ points: [40, 20,55, 20] }); texts.push({ text: 'FB',   x: 4, y:  12, size: 7 });
    // Bottom: GND
    lines.push({ points: [0,35,0,45] }); texts.push({ text: 'GND', x: -10, y: 48, size: 7 });
    pins = [{x:-55,y:-20},{x:55,y:-20},{x:0,y:45},{x:-55,y:20},{x:55,y:20}];
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'put') {
    // PUT (2N6027) — resembles SCR/thyristor symbol with gate
    // Vertical bar (anode to cathode)
    lines.push({ points: [0,-40,0,-12] });
    lines.push({ points: [0, 12,0, 40] });
    // Triangle (anode at top)
    paths.push({ data: 'M -12 -12 L 12 -12 L 0 12 Z', fill: '#fff', stroke: '#333' });
    // Gate line from left to midpoint
    lines.push({ points: [-40,0,-8,0] });
    lines.push({ points: [-8,0,-8,-12] });
    // Body circle
    circles.push({ x: 0, y: 0, r: 20, fill: '#fff', stroke: '#333' });
    texts.push({ text: 'PUT', x: 10, y: -4, size: 7 });
    texts.push({ text: 'A', x: -6, y: -38, size: 7 });
    texts.push({ text: 'K', x: -6, y:  36, size: 7 });
    texts.push({ text: 'G', x: -48, y: -4, size: 7 });
    pins = [{x:0,y:-40},{x:0,y:40},{x:-40,y:0}];
    labelOffset = { x: 0, y: 52 };
    valueOffset = { x: 0, y: 64 };

  } else if (type === 'ic_74hc30') {
    // 74HC30 — 8-input NAND gate with bubble
    paths.push({ data: 'M -20 -50 L -20 50 L 5 50 Q 45 50 45 0 Q 45 -50 5 -50 Z', fill: '#fff', stroke: '#333' });
    // Bubble
    circles.push({ x: 52, y: 0, r: 5, fill: '#fff', stroke: '#333' });
    // 6 left input lines + 2 top/bottom
    [[-40,-25,-10,-25],[-40,-10,-20,-10],[-40,5,-20,5],[-40,20,-20,20],[-40,35,-20,35],[-40,-40,-20,-40]].forEach(([x1,y1,x2,y2]) => lines.push({ points: [x1,y1,x2,y2] }));
    // G and H from top/bottom
    lines.push({ points: [-10,-50,-10,-58] });
    lines.push({ points: [10,-50,10,-58] });
    // Output
    lines.push({ points: [57,0,70,0] });
    texts.push({ text: '&8', x: 0, y: -4, size: 10 });
    pins = [{x:-40,y:-40},{x:-40,y:-25},{x:-40,y:-10},{x:-40,y:5},{x:-40,y:20},{x:-40,y:35},{x:-10,y:-58},{x:10,y:-58},{x:70,y:0},{x:0,y:-65},{x:10,y:65}];
    labelOffset = { x: 0, y: 70 };
    valueOffset = { x: 0, y: 82 };

  } else if (type === 'ic_cd4040') {
    // CD4040 — tall counter box
    const bh4040 = 180;
    rects.push({ x: -48, y: -bh4040/2, width: 96, height: bh4040, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'CD4040', x: -22, y: -bh4040/2+12, size: 8 });
    texts.push({ text: '12-bit', x: -16, y: -bh4040/2+25, size: 7 });
    // Left: CLK, RST, VDD, VSS
    const lCD4040 = [['CLK',-70],['RST',-50],['VDD',60],['VSS',80]] as [string,number][];
    lCD4040.forEach(([n,py]) => { lines.push({ points: [-63,py,-48,py] }); texts.push({ text: n, x: -46, y: py-5, size: 7 }); });
    // Right: Q1-Q8
    for (let i=0; i<8; i++) {
      const py = -55 + i*17;
      lines.push({ points: [48,py,63,py] });
      texts.push({ text: `Q${i+1}`, x: 4, y: py-5, size: 7 });
    }
    pins = [
      {x:-63,y:-70},{x:-63,y:-50},{x:-63,y:60},{x:-63,y:80},
      {x:63,y:-55},{x:63,y:-38},{x:63,y:-21},{x:63,y:-4},{x:63,y:13},{x:63,y:30},{x:63,y:47},{x:63,y:64}
    ];
    labelOffset = { x: 0, y: 100 };
    valueOffset = { x: 0, y: 112 };

  } else if (type === 'ic_opa2134') {
    // OPA2134 dual op-amp — two triangles stacked
    // Channel 1 triangle
    paths.push({ data: 'M -30 -40 L -30 -10 L 5 -25 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [-50,-35,-30,-35] }); texts.push({ text: 'IN1-', x: -48, y: -40, size: 6 });
    lines.push({ points: [-50,-15,-30,-15] }); texts.push({ text: 'IN1+', x: -48, y: -20, size: 6 });
    lines.push({ points: [5,-25,20,-25] });    texts.push({ text: 'OUT1', x: 4, y: -32, size: 6 });
    // Channel 2 triangle
    paths.push({ data: 'M -30 10 L -30 40 L 5 25 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [-50,15,-30,15] }); texts.push({ text: 'IN2+', x: -48, y: 10, size: 6 });
    lines.push({ points: [-50,35,-30,35] }); texts.push({ text: 'IN2-', x: -48, y: 30, size: 6 });
    lines.push({ points: [5,25,20,25] });    texts.push({ text: 'OUT2', x: 4, y: 20, size: 6 });
    // Power supply rails
    lines.push({ points: [-12,-50,-12,-42] }); texts.push({ text: 'V+', x: -10, y: -52, size: 7 });
    lines.push({ points: [-12, 50,-12, 42] }); texts.push({ text: 'V-', x: -10, y:  58, size: 7 });
    texts.push({ text: 'OPA2134', x: -24, y: -3, size: 7 });
    pins = [{x:-50,y:-35},{x:-50,y:-15},{x:20,y:-25},{x:-50,y:15},{x:-50,y:35},{x:20,y:25},{x:-12,y:-50},{x:-12,y:50}];
    labelOffset = { x: 0, y: 65 };
    valueOffset = { x: 0, y: 77 };
  } else if (type === 'ic_cd4066') {
    // CD4066 Quad Bilateral Switch box
    rects.push({ x: -40, y: -55, width: 80, height: 110, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'CD4066', x: -25, y: -48, size: 8 });
    texts.push({ text: '4x Switch', x: -24, y: -34, size: 7 });
    // Left pins: IN1, CTL1, IN2, CTL2
    const lPins66 = [['IN1',-30],['CTL1',-10],['IN2',10],['CTL2',30]] as [string,number][];
    lPins66.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-40,py] });
      texts.push({ text: n, x: -38, y: py-4, size: 6 });
    });
    // Right pins: VDD, OUT1, OUT2, VSS
    const rPins66 = [['VDD',-50],['OUT1',-30],['OUT2',10],['VSS',50]] as [string,number][];
    rPins66.forEach(([n,py]) => {
      lines.push({ points: [40,py,50,py] });
      texts.push({ text: n, x: 10, y: py-4, size: 6 });
    });
    pins = [{x:-50,y:-30},{x:50,y:-30},{x:-50,y:-10},{x:-50,y:10},{x:50,y:10},{x:-50,y:30},{x:50,y:-50},{x:50,y:50}];
    labelOffset = { x: 0, y: 65 };
    valueOffset = { x: 0, y: 77 };

  } else if (type === 'ic_74hc14') {
    // 74HC14 Hex Inverting Schmitt Trigger
    paths.push({ data: 'M -20 -18 L 10 0 L -20 18 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 14, y: 0, r: 4, fill: '#fff', stroke: '#333' });
    // Schmitt hysteresis symbol inside
    lines.push({ points: [-10, 4, -4, 4, -4, -4, 2, -4] });
    lines.push({ points: [-40, 0, -20, 0] });
    lines.push({ points: [18, 0, 40, 0] });
    lines.push({ points: [0, -18, 0, -30] });
    lines.push({ points: [0, 18, 0, 30] });
    texts.push({ text: '74HC14', x: -16, y: -26, size: 7 });
    texts.push({ text: 'VCC', x: -8, y: -34, size: 6 });
    texts.push({ text: 'GND', x: -8, y: 34, size: 6 });
    pins = [{x:-40,y:0},{x:40,y:0},{x:0,y:-30},{x:0,y:30}];
    labelOffset = { x: 0, y: 40 };
    valueOffset = { x: 0, y: 52 };

  } else if (type === 'ic_74hc153') {
    // 74HC153 Dual 4-to-1 MUX
    rects.push({ x: -45, y: -50, width: 90, height: 100, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: '74HC153', x: -26, y: -42, size: 8 });
    texts.push({ text: 'MUX 4:1', x: -22, y: -28, size: 7 });
    const lPins153 = [['1C0',-40],['1C1',-20],['1C2',0],['1C3',20],['/1E',40]] as [string,number][];
    lPins153.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-45,py] });
      texts.push({ text: n, x: -42, y: py-4, size: 6 });
    });
    // Select pins on bottom
    lines.push({ points: [-30,50,-30,55] }); texts.push({ text: 'S0', x: -34, y: 38, size: 6 });
    lines.push({ points: [-10,50,-10,55] }); texts.push({ text: 'S1', x: -14, y: 38, size: 6 });
    lines.push({ points: [20,50,20,55] });   texts.push({ text: 'GND', x: 10, y: 38, size: 6 });
    // VCC on top
    lines.push({ points: [0,-50,0,-55] });   texts.push({ text: 'VCC', x: -8, y: -48, size: 6 });
    // Y on right
    lines.push({ points: [45,0,60,0] });     texts.push({ text: '1Y', x: 26, y: -4, size: 7 });
    pins = [{x:-60,y:-40},{x:-60,y:-20},{x:-60,y:0},{x:-60,y:20},{x:-30,y:55},{x:-10,y:55},{x:-60,y:40},{x:60,y:0},{x:0,y:-55},{x:20,y:55}];
    labelOffset = { x: 0, y: 70 };
    valueOffset = { x: 0, y: 82 };

  } else if (type === 'ic_ds1307') {
    // DS1307 I2C Real-Time Clock
    rects.push({ x: -38, y: -45, width: 76, height: 90, fill: '#f4f6fb', stroke: '#2b4c7e', strokeWidth: 1.5, cornerRadius: 4 });
    texts.push({ text: 'DS1307', x: -22, y: -38, size: 8 });
    texts.push({ text: 'RTC I2C', x: -18, y: -22, size: 7 });
    const lPins1307 = [['X1',-30],['X2',-10],['VBAT',10],['GND',30]] as [string,number][];
    lPins1307.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-38,py] });
      texts.push({ text: n, x: -35, y: py-4, size: 6 });
    });
    const rPins1307 = [['SDA',-30],['SCL',-10],['SQW',10],['VCC',30]] as [string,number][];
    rPins1307.forEach(([n,py]) => {
      lines.push({ points: [38,py,50,py] });
      texts.push({ text: n, x: 8, y: py-4, size: 6 });
    });
    pins = [{x:-50,y:-30},{x:-50,y:-10},{x:-50,y:10},{x:-50,y:30},{x:50,y:-30},{x:50,y:-10},{x:50,y:10},{x:50,y:30}];
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'ic_mcp3008') {
    // MCP3008 8-Channel 10-Bit ADC
    rects.push({ x: -45, y: -65, width: 90, height: 130, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'MCP3008', x: -28, y: -58, size: 8 });
    texts.push({ text: '10-Bit ADC', x: -26, y: -44, size: 6 });
    const lPins3008 = [['CH0',-50],['CH1',-30],['CH2',-10],['CH3',10],['CH4',30],['CH5',50]] as [string,number][];
    lPins3008.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-45,py] });
      texts.push({ text: n, x: -42, y: py-4, size: 6 });
    });
    const rPins3008 = [['VDD',-50],['VREF',-30],['CLK',-10],['DOUT',10],['DIN',30],['/CS',50]] as [string,number][];
    rPins3008.forEach(([n,py]) => {
      lines.push({ points: [45,py,60,py] });
      texts.push({ text: n, x: 10, y: py-4, size: 6 });
    });
    lines.push({ points: [0,65,0,70] }); texts.push({ text: 'GND', x: -8, y: 56, size: 6 });
    pins = [{x:-60,y:-50},{x:-60,y:-30},{x:-60,y:-10},{x:-60,y:10},{x:-60,y:30},{x:-60,y:50},{x:60,y:-50},{x:60,y:-30},{x:60,y:-10},{x:60,y:10},{x:60,y:30},{x:60,y:50},{x:0,y:70}];
    labelOffset = { x: 0, y: 75 };
    valueOffset = { x: 0, y: 87 };

  } else if (type === 'ic_74hc164') {
    // 74HC164 8-Bit Shift Register
    rects.push({ x: -45, y: -65, width: 90, height: 130, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: '74HC164', x: -26, y: -58, size: 8 });
    texts.push({ text: '8-Bit Shift', x: -24, y: -44, size: 6 });
    const lPins164 = [['A',-30],['B',-10],['CP',10],['/MR',30]] as [string,number][];
    lPins164.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-45,py] });
      texts.push({ text: n, x: -42, y: py-4, size: 6 });
    });
    const rPins164 = [['Q0',-50],['Q1',-35],['Q2',-20],['Q3',-5],['Q4',10],['Q5',25],['Q6',40],['Q7',55]] as [string,number][];
    rPins164.forEach(([n,py]) => {
      lines.push({ points: [45,py,50,py] });
      texts.push({ text: n, x: 22, y: py-4, size: 6 });
    });
    lines.push({ points: [0,-65,0,-70] }); texts.push({ text: 'VCC', x: -8, y: -58, size: 6 });
    lines.push({ points: [0,65,0,70] });   texts.push({ text: 'GND', x: -8, y: 56, size: 6 });
    pins = [{x:-50,y:-30},{x:-50,y:-10},{x:-50,y:10},{x:-50,y:30},{x:50,y:-50},{x:50,y:-35},{x:50,y:-20},{x:50,y:-5},{x:50,y:10},{x:50,y:25},{x:50,y:40},{x:50,y:55},{x:0,y:-70},{x:0,y:70}];
    labelOffset = { x: 0, y: 75 };
    valueOffset = { x: 0, y: 87 };

  } else if (type === 'ic_lm3914') {
    // LM3914 Dot/Bar Display Driver
    rects.push({ x: -45, y: -60, width: 90, height: 120, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'LM3914', x: -24, y: -52, size: 8 });
    texts.push({ text: 'Dot/Bar', x: -20, y: -38, size: 7 });
    const lPins3914 = [['SIG',-30],['RLO',-10],['RHI',10],['MODE',30]] as [string,number][];
    lPins3914.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-45,py] });
      texts.push({ text: n, x: -42, y: py-4, size: 6 });
    });
    const rPins3914 = [['L1',-45],['L2',-35],['L3',-25],['L4',-15],['L5',-5],['L6',5],['L7',15],['L8',25],['L9',35],['L10',45]] as [string,number][];
    rPins3914.forEach(([n,py]) => {
      lines.push({ points: [45,py,50,py] });
      texts.push({ text: n, x: 22, y: py-4, size: 6 });
    });
    lines.push({ points: [0,-60,0,-65] }); texts.push({ text: 'V+', x: -6, y: -54, size: 6 });
    lines.push({ points: [0,60,0,65] });   texts.push({ text: 'V-', x: -6, y: 52, size: 6 });
    pins = [{x:-50,y:-30},{x:-50,y:-10},{x:-50,y:10},{x:-50,y:30},{x:50,y:-45},{x:50,y:-35},{x:50,y:-25},{x:50,y:-15},{x:50,y:-5},{x:50,y:5},{x:50,y:15},{x:50,y:25},{x:50,y:35},{x:50,y:45},{x:0,y:-65},{x:0,y:65}];
    labelOffset = { x: 0, y: 70 };
    valueOffset = { x: 0, y: 82 };

  } else if (type === 'ic_tda2030') {
    // TDA2030 Audio Amplifier
    paths.push({ data: 'M -25 -25 L 25 0 L -25 25 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [-40,-15,-25,-15] }); texts.push({ text: '+', x: -22, y: -20, size: 9 });
    lines.push({ points: [-40, 15,-25, 15] }); texts.push({ text: '-', x: -22, y:  10, size: 9 });
    lines.push({ points: [25,0,40,0] });       texts.push({ text: 'OUT', x: 8, y: -4, size: 6 });
    lines.push({ points: [0,-12,0,-35] });     texts.push({ text: 'Vs+', x: -6, y: -38, size: 6 });
    lines.push({ points: [0, 12,0, 35] });     texts.push({ text: 'Vs-', x: -6, y:  38, size: 6 });
    texts.push({ text: 'TDA2030', x: -18, y: -4, size: 7 });
    pins = [{x:-40,y:-15},{x:-40,y:15},{x:40,y:0},{x:0,y:-35},{x:0,y:35}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_dac0808') {
    // DAC0808 8-Bit D/A Converter
    rects.push({ x: -48, y: -65, width: 96, height: 135, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'DAC0808', x: -28, y: -58, size: 8 });
    texts.push({ text: '8-Bit DAC', x: -26, y: -44, size: 6 });
    const lPinsDAC = [['A1',-45],['A2',-30],['A3',-15],['A4',0],['A5',15],['A6',30],['A7',45],['A8',60]] as [string,number][];
    lPinsDAC.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-48,py] });
      texts.push({ text: n, x: -44, y: py-4, size: 6 });
    });
    // Fix label for VREF-
    lines.push({ points: [48,-45,60,-45] }); texts.push({ text: 'VCC', x: 18, y: -49, size: 6 });
    lines.push({ points: [48,-30,60,-30] }); texts.push({ text: 'VREF+', x: 8, y: -34, size: 6 });
    lines.push({ points: [48,-15,60,-15] }); texts.push({ text: 'VREF-', x: 8, y: -19, size: 6 });
    lines.push({ points: [48,0,60,0] });     texts.push({ text: 'IOUT', x: 14, y: -4, size: 6 });
    lines.push({ points: [48,45,60,45] });   texts.push({ text: 'VEE', x: 18, y: 41, size: 6 });
    lines.push({ points: [48,60,60,60] });   texts.push({ text: 'GND', x: 18, y: 56, size: 6 });
    pins = [{x:-60,y:-45},{x:-60,y:-30},{x:-60,y:-15},{x:-60,y:0},{x:-60,y:15},{x:-60,y:30},{x:-60,y:45},{x:-60,y:60},{x:60,y:0},{x:60,y:-30},{x:60,y:-15},{x:60,y:-45},{x:60,y:45},{x:60,y:60}];
    labelOffset = { x: 0, y: 75 };
    valueOffset = { x: 0, y: 87 };

  } else if (type === 'phototransistor_npn') {
    // Phototransistor NPN (BPW77)
    circles.push({ x: 0, y: 0, r: 18, fill: '#fff', stroke: '#333' });
    lines.push({ points: [-10, -12, -10, 12] }); // base bar
    lines.push({ points: [-30, 0, -10, 0] });    // base lead
    lines.push({ points: [-10, -6, 0, -15, 0, -30] }); // collector lead
    lines.push({ points: [-10, 6, 0, 15, 0, 30] });   // emitter lead
    // Emitter arrow
    lines.push({ points: [-4, 11, 0, 15, -6, 16] });
    // Incoming light arrows (top-left)
    lines.push({ points: [-25, -25, -15, -15] });
    lines.push({ points: [-20, -15, -15, -15, -15, -20] });
    lines.push({ points: [-20, -30, -10, -20] });
    lines.push({ points: [-15, -20, -10, -20, -10, -25] });
    texts.push({ text: 'C', x: 2, y: -26, size: 7 });
    texts.push({ text: 'E', x: 2, y: 22, size: 7 });
    texts.push({ text: 'B', x: -28, y: -8, size: 7 });
    pins = [{x:0,y:-30},{x:0,y:30},{x:-30,y:0}];
    labelOffset = { x: 22, y: -25 };
    valueOffset = { x: 22, y: 25 };
  } else if (type === 'ic_ne556') {
    // NE556 Dual Timer
    rects.push({ x: -48, y: -60, width: 96, height: 120, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'NE556', x: -22, y: -52, size: 8 });
    texts.push({ text: 'Dual Timer', x: -26, y: -38, size: 6 });
    const lPins556 = [['1DIS',-45],['1THR',-30],['1CV',-15],['1RST',0],['1TRG',15],['1OUT',30]] as [string,number][];
    lPins556.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-48,py] });
      texts.push({ text: n, x: -44, y: py-4, size: 6 });
    });
    const rPins556 = [['2OUT',-45],['2TRG',-30],['2RST',-15],['2CV',0],['2THR',15],['2DIS',30]] as [string,number][];
    rPins556.forEach(([n,py]) => {
      lines.push({ points: [48,py,60,py] });
      texts.push({ text: n, x: 22, y: py-4, size: 6 });
    });
    lines.push({ points: [0,-60,0,-65] }); texts.push({ text: 'VCC', x: -8, y: -54, size: 6 });
    lines.push({ points: [0,60,0,65] });   texts.push({ text: 'GND', x: -8, y: 52, size: 6 });
    pins = [{x:-60,y:-45},{x:-60,y:-30},{x:-60,y:-15},{x:-60,y:0},{x:-60,y:15},{x:-60,y:30},{x:60,y:-45},{x:60,y:-30},{x:60,y:-15},{x:60,y:0},{x:60,y:15},{x:60,y:30},{x:0,y:-65},{x:0,y:65}];
    labelOffset = { x: 0, y: 72 };
    valueOffset = { x: 0, y: 84 };

  } else if (type === 'ic_lm339') {
    // LM339 Quad Comparator
    rects.push({ x: -40, y: -45, width: 80, height: 90, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'LM339', x: -22, y: -38, size: 8 });
    texts.push({ text: 'Quad Comp', x: -26, y: -24, size: 6 });
    lines.push({ points: [-50,-35,-40,-35] }); texts.push({ text: '1IN+', x: -38, y: -39, size: 6 });
    lines.push({ points: [-50,-20,-40,-20] }); texts.push({ text: '1IN-', x: -38, y: -24, size: 6 });
    lines.push({ points: [40,-28,50,-28] });   texts.push({ text: '1OUT', x: 12, y: -32, size: 6 });
    lines.push({ points: [-50,20,-40,20] });   texts.push({ text: '2IN+', x: -38, y: 16, size: 6 });
    lines.push({ points: [-50,35,-40,35] });   texts.push({ text: '2IN-', x: -38, y: 31, size: 6 });
    lines.push({ points: [40,28,50,28] });     texts.push({ text: '2OUT', x: 12, y: 24, size: 6 });
    lines.push({ points: [0,-45,0,-50] });     texts.push({ text: 'V+', x: -6, y: -42, size: 6 });
    lines.push({ points: [0,45,0,50] });       texts.push({ text: 'V-', x: -6, y: 38, size: 6 });
    pins = [{x:-50,y:-35},{x:-50,y:-20},{x:50,y:-28},{x:-50,y:20},{x:-50,y:35},{x:50,y:28},{x:0,y:-50},{x:0,y:50}];
    labelOffset = { x: 0, y: 56 };
    valueOffset = { x: 0, y: 68 };

  } else if (type === 'ic_74hc85') {
    // 74HC85 4-Bit Magnitude Comparator
    rects.push({ x: -48, y: -70, width: 96, height: 140, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: '74HC85', x: -24, y: -62, size: 8 });
    texts.push({ text: '4-Bit Comp', x: -28, y: -48, size: 6 });
    const lPins85 = [['A0',-45],['A1',-30],['A2',-15],['A3',0],['B0',15],['B1',30],['B2',45],['B3',60]] as [string,number][];
    lPins85.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-48,py] });
      texts.push({ text: n, x: -44, y: py-4, size: 6 });
    });
    lines.push({ points: [48,-30,60,-30] }); texts.push({ text: 'A>B', x: 20, y: -34, size: 6 });
    lines.push({ points: [48,0,60,0] });     texts.push({ text: 'A=B', x: 20, y: -4, size: 6 });
    lines.push({ points: [48,30,60,30] });   texts.push({ text: 'A<B', x: 20, y: 26, size: 6 });
    lines.push({ points: [0,-70,0,-75] });   texts.push({ text: 'VCC', x: -8, y: -64, size: 6 });
    lines.push({ points: [0,70,0,75] });     texts.push({ text: 'GND', x: -8, y: 62, size: 6 });
    pins = [{x:-60,y:-45},{x:-60,y:-30},{x:-60,y:-15},{x:-60,y:0},{x:-60,y:15},{x:-60,y:30},{x:-60,y:45},{x:-60,y:60},{x:60,y:-30},{x:60,y:0},{x:60,y:30},{x:0,y:-75},{x:0,y:75}];
    labelOffset = { x: 0, y: 80 };
    valueOffset = { x: 0, y: 92 };

  } else if (type === 'ic_74hc193') {
    // 74HC193 Synchronous 4-Bit Up/Down Counter
    rects.push({ x: -48, y: -70, width: 96, height: 140, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: '74HC193', x: -26, y: -62, size: 8 });
    texts.push({ text: 'Up/Down', x: -22, y: -48, size: 6 });
    const lPins193 = [['CPU',-45],['CPD',-30],['MR',-15],['/PL',0],['D0',15],['D1',30],['D2',45],['D3',60]] as [string,number][];
    lPins193.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-48,py] });
      texts.push({ text: n, x: -44, y: py-4, size: 6 });
    });
    const rPins193 = [['Q0',-45],['Q1',-30],['Q2',-15],['Q3',0],['/TCU',30],['/TCD',45]] as [string,number][];
    rPins193.forEach(([n,py]) => {
      lines.push({ points: [48,py,60,py] });
      texts.push({ text: n, x: 20, y: py-4, size: 6 });
    });
    lines.push({ points: [0,-70,0,-75] }); texts.push({ text: 'VCC', x: -8, y: -64, size: 6 });
    lines.push({ points: [0,70,0,75] });   texts.push({ text: 'GND', x: -8, y: 62, size: 6 });
    pins = [{x:-60,y:-45},{x:-60,y:-30},{x:-60,y:-15},{x:-60,y:0},{x:-60,y:15},{x:-60,y:30},{x:-60,y:45},{x:-60,y:60},{x:60,y:-45},{x:60,y:-30},{x:60,y:-15},{x:60,y:0},{x:60,y:30},{x:60,y:45},{x:0,y:-75},{x:0,y:75}];
    labelOffset = { x: 0, y: 80 };
    valueOffset = { x: 0, y: 92 };

  } else if (type === 'ic_max6675') {
    // MAX6675 Thermocouple-to-Digital Converter
    rects.push({ x: -38, y: -45, width: 76, height: 90, fill: '#fff8f2', stroke: '#a85012', strokeWidth: 1.5, cornerRadius: 4 });
    texts.push({ text: 'MAX6675', x: -26, y: -38, size: 8 });
    texts.push({ text: 'K-Type SPI', x: -24, y: -22, size: 6 });
    const lPins6675 = [['GND',-30],['T-',-10],['T+',10],['VCC',30]] as [string,number][];
    lPins6675.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-38,py] });
      texts.push({ text: n, x: -34, y: py-4, size: 6 });
    });
    const rPins6675 = [['SCK',-30],['/CS',-10],['SO',10]] as [string,number][];
    rPins6675.forEach(([n,py]) => {
      lines.push({ points: [38,py,50,py] });
      texts.push({ text: n, x: 14, y: py-4, size: 6 });
    });
    pins = [{x:-50,y:-30},{x:-50,y:-10},{x:-50,y:10},{x:-50,y:30},{x:50,y:-30},{x:50,y:-10},{x:50,y:10}];
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'ic_hx711') {
    // HX711 24-Bit Load Cell ADC
    rects.push({ x: -40, y: -50, width: 80, height: 100, fill: '#f6fbf4', stroke: '#2e7d32', strokeWidth: 1.5, cornerRadius: 4 });
    texts.push({ text: 'HX711', x: -20, y: -42, size: 8 });
    texts.push({ text: '24-Bit ADC', x: -24, y: -26, size: 6 });
    const lPins711 = [['AVDD',-35],['A+',-20],['A-',-5],['B+',10],['B-',25],['AGND',40]] as [string,number][];
    lPins711.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-40,py] });
      texts.push({ text: n, x: -38, y: py-4, size: 6 });
    });
    const rPins711 = [['DVDD',-30],['DOUT',-10],['SCK',10],['DGND',30]] as [string,number][];
    rPins711.forEach(([n,py]) => {
      lines.push({ points: [40,py,50,py] });
      texts.push({ text: n, x: 12, y: py-4, size: 6 });
    });
    pins = [{x:-50,y:-35},{x:-50,y:-20},{x:-50,y:-5},{x:-50,y:10},{x:-50,y:25},{x:-50,y:40},{x:50,y:-30},{x:50,y:-10},{x:50,y:10},{x:50,y:30}];
    labelOffset = { x: 0, y: 60 };
    valueOffset = { x: 0, y: 72 };

  } else if (type === 'ic_tda7294') {
    // TDA7294 100W Audio Amplifier
    paths.push({ data: 'M -30 -30 L 30 0 L -30 30 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [-50,-20,-30,-20] }); texts.push({ text: '+', x: -26, y: -25, size: 9 });
    lines.push({ points: [-50,  0,-30,  0] }); texts.push({ text: '-', x: -26, y:  -6, size: 9 });
    lines.push({ points: [-50, 20,-30, 20] }); texts.push({ text: 'MUTE', x: -48, y: 24, size: 6 });
    lines.push({ points: [30,0,50,0] });       texts.push({ text: 'OUT', x: 8, y: -4, size: 6 });
    lines.push({ points: [0,-15,0,-40] });     texts.push({ text: '+Vs', x: -8, y: -44, size: 6 });
    lines.push({ points: [0, 15,0, 40] });     texts.push({ text: '-Vs', x: -8, y:  44, size: 6 });
    lines.push({ points: [50,30,40,30,40,10] }); texts.push({ text: 'GND', x: 26, y: 34, size: 6 });
    texts.push({ text: 'TDA7294', x: -20, y: -4, size: 7 });
    pins = [{x:-50,y:-20},{x:-50,y:0},{x:-50,y:20},{x:50,y:0},{x:0,y:-40},{x:0,y:40},{x:50,y:30}];
    labelOffset = { x: 0, y: 52 };
    valueOffset = { x: 0, y: 64 };

  } else if (type === 'ic_cd4013') {
    // CD4013 Dual D-Type Flip-Flop
    rects.push({ x: -40, y: -45, width: 80, height: 90, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'CD4013', x: -22, y: -38, size: 8 });
    texts.push({ text: 'Dual D-FF', x: -26, y: -24, size: 6 });
    const lPins4013 = [['1D',-30],['1CLK',-15],['1SET',0],['1RST',15]] as [string,number][];
    lPins4013.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-40,py] });
      texts.push({ text: n, x: -38, y: py-4, size: 6 });
    });
    lines.push({ points: [40,-25,50,-25] }); texts.push({ text: '1Q', x: 18, y: -29, size: 6 });
    lines.push({ points: [40,-10,50,-10] }); texts.push({ text: '/1Q', x: 14, y: -14, size: 6 });
    lines.push({ points: [0,-45,0,-50] });   texts.push({ text: 'VDD', x: -8, y: -42, size: 6 });
    lines.push({ points: [0,45,0,50] });     texts.push({ text: 'VSS', x: -8, y: 38, size: 6 });
    pins = [{x:-50,y:-30},{x:-50,y:-15},{x:-50,y:0},{x:-50,y:15},{x:50,y:-25},{x:50,y:-10},{x:0,y:-45},{x:0,y:45}];
    labelOffset = { x: 0, y: 56 };
    valueOffset = { x: 0, y: 68 };

  } else if (type === 'ic_74hc125') {
    // 74HC125 Quad 3-State Bus Buffer
    paths.push({ data: 'M -18 -18 L 14 0 L -18 18 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 0, y: -16, r: 3, fill: '#fff', stroke: '#333' });
    lines.push({ points: [-40,0,-18,0] });
    lines.push({ points: [14,0,40,0] });
    lines.push({ points: [0,-19,0,-30] }); texts.push({ text: '/OE', x: -6, y: -34, size: 6 });
    lines.push({ points: [-20,-30,-20,-10] }); texts.push({ text: 'VCC', x: -28, y: -34, size: 6 });
    lines.push({ points: [0,18,0,30] });   texts.push({ text: 'GND', x: -6, y: 32, size: 6 });
    texts.push({ text: '74HC125', x: -18, y: 6, size: 6 });
    pins = [{x:-40,y:0},{x:0,y:-30},{x:40,y:0},{x:-20,y:-30},{x:0,y:30}];
    labelOffset = { x: 0, y: 40 };
    valueOffset = { x: 0, y: 52 };

  } else if (type === 'photodiode_bpw34') {
    // PIN Photodiode (BPW34)
    paths.push({ data: 'M -10 -12 L -10 12 L 10 0 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [10,-12,10,12] });
    lines.push({ points: [-30,0,-10,0] });
    lines.push({ points: [10,0,30,0] });
    // Light rays
    lines.push({ points: [-15,-22,-5,-12] });
    lines.push({ points: [-10,-12,-5,-12,-5,-17] });
    lines.push({ points: [-8,-26,2,-16] });
    lines.push({ points: [-3,-16,2,-16,2,-21] });
    texts.push({ text: 'BPW34', x: -16, y: 16, size: 7 });
    pins = [{x:-30,y:0},{x:30,y:0}];
    labelOffset = { x: 0, y: 28 };
    valueOffset = { x: 0, y: 40 };
  } else if (type === 'ic_tl082' || type === 'ic_tl072' || type === 'ic_lm833' || type === 'ic_lf353') {
    // Dual Op-Amp (TL082, LM833, LF353)
    paths.push({ data: 'M -30 -40 L -30 -10 L 5 -25 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [-50,-35,-30,-35] }); texts.push({ text: '1-', x: -48, y: -40, size: 6 });
    lines.push({ points: [-50,-15,-30,-15] }); texts.push({ text: '1+', x: -48, y: -20, size: 6 });
    lines.push({ points: [5,-25,20,-25] });    texts.push({ text: '1OUT', x: 4, y: -32, size: 6 });
    paths.push({ data: 'M -30 10 L -30 40 L 5 25 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [-50,15,-30,15] }); texts.push({ text: '2+', x: -48, y: 10, size: 6 });
    lines.push({ points: [-50,35,-30,35] }); texts.push({ text: '2-', x: -48, y: 30, size: 6 });
    lines.push({ points: [5,25,20,25] });    texts.push({ text: '2OUT', x: 4, y: 20, size: 6 });
    lines.push({ points: [-12,-50,-12,-42] }); texts.push({ text: 'V+', x: -10, y: -52, size: 7 });
    lines.push({ points: [-12, 50,-12, 42] }); texts.push({ text: 'V-', x: -10, y:  58, size: 7 });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -24, y: -3, size: 7 });
    pins = [{x:-50,y:-35},{x:-50,y:-15},{x:20,y:-25},{x:-50,y:15},{x:-50,y:35},{x:20,y:25},{x:-12,y:-50},{x:-12,y:50}];
    labelOffset = { x: 0, y: 65 };
    valueOffset = { x: 0, y: 77 };

  } else if (type === 'ic_tl084') {
    // TL084 Quad Op-Amp box DIP14
    rects.push({ x: -40, y: -65, width: 80, height: 130, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'TL084', x: -22, y: -58, size: 8 });
    texts.push({ text: 'Quad JFET', x: -26, y: -44, size: 6 });
    const lPins084 = [['1OUT',-45],['1IN-',-30],['1IN+',-15],['V+',0],['2IN+',15],['2IN-',30],['2OUT',45]] as [string,number][];
    lPins084.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-40,py] });
      texts.push({ text: n, x: -38, y: py-4, size: 6 });
    });
    const rPins084 = [['4OUT',-45],['4IN-',-30],['4IN+',-15],['V-',0],['3IN+',15],['3IN-',30],['3OUT',45]] as [string,number][];
    rPins084.forEach(([n,py]) => {
      lines.push({ points: [40,py,50,py] });
      texts.push({ text: n, x: 12, y: py-4, size: 6 });
    });
    pins = [{x:-50,y:-45},{x:-50,y:-30},{x:-50,y:-15},{x:-50,y:0},{x:-50,y:15},{x:-50,y:30},{x:-50,y:45},{x:50,y:45},{x:50,y:30},{x:50,y:15},{x:50,y:0},{x:50,y:-15},{x:50,y:-30},{x:50,y:-45}];
    labelOffset = { x: 0, y: 75 };
    valueOffset = { x: 0, y: 87 };

  } else if (type === 'ic_op07' || type === 'ic_ca3140') {
    // Single Op-Amp (OP07, CA3140)
    paths.push({ data: 'M -25 -25 L 25 0 L -25 25 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [-40,-15,-25,-15] }); texts.push({ text: '-', x: -22, y: -20, size: 9 });
    lines.push({ points: [-40, 15,-25, 15] }); texts.push({ text: '+', x: -22, y:  10, size: 9 });
    lines.push({ points: [25,0,40,0] });       texts.push({ text: 'OUT', x: 8, y: -4, size: 6 });
    lines.push({ points: [0,-12,0,-35] });     texts.push({ text: 'V+', x: -6, y: -38, size: 6 });
    lines.push({ points: [0, 12,0, 35] });     texts.push({ text: 'V-', x: -6, y:  38, size: 6 });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -18, y: -4, size: 7 });
    pins = [{x:-40,y:-15},{x:-40,y:15},{x:40,y:0},{x:0,y:-35},{x:0,y:35}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_ina128' || type === 'ic_ad623') {
    // Instrumentation Amplifier (INA128, AD623)
    rects.push({ x: -40, y: -45, width: 80, height: 90, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -22, y: -38, size: 8 });
    texts.push({ text: 'In-Amp', x: -18, y: -24, size: 6 });
    const lPinsIna = [['RG1',-30],['VIN-',-10],['VIN+',10],['RG2',30]] as [string,number][];
    lPinsIna.forEach(([n,py]) => {
      lines.push({ points: [-50,py,-40,py] });
      texts.push({ text: n, x: -38, y: py-4, size: 6 });
    });
    lines.push({ points: [40,0,50,0] });   texts.push({ text: 'VO', x: 18, y: -4, size: 6 });
    lines.push({ points: [40,30,50,30] }); texts.push({ text: 'REF', x: 14, y: 26, size: 6 });
    lines.push({ points: [0,-45,0,-50] }); texts.push({ text: 'V+', x: -6, y: -42, size: 6 });
    lines.push({ points: [0,45,0,50] });   texts.push({ text: 'V-', x: -6, y: 38, size: 6 });
    pins = [{x:-50,y:-30},{x:-50,y:-10},{x:-50,y:10},{x:-50,y:30},{x:0,y:50},{x:50,y:30},{x:50,y:0},{x:0,y:-50}];
    labelOffset = { x: 0, y: 55 };
    valueOffset = { x: 0, y: 67 };

  } else if (type === 'ic_lm385') {
    // LM385 2.5V Zener Reference Diode
    lines.push({ points: [-30, 0, -10, 0] });
    paths.push({ data: 'M -10 -10 L 10 0 L -10 10 Z', fill: '#fff', stroke: '#333' });
    lines.push({ points: [10, -10, 10, 10] });
    lines.push({ points: [10, -10, 6, -10] });
    lines.push({ points: [10, 10, 14, 10] });
    lines.push({ points: [10, 0, 30, 0] });
    texts.push({ text: 'LM385', x: -16, y: 14, size: 7 });
    pins = [{ x: -30, y: 0 }, { x: 30, y: 0 }];
    labelOffset = { x: 0, y: 26 };
    valueOffset = { x: 0, y: 38 };

  } else if (type === 'ic_ref02') {
    // REF02 Precision +5V Reference
    rects.push({ x: -35, y: -35, width: 70, height: 70, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'REF02', x: -18, y: -26, size: 8 });
    texts.push({ text: '+5.0V', x: -16, y: -12, size: 7 });
    lines.push({ points: [-45,-20,-35,-20] }); texts.push({ text: 'VIN', x: -33, y: -24, size: 6 });
    lines.push({ points: [-45, 20,-35, 20] }); texts.push({ text: 'GND', x: -33, y:  16, size: 6 });
    lines.push({ points: [35,-20,45,-20] });   texts.push({ text: 'VOUT', x: 8, y: -24, size: 6 });
    lines.push({ points: [35, 20,45, 20] });   texts.push({ text: 'TRIM', x: 8, y:  16, size: 6 });
    pins = [{x:-45,y:-20},{x:-45,y:20},{x:45,y:-20},{x:45,y:20}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_78l05' || type === 'ic_7809' || type === 'ic_7815' || type === 'ic_7824' || type === 'ic_lp2950') {
    // Positive 3-Terminal Regulators (78L05, 7809, 7815, 7824, LP2950)
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    lines.push({ points: [-40,0,-30,0] });
    lines.push({ points: [30,0,40,0] });
    lines.push({ points: [0,25,0,35] });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -18, y: -18, size: 7 });
    texts.push({ text: 'REG', x: -10, y: -4, size: 7 });
    texts.push({ text: 'IN', x: -28, y: 8, size: 6 });
    texts.push({ text: 'OUT', x: 10, y: 8, size: 6 });
    texts.push({ text: 'GND', x: -8, y: 22, size: 6 });
    pins = [{x:-40,y:0},{x:40,y:0},{x:0,y:35}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_7905' || type === 'ic_7912' || type === 'ic_7915') {
    // Negative 3-Terminal Regulators (7905, 7912, 7915)
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    lines.push({ points: [-40,0,-30,0] });
    lines.push({ points: [30,0,40,0] });
    lines.push({ points: [0,25,0,35] });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -18, y: -18, size: 7 });
    texts.push({ text: 'NEG REG', x: -18, y: -4, size: 6 });
    texts.push({ text: 'GND', x: -28, y: 8, size: 6 });
    texts.push({ text: 'OUT', x: 10, y: 8, size: 6 });
    texts.push({ text: 'IN', x: -4, y: 22, size: 6 });
    pins = [{x:-40,y:0},{x:0,y:35},{x:40,y:0}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_ams1117_adj') {
    // AMS1117 Adjustable LDO
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    lines.push({ points: [-40,0,-30,0] });
    lines.push({ points: [30,0,40,0] });
    lines.push({ points: [0,25,0,35] });
    texts.push({ text: 'AMS1117', x: -20, y: -18, size: 6 });
    texts.push({ text: 'ADJ', x: -8, y: -4, size: 7 });
    texts.push({ text: 'IN', x: -28, y: 8, size: 6 });
    texts.push({ text: 'OUT', x: 10, y: 8, size: 6 });
    texts.push({ text: 'ADJ', x: -8, y: 22, size: 6 });
    pins = [{x:0,y:35},{x:-40,y:0},{x:40,y:0}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_icl8038') {
    // ICL8038 Function Generator box
    rects.push({ x: -48, y: -60, width: 96, height: 120, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'ICL8038', x: -24, y: -52, size: 8 });
    texts.push({ text: 'Waveform Gen', x: -30, y: -38, size: 6 });
    const lPins8038 = [['V+',-45],['RA',-25],['RB',-5],['C',15],['FM',35],['V-',55]] as [string,number][];
    lPins8038.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-48,py] });
      texts.push({ text: n, x: -44, y: py-4, size: 6 });
    });
    lines.push({ points: [48,-30,60,-30] }); texts.push({ text: 'SINE', x: 18, y: -34, size: 6 });
    lines.push({ points: [48,0,60,0] });     texts.push({ text: 'TRI', x: 22, y: -4, size: 6 });
    lines.push({ points: [48,30,60,30] });   texts.push({ text: 'SQR', x: 20, y: 26, size: 6 });
    pins = [{x:-60,y:-45},{x:-60,y:-25},{x:-60,y:-5},{x:-60,y:15},{x:-60,y:35},{x:-60,y:55},{x:60,y:-30},{x:60,y:0},{x:60,y:30}];
    labelOffset = { x: 0, y: 72 };
    valueOffset = { x: 0, y: 84 };

  } else if (type === 'ic_xr2206') {
    // XR2206 Monolithic Function Generator
    rects.push({ x: -45, y: -50, width: 90, height: 100, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'XR2206', x: -22, y: -42, size: 8 });
    texts.push({ text: 'Func Gen', x: -22, y: -28, size: 6 });
    const lPins2206 = [['VCC',-40],['TC1',-20],['TC2',0],['TR1',20],['GND',40]] as [string,number][];
    lPins2206.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-45,py] });
      texts.push({ text: n, x: -42, y: py-4, size: 6 });
    });
    lines.push({ points: [45,-20,60,-20] }); texts.push({ text: 'OUT', x: 18, y: -24, size: 6 });
    lines.push({ points: [45,0,60,0] });     texts.push({ text: 'SYNC', x: 14, y: -4, size: 6 });
    lines.push({ points: [45,20,60,20] });   texts.push({ text: 'BYP', x: 18, y: 16, size: 6 });
    pins = [{x:-60,y:-40},{x:-60,y:-20},{x:-60,y:0},{x:-60,y:20},{x:-60,y:40},{x:60,y:-20},{x:60,y:0},{x:60,y:20}];
    labelOffset = { x: 0, y: 60 };
    valueOffset = { x: 0, y: 72 };

  } else if (type === 'ic_cd4046') {
    // CD4046 CMOS PLL box
    rects.push({ x: -48, y: -50, width: 96, height: 100, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'CD4046', x: -24, y: -42, size: 8 });
    texts.push({ text: 'CMOS PLL', x: -26, y: -28, size: 6 });
    const lPins4046 = [['SIG',-40],['CMP',-20],['VCO',0],['INH',20],['VSS',40]] as [string,number][];
    lPins4046.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-48,py] });
      texts.push({ text: n, x: -44, y: py-4, size: 6 });
    });
    const rPins4046 = [['VDD',-40],['PC1',-20],['PC2',0],['VCO_O',20],['DEM',40]] as [string,number][];
    rPins4046.forEach(([n,py]) => {
      lines.push({ points: [48,py,60,py] });
      texts.push({ text: n, x: 14, y: py-4, size: 6 });
    });
    pins = [{x:-60,y:-40},{x:-60,y:-20},{x:-60,y:0},{x:-60,y:20},{x:-60,y:40},{x:60,y:-40},{x:60,y:-20},{x:60,y:0},{x:60,y:20},{x:60,y:40}];
    labelOffset = { x: 0, y: 60 };
    valueOffset = { x: 0, y: 72 };

  } else if (type === 'ic_cd4047') {
    // CD4047 Astable/Monostable Multivibrator
    rects.push({ x: -48, y: -50, width: 96, height: 100, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: 'CD4047', x: -24, y: -42, size: 8 });
    texts.push({ text: 'Multivib', x: -22, y: -28, size: 6 });
    const lPins4047 = [['C',-40],['R',-20],['RC',0],['AST',20],['VSS',40]] as [string,number][];
    lPins4047.forEach(([n,py]) => {
      lines.push({ points: [-60,py,-48,py] });
      texts.push({ text: n, x: -44, y: py-4, size: 6 });
    });
    const rPins4047 = [['VDD',-40],['Q',-20],['/Q',0],['OSC',20],['RST',40]] as [string,number][];
    rPins4047.forEach(([n,py]) => {
      lines.push({ points: [48,py,60,py] });
      texts.push({ text: n, x: 20, y: py-4, size: 6 });
    });
    pins = [{x:-60,y:-40},{x:-60,y:-20},{x:-60,y:0},{x:-60,y:20},{x:-60,y:40},{x:60,y:-40},{x:60,y:-20},{x:60,y:0},{x:60,y:20},{x:60,y:40}];
    labelOffset = { x: 0, y: 60 };
    valueOffset = { x: 0, y: 72 };

  } else if (type === 'ic_cd4069') {
    // CD4069 CMOS Hex Inverter
    paths.push({ data: 'M -20 -18 L 10 0 L -20 18 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 14, y: 0, r: 4, fill: '#fff', stroke: '#333' });
    lines.push({ points: [-40, 0, -20, 0] });
    lines.push({ points: [18, 0, 40, 0] });
    lines.push({ points: [0, -18, 0, -30] });
    lines.push({ points: [0, 18, 0, 30] });
    texts.push({ text: 'CD4069', x: -16, y: -24, size: 6 });
    texts.push({ text: 'VDD', x: -8, y: -34, size: 6 });
    texts.push({ text: 'VSS', x: -8, y: 34, size: 6 });
    pins = [{x:-40,y:0},{x:40,y:0},{x:0,y:-30},{x:0,y:30}];
    labelOffset = { x: 0, y: 40 };
    valueOffset = { x: 0, y: 52 };

  } else if (type === 'ic_74hc02') {
    // 74HC02 2-Input NOR Gate
    paths.push({ data: 'M -20 -25 Q -10 0 -20 25 Q 10 25 25 0 Q 10 -25 -20 -25 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 29, y: 0, r: 4, fill: '#fff', stroke: '#333' });
    lines.push({ points: [-40, -15, -16, -15] });
    lines.push({ points: [-40,  15, -16,  15] });
    lines.push({ points: [33, 0, 45, 0] });
    lines.push({ points: [0, -22, 0, -30] });
    lines.push({ points: [0,  22, 0,  30] });
    texts.push({ text: '74HC02', x: -16, y: -4, size: 6 });
    pins = [{x:-40,y:-15},{x:-40,y:15},{x:45,y:0},{x:0,y:-30},{x:0,y:30}];
    labelOffset = { x: 0, y: 40 };
    valueOffset = { x: 0, y: 52 };

  } else if (type === 'ic_74hc10' || type === 'ic_74hc11') {
    // 74HC10 (3-Input NAND) / 74HC11 (3-Input AND)
    const isNand = type === 'ic_74hc10';
    paths.push({ data: 'M -20 -25 L 0 -25 Q 25 -25 25 0 Q 25 25 0 25 L -20 25 Z', fill: '#fff', stroke: '#333' });
    if (isNand) {
      circles.push({ x: 29, y: 0, r: 4, fill: '#fff', stroke: '#333' });
      lines.push({ points: [33, 0, 45, 0] });
    } else {
      lines.push({ points: [25, 0, 45, 0] });
    }
    lines.push({ points: [-40, -20, -20, -20] });
    lines.push({ points: [-40,   0, -20,   0] });
    lines.push({ points: [-40,  20, -20,  20] });
    lines.push({ points: [0, -25, 0, -35] });
    lines.push({ points: [0,  25, 0,  35] });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -16, y: -4, size: 6 });
    pins = [{x:-40,y:-20},{x:-40,y:0},{x:-40,y:20},{x:45,y:0},{x:0,y:-35},{x:0,y:35}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_74hc20') {
    // 74HC20 4-Input NAND Gate
    paths.push({ data: 'M -25 -35 L 0 -35 Q 30 -35 30 0 Q 30 35 0 35 L -25 35 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 34, y: 0, r: 4, fill: '#fff', stroke: '#333' });
    lines.push({ points: [-50, -30, -25, -30] });
    lines.push({ points: [-50, -10, -25, -10] });
    lines.push({ points: [-50,  10, -25,  10] });
    lines.push({ points: [-50,  30, -25,  30] });
    lines.push({ points: [38, 0, 50, 0] });
    lines.push({ points: [0, -35, 0, -45] });
    lines.push({ points: [0,  35, 0,  45] });
    texts.push({ text: '74HC20', x: -16, y: -4, size: 7 });
    pins = [{x:-50,y:-30},{x:-50,y:-10},{x:-50,y:10},{x:-50,y:30},{x:50,y:0},{x:0,y:-45},{x:0,y:45}];
    labelOffset = { x: 0, y: 52 };
    valueOffset = { x: 0, y: 64 };

  } else if (type === 'ic_74hc27') {
    // 74HC27 3-Input NOR Gate
    paths.push({ data: 'M -20 -30 Q -10 0 -20 30 Q 12 30 28 0 Q 12 -30 -20 -30 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 32, y: 0, r: 4, fill: '#fff', stroke: '#333' });
    lines.push({ points: [-40, -20, -16, -20] });
    lines.push({ points: [-40,   0, -15,   0] });
    lines.push({ points: [-40,  20, -16,  20] });
    lines.push({ points: [36, 0, 45, 0] });
    lines.push({ points: [0, -26, 0, -35] });
    lines.push({ points: [0,  26, 0,  35] });
    texts.push({ text: '74HC27', x: -14, y: -4, size: 6 });
    pins = [{x:-40,y:-20},{x:-40,y:0},{x:-40,y:20},{x:45,y:0},{x:0,y:-35},{x:0,y:35}];
    labelOffset = { x: 0, y: 45 };
    valueOffset = { x: 0, y: 57 };

  } else if (type === 'ic_74hc132') {
    // 74HC132 Quad 2-Input Schmitt NAND Gate
    paths.push({ data: 'M -20 -20 L 0 -20 Q 20 -20 20 0 Q 20 20 0 20 L -20 20 Z', fill: '#fff', stroke: '#333' });
    circles.push({ x: 24, y: 0, r: 4, fill: '#fff', stroke: '#333' });
    lines.push({ points: [-10, 4, -4, 4, -4, -4, 2, -4] }); // hysteresis symbol
    lines.push({ points: [-40, -15, -20, -15] });
    lines.push({ points: [-40,  15, -20,  15] });
    lines.push({ points: [28, 0, 40, 0] });
    lines.push({ points: [0, -20, 0, -30] });
    lines.push({ points: [0,  20, 0,  30] });
    texts.push({ text: '74HC132', x: -16, y: -24, size: 6 });
    pins = [{x:-40,y:-15},{x:-40,y:15},{x:40,y:0},{x:0,y:-30},{x:0,y:30}];
    labelOffset = { x: 0, y: 40 };
    valueOffset = { x: 0, y: 52 };
  } else if (type === 'ic_74hc139') {
    // 74HC139 Dual 2-to-4 Decoder
    rects.push({ x: -40, y: -50, width: 80, height: 100, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
    texts.push({ text: '74HC139', x: -24, y: -42, size: 8 });
    texts.push({ text: '2:4 Dec', x: -20, y: -28, size: 6 });
    lines.push({ points: [-50,-40,-40,-40] }); texts.push({ text: '/1E', x: -38, y: -44, size: 6 });
    lines.push({ points: [-50,-20,-40,-20] }); texts.push({ text: '1A0', x: -38, y: -24, size: 6 });
    lines.push({ points: [-50,  0,-40,  0] }); texts.push({ text: '1A1', x: -38, y:  -4, size: 6 });
    const rPins139 = [['/1Y0',-45],['/1Y1',-30],['/1Y2',-15],['/1Y3',0]] as [string,number][];
    rPins139.forEach(([n,py]) => {
      lines.push({ points: [40,py,50,py] });
      texts.push({ text: n, x: 12, y: py-4, size: 6 });
    });
    lines.push({ points: [0,-50,0,-55] }); texts.push({ text: 'VCC', x: -8, y: -48, size: 6 });
    lines.push({ points: [0,50,0,55] });   texts.push({ text: 'GND', x: -8, y: 44, size: 6 });
    pins = [{x:-50,y:-40},{x:-50,y:-20},{x:-50,y:0},{x:50,y:-45},{x:50,y:-30},{x:50,y:-15},{x:50,y:0},{x:0,y:-55},{x:0,y:55}];
    labelOffset = { x: 0, y: 60 };
    valueOffset = { x: 0, y: 72 };

  } else if ([
    'ic_74hc154', 'ic_74hc42', 'ic_cd4028',
    'ic_74hc73', 'ic_74hc76', 'ic_cd4027',
    'ic_74hc174', 'ic_74hc175', 'ic_74hc273', 'ic_74hc373', 'ic_74hc574',
    'ic_74hc93', 'ic_74hc160', 'ic_74hc161', 'ic_74hc163', 'ic_74hc191', 'ic_74hc192',
    'ic_74hc166', 'ic_74hc299',
    'ic_74hc181',
    'ic_74hc280', 'ic_74hc688',
    'ic_cd4012', 'ic_cd4023'
  ].includes(type)) {
    // Logic ICs & Decoders / Registers / Counters
    const libDef = standardICLibrary.find(c => c.id === type);
    if (libDef && libDef.pins) {
      const xs = libDef.pins.map(p => p.x);
      const ys = libDef.pins.map(p => p.y);
      const maxX = Math.max(...xs.filter(x => x !== 0).map(Math.abs), 50);
      const maxY = Math.max(...ys.map(Math.abs), 40);
      const halfW = maxX - 10;
      const halfH = maxY + 10;
      const chipTitle = type.replace('ic_', '').toUpperCase();

      rects.push({ x: -halfW, y: -halfH, width: halfW * 2, height: halfH * 2, fill: '#fff', stroke: '#333', strokeWidth: 1.5 });
      texts.push({ text: chipTitle, x: -chipTitle.length * 3.5, y: -halfH + 10, size: 8 });

      libDef.pins.forEach(pin => {
        if (pin.x < 0) {
          lines.push({ points: [pin.x, pin.y, -halfW, pin.y] });
          texts.push({ text: pin.name, x: -halfW + 4, y: pin.y - 3, size: 6 });
        } else if (pin.x > 0) {
          lines.push({ points: [halfW, pin.y, pin.x, pin.y] });
          texts.push({ text: pin.name, x: halfW - (pin.name.length * 5 + 4), y: pin.y - 3, size: 6 });
        } else {
          const top = pin.y < 0;
          lines.push({ points: [0, top ? -halfH : halfH, 0, pin.y] });
          texts.push({ text: pin.name, x: -8, y: top ? -halfH + 4 : halfH - 10, size: 6 });
        }
      });
      pins = libDef.pins.map(p => ({ x: p.x, y: p.y }));
      labelOffset = { x: 0, y: halfH + 12 };
      valueOffset = { x: 0, y: halfH + 24 };
    }
  } else if (type === 'ic_adc0804') {
    // ADC0804 8-Bit A/D Converter
    rects.push({ x: -40, y: -55, width: 80, height: 110, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-50, -45, -40, -45] }, { points: [-50, -30, -40, -30] }, { points: [-50, -15, -40, -15] }, { points: [-50, 0, -40, 0] }, { points: [-50, 15, -40, 15] }, { points: [-50, 30, -40, 30] }, { points: [-50, 45, -40, 45] });
    lines.push({ points: [40, -45, 50, -45] }, { points: [40, -30, 50, -30] }, { points: [40, -15, 50, -15] }, { points: [40, 0, 50, 0] }, { points: [40, 15, 50, 15] }, { points: [40, 30, 50, 30] }, { points: [40, 45, 50, 45] }, { points: [40, 60, 50, 60] });
    lines.push({ points: [0, -65, 0, -55] }, { points: [0, 55, 0, 65] });
    texts.push({ text: 'ADC0804', x: -24, y: -4, size: 8 });
    pins = [
      { x: -50, y: -45 }, { x: -50, y: -30 }, { x: -50, y: -15 }, { x: -50, y: 0 }, { x: -50, y: 15 }, { x: -50, y: 30 }, { x: -50, y: 45 },
      { x: 50, y: -45 }, { x: 50, y: -30 }, { x: 50, y: -15 }, { x: 50, y: 0 }, { x: 50, y: 15 }, { x: 50, y: 30 }, { x: 50, y: 45 }, { x: 50, y: 60 },
      { x: 0, y: -65 }, { x: 0, y: 65 }
    ];
    labelOffset = { x: 0, y: -72 };
    valueOffset = { x: 0, y: 75 };
  } else if (type === 'ic_adc0808') {
    // ADC0808 8-Channel 8-Bit ADC
    rects.push({ x: -40, y: -55, width: 80, height: 120, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-50, -45, -40, -45] }, { points: [-50, -30, -40, -30] }, { points: [-50, -15, -40, -15] }, { points: [-50, 0, -40, 0] }, { points: [-50, 15, -40, 15] }, { points: [-50, 30, -40, 30] }, { points: [-50, 45, -40, 45] });
    lines.push({ points: [40, -50, 50, -50] }, { points: [40, -35, 50, -35] }, { points: [40, -20, 50, -20] }, { points: [40, -5, 50, -5] }, { points: [40, 10, 50, 10] }, { points: [40, 25, 50, 25] }, { points: [40, 40, 50, 40] }, { points: [40, 55, 50, 55] }, { points: [40, 70, 50, 70] });
    lines.push({ points: [0, -65, 0, -55] }, { points: [0, 65, 0, 75] });
    texts.push({ text: 'ADC0808', x: -24, y: -4, size: 8 });
    pins = [
      { x: -50, y: -45 }, { x: -50, y: -30 }, { x: -50, y: -15 }, { x: -50, y: 0 }, { x: -50, y: 15 }, { x: -50, y: 30 }, { x: -50, y: 45 },
      { x: 50, y: -50 }, { x: 50, y: -35 }, { x: 50, y: -20 }, { x: 50, y: -5 }, { x: 50, y: 10 }, { x: 50, y: 25 }, { x: 50, y: 40 }, { x: 50, y: 55 }, { x: 50, y: 70 },
      { x: 0, y: -65 }, { x: 0, y: 75 }
    ];
    labelOffset = { x: 0, y: -72 };
    valueOffset = { x: 0, y: 85 };
  } else if (type === 'ic_ads1015') {
    // ADS1015 12-Bit 4-Channel I2C ADC
    rects.push({ x: -35, y: -35, width: 70, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -30, -35, -30] }, { points: [-45, -15, -35, -15] }, { points: [-45, 0, -35, 0] }, { points: [-45, 15, -35, 15] }, { points: [-45, 30, -35, 30] });
    lines.push({ points: [35, -20, 45, -20] }, { points: [35, 0, 45, 0] }, { points: [35, 20, 45, 20] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'ADS1015', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -15 }, { x: -45, y: 0 }, { x: -45, y: 15 }, { x: -45, y: 30 },
      { x: 45, y: -20 }, { x: 45, y: 0 }, { x: 45, y: 20 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_mcp3204') {
    // MCP3204 4-Channel 12-Bit SPI ADC
    rects.push({ x: -35, y: -35, width: 70, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -30, -35, -30] }, { points: [-45, -15, -35, -15] }, { points: [-45, 0, -35, 0] }, { points: [-45, 15, -35, 15] }, { points: [-45, 30, -35, 30] });
    lines.push({ points: [35, -30, 45, -30] }, { points: [35, -10, 45, -10] }, { points: [35, 10, 45, 10] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'MCP3204', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -15 }, { x: -45, y: 0 }, { x: -45, y: 15 }, { x: -45, y: 30 },
      { x: 45, y: -30 }, { x: 45, y: -10 }, { x: 45, y: 10 }, { x: 45, y: 30 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_max127') {
    // MAX127 12-Bit I2C ADC
    rects.push({ x: -35, y: -35, width: 70, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -30, -35, -30] }, { points: [-45, -15, -35, -15] }, { points: [-45, 0, -35, 0] }, { points: [-45, 15, -35, 15] }, { points: [-45, 30, -35, 30] });
    lines.push({ points: [35, -15, 45, -15] }, { points: [35, 15, 45, 15] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'MAX127', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -15 }, { x: -45, y: 0 }, { x: -45, y: 15 }, { x: -45, y: 30 },
      { x: 45, y: -15 }, { x: 45, y: 15 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_ltc1864') {
    // LTC1864 16-Bit SPI ADC
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, -20, 40, -20] }, { points: [30, 0, 40, 0] }, { points: [30, 20, 40, 20] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'LTC1864', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: -20 }, { x: 40, y: 0 }, { x: 40, y: 20 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_mcp4822') {
    // MCP4822 Dual 12-Bit SPI DAC
    rects.push({ x: -30, y: -35, width: 60, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -30, -30, -30] }, { points: [-40, -10, -30, -10] }, { points: [-40, 10, -30, 10] }, { points: [-40, 30, -30, 30] });
    lines.push({ points: [30, -15, 40, -15] }, { points: [30, 15, 40, 15] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'MCP4822', x: -24, y: -4, size: 8 });
    pins = [
      { x: -40, y: -30 }, { x: -40, y: -10 }, { x: -40, y: 10 }, { x: -40, y: 30 },
      { x: 40, y: -15 }, { x: 40, y: 15 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_mcp4921') {
    // MCP4921 12-Bit SPI DAC
    rects.push({ x: -30, y: -35, width: 60, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -30, -30, -30] }, { points: [-40, -10, -30, -10] }, { points: [-40, 10, -30, 10] }, { points: [-40, 30, -30, 30] });
    lines.push({ points: [30, -20, 40, -20] }, { points: [30, 20, 40, 20] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'MCP4921', x: -24, y: -4, size: 8 });
    pins = [
      { x: -40, y: -30 }, { x: -40, y: -10 }, { x: -40, y: 10 }, { x: -40, y: 30 },
      { x: 40, y: -20 }, { x: 40, y: 20 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_dac0800') {
    // DAC0800 8-Bit DAC
    rects.push({ x: -35, y: -50, width: 70, height: 100, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -45, -35, -45] }, { points: [-45, -32, -35, -32] }, { points: [-45, -19, -35, -19] }, { points: [-45, -6, -35, -6] }, { points: [-45, 7, -35, 7] }, { points: [-45, 20, -35, 20] }, { points: [-45, 33, -35, 33] }, { points: [-45, 46, -35, 46] });
    lines.push({ points: [35, -30, 45, -30] }, { points: [35, -10, 45, -10] }, { points: [35, 10, 45, 10] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -55, 0, -50] }, { points: [0, 50, 0, 55] });
    texts.push({ text: 'DAC0800', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -45 }, { x: -45, y: -32 }, { x: -45, y: -19 }, { x: -45, y: -6 }, { x: -45, y: 7 }, { x: -45, y: 20 }, { x: -45, y: 33 }, { x: -45, y: 46 },
      { x: 45, y: -30 }, { x: 45, y: -10 }, { x: 45, y: 10 }, { x: 45, y: 30 },
      { x: 0, y: -55 }, { x: 0, y: 55 }
    ];
    labelOffset = { x: 0, y: -62 };
    valueOffset = { x: 0, y: 65 };
  } else if (type === 'ic_pcf8591') {
    // PCF8591 ADC/DAC I2C
    rects.push({ x: -35, y: -35, width: 70, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -30, -35, -30] }, { points: [-45, -10, -35, -10] }, { points: [-45, 10, -35, 10] }, { points: [-45, 30, -35, 30] });
    lines.push({ points: [35, -30, 45, -30] }, { points: [35, -10, 45, -10] }, { points: [35, 10, 45, 10] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'PCF8591', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -10 }, { x: -45, y: 10 }, { x: -45, y: 30 },
      { x: 45, y: -30 }, { x: 45, y: -10 }, { x: 45, y: 10 }, { x: 45, y: 30 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_max1487') {
    // MAX1487 Half-Duplex RS-485
    rects.push({ x: -30, y: -35, width: 60, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -30, -30, -30] }, { points: [-40, -10, -30, -10] }, { points: [-40, 10, -30, 10] }, { points: [-40, 30, -30, 30] });
    lines.push({ points: [30, -15, 40, -15] }, { points: [30, 15, 40, 15] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'MAX1487', x: -24, y: -4, size: 8 });
    pins = [
      { x: -40, y: -30 }, { x: -40, y: -10 }, { x: -40, y: 10 }, { x: -40, y: 30 },
      { x: 40, y: -15 }, { x: 40, y: 15 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_sn75176') {
    // SN75176 RS-485 Transceiver
    rects.push({ x: -30, y: -35, width: 60, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -30, -30, -30] }, { points: [-40, -10, -30, -10] }, { points: [-40, 10, -30, 10] }, { points: [-40, 30, -30, 30] });
    lines.push({ points: [30, -15, 40, -15] }, { points: [30, 15, 40, 15] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'SN75176', x: -24, y: -4, size: 8 });
    pins = [
      { x: -40, y: -30 }, { x: -40, y: -10 }, { x: -40, y: 10 }, { x: -40, y: 30 },
      { x: 40, y: -15 }, { x: 40, y: 15 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_max3232') {
    // MAX3232 RS-232 Transceiver
    rects.push({ x: -35, y: -50, width: 70, height: 100, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -45, -35, -45] }, { points: [-45, -30, -35, -30] }, { points: [-45, -15, -35, -15] }, { points: [-45, 0, -35, 0] }, { points: [-45, 15, -35, 15] }, { points: [-45, 30, -35, 30] }, { points: [-45, 45, -35, 45] });
    lines.push({ points: [35, -45, 45, -45] }, { points: [35, -30, 45, -30] }, { points: [35, -15, 45, -15] }, { points: [35, 0, 45, 0] }, { points: [35, 15, 45, 15] }, { points: [35, 30, 45, 30] }, { points: [35, 45, 45, 45] });
    lines.push({ points: [0, -55, 0, -50] }, { points: [0, 50, 0, 55] });
    texts.push({ text: 'MAX3232', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -45 }, { x: -45, y: -30 }, { x: -45, y: -15 }, { x: -45, y: 0 }, { x: -45, y: 15 }, { x: -45, y: 30 },
      { x: 45, y: -45 }, { x: 45, y: -30 }, { x: 45, y: -15 }, { x: 45, y: 0 }, { x: 45, y: 15 }, { x: 45, y: 30 },
      { x: 45, y: 45 }, { x: -45, y: 45 },
      { x: 0, y: -55 }, { x: 0, y: 55 }
    ];
    labelOffset = { x: 0, y: -62 };
    valueOffset = { x: 0, y: 65 };
  } else if (type === 'ic_mcp2515') {
    // MCP2515 CAN Controller SPI
    rects.push({ x: -35, y: -45, width: 70, height: 90, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -40, -35, -40] }, { points: [-45, -20, -35, -20] }, { points: [-45, 0, -35, 0] }, { points: [-45, 20, -35, 20] }, { points: [-45, 40, -35, 40] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -20, 45, -20] }, { points: [35, 10, 45, 10] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'MCP2515', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -40 }, { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 }, { x: -45, y: 40 },
      { x: 45, y: -40 }, { x: 45, y: -20 }, { x: 45, y: 10 }, { x: 45, y: 30 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_tja1050') {
    // TJA1050 High-Speed CAN Transceiver
    rects.push({ x: -30, y: -30, width: 60, height: 60, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -25, -30, -25] }, { points: [-40, 0, -30, 0] }, { points: [-40, 25, -30, 25] });
    lines.push({ points: [30, -20, 40, -20] }, { points: [30, 0, 40, 0] }, { points: [30, 20, 40, 20] });
    lines.push({ points: [0, -40, 0, -30] }, { points: [0, 30, 0, 40] });
    texts.push({ text: 'TJA1050', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -25 }, { x: -40, y: 0 }, { x: -40, y: 25 },
      { x: 40, y: -20 }, { x: 40, y: 0 }, { x: 40, y: 20 },
      { x: 0, y: -40 }, { x: 0, y: 40 }
    ];
    labelOffset = { x: 0, y: -47 };
    valueOffset = { x: 0, y: 50 };
  } else if (type === 'ic_ch340g') {
    // CH340G USB to UART Bridge
    rects.push({ x: -35, y: -45, width: 70, height: 90, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -30, -35, -30] }, { points: [-45, -10, -35, -10] }, { points: [-45, 10, -35, 10] }, { points: [-45, 30, -35, 30] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -20, 45, -20] }, { points: [35, 0, 45, 0] }, { points: [35, 20, 45, 20] }, { points: [35, 40, 45, 40] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'CH340G', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -10 }, { x: -45, y: 10 }, { x: -45, y: 30 },
      { x: 45, y: -40 }, { x: 45, y: -20 }, { x: 45, y: 0 }, { x: 45, y: 20 }, { x: 45, y: 40 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_ft232rl') {
    // FT232RL USB to Serial UART
    rects.push({ x: -35, y: -50, width: 70, height: 100, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -30, -35, -30] }, { points: [-45, -10, -35, -10] }, { points: [-45, 10, -35, 10] }, { points: [-45, 30, -35, 30] });
    lines.push({ points: [35, -45, 45, -45] }, { points: [35, -30, 45, -30] }, { points: [35, -15, 45, -15] }, { points: [35, 0, 45, 0] }, { points: [35, 15, 45, 15] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -55, 0, -50] }, { points: [0, 50, 0, 55] });
    texts.push({ text: 'FT232RL', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -10 }, { x: -45, y: 10 }, { x: -45, y: 30 },
      { x: 45, y: -45 }, { x: 45, y: -30 }, { x: 45, y: -15 }, { x: 45, y: 0 }, { x: 45, y: 15 }, { x: 45, y: 30 },
      { x: 0, y: -55 }, { x: 0, y: 55 }
    ];
    labelOffset = { x: 0, y: -62 };
    valueOffset = { x: 0, y: 65 };
  } else if (type === 'ic_cp2102') {
    // CP2102 USB to UART Bridge
    rects.push({ x: -35, y: -45, width: 70, height: 90, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -20, -35, -20] }, { points: [-45, 0, -35, 0] }, { points: [-45, 20, -35, 20] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -20, 45, -20] }, { points: [35, 0, 45, 0] }, { points: [35, 20, 45, 20] }, { points: [35, 40, 45, 40] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'CP2102', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 },
      { x: 45, y: -40 }, { x: 45, y: -20 }, { x: 45, y: 0 }, { x: 45, y: 20 }, { x: 45, y: 40 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_txb0108') {
    // TXB0108 8-Bit Level Translator
    rects.push({ x: -35, y: -60, width: 70, height: 120, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -50, -35, -50] }, { points: [-45, -35, -35, -35] }, { points: [-45, -22, -35, -22] }, { points: [-45, -9, -35, -9] }, { points: [-45, 4, -35, 4] }, { points: [-45, 17, -35, 17] }, { points: [-45, 30, -35, 30] }, { points: [-45, 43, -35, 43] }, { points: [-45, 56, -35, 56] });
    lines.push({ points: [35, -35, 45, -35] }, { points: [35, -22, 45, -22] }, { points: [35, -9, 45, -9] }, { points: [35, 4, 45, 4] }, { points: [35, 17, 45, 17] }, { points: [35, 30, 45, 30] }, { points: [35, 43, 45, 43] }, { points: [35, 56, 45, 56] });
    lines.push({ points: [-20, -65, -20, -60] }, { points: [20, -65, 20, -60] }, { points: [0, 60, 0, 65] });
    texts.push({ text: 'TXB0108', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -50 }, { x: -45, y: -35 }, { x: -45, y: -22 }, { x: -45, y: -9 }, { x: -45, y: 4 }, { x: -45, y: 17 }, { x: -45, y: 30 }, { x: -45, y: 43 }, { x: -45, y: 56 },
      { x: 45, y: -35 }, { x: 45, y: -22 }, { x: 45, y: -9 }, { x: 45, y: 4 }, { x: 45, y: 17 }, { x: 45, y: 30 }, { x: 45, y: 43 }, { x: 45, y: 56 },
      { x: -20, y: -65 }, { x: 20, y: -65 }, { x: 0, y: 65 }
    ];
    labelOffset = { x: 0, y: -72 };
    valueOffset = { x: 0, y: 75 };
  } else if (type === 'ic_pca9306') {
    // PCA9306 Dual I2C Level Translator
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, -20, 40, -20] }, { points: [30, 0, 40, 0] }, { points: [30, 20, 40, 20] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'PCA9306', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: -20 }, { x: 40, y: 0 }, { x: 40, y: 20 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_tm1637') {
    // TM1637 LED Display Driver
    rects.push({ x: -35, y: -55, width: 70, height: 140, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -20, -35, -20] }, { points: [-45, 20, -35, 20] });
    lines.push({ points: [35, -50, 45, -50] }, { points: [35, -38, 45, -38] }, { points: [35, -26, 45, -26] }, { points: [35, -14, 45, -14] }, { points: [35, -2, 45, -2] }, { points: [35, 10, 45, 10] }, { points: [35, 22, 45, 22] }, { points: [35, 34, 45, 34] }, { points: [35, 46, 45, 46] }, { points: [35, 58, 45, 58] }, { points: [35, 70, 45, 70] }, { points: [35, 82, 45, 82] });
    lines.push({ points: [0, -60, 0, -55] }, { points: [0, 85, 0, 90] });
    texts.push({ text: 'TM1637', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -20 }, { x: -45, y: 20 },
      { x: 45, y: -50 }, { x: 45, y: -38 }, { x: 45, y: -26 }, { x: 45, y: -14 }, { x: 45, y: -2 }, { x: 45, y: 10 }, { x: 45, y: 22 }, { x: 45, y: 34 }, { x: 45, y: 46 }, { x: 45, y: 58 }, { x: 45, y: 70 }, { x: 45, y: 82 },
      { x: 0, y: -60 }, { x: 0, y: 90 }
    ];
    labelOffset = { x: 0, y: -67 };
    valueOffset = { x: 0, y: 100 };
  } else if (type === 'ic_ht16k33') {
    // HT16K33 LED Driver
    rects.push({ x: -35, y: -50, width: 70, height: 110, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -30, -35, -30] }, { points: [-45, -10, -35, -10] }, { points: [-45, 10, -35, 10] }, { points: [-45, 25, -35, 25] }, { points: [-45, 40, -35, 40] });
    lines.push({ points: [35, -45, 45, -45] }, { points: [35, -30, 45, -30] }, { points: [35, -15, 45, -15] }, { points: [35, 0, 45, 0] }, { points: [35, 15, 45, 15] }, { points: [35, 30, 45, 30] }, { points: [35, 45, 45, 45] }, { points: [35, 60, 45, 60] });
    lines.push({ points: [0, -55, 0, -50] }, { points: [0, 60, 0, 65] });
    texts.push({ text: 'HT16K33', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -10 }, { x: -45, y: 10 }, { x: -45, y: 25 }, { x: -45, y: 40 },
      { x: 45, y: -45 }, { x: 45, y: -30 }, { x: 45, y: -15 }, { x: 45, y: 0 }, { x: 45, y: 15 }, { x: 45, y: 30 }, { x: 45, y: 45 }, { x: 45, y: 60 },
      { x: 0, y: -55 }, { x: 0, y: 65 }
    ];
    labelOffset = { x: 0, y: -62 };
    valueOffset = { x: 0, y: 75 };
  } else if (type === 'ic_pcf8575') {
    // PCF8575 16-Bit I2C Expander
    rects.push({ x: -35, y: -55, width: 70, height: 120, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -45, -35, -45] }, { points: [-45, -30, -35, -30] }, { points: [-45, -15, -35, -15] }, { points: [-45, 0, -35, 0] }, { points: [-45, 15, -35, 15] }, { points: [-45, 30, -35, 30] });
    lines.push({ points: [35, -50, 45, -50] }, { points: [35, -38, 45, -38] }, { points: [35, -26, 45, -26] }, { points: [35, -14, 45, -14] }, { points: [35, -2, 45, -2] }, { points: [35, 10, 45, 10] }, { points: [35, 22, 45, 22] }, { points: [35, 34, 45, 34] }, { points: [35, 46, 45, 46] }, { points: [35, 58, 45, 58] });
    lines.push({ points: [0, -60, 0, -55] }, { points: [0, 65, 0, 70] });
    texts.push({ text: 'PCF8575', x: -24, y: -4, size: 8 });
    pins = [
      { x: -45, y: -45 }, { x: -45, y: -30 }, { x: -45, y: -15 }, { x: -45, y: 0 }, { x: -45, y: 15 }, { x: -45, y: 30 },
      { x: 45, y: -50 }, { x: 45, y: -38 }, { x: 45, y: -26 }, { x: 45, y: -14 }, { x: 45, y: -2 }, { x: 45, y: 10 }, { x: 45, y: 22 }, { x: 45, y: 34 }, { x: 45, y: 46 }, { x: 45, y: 58 },
      { x: 0, y: -60 }, { x: 0, y: 70 }
    ];
    labelOffset = { x: 0, y: -67 };
    valueOffset = { x: 0, y: 80 };
  } else if (type === 'ic_mcp23017') {
    // MCP23017 16-Bit I2C Expander
    rects.push({ x: -35, y: -60, width: 70, height: 125, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -45, -35, -45] }, { points: [-45, -30, -35, -30] }, { points: [-45, -15, -35, -15] }, { points: [-45, 0, -35, 0] }, { points: [-45, 15, -35, 15] }, { points: [-45, 30, -35, 30] }, { points: [-45, 45, -35, 45] }, { points: [-45, 60, -35, 60] });
    lines.push({ points: [35, -45, 45, -45] }, { points: [35, -30, 45, -30] }, { points: [35, -15, 45, -15] }, { points: [35, 0, 45, 0] }, { points: [35, 15, 45, 15] }, { points: [35, 30, 45, 30] }, { points: [35, 45, 45, 45] }, { points: [35, 60, 45, 60] });
    lines.push({ points: [0, -65, 0, -60] }, { points: [0, 65, 0, 70] });
    texts.push({ text: 'MCP23017', x: -26, y: -4, size: 8 });
    pins = [
      { x: -45, y: -45 }, { x: -45, y: -30 }, { x: -45, y: -15 }, { x: -45, y: 0 }, { x: -45, y: 15 }, { x: -45, y: 30 }, { x: -45, y: 45 }, { x: -45, y: 60 },
      { x: 45, y: -45 }, { x: 45, y: -30 }, { x: 45, y: -15 }, { x: 45, y: 0 }, { x: 45, y: 15 }, { x: 45, y: 30 }, { x: 45, y: 45 }, { x: 45, y: 60 },
      { x: 0, y: -65 }, { x: 0, y: 70 }
    ];
    labelOffset = { x: 0, y: -72 };
    valueOffset = { x: 0, y: 80 };
  } else if (type === 'ic_mcp23008') {
    // MCP23008 8-Bit I2C Expander
    rects.push({ x: -35, y: -45, width: 70, height: 90, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -40, -35, -40] }, { points: [-45, -20, -35, -20] }, { points: [-45, 0, -35, 0] }, { points: [-45, 20, -35, 20] }, { points: [-45, 40, -35, 40] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -20, 45, -20] }, { points: [35, 0, 45, 0] }, { points: [35, 20, 45, 20] }, { points: [35, 40, 45, 40] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'MCP23008', x: -26, y: -4, size: 8 });
    pins = [
      { x: -45, y: -40 }, { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 }, { x: -45, y: 40 },
      { x: 45, y: -40 }, { x: 45, y: -20 }, { x: 45, y: 0 }, { x: 45, y: 20 }, { x: 45, y: 40 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_lm336') {
    // LM336 2.5V Voltage Reference Diode
    lines.push({ points: [0, -30, 0, -8] });
    lines.push({ points: [-12, -8, 12, -8] });
    lines.push({ points: [-12, -8, -12, -14] }, { points: [12, -8, 12, -2] });
    lines.push({ points: [-12, 8, 12, 8, 0, -8, -12, 8] });
    lines.push({ points: [0, 8, 0, 30] });
    lines.push({ points: [0, 0, 30, 0] });
    texts.push({ text: 'LM336', x: 8, y: -16, size: 7 });
    pins = [{ x: 0, y: -30 }, { x: 0, y: 30 }, { x: 30, y: 0 }];
    labelOffset = { x: -28, y: 0 };
    valueOffset = { x: -28, y: 12 };
  } else if (type === 'ic_ad584') {
    // AD584 Precision Multi-Voltage Reference
    rects.push({ x: -25, y: -30, width: 50, height: 60, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-35, -20, -25, -20] }, { points: [-35, 20, -25, 20] });
    lines.push({ points: [25, -20, 35, -20] }, { points: [25, 20, 35, 20] });
    lines.push({ points: [0, 30, 0, 35] });
    texts.push({ text: 'AD584', x: -16, y: -4, size: 8 });
    pins = [
      { x: -35, y: -20 }, { x: -35, y: 20 },
      { x: 35, y: -20 }, { x: 35, y: 20 },
      { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -38 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_ref192') {
    // REF192 Precision 2.5V Reference
    rects.push({ x: -25, y: -25, width: 50, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-35, -15, -25, -15] }, { points: [-35, 15, -25, 15] });
    lines.push({ points: [25, -15, 35, -15] }, { points: [25, 15, 35, 15] });
    lines.push({ points: [0, 25, 0, 35] });
    texts.push({ text: 'REF192', x: -18, y: -4, size: 8 });
    pins = [
      { x: -35, y: -15 }, { x: -35, y: 15 },
      { x: 35, y: -15 }, { x: 35, y: 15 },
      { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -35 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_max6126') {
    // MAX6126 Ultra-High-Precision Reference
    rects.push({ x: -25, y: -25, width: 50, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-35, -15, -25, -15] }, { points: [-35, 15, -25, 15] });
    lines.push({ points: [25, -15, 35, -15] }, { points: [25, 15, 35, 15] });
    lines.push({ points: [0, 25, 0, 35] });
    texts.push({ text: 'MAX6126', x: -22, y: -4, size: 8 });
    pins = [
      { x: -35, y: -15 }, { x: -35, y: 15 },
      { x: 35, y: -15 }, { x: 35, y: 15 },
      { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -35 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_ad736') {
    // AD736 True RMS-to-DC Converter
    rects.push({ x: -30, y: -30, width: 60, height: 60, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, -15, 40, -15] }, { points: [30, 15, 40, 15] });
    lines.push({ points: [0, -35, 0, -30] }, { points: [0, 30, 0, 35] });
    texts.push({ text: 'AD736', x: -16, y: -4, size: 8 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: -15 }, { x: 40, y: 15 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_l6203') {
    // L6203 Full Bridge Driver
    rects.push({ x: -30, y: -35, width: 60, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -25, -30, -25] }, { points: [-40, 0, -30, 0] }, { points: [-40, 25, -30, 25] });
    lines.push({ points: [30, -20, 40, -20] }, { points: [30, 0, 40, 0] }, { points: [30, 20, 40, 20] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'L6203', x: -16, y: -4, size: 8 });
    pins = [
      { x: -40, y: -25 }, { x: -40, y: 0 }, { x: -40, y: 25 },
      { x: 40, y: -20 }, { x: 40, y: 0 }, { x: 40, y: 20 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_uln2803') {
    // ULN2803 Darlington Driver
    rects.push({ x: -35, y: -50, width: 70, height: 100, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -45, -35, -45] }, { points: [-45, -32, -35, -32] }, { points: [-45, -19, -35, -19] }, { points: [-45, -6, -35, -6] }, { points: [-45, 7, -35, 7] }, { points: [-45, 20, -35, 20] }, { points: [-45, 33, -35, 33] }, { points: [-45, 46, -35, 46] });
    lines.push({ points: [35, -45, 45, -45] }, { points: [35, -32, 45, -32] }, { points: [35, -19, 45, -19] }, { points: [35, -6, 45, -6] }, { points: [35, 7, 45, 7] }, { points: [35, 20, 45, 20] }, { points: [35, 33, 45, 33] }, { points: [35, 46, 45, 46] });
    lines.push({ points: [0, -55, 0, -50] }, { points: [0, 50, 0, 55] });
    texts.push({ text: 'ULN2803', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -45 }, { x: -45, y: -32 }, { x: -45, y: -19 }, { x: -45, y: -6 }, { x: -45, y: 7 }, { x: -45, y: 20 }, { x: -45, y: 33 }, { x: -45, y: 46 },
      { x: 45, y: -45 }, { x: 45, y: -32 }, { x: 45, y: -19 }, { x: 45, y: -6 }, { x: 45, y: 7 }, { x: 45, y: 20 }, { x: 45, y: 33 }, { x: 45, y: 46 },
      { x: 0, y: -55 }, { x: 0, y: 55 }
    ];
    labelOffset = { x: 0, y: -62 };
    valueOffset = { x: 0, y: 65 };
  } else if (type === 'ic_bts7960') {
    // BTS7960 Motor Driver
    rects.push({ x: -30, y: -35, width: 60, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -25, -30, -25] }, { points: [-40, 0, -30, 0] }, { points: [-40, 25, -30, 25] });
    lines.push({ points: [30, 0, 40, 0] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'BTS7960', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -25 }, { x: -40, y: 0 }, { x: -40, y: 25 },
      { x: 40, y: 0 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_a4988') {
    // A4988 Stepper Driver
    rects.push({ x: -35, y: -45, width: 70, height: 90, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -40, -35, -40] }, { points: [-45, -20, -35, -20] }, { points: [-45, 0, -35, 0] }, { points: [-45, 20, -35, 20] }, { points: [-45, 40, -35, 40] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -20, 45, -20] }, { points: [35, 10, 45, 10] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'A4988', x: -16, y: -4, size: 8 });
    pins = [
      { x: -45, y: -40 }, { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 }, { x: -45, y: 40 },
      { x: 45, y: -40 }, { x: 45, y: -20 }, { x: 45, y: 10 }, { x: 45, y: 30 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_drv8825') {
    // DRV8825 Stepper Driver
    rects.push({ x: -35, y: -45, width: 70, height: 90, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -40, -35, -40] }, { points: [-45, -20, -35, -20] }, { points: [-45, 0, -35, 0] }, { points: [-45, 20, -35, 20] }, { points: [-45, 40, -35, 40] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -20, 45, -20] }, { points: [35, 10, 45, 10] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'DRV8825', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -40 }, { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 }, { x: -45, y: 40 },
      { x: 45, y: -40 }, { x: 45, y: -20 }, { x: 45, y: 10 }, { x: 45, y: 30 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_drv8833') {
    // DRV8833 Dual H-Bridge
    rects.push({ x: -35, y: -45, width: 70, height: 95, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -35, -35, -35] }, { points: [-45, -15, -35, -15] }, { points: [-45, 10, -35, 10] }, { points: [-45, 30, -35, 30] }, { points: [-45, 50, -35, 50] });
    lines.push({ points: [35, -35, 45, -35] }, { points: [35, -15, 45, -15] }, { points: [35, 10, 45, 10] }, { points: [35, 30, 45, 30] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 50, 0, 55] });
    texts.push({ text: 'DRV8833', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -35 }, { x: -45, y: -15 }, { x: -45, y: 10 }, { x: -45, y: 30 },
      { x: 45, y: -35 }, { x: 45, y: -15 }, { x: 45, y: 10 }, { x: 45, y: 30 },
      { x: -45, y: 50 },
      { x: 0, y: -50 }, { x: 0, y: 55 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 65 };
  } else if (type === 'ic_tb6612fng') {
    // TB6612FNG Dual DC Motor Driver
    rects.push({ x: -35, y: -55, width: 70, height: 110, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -45, -35, -45] }, { points: [-45, -30, -35, -30] }, { points: [-45, -15, -35, -15] }, { points: [-45, 5, -35, 5] }, { points: [-45, 20, -35, 20] }, { points: [-45, 35, -35, 35] }, { points: [-45, 50, -35, 50] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -20, 45, -20] }, { points: [35, 15, 45, 15] }, { points: [35, 35, 45, 35] });
    lines.push({ points: [-20, -60, -20, -55] }, { points: [20, -60, 20, -55] }, { points: [0, 55, 0, 60] });
    texts.push({ text: 'TB6612', x: -20, y: -4, size: 8 });
    pins = [
      { x: -45, y: -45 }, { x: -45, y: -30 }, { x: -45, y: -15 }, { x: -45, y: 5 }, { x: -45, y: 20 }, { x: -45, y: 35 }, { x: -45, y: 50 },
      { x: 45, y: -40 }, { x: 45, y: -20 }, { x: 45, y: 15 }, { x: 45, y: 35 },
      { x: -20, y: -60 }, { x: 20, y: -60 }, { x: 0, y: 60 }
    ];
    labelOffset = { x: 0, y: -67 };
    valueOffset = { x: 0, y: 70 };
  } else if (type === 'ic_max31855') {
    // MAX31855 Thermocouple Converter
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -15, -30, -15] }, { points: [-40, 15, -30, 15] });
    lines.push({ points: [30, -20, 40, -20] }, { points: [30, 0, 40, 0] }, { points: [30, 20, 40, 20] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'MAX31855', x: -24, y: -4, size: 7 });
    pins = [
      { x: -40, y: -15 }, { x: -40, y: 15 },
      { x: 40, y: -20 }, { x: 40, y: 0 }, { x: 40, y: 20 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_dht11') {
    // DHT11 Humidity/Temp Sensor
    rects.push({ x: -25, y: -25, width: 50, height: 50, fill: '#1f6feb', stroke: strokeColor });
    lines.push({ points: [25, 0, 35, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'DHT11', x: -16, y: -4, size: 8 });
    pins = [{ x: 35, y: 0 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_dht22') {
    // DHT22 Humidity/Temp Sensor
    rects.push({ x: -25, y: -25, width: 50, height: 50, fill: '#238636', stroke: strokeColor });
    lines.push({ points: [25, 0, 35, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'DHT22', x: -16, y: -4, size: 8 });
    pins = [{ x: 35, y: 0 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_bme280') {
    // BME280 Environmental Sensor
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, 0, 40, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'BME280', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: 0 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_bme680') {
    // BME680 Environmental Sensor
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, 0, 40, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'BME680', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: 0 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_hcsr04') {
    // HC-SR04 Ultrasonic Sensor
    rects.push({ x: -35, y: -25, width: 70, height: 50, fill: '#161b22', stroke: strokeColor });
    circles.push({ x: -16, y: 0, r: 10, fill: '#21262d', stroke: strokeColor });
    circles.push({ x: 16, y: 0, r: 10, fill: '#21262d', stroke: strokeColor });
    lines.push({ points: [-25, -35, -25, -25] }, { points: [-25, 25, -25, 35] }, { points: [25, 25, 25, 35] }, { points: [25, -35, 25, -25] });
    texts.push({ text: 'HC-SR04', x: -18, y: -20, size: 6 });
    pins = [{ x: -25, y: -35 }, { x: -25, y: 35 }, { x: 25, y: 35 }, { x: 25, y: -35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_pir_hc_sr501') {
    // PIR Motion Sensor
    circles.push({ x: 0, y: 0, r: 22, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [22, 0, 30, 0] });
    lines.push({ points: [0, -30, 0, -22] }, { points: [0, 22, 0, 30] });
    texts.push({ text: 'PIR', x: -8, y: -4, size: 8 });
    pins = [{ x: 30, y: 0 }, { x: 0, y: -30 }, { x: 0, y: 30 }];
    labelOffset = { x: 0, y: -37 };
    valueOffset = { x: 0, y: 40 };
  } else if (type === 'sensor_mq2') {
    // MQ-2 Gas Sensor
    circles.push({ x: 0, y: 0, r: 24, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [24, -15, 35, -15] }, { points: [24, 15, 35, 15] });
    lines.push({ points: [0, -35, 0, -24] }, { points: [0, 24, 0, 35] });
    texts.push({ text: 'MQ-2', x: -12, y: -4, size: 8 });
    pins = [{ x: 35, y: -15 }, { x: 35, y: 15 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_mq3') {
    // MQ-3 Gas Sensor
    circles.push({ x: 0, y: 0, r: 24, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [24, -15, 35, -15] }, { points: [24, 15, 35, 15] });
    lines.push({ points: [0, -35, 0, -24] }, { points: [0, 24, 0, 35] });
    texts.push({ text: 'MQ-3', x: -12, y: -4, size: 8 });
    pins = [{ x: 35, y: -15 }, { x: 35, y: 15 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_mq7') {
    // MQ-7 Gas Sensor
    circles.push({ x: 0, y: 0, r: 24, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [24, -15, 35, -15] }, { points: [24, 15, 35, 15] });
    lines.push({ points: [0, -35, 0, -24] }, { points: [0, 24, 0, 35] });
    texts.push({ text: 'MQ-7', x: -12, y: -4, size: 8 });
    pins = [{ x: 35, y: -15 }, { x: 35, y: 15 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_tsl2561') {
    // TSL2561 Light Sensor
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, 0, 40, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'TSL2561', x: -22, y: -4, size: 7 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: 0 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_max30102') {
    // MAX30102 Pulse Oximeter
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -15, -30, -15] }, { points: [-40, 15, -30, 15] });
    lines.push({ points: [30, 0, 40, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'MAX30102', x: -24, y: -4, size: 7 });
    pins = [
      { x: -40, y: -15 }, { x: -40, y: 15 },
      { x: 40, y: 0 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_adxl345') {
    // ADXL345 Accelerometer
    rects.push({ x: -30, y: -35, width: 60, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -30, -30, -30] }, { points: [-40, -10, -30, -10] }, { points: [-40, 10, -30, 10] }, { points: [-40, 30, -30, 30] });
    lines.push({ points: [30, -15, 40, -15] }, { points: [30, 15, 40, 15] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'ADXL345', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -30 }, { x: -40, y: -10 }, { x: -40, y: 10 }, { x: -40, y: 30 },
      { x: 40, y: -15 }, { x: 40, y: 15 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'sensor_tcs34725') {
    // TCS34725 Color Sensor
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, 0, 40, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'TCS34725', x: -24, y: -4, size: 7 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: 0 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_mlx90614') {
    // MLX90614 IR Thermometer
    rects.push({ x: -25, y: -25, width: 50, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-35, 0, -25, 0] }, { points: [25, 0, 35, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'MLX90614', x: -24, y: -4, size: 7 });
    pins = [{ x: -35, y: 0 }, { x: 35, y: 0 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_vl53l0x') {
    // VL53L0X Laser ToF
    rects.push({ x: -30, y: -25, width: 60, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -20, -30, -20] }, { points: [-40, 0, -30, 0] }, { points: [-40, 20, -30, 20] });
    lines.push({ points: [30, 0, 40, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'VL53L0X', x: -22, y: -4, size: 7 });
    pins = [
      { x: -40, y: -20 }, { x: -40, y: 0 }, { x: -40, y: 20 },
      { x: 40, y: 0 },
      { x: 0, y: -35 }, { x: 0, y: 35 }
    ];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_soil_moisture') {
    // Soil Moisture Sensor
    rects.push({ x: -20, y: -20, width: 40, height: 40, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [20, 0, 30, 0] });
    lines.push({ points: [0, -30, 0, -20] }, { points: [0, 20, 0, 30] });
    texts.push({ text: 'SOIL', x: -12, y: -4, size: 8 });
    pins = [{ x: 30, y: 0 }, { x: 0, y: -30 }, { x: 0, y: 30 }];
    labelOffset = { x: 0, y: -37 };
    valueOffset = { x: 0, y: 40 };
  } else if (type === 'sensor_ky038') {
    // KY-038 Sound Sensor
    rects.push({ x: -25, y: -25, width: 50, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [25, -15, 35, -15] }, { points: [25, 15, 35, 15] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'KY-038', x: -16, y: -4, size: 8 });
    pins = [{ x: 35, y: -15 }, { x: 35, y: 15 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'sensor_reed_switch') {
    // Reed Magnetic Switch
    lines.push({ points: [-30, 0, -10, 0] }, { points: [10, 0, 30, 0] });
    lines.push({ points: [-10, 0, 6, -8] });
    rects.push({ x: -18, y: -12, width: 36, height: 24, stroke: strokeColor });
    texts.push({ text: 'REED', x: -12, y: 14, size: 7 });
    pins = [{ x: -30, y: 0 }, { x: 30, y: 0 }];
    labelOffset = { x: 0, y: -18 };
    valueOffset = { x: 0, y: 22 };
  } else if (type === 'sensor_piezo_buzzer') {
    // Piezoelectric Buzzer
    circles.push({ x: 0, y: 0, r: 20, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [0, -30, 0, -20] }, { points: [0, 20, 0, 30] });
    texts.push({ text: 'BUZZ', x: -12, y: -4, size: 8 });
    pins = [{ x: 0, y: -30 }, { x: 0, y: 30 }];
    labelOffset = { x: 26, y: 0 };
    valueOffset = { x: 26, y: 12 };
  } else if (type === 'sensor_rotary_encoder') {
    // Rotary Quadrature Encoder
    rects.push({ x: -25, y: -35, width: 50, height: 70, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [25, -30, 35, -30] }, { points: [25, -10, 35, -10] }, { points: [25, 10, 35, 10] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: 'ENCODER', x: -22, y: -4, size: 7 });
    pins = [
      { x: 35, y: -30 }, { x: 35, y: -10 }, { x: 35, y: 10 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_tc4420') {
    // TC4420 6A Driver
    rects.push({ x: -25, y: -25, width: 50, height: 50, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-35, 0, -25, 0] }, { points: [25, 0, 35, 0] });
    lines.push({ points: [0, -35, 0, -25] }, { points: [0, 25, 0, 35] });
    texts.push({ text: 'TC4420', x: -18, y: -4, size: 8 });
    pins = [{ x: -35, y: 0 }, { x: 35, y: 0 }, { x: 0, y: -35 }, { x: 0, y: 35 }];
    labelOffset = { x: 0, y: -42 };
    valueOffset = { x: 0, y: 45 };
  } else if (type === 'ic_tc4427') {
    // TC4427 Dual 1.5A Driver
    rects.push({ x: -25, y: -30, width: 50, height: 60, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-35, -15, -25, -15] }, { points: [-35, 15, -25, 15] });
    lines.push({ points: [25, -15, 35, -15] }, { points: [25, 15, 35, 15] });
    lines.push({ points: [0, -40, 0, -30] }, { points: [0, 30, 0, 40] });
    texts.push({ text: 'TC4427', x: -18, y: -4, size: 8 });
    pins = [
      { x: -35, y: -15 }, { x: -35, y: 15 },
      { x: 35, y: -15 }, { x: 35, y: 15 },
      { x: 0, y: -40 }, { x: 0, y: 40 }
    ];
    labelOffset = { x: 0, y: -47 };
    valueOffset = { x: 0, y: 50 };
  } else if (type === 'ic_cd4049' || type === 'ic_cd4050') {
    // Hex Inverter / Buffer
    rects.push({ x: -30, y: -45, width: 60, height: 95, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -35, -30, -35] }, { points: [-40, -20, -30, -20] }, { points: [-40, -5, -30, -5] }, { points: [-40, 10, -30, 10] }, { points: [-40, 25, -30, 25] }, { points: [-40, 40, -30, 40] });
    lines.push({ points: [30, -35, 40, -35] }, { points: [30, -20, 40, -20] }, { points: [30, -5, 40, -5] }, { points: [30, 10, 40, 10] }, { points: [30, 25, 40, 25] }, { points: [30, 40, 40, 40] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -35 }, { x: 40, y: -35 },
      { x: -40, y: -20 }, { x: 40, y: -20 },
      { x: -40, y: -5 }, { x: 40, y: -5 },
      { x: -40, y: 10 }, { x: 40, y: 10 },
      { x: -40, y: 25 }, { x: 40, y: 25 },
      { x: -40, y: 40 }, { x: 40, y: 40 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_cd4052') {
    // CD4052 Dual 4:1 Analog Mux
    rects.push({ x: -35, y: -50, width: 70, height: 115, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -40, -35, -40] }, { points: [-45, -20, -35, -20] }, { points: [-45, 0, -35, 0] }, { points: [-45, 20, -35, 20] }, { points: [-45, 40, -35, 40] });
    lines.push({ points: [35, -45, 45, -45] }, { points: [35, -30, 45, -30] }, { points: [35, -15, 45, -15] }, { points: [35, 0, 45, 0] }, { points: [35, 15, 45, 15] }, { points: [35, 30, 45, 30] }, { points: [35, 45, 45, 45] }, { points: [35, 60, 45, 60] });
    lines.push({ points: [0, -55, 0, -50] }, { points: [0, 60, 0, 65] });
    texts.push({ text: 'CD4052', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -40 }, { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 }, { x: -45, y: 40 },
      { x: 45, y: -45 }, { x: 45, y: -30 }, { x: 45, y: -15 }, { x: 45, y: 0 }, { x: 45, y: 15 }, { x: 45, y: 30 }, { x: 45, y: 45 }, { x: 45, y: 60 },
      { x: 0, y: -55 }, { x: 0, y: 65 }
    ];
    labelOffset = { x: 0, y: -62 };
    valueOffset = { x: 0, y: 75 };
  } else if (type === 'ic_cd4053') {
    // CD4053 Triple 2:1 Analog Mux
    rects.push({ x: -35, y: -45, width: 70, height: 95, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-45, -40, -35, -40] }, { points: [-45, -20, -35, -20] }, { points: [-45, 0, -35, 0] }, { points: [-45, 20, -35, 20] });
    lines.push({ points: [35, -40, 45, -40] }, { points: [35, -25, 45, -25] }, { points: [35, -10, 45, -10] }, { points: [35, 10, 45, 10] }, { points: [35, 25, 45, 25] }, { points: [35, 40, 45, 40] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'CD4053', x: -22, y: -4, size: 8 });
    pins = [
      { x: -45, y: -40 }, { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 },
      { x: 45, y: -40 }, { x: 45, y: -25 }, { x: 45, y: -10 }, { x: 45, y: 10 }, { x: 45, y: 25 }, { x: 45, y: 40 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'ic_cd4070' || type === 'ic_cd4071' || type === 'ic_cd4077' || type === 'ic_cd4081' || type === 'ic_cd4093') {
    // Dual/Quad 2-Input CMOS Gates
    rects.push({ x: -30, y: -35, width: 60, height: 75, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -30, -30, -30] }, { points: [-40, -10, -30, -10] }, { points: [30, -20, 40, -20] });
    lines.push({ points: [-40, 10, -30, 10] }, { points: [-40, 30, -30, 30] }, { points: [30, 20, 40, 20] });
    lines.push({ points: [0, -45, 0, -35] }, { points: [0, 35, 0, 45] });
    texts.push({ text: type.replace('ic_', '').toUpperCase(), x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -30 }, { x: -40, y: -10 }, { x: 40, y: -20 },
      { x: -40, y: 10 }, { x: -40, y: 30 }, { x: 40, y: 20 },
      { x: 0, y: -45 }, { x: 0, y: 45 }
    ];
    labelOffset = { x: 0, y: -52 };
    valueOffset = { x: 0, y: 55 };
  } else if (type === 'ic_cd4073') {
    // Triple 3-Input AND Gate
    rects.push({ x: -30, y: -45, width: 60, height: 95, fill: '#161b22', stroke: strokeColor });
    lines.push({ points: [-40, -35, -30, -35] }, { points: [-40, -20, -30, -20] }, { points: [-40, -5, -30, -5] }, { points: [30, -20, 40, -20] });
    lines.push({ points: [-40, 10, -30, 10] }, { points: [-40, 25, -30, 25] }, { points: [-40, 40, -30, 40] }, { points: [30, 25, 40, 25] });
    lines.push({ points: [0, -50, 0, -45] }, { points: [0, 45, 0, 50] });
    texts.push({ text: 'CD4073', x: -22, y: -4, size: 8 });
    pins = [
      { x: -40, y: -35 }, { x: -40, y: -20 }, { x: -40, y: -5 }, { x: 40, y: -20 },
      { x: -40, y: 10 }, { x: -40, y: 25 }, { x: -40, y: 40 }, { x: 40, y: 25 },
      { x: 0, y: -50 }, { x: 0, y: 50 }
    ];
    labelOffset = { x: 0, y: -57 };
    valueOffset = { x: 0, y: 60 };
  } else if (type === 'diode_1n4007' || type === 'diode_1n5408') {
    // Power Rectifier Diode
    lines.push({ points: [-30, 0, -10, 0] });
    lines.push({ points: [-10, -10, -10, 10, 10, 0, -10, -10] });
    lines.push({ points: [10, -10, 10, 10] });
    lines.push({ points: [10, 0, 30, 0] });
    texts.push({ text: type.replace('diode_', '').toUpperCase(), x: -16, y: -16, size: 7 });
    pins = [{ x: -30, y: 0 }, { x: 30, y: 0 }];
    labelOffset = { x: 0, y: -18 };
    valueOffset = { x: 0, y: 20 };
  } else if (type === 'diode_1n5819' || type === 'diode_1n5822') {
    // Schottky Barrier Diode
    lines.push({ points: [-30, 0, -10, 0] });
    lines.push({ points: [-10, -10, -10, 10, 10, 0, -10, -10] });
    lines.push({ points: [10, -10, 10, 10] });
    lines.push({ points: [10, -10, 6, -10] }, { points: [10, 10, 14, 10] });
    lines.push({ points: [10, 0, 30, 0] });
    texts.push({ text: type.replace('diode_', '').toUpperCase(), x: -16, y: -16, size: 7 });
    pins = [{ x: -30, y: 0 }, { x: 30, y: 0 }];
    labelOffset = { x: 0, y: -18 };
    valueOffset = { x: 0, y: 20 };
  } else if (
    type === 'diode_zener_1n4733a' ||
    type === 'diode_zener_1n4742a' ||
    type === 'diode_bzx55c5v1' ||
    type === 'diode_bzx55c3v3' ||
    type === 'diode_bzx55c4v7' ||
    type === 'diode_bzx55c6v8' ||
    type === 'diode_bzx55c9v1' ||
    type === 'diode_bzx55c12'
  ) {
    // Zener Diodes
    lines.push({ points: [-30, 0, -10, 0] });
    lines.push({ points: [-10, -10, -10, 10, 10, 0, -10, -10] });
    lines.push({ points: [10, -10, 10, 10] });
    lines.push({ points: [10, -10, 6, -14] }, { points: [10, 10, 14, 6] });
    lines.push({ points: [10, 0, 30, 0] });
    texts.push({ text: type.replace('diode_zener_', '').replace('diode_', '').toUpperCase(), x: -18, y: -18, size: 6 });
    pins = [{ x: -30, y: 0 }, { x: 30, y: 0 }];
    labelOffset = { x: 0, y: -20 };
    valueOffset = { x: 0, y: 20 };
  } else if (type === 'transistor_2n2222a' || type === 'transistor_2n3904' || type === 'transistor_bc547' || type === 'transistor_bd139' || type === 'transistor_2n3055' || type === 'transistor_tip31c' || type === 'transistor_tip122') {
    // NPN BJTs & Darlington
    lines.push({ points: [10, -15, 10, 15] }); // Base bar
    lines.push({ points: [-30, 0, 10, 0] }); // Base lead
    lines.push({ points: [10, -10, 20, -18] }, { points: [20, -18, 20, -30] }); // Collector
    lines.push({ points: [10, 10, 20, 18] }, { points: [20, 18, 20, 30] }); // Emitter
    lines.push({ points: [16, 14, 20, 18, 17, 20] }); // NPN Arrow
    texts.push({ text: type.replace('transistor_', '').toUpperCase(), x: -15, y: -22, size: 7 });
    pins = [{ x: -30, y: 0 }, { x: 20, y: -30 }, { x: 20, y: 30 }];
    labelOffset = { x: 32, y: 0 };
    valueOffset = { x: 32, y: 12 };
  } else if (type === 'transistor_2n2907a' || type === 'transistor_2n3906' || type === 'transistor_bc557' || type === 'transistor_bd140' || type === 'transistor_tip32c' || type === 'transistor_tip127') {
    // PNP BJTs & Darlington
    lines.push({ points: [10, -15, 10, 15] }); // Base bar
    lines.push({ points: [-30, 0, 10, 0] }); // Base lead
    lines.push({ points: [10, -10, 20, -18] }, { points: [20, -18, 20, -30] }); // Collector
    lines.push({ points: [10, 10, 20, 18] }, { points: [20, 18, 20, 30] }); // Emitter
    lines.push({ points: [14, 13, 10, 10, 11, 16] }); // PNP Arrow (inward)
    texts.push({ text: type.replace('transistor_', '').toUpperCase(), x: -15, y: -22, size: 7 });
    pins = [{ x: -30, y: 0 }, { x: 20, y: -30 }, { x: 20, y: 30 }];
    labelOffset = { x: 32, y: 0 };
    valueOffset = { x: 32, y: 12 };

  }
  else if (type === 'ic_attiny85') {
    rects.push({ x: -40, y: -40, width: 80, height: 80 });
    circles.push({ x: 0, y: -40, r: 4, stroke: '#64748b' });
    const yOffsets = [-30, -10, 10, 30];
    yOffsets.forEach(y => {
      lines.push({ points: [-50, y, -40, y] });
      lines.push({ points: [40, y, 50, y] });
    });
    pins = [
      { x: -50, y: -30 }, { x: -50, y: -10 }, { x: -50, y: 10 }, { x: -50, y: 30 },
      { x: 50, y: 30 }, { x: 50, y: 10 }, { x: 50, y: -10 }, { x: 50, y: -30 },
    ];
    texts.push({ text: 'ATTINY85', x: 0, y: 0, size: 9 });
  } else if (type === 'ic_pic16f84a') {
    rects.push({ x: -45, y: -50, width: 90, height: 100 });
    circles.push({ x: 0, y: -50, r: 4, stroke: '#64748b' });
    const yOffsets = [-40, -30, -20, -10, 0, 10, 20, 30, 40];
    yOffsets.forEach(y => {
      lines.push({ points: [-55, y, -45, y] });
      lines.push({ points: [45, y, 55, y] });
    });
    pins = [
      { x: -55, y: -40 }, { x: -55, y: -30 }, { x: -55, y: -20 }, { x: -55, y: -10 }, { x: -55, y: 0 },
      { x: -55, y: 10 }, { x: -55, y: 20 }, { x: -55, y: 30 }, { x: -55, y: 40 },
      { x: 55, y: 40 }, { x: 55, y: 30 }, { x: 55, y: 20 }, { x: 55, y: 10 }, { x: 55, y: 0 },
      { x: 55, y: -10 }, { x: 55, y: -20 }, { x: 55, y: -30 }, { x: 55, y: -40 },
    ];
    texts.push({ text: 'PIC16F84A', x: 0, y: 0, size: 8 });
  } else if (type === 'ic_pic16f877a' || type === 'ic_stm32f103c8t6') {
    const title = type === 'ic_pic16f877a' ? 'PIC16F877A' : 'STM32F103';
    rects.push({ x: -50, y: -60, width: 100, height: 120 });
    circles.push({ x: 0, y: -60, r: 4, stroke: '#64748b' });
    const yOffsets = [-50, -35, -20, -5, 10, 25, 40, 55];
    yOffsets.forEach(y => {
      lines.push({ points: [-60, y, -50, y] });
      lines.push({ points: [50, y, 60, y] });
    });
    pins = [
      { x: -60, y: -50 }, { x: -60, y: -35 }, { x: -60, y: -20 }, { x: -60, y: -5 },
      { x: -60, y: 10 }, { x: -60, y: 25 }, { x: -60, y: 40 }, { x: -60, y: 55 },
      { x: 60, y: 55 }, { x: 60, y: 40 }, { x: 60, y: 25 }, { x: 60, y: 10 },
      { x: 60, y: -5 }, { x: 60, y: -20 }, { x: 60, y: -35 }, { x: 60, y: -50 },
    ];
    texts.push({ text: title, x: 0, y: 0, size: 8 });
  } else if (type === 'ic_esp32_wroom' || type === 'ic_raspberry_pi_pico') {
    const title = type === 'ic_esp32_wroom' ? 'ESP32-WROOM' : 'RPI PICO';
    rects.push({ x: -55, y: -60, width: 110, height: 120 });
    rects.push({ x: -45, y: -50, width: 90, height: 35, stroke: '#64748b' }); // Shield / Ant
    const yOffsets = [-50, -35, -20, -5, 10, 25, 40, 55];
    yOffsets.forEach(y => {
      lines.push({ points: [-65, y, -55, y] });
      lines.push({ points: [55, y, 65, y] });
    });
    pins = [
      { x: -65, y: -50 }, { x: -65, y: -35 }, { x: -65, y: -20 }, { x: -65, y: -5 },
      { x: -65, y: 10 }, { x: -65, y: 25 }, { x: -65, y: 40 }, { x: -65, y: 55 },
      { x: 65, y: 55 }, { x: 65, y: 40 }, { x: 65, y: 25 }, { x: 65, y: 10 },
      { x: 65, y: -5 }, { x: 65, y: -20 }, { x: 65, y: -35 }, { x: 65, y: -50 },
    ];
    texts.push({ text: title, x: 0, y: 15, size: 8 });
  } else if (type === 'optocoupler_6n137') {
    rects.push({ x: -35, y: -35, width: 70, height: 70 });
    lines.push({ points: [0, -30, 0, 30] }); // Barrier
    // Input LED
    lines.push({ points: [-45, -20, -20, -20] }, { points: [-45, 0, -20, 0] });
    paths.push({ data: 'M -25 -25 L -15 -20 L -25 -15 Z', fill: '#3b82f6' });
    lines.push({ points: [-15, -25, -15, -15] });
    [-30, -10, 10, 30].forEach(y => {
      lines.push({ points: [-45, y, -35, y] });
      lines.push({ points: [35, y, 45, y] });
    });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -10 }, { x: -45, y: 10 }, { x: -45, y: 30 },
      { x: 45, y: 30 }, { x: 45, y: 10 }, { x: 45, y: -10 }, { x: 45, y: -30 },
    ];
    texts.push({ text: '6N137', x: 15, y: 0, size: 8 });
  } else if (type === 'optocoupler_moc3021' || type === 'optocoupler_moc3041' || type === 'optocoupler_4n25') {
    rects.push({ x: -35, y: -35, width: 70, height: 70 });
    lines.push({ points: [0, -30, 0, 30] }); // Barrier
    // Input LED
    lines.push({ points: [-45, -20, -20, -20] }, { points: [-45, 0, -20, 0] });
    paths.push({ data: 'M -25 -25 L -15 -20 L -25 -15 Z', fill: '#3b82f6' });
    lines.push({ points: [-15, -25, -15, -15] });
    [-20, 0, 20].forEach(y => {
      lines.push({ points: [-45, y, -35, y] });
      lines.push({ points: [35, y, 45, y] });
    });
    pins = [
      { x: -45, y: -20 }, { x: -45, y: 0 }, { x: -45, y: 20 },
      { x: 45, y: 20 }, { x: 45, y: 0 }, { x: 45, y: -20 },
    ];
    const lbl = type === 'optocoupler_4n25' ? '4N25' : (type === 'optocoupler_moc3021' ? 'MOC3021' : 'MOC3041');
    texts.push({ text: lbl, x: 15, y: 0, size: 7 });
  } else if (type === 'display_ili9341') {
    rects.push({ x: -40, y: -50, width: 80, height: 100 });
    rects.push({ x: -20, y: -45, width: 55, height: 90, stroke: '#38bdf8' }); // Screen area
    [-40, -30, -20, -10, 0, 10, 20, 30, 40].forEach(y => lines.push({ points: [-50, y, -40, y] }));
    pins = [
      { x: -50, y: -40 }, { x: -50, y: -30 }, { x: -50, y: -20 }, { x: -50, y: -10 },
      { x: -50, y: 0 }, { x: -50, y: 10 }, { x: -50, y: 20 }, { x: -50, y: 30 }, { x: -50, y: 40 },
    ];
    texts.push({ text: 'ILI9341', x: 8, y: 0, size: 8 });
  } else if (type === 'display_st7789') {
    rects.push({ x: -35, y: -40, width: 70, height: 80 });
    rects.push({ x: -15, y: -35, width: 45, height: 70, stroke: '#38bdf8' });
    [-30, -20, -10, 0, 10, 20, 30].forEach(y => lines.push({ points: [-45, y, -35, y] }));
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -20 }, { x: -45, y: -10 }, { x: -45, y: 0 },
      { x: -45, y: 10 }, { x: -45, y: 20 }, { x: -45, y: 30 },
    ];
    texts.push({ text: 'ST7789', x: 8, y: 0, size: 8 });
  } else if (type === 'display_ssd1306') {
    rects.push({ x: -30, y: -25, width: 60, height: 50 });
    rects.push({ x: -10, y: -20, width: 35, height: 40, stroke: '#e2e8f0' });
    [-15, -5, 5, 15].forEach(y => lines.push({ points: [-40, y, -30, y] }));
    pins = [
      { x: -40, y: -15 }, { x: -40, y: -5 }, { x: -40, y: 5 }, { x: -40, y: 15 },
    ];
    texts.push({ text: 'SSD1306', x: 7, y: 0, size: 7 });
  } else if (type === 'display_nokia5110') {
    rects.push({ x: -40, y: -45, width: 80, height: 90 });
    rects.push({ x: -20, y: -40, width: 55, height: 80, stroke: '#4ade80' });
    [-35, -25, -15, -5, 5, 15, 25, 35].forEach(y => lines.push({ points: [-50, y, -40, y] }));
    pins = [
      { x: -50, y: -35 }, { x: -50, y: -25 }, { x: -50, y: -15 }, { x: -50, y: -5 },
      { x: -50, y: 5 }, { x: -50, y: 15 }, { x: -50, y: 25 }, { x: -50, y: 35 },
    ];
    texts.push({ text: 'NOKIA 5110', x: 8, y: 0, size: 7 });
  } else if (type === 'display_lcd1602_i2c') {
    rects.push({ x: -50, y: -20, width: 100, height: 40 });
    rects.push({ x: -30, y: -14, width: 74, height: 28, stroke: '#22c55e' });
    [-15, -5, 5, 15].forEach(y => lines.push({ points: [-60, y, -50, y] }));
    pins = [
      { x: -60, y: -15 }, { x: -60, y: -5 }, { x: -60, y: 5 }, { x: -60, y: 15 },
    ];
    texts.push({ text: 'LCD 1602 I2C', x: 5, y: 0, size: 8 });
  } else if (type === 'display_lcd2004_i2c') {
    rects.push({ x: -55, y: -25, width: 110, height: 50 });
    rects.push({ x: -35, y: -19, width: 84, height: 38, stroke: '#22c55e' });
    [-15, -5, 5, 15].forEach(y => lines.push({ points: [-65, y, -55, y] }));
    pins = [
      { x: -65, y: -15 }, { x: -65, y: -5 }, { x: -65, y: 5 }, { x: -65, y: 15 },
    ];
    texts.push({ text: 'LCD 2004 I2C', x: 5, y: 0, size: 8 });
  } else if (type === 'ic_ne5534a' || type === 'ic_opa134' || type === 'ic_opa627' || type === 'ic_lt1028' || type === 'ic_ad823' || type === 'ic_lm392' || type === 'ic_tl062' || type === 'ic_lm301a' || type === 'ic_lf411') {
    // Standard 8-pin precision op-amp DIP
    rects.push({ x: -35, y: -40, width: 70, height: 80 });
    circles.push({ x: 0, y: -40, r: 4, stroke: '#64748b' });
    const yOffsets = [-30, -10, 10, 30];
    yOffsets.forEach(y => {
      lines.push({ points: [-45, y, -35, y] });
      lines.push({ points: [35, y, 45, y] });
    });
    pins = [
      { x: -45, y: -30 }, { x: -45, y: -10 }, { x: -45, y: 10 }, { x: -45, y: 30 },
      { x: 45, y: 30 }, { x: 45, y: 10 }, { x: 45, y: -10 }, { x: 45, y: -30 },
    ];
    const lbl = type.replace('ic_', '').toUpperCase();
    texts.push({ text: lbl, x: 0, y: 0, size: 8 });
  } else if (type === 'ic_tl064') {
    // 14-pin DIP quad op-amp
    rects.push({ x: -40, y: -55, width: 80, height: 110 });
    circles.push({ x: 0, y: -55, r: 4, stroke: '#64748b' });
    const yOffsets = [-45, -30, -15, 0, 15, 30, 45];
    yOffsets.forEach(y => {
      lines.push({ points: [-50, y, -40, y] });
      lines.push({ points: [40, y, 50, y] });
    });
    pins = [
      { x: -50, y: -45 }, { x: -50, y: -30 }, { x: -50, y: -15 }, { x: -50, y: 0 }, { x: -50, y: 15 }, { x: -50, y: 30 }, { x: -50, y: 45 },
      { x: 50, y: 45 }, { x: 50, y: 30 }, { x: 50, y: 15 }, { x: 50, y: 0 }, { x: 50, y: -15 }, { x: 50, y: -30 }, { x: 50, y: -45 },
    ];
    texts.push({ text: 'TL064', x: 0, y: 0, size: 9 });
  } else if (type === 'ic_max6921') {
    rects.push({ x: -45, y: -55, width: 90, height: 110 });
    circles.push({ x: 0, y: -55, r: 4, stroke: '#64748b' });
    const yLeft = [-45, -30, -15, 0, 15, 30, 45];
    const yRight = [-45, -30, -15, 0, 15, 30, 45];
    yLeft.forEach(y => lines.push({ points: [-55, y, -45, y] }));
    yRight.forEach(y => lines.push({ points: [45, y, 55, y] }));
    pins = [
      { x: -55, y: -45 }, { x: -55, y: -30 }, { x: -55, y: -15 }, { x: -55, y: 0 }, { x: -55, y: 15 }, { x: -55, y: 30 },
      { x: 55, y: -45 }, { x: 55, y: -30 }, { x: 55, y: -15 }, { x: 55, y: 0 }, { x: 55, y: 15 }, { x: 55, y: 30 }, { x: 55, y: 45 },
      { x: -55, y: 45 }
    ];
    texts.push({ text: 'MAX6921', x: 0, y: 0, size: 8 });
  } else if (type === 'ic_uln2004' || type === 'ic_cd4511') {
    const title = type === 'ic_uln2004' ? 'ULN2004' : 'CD4511';
    rects.push({ x: -40, y: -70, width: 80, height: 140 });
    circles.push({ x: 0, y: -70, r: 4, stroke: '#64748b' });
    // ULN2004 & CD4511 have 8 pins per side (16 pins total)
    // For ULN2004:
    // Left: IN1..IN7, GND (-45, -30, -15, 0, 15, 30, 45, 60)
    // Right: COM, OUT7..OUT1 (60, 45, 30, 15, 0, -15, -30, -45)
    const y16 = [-45, -30, -15, 0, 15, 30, 45, 60];
    y16.forEach(y => {
      lines.push({ points: [-50, y, -40, y] });
      lines.push({ points: [40, y, 50, y] });
    });
    if (type === 'ic_uln2004') {
      pins = [
        { x: -50, y: -45 }, { x: -50, y: -30 }, { x: -50, y: -15 }, { x: -50, y: 0 }, { x: -50, y: 15 }, { x: -50, y: 30 }, { x: -50, y: 45 }, { x: -50, y: 60 },
        { x: 50, y: 60 }, { x: 50, y: 45 }, { x: 50, y: 30 }, { x: 50, y: 15 }, { x: 50, y: 0 }, { x: 50, y: -15 }, { x: 50, y: -30 }, { x: 50, y: -45 },
      ];
    } else {
      pins = [
        { x: -50, y: -45 }, { x: -50, y: -30 }, { x: -50, y: -15 }, { x: -50, y: 0 }, { x: -50, y: 15 }, { x: -50, y: 30 }, { x: -50, y: 45 }, { x: -50, y: 60 },
        { x: 50, y: -45 }, { x: 50, y: -30 }, { x: 50, y: -15 }, { x: 50, y: 0 }, { x: 50, y: 15 }, { x: 50, y: 30 }, { x: 50, y: 45 }, { x: 50, y: 60 },
      ];
    }
    texts.push({ text: title, x: 0, y: 0, size: 8 });
  } else if (type === 'ic_sn74lvc245') {
    rects.push({ x: -45, y: -65, width: 90, height: 130 });
    circles.push({ x: 0, y: -65, r: 4, stroke: '#64748b' });
    const y20 = [-55, -42, -29, -16, -3, 10, 23, 36, 49, 62];
    y20.forEach(y => {
      lines.push({ points: [-55, y, -45, y] });
      lines.push({ points: [45, y, 55, y] });
    });
    pins = [
      { x: -55, y: -55 }, { x: -55, y: -42 }, { x: -55, y: -29 }, { x: -55, y: -16 }, { x: -55, y: -3 }, { x: -55, y: 10 }, { x: -55, y: 23 }, { x: -55, y: 36 }, { x: -55, y: 49 }, { x: -55, y: 62 },
      { x: 55, y: 62 }, { x: 55, y: 49 }, { x: 55, y: 36 }, { x: 55, y: 23 }, { x: 55, y: 10 }, { x: 55, y: -3 }, { x: 55, y: -16 }, { x: 55, y: -29 }, { x: 55, y: -42 }, { x: 55, y: -55 },
    ];
    texts.push({ text: '74LVC245', x: 0, y: 0, size: 8 });
  }
  else {
    return null;
  }

  geom.pins = pins;
  geom.labelOffset = labelOffset;
  geom.valueOffset = valueOffset;
  return geom;
}
