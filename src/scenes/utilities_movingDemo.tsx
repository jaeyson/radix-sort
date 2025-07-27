// demo_snap_and_follow.ts
import { Layout, makeScene2D, Rect } from '@motion-canvas/2d';
import { all, createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import {
  alignTo,
  betweenY,
  moveTo,
  nextTo,
  shift,
  toCorner,
  toEdge,
} from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // A local container so we can use LOCAL positioning (container space).
  const layer = createRef<Layout>();
  view.add(<Layout ref={layer} width={900} height={560} />);

  // Main block (the one everything else will "snap" to)
  const main = createRef<Rect>();
  layer().add(
    <Rect
      ref={main}
      width={160}
      height={100}
      fill={Solarized.base3}
      stroke={Solarized.blue}
      lineWidth={5}
      radius={14}
      x={-240}
      y={-120}
    >
      <MyTxt text="MAIN" fontSize={28} />
    </Rect>,
  );

  // Two “satellites” that will snap to MAIN and keep following it.
  const satR = createRef<Rect>();
  const satD = createRef<Rect>();
  layer().add(
    <Rect
      ref={satR}
      width={90}
      height={56}
      fill={Solarized.yellow}
      radius={10}
      x={220}
      y={-40}
    >
      <MyTxt text="sat R" fontSize={20} />
    </Rect>,
  );
  layer().add(
    <Rect
      ref={satD}
      width={90}
      height={56}
      fill={Solarized.magenta}
      radius={10}
      x={-100}
      y={200}
    >
      <MyTxt text="sat D" fontSize={20} />
    </Rect>,
  );

  // A label that we’ll align to MAIN’s top edge.
  const cap = createRef<MyTxt>();
  layer().add(<MyTxt ref={cap} text="caption" fontSize={22} />);

  // A pair of blocks and a symbol that sits midway between them (to show `betweenY`).
  const top = createRef<Rect>();
  const bot = createRef<Rect>();
  const mid = createRef<MyTxt>();
  layer().add(
    <Rect
      ref={top}
      width={110}
      height={60}
      fill={Solarized.green}
      radius={8}
      x={240}
      y={-160}
    >
      <MyTxt text="Top" fontSize={18} />
    </Rect>,
  );
  layer().add(
    <Rect
      ref={bot}
      width={110}
      height={60}
      fill={Solarized.red}
      radius={8}
      x={240}
      y={160}
    >
      <MyTxt text="Bot" fontSize={18} />
    </Rect>,
  );
  layer().add(<MyTxt ref={mid} text="⟷" fontSize={40} fill={Solarized.text} />);

  yield* waitFor(0.4);

  // --- SNAP PHASE ----------------------------------------------------
  // Snap satellites relative to MAIN (reactive: they keep following as MAIN moves).
  nextTo(satR(), main(), 'right', 16, 0, { container: layer(), live: true });
  nextTo(satD(), main(), 'down', 16, 0, { container: layer(), live: true });

  // Align the caption to MAIN’s top edge (reactive).
  alignTo(cap(), main(), 'up', 10, 0, { container: layer(), live: true });

  // Place the mid symbol midway between top/bot (reactive).
  betweenY(mid(), top(), bot(), 0, { container: layer(), live: true });
  // Keep it horizontally centered with MAIN as MAIN moves (reactive).
  alignTo(mid(), main(), 'left', 0, 0, { container: layer(), live: true });

  yield* waitFor(0.4);

  // --- DRIVE THE MAIN (followers stick) ------------------------------
  // Move MAIN a few times; satellites and caption keep following automatically.
  yield* moveTo(main(), new Vector2(-80, -40), 0.8, { container: layer() });
  yield* moveTo(main(), new Vector2(60, 70), 0.8, { container: layer() });
  yield* shift(main(), new Vector2(120, 0), 0.6, { container: layer() });
  yield* shift(main(), new Vector2(0, 120), 0.6, { container: layer() });

  // Also animate the top/bottom blocks to show the mid-symbol stays centered.
  yield* all(
    moveTo(top(), new Vector2(240, -200), 0.8, { container: layer() }),
    moveTo(bot(), new Vector2(240, 200), 0.8, { container: layer() }),
  );

  // --- EDGE/CORNER EXAMPLES (local frame = layer bounds) -------------
  yield* toEdge(main(), 'right', 20, 0.7, { container: layer() });
  yield* toCorner(satR(), 'DL', 20, 20, 0.7, { container: layer() });
  yield* toEdge(satD(), 'up', 14, 0.6, { container: layer() });

  yield* waitFor(1);

  // Fade out
  yield* all(
    main().opacity(0, 0.5),
    satR().opacity(0, 0.5),
    satD().opacity(0, 0.5),
    cap().opacity(0, 0.5),
    top().opacity(0, 0.5),
    bot().opacity(0, 0.5),
    mid().opacity(0, 0.5),
    layer().opacity(0.4, 0.5),
  );
});
