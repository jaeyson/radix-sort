import { makeScene2D, Rect } from '@motion-canvas/2d';
import { createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized, TIMING } from '../utilities';
import { arrangeInGrid } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Create 6 colorful squares
  const elements: Rect[] = [];
  const elementRefs = Array.from({ length: 6 }, () => createRef<Rect>());
  const colors = [
    Solarized.red,
    Solarized.green,
    Solarized.blue,
    Solarized.yellow,
    Solarized.magenta,
    Solarized.cyan,
  ];

  view.add(
    <>
      {elementRefs.map((ref, i) => (
        <Rect
          ref={ref}
          width={80}
          height={80}
          radius={8}
          fill={colors[i]}
          stroke={Solarized.base01}
          lineWidth={2}
          layout={false}
          position={
            new Vector2((Math.random() - 0.5) * 800, (Math.random() - 0.5) * 600)
          }
        >
          <MyTxt
            text={(i + 1).toString()}
            fontSize={32}
            fontWeight={700}
            fill={Solarized.base03}
          />
        </Rect>
      ))}
    </>,
  );

  // Wait for initialization
  yield;
  elementRefs.forEach((ref) => elements.push(ref()));

  // Demo 1: Auto-arrange in 2×3 grid
  yield* waitFor(0.5);
  yield* arrangeInGrid(elements, 2, 3, 30, 30, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 2: Single row
  yield* arrangeInGrid(elements, 1, 0, 40, 20, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 3: Single column
  yield* arrangeInGrid(elements, 0, 1, 20, 25, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 4: Back to 2×3 grid, centered
  yield* arrangeInGrid(elements, 2, 3, 25, 25, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM * 2);
});
