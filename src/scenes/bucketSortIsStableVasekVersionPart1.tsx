import { Circle, Line, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import {
  all,
  chain,
  createRef,
  delay,
  Reference,
  sequence,
  useLogger,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { DIGIT_COLORMAP, Digits } from '../components/digits';
import { Sorter } from '../components/sorter';
import { commonNumbers, Solarized } from '../utilities';
import { playSuckSound } from '../utilities_audio';
import { MultiSpotlight } from '../utilities_multispotlight';
import { MyTxt } from '../utilities_text';

function zip<T, U>(a: T[], b: U[]): [T, U][] {
  return a.map((k, i) => [k, b[i]]);
}

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const numbers = commonNumbers;
  const numbersRefs: Reference<Digits>[] = [];

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} />); // Visible from the beginning

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<Digits>();
    view.add(
      <Digits
        ref={num}
        num={`${numbers[i]}`}
        x={1000}
        y={-180}
        layout={true} // Add this prop to fix digit positioning
      />,
    );
    numbersRefs.push(num);
  }

  yield* sorter().queueUpAll(
    numbers.map((num, i) => ({
      node: numbersRefs[i](),
      value: typeof num === 'string' ? parseInt(num) : num,
    })),
  );

  yield* waitFor(1);

  // First copy the numbers up (they stay gray)
  const copiedNumbers: Reference<Digits>[] = [];
  for (let i = 0; i < numbers.length; i++) {
    const copiedNum = createRef<Digits>();
    view.add(
      <Digits
        ref={copiedNum}
        num={`${numbers[i]}`}
        layout={true} // This is crucial!
        position={numbersRefs[i]().position()}
      />,
    );
    copiedNumbers.push(copiedNum);
  }

  // Animate them up
  yield* all(...copiedNumbers.map((x) => x().position.add([0, -200], 1)));

  yield* waitFor(1);

  // THEN highlight the first digits and turn sorter blue
  yield* all(
    ...numbersRefs.map((num) => num().highlight(1, 0.5)),
    (sorter().funnel().children()[0] as any).fill(DIGIT_COLORMAP[1], 1),
  );
  yield* waitFor(1);

  yield* waitFor(1);
  // Don't animate opacity - sorter is already visible

  // Create MultiSpotlight and highlight numbers starting with 7
  const spotlight = new MultiSpotlight(view, {
    dimOpacity: 0.6,
    borderColor: Solarized.yellow,
    borderWidth: 3,
    zIndex: 200, // Make sure it's above other elements
  });

  // Find all numbers that start with 7 (tens digit = 7)
  const sevensIndices = numbers
    .map((num, i) => ({ num: typeof num === 'string' ? parseInt(num) : num, i }))
    .filter(({ num }) => Math.floor(num / 10) === 7)
    .map(({ i }) => i);

  // Add sticky spotlight targets for bottom numbers starting with 7
  const bottomTargets = sevensIndices.map((i) => ({
    ref: () => numbersRefs[i](),
    pad: 20,
    border: false,
    shape: 'circle' as const,
    id: `bottom-7-${i}`,
  }));

  // Add sticky spotlight targets for top (copied) numbers starting with 7
  const topTargets = sevensIndices.map((i) => ({
    ref: () => copiedNumbers[i](),
    pad: 20,
    border: false,
    shape: 'circle' as const,
    id: `top-7-${i}`,
  }));

  // Add all targets at once
  spotlight.addStickyTargets([...bottomTargets, ...topTargets]);

  // Show spotlight and keep it visible throughout the sorting
  yield* spotlight.show(0.5);
  yield* waitFor(2);

  // Make sure the sorter's funnel is in front of the numbers
  sorter().moveToTop();

  // Run the actual bucket sort
  yield* sorter().consumeAll((x) => Math.floor(x / 10));

  yield* waitFor(1);
  yield* sorter().outputAll(
    sorter()
      .bucketPos(0)
      .add([-300, sorter().bucketHeight + 75]),
  );

  yield* waitFor(1);

  // Hide the spotlight after bucket sort completes
  yield* spotlight.hide(1);
  yield* waitFor(1);
});
