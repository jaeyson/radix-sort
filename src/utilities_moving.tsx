// utilities_moving.ts
// -----------------------------------------------------------------------------
// Positioning helpers that work in either WORLD (absolute) space or LOCAL
// (container) space, with optional "live" reactivity.
//
// Goals
//  - Keep the ergonomic API: moveTo / shift / nextTo / alignTo / toEdge / toCorner
//  - Let caller choose coordinate space:
//      opts.container === null  => world space (absolutePosition)
//      opts.container is a Layout|View2D (or omitted => node.parent()) => local space
//  - Optional reactivity (opts.live): recompute on every frame when duration === 0
//  - Avoid expensive layout queries; compute bounds from node size + transforms.
// -----------------------------------------------------------------------------

import { Layout, Node, View2D } from '@motion-canvas/2d';
import { all, Vector2, waitFor } from '@motion-canvas/core';

// -----------------------------------------------------------------------------
// Public options and auxiliary types
// -----------------------------------------------------------------------------

type Direction = 'left' | 'right' | 'up' | 'down';
type Corner = 'UL' | 'UR' | 'DL' | 'DR';

/**
 * Placement options
 * - container:
 *      - null  -> interpret/set positions in WORLD (absolute) space
 *      - node  -> interpret/set positions in LOCAL space of this container
 *      - omitted -> defaults to node.parent()
 * - viewForWorldEdges:
 *      - used by toEdge/toCorner for the "frame" in world mode. Defaults to node.view()
 *
 * IMPORTANT: Coordinate Space Guidelines
 *
 * Short answer:
 * With the helpers as written, set container to the parent of the node you're
 * positioning. Ideally it's also the nearest common ancestor of the node and
 * the thing you're positioning relative to. That guarantees the computed
 * coordinates match what node.position(...) expects (local-to-parent space).
 *
 * Why:
 * When container !== null, the helpers compute positions in container space,
 * then call node.position(...), which is in the node's parent space. Those
 * only coincide when container === node.parent().
 *
 * If the target lives somewhere else, that's fine—the code transforms the
 * target into container space first—as long as you're ultimately writing a
 * position in the same space your node expects (its parent's).
 *
 * Rules of thumb:
 * 1. Safest: container = node.parent(); and if possible, make the target a
 *    descendant of that same container.
 * 2. World mode: If node/target don't share a convenient container (or they
 *    reparent/scale independently), use container: null (absolute/world space).
 * 3. Advanced: If you really want container to be some other ancestor (not
 *    the node's parent), add a tiny conversion step before setting the position.
 */
type PlaceOpts = {
  container?: (Layout | View2D) | null;
  viewForWorldEdges?: View2D;
};

// Normalize options with sensible defaults.
const defaultOpts = (node: Node, opts?: PlaceOpts): Required<PlaceOpts> => {
  const hasContainer =
    !!opts && Object.prototype.hasOwnProperty.call(opts, 'container');
  const container = hasContainer
    ? (opts!.container ?? null)
    : (node.parent() as Layout | View2D | null);

  return {
    container,
    viewForWorldEdges: opts?.viewForWorldEdges ?? node.view(),
  };
};

// -----------------------------------------------------------------------------
// Coordinate-space helpers
// -----------------------------------------------------------------------------

/**
 * Convert a point from `node` local space to `ref` space.
 * If ref is null, the result is in WORLD space.
 */
const pointInRef = (
  node: Layout | Node,
  ref: Layout | View2D | null, // null => world
  pt: { x: number; y: number },
) => {
  const world = node.localToWorld().transformPoint(pt);
  return ref ? ref.worldToLocal().transformPoint(world) : world;
};

/**
 * Compute edges (left/right/top/bottom), center (cx,cy) and size of `node`,
 * all expressed in the coordinate space of `ref`.
 * - We DO NOT rely on Flow layout; instead we use the node size + transforms.
 */
const edgesInRef = (node: Layout | Node, ref: Layout | View2D | null) => {
  let w = 0,
    h = 0;
  if ('width' in node && typeof node.width === 'function') w = node.cacheBBox().width;
  if ('height' in node && typeof node.height === 'function')
    h = node.cacheBBox().height;

  const tl = pointInRef(node, ref, { x: -w / 2, y: -h / 2 });
  const br = pointInRef(node, ref, { x: w / 2, y: h / 2 });
  const c = pointInRef(node, ref, { x: 0, y: 0 });
  return {
    left: tl.x,
    right: br.x,
    top: tl.y,
    bottom: br.y,
    cx: c.x,
    cy: c.y,
    width: br.x - tl.x,
    height: br.y - tl.y,
  };
};

/**
 * Set a node's position in either WORLD or LOCAL space.
 * - Accepts a Vector2 OR a function for reactive updates.
 * - If `useWorld` is true → absolutePosition; else → position.
 */
const setPos = (
  node: Node,
  pos: Vector2 | (() => readonly [number, number] | Vector2),
  useWorld: boolean,
) => {
  if (typeof pos === 'function') {
    // Reactive: bind the property to a function that's evaluated each frame.
    // IMPORTANT: The pos function should not depend on the node's own position
    // to avoid circular dependencies
    return useWorld
      ? node.absolutePosition(() => {
          const p = pos();
          return p instanceof Vector2 ? p : new Vector2(p[0], p[1]);
        })
      : node.position(() => {
          const p = pos();
          return p instanceof Vector2 ? p : new Vector2(p[0], p[1]);
        });
  } else {
    // One-off assignment.
    return useWorld ? node.absolutePosition(pos) : node.position(pos);
  }
};

/**
 * Compute the "frame" edges of a container. For a View2D this is the screen
 * rectangle; for a Layout, it's the layout's local bounds.
 * Returned in the container's LOCAL space.
 */
const containerEdges = (ref: Layout | View2D) => {
  let w = 0,
    h = 0;
  if (ref instanceof View2D) {
    w = ref.size().x;
    h = ref.size().y;
  } else {
    // For Layout nodes, check if width/height exist as functions
    if ('width' in ref && typeof ref.width === 'function') w = ref.width();
    if ('height' in ref && typeof ref.height === 'function') h = ref.height();
  }
  return {
    left: -w / 2,
    right: w / 2,
    top: -h / 2,
    bottom: h / 2,
  };
};

// ---------- small utils to avoid loops in live mode ----------
/**
 * Freeze the node's half sizes as plain numbers (safe to reuse in live).
 */
const freezeHalfSize = (node: Layout | Node) => {
  let w = 0,
    h = 0;
  if ('width' in node && typeof node.width === 'function') w = node.width();
  if ('height' in node && typeof node.height === 'function') h = node.height();
  return { halfW: w / 2, halfH: h / 2 };
};

/**
 * Freeze the node center in the chosen reference space (container or world).
 * Use only once when binding reactively; do not recompute this per frame.
 */
const freezeCenterInRef = (node: Layout | Node, ref: Layout | View2D | null) => {
  // IMPORTANT: do this ONCE before binding the reactive function.
  return ref
    ? ref
        .worldToLocal()
        .transformPoint(node.localToWorld().transformPoint({ x: 0, y: 0 }))
    : node.absolutePosition();
};

// -----------------------------------------------------------------------------
// Layout timing utilities
// -----------------------------------------------------------------------------

/**
 * Wait until the node has non-zero width and height.
 * Useful for waiting for Layout containers to compute their size.
 */
export function* waitForLayout(node: Node, maxAttempts = 30) {
  let attempts = 0;
  while (attempts < maxAttempts) {
    // Check if node has width/height methods and non-zero dimensions
    let hasWidth = false,
      hasHeight = false;
    if ('width' in node && typeof node.width === 'function') {
      hasWidth = node.width() > 0;
    }
    if ('height' in node && typeof node.height === 'function') {
      hasHeight = node.height() > 0;
    }

    if (hasWidth && hasHeight) {
      break; // Layout is ready
    }

    yield* waitFor(1 / 60); // Wait one frame
    attempts++;
  }
}

// -----------------------------------------------------------------------------
// Public API: motion helpers
// -----------------------------------------------------------------------------

/**
 * Move `node` to a given Vector2 or to another node's center.
 * - Space is controlled by opts.container (null => world, node => local).
 * - If duration === 0 => immediate; else animate.
 */
export function moveTo(node: Node, to: Vector2 | Node, duration = 0, opts?: PlaceOpts) {
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;

  // Resolve target in the correct space.
  const targetPos =
    to instanceof Node
      ? useWorld
        ? to.absolutePosition()
        : (() => {
            const point = pointInRef(to, o.container, { x: 0, y: 0 });
            return new Vector2(point.x, point.y);
          })()
      : to;

  if (duration <= 0) {
    setPos(node, targetPos, useWorld);
    return (function* () {})();
  }
  return (function* () {
    yield* useWorld
      ? node.absolutePosition(targetPos as Vector2, duration)
      : node.position(targetPos as Vector2, duration);
  })();
}

/**
 * Shift `node` by an offset vector in its current space.
 * - Uses absolutePosition for world mode, position for local mode.
 * - If duration === 0 => immediate; else animate.
 */
export function shift(node: Node, offset: Vector2, duration = 0, opts?: PlaceOpts) {
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;
  const cur = useWorld ? node.absolutePosition() : node.position();
  const finalPos = cur.add(offset);

  if (duration <= 0) {
    setPos(node, finalPos, useWorld);
    return (function* () {})();
  }
  return (function* () {
    yield* useWorld
      ? node.absolutePosition(finalPos, duration)
      : node.position(finalPos, duration);
  })();
}

/**
 * Align one edge of `node` to the same edge of `target`.
 * - 'left'  => node's LEFT edge touches target's LEFT edge (+gap)
 * - 'right' => node's RIGHT edge touches target's RIGHT edge (-gap)
 * - 'up'    => node's TOP edge touches target's TOP edge (+gap)
 * - 'down'  => node's BOTTOM edge touches target's BOTTOM edge (-gap)
 *
 * Use this when you want edges aligned but not necessarily centered.
 * For "put next to", use `nextTo`.
 */
export function alignTo(
  node: Node,
  target: Node,
  direction: Direction,
  gap = 0,
  duration = 0,
  opts?: PlaceOpts,
) {
  return (function* () {
    const o = defaultOpts(node, opts);
    const useWorld = o.container === null;

    // Wait for layout to resolve if node has zero size
    let attempts = 0;
    while (attempts < 3) {
      let needsLayout = false;
      if ('width' in node && typeof node.width === 'function' && node.width() === 0)
        needsLayout = true;
      if ('height' in node && typeof node.height === 'function' && node.height() === 0)
        needsLayout = true;
      if (!needsLayout) break;
      yield;
      attempts++;
    }

    // Compute once using current edges
    const n = edgesInRef(node, o.container ?? null);
    const t = edgesInRef(target, o.container ?? null);
    let pos: Vector2;
    switch (direction) {
      case 'left':
        pos = new Vector2(t.left + gap + n.width / 2, n.cy);
        break;
      case 'right':
        pos = new Vector2(t.right - gap - n.width / 2, n.cy);
        break;
      case 'up':
        pos = new Vector2(n.cx, t.top + gap + n.height / 2);
        break;
      case 'down':
        pos = new Vector2(n.cx, t.bottom - gap - n.height / 2);
        break;
      default:
        throw new Error(
          `Invalid direction '${direction}' for alignTo. Must be 'left', 'right', 'up', or 'down'.`,
        );
    }
    if (duration <= 0) {
      setPos(node, pos!, useWorld);
    } else {
      yield* useWorld
        ? node.absolutePosition(pos!, duration)
        : node.position(pos!, duration);
    }
  })();
}

/**
 * Place `node` next to `target` in a direction, keeping centers aligned
 * along the perpendicular axis.
 * - 'right' => node sits to the RIGHT of target, centered vertically.
 * - 'down'  => node sits BELOW target, centered horizontally.
 */
export function nextTo(
  node: Node,
  target: Node,
  direction: Direction,
  gap = 0,
  duration = 0,
  opts?: PlaceOpts,
) {
  return (function* () {
    const o = defaultOpts(node, opts);
    const useWorld = o.container === null;

    // Wait for layout to resolve if node has zero size
    let attempts = 0;
    while (attempts < 3) {
      let needsLayout = false;
      if ('width' in node && typeof node.width === 'function' && node.width() === 0)
        needsLayout = true;
      if ('height' in node && typeof node.height === 'function' && node.height() === 0)
        needsLayout = true;
      if (!needsLayout) break;
      yield;
      attempts++;
    }

    // Compute target position
    const n = edgesInRef(node, o.container ?? null);
    const t = edgesInRef(target, o.container ?? null);
    let pos: Vector2;
    switch (direction) {
      case 'left':
        pos = new Vector2(t.left - gap - n.width / 2, t.cy);
        break;
      case 'right':
        pos = new Vector2(t.right + gap + n.width / 2, t.cy);
        break;
      case 'up':
        pos = new Vector2(t.cx, t.top - gap - n.height / 2);
        break;
      case 'down':
        pos = new Vector2(t.cx, t.bottom + gap + n.height / 2);
        break;
      default:
        throw new Error(
          `Invalid direction '${direction}' for nextTo. Must be 'left', 'right', 'up', or 'down'.`,
        );
    }
    if (duration <= 0) {
      setPos(node, pos!, useWorld);
    } else {
      yield* useWorld
        ? node.absolutePosition(pos!, duration)
        : node.position(pos!, duration);
    }
  })();
}

/**
 * Set `node`'s Y coordinate exactly half-way between `upper` and `lower`.
 * X is preserved.
 * - Useful for placing a comparison symbol or label exactly centered vertically
 *   between two moving blocks.
 */
export function betweenY(
  node: Node,
  upper: Node,
  lower: Node,
  duration = 0,
  opts?: PlaceOpts,
) {
  return (function* () {
    const o = defaultOpts(node, opts);
    const useWorld = o.container === null;

    // Wait for layout to resolve if node has zero size
    let attempts = 0;
    while (attempts < 3) {
      let needsLayout = false;
      if ('width' in node && typeof node.width === 'function' && node.width() === 0)
        needsLayout = true;
      if ('height' in node && typeof node.height === 'function' && node.height() === 0)
        needsLayout = true;
      if (!needsLayout) break;
      yield;
      attempts++;
    }

    const nCenter = freezeCenterInRef(node, o.container ?? null);
    const ub = edgesInRef(upper, o.container ?? null).bottom;
    const lt = edgesInRef(lower, o.container ?? null).top;
    const pos = new Vector2(nCenter.x, (ub + lt) / 2);

    if (duration <= 0) {
      setPos(node, pos, useWorld);
    } else {
      yield* useWorld
        ? node.absolutePosition(pos, duration)
        : node.position(pos, duration);
    }
  })();
}

/**
 * Move a node to touch the edge of a container/screen.
 *
 * @param node - The node to position
 * @param direction - Which edge to move to: 'left', 'right', 'up', 'down'
 * @param gap - Distance between the node's edge and the container edge (default: 0)
 * @param duration - Animation duration in seconds. 0 = instant (default: 0)
 * @param opts - Additional options:
 *   - container: Reference frame for the edge (null = screen edges, default: node's parent)
 *   - gapMode: 'local' = gap in container's coordinate space, 'screen' = gap in screen pixels
 *   - position: Where along the perpendicular axis (0-1). Examples:
 *     * undefined = preserve current position on perpendicular axis
 *     * 0 = align with start of perpendicular axis
 *     * 0.5 = center on perpendicular axis
 *     * 1 = align with end of perpendicular axis
 *     * 0.33 = position at 33% along perpendicular axis
 *
 * Examples:
 * - toEdge(box, 'right', 20)
 *   → Move box to right edge with 20px gap, keep current Y
 *
 * - toEdge(box, 'up', 50, 1.5, {position: 0.25})
 *   → Animate box to top edge over 1.5s, position at 25% from left
 *
 * - toEdge(box, 'left', 10, 0, {container: null, gapMode: 'screen'})
 *   → Instantly move box to screen's left edge with 10 screen pixels gap
 *
 * Behavior:
 * - The gap is always between the node's bounding box edge and the container edge
 * - Node will be fully visible within the container (not cut off)
 * - When position is undefined, the perpendicular coordinate is preserved
 */
type GapMode = 'local' | 'screen'; // 'screen' keeps the visible pixel gap constant

export function toEdge(
  node: Node,
  direction: Direction,
  gap = 0,
  duration = 0,
  opts?: PlaceOpts & { gapMode?: GapMode; position?: number },
) {
  return (function* () {
    const o = defaultOpts(node, opts);
    const useWorld = o.container === null;
    const ref = o.container ?? o.viewForWorldEdges; // reference for frame edges
    const gapMode = (opts?.gapMode ?? 'local') as GapMode;
    const position = opts?.position; // undefined means preserve current coordinate

    // Wait for layout to resolve if node has zero size
    let attempts = 0;
    while (attempts < 3) {
      let needsLayout = false;
      if ('width' in node && typeof node.width === 'function' && node.width() === 0)
        needsLayout = true;
      if ('height' in node && typeof node.height === 'function' && node.height() === 0)
        needsLayout = true;
      if (!needsLayout) break;
      yield;
      attempts++;
    }

    // get ref frame in ref LOCAL space
    const frame = containerEdges(ref);

    // compute the node size in the SAME ref space we're building the snap point in
    // - local mode: ref === container; we'll set node.position (container space)
    // - world mode: ref === view; we'll convert to world after computing the point
    const n = edgesInRef(node, ref);

    // convert a visual gap in screen pixels to ref-local units if requested
    const scaleX = ref.absoluteScale().x || 1;
    const scaleY = ref.absoluteScale().y || 1;
    const gapX = gapMode === 'screen' ? gap / scaleX : gap;
    const gapY = gapMode === 'screen' ? gap / scaleY : gap;

    const computeLocalSnap = (): Vector2 => {
      let result: Vector2;
      // Calculate position along the perpendicular axis based on the position parameter (0-1)
      const frameHeight = frame.bottom - frame.top;
      const frameWidth = frame.right - frame.left;

      // Get current position in the reference space to preserve perpendicular coordinate
      const currentPosInRef = edgesInRef(node, ref);

      switch (direction) {
        case 'left':
          const leftY =
            position !== undefined
              ? frame.top + position * frameHeight
              : currentPosInRef.cy;
          result = new Vector2(frame.left + gapX + n.width / 2, leftY);
          break;
        case 'right':
          const rightY =
            position !== undefined
              ? frame.top + position * frameHeight
              : currentPosInRef.cy;
          result = new Vector2(frame.right - gapX - n.width / 2, rightY);
          break;
        case 'up':
          const upX =
            position !== undefined
              ? frame.left + position * frameWidth
              : currentPosInRef.cx;
          result = new Vector2(upX, frame.top + gapY + n.height / 2);
          break;
        case 'down':
          const downX =
            position !== undefined
              ? frame.left + position * frameWidth
              : currentPosInRef.cx;
          result = new Vector2(downX, frame.bottom - gapY - n.height / 2);
          break;
        default:
          throw new Error(
            `Invalid direction '${direction}' for toEdge. Must be 'left', 'right', 'up', or 'down'.`,
          );
      }
      return result;
    };

    const computeWorldSnap = (): Vector2 => {
      // build point in ref LOCAL, then transform to WORLD
      const local = computeLocalSnap();
      const world = ref.localToWorld().transformPoint({ x: local.x, y: local.y });
      return new Vector2(world.x, world.y);
    };

    // Compute target position
    const target = useWorld ? computeWorldSnap() : computeLocalSnap();

    // Apply movement (instant or animated)
    if (duration <= 0) {
      // Instant movement
      useWorld ? node.absolutePosition(target) : node.position(target);
    } else {
      // Animated movement
      yield* useWorld
        ? node.absolutePosition(target, duration)
        : node.position(target, duration);
    }
  })();
}

/**
 * Move a node to a corner of a container/screen.
 *
 * @param node - The node to position
 * @param corner - Which corner to move to:
 *   - 'UL' = Upper Left
 *   - 'UR' = Upper Right
 *   - 'DL' = Down Left (bottom left)
 *   - 'DR' = Down Right (bottom right)
 * @param gapX - Horizontal distance from node's edge to container edge (default: 0)
 * @param gapY - Vertical distance from node's edge to container edge (default: 0)
 * @param duration - Animation duration in seconds. 0 = instant (default: 0)
 * @param opts - Additional options:
 *   - container: Reference frame for corners (null = screen corners, default: node's parent)
 *   - gapMode: 'local' = gaps in container's coordinate space, 'screen' = gaps in screen pixels
 *
 * Examples:
 * - toCorner(box, 'UR', 20, 20)
 *   → Move box to upper-right corner with 20px gaps
 *
 * - toCorner(box, 'DL', 50, 30, 1.5)
 *   → Animate box to bottom-left corner over 1.5s with different X/Y gaps
 *
 * - toCorner(box, 'UL', 10, 10, 0, {container: null, gapMode: 'screen'})
 *   → Instantly move box to screen's upper-left with 10 screen pixels gap
 *
 * Behavior:
 * - Single smooth animation directly to the corner (not two separate movements)
 * - The gaps are between the node's bounding box edges and container edges
 * - Node will be fully visible within the container
 * - For 'UR': node's right edge is gapX from container's right, top edge is gapY from top
 * - For 'UL': node's left edge is gapX from container's left, top edge is gapY from top
 * - For 'DR': node's right edge is gapX from container's right, bottom edge is gapY from bottom
 * - For 'DL': node's left edge is gapX from container's left, bottom edge is gapY from bottom
 */
export function toCorner(
  node: Node,
  corner: Corner,
  gapX = 0,
  gapY = 0,
  duration = 0,
  opts?: PlaceOpts & { gapMode?: GapMode },
) {
  return (function* () {
    // Validate corner input
    const validCorners = ['UL', 'UR', 'DL', 'DR'];
    if (!validCorners.includes(corner)) {
      throw new Error(
        `Invalid corner '${corner}' for toCorner. Must be one of: ${validCorners.join(', ')}. ` +
          `Common mistakes: use 'UR' instead of 'topRight', 'UL' instead of 'topLeft', etc.`,
      );
    }

    const o = defaultOpts(node, opts);
    const useWorld = o.container === null;
    const ref = o.container ?? o.viewForWorldEdges;
    const gapMode = (opts?.gapMode ?? 'local') as GapMode;

    // Wait for layout to resolve
    yield* waitForLayout(node, 30);

    // Get frame edges in ref LOCAL space
    const frame = containerEdges(ref);

    // Get node size in the same ref space
    const n = edgesInRef(node, ref);

    // Convert gaps to ref-local units if using screen mode
    const scaleX = ref.absoluteScale().x || 1;
    const scaleY = ref.absoluteScale().y || 1;
    const localGapX = gapMode === 'screen' ? gapX / scaleX : gapX;
    const localGapY = gapMode === 'screen' ? gapY / scaleY : gapY;

    const computeCornerPosition = (): Vector2 => {
      let x: number, y: number;

      // Determine X position based on left/right
      if (corner === 'UL' || corner === 'DL') {
        x = frame.left + localGapX + n.width / 2; // Left side
      } else {
        x = frame.right - localGapX - n.width / 2; // Right side
      }

      // Determine Y position based on up/down
      if (corner === 'UL' || corner === 'UR') {
        y = frame.top + localGapY + n.height / 2; // Upper side: gap pushes down from top
      } else {
        y = frame.bottom - localGapY - n.height / 2; // Lower side: gap pushes up from bottom
      }

      return new Vector2(x, y);
    };

    const computeWorldPosition = (): Vector2 => {
      const local = computeCornerPosition();
      const world = ref.localToWorld().transformPoint({ x: local.x, y: local.y });
      return new Vector2(world.x, world.y);
    };

    // Compute target position
    const target = useWorld ? computeWorldPosition() : computeCornerPosition();

    // Apply movement (instant or animated)
    if (duration <= 0) {
      // Instant movement
      useWorld ? node.absolutePosition(target) : node.position(target);
    } else {
      // Animated movement
      yield* useWorld
        ? node.absolutePosition(target, duration)
        : node.position(target, duration);
    }
  })();
}

/**
 * Slide `node` in from outside the screen to a target position.
 *
 * @param node - The node to animate
 * @param targetPosition - Where the node should end up
 * @param fromDirection - Direction to slide from: 'left', 'right', 'up', 'down'
 * @param duration - Animation duration
 * @param opts - Placement options (uses world space by default for screen edges)
 */
export function slideIn(
  node: Node,
  targetPosition: Vector2,
  fromDirection: Direction,
  duration = 1.2,
  opts?: PlaceOpts,
) {
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;
  const view = o.viewForWorldEdges;

  // Use the provided target position
  const targetPos = targetPosition;

  // Calculate off-screen starting position
  const screenSize = view.size();
  const margin = 200; // Extra margin to ensure completely off-screen

  let startPos: Vector2;
  switch (fromDirection) {
    case 'left':
      startPos = new Vector2(-screenSize.x / 2 - margin, targetPos.y);
      break;
    case 'right':
      startPos = new Vector2(screenSize.x / 2 + margin, targetPos.y);
      break;
    case 'up':
      startPos = new Vector2(targetPos.x, -screenSize.y / 2 - margin);
      break;
    case 'down':
      startPos = new Vector2(targetPos.x, screenSize.y / 2 + margin);
      break;
    default:
      throw new Error(
        `Invalid direction '${fromDirection}' for slideIn. Must be 'left', 'right', 'up', or 'down'.`,
      );
  }

  // Set starting position and opacity
  if (useWorld) {
    node.absolutePosition(startPos);
  } else {
    node.position(startPos);
  }
  node.opacity(0);

  // Animate to target position with fade in
  return (function* () {
    yield* all(
      useWorld
        ? node.absolutePosition(targetPos, duration)
        : node.position(targetPos, duration),
      node.opacity(1, duration * 0.8), // Fade in slightly faster than movement
    );
  })();
}
