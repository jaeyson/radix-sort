import { Layout, Node, Rect, Txt, View2D } from '@motion-canvas/2d';
import { 
  all, 
  createRef, 
  easeInOutCubic, 
  ThreadGenerator, 
  Vector2 
} from '@motion-canvas/core';
import { Solarized } from './utilities';
import { MyTxt } from './utilities_text';

// IEEE 754 field size constants
export const IEEE754_FIELDS = {
  SIGN: 1,
  EXPONENT: 8,
  MANTISSA: 23,
  TOTAL: 32,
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
  exponentBits?: string; // 8 bits
  mantissaBits?: string; // 23 bits
  
  // Visual styling
  boxSize?: number;
  fontSize?: number;
  radius?: number;
  lineWidth?: number;
  
  // Layout
  position?: Vector2;
  gap?: number; // gap between groups
  innerGap?: number; // gap within groups
  
  // Visual state
  style?: 'default' | 'gray' | 'colored' | 'transparent';
  colors?: {
    sign?: string;
    exponent?: string;
    mantissa?: string;
  };
}

export class Bit32Block {
  private view: View2D;
  private config: Required<Bit32BlockConfig>;
  
  // Core components
  private container = createRef<Node>();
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
      exponentBits: config.exponentBits ?? '01111111', // 8 bits
      mantissaBits: config.mantissaBits ?? '00000000000000000000000', // 23 bits
      boxSize: config.boxSize ?? 35,
      fontSize: config.fontSize ?? 24,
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
      }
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
          <Layout ref={this.signGroup} layout direction={'row'} gap={this.config.innerGap} />
          <Layout ref={this.exponentGroup} layout direction={'row'} gap={this.config.innerGap} />
          <Layout ref={this.mantissaGroup} layout direction={'row'} gap={this.config.innerGap} />
        </Layout>
      </Node>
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
  
  private createBitBox(parent: Layout, bit: string, type: 'sign' | 'exponent' | 'mantissa'): void {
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
        />
      </Rect>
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
      case 'colored': return color;
      case 'transparent': return 'rgba(0,0,0,0)';
      case 'gray': return 'rgba(0,0,0,0)';
      case 'default': return Solarized.base2;
      default: return Solarized.base2;
    }
  }
  
  private getStrokeForStyle(): string {
    switch (this.config.style) {
      case 'gray': return Solarized.base00;
      case 'transparent': return Solarized.base01;
      case 'colored': return Solarized.base1;
      case 'default': return Solarized.base01;
      default: return Solarized.base01;
    }
  }
  
  // Data manipulation methods
  setBits(sign: string, exponent: string, mantissa: string): void {
    // Validate bit lengths
    if (sign.length !== IEEE754_FIELDS.SIGN) {
      throw new Error(`Sign bit must be exactly ${IEEE754_FIELDS.SIGN} bit, got ${sign.length}`);
    }
    if (exponent.length !== IEEE754_FIELDS.EXPONENT) {
      throw new Error(`Exponent must be exactly ${IEEE754_FIELDS.EXPONENT} bits, got ${exponent.length}`);
    }
    if (mantissa.length !== IEEE754_FIELDS.MANTISSA) {
      throw new Error(`Mantissa must be exactly ${IEEE754_FIELDS.MANTISSA} bits, got ${mantissa.length}`);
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
    // Convert float to IEEE 754 binary representation (big-endian)
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);
    view.setFloat32(0, value, false); // false = big-endian
    const bits = view.getUint32(0, false); // false = big-endian
    
    const signBit = (bits >>> 31).toString();
    const exponentBits = ((bits >>> 23) & 0xFF).toString(2).padStart(IEEE754_FIELDS.EXPONENT, '0');
    const mantissaBits = (bits & 0x7FFFFF).toString(2).padStart(IEEE754_FIELDS.MANTISSA, '0');
    
    this.setBits(signBit, exponentBits, mantissaBits);
  }
  
  setFromInteger(value: number): void {
    // Convert integer to binary (32-bit)
    const bits = value >>> 0; // Ensure unsigned 32-bit
    const binaryString = bits.toString(2).padStart(32, '0');
    
    const signBit = binaryString.substring(0, 1);
    const exponentBits = binaryString.substring(1, 9);
    const mantissaBits = binaryString.substring(9, 32);
    
    this.setBits(signBit, exponentBits, mantissaBits);
  }
  
  getBits(): { sign: string, exponent: string, mantissa: string } {
    return {
      sign: this.signBit,
      exponent: this.exponentBits,
      mantissa: this.mantissaBits
    };
  }
  
  // Visual state methods
  *applyStyle(style: 'default' | 'gray' | 'colored' | 'transparent', duration: number = 0.5): ThreadGenerator {
    this.config.style = style;
    
    const allBoxes = [...this.signBoxes, ...this.exponentBoxes, ...this.mantissaBoxes];
    const signColor = this.getColorForType('sign');
    const exponentColor = this.getColorForType('exponent');
    const mantissaColor = this.getColorForType('mantissa');
    
    yield* all(
      // Sign boxes
      ...this.signBoxes.map(box => all(
        box.fill(this.getFillForStyle(signColor), duration),
        box.stroke(this.getStrokeForStyle(), duration)
      )),
      // Exponent boxes
      ...this.exponentBoxes.map(box => all(
        box.fill(this.getFillForStyle(exponentColor), duration),
        box.stroke(this.getStrokeForStyle(), duration)
      )),
      // Mantissa boxes
      ...this.mantissaBoxes.map(box => all(
        box.fill(this.getFillForStyle(mantissaColor), duration),
        box.stroke(this.getStrokeForStyle(), duration)
      ))
    );
  }
  
  *setColors(colors: { sign?: string, exponent?: string, mantissa?: string }, duration: number = 0.5): ThreadGenerator {
    if (colors.sign) this.config.colors.sign = colors.sign;
    if (colors.exponent) this.config.colors.exponent = colors.exponent;
    if (colors.mantissa) this.config.colors.mantissa = colors.mantissa;
    
    // Only update fills if we're in colored mode
    if (this.config.style === 'colored') {
      yield* this.applyStyle('colored', duration);
    }
  }

  *applyIEEE754Colors(duration: number = 0.5): ThreadGenerator {
    yield* this.setColors({
      sign: IEEE754_COLORS.sign,
      exponent: IEEE754_COLORS.exponent,
      mantissa: IEEE754_COLORS.mantissa
    }, duration);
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
  
  *setGaps(betweenGroups: number, withinGroups: number, duration: number = 0.5): ThreadGenerator {
    this.config.gap = betweenGroups;
    this.config.innerGap = withinGroups;
    
    yield* all(
      this.layout().gap(betweenGroups, duration),
      this.signGroup().gap(withinGroups, duration),
      this.exponentGroup().gap(withinGroups, duration),
      this.mantissaGroup().gap(withinGroups, duration)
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
  *slideIn(fromDirection: 'left' | 'right' | 'top' | 'bottom', duration: number = 1.2): ThreadGenerator {
    const startPosition = this.getOffscreenPosition(fromDirection);
    this.layout().position(startPosition);
    
    yield* all(
      this.container().opacity(1, duration * 0.7),
      this.layout().position(this.config.position, duration, easeInOutCubic)
    );
  }
  
  private getOffscreenPosition(direction: 'left' | 'right' | 'top' | 'bottom'): Vector2 {
    const screenSize = this.view.size();
    const currentPos = this.config.position;
    
    switch (direction) {
      case 'left': return new Vector2(-screenSize.x / 2 - 200, currentPos.y);
      case 'right': return new Vector2(screenSize.x / 2 + 200, currentPos.y);
      case 'top': return new Vector2(currentPos.x, -screenSize.y / 2 - 200);
      case 'bottom': return new Vector2(currentPos.x, screenSize.y / 2 + 200);
    }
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
}