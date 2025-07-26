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
import {all, Vector2} from '@motion-canvas/core';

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
 *      - NOTE: Functions that preserve one axis (betweenY, toEdge left/right, 
 *        toEdge up/down, alignTo) cannot use live:true as it creates circular 
 *        dependencies. Use manual position animations instead.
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
const defaultOpts = (node: Node, opts?: PlaceOpts): Required<PlaceOpts> => ({
  container: opts?.container ?? (node.parent() as Layout | View2D | null),
  live: opts?.live ?? false,
  viewForWorldEdges: opts?.viewForWorldEdges ?? node.view(),
});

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
  // Handle different node types - not all nodes have width/height methods
  let w = 0;
  let h = 0;
  
  if ('width' in node && typeof node.width === 'function') {
    w = node.width();
  }
  if ('height' in node && typeof node.height === 'function') {
    h = node.height();
  }
  const tl = pointInRef(node, ref, {x: -w / 2, y: -h / 2}); // top-left
  const br = pointInRef(node, ref, {x: +w / 2, y: +h / 2}); // bottom-right
  const c  = pointInRef(node, ref, {x: 0, y: 0});            // center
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
  const w = ref instanceof View2D ? ref.size().x : ref.width();
  const h = ref instanceof View2D ? ref.size().y : ref.height();
  return {
    left: -w / 2,
    right: w / 2,
    top: -h / 2,
    bottom: h / 2,
  };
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
      ? (useWorld ? to.absolutePosition() : pointInRef(to, o.container, {x: 0, y: 0}))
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

  // Compute both nodes in the same reference space (container or world).
  const n = edgesInRef(node, o.container ?? null);
  const t = edgesInRef(target, o.container ?? null);

  // Build the target position in that same space.
  const compute = () => {
    const nodeEdges = edgesInRef(node, o.container ?? null);
    switch (direction) {
      case 'left':
        return new Vector2(t.left + gap + n.width / 2, nodeEdges.cy);
      case 'right':
        return new Vector2(t.right - gap - n.width / 2, nodeEdges.cy);
      case 'up':
        return new Vector2(nodeEdges.cx, t.top + gap - n.height / 2);
      case 'down':
        return new Vector2(nodeEdges.cx, t.bottom - gap + n.height / 2);
    }
  };

  // Reactive vs one-off.
  if (o.live && duration === 0) {
    setPos(node, () => compute(), useWorld);
    return (function* () {})();
  }

  const pos = compute();
  if (duration <= 0) {
    setPos(node, pos, useWorld);
    return (function* () {})();
  }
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

  const n = edgesInRef(node, o.container ?? null);
  const t = edgesInRef(target, o.container ?? null);

  const compute = () => {
    switch (direction) {
      case 'left':
        return new Vector2(t.left - gap - n.width / 2, t.cy);
      case 'right':
        return new Vector2(t.right + gap + n.width / 2, t.cy);
      case 'up':
        return new Vector2(t.cx, t.top - gap - n.height / 2);
      case 'down':
        return new Vector2(t.cx, t.bottom + gap + n.height / 2);
    }
  };

  if (o.live && duration === 0) {
    setPos(node, () => compute(), useWorld);
    return (function* () {})();
  }

  const pos = compute();
  if (duration <= 0) {
    setPos(node, pos, useWorld);
    return (function* () {})();
  }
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

  const compute = () => {
    const ub = edgesInRef(upper, o.container ?? null).bottom;
    const lt = edgesInRef(lower, o.container ?? null).top;
    const y = (ub + lt) / 2;
    // Get current x from node's center in the reference space instead of reading position
    const nodeCenter = edgesInRef(node, o.container ?? null).cx;
    return new Vector2(nodeCenter, y);
  };

  if (o.live && duration === 0) {
    setPos(node, () => compute(), useWorld);
    return (function* () {})();
  }

  const pos = compute();
  if (duration <= 0) {
    setPos(node, pos, useWorld);
    return (function* () {})();
  }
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
export function toEdge(
  node: Node,
  direction: Direction,
  gap = 0,
  duration = 0,
  opts?: PlaceOpts,
) {
  const o = defaultOpts(node, opts);
  const useWorld = o.container === null;

  // Choose the reference for frame edges.
  const ref = o.container ?? o.viewForWorldEdges;
  const frame = containerEdges(ref); // in ref local space
  const n = edgesInRef(node, o.container ?? null);

  const compute = () => {
    // Get current position from node's center in the reference space
    const nodeEdges = edgesInRef(node, o.container ?? null);
    switch (direction) {
      case 'left':
        return new Vector2(frame.left + gap + n.width / 2, nodeEdges.cy);
      case 'right':
        return new Vector2(frame.right - gap - n.width / 2, nodeEdges.cy);
      case 'up':
        return new Vector2(nodeEdges.cx, frame.top + gap + n.height / 2);
      case 'down':
        return new Vector2(nodeEdges.cx, frame.bottom - gap - n.height / 2);
    }
  };

  if (o.live && duration === 0) {
    setPos(node, () => compute(), useWorld);
    return (function* () {})();
  }

  const pos = compute();
  if (duration <= 0) {
    setPos(node, pos, useWorld);
    return (function* () {})();
  }
  return (function* () {
    yield* (useWorld
      ? node.absolutePosition(pos!, duration)
      : node.position(pos!, duration));
  })();
}

/**
 * Move `node` to a corner of the reference frame.
 * Corners: UL, UR, DL, DR (Upper/Lower; Left/Right).
 * - Implemented by combining toEdge() horizontally + vertically.
 */
export function toCorner(
  node: Node,
  corner: Corner,
  gapX = 0,
  gapY = 0,
  duration = 0,
  opts?: PlaceOpts,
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