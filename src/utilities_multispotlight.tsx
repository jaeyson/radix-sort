import { Circle, Layout, Rect, View2D } from '@motion-canvas/2d';
import {
  all,
  createRef,
  delay,
  Reference,
  ThreadGenerator,
  Vector2,
} from '@motion-canvas/core';

export type HoleShape = 'rect' | 'circle';

export interface TargetConfig {
  ref: () => {
    // anything with position(), width(), height()
    position: () => Vector2;
    width: () => number;
    height: () => number;
  };
  pad?: number; // extra pixels around the target
  shape?: HoleShape;
  border?: boolean; // show outline?
  id?: string; // optional ID for easier tracking
}

export interface SpotlightConfig {
  dimOpacity?: number;
  dimColor?: string;
  zIndex?: number;
  borderColor?: string;
  borderWidth?: number;
}

export class MultiSpotlight {
  /* ── immutable parts ─────────────────────────────────────────────── */
  private view: View2D;
  private overlay = createRef<Layout>(); // dark layer
  private dimColor: string;
  private borderColor: string;
  private borderWidth: number;

  /* ── dynamic parts ───────────────────────────────────────────────── */
  private holes: {
    cfg: TargetConfig;
    holeRef: Reference<Rect | Circle>;
    borderRef?: Reference<Rect | Circle>;
  }[] = [];

  constructor(view: View2D, cfg: SpotlightConfig = {}) {
    this.view = view;
    this.dimColor = cfg.dimColor ?? `rgba(0,0,0,${cfg.dimOpacity ?? 0.7})`;
    this.borderColor = cfg.borderColor ?? 'rgba(255,255,255,0.4)';
    this.borderWidth = cfg.borderWidth ?? 2;

    /* dark overlay - MUST BE CACHED for destination-out to work properly */
    this.view.add(
      <Layout ref={this.overlay} zIndex={cfg.zIndex ?? 100} opacity={0} cache>
        <Rect width={1920} height={1080} fill={this.dimColor} />
      </Layout>,
    );
  }

  /* ────────────────────────────────────────────────────────────────── */
  /** Add a new target to be spotlighted */
  public addTarget(cfg: TargetConfig) {
    const pad = cfg.pad ?? 0;
    const shape = cfg.shape ?? 'rect';

    const holeRef = createRef<Rect | Circle>();
    const borderRef = cfg.border ? createRef<Rect | Circle>() : undefined;

    /* one HOLE */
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

    /* optional OUTLINE */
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

  /** Remove a previously-added target (no animation) */
  public removeTarget(cfg: TargetConfig) {
    const idx = this.holes.findIndex((h) => h.cfg === cfg);
    if (idx >= 0) {
      const { holeRef, borderRef } = this.holes[idx];
      holeRef().remove();
      borderRef?.().remove();
      this.holes.splice(idx, 1);
    }
  }

  /**
   * Add multiple sticky targets at once
   * Useful for highlighting multiple numbers that will move during sorting
   */
  public addStickyTargets(targets: TargetConfig[]) {
    targets.forEach((target) => this.addTarget(target));
  }

  /** Remove a target by its ID (if provided) */
  public removeTargetById(id: string) {
    const idx = this.holes.findIndex((h) => h.cfg.id === id);
    if (idx >= 0) {
      const { holeRef, borderRef } = this.holes[idx];
      holeRef().remove();
      borderRef?.().remove();
      this.holes.splice(idx, 1);
    }
  }

  /** Remove all targets */
  public clearTargets() {
    while (this.holes.length > 0) {
      const { holeRef, borderRef } = this.holes.pop()!;
      holeRef().remove();
      borderRef?.().remove();
    }
  }

  /** Fade in / out the whole system */
  public *show(d = 0.5): ThreadGenerator {
    yield* this.overlay().opacity(1, d);
  }
  public *hide(d = 0.5): ThreadGenerator {
    yield* this.overlay().opacity(0, d);
  }

  /** Add targets with fade-in animation */
  public *addAnimatedTargets(
    targets: TargetConfig[],
    duration: number = 0.3,
  ): ThreadGenerator {
    const newHoles: typeof this.holes = [];

    // Create all holes with 0 opacity
    targets.forEach((cfg) => {
      const pad = cfg.pad ?? 0;
      const shape = cfg.shape ?? 'rect';
      const holeRef = createRef<Rect | Circle>();
      const borderRef = cfg.border ? createRef<Rect | Circle>() : undefined;

      // Add hole with 0 opacity
      this.overlay().add(
        shape === 'circle' ? (
          <Circle
            ref={holeRef as Reference<Circle>}
            compositeOperation="destination-out"
            size={() => Math.max(cfg.ref().width(), cfg.ref().height()) + 2 * pad}
            position={() => cfg.ref().position()}
            fill={'#000'}
            opacity={0} // Start invisible
          />
        ) : (
          <Rect
            ref={holeRef as Reference<Rect>}
            compositeOperation="destination-out"
            width={() => cfg.ref().width() + 2 * pad}
            height={() => cfg.ref().height() + 2 * pad}
            position={() => cfg.ref().position()}
            fill={'#000'}
            opacity={0} // Start invisible
          />
        ),
      );

      // Add border with 0 opacity if needed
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
              opacity={0} // Start invisible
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
              opacity={0} // Start invisible
            />
          ),
        );
      }

      const hole = { cfg, holeRef, borderRef };
      this.holes.push(hole);
      newHoles.push(hole);
    });

    // Animate all new holes to opacity 1
    yield* all(
      ...newHoles.map(({ holeRef, borderRef }) => {
        const animations = [holeRef().opacity(1, duration)];
        if (borderRef) {
          animations.push(borderRef().opacity(1, duration));
        }
        return all(...animations);
      }),
    );
  }

  /** Clear targets with fade-out animation */
  public *clearAnimatedTargets(duration: number = 0.3): ThreadGenerator {
    if (this.holes.length === 0) return;

    // Fade out all holes
    yield* all(
      ...this.holes.map(({ holeRef, borderRef }) => {
        const animations = [holeRef().opacity(0, duration)];
        if (borderRef) {
          animations.push(borderRef().opacity(0, duration));
        }
        return all(...animations);
      }),
    );

    // Remove them after fading
    while (this.holes.length > 0) {
      const { holeRef, borderRef } = this.holes.pop()!;
      holeRef().remove();
      borderRef?.().remove();
    }
  }

  /** Smooth transition from current targets to new targets */
  public *transitionToTargets(
    newTargets: TargetConfig[],
    duration: number = 0.3,
  ): ThreadGenerator {
    // Fade out old targets and fade in new ones
    yield* all(
      this.clearAnimatedTargets(duration / 2),
      delay(duration / 2, this.addAnimatedTargets(newTargets, duration / 2)),
    );
  }

  /** Get the overlay reference for advanced usage */
  public getOverlay() {
    return this.overlay();
  }
}
