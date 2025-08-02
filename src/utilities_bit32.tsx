import { Layout, Node, Rect, Txt, View2D } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeInOutCubic,
  PossibleVector2,
  ThreadGenerator,
  Vector2,
} from '@motion-canvas/core';

import { Solarized } from './utilities';
import { slideIn } from './utilities_moving';
import { MyTxt } from './utilities_text';

// IEEE 754 8-bit float field size constants
export const IEEE754_FIELDS = {
  SIGN: 1,
  EXPONENT: 4,
  MANTISSA: 3,
  TOTAL: 8,
} as const;

// Global IEEE 754 color scheme
export const IEEE754_COLORS = {
  sign: Solarized.green,
  exponent: Solarized.magenta,
  mantissa: Solarized.yellow,
} as const;

export interface Bit32BlockConfig {
  // Data
  signBit?: string;
  exponentBits?: string; // 4 bits
  mantissaBits?: string; // 3 bits

  // Visual styling
  boxSize?: number;
  fontSize?: number;
  radius?: number;
  lineWidth?: number;

  // Layout
  position?: PossibleVector2;
  gap?: number; // gap between groups
  innerGap?: number; // gap within groups

  // Visual state
  style?: 'default' | 'gray' | 'colored' | 'transparent';
  colors?: {
    sign?: string;
    exponent?: string;
    mantissa?: string;
  };

  // Value visibility
  showValuesOnInit?: boolean;
}

export class Bit32Block {
  private view: View2D;
  private config: Required<Bit32BlockConfig>;

  // Core components
  public container = createRef<Node>();
  private layout = createRef<Layout>();
  private signGroup = createRef<Layout>();
  private exponentGroup = createRef<Layout>();
  private mantissaGroup = createRef<Layout>();

  // Bit storage
  private signBit: string;
  private exponentBits: string;
  private mantissaBits: string;

  // Box and text references for direct manipulation
  private signBoxes: Rect[] = [];
  private exponentBoxes: Rect[] = [];
  private mantissaBoxes: Rect[] = [];
  private signTexts: MyTxt[] = [];
  private exponentTexts: MyTxt[] = [];
  private mantissaTexts: MyTxt[] = [];

  constructor(view: View2D, config: Bit32BlockConfig = {}) {
    this.view = view;

    // Set defaults
    this.config = {
      signBit: config.signBit ?? '0',
      exponentBits: config.exponentBits ?? '0111', // 4 bits
      mantissaBits: config.mantissaBits ?? '000', // 3 bits
      boxSize: config.boxSize ?? 70,
      fontSize: config.fontSize ?? 48,
      radius: config.radius ?? 5,
      lineWidth: config.lineWidth ?? 2,
      position: config.position ?? new Vector2(0, 0),
      gap: config.gap ?? 5,
      innerGap: config.innerGap ?? 0,
      style: config.style ?? 'default',
      colors: {
        sign: config.colors?.sign ?? IEEE754_COLORS.sign,
        exponent: config.colors?.exponent ?? IEEE754_COLORS.exponent,
        mantissa: config.colors?.mantissa ?? IEEE754_COLORS.mantissa,
      },
      showValuesOnInit: config.showValuesOnInit ?? true,
    };

    // Store bit values
    this.signBit = this.config.signBit;
    this.exponentBits = this.config.exponentBits;
    this.mantissaBits = this.config.mantissaBits;

    this.createBlocks();
  }

  private createBlocks(): void {
    // Create main container
    this.view.add(
      <Node ref={this.container} opacity={0}>
        <Layout
          ref={this.layout}
          layout
          direction={'row'}
          gap={this.config.gap}
          position={this.config.position}
        >
          <Layout
            ref={this.signGroup}
            layout
            direction={'row'}
            gap={this.config.innerGap}
          />
          <Layout
            ref={this.exponentGroup}
            layout
            direction={'row'}
            gap={this.config.innerGap}
          />
          <Layout
            ref={this.mantissaGroup}
            layout
            direction={'row'}
            gap={this.config.innerGap}
          />
        </Layout>
      </Node>,
    );

    // Create sign bit (1 box)
    this.createBitBox(this.signGroup(), this.signBit, 'sign');

    // Create exponent bits (8 boxes)
    for (let i = 0; i < IEEE754_FIELDS.EXPONENT; i++) {
      this.createBitBox(this.exponentGroup(), this.exponentBits[i], 'exponent');
    }

    // Create mantissa bits (23 boxes)
    for (let i = 0; i < IEEE754_FIELDS.MANTISSA; i++) {
      this.createBitBox(this.mantissaGroup(), this.mantissaBits[i], 'mantissa');
    }
  }

  private createBitBox(
    parent: Layout,
    bit: string,
    type: 'sign' | 'exponent' | 'mantissa',
  ): void {
    const box = createRef<Rect>();
    const text = createRef<MyTxt>();
    const color = this.getColorForType(type);
    const fill = this.getFillForStyle(color);
    const stroke = this.getStrokeForStyle();

    parent.add(
      <Rect
        ref={box}
        width={this.config.boxSize}
        height={this.config.boxSize}
        radius={this.config.radius}
        fill={fill}
        stroke={stroke}
        lineWidth={this.config.lineWidth}
        layout
        justifyContent={'center'}
        alignItems={'center'}
      >
        <MyTxt
          ref={text}
          text={bit}
          fontSize={this.config.fontSize}
          fill={Solarized.text}
          opacity={this.config.showValuesOnInit ? 1 : 0}
        />
      </Rect>,
    );

    // Store references in appropriate arrays
    if (type === 'sign') {
      this.signBoxes.push(box());
      this.signTexts.push(text());
    } else if (type === 'exponent') {
      this.exponentBoxes.push(box());
      this.exponentTexts.push(text());
    } else {
      this.mantissaBoxes.push(box());
      this.mantissaTexts.push(text());
    }
  }

  private getColorForType(type: 'sign' | 'exponent' | 'mantissa'): string {
    return this.config.colors[type];
  }

  private getFillForStyle(color: string): string {
    switch (this.config.style) {
      case 'colored':
        return color;
      case 'transparent':
        return 'rgba(0,0,0,0)';
      case 'gray':
        return 'rgba(0,0,0,0)';
      case 'default':
        return Solarized.base2;
      default:
        return Solarized.base2;
    }
  }

  private getStrokeForStyle(): string {
    switch (this.config.style) {
      case 'gray':
        return Solarized.base00;
      case 'transparent':
        return Solarized.base01;
      case 'colored':
        return Solarized.base1;
      case 'default':
        return Solarized.base01;
      default:
        return Solarized.base01;
    }
  }

  // Data manipulation methods
  setBits(sign: string, exponent: string, mantissa: string): void {
    // Validate bit lengths
    if (sign.length !== IEEE754_FIELDS.SIGN) {
      throw new Error(
        `Sign bit must be exactly ${IEEE754_FIELDS.SIGN} bit, got ${sign.length}`,
      );
    }
    if (exponent.length !== IEEE754_FIELDS.EXPONENT) {
      throw new Error(
        `Exponent must be exactly ${IEEE754_FIELDS.EXPONENT} bits, got ${exponent.length}`,
      );
    }
    if (mantissa.length !== IEEE754_FIELDS.MANTISSA) {
      throw new Error(
        `Mantissa must be exactly ${IEEE754_FIELDS.MANTISSA} bits, got ${mantissa.length}`,
      );
    }

    this.signBit = sign;
    this.exponentBits = exponent;
    this.mantissaBits = mantissa;

    // Update text content using stored text references
    if (this.signTexts[0]) {
      this.signTexts[0].text(sign);
    }

    for (let i = 0; i < Math.min(IEEE754_FIELDS.EXPONENT, exponent.length); i++) {
      if (this.exponentTexts[i]) {
        this.exponentTexts[i].text(exponent[i]);
      }
    }

    for (let i = 0; i < Math.min(IEEE754_FIELDS.MANTISSA, mantissa.length); i++) {
      if (this.mantissaTexts[i]) {
        this.mantissaTexts[i].text(mantissa[i]);
      }
    }
  }

  setFromFloat(value: number): void {
    // Convert to 8-bit float representation manually since there's no native 8-bit float
    // This is a simplified conversion for demonstration purposes
    const sign = value < 0 ? 1 : 0;
    const absValue = Math.abs(value);

    if (absValue === 0) {
      this.setBits('0', '0000', '000');
      return;
    }

    // Simple encoding for 8-bit float (bias = 7 for 4-bit exponent)
    const bias = 7;
    let exponent = Math.floor(Math.log2(absValue));
    let mantissa = absValue / Math.pow(2, exponent) - 1; // Remove implicit 1

    // Clamp exponent to 4-bit range
    exponent = Math.max(-7, Math.min(8, exponent));
    const biasedExponent = exponent + bias;

    // Convert mantissa to 3-bit representation
    const mantissaBits = Math.floor(mantissa * 8)
      .toString(2)
      .padStart(3, '0')
      .substring(0, 3);

    this.setBits(
      sign.toString(),
      biasedExponent.toString(2).padStart(4, '0'),
      mantissaBits,
    );
  }

  setFrom8BitBinary(bits8: string): void {
    // Set from 8-bit binary string directly
    if (bits8.length !== 8) {
      throw new Error(
        `8-bit binary string must be exactly 8 bits, got ${bits8.length}`,
      );
    }

    const signBit = bits8.substring(0, 1);
    const exponentBits = bits8.substring(1, 5);
    const mantissaBits = bits8.substring(5, 8);

    this.setBits(signBit, exponentBits, mantissaBits);
  }

  setFromInteger(value: number): void {
    // Convert integer to binary (8-bit)
    const bits = value & 0xff; // Ensure unsigned 8-bit
    const binaryString = bits.toString(2).padStart(8, '0');

    const signBit = binaryString.substring(0, 1);
    const exponentBits = binaryString.substring(1, 5);
    const mantissaBits = binaryString.substring(5, 8);

    this.setBits(signBit, exponentBits, mantissaBits);
  }

  getBits(): { sign: string; exponent: string; mantissa: string } {
    return {
      sign: this.signBit,
      exponent: this.exponentBits,
      mantissa: this.mantissaBits,
    };
  }

  // Visual state methods
  *applyStyle(
    style: 'default' | 'gray' | 'colored' | 'transparent',
    duration: number = 0.5,
  ): ThreadGenerator {
    this.config.style = style;

    const allBoxes = [...this.signBoxes, ...this.exponentBoxes, ...this.mantissaBoxes];
    const signColor = this.getColorForType('sign');
    const exponentColor = this.getColorForType('exponent');
    const mantissaColor = this.getColorForType('mantissa');

    yield* all(
      // Sign boxes
      ...this.signBoxes.map((box) =>
        all(
          box.fill(this.getFillForStyle(signColor), duration),
          box.stroke(this.getStrokeForStyle(), duration),
        ),
      ),
      // Exponent boxes
      ...this.exponentBoxes.map((box) =>
        all(
          box.fill(this.getFillForStyle(exponentColor), duration),
          box.stroke(this.getStrokeForStyle(), duration),
        ),
      ),
      // Mantissa boxes
      ...this.mantissaBoxes.map((box) =>
        all(
          box.fill(this.getFillForStyle(mantissaColor), duration),
          box.stroke(this.getStrokeForStyle(), duration),
        ),
      ),
    );
  }

  *setColors(
    colors: { sign?: string; exponent?: string; mantissa?: string },
    duration: number = 0.5,
  ): ThreadGenerator {
    if (colors.sign) this.config.colors.sign = colors.sign;
    if (colors.exponent) this.config.colors.exponent = colors.exponent;
    if (colors.mantissa) this.config.colors.mantissa = colors.mantissa;

    // Only update fills if we're in colored mode
    if (this.config.style === 'colored') {
      yield* this.applyStyle('colored', duration);
    }
  }

  *applyIEEE754Colors(duration: number = 0.5): ThreadGenerator {
    yield* this.setColors(
      {
        sign: IEEE754_COLORS.sign,
        exponent: IEEE754_COLORS.exponent,
        mantissa: IEEE754_COLORS.mantissa,
      },
      duration,
    );
  }

  *snapTogether(duration: number = 0.5): ThreadGenerator {
    yield* this.setGaps(0, 0, duration); // Remove all gaps between and within groups
  }

  *setOpacity(opacity: number, duration: number = 0.5): ThreadGenerator {
    yield* this.container().opacity(opacity, duration);
  }

  // Layout and positioning methods
  *moveTo(position: Vector2, duration: number = 1.0): ThreadGenerator {
    this.config.position = position;
    yield* this.layout().position(position, duration, easeInOutCubic);
  }

  *setGaps(
    betweenGroups: number,
    withinGroups: number,
    duration: number = 0.5,
  ): ThreadGenerator {
    this.config.gap = betweenGroups;
    this.config.innerGap = withinGroups;

    yield* all(
      this.layout().gap(betweenGroups, duration),
      this.signGroup().gap(withinGroups, duration),
      this.exponentGroup().gap(withinGroups, duration),
      this.mantissaGroup().gap(withinGroups, duration),
    );
  }

  getPosition(): Vector2 {
    return this.layout().position();
  }

  getWidth(): number {
    return this.layout().width();
  }

  getHeight(): number {
    return this.layout().height();
  }

  // Group access methods
  getSignGroup(): Layout {
    return this.signGroup();
  }

  getExponentGroup(): Layout {
    return this.exponentGroup();
  }

  getMantissaGroup(): Layout {
    return this.mantissaGroup();
  }

  getAllBoxes(): Rect[] {
    return [...this.signBoxes, ...this.exponentBoxes, ...this.mantissaBoxes];
  }

  // Animation utilities
  *slideIn(
    fromDirection: 'left' | 'right' | 'up' | 'down',
    duration: number = 1.2,
  ): ThreadGenerator {
    // Use the generic slideIn function from utilities_moving with the layout and target position
    yield* slideIn(this.getLayout(), fromDirection, duration);
  }

  *fadeIn(duration: number = 0.8): ThreadGenerator {
    yield* this.container().opacity(1, duration);
  }

  *fadeOut(duration: number = 0.8): ThreadGenerator {
    yield* this.container().opacity(0, duration);
  }

  // Integration methods
  getNode(): Node {
    return this.container();
  }

  getLayout(): Layout {
    return this.layout();
  }

  *remove(duration: number = 0.8): ThreadGenerator {
    yield* this.fadeOut(duration);
    this.container().remove();
  }

  // Value visibility methods
  private getAllTexts(): MyTxt[] {
    return [...this.signTexts, ...this.exponentTexts, ...this.mantissaTexts];
  }

  *setValuesOpacity(opacity: number, duration: number = 0): ThreadGenerator {
    const allTexts = this.getAllTexts();
    yield* all(...allTexts.map((t) => t.opacity(opacity, duration)));
  }

  *showValues(duration: number = 0.4): ThreadGenerator {
    yield* this.setValuesOpacity(1, duration);
  }

  *hideValues(duration: number = 0.4): ThreadGenerator {
    yield* this.setValuesOpacity(0, duration);
  }
}

// Configuration interface for 32-bit integer blocks
export interface Bit32IntBlockConfig {
  // Visual styling
  boxSize?: number;
  fontSize?: number;
  radius?: number;
  lineWidth?: number;

  // Layout
  position?: PossibleVector2;
  gap?: number; // gap between individual bits

  // Visual state
  style?: 'default' | 'gray' | 'colored' | 'transparent';

  // Value visibility
  showValuesOnInit?: boolean;
}

// Class for representing 32-bit integers as bit blocks
export class Bit32IntBlock {
  private view: View2D;
  private config: Required<Bit32IntBlockConfig>;

  // Core components
  public container = createRef<Node>();
  private layout = createRef<Layout>();

  // Bit storage
  private bits: string;

  // Box and text references for direct manipulation
  private boxes: Rect[] = [];
  private texts: MyTxt[] = [];

  constructor(view: View2D, config: Bit32IntBlockConfig = {}) {
    this.view = view;

    // Set defaults
    this.config = {
      boxSize: config.boxSize ?? 60,
      fontSize: config.fontSize ?? 36,
      radius: config.radius ?? 5,
      lineWidth: config.lineWidth ?? 2,
      position: config.position ?? new Vector2(0, 0),
      gap: config.gap ?? 2,
      style: config.style ?? 'default',
      showValuesOnInit: config.showValuesOnInit ?? true,
    };

    // Initialize with zeros
    this.bits = '00000000000000000000000000000000';

    this.createBlocks();
  }

  private createBlocks(): void {
    // Create main container
    this.view.add(
      <Node ref={this.container} opacity={0}>
        <Layout
          ref={this.layout}
          layout
          direction={'row'}
          gap={this.config.gap}
          position={this.config.position}
        />
      </Node>,
    );

    // Create 32 bit boxes
    for (let i = 0; i < 32; i++) {
      this.createBitBox(this.layout(), this.bits[i]);
    }
  }

  private createBitBox(parent: Layout, bit: string): void {
    const box = createRef<Rect>();
    const text = createRef<MyTxt>();
    const fill = this.getFillForStyle();
    const stroke = this.getStrokeForStyle();

    parent.add(
      <Rect
        ref={box}
        width={this.config.boxSize}
        height={this.config.boxSize}
        radius={this.config.radius}
        fill={fill}
        stroke={stroke}
        lineWidth={this.config.lineWidth}
        layout
        justifyContent={'center'}
        alignItems={'center'}
      >
        <MyTxt
          ref={text}
          text={bit}
          fontSize={this.config.fontSize}
          fill={Solarized.text}
          opacity={this.config.showValuesOnInit ? 1 : 0}
        />
      </Rect>,
    );

    // Store references
    this.boxes.push(box());
    this.texts.push(text());
  }

  private getFillForStyle(): string {
    switch (this.config.style) {
      case 'colored':
        return Solarized.blue;
      case 'transparent':
        return 'rgba(0,0,0,0)';
      case 'gray':
        return 'rgba(0,0,0,0)';
      case 'default':
        return Solarized.base2;
      default:
        return Solarized.base2;
    }
  }

  private getStrokeForStyle(): string {
    switch (this.config.style) {
      case 'gray':
        return Solarized.base00;
      case 'transparent':
        return Solarized.base01;
      case 'colored':
        return Solarized.base1;
      case 'default':
        return Solarized.base01;
      default:
        return Solarized.base01;
    }
  }

  // Data manipulation methods
  setFrom32BitBinary(bits32: string): void {
    if (bits32.length !== 32) {
      throw new Error(
        `32-bit binary string must be exactly 32 bits, got ${bits32.length}`,
      );
    }

    this.bits = bits32;

    // Update all text values
    for (let i = 0; i < 32; i++) {
      this.texts[i].text(bits32[i]);
    }
  }

  setFromNumber(value: number): void {
    // Convert to 32-bit unsigned integer, then to binary
    const unsigned = value >>> 0; // Convert to unsigned 32-bit
    const binary = unsigned.toString(2).padStart(32, '0');
    this.setFrom32BitBinary(binary);
  }

  // Animation methods
  *setOpacity(opacity: number, duration: number = 0.5): ThreadGenerator {
    yield* this.container().opacity(opacity, duration);
  }

  // Layout and positioning methods
  *moveTo(position: Vector2, duration: number = 1.0): ThreadGenerator {
    this.config.position = position;
    yield* this.layout().position(position, duration, easeInOutCubic);
  }

  getPosition(): Vector2 {
    return this.layout().position();
  }

  getWidth(): number {
    return this.layout().width();
  }

  getHeight(): number {
    return this.layout().height();
  }

  getAllBoxes(): Rect[] {
    return this.boxes;
  }

  // Animation utilities
  *slideIn(
    fromDirection: 'left' | 'right' | 'up' | 'down',
    duration: number = 1.2,
  ): ThreadGenerator {
    yield* slideIn(this.getLayout(), fromDirection, duration);
  }

  *fadeIn(duration: number = 0.8): ThreadGenerator {
    yield* this.container().opacity(1, duration);
  }

  *fadeOut(duration: number = 0.8): ThreadGenerator {
    yield* this.container().opacity(0, duration);
  }

  // Integration methods
  getNode(): Node {
    return this.container();
  }

  getLayout(): Layout {
    return this.layout();
  }

  *remove(duration: number = 0.8): ThreadGenerator {
    yield* this.fadeOut(duration);
    this.container().remove();
  }

  // Value visibility methods
  *setValuesOpacity(opacity: number, duration: number = 0): ThreadGenerator {
    yield* all(...this.texts.map((t) => t.opacity(opacity, duration)));
  }

  *showValues(duration: number = 0.4): ThreadGenerator {
    yield* this.setValuesOpacity(1, duration);
  }

  *hideValues(duration: number = 0.4): ThreadGenerator {
    yield* this.setValuesOpacity(0, duration);
  }
}
