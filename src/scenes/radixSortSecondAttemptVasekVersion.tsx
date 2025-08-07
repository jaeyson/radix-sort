import { Camera, Circle, Layout, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import {
  all,
  chain,
  createRef,
  linear,
  PossibleVector2,
  Reference,
  sequence,
  ThreadGenerator,
  useLogger,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { DIGIT_COLORMAP, Digits } from '../components/digits';
import { Sorter } from '../components/sorter';
import { FONT_SIZES, Solarized } from '../utilities';
import { playRandomClickSound } from '../utilities_audio';
import { BoundingRect } from '../utilities_components';
import { MultiSpotlight } from '../utilities_multispotlight';
import { MyLatex, MyTxt } from '../utilities_text';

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
  const finalTwoDigitOutput = yield* sorter2().outputAll([0, 100], false);

  yield* waitFor(3);
  yield* all(cameraRef().position([0, -150], 1), cameraRef().scale(0.6, 1));
  yield* waitFor(1);

  // Add highlight rectangles next to both bucket sorts
  const firstSorterHighlight = createRef<BoundingRect>();
  const secondSorterHighlight = createRef<BoundingRect>();

  cameraRef().add(
    <BoundingRect
      ref={firstSorterHighlight}
      opacity={0}
      direction="row"
      gap={10}
      alignItems="center"
    >
      <MyLatex
        tex="\text{Less-significant bucket sort }"
        fontSize={FONT_SIZES.LARGE}
        fill={Solarized.textDarkBg}
      />
      <MyTxt text="🔥" fontSize={FONT_SIZES.LARGE} />
    </BoundingRect>,
  );

  cameraRef().add(
    <BoundingRect
      ref={secondSorterHighlight}
      opacity={0}
      direction="row"
      gap={10}
      alignItems="center"
    >
      <MyLatex
        tex="\text{More-significant bucket sort }"
        fontSize={FONT_SIZES.LARGE}
        fill={Solarized.textDarkBg}
      />
      <MyTxt text="🔥" fontSize={FONT_SIZES.LARGE} />
    </BoundingRect>,
  );

  // Position next to the sorters
  yield* firstSorterHighlight().nextTo(sorter1(), 'right', -300, 0);
  yield* secondSorterHighlight().nextTo(sorter2(), 'right', -300, 0);

  // Show the highlights with staggered timing
  yield* firstSorterHighlight().opacity(1, 0.8);
  yield* waitFor(1);
  yield* secondSorterHighlight().opacity(1, 0.8);
  yield* waitFor(2);

  yield* all(
    firstSorterHighlight().opacity(0, 0.8),
    secondSorterHighlight().opacity(0, 0.8),
  );
  yield* waitFor(2);

  // STEP 1: Add leftmost digits to create 3-digit numbers for ALL sequences
  const leftmostDigits = [
    '2',
    '2',
    '0',
    '0',
    '7',
    '1',
    '0',
    '8',
    '1',
    '5',
    '2',
    '1',
    '4',
  ];

  // Helper function for consistent movement speed (same as Sorter)
  const moveAtConstantSpeed = (node: Node, pos: PossibleVector2) => {
    const distance = new Vector2(pos).sub(node.position()).magnitude;
    const speedPixelsPerSecond = 800;
    return node.position(pos, distance / speedPixelsPerSecond, linear);
  };

  // Helper function to convert 2-digit to 3-digit
  const convertTo3Digit = (value: number) => {
    const twoDigit = value < 10 ? `0${value}` : `${value}`;
    const origIdx = numbers.findIndex((num) => num === twoDigit);
    const leftDigit = origIdx >= 0 ? leftmostDigits[origIdx] : '1';
    return leftDigit + twoDigit;
  };

  /**
   * In-place upgrade of a whole row from 2-digit to 3-digit numbers.
   * For every position i do:
   *   1) shove nodes i..end right by one digitWidth
   *   2) cross-fade the old 2-digit glyph into its 3-digit version
   *      so that their right edges stay aligned.
   *
   * @param row           references or {node,value} objects in visual order
   * @param valueOf       how to obtain the numeric value from row[k]
   * @param highlightIdx  which digit (0 = LSD, 1, 2 …) to keep highlighted
   *                      or  null  for "no highlight"
   * @returns Digits[]    upgraded nodes in the same order
   */
  function* addDigitsSequentially(
    row: (Reference<Digits> | { node: Digits; value: number })[],
    valueOf: (item: any, i: number) => number,
    highlightIdx: number | null,
    playSound: boolean = false,
  ): ThreadGenerator {
    // pull out the Digits nodes
    const nodes = row.map((r) => ('node' in r ? r.node : r()));

    // approximate width of ONE digit (take half of the first glyph's width)
    const digitWidth = nodes[0].cacheBBox().width / 3;

    for (let i = 0; i < nodes.length; i++) {
      if (playSound) playRandomClickSound();
      const oldNode = nodes[i];
      const newValue = convertTo3Digit(valueOf(row[i], i));

      /* ── step 1 ────────────────────────────────────────────────────────── */
      yield* all(
        ...nodes
          .slice(i)
          .map((n) => moveAtConstantSpeed(n, n.position().addX(digitWidth))),
      );

      /* ── step 2 ────────────────────────────────────────────────────────── */
      const newRef = createRef<Digits>();
      cameraRef().add(
        <Digits
          ref={newRef}
          num={newValue}
          layout
          position={oldNode.position()} // initial pos = old glyph's pos
          opacity={0}
        />,
      );

      // right-align the new glyph with the old one
      newRef().moveBelow(oldNode);
      yield* newRef().alignTo(oldNode, 'right', 0, 0);

      if (highlightIdx !== null) yield* newRef().highlight(highlightIdx, 0);

      yield* all(oldNode.opacity(0, 0.15), newRef().opacity(1, 0.15));

      oldNode.remove();
      nodes[i] = newRef(); // keep array up-to-date
    }

    return nodes;
  }

  // Apply sequential digit addition to all three rows simultaneously
  let topNodes: Digits[], middleNodes: Digits[], bottomNodes: Digits[];

  yield* all(
    (function* () {
      topNodes = yield* addDigitsSequentially(
        copiedNumbers, // TOP – grey
        (_item, i) =>
          typeof numbers[i] === 'string' ? parseInt(numbers[i]) : numbers[i],
        null,
        true,
      );
    })(),
    (function* () {
      middleNodes = yield* addDigitsSequentially(
        intermediateNumbers, // MIDDLE – red rightmost
        (item) => item.value,
        0,
        false,
      );
    })(),
    (function* () {
      bottomNodes = yield* addDigitsSequentially(
        finalTwoDigitOutput, // BOTTOM – blue middle
        (item) => item.value,
        1,
        false,
      );
    })(),
  );

  // Highlighting is automatically applied by addDigitsSequentially based on highlightIdx parameter

  yield* waitFor(1);
  yield* all(cameraRef().position([-100, -650], 1), cameraRef().scale(1, 1));

  // STEP 2: MultiSpotlight to show groups by hundreds digit in the BOTTOM sequence
  const digitGroupSpotlight = new MultiSpotlight(cameraRef(), {
    borderColor: Solarized.yellow,
    borderWidth: 3,
    zIndex: 200,
  });

  // initial show will be triggered after first target group

  // Show groups by hundreds digit (1, 2, 3) in the bottom sequence only
  const logger = useLogger();
  let firstGroup = true;
  for (let h = 0; h <= 2; h++) {
    const matchingNodes: Digits[] = [];
    bottomNodes.forEach((node, i) => {
      const valueStr = (node as Digits).digits
        .map((d) => d.text())
        .reverse()
        .join('');
      const firstDigit = parseInt(valueStr[0]);
      if (firstDigit === h) matchingNodes.push(node);
    });

    const valuesInGroup = matchingNodes.map((node) =>
      (node as Digits).digits
        .map((d) => d.text())
        .reverse()
        .join(''),
    );
    logger.debug(`Hundreds group ${h} -> [${valuesInGroup.join(', ')}]`);
    if (matchingNodes.length <= 1) continue;

    const targets = matchingNodes.map((node, i) => ({
      ref: () => node,
      pad: 20,
      border: false,
      shape: 'circle' as const,
      id: `hundreds-${h}-${i}`,
    }));

    logger.debug(`Targets for group ${h}: ` + targets.map((t) => t.id).join(','));

    if (firstGroup) {
      digitGroupSpotlight.clearTargets();
      digitGroupSpotlight.addStickyTargets(targets);
      yield* digitGroupSpotlight.show(0.4);
      firstGroup = false;
    } else {
      yield* digitGroupSpotlight.clearAnimatedTargets(0.2);
      digitGroupSpotlight.addStickyTargets(targets);
      yield* digitGroupSpotlight.show(0.4);
    }
    yield* waitFor(0.8);
  }

  yield* digitGroupSpotlight.hide(0.5);
  yield* waitFor(1);

  // STEP 3: Final sort - copy only the bottom sequence
  yield* cameraRef().position([-50, -1400], 1);

  const sorter3 = createRef<Sorter>();
  cameraRef().add(
    <Sorter ref={sorter3} y={1300} opacity={0} queueOffset={120} bucketWidth={140} />,
  );
  yield* (sorter3().funnel().children()[0] as any).fill(DIGIT_COLORMAP[2], 0);
  yield* sorter3().opacity(1, 1);

  // Set sorter to green for leftmost digit sorting
  yield* waitFor(1);

  // Copy bottom sequence for the third sort
  const forFinalSort: { node: Digits; value: number }[] = [];
  for (let i = 0; i < bottomNodes.length; i++) {
    const node = bottomNodes[i];
    const copied = createRef<Digits>();
    const num = (node as any)
      .children()
      .map((c: any) => c.text())
      .join('');

    cameraRef().add(
      <Digits ref={copied} num={num} layout={true} position={node.position()} />,
    );

    copied().moveBelow(node);
    forFinalSort.push({ node: copied(), value: parseInt(num) });
  }

  // Highlight leftmost digits (index 2) in green
  yield* all(...forFinalSort.map((item) => item.node.highlight(2, 0.5)));
  yield* waitFor(1);

  // STEP 4: Execute final sort
  sorter3().moveToTop();
  yield* sorter3().queueUpAll(forFinalSort);
  yield* sorter3().consumeAll((x) => Math.floor(x / 100));
  const finalSortedOutput = yield* sorter3().outputAll([100, 100], false);

  yield* waitFor(1);

  // STEP 5: Final spotlight on completely sorted sequence
  const finalSpotlight = new MultiSpotlight(cameraRef(), {
    borderColor: Solarized.green,
    borderWidth: 4,
    zIndex: 200,
  });

  const finalTargets = finalSortedOutput.map((item, i) => ({
    ref: () => item.node,
    pad: 25,
    border: false,
    shape: 'rect' as const,
    id: `final-sorted-${i}`,
  }));

  yield* finalSpotlight.addAnimatedTargets(finalTargets, 0.7);
  yield* finalSpotlight.show(0.5);

  yield* waitFor(3);

  yield* finalSpotlight.hide(0.5);
  yield* waitFor(1);
});
