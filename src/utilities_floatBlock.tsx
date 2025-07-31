import { Layout, Node, Rect, View2D } from '@motion-canvas/2d';
import { all, createRef, ThreadGenerator, Vector2 } from '@motion-canvas/core';

import { Solarized } from './utilities';
import { Bit32Block, IEEE754_COLORS, type Bit32BlockConfig } from './utilities_bit32';
import { MyTxt } from './utilities_text';

// Re-export IEEE754_COLORS for convenience
export { IEEE754_COLORS } from './utilities_bit32';

// Extended interface for variable-width float blocks
export interface FloatBlockConfig
  extends Omit<Bit32BlockConfig, 'signBit' | 'exponentBits' | 'mantissaBits'> {
  signBit?: string;
  exponentBits?: string;
  mantissaBits?: string;
}

// 8-bit float (using parent Bit32Block directly)
export class FloatBlock8 extends Bit32Block {
  // Add setFromBinary method for consistency with other FloatBlock classes
  setFromBinary(binary: string): void {
    if (binary.length !== 8) {
      throw new Error(`Binary string must be exactly 8 bits, got ${binary.length}`);
    }
    this.setFrom8BitBinary(binary);
  }
}

// For other float sizes, we'll create from scratch since Bit32Block is hardcoded for 8-bit
// Base class for 16, 32, and 64-bit floats
export abstract class VariableFloatBlock {
  protected view: View2D;
  protected config: Required<FloatBlockConfig>;

  // Core components
  public container = createRef<Node>();
  protected layout = createRef<Layout>();
  protected signGroup = createRef<Layout>();
  protected exponentGroup = createRef<Layout>();
  protected mantissaGroup = createRef<Layout>();

  // Bit storage
  protected signBit: string;
  protected exponentBits: string;
  protected mantissaBits: string;

  // Box and text references
  protected signBoxes: Rect[] = [];
  protected exponentBoxes: Rect[] = [];
  protected mantissaBoxes: Rect[] = [];
  protected signTexts: MyTxt[] = [];
  protected exponentTexts: MyTxt[] = [];
  protected mantissaTexts: MyTxt[] = [];

  // Field sizes - override in subclasses using getters
  protected abstract get SIGN_BITS(): number;
  protected abstract get EXPONENT_BITS(): number;
  protected abstract get MANTISSA_BITS(): number;

  constructor(view: View2D, config: FloatBlockConfig = {}) {
    this.view = view;

    // Set defaults (use concrete methods to get bit counts)
    this.config = {
      signBit: config.signBit ?? '0',
      exponentBits: config.exponentBits ?? '0'.repeat(this.getExponentBits()),
      mantissaBits: config.mantissaBits ?? '0'.repeat(this.getMantissaBits()),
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
    this.signBit = this.config.signBit
      .padEnd(this.getSignBits(), '0')
      .slice(0, this.getSignBits());
    this.exponentBits = this.config.exponentBits
      .padEnd(this.getExponentBits(), '0')
      .slice(0, this.getExponentBits());
    this.mantissaBits = this.config.mantissaBits
      .padEnd(this.getMantissaBits(), '0')
      .slice(0, this.getMantissaBits());

    this.createBlocks();
  }

  // Concrete methods to access bit counts
  protected getSignBits(): number {
    return this.SIGN_BITS;
  }
  protected getExponentBits(): number {
    return this.EXPONENT_BITS;
  }
  protected getMantissaBits(): number {
    return this.MANTISSA_BITS;
  }

  protected createBlocks(): void {
    // Override in subclasses for custom layouts
    // Default implementation for single-row layouts
    this.view.add(
      <Node ref={this.container} opacity={1}>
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

    // Create sign bits
    for (let i = 0; i < this.getSignBits(); i++) {
      this.createBitBox(this.signGroup(), this.signBit[i] || '0', 'sign');
    }

    // Create exponent bits
    for (let i = 0; i < this.getExponentBits(); i++) {
      this.createBitBox(this.exponentGroup(), this.exponentBits[i] || '0', 'exponent');
    }

    // Create mantissa bits
    for (let i = 0; i < this.getMantissaBits(); i++) {
      this.createBitBox(this.mantissaGroup(), this.mantissaBits[i] || '0', 'mantissa');
    }
  }

  protected createBitBox(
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

    // Store references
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

  // Generic binary setter
  setFromBinary(binary: string): void {
    const totalBits =
      this.getSignBits() + this.getExponentBits() + this.getMantissaBits();
    if (binary.length !== totalBits) {
      throw new Error(
        `Binary string must be exactly ${totalBits} bits, got ${binary.length}`,
      );
    }

    const signBit = binary.substring(0, this.getSignBits());
    const exponentBits = binary.substring(
      this.getSignBits(),
      this.getSignBits() + this.getExponentBits(),
    );
    const mantissaBits = binary.substring(this.getSignBits() + this.getExponentBits());

    this.setBits(signBit, exponentBits, mantissaBits);
  }

  setBits(sign: string, exponent: string, mantissa: string): void {
    // Validate bit lengths
    if (sign.length !== this.getSignBits()) {
      throw new Error(
        `Sign bit must be exactly ${this.getSignBits()} bit(s), got ${sign.length}`,
      );
    }
    if (exponent.length !== this.getExponentBits()) {
      throw new Error(
        `Exponent must be exactly ${this.getExponentBits()} bits, got ${exponent.length}`,
      );
    }
    if (mantissa.length !== this.getMantissaBits()) {
      throw new Error(
        `Mantissa must be exactly ${this.getMantissaBits()} bits, got ${mantissa.length}`,
      );
    }

    this.signBit = sign;
    this.exponentBits = exponent;
    this.mantissaBits = mantissa;

    // Update text content
    for (let i = 0; i < this.getSignBits() && i < this.signTexts.length; i++) {
      this.signTexts[i].text(sign[i]);
    }

    for (let i = 0; i < this.getExponentBits() && i < this.exponentTexts.length; i++) {
      this.exponentTexts[i].text(exponent[i]);
    }

    for (let i = 0; i < this.getMantissaBits() && i < this.mantissaTexts.length; i++) {
      this.mantissaTexts[i].text(mantissa[i]);
    }
  }

  // Animation methods to match Bit32Block interface
  *fadeIn(duration: number = 0.8): ThreadGenerator {
    yield* this.container().opacity(1, duration);
  }

  *fadeOut(duration: number = 0.8): ThreadGenerator {
    yield* this.container().opacity(0, duration);
  }

  *moveTo(position: Vector2, duration: number = 1.0): ThreadGenerator {
    this.config.position = position;
    yield* this.layout().position(position, duration);
  }

  *setOpacity(opacity: number, duration: number = 0.5): ThreadGenerator {
    yield* this.container().opacity(opacity, duration);
  }

  *applyStyle(
    style: 'default' | 'gray' | 'colored' | 'transparent',
    duration: number = 0.5,
  ): ThreadGenerator {
    this.config.style = style;

    const signColor = this.getColorForType('sign');
    const exponentColor = this.getColorForType('exponent');
    const mantissaColor = this.getColorForType('mantissa');

    yield* all(
      ...this.signBoxes.map((box) =>
        all(
          box.fill(this.getFillForStyle(signColor), duration),
          box.stroke(this.getStrokeForStyle(), duration),
        ),
      ),
      ...this.exponentBoxes.map((box) =>
        all(
          box.fill(this.getFillForStyle(exponentColor), duration),
          box.stroke(this.getStrokeForStyle(), duration),
        ),
      ),
      ...this.mantissaBoxes.map((box) =>
        all(
          box.fill(this.getFillForStyle(mantissaColor), duration),
          box.stroke(this.getStrokeForStyle(), duration),
        ),
      ),
    );
  }

  getNode(): Node {
    return this.container();
  }

  getLayout(): Layout {
    return this.layout();
  }
}

// 16-bit BFloat16
export class FloatBlock16 extends VariableFloatBlock {
  protected get SIGN_BITS() {
    return 1;
  }
  protected get EXPONENT_BITS() {
    return 8;
  }
  protected get MANTISSA_BITS() {
    return 7;
  }
}

// 32-bit float
export class FloatBlock32 extends VariableFloatBlock {
  protected get SIGN_BITS() {
    return 1;
  }
  protected get EXPONENT_BITS() {
    return 8;
  }
  protected get MANTISSA_BITS() {
    return 23;
  }
}

// 64-bit double (displayed as two rows)
export class FloatBlock64 extends VariableFloatBlock {
  protected get SIGN_BITS() {
    return 1;
  }
  protected get EXPONENT_BITS() {
    return 11;
  }
  protected get MANTISSA_BITS() {
    return 52;
  }

  protected createBlocks(): void {
    this.view.add(
      <Node ref={this.container} opacity={1}>
        <Layout
          ref={this.layout}
          layout
          direction={'column'}
          gap={10}
          position={this.config.position}
        >
          {/* First row: sign (1) + upper exponent (7) + upper mantissa (24) = 32 bits */}
          <Layout direction="row" gap={this.config.gap}>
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

          {/* Second row: lower exponent (4) + lower mantissa (28) = 32 bits */}
          <Layout direction="row" gap={this.config.gap} />
        </Layout>
      </Node>,
    );

    // Create sign bit (first row)
    for (let i = 0; i < this.getSignBits(); i++) {
      this.createBitBox(this.signGroup(), this.signBit[i] || '0', 'sign');
    }

    // Create upper 7 exponent bits (first row)
    for (let i = 0; i < 7; i++) {
      this.createBitBox(this.exponentGroup(), this.exponentBits[i] || '0', 'exponent');
    }

    // Create upper 24 mantissa bits (first row)
    for (let i = 0; i < 24; i++) {
      this.createBitBox(this.mantissaGroup(), this.mantissaBits[i] || '0', 'mantissa');
    }

    // Get second row
    const secondRow = this.layout().children()[1] as Layout;

    // Create layout containers for second row
    const lowerExponentGroup = createRef<Layout>();
    const lowerMantissaGroup = createRef<Layout>();

    secondRow.add(
      <>
        <Layout
          ref={lowerExponentGroup}
          layout
          direction={'row'}
          gap={this.config.innerGap}
        />
        <Layout
          ref={lowerMantissaGroup}
          layout
          direction={'row'}
          gap={this.config.innerGap}
        />
      </>,
    );

    // Create lower 4 exponent bits (second row)
    for (let i = 7; i < 11; i++) {
      this.createBitBox(lowerExponentGroup(), this.exponentBits[i] || '0', 'exponent');
    }

    // Create lower 28 mantissa bits (second row)
    for (let i = 24; i < 52; i++) {
      this.createBitBox(lowerMantissaGroup(), this.mantissaBits[i] || '0', 'mantissa');
    }
  }
}
