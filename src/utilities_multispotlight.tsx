import { Circle, Layout, Rect, View2D } from '@motion-canvas/2d';
import {
  all,
  createRef,
  Reference,
  ThreadGenerator,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

// Default spotlight dimming opacity used across all spotlight components
export const DEFAULT_SPOTLIGHT_DIM_OPACITY = 0.5;

export type HoleShape = 'rect' | 'circle';

export interface TargetConfig {
  ref: () => {
    position: () => Vector2;
    width: () => number;
    height: () => number;
  };
  pad?: number;
  shape?: HoleShape;
  border?: boolean;
  id?: string;
}

export interface SpotlightConfig {
  dimOpacity?: number;
  dimColor?: string;
  zIndex?: number;
  borderColor?: string;
  borderWidth?: number;
}

export class MultiSpotlight {
  private view: View2D;
  private overlay = createRef<Layout>();
  private dimColor: string;
  private borderColor: string;
  private borderWidth: number;
  private holes: {
    cfg: TargetConfig;
    holeRef: Reference<Rect | Circle>;
    borderRef?: Reference<Rect | Circle>;
  }[] = [];

  constructor(view: View2D, cfg: SpotlightConfig = {}) {
    this.view = view;
    this.dimColor =
      cfg.dimColor ?? `rgba(0,0,0,${cfg.dimOpacity ?? DEFAULT_SPOTLIGHT_DIM_OPACITY})`;
    this.borderColor = cfg.borderColor ?? 'rgba(255,255,255,0.4)';
    this.borderWidth = cfg.borderWidth ?? 2;

    // Create cached overlay with dark background
    this.view.add(
      <Layout ref={this.overlay} zIndex={cfg.zIndex ?? 100} opacity={0} cache>
        <Rect width={100000} height={100000} fill={this.dimColor} />
      </Layout>,
    );
  }

  /** Add a target without animation */
  public addTarget(cfg: TargetConfig) {
    const pad = cfg.pad ?? 0;
    const shape = cfg.shape ?? 'rect';
    const holeRef = createRef<Rect | Circle>();
    const borderRef = cfg.border ? createRef<Rect | Circle>() : undefined;

    // Add hole
    this.overlay().add(
      shape === 'circle' ? (
        <Circle
          ref={holeRef as Reference<Circle>}
          compositeOperation="destination-out"
          size={() => Math.max(cfg.ref().width(), cfg.ref().height()) + 2 * pad}
          position={() => cfg.ref().position()}
          fill={'#000'}
        />
      ) : (
        <Rect
          ref={holeRef as Reference<Rect>}
          compositeOperation="destination-out"
          width={() => cfg.ref().width() + 2 * pad}
          height={() => cfg.ref().height() + 2 * pad}
          position={() => cfg.ref().position()}
          fill={'#000'}
        />
      ),
    );

    // Add optional border
    if (borderRef) {
      this.overlay().add(
        shape === 'circle' ? (
          <Circle
            ref={borderRef as Reference<Circle>}
            size={() => (holeRef() as Circle).size()}
            position={() => cfg.ref().position()}
            stroke={this.borderColor}
            lineWidth={this.borderWidth}
            fill={null}
          />
        ) : (
          <Rect
            ref={borderRef as Reference<Rect>}
            width={() => (holeRef() as Rect).width()}
            height={() => (holeRef() as Rect).height()}
            position={() => cfg.ref().position()}
            stroke={this.borderColor}
            lineWidth={this.borderWidth}
            fill={null}
          />
        ),
      );
    }

    this.holes.push({ cfg, holeRef, borderRef });
  }

  /** Clear all targets without animation */
  public clearTargets() {
    while (this.holes.length > 0) {
      const { holeRef, borderRef } = this.holes.pop()!;
      holeRef().remove();
      borderRef?.().remove();
    }
  }

  public *removeAnimatedTargets(
    targets: TargetConfig[],
    duration: number = 0.3,
  ): ThreadGenerator {}

  /** Add multiple targets with fade-in animation */
  public *addAnimatedTargets(
    targets: TargetConfig[],
    duration: number = 0.3,
  ): ThreadGenerator {
    // Add all targets
    targets.forEach((cfg) => this.addTarget(cfg));

    // Get the newly added elements
    const numNewElements = targets.reduce((sum, t) => sum + (t.border ? 2 : 1), 0);
    const newElements = this.overlay().children().slice(-numNewElements);

    // Set initial opacity to 0
    newElements.forEach((el) => el.opacity(0));

    // Fade in
    yield* all(...newElements.map((el) => el.opacity(1, duration)));
  }

  /** Clear all targets with fade-out animation */
  public *clearAnimatedTargets(duration: number = 0.3): ThreadGenerator {
    if (this.holes.length === 0) return;

    // Get all elements except background
    const elements = this.overlay().children().slice(1);

    // Fade out
    yield* all(...elements.map((el) => el.opacity(0, duration)));

    // Clear after fade
    this.clearTargets();
  }

  /** Transition to new targets */
  public *transitionToTargets(
    newTargets: TargetConfig[],
    duration: number = 0.3,
  ): ThreadGenerator {
    // Sequential approach: fade out old, then fade in new
    yield* this.clearAnimatedTargets(duration);
    yield* waitFor(0.1); // Small gap for clean transition
    yield* this.addAnimatedTargets(newTargets, duration);
  }

  /** Add multiple sticky targets (for backwards compatibility) */
  public addStickyTargets(targets: TargetConfig[]) {
    targets.forEach((target) => this.addTarget(target));
  }

  /** Show/hide the entire overlay */
  public *show(d = 0.5): ThreadGenerator {
    yield* this.overlay().opacity(1, d);
  }

  public *hide(d = 0.5): ThreadGenerator {
    yield* this.overlay().opacity(0, d);
  }

  /** Get overlay reference */
  public getOverlay() {
    return this.overlay();
  }
}
