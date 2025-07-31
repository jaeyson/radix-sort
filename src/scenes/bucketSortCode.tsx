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
      tex={`\\Theta(n + d)`}
      fontSize={100}
      fill={Solarized.orange}
      opacity={0}
      x={650}
    />
  );
  view.add(latex);
  yield* all(
    shift(img(), new Vector2(-250, 0), 1),
    latex.opacity(1, 1),
    img().scale(0.35, 1),
  );
  yield* waitFor(2);
});
