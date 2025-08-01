import { Circle, Line, makeScene2D, Rect } from '@motion-canvas/2d';
import { createEffect, createSignal, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);
  const rect = <Rect fill={'blue'} size={200} />;
  const circ = <Circle fill={'red'} size={50} y={50} />;
  view.add(rect);
  view.add(circ);
  const signal = rect.rotation;
  const pos = createEffect(() => {
    circ.nextTo(rect, 'up', 10);
    circ.alignTo(rect, 'left', 10);
  });
  yield* rect.rotation(360, 3);
  yield* waitFor(2);
});
