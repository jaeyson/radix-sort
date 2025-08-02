import { Circle, makeScene2D, Node } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeOutBack,
  easeOutQuad,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { indicate, Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

/*
 * Ikigai‑style four‑circle Venn animation
 */

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // ───────── layout constants ──────────
  const R = 230; // circle radius
  const OPACITY = 0.55; // final alpha for each circle (lets colours mix)

  const positions = {
    red: new Vector2(0, -R * 0.8), // top
    green: new Vector2(-R * 0.8, 0), // left
    blue: new Vector2(0, R * 0.8), // bottom
    yellow: new Vector2(R * 0.8, 0), // right
  } as const;

  const colours = {
    red: '#f2c6c6', // pastel red
    green: '#c9e4c9', // pastel green
    blue: '#cbd9ff', // pastel blue
    yellow: '#fde9b9', // pastel yellow
    stroke: '#666',
  } as const;

  // ───────── helpers ──────────
  const circles = {
    red: createRef<Circle>(),
    green: createRef<Circle>(),
    blue: createRef<Circle>(),
    yellow: createRef<Circle>(),
  } as const;

  const labels = {
    red: createRef<MyTxt>(),
    green: createRef<MyTxt>(),
    blue: createRef<MyTxt>(),
    yellow: createRef<MyTxt>(),
  } as const;

  type Key = keyof typeof circles;
  const order: Key[] = ['red', 'green', 'blue', 'yellow'];

  // ───────── create nodes ──────────
  order.forEach((key) => {
    view.add(
      <Circle
        ref={circles[key]}
        radius={R}
        position={positions[key]}
        fill={colours[key]}
        stroke={colours.stroke}
        lineWidth={3}
        opacity={0} // start invisible
        scale={0}
        // crucial: let the colours actually blend where circles overlap
        compositeOperation="multiply"
      />,
    );

    view.add(
      <MyTxt
        ref={labels[key]}
        text={
          key === 'red'
            ? 'What you\nlove'
            : key === 'green'
              ? "What you\'re\ngood at"
              : key === 'blue'
                ? 'What you can\nbe paid for'
                : 'What the world\nneeds'
        }
        fontSize={30}
        fontWeight={600}
        fill={'#333'}
        align={'center'}
        position={positions[key]}
        opacity={0}
      />,
    );
  });

  // ───────── intro animation ──────────
  for (const key of order) {
    yield* all(
      circles[key]().opacity(OPACITY, 0.8, easeOutQuad),
      circles[key]().scale(1, 0.8, easeOutBack),
      labels[key]().opacity(1, 0.8),
    );
    yield* waitFor(0.4);
  }

  // ───────── intersection labels ──────────
  const ints = [
    { txt: 'passion', pos: new Vector2(-R * 0.35, -R * 0.35) },
    { txt: 'mission', pos: new Vector2(R * 0.35, -R * 0.35) },
    { txt: 'profession', pos: new Vector2(-R * 0.35, R * 0.35) },
    { txt: 'vocation', pos: new Vector2(R * 0.35, R * 0.35) },
  ] as const;

  const intRefs = ints.map(() => createRef<MyTxt>());

  ints.forEach((d, i) =>
    view.add(
      <MyTxt
        ref={intRefs[i]}
        text={d.txt}
        fontSize={26}
        fill={'#444'}
        align={'center'}
        position={d.pos}
        opacity={0}
      />,
    ),
  );

  yield* all(...intRefs.map((r) => r().opacity(1, 0.8)));

  yield* waitFor(2);

  // emphasise the last circle
  yield* indicate(circles.yellow());
  yield* waitFor(2);
});
