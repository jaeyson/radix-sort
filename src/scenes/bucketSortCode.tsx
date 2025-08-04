import { Img, Line, makeScene2D } from '@motion-canvas/2d';
import { all, createRef, Vector2, waitFor } from '@motion-canvas/core';

import bucketSortCode from '../assets/bucketsort.png';
import { Solarized } from '../utilities';
import { shift } from '../utilities_moving';
import { MyLatex } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);
  const pointatline = (i: number) => [
    new Vector2(-2000, 162 * (i - 6.5)),
    new Vector2(-1700, 162 * (i - 6.5)),
  ];
  const img = createRef<Img>();
  view.add(<Img src={bucketSortCode} scale={0.4} ref={img}></Img>);

  for (const i of [5, 10, 9]) {
    img().add(
      <Line
        points={pointatline(i)}
        stroke={Solarized.orange}
        lineWidth={30}
        arrowSize={100}
        opacity={0}
        endArrow
      />,
    );
  }

  const op = (what: number[], val: number) =>
    all(...what.map((i) => img().children()[i].opacity(val, 1)));
  yield* waitFor(2);
  yield* op([0, 1], 1);
  yield* waitFor(2);
  yield* op([0, 1], 0);
  yield* waitFor(2);
  yield* op([2], 1);
  yield* waitFor(2);
  yield* op([2], 0);
  yield* waitFor(2);
  const latex = (
    <MyLatex
      tex={`O(n + d)`}
      fontSize={100}
      fill={Solarized.orange}
      opacity={0}
      x={650}
    />
  );

  const dLabel = createRef<MyLatex>();
  const value10 = createRef<MyLatex>();
  const value32 = createRef<MyLatex>();

  view.add(latex);
  view.add(
    <MyLatex
      ref={dLabel}
      tex={`d = `}
      fontSize={80}
      fill={Solarized.text}
      opacity={0}
      x={600}
      y={160}
    />,
  );
  view.add(
    <MyLatex
      ref={value10}
      tex={`10`}
      fontSize={80}
      fill={Solarized.text}
      opacity={0}
    />,
  );
  view.add(
    <MyLatex
      ref={value32}
      tex={`2^{32}`}
      fontSize={80}
      fill={Solarized.text}
      opacity={0}
    />,
  );

  yield* all(img().position([-250, 0], 1), latex.opacity(1, 1), img().scale(0.35, 1));

  // Show d = label first, then position and show 10
  yield* dLabel().opacity(1, 0.5);

  // Position 10 next to the label using nextTo and alignTo
  yield* value10().nextTo(dLabel(), 'right', 20, 0);
  yield* value10().alignTo(dLabel(), 'down', 0, 0);
  yield* value10().shift([0, -5], 0);
  yield* value10().opacity(1, 0.5);
  yield* waitFor(1.5);

  // Position 2^32 at the same location (but keep it invisible for now)
  yield* value32().nextTo(dLabel(), 'right', 20, 0);
  yield* value32().alignTo(dLabel(), 'down', 0, 0);
  yield* value32().shift([0, -5], 0);

  // Erase 10 then add 2^32
  yield* value10().opacity(0, 0.3);
  yield* waitFor(0.2);
  yield* value32().opacity(1, 0.3);

  yield* waitFor(2);
});
