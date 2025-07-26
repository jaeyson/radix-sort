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

import {Layout, Node, View2D} from '@motion-canvas/2d';
import {all, Vector2, useLogger} from '@motion-canvas/core';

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
 * - live:
 *      - true  -> recompute position every frame (reactive) *when duration === 0*
 *      - false -> compute once (one-off placement)
 *      - NOTE: Uses safe reactive patterns to avoid circular dependencies by 
 *        freezing the node's own transform values when binding reactively.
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
  live?: boolean;
  viewForWorldEdges?: View2D;
};

// Normalize options with sensible defaults.
const defaultOpts = (node: Node, opts?: PlaceOpts): Required<PlaceOpts> => {
  const hasContainer = !!opts && Object.prototype.hasOwnProperty.call(opts, 'container');
  const container = hasContainer ? (opts!.container ?? null) : (node.parent() as Layout | View2D | null);
  
  const logger = useLogger();
  logger.info(`opts.container is: ${opts && ('container' in opts) ? String(opts.container) : 'not provided'}`);
  logger.info(`resolved container: ${container === null ? 'null (world)' : container?.constructor.name}`);
  
  return {
    container,
    live: opts?.live ?? false,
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
  pt: {x: number; y: number},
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
  let w = 0, h = 0;
  if ('width' in node && typeof node.width === 'function') w = node.width();
  if ('height' in node && typeof node.height === 'function') h = node.height();
  
  // Debug only when called from toEdge (check stack trace)
  const isFromToEdge = new Error().stack?.includes('toEdge');
  if (isFromToEdge) {
    console.log('  edgesInRef - node width/height:', w, h);
  }

  const tl = pointInRef(node, ref, {x: -w / 2, y: -h / 2});
  const br = pointInRef(node, ref, {x:  w / 2, y:  h / 2});
  const c  = pointInRef(node, ref, {x: 0, y: 0});
  return {
    left: tl.x, right: br.x, top: tl.y, bottom: br.y,
    cx: c.x, cy: c.y, width: br.x - tl.x, height: br.y - tl.y,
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
  let w = 0, h = 0;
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
  let w = 0, h = 0;
  if ('width' in node && typeof node.width === 'function') w = node.width();
  if ('height' in node && typeof node.height === 'function') h = node.height();
  return {halfW: w / 2, halfH: h / 2};
};

/**
 * Freeze the node center in the chosen reference space (container or world).
 * Use only once when binding reactively; do not recompute this per frame.
 */
const freezeCenterInRef = (node: Layout | Node, ref: Layout | View2D | null) => {
  // IMPORTANT: do this ONCE before binding the reactive function.
  return ref ? ref.worldToLocal().transformPoint(node.localToWorld().transformPoint({x: 0, y: 0}))
             : node.absolutePosition();
};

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
      ? (useWorld ? to.absolutePosition() : (() => {
          const point = pointInRef(to, o.container, {x: 0, y: 0});
          return new Vector2(point.x, point.y);
        })())
      : to;

  if (duration <= 0) {
    setPos(node, targetPos, useWorld);
    return (function* () {})();
  }
  return (function* () {
    yield* (useWorld
      ? node.absolutePosition(targetPos as Vector2, duration)
      : node.position(targetPos as Vector2, duration));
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
    yield* (useWorld
      ? node.absolutePosition(finalPos, duration)
      : node.position(finalPos, duration));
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
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;

  if (o.live && duration === 0) {
    // SAFE REACTIVE: freeze node metrics & preserved axis center once
    const {halfW, halfH} = freezeHalfSize(node);
    const frozenCenter = freezeCenterInRef(node, o.container ?? null); // Vector2
    const frozenX = frozenCenter.x;
    const frozenY = frozenCenter.y;

    setPos(node, () => {
      const t = edgesInRef(target, o.container ?? null);
      switch (direction) {
        case 'left':  return new Vector2(t.left  + gap + halfW, frozenY);
        case 'right': return new Vector2(t.right - gap - halfW, frozenY);
        case 'up':    return new Vector2(frozenX, t.top    + gap + halfH);
        case 'down':  return new Vector2(frozenX, t.bottom - gap - halfH);
        default: throw new Error(`Invalid direction '${direction}' for alignTo. Must be 'left', 'right', 'up', or 'down'.`);
      }
    }, useWorld);
    return (function* () {})();
  }

  // One-off / animated: compute once using current edges
  const n = edgesInRef(node, o.container ?? null);
  const t = edgesInRef(target, o.container ?? null);
  let pos: Vector2;
  switch (direction) {
    case 'left':  pos = new Vector2(t.left  + gap + n.width / 2, n.cy); break;
    case 'right': pos = new Vector2(t.right - gap - n.width / 2, n.cy); break;
    case 'up':    pos = new Vector2(n.cx, t.top    + gap + n.height / 2); break;
    case 'down':  pos = new Vector2(n.cx, t.bottom - gap - n.height / 2); break;
    default: throw new Error(`Invalid direction '${direction}' for alignTo. Must be 'left', 'right', 'up', or 'down'.`);
  }
  if (duration <= 0) { setPos(node, pos!, useWorld); return (function* () {})(); }
  return (function* () {
    yield* (useWorld
      ? node.absolutePosition(pos!, duration)
      : node.position(pos!, duration));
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
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;

  if (o.live && duration === 0) {
    // SAFE REACTIVE
    const {halfW, halfH} = freezeHalfSize(node);
    setPos(node, () => {
      const t = edgesInRef(target, o.container ?? null);
      switch (direction) {
        case 'left':  return new Vector2(t.left  - gap - halfW, t.cy);
        case 'right': return new Vector2(t.right + gap + halfW, t.cy);
        case 'up':    return new Vector2(t.cx, t.top    - gap - halfH);
        case 'down':  return new Vector2(t.cx, t.bottom + gap + halfH);
        default: throw new Error(`Invalid direction '${direction}' for nextTo. Must be 'left', 'right', 'up', or 'down'.`);
      }
    }, useWorld);
    return (function* () {})();
  }

  // One-off / animated
  const n = edgesInRef(node, o.container ?? null);
  const t = edgesInRef(target, o.container ?? null);
  let pos: Vector2;
  switch (direction) {
    case 'left':  pos = new Vector2(t.left  - gap - n.width / 2, t.cy); break;
    case 'right': pos = new Vector2(t.right + gap + n.width / 2, t.cy); break;
    case 'up':    pos = new Vector2(t.cx, t.top    - gap - n.height / 2); break;
    case 'down':  pos = new Vector2(t.cx, t.bottom + gap + n.height / 2); break;
    default: throw new Error(`Invalid direction '${direction}' for nextTo. Must be 'left', 'right', 'up', or 'down'.`);
  }
  if (duration <= 0) { setPos(node, pos!, useWorld); return (function* () {})(); }
  return (function* () {
    yield* (useWorld
      ? node.absolutePosition(pos!, duration)
      : node.position(pos!, duration));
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
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;

  if (o.live && duration === 0) {
    // Freeze X center; update Y from upper/lower only.
    const frozenX = freezeCenterInRef(node, o.container ?? null).x;
    setPos(node, () => {
      const ub = edgesInRef(upper, o.container ?? null).bottom;
      const lt = edgesInRef(lower, o.container ?? null).top;
      return new Vector2(frozenX, (ub + lt) / 2);
    }, useWorld);
    return (function* () {})();
  }

  const nCenter = freezeCenterInRef(node, o.container ?? null);
  const ub = edgesInRef(upper, o.container ?? null).bottom;
  const lt = edgesInRef(lower, o.container ?? null).top;
  const pos = new Vector2(nCenter.x, (ub + lt) / 2);

  if (duration <= 0) { setPos(node, pos, useWorld); return (function* () {})(); }
  return (function* () {
    yield* (useWorld
      ? node.absolutePosition(pos, duration)
      : node.position(pos, duration));
  })();
}

/**
 * Stick `node` to a given edge of the reference frame:
 * - In local mode (opts.container provided), the "frame" is that container's bounds.
 * - In world mode (opts.container === null), the "frame" is the View2D (screen).
 */
type GapMode = 'local' | 'screen'; // 'screen' keeps the visible pixel gap constant

export function toEdge(
  node: Node,
  direction: Direction,
  gap = 0,
  duration = 0,
  opts?: PlaceOpts & {gapMode?: GapMode; position?: number},
) {
  const logger = useLogger();
  logger.info('*** toEdge called! ***', {direction, gap, duration});
  
  if (duration > 0) {
    logger.warn('ANIMATED toEdge with duration:', duration);
  } else {
    logger.info('INSTANT toEdge positioning');
  }
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;
  const ref = o.container ?? o.viewForWorldEdges;         // reference for frame edges
  const gapMode = (opts?.gapMode ?? 'local') as GapMode;
  const position = opts?.position ?? 0.5; // default to center (50%)
  
  // Debug logging
  logger.info('=== toEdge DEBUG START ===');
  logger.info(`Direction: ${direction}, Gap: ${gap}, Duration: ${duration}, Position: ${position}`);
  logger.info(`Node type: ${node.constructor.name}`);
  logger.info(`Use world space: ${useWorld}`);

  // get ref frame in ref LOCAL space
  const frame = containerEdges(ref);
  logger.info(`Frame edges: left=${frame.left}, right=${frame.right}, top=${frame.top}, bottom=${frame.bottom}`);
  logger.info(`Ref type: ${ref.constructor.name}`);
  if ('size' in ref && typeof ref.size === 'function') {
    const size = ref.size();
    if (typeof size === 'object' && 'x' in size && 'y' in size) {
      logger.info(`Ref size: ${size.x} x ${size.y}`);
    } else {
      logger.info(`Ref size: ${size}`);
    }
  } else {
    logger.info('Ref has no size() method');
  }

  // compute the node size in the SAME ref space we're building the snap point in
  // - local mode: ref === container; we'll set node.position (container space)
  // - world mode: ref === view; we'll convert to world after computing the point
  const n = edgesInRef(node, ref);
  logger.info(`Node edges: left=${n.left}, right=${n.right}, top=${n.top}, bottom=${n.bottom}, width=${n.width}, height=${n.height}`);
  const nodePos = node.position();
  const nodeAbsPos = node.absolutePosition();
  logger.info(`Node position: (${nodePos.x}, ${nodePos.y})`);
  logger.info(`Node absolute position: (${nodeAbsPos.x}, ${nodeAbsPos.y})`);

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
    
    switch (direction) {
      case 'left':  
        const leftY = frame.top + position * frameHeight;
        result = new Vector2(frame.left + gapX + n.width / 2, leftY); 
        break;
      case 'right': 
        const rightY = frame.top + position * frameHeight;
        result = new Vector2(frame.right - gapX - n.width / 2, rightY); 
        break;
      case 'up':    
        const upX = frame.left + position * frameWidth;
        result = new Vector2(upX, frame.top + gapY + n.height / 2); 
        break;
      case 'down':  
        const downX = frame.left + position * frameWidth;
        result = new Vector2(downX, frame.bottom - gapY - n.height / 2); 
        break;
      default: throw new Error(`Invalid direction '${direction}' for toEdge. Must be 'left', 'right', 'up', or 'down'.`);
    }
    logger.info(`Computed local snap position: (${result.x}, ${result.y})`);
    logger.info(`  - frame.${direction}: ${direction === 'left' || direction === 'right' ? (direction === 'left' ? frame.left : frame.right) : (direction === 'up' ? frame.top : frame.bottom)}`);
    logger.info(`  - gap (adjusted): ${direction === 'left' || direction === 'right' ? gapX : gapY}`);
    logger.info(`  - node half size: ${direction === 'left' || direction === 'right' ? n.width / 2 : n.height / 2}`);
    return result;
  };

  const computeWorldSnap = (): Vector2 => {
    // build point in ref LOCAL, then transform to WORLD
    const local = computeLocalSnap();
    const world = ref.localToWorld().transformPoint({x: local.x, y: local.y});
    return new Vector2(world.x, world.y);
  };

  // --- reactive (live) binding: recompute every frame without loops ---
  if (o.live && duration === 0) {
    if (useWorld) {
      // bind absolutePosition to a pure function of ref + node size in ref space
      node.absolutePosition(() => computeWorldSnap());
    } else {
      // bind position in container space directly
      node.position(() => computeLocalSnap());
    }
    return (function* () {})();
  }

  // --- one-off / animated ---
  const target = useWorld ? computeWorldSnap() : computeLocalSnap();
  logger.info(`Final target position: (${target.x}, ${target.y})`);
  logger.info(`Setting position in ${useWorld ? 'world' : 'local'} space`);
  if (duration <= 0) {
    useWorld ? node.absolutePosition(target) : node.position(target);
    const finalPos = node.position();
    const finalAbsPos = node.absolutePosition();
    logger.info(`Node position after snap: (${finalPos.x}, ${finalPos.y})`);
    logger.info(`Node absolute position after snap: (${finalAbsPos.x}, ${finalAbsPos.y})`);
    logger.info('=== toEdge DEBUG END ===');
    return (function* () {})();
  }
  return (function* () {
    yield* (useWorld
      ? node.absolutePosition(target, duration)
      : node.position(target, duration));
  })();
}

/**
 * Move `node` to a corner of the reference frame.
 * Corners: UL, UR, DL, DR (Upper/Lower; Left/Right).
 * - Implemented by combining toEdge() horizontally + vertically.
 * - Now supports gapMode for consistent coordinate space handling.
 */
export function toCorner(
  node: Node,
  corner: Corner,
  gapX = 0,
  gapY = 0,
  duration = 0,
  opts?: PlaceOpts & {gapMode?: GapMode},
) {
  const horiz = corner === 'UL' || corner === 'DL' ? 'left' : 'right';
  const vert  = corner === 'UL' || corner === 'UR' ? 'up'   : 'down';

  if (duration <= 0) {
    toEdge(node, horiz, gapX, 0, opts);
    toEdge(node, vert,  gapY, 0, opts);
    return (function* () {})();
  }
  return (function* () {
    yield* all(
      toEdge(node, horiz, gapX, duration, opts),
      toEdge(node, vert,  gapY, duration, opts),
    );
  })();
}