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
  
  // Box references for direct manipulation
  private signBoxes: Rect[] = [];
  private exponentBoxes: Rect[] = [];
  private mantissaBoxes: Rect[] = [];
  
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
        sign: config.colors?.sign ?? Solarized.green,
        exponent: config.colors?.exponent ?? Solarized.magenta,
        mantissa: config.colors?.mantissa ?? Solarized.yellow,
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
    for (let i = 0; i < 8; i++) {
      this.createBitBox(this.exponentGroup(), this.exponentBits[i], 'exponent');
    }
    
    // Create mantissa bits (23 boxes)
    for (let i = 0; i < 23; i++) {
      this.createBitBox(this.mantissaGroup(), this.mantissaBits[i], 'mantissa');
    }
  }
  
  private createBitBox(parent: Layout, bit: string, type: 'sign' | 'exponent' | 'mantissa'): void {
    const box = createRef<Rect>();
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
      >
        <MyTxt 
          text={bit} 
          fontSize={this.config.fontSize} 
          fill={Solarized.text}
          textAlign={'center'}
        />
      </Rect>
    );
    
    // Store reference in appropriate array
    if (type === 'sign') {
      this.signBoxes.push(box());
    } else if (type === 'exponent') {
      this.exponentBoxes.push(box());
    } else {
      this.mantissaBoxes.push(box());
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
      case 'gray':
      case 'transparent': return Solarized.base01;
      default: return Solarized.base01;
    }
  }
  
  // Data manipulation methods
  setBits(sign: string, exponent: string, mantissa: string): void {
    this.signBit = sign;
    this.exponentBits = exponent;
    this.mantissaBits = mantissa;
    
    // Update text content
    if (this.signBoxes[0]) {
      (this.signBoxes[0].children()[0] as MyTxt).text(sign);
    }
    
    for (let i = 0; i < Math.min(8, exponent.length); i++) {
      if (this.exponentBoxes[i]) {
        (this.exponentBoxes[i].children()[0] as MyTxt).text(exponent[i]);
      }
    }
    
    for (let i = 0; i < Math.min(23, mantissa.length); i++) {
      if (this.mantissaBoxes[i]) {
        (this.mantissaBoxes[i].children()[0] as MyTxt).text(mantissa[i]);
      }
    }
  }
  
  setFromFloat(value: number): void {
    // Convert float to IEEE 754 binary representation
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);
    view.setFloat32(0, value);
    const bits = view.getUint32(0);
    
    const signBit = (bits >>> 31).toString();
    const exponentBits = ((bits >>> 23) & 0xFF).toString(2).padStart(8, '0');
    const mantissaBits = (bits & 0x7FFFFF).toString(2).padStart(23, '0');
    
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
  
  *remove(duration: number = 0.8): ThreadGenerator {
    yield* this.fadeOut(duration);
    this.container().remove();
  }
}