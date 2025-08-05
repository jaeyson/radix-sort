import { makeScene2D } from '@motion-canvas/2d';
import { createRef, sequence, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { MyLatex, MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Create header
  const header = createRef<MyLatex>();
  view.add(
    <MyLatex
      ref={header}
      tex="\text{The plan:}"
      fontSize={64}
      fontWeight={700}
      fill={Solarized.text}
      position={new Vector2(0, -200)}
      opacity={0}
    />,
  );

  // Create list items
  const item1 = createRef<MyTxt>();
  const item2 = createRef<MyTxt>();
  const item3 = createRef<MyTxt>();

  view.add(
    <MyTxt
      ref={item1}
      text="1. Run Bucketsort"
      fontSize={48}
      fill={Solarized.text}
      textAlign="left"
      position={new Vector2(0, -50)}
      opacity={0}
    />,
  );

  view.add(
    <MyTxt
      ref={item2}
      text="2. Run Bucketsort"
      fontSize={48}
      fill={Solarized.text}
      textAlign="left"
      position={new Vector2(0, 20)}
      opacity={0}
    />,
  );

  view.add(
    <MyTxt
      ref={item3}
      text="3. Profit"
      fontSize={48}
      fill={Solarized.text}
      textAlign="left"
      position={new Vector2(0, 90)}
      opacity={0}
    />,
  );

  // Show header first
  yield* header().opacity(1, 0.8);
  yield* waitFor(1);

  // Show list items one by one with delays and align them
  yield* item1().opacity(1, 0.6);
  yield* waitFor(1.2);

  yield* item2().alignTo(item1(), 'left', 0, 0);
  yield* item2().opacity(1, 0.6);
  yield* waitFor(1.2);

  yield* item3().alignTo(item1(), 'left', 0, 0);
  yield* item3().opacity(1, 0.6);
  yield* waitFor(2);
});
