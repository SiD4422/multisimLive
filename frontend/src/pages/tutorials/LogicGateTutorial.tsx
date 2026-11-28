import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'logic-gates',
  title: 'Logic Gates Tutorial — NAND, NOR, De Morgan & CMOS Transistors | NodeSim',
  description:
    'Master digital logic gates from transistor physics up in NodeSim. Study AND/OR/NAND/NOR truth tables, De Morgan duality NAND(A,B) = NOT(A AND B), universal gate synthesis, CMOS pull-up/pull-down networks, and fan-out.',
  h1: 'Digital Logic Gates Tutorial: Truth Tables, De Morgan Duality & CMOS Switching',
  category: 'Digital Logic & CMOS',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Every CPU arithmetic logic unit, microcontroller timer register, and memory flip-flop reduces physically to billions of microscopic semiconductor switches computing Boolean algebra—turning continuous analog currents into crisp binary 0 V (LOW) and +Vdd (HIGH) voltage levels. Rather than treating digital gates as mysterious black boxes, inspecting them inside an analog SPICE simulator exposes how threshold switching, propagation delay, static noise margins, and De Morgan universality operate down at voltage and current physics! In this tutorial you will review truth tables across core gates, prove why NAND and NOR are "universal" gates capable of building ANY digital circuit alone, inspect real CMOS transistor pull-up/pull-down symmetry, and trace live logic pulses in NodeSim.',
  diagramCaption:
    'Logic gate digital pulse block diagram and synchronized voltage transition timing traces in ngspice.',
  keywords: [
    'logic gates tutorial',
    'NAND gate De Morgan theorem',
    'universal logic gate NAND NOR',
    'CMOS logic gate transistor circuit',
    'digital logic SPICE simulation',
    'AND OR XOR truth table tutorial',
  ],
  sections: [
    {
      heading: '1. Core Logic Gates, Voltage Thresholds & Truth Tables',
      paragraphs: [
        'Digital gates abstract voltages strictly into logic LOW (0, typically < 0.3·Vdd) and logic HIGH (1, typically > 0.7·Vdd) using sharp non-linear transistor gain across the undefined transition window. An AND gate outputs HIGH strictly when EVERY input reads HIGH (A · B), ideal for hardware clock gating or interlock enables. An OR gate outputs HIGH whenever AT LEAST ONE input reads HIGH (A + B), while an Inverter (NOT gate) flips HIGH cleanly to LOW and vice versa.',
        'Putting an inverter bubble directly after AND and OR creates NAND and NOR—the workhorses of silicon layout! Notice why integrated CMOS chips favor inverting gates naturally: single-stage transistor inverters, NANDs, and NORs invert signal sense inherently! Building a non-inverting AND gate in real CMOS physically consists of one NAND stage chained right into a NOT inverter (taking 6 MOSFETs instead of just 4 MOSFETs!).',
      ],
      formulaBlock: `AND:  Y = A · B          (HIGH only when A=1 AND B=1)
OR:   Y = A + B          (HIGH when A=1 OR B=1)
NAND: Y = NOT(A · B)     (LOW only when A=1 AND B=1; 4 CMOS FETs)
NOR:  Y = NOT(A + B)     (LOW when A=1 OR B=1; 4 CMOS FETs)
XOR:  Y = A ⊕ B = A·B' + A'·B   (HIGH when inputs differ — equality comparator)`,
      formulaNote:
        'Because CMOS stages naturally invert once, NAND/NOR gates require 33% fewer transistors and switch significantly faster than bare non-inverting AND/OR gates!',
    },
    {
      heading: '2. De Morgan\'s Theorems & Universal Gate Synthesis',
      paragraphs: [
        'Augustus De Morgan discovered two algebraic duality identities that unlock universal circuit synthesis: inverting the output of an AND gate is mathematically identical to OR-ing the inverted inputs: NOT(A · B) = (NOT A) + (NOT B). Conversely, inverting an OR equals AND-ing inverted inputs: NOT(A + B) = (NOT A) · (NOT B).',
        'Notice what follows cleanly from De Morgan duality: NAND alone (and NOR alone) is functionally complete ("Universal Gates")! Tie both inputs of a 2-input NAND together to build an Inverter (NOT); follow one NAND with that NAND-inverter to get an AND gate; invert both inputs ahead of a NAND using two NAND-inverters to synthesize an OR gate via De Morgan! Apollo Guidance Computers flew to the Moon built exclusively out of thousands of identical 3-input NOR chips purely for reliability uniformity.',
      ],
      formulaBlock: `De Morgan 1: (A · B)' = A' + B'    ⇒   NAND ≡ Bubbled-Input OR
De Morgan 2: (A + B)' = A' · B'    ⇒   NOR  ≡ Bubbled-Input AND
Universal NAND Construction Recipes:
  NOT(A)    = NAND(A, A)
  AND(A,B)  = NAND(NAND(A,B), NAND(A,B))
  OR(A,B)   = NAND(NAND(A,A), NAND(B,B))`,
      bullets: [
        {
          lead: 'Static Power Near Zero in Steady CMOS: ',
          body: 'Inside a static CMOS inverter or NAND gate, either the top PMOS network OR the bottom NMOS network conducts—NEVER both at steady 0 V / +Vdd levels! Zero steady static current leaks except tiny nanoamps, burning energy strictly during switching edges (P_dyn = C·Vdd²·f).',
        },
        {
          lead: 'Never Leave Unused CMOS Inputs Floating: ',
          body: 'Letting an unused 74HC00 input float around Vdd/2 turns BOTH PMOS and NMOS partially ON simultaneously—causing milliamps of destructive crowbar current and wild static oscillation! Tie unused AND/NAND inputs to +Vdd and OR/NOR inputs to GND.',
        },
      ],
    },
    {
      heading: '3. Analog Reality Inside Digital Signals: Fan-Out & Propagation Delay',
      paragraphs: [
        'Run a fast pulse waveform through multiple gates inside ngspice and the illusion of instant rectangular square edges vanishes! Every wire trace and downstream CMOS gate input acts like picofarads of load capacitance C_L driven through finite PMOS/NMOS channel resistance R_on. Charging and discharging C_L slows vertical transitions into finite nanosecond RC rise/fall edges—producing finite propagation delay t_pd between input crossing Vdd/2 and output answering.',
        'Wiring ten gate inputs onto one output driver (high Fan-Out) stacks capacitance tenfold, stretching delay proportionally and dropping switching speed—unless a buffered high-drive bus stage or buffer splits load cleanly.',
      ],
    },
    {
      heading: '4. Stepping Binary Timing Diagrams Live in NodeSim',
      paragraphs: [
        'Launch NodeSim\'s pre-wired digital logic gate testbench and run Transient (.tran) simulation cleanly. Two staggered binary square pulse generators drive inputs A and B across all four binary combinations sequentially: (0,0), (0,1), (1,0), and (1,1).',
        'Line up traces A, B, and Gate Output stacked synchronously along the time axis: scan vertical cursor lines straight down every quarter-period column to verify exact hardware truth-table behavior across every logic combination simultaneously!',
      ],
    },
  ],
  bomRows: [
    { part: 'U1, U2 (Logic Gates)', value: 'AND / OR / NAND Stages', role: 'Evaluates combinational Boolean operations across stepped binary voltage trains' },
    { part: 'Vin_A (Pulse Bit 0)', value: '0–5 V Fast Square', role: 'Generates alternating 0/1 test sequence (fast toggle rate)' },
    { part: 'Vin_B (Pulse Bit 1)', value: '0–5 V Half-Rate Square', role: 'Toggles at half frequency of Vin_A cleanly covering 00, 01, 10, 11 states' },
    { part: 'R_pull / C_load', value: 'Optional 10k / 10pF', role: 'Models output interconnect capacitance or pull-up load for delay checks' },
  ],
  waveformRows: [
    { probeNode: 'Inputs (A & B)', analysis: 'Transient (.tran)', expected: 'Staggered 2:1 binary square waves spanning all 4 input tuples', meaning: 'Produces complete automated truth-table timing test in one transient run' },
    { probeNode: 'Y_AND Output', analysis: 'Transient (.tran)', expected: 'HIGH (+5 V) strictly during overlapping (1,1) quadrants', meaning: 'Verifies logical conjunction across real analog threshold crossovers' },
    { probeNode: 'Y_OR Output', analysis: 'Transient (.tran)', expected: 'LOW (0 V) strictly when both A=0 and B=0 simultaneously', meaning: 'Confirms logical disjunction and clean logic-level regeneration' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output hovers ambiguously near mid-rail (~2.5 V) or outputs noise spikes',
      fix: 'Check for an ungrounded reference or open output contention! Never wire TWO active logic outputs straight together fighting HIGH against LOW—that causes bus contention shorts.',
    },
    {
      symptom: 'Transistor-level CMOS NAND gate fails on rising edge cleanly',
      fix: 'Verify PMOS pull-up transistors sit in PARALLEL to Vdd while NMOS pull-down transistors sit in SERIES to GND! Swapping series vs parallel implements NOR instead of NAND.',
    },
    {
      symptom: 'Microsecond glitches ("hazards") flash briefly at binary transitions',
      fix: 'Slightly staggered input edge times (e.g. A falling 10 ns ahead of B rising) create momentary transient overlap states! Check pulse phase delays cleanly or add synchronous flip-flop sampling.',
    },
  ],
  exercises: [
    'Place an inverting stage cleanly behind the AND output in NodeSim to convert it into a NAND gate and verify its output matches NOT(A AND B) across all 4 binary quarters.',
    'Wire three NAND-equivalent blocks following De Morgan formula NAND(NAND(A,A), NAND(B,B)) and confirm its truth table waveform matches OR(A,B) identically.',
    'Add a heavy capacitive load on a MOSFET inverter gate output and measure nanosecond 10%–90% propagation edge slowing cleanly with Transient zoom.',
  ],
  relatedLinks: [
    { to: '/tutorials/mosfet-switch', label: 'MOSFET Digital Switch Physics' },
    { to: '/circuits/mosfet_inv', label: 'NMOS Digital Inverter Lab' },
    { to: '/tutorials/schmitt-trigger', label: 'Schmitt Trigger Noise Cleaning' },
    { to: '/tutorials/555-timer', label: '555 Clock Generator' },
    { to: '/tutorials/pwm-circuit', label: 'PWM Switching Control' },
  ],
};

export default function LogicGateTutorial() {
  return <TutorialLayout spec={SPEC} />;
}
