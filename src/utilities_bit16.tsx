import { Layout, Node, Rect, View2D } from '@motion-canvas/2d';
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

// Configuration for Bit16IntBlock
export interface Bit16IntBlockConfig {
  boxSize?: number;
  fontSize?: number;
  radius?: number;
  lineWidth?: number;
  position?: PossibleVector2;
  gap?: number;
  style?: 'default' | 'gray' | 'colored' | 'transparent';
  showValuesOnInit?: boolean;
}

// Class for representing 16-bit integers as bit blocks
export class Bit16IntBlock {
  private view: View2D;
  private config: Required<Bit16IntBlockConfig>;

  // Core components
  public container = createRef<Node>();
  private layout = createRef<Layout>();

  // Bit storage
  private bits: string;

  // Box and text references for direct manipulation
  private boxes: Rect[] = [];
  private texts: MyTxt[] = [];

  constructor(view: View2D, config: Bit16IntBlockConfig = {}) {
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
    this.bits = '0000000000000000';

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

    // Create 16 bit boxes
    for (let i = 0; i < 16; i++) {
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
        return Solarized.base01;
      default:
        return Solarized.background;
    }
  }

  private getStrokeForStyle(): string {
    switch (this.config.style) {
      case 'colored':
        return Solarized.blue;
      case 'transparent':
        return Solarized.base01;
      case 'gray':
        return Solarized.base01;
      default:
        return Solarized.base01;
    }
  }

  // Set the bits from a 16-bit binary string
  setFrom16BitBinary(binary: string): void {
    if (binary.length !== 16) {
      throw new Error(`Binary string must be exactly 16 bits, got ${binary.length}`);
    }
    this.bits = binary;
    // Update all text elements
    for (let i = 0; i < 16; i++) {
      this.texts[i].text(binary[i]);
    }
  }

  // Set the bits from a decimal number
  setFromDecimal(decimal: number): void {
    if (decimal < 0 || decimal > 65535) {
      throw new Error(`Decimal value must be between 0 and 65535, got ${decimal}`);
    }
    const binary = decimal.toString(2).padStart(16, '0');
    this.setFrom16BitBinary(binary);
  }

  // Get decimal value
  getDecimalValue(): number {
    return parseInt(this.bits, 2);
  }

  // Get specific bit
  getBit(index: number): string {
    if (index < 0 || index >= 16) {
      throw new Error(`Bit index must be between 0 and 15, got ${index}`);
    }
    return this.bits[index];
  }

  // Get all boxes for external manipulation
  getAllBoxes(): Rect[] {
    return this.boxes;
  }

  // Get all text elements
  getAllTexts(): MyTxt[] {
    return this.texts;
  }

  // Get the layout node
  getLayout(): Layout {
    return this.layout();
  }

  // Get total width
  getWidth(): number {
    return 16 * this.config.boxSize + 15 * this.config.gap;
  }

  // Animation methods
  *setOpacity(opacity: number, duration: number = 0.4): ThreadGenerator {
    yield* this.container().opacity(opacity, duration, easeInOutCubic);
  }

  *moveTo(position: Vector2, duration: number = 0.8): ThreadGenerator {
    yield* this.layout().position(position, duration, easeInOutCubic);
  }

  *changeStyle(
    style: 'default' | 'gray' | 'colored' | 'transparent',
    duration: number = 0.4,
  ): ThreadGenerator {
    this.config.style = style;
    const fill = this.getFillForStyle();
    const stroke = this.getStrokeForStyle();

    yield* all(
      ...this.boxes.map((box) => box.fill(fill, duration)),
      ...this.boxes.map((box) => box.stroke(stroke, duration)),
    );
  }

  *setValuesOpacity(opacity: number, duration: number = 0.4): ThreadGenerator {
    yield* all(...this.texts.map((text) => text.opacity(opacity, duration)));
  }

  *slideInFrom(
    direction: 'left' | 'right' | 'up' | 'down',
    duration: number = 0.8,
  ): ThreadGenerator {
    yield* slideIn(this.layout(), direction, duration);
  }

  *showValues(duration: number = 0.4): ThreadGenerator {
    yield* this.setValuesOpacity(1, duration);
  }

  *hideValues(duration: number = 0.4): ThreadGenerator {
    yield* this.setValuesOpacity(0, duration);
  }
}
