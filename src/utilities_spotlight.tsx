import { Circle, Layout, Node, Rect, View2D } from '@motion-canvas/2d';
// Import 'all' for the moveAndResize method
import {
  all,
  createRef,
  Reference,
  ThreadGenerator,
  Vector2,
} from '@motion-canvas/core';

import { DEFAULT_SPOTLIGHT_DIM_OPACITY } from './utilities_multispotlight';

export interface SpotlightConfig {
  /**
   * Initial width of the spotlight rectangle
   * @default 400
   */
  initialWidth?: number;

  /**
   * Initial height of the spotlight rectangle
   * @default 300
   */
  initialHeight?: number;

  /**
   * Initial position of the spotlight
   * @default Vector2.zero
   */
  initialPosition?: Vector2;

  /**
   * Opacity of the dimming overlay
   * @default DEFAULT_SPOTLIGHT_DIM_OPACITY (0.5)
   */
  dimOpacity?: number;

  /**
   * Color of the dimming overlay
   * @default 'rgba(0, 0, 0, 0.7)'
   */
  dimColor?: string;

  /**
   * Whether to show a border around the spotlight
   * @default true
   */
  showBorder?: boolean;

  /**
   * Border color
   * @default 'rgba(255, 255, 255, 0.3)'
   */
  borderColor?: string;

  /**
   * Border width
   * @default 2
   */
  borderWidth?: number;

  /**
   * Z-index of the spotlight system
   * @default 100
   */
  zIndex?: number;

  /**
   * Shape of the spotlight ('rect' or 'circle')
   * @default 'rect'
   */
  shape?: 'rect' | 'circle';
}

export class Spotlight {
  private view: View2D;
  private config: Required<SpotlightConfig>;

  // References to the spotlight components
  public spotlightCenter = createRef<Layout>();
  public spotlightHole = createRef<Rect | Circle>();
  public dimmedLayer = createRef<Layout>();

  constructor(view: View2D, config: SpotlightConfig = {}) {
    this.view = view;

    // Set defaults
    this.config = {
      initialWidth: config.initialWidth ?? 400,
      initialHeight: config.initialHeight ?? 300,
      initialPosition: config.initialPosition ?? Vector2.zero,
      dimOpacity: config.dimOpacity ?? DEFAULT_SPOTLIGHT_DIM_OPACITY,
      dimColor:
        config.dimColor ??
        `rgba(0, 0, 0, ${config.dimOpacity ?? DEFAULT_SPOTLIGHT_DIM_OPACITY})`,
      showBorder: config.showBorder ?? true,
      borderColor: config.borderColor ?? 'rgba(255, 255, 255, 0.3)',
      borderWidth: config.borderWidth ?? 2,
      zIndex: config.zIndex ?? 100,
      shape: config.shape ?? 'rect',
    };

    this.create();
  }

  private create() {
    this.view.add(
      <Layout
        ref={this.spotlightCenter}
        position={this.config.initialPosition}
        zIndex={this.config.zIndex}
      >
        {/* Dimmed layer with hole */}
        <Layout ref={this.dimmedLayer} cache>
          {/* Dark overlay that covers everything */}
          <Rect
            width={1920}
            height={1080}
            fill={this.config.dimColor}
            // Position compensation to keep overlay fixed while spotlight moves
            position={() => this.spotlightCenter().position().scale(-1)}
          />

          {/* The hole that punches through the dark overlay */}
          {this.config.shape === 'circle' ? (
            <Circle
              ref={this.spotlightHole as Reference<Circle>}
              size={Math.max(this.config.initialWidth, this.config.initialHeight)}
              fill={'#000000'}
              compositeOperation={'destination-out'}
            />
          ) : (
            <Rect
              ref={this.spotlightHole as Reference<Rect>}
              width={this.config.initialWidth}
              height={this.config.initialHeight}
              fill={'#000000'}
              compositeOperation={'destination-out'}
            />
          )}
        </Layout>

        {/* Optional: Visual indicator for the spotlight border */}
        {this.config.showBorder &&
          (this.config.shape === 'circle' ? (
            <Circle
              size={() => (this.spotlightHole() as Circle).size()}
              stroke={this.config.borderColor}
              lineWidth={this.config.borderWidth}
              fill={'rgba(0, 0, 0, 0)'}
            />
          ) : (
            <Rect
              width={() => (this.spotlightHole() as Rect).width()}
              height={() => (this.spotlightHole() as Rect).height()}
              stroke={this.config.borderColor}
              lineWidth={this.config.borderWidth}
              fill={'rgba(0, 0, 0, 0)'}
            />
          ))}
      </Layout>,
    );
  }

  /**
   * Move the spotlight to a new position
   * @param position Target position
   * @param duration Animation duration
   * @param timingFunction Timing function for the animation
   */
  public *moveTo(
    position: Vector2,
    duration: number = 1,
    timingFunction?: (t: number) => number,
  ): ThreadGenerator {
    yield* this.spotlightCenter().position(position, duration, timingFunction);
  }

  /**
   * Resize the spotlight
   * @param size New size (width and height for rect, or diameter for circle)
   * @param duration Animation duration
   * @param timingFunction Timing function for the animation
   */
  public *resize(
    size: number | [number, number],
    duration: number = 1,
    timingFunction?: (t: number) => number,
  ): ThreadGenerator {
    if (this.config.shape === 'circle') {
      const diameter = Array.isArray(size) ? Math.max(size[0], size[1]) : size;
      yield* (this.spotlightHole() as Circle).size(diameter, duration, timingFunction);
    } else {
      yield* (this.spotlightHole() as Rect).size(size, duration, timingFunction);
    }
  }

  /**
   * Move and resize the spotlight simultaneously
   * @param position Target position
   * @param size New size
   * @param duration Animation duration
   * @param timingFunction Timing function for the animation
   */
  public *moveAndResize(
    position: Vector2,
    size: number | [number, number],
    duration: number = 1,
    timingFunction?: (t: number) => number,
  ): ThreadGenerator {
    yield* all(
      this.moveTo(position, duration, timingFunction),
      this.resize(size, duration, timingFunction),
    );
  }

  /**
   * Hide the spotlight (fade out)
   * @param duration Animation duration
   * @param timingFunction Timing function for the animation
   */
  public *hide(
    duration: number = 1,
    timingFunction?: (t: number) => number,
  ): ThreadGenerator {
    yield* this.spotlightCenter().opacity(0, duration, timingFunction);
  }

  /**
   * Show the spotlight (fade in)
   * @param duration Animation duration
   * @param timingFunction Timing function for the animation
   */
  public *show(
    duration: number = 1,
    timingFunction?: (t: number) => number,
  ): ThreadGenerator {
    yield* this.spotlightCenter().opacity(1, duration, timingFunction);
  }

  /**
   * Get the current position of the spotlight
   */
  public getPosition(): Vector2 {
    return this.spotlightCenter().position();
  }

  /**
   * Get the current size of the spotlight
   */
  public getSize(): number | [number, number] {
    if (this.config.shape === 'circle') {
      return (this.spotlightHole() as Circle).size();
    } else {
      const rect = this.spotlightHole() as Rect;
      return [rect.width(), rect.height()];
    }
  }
}

/**
 * Create a spotlight effect on the scene
 * @param view The view to add the spotlight to
 * @param config Configuration options for the spotlight
 * @returns A Spotlight instance with methods to control the spotlight
 *
 * @example
 * ```typescript
 * const spotlight = new Spotlight(view, {
 *   initialWidth: 300,
 *   initialHeight: 200,
 *   shape: 'rect',
 *   showBorder: true
 * });
 *
 * yield* spotlight.moveTo(new Vector2(100, 100), 1.5);
 * yield* spotlight.resize([400, 300], 1);
 * ```
 */
export function createSpotlight(view: View2D, config?: SpotlightConfig): Spotlight {
  return new Spotlight(view, config);
}
