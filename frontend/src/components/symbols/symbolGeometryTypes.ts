export interface SymbolPath {
  data: string;
  fill?: string;
  stroke?: string;
}

export interface SymbolCircle {
  x: number;
  y: number;
  r: number;
  fill?: string;
  stroke?: string;
}

export interface SymbolRect {
  x: number;
  y: number;
  width: number;
  height: number;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  cornerRadius?: number;
}

export interface SymbolLine {
  points: number[];
}

export interface SymbolText {
  text: string;
  x: number;
  y: number;
  size?: number;
  fill?: string;
}

export interface SymbolPoint {
  x: number;
  y: number;
}

export interface SymbolPrimitiveGeometry {
  paths: SymbolPath[];
  circles: SymbolCircle[];
  rects: SymbolRect[];
  lines: SymbolLine[];
  pins: SymbolPoint[];
  texts: SymbolText[];
  labelOffset: SymbolPoint;
  valueOffset: SymbolPoint;
}

export function createEmptySymbolGeometry(): SymbolPrimitiveGeometry {
  return {
    paths: [],
    circles: [],
    rects: [],
    lines: [],
    pins: [],
    texts: [],
    labelOffset: { x: 30, y: -35 },
    valueOffset: { x: 30, y: 35 },
  };
}

/** Format a raw component id (e.g. "r1", "cap3") into a tidy reference designator */
export function formatRefDes(id: string, type: string): string {
  // If it already looks like R1 / C2 / U3 just uppercase it
  if (/^[a-zA-Z]{1,3}\d+$/.test(id)) return id.toUpperCase();
  // Preserve short named schematic IDs (e.g. MP, MN, Vdd, Vin, Cl, Rref) instead of collapsing all to M1/V1
  if (/^[a-zA-Z][a-zA-Z0-9]{0,5}$/.test(id) && type !== 'Ground') return id;
  // Map type → prefix
  const prefixMap: Record<string, string> = {
    Resistor: 'R', Potentiometer: 'R', Load: 'R', Fuse: 'F',
    Capacitor: 'C', Inductor: 'L',
    Diode: 'D', LED: 'D', DiodeZener: 'D', DiodeSchottky: 'D',
    TransistorNPN: 'Q', TransistorPNP: 'Q', MosfetN: 'Q', MosfetP: 'Q', MosfetN4: 'M', MosfetP4: 'M',
    Timer555: 'U', Opamp: 'U', Opamp5: 'U', Comparator: 'U', Opamps: 'U',
    OpampLM358: 'U', OpampTL071: 'U', SchmittTrigger: 'U', InstAmp: 'U',
    VCSwitch: 'S', VCCS: 'G',
    SwitchSPST: 'S', SPDTSwitch: 'S', PushButton: 'S', DigitalSwitch: 'S',
    DCSource: 'V', ACSource: 'V', ClockVoltage: 'V',
    Ground: 'GND',
    GateAND: 'U', GateOR: 'U', GateNOT: 'U', GateNAND: 'U', GateNOR: 'U', GateXOR: 'U',
    DFlipFlop: 'U', JKFlipFlop: 'U',
    SevenSegment: 'DS', Lamp: 'DS',
    switch_spst: 'S', potentiometer: 'R',
    logic_nand2: 'U', logic_nor2: 'U', logic_not: 'U', logic_and2: 'U', logic_or2: 'U', logic_xor2: 'U',
    ic_lm358: 'U', ic_lm555: 'U', ic_lm317: 'U', ic_zener_ref: 'U',
    bjt_npn: 'Q', bjt_pnp: 'Q', mosfet_n: 'Q', mosfet_p: 'Q',
    schottky_diode: 'D',
    ic_lm741: 'U', ic_lm324: 'U', ic_ne5532: 'U', ic_7474: 'U', ic_l293d: 'U',
    led: 'D', zener_diode: 'D', crystal: 'Y', variable_capacitor: 'C', relay_spdt: 'K',
    ic_lm386: 'U', ic_lm393: 'U', ic_7490: 'U', ic_uln2003: 'U', ic_74hc595: 'U',
    ic_7805: 'U', ic_7812: 'U', thermistor: 'R',
    ic_7447: 'U', ic_74hc245: 'U', ic_max232: 'U', ic_tl074: 'U',
    ic_ad620: 'U', ic_ne566: 'U', ic_cd4017: 'U',
    optocoupler_4n35: 'U', varistor: 'RV', ic_lm2596: 'U', ic_ir2110: 'U',
    ic_acs712: 'U', ic_lm567: 'U', ic_cd4051: 'U', ic_74hc32: 'U',
    ic_tca9548: 'U', ic_atmega328: 'U',
    triac: 'T', diac: 'D', igbt_n: 'Q', photo_resistor: 'R',
    ic_lm311: 'U', ic_l298n: 'U', ic_74hc08: 'U', ic_74hc00: 'U',
    ic_ds18b20: 'U', ic_sg3525: 'U',
    tunnel_diode: 'D', ic_74hc04: 'U', ic_74hc138: 'U', ic_74hc148: 'U',
    ic_ne5534: 'U', ic_lm337: 'U', ic_max7219: 'U', ic_cd4060: 'U', ic_mcp3208: 'U',
    npn_darlington: 'Q', pnp_darlington: 'Q', ic_lm35: 'U', hall_sensor: 'U',
    ic_74hc573: 'U', ic_74hc165: 'U', ic_pcf8574: 'U', ic_esp8266: 'U',
    ic_74hc86: 'U', ic_uc3842: 'U',
    scr: 'Q', jfet_n: 'Q', jfet_p: 'Q',
    ic_74hc244: 'U', ic_74hc374: 'U', ic_74hc151: 'U', ic_74hc283: 'U',
    ic_mcp4725: 'U', ic_ina219: 'U', ic_nrf24l01: 'U',
    ic_tl431: 'VR',
    ic_max485: 'U',
    ic_si7021: 'U',
    ic_bmp280: 'U',
    ic_pca9685: 'U',
    ic_ws2812: 'D',
    ujt: 'Q',
    varactor: 'D',
    ic_ne555_cmos: 'U',
    ic_74hc590: 'U',
    ic_ads1115: 'U',
    ic_mpu6050: 'U',
    ic_hc05: 'U',
    ic_74hc21: 'U',
    ic_lm2575: 'U',
    ic_tps61023: 'U',
    put: 'Q',
    ic_74hc30: 'U',
    ic_cd4040: 'U',
    ic_opa2134: 'U',
    ic_cd4066: 'U',
    ic_74hc14: 'U',
    ic_74hc153: 'U',
    ic_ds1307: 'U',
    ic_mcp3008: 'U',
    ic_74hc164: 'U',
    ic_lm3914: 'U',
    ic_tda2030: 'U',
    ic_dac0808: 'U',
    phototransistor_npn: 'Q',
    ic_ne556: 'U',
    ic_lm339: 'U',
    ic_74hc85: 'U',
    ic_74hc193: 'U',
    ic_max6675: 'U',
    ic_hx711: 'U',
    ic_tda7294: 'U',
    ic_cd4013: 'U',
    ic_74hc125: 'U',
    photodiode_bpw34: 'D',
    ic_tl082: 'U',
    ic_tl084: 'U',
    ic_lm833: 'U',
    ic_op07: 'U',
    ic_ca3140: 'U',
    ic_lf353: 'U',
    ic_ina128: 'U',
    ic_ad623: 'U',
    ic_lm385: 'D',
    ic_ref02: 'U',
    ic_78l05: 'U',
    ic_7809: 'U',
    ic_7815: 'U',
    ic_7824: 'U',
    ic_7905: 'U',
    ic_7912: 'U',
    ic_7915: 'U',
    ic_ams1117_adj: 'U',
    ic_lp2950: 'U',
    ic_icl8038: 'U',
    ic_xr2206: 'U',
    ic_cd4046: 'U',
    ic_cd4047: 'U',
    ic_cd4069: 'U',
    ic_74hc02: 'U',
    ic_74hc10: 'U',
    ic_74hc11: 'U',
    ic_74hc20: 'U',
    ic_74hc27: 'U',
    ic_74hc132: 'U',
    ic_74hc139: 'U',
    ic_74hc154: 'U',
    ic_74hc42: 'U',
    ic_74hc238: 'U',
    ic_74hc73: 'U',
    ic_74hc76: 'U',
    ic_74hc174: 'U',
    ic_74hc175: 'U',
    ic_74hc273: 'U',
    ic_74hc373: 'U',
    ic_74hc574: 'U',
    ic_74hc93: 'U',
    ic_74hc160: 'U',
    ic_74hc161: 'U',
    ic_74hc163: 'U',
    ic_74hc166: 'U',
    ic_74hc191: 'U',
    ic_74hc192: 'U',
    ic_74hc299: 'U',
    ic_74hc181: 'U',
    ic_74hc280: 'U',
    ic_74hc688: 'U',
    ic_74hc126: 'U',
    ic_74hc541: 'U',
    ic_cd4001: 'U',
    ic_cd4011: 'U',
    ic_cd4012: 'U',
    ic_cd4023: 'U',
    ic_cd4027: 'U',
    ic_cd4028: 'U',
    ic_adc0804: 'U',
    ic_adc0808: 'U',
    ic_ads1015: 'U',
    ic_mcp3204: 'U',
    ic_max127: 'U',
    ic_ltc1864: 'U',
    ic_mcp4822: 'U',
    ic_mcp4921: 'U',
    ic_dac0800: 'U',
    ic_pcf8591: 'U',
    ic_max1487: 'U',
    ic_sn75176: 'U',
    ic_max3232: 'U',
    ic_mcp2515: 'U',
    ic_tja1050: 'U',
    ic_ch340g: 'U',
    ic_ft232rl: 'U',
    ic_cp2102: 'U',
    ic_txb0108: 'U',
    ic_pca9306: 'U',
    ic_tm1637: 'U',
    ic_ht16k33: 'U',
    ic_pcf8575: 'U',
    ic_mcp23017: 'U',
    ic_mcp23008: 'U',
    ic_lm336: 'D',
    ic_ad584: 'VR',
    ic_ref192: 'VR',
    ic_max6126: 'VR',
    ic_ad736: 'U',
    ic_l6203: 'U',
    ic_uln2803: 'U',
    ic_bts7960: 'U',
    ic_a4988: 'U',
    ic_drv8825: 'U',
    ic_drv8833: 'U',
    ic_tb6612fng: 'U',
    ic_max31855: 'U',
    ic_dht11: 'SEN',
    ic_dht22: 'SEN',
    ic_bme280: 'SEN',
    ic_bme680: 'SEN',
    sensor_hcsr04: 'SEN',
    sensor_pir_hc_sr501: 'SEN',
    sensor_mq2: 'SEN',
    sensor_mq3: 'SEN',
    sensor_mq7: 'SEN',
    sensor_tsl2561: 'SEN',
    sensor_max30102: 'SEN',
    sensor_adxl345: 'SEN',
    sensor_tcs34725: 'SEN',
    sensor_mlx90614: 'SEN',
    sensor_vl53l0x: 'SEN',
    sensor_soil_moisture: 'SEN',
    sensor_ky038: 'SEN',
    sensor_reed_switch: 'S',
    sensor_piezo_buzzer: 'LS',
    sensor_rotary_encoder: 'SW',
    ic_tc4420: 'U',
    ic_tc4427: 'U',
    ic_cd4049: 'U',
    ic_cd4050: 'U',
    ic_cd4052: 'U',
    ic_cd4053: 'U',
    ic_cd4070: 'U',
    ic_cd4071: 'U',
    ic_cd4073: 'U',
    ic_cd4077: 'U',
    ic_cd4081: 'U',
    ic_cd4093: 'U',
    diode_1n4007: 'D',
    diode_1n5819: 'D',
    diode_1n5822: 'D',
    diode_1n5408: 'D',
    diode_zener_1n4733a: 'D',
    diode_zener_1n4742a: 'D',
    diode_bzx55c5v1: 'D',
    diode_bzx55c3v3: 'D',
    diode_bzx55c4v7: 'D',
    diode_bzx55c6v8: 'D',
    diode_bzx55c9v1: 'D',
    diode_bzx55c12: 'D',
    mosfet_2n7000: 'Q',
    mosfet_irf540: 'Q',
    mosfet_irf9540: 'Q',
    ic_tl072: 'U',
    transistor_2n2222a: 'Q',
    transistor_2n2907a: 'Q',
    transistor_2n3904: 'Q',
    transistor_2n3906: 'Q',
    transistor_bc547: 'Q',
    transistor_bc557: 'Q',
    transistor_bd139: 'Q',
    transistor_bd140: 'Q',
    transistor_2n3055: 'Q',
    transistor_tip31c: 'Q',
    transistor_tip32c: 'Q',
    transistor_tip122: 'Q',
    transistor_tip127: 'Q',
    ic_attiny85: 'U',
    ic_pic16f84a: 'U',
    ic_pic16f877a: 'U',
    ic_stm32f103c8t6: 'U',
    ic_esp32_wroom: 'U',
    ic_raspberry_pi_pico: 'U',
    optocoupler_6n137: 'U',
    optocoupler_moc3021: 'U',
    optocoupler_moc3041: 'U',
    optocoupler_4n25: 'U',
    display_ili9341: 'DISP',
    display_st7789: 'DISP',
    display_ssd1306: 'DISP',
    display_nokia5110: 'DISP',
    display_lcd1602_i2c: 'DISP',
    display_lcd2004_i2c: 'DISP',
    ic_ne5534a: 'U',
    ic_opa134: 'U',
    ic_opa627: 'U',
    ic_lt1028: 'U',
    ic_ad823: 'U',
    ic_lm392: 'U',
    ic_tl062: 'U',
    ic_tl064: 'U',
    ic_lm301a: 'U',
    ic_lf411: 'U',
    ic_max6921: 'U',
    ic_uln2004: 'U',
    ic_sn74lvc245: 'U',
    ic_cd4511: 'U',
  };
  const prefix = prefixMap[type] || 'U';
  // Extract trailing digits if any
  const digits = id.replace(/\D/g, '') || '1';
  return `${prefix}${digits}`;
}

// Module-level timer map for debounced potentiometer simulation runs
