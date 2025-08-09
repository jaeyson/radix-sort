import { Circle, Layout, Line, Node, View2D } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeInOutCubic,
  ThreadGenerator,
  Vector2,
} from '@motion-canvas/core';

import { Solarized } from './utilities';

export interface LensConfig {
  radius?: number;
  stroke?: number;
  color?: 'blue' | 'red' | string;
  initialPosition?: Vector2;
}

export interface LensLayerOpts {
  backgroundInside?: string;
  buildInside?: (container: Node) => void;
  buildOutside?: (container: Node) => void;
  initialOpacity?: number;
}

export class LensSystem {
  private view: View2D;
  private config: Required<LensConfig>;
  private layers: Map<string, { inside: Node; outside: Node }> = new Map();

  // Shared lens state
  private center = createRef<Layout>();
  private ring = createRef<Circle>();
  private handle = createRef<Line>();

  // INSIDE subtree: clipped by the circle
  private insideClip = createRef<Circle>();
  private insideStatic = createRef<Layout>(); // NEW: lens-local, not compensated
  private insideRoot = createRef<Layout>();

  // OUTSIDE subtree: cached; we erase the circle area from it
  private outsideRoot = createRef<Layout>();
  private outsideHole = createRef<Circle>();
  private outsideLayers = createRef<Layout>();

  constructor(view: View2D, config: LensConfig = {}) {
    this.view = view;

    // Set defaults
    this.config = {
      radius: config.radius ?? 300,
      stroke: config.stroke ?? 12,
      color: config.color ?? 'blue',
      initialPosition: config.initialPosition ?? new Vector2(-800, 0),
    };

    this.initializeLensSystem();
  }

  private initializeLensSystem() {
    const color = this.getColor(this.config.color);
    const fillColor = this.getFillColor(this.config.color);

    this.view.add(
      <Layout
        ref={this.center}
        opacity={0}
        position={this.config.initialPosition}
        zIndex={1000}
      >
        {/* --- INSIDE: clip to the lens --- */}
        <Circle ref={this.insideClip} size={this.config.radius * 2} clip>
          {/* lens-local stuff (tints, guides) */}
          <Layout ref={this.insideStatic} />
          {/* world-compensated content */}
          <Layout
            ref={this.insideRoot}
            position={() => this.center().position().scale(-1)}
          />
        </Circle>

        {/* --- OUTSIDE: cached layer, punch a hole with destination-out --- */}
        <Layout ref={this.outsideRoot} cache>
          {/* compensate content so it remains in world space */}
          <Layout
            ref={this.outsideLayers}
            position={() => this.center().position().scale(-1)}
          />
          {/* hole MUST be at lens local (0,0); it's a child of 'center' via 'outsideRoot' */}
          <Circle
            ref={this.outsideHole}
            size={this.config.radius * 2}
            fill={'#000'}
            compositeOperation={'destination-out'}
          />
        </Layout>

        {/* ring + handle at lens local (0,0). Do NOT add center().position() here */}
        <Circle
          ref={this.ring}
          size={this.config.radius * 2}
          stroke={color}
          lineWidth={this.config.stroke}
          fill={fillColor}
        />
        <Line
          ref={this.handle}
          points={[
            [this.config.radius * 0.7, this.config.radius * 0.7],
            [this.config.radius * 1.7, this.config.radius * 1.7],
          ]}
          stroke={color}
          lineWidth={this.config.stroke}
          lineCap="round"
        />
      </Layout>,
    );
  }

  // Add a layer: supply two builders so you can add DIFFERENT nodes to inside/outside
  addLayer(name: string, opts: LensLayerOpts): void {
    // INSIDE
    const inside = createRef<Node>();
    this.insideRoot().add(<Node ref={inside} opacity={opts.initialOpacity ?? 0} />);
    //inside().add(<Rect fill={Solarized.background} size={5000} zIndex={-100000}/>);
    opts.buildInside?.(inside());

    // Put the inside background under insideStatic so it is centered in the lens
    if (opts.backgroundInside) {
      this.insideStatic().add(
        <Circle
          size={() => this.insideClip().size()}
          fill={opts.backgroundInside}
          opacity={opts.initialOpacity ?? 0}
        />,
      );
    }

    // OUTSIDE
    const outside = createRef<Node>();
    this.outsideLayers().add(<Node ref={outside} opacity={opts.initialOpacity ?? 0} />);
    opts.buildOutside?.(outside());

    // Store refs for switchToLayer, etc.
    this.layers.set(name, { inside: inside(), outside: outside() });
  }

  *show(duration: number = 0.8): ThreadGenerator {
    yield* this.center().opacity(1, duration);
  }

  *hide(duration: number = 0.8): ThreadGenerator {
    yield* all(
      this.center().opacity(0, duration),
      ...Array.from(this.layers.values()).flatMap((layer) => [
        layer.inside.opacity(0, duration),
        layer.outside.opacity(0, duration),
      ]),
    );
  }

  *moveTo(position: Vector2, duration: number = 1.5): ThreadGenerator {
    yield* this.center().position(position, duration, easeInOutCubic);
  }

  *switchToLayer(layerName: string, duration: number = 1.0): ThreadGenerator {
    const targetLayer = this.layers.get(layerName);
    if (!targetLayer) {
      throw new Error(`Layer "${layerName}" not found`);
    }

    // Hide all other layers and show this one
    const otherLayers = Array.from(this.layers.entries())
      .filter(([name]) => name !== layerName)
      .flatMap(([, layer]) => [
        // Only switch INSIDE content; keep OUTSIDE persistent so world content
        // (e.g., gray blocks) remains visible and masked across layers
        layer.inside.opacity(0, duration),
      ]);

    yield* all(targetLayer.inside.opacity(1, duration), ...otherLayers);
  }

  *changeColor(
    color: 'blue' | 'red' | string,
    duration: number = 1.0,
  ): ThreadGenerator {
    this.config.color = color;
    const newColor = this.getColor(color);
    const newFillColor = this.getFillColor(color);

    yield* all(
      this.ring().stroke(newColor, duration),
      this.handle().stroke(newColor, duration),
      this.ring().fill(newFillColor, duration),
    );
  }

  // Reparent a node into the OUTSIDE container of a specific layer
  addToOutside(layerName: string, node: Node): void {
    const targetLayer = this.layers.get(layerName);
    if (!targetLayer) {
      throw new Error(`Layer "${layerName}" not found`);
    }
    targetLayer.outside.add(node);
  }

  // Reparent a node into the INSIDE container of a specific layer
  addToInside(layerName: string, node: Node): void {
    const targetLayer = this.layers.get(layerName);
    if (!targetLayer) {
      throw new Error(`Layer "${layerName}" not found`);
    }
    targetLayer.inside.add(node);
  }

  private getColor(color: string): string {
    switch (color) {
      case 'blue':
        return Solarized.blue;
      case 'red':
        return Solarized.red;
      default:
        return color;
    }
  }

  private getFillColor(color: string): string {
    switch (color) {
      case 'blue':
        return 'rgba(38, 139, 210, 0.20)';
      case 'red':
        return 'rgba(220, 50, 47, 0.20)';
      default:
        return color + '33'; // Add some transparency
    }
  }

  // Get lens position for external use
  getPosition(): Vector2 {
    return this.center().position();
  }

  // Get lens reference for advanced usage
  getLensRef() {
    return this.center;
  }
}
