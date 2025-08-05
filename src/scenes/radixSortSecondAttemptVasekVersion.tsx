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

import { DIGIT_COLORMAP, Digits } from '../components/digits';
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
  yield* (sorter1().funnel().children()[0] as any).fill(DIGIT_COLORMAP[0], 0);

  const numbers = [
    '14',
    '26',
    '68',
    '78',
    '06',
    '28',
    '47',
    '12',
    '29',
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

  yield* waitFor(1);

  // First copy the numbers up (they start gray/unhighlighted)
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

  // Animate them up
  yield* all(...copiedNumbers.map((x) => x().position.add([0, -150], 1)));

  yield* waitFor(1);

  // Now highlight the second digits (rightmost, index 0) in red ONLY in the bottom sequence
  yield* all(...numbersRefs.map((num) => num().highlight(0, 0.5)));

  yield* waitFor(1);

  // Create MultiSpotlight and highlight numbers starting with 6
  const spotlight = new MultiSpotlight(view, {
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

  // Keep the second digits highlighted in the first sort output
  yield* all(
    ...intermediateNumbers.map((item) => {
      const digits = item.node as any;
      if (digits.highlight) {
        return digits.highlight(0, 0);
      }
      return waitFor(0);
    }),
  );

  // Keep the 6* spotlight and transition to highlighting digit groups in the output
  // First, clear the original 6* targets (both input and copied sequences)
  spotlight.clearTargets();

  // Add only the 6* numbers from the output sequence
  const outputSixesIndices = intermediateNumbers
    .map((item, i) => ({ num: item.value, index: i }))
    .filter(({ num }) => Math.floor(num / 10) === 6)
    .map(({ index }) => index);

  if (outputSixesIndices.length > 0) {
    const outputSixesTargets = outputSixesIndices.map((i) => ({
      ref: () => intermediateNumbers[i].node,
      pad: 20,
      border: false,
      shape: 'circle' as const,
      id: `output-6-${i}`,
    }));
    spotlight.addStickyTargets(outputSixesTargets);
  }

  yield* waitFor(1);

  // Now transition through each digit group in the output sequence (0-9)
  for (let d = 0; d <= 9; d++) {
    // Skip digit 6 since it's already being shown at the beginning
    if (d === 6) continue;

    // Find indices of numbers starting with digit d in the output
    const digitIndices = intermediateNumbers
      .map((item, i) => ({ num: item.value, index: i }))
      .filter(({ num }) => Math.floor(num / 10) === d)
      .map(({ index }) => index);

    if (digitIndices.length <= 1) continue; // Only spotlight groups of size 2 or more

    // Add spotlight targets for this digit group in the output
    const targets = digitIndices.map((i) => ({
      ref: () => intermediateNumbers[i].node,
      pad: 20,
      border: false,
      shape: 'circle' as const,
      id: `output-digit-${d}-${i}`,
    }));

    // Use the animated transition method
    yield* spotlight.transitionToTargets(targets, 0.4);

    // Pause to show this group
    if (d === 0 || d === 1) {
      yield* waitFor(0.8);
    } else {
      yield* waitFor(0.2);
    }
  }

  // Hide the spotlight after finishing all digit groups
  yield* spotlight.hide(1);
  yield* waitFor(1);

  yield* waitFor(1);
  yield* all(cameraRef().position.add([0, -600], 1), sorter2().opacity(1, 1));

  // Set second sorter to blue for first digit sorting
  yield* (sorter2().funnel().children()[0] as any).fill(DIGIT_COLORMAP[1], 1);

  yield* waitFor(1);

  // Create new Digits components for the second sorter input
  const copiedIntermediateNumbers: { node: Digits; value: number }[] = [];

  for (let i = 0; i < intermediateNumbers.length; i++) {
    const copiedNum = createRef<Digits>();
    const originalValue = intermediateNumbers[i].value;

    // Preserve leading zeros by formatting numbers less than 10
    const numStr = originalValue < 10 ? `0${originalValue}` : `${originalValue}`;

    cameraRef().add(
      <Digits
        ref={copiedNum}
        num={numStr}
        layout={true}
        position={intermediateNumbers[i].node.position()}
      />,
    );

    // Move the copied number below the original
    copiedNum().moveBelow(intermediateNumbers[i].node);

    // Store both the node and value for queueUpAll
    copiedIntermediateNumbers.push({
      node: copiedNum(),
      value: originalValue,
    });
  }

  // Highlight the FIRST digits (blue) in the copied sequence
  yield* all(...copiedIntermediateNumbers.map((item) => item.node.highlight(1, 0.5)));

  // Queue up the COPIED numbers for the second sort
  yield* sorter2().queueUpAll(copiedIntermediateNumbers);

  // The original numbers should maintain their red highlighting (right digit)
  // No need to change them - they already have highlight(0) from earlier

  yield* sorter2().consumeAll((x) => Math.floor(x / 10));
  yield* sorter2().outputAll([0, 100], false);

  yield* waitFor(3);
  yield* all(cameraRef().position([0, -150], 1), cameraRef().scale(0.6, 1));
  yield* waitFor(3);
});
