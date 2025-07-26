import { Circle, Line, Layout, Node, View2D } from '@motion-canvas/2d';
import { 
  all, 
  createRef, 
  easeInOutCubic, 
  ThreadGenerator, 
  Vector2 
} from '@motion-canvas/core';
import { Solarized } from './utilities';

export interface LensConfig {
  radius?: number;
  stroke?: number;
  color?: 'blue' | 'red' | string;
  initialPosition?: Vector2;
}

export interface LensLayer {
  name: string;
  backgroundColor?: string;
  content: Node;
  opacity?: number;
}

export class LensSystem {
  private view: View2D;
  private backgroundContent: Node;
  private config: Required<LensConfig>;
  private layers: Map<string, LensLayer> = new Map();
  
  // Core lens components
  private lens = createRef<Layout>();
  private lensCircle = createRef<Circle>();
  private lensHandle = createRef<Line>();
  private eraseCircle = createRef<Circle>();
  private opaqueBackground = createRef<Circle>();
  private layerNodes: Map<string, Node> = new Map();
  
  constructor(view: View2D, backgroundContent: Node, config: LensConfig = {}) {
    this.view = view;
    this.backgroundContent = backgroundContent;
    
    // Set defaults
    this.config = {
      radius: config.radius ?? 300,
      stroke: config.stroke ?? 12,
      color: config.color ?? 'blue',
      initialPosition: config.initialPosition ?? new Vector2(-800, 0)
    };
    
    this.initializeLensSystem();
  }
  
  private initializeLensSystem() {
    // Layer 1: Background content is already added by user
    
    // Layer 2: Hole cutter - creates transparency in background
    this.view.add(
      <Circle
        ref={this.eraseCircle}
        size={this.config.radius * 2}
        fill={'#000000'}
        compositeOperation={'destination-out'}
        position={() => this.lens().position()}
        opacity={0}
      />
    );
    
    // Layer 3: Opaque background to block bleed-through
    this.view.add(
      <Circle
        ref={this.opaqueBackground}
        size={this.config.radius * 2}
        fill={Solarized.background}
        position={() => this.lens().position()}
        opacity={0}
      />
    );
    
    // Visual lens (circle + handle) - added last so it's on top
    const color = this.getColor(this.config.color);
    const fillColor = this.getFillColor(this.config.color);
    
    this.view.add(
      <Layout ref={this.lens} cache opacity={0} position={this.config.initialPosition}>
        <Circle
          ref={this.lensCircle}
          size={this.config.radius * 2}
          stroke={color}
          lineWidth={this.config.stroke}
          fill={fillColor}
        />
        <Line
          ref={this.lensHandle}
          points={[
            [this.config.radius * 0.7, this.config.radius * 0.7],
            [this.config.radius * 1.7, this.config.radius * 1.7],
          ]}
          stroke={color}
          lineWidth={this.config.stroke}
          lineCap="round"
        />
      </Layout>
    );
  }
  
  addLayer(layer: LensLayer): void {
    this.layers.set(layer.name, layer);
    
    // Create masked node for this layer
    const layerNode = createRef<Node>();
    
    this.view.add(
      <Node ref={layerNode} cache opacity={0}>
        {/* Colored background circle */}
        {layer.backgroundColor && (
          <Circle
            size={this.config.radius * 2}
            fill={layer.backgroundColor}
            position={() => this.lens().position()}
          />
        )}
        
        {/* Layer content */}
        {layer.content}
        
        {/* Circular mask - clips everything to lens shape */}
        <Circle
          size={this.config.radius * 2}
          fill={'#ffffff'}
          compositeOperation={'destination-in'}
          position={() => this.lens().position()}
        />
      </Node>
    );
    
    // Store the node reference after adding it to the view
    this.layerNodes.set(layer.name, layerNode());
  }
  
  *show(duration: number = 0.8): ThreadGenerator {
    yield* all(
      this.lens().opacity(1, duration),
      this.eraseCircle().opacity(1, duration),
      this.opaqueBackground().opacity(1, duration),
    );
  }
  
  *hide(duration: number = 0.8): ThreadGenerator {
    yield* all(
      this.lens().opacity(0, duration),
      this.eraseCircle().opacity(0, duration),
      this.opaqueBackground().opacity(0, duration),
      ...Array.from(this.layerNodes.values()).map(node => node.opacity(0, duration))
    );
  }
  
  *moveTo(position: Vector2, duration: number = 1.5): ThreadGenerator {
    yield* this.lens().position(position, duration, easeInOutCubic);
  }
  
  *switchToLayer(layerName: string, duration: number = 1.0): ThreadGenerator {
    const layer = this.layers.get(layerName);
    if (!layer) {
      throw new Error(`Layer "${layerName}" not found`);
    }
    
    const layerNode = this.layerNodes.get(layerName);
    if (!layerNode) {
      throw new Error(`Layer node "${layerName}" not found`);
    }
    
    // Hide all other layers and show this one
    const otherLayers = Array.from(this.layerNodes.entries())
      .filter(([name]) => name !== layerName)
      .map(([, node]) => node.opacity(0, duration));
    
    // Also update lens color if needed
    const color = this.getColor(this.config.color);
    const fillColor = this.getFillColor(this.config.color);
    
    yield* all(
      layerNode.opacity(layer.opacity ?? 1, duration),
      ...otherLayers
    );
  }
  
  *changeColor(color: 'blue' | 'red' | string, duration: number = 1.0): ThreadGenerator {
    this.config.color = color;
    const newColor = this.getColor(color);
    const newFillColor = this.getFillColor(color);
    
    yield* all(
      this.lensCircle().stroke(newColor, duration),
      this.lensHandle().stroke(newColor, duration),
      this.lensCircle().fill(newFillColor, duration),
    );
  }
  
  private getColor(color: string): string {
    switch (color) {
      case 'blue': return Solarized.blue;
      case 'red': return Solarized.red;
      default: return color;
    }
  }
  
  private getFillColor(color: string): string {
    switch (color) {
      case 'blue': return 'rgba(38, 139, 210, 0.20)';
      case 'red': return 'rgba(220, 50, 47, 0.20)';
      default: return color + '33'; // Add some transparency
    }
  }
  
  // Get lens position for external use
  getPosition(): Vector2 {
    return this.lens().position();
  }
  
  // Get lens reference for advanced usage
  getLensRef() {
    return this.lens;
  }
}