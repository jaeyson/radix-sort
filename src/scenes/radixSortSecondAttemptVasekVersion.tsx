import { Camera, Circle, Layout, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import {
  all,
  chain,
  createRef,
  Reference,
  sequence,
  ThreadGenerator,
  waitFor,
} from '@motion-canvas/core';

import { digitColormap, Digits } from '../components/digits';
import { Sorter } from '../components/sorter';
import { Solarized } from '../utilities';
import { MultiSpotlight } from '../utilities_multispotlight';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Motion Canvas also has a Camera component but it doesn't work for me when I add nodes
  // to it after it's created. Using a Node as a camera works fine.
  const cameraRef = createRef<Node>();
  view.add(<Node ref={cameraRef} />);

  const sorter1 = createRef<Sorter>();
  const sorter2 = createRef<Sorter>();
  cameraRef().add(<Sorter ref={sorter1} y={-100} />);
  cameraRef().add(<Sorter ref={sorter2} y={600} opacity={0} />);

  // Start the first sorter with red color (for second digit sorting)
  yield* (sorter1().funnel().children()[0] as any).fill(digitColormap[0], 0);

  const numbers = [
    '14',
    '36',
    '68',
    '78',
    '06',
    '28',
    '47',
    '12',
    '39',
    '11',
    '62',
    '65',
    '03',
  ];
  const numbersRefs: Reference<Digits>[] = [];

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<Digits>();
    cameraRef().add(
      <Digits ref={num} num={`${numbers[i]}`} x={1000} y={-240} layout={true} />,
    );
    numbersRefs.push(num);
  }

  yield* waitFor(1);

  const queuedNodes = numbers.map((num, i) => ({
    node: numbersRefs[i](),
    value: typeof num === 'string' ? parseInt(num) : num,
  }));
  yield* sorter1().queueUpAll(queuedNodes);

  // Highlight the second digits (rightmost, index 0) in red
  yield* all(...numbersRefs.map((num) => num().highlight(0, 0.5)));

  yield* waitFor(1);

  // First copy the numbers up (they stay with highlighted second digits)
  const copiedNumbers: Reference<Digits>[] = [];
  for (let i = 0; i < numbers.length; i++) {
    const copiedNum = createRef<Digits>();
    cameraRef().add(
      <Digits
        ref={copiedNum}
        num={`${numbers[i]}`}
        layout={true}
        position={numbersRefs[i]().position()}
      />,
    );
    copiedNumbers.push(copiedNum);
  }

  // Highlight their second digits red too
  yield* all(...copiedNumbers.map((num) => num().highlight(0, 0)));

  // Animate them up
  yield* all(...copiedNumbers.map((x) => x().position.add([0, -150], 1)));

  yield* waitFor(1);

  // Create MultiSpotlight and highlight numbers starting with 6
  const spotlight = new MultiSpotlight(view, {
    dimOpacity: 0.6,
    borderColor: Solarized.yellow,
    borderWidth: 3,
    zIndex: 200,
  });

  // Find all numbers that start with 6 (tens digit = 6)
  const sixesIndices = numbers
    .map((num, i) => ({ num: typeof num === 'string' ? parseInt(num) : num, i }))
    .filter(({ num }) => Math.floor(num / 10) === 6)
    .map(({ i }) => i);

  // Add sticky spotlight targets for bottom numbers starting with 6
  const bottomTargets = sixesIndices.map((i) => ({
    ref: () => numbersRefs[i](),
    pad: 20,
    border: false,
    shape: 'circle' as const,
    id: `bottom-6-${i}`,
  }));

  // Add sticky spotlight targets for top (copied) numbers starting with 6
  const topTargets = sixesIndices.map((i) => ({
    ref: () => copiedNumbers[i](),
    pad: 20,
    border: false,
    shape: 'circle' as const,
    id: `top-6-${i}`,
  }));

  // Add all targets at once
  spotlight.addStickyTargets([...bottomTargets, ...topTargets]);

  // Show spotlight before bucket sort
  yield* spotlight.show(0.5);
  yield* waitFor(1);

  // Make sure the sorter's funnel is in front of the numbers
  sorter1().moveToTop();
  sorter2().moveToTop();

  yield* sorter1().consumeAll((x) => x % 10);

  yield* waitFor(1);
  const intermediateNumbers = yield* sorter1().outputAll([0, 100], false);

  // Hide the spotlight after bucket sort completes
  yield* spotlight.hide(1);
  yield* waitFor(1);

  yield* waitFor(1);
  yield* all(cameraRef().position.add([0, -600], 1), sorter2().opacity(1, 1));

  // Set second sorter to blue for first digit sorting
  yield* (sorter2().funnel().children()[0] as any).fill(digitColormap[1], 1);

  yield* waitFor(1);

  // Queue up the existing numbers for second sort (they already have correct positions)
  const secondQueuedNodes = numbers.map((num, i) => ({
    node: numbersRefs[i](),
    value: typeof num === 'string' ? parseInt(num) : num,
  }));

  // Highlight first digits blue for second sort
  yield* all(...numbersRefs.map((num) => num().highlight(1, 0.5)));

  yield* sorter2().queueUpAll(secondQueuedNodes);
  yield* sorter2().consumeAll((x) => Math.floor(x / 10));
  yield* sorter2().outputAll([0, 100], false);

  yield* waitFor(3);
  yield* all(cameraRef().position([0, -150], 1), cameraRef().scale(0.6, 1));
  yield* waitFor(3);
});
