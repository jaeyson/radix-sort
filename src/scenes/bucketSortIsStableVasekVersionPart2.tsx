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

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);
  const logger = useLogger();

  // Take the original sequence and sort within each digit group
  const originalNumbers = commonNumbers;

  // Group numbers by their tens digit and their original positions
  const digitGroups = new Map<number, { value: number | string; position: number }[]>();

  originalNumbers.forEach((num, pos) => {
    const numValue = typeof num === 'string' ? parseInt(num) : num;
    const tensDigit = Math.floor(numValue / 10);

    if (!digitGroups.has(tensDigit)) {
      digitGroups.set(tensDigit, []);
    }
    digitGroups.get(tensDigit)!.push({ value: num, position: pos });
  });

  // Sort each digit group by value
  digitGroups.forEach((group) => {
    group.sort((a, b) => {
      const aVal = typeof a.value === 'string' ? parseInt(a.value) : a.value;
      const bVal = typeof b.value === 'string' ? parseInt(b.value) : b.value;
      return aVal - bVal;
    });
  });

  // Create new sequence by distributing sorted groups back to original positions
  const numbers = new Array(originalNumbers.length);
  digitGroups.forEach((group) => {
    group.forEach((item, groupIndex) => {
      // Find the groupIndex-th position for this digit group in original sequence
      const originalPositions = group.map((g) => g.position).sort((a, b) => a - b);
      numbers[originalPositions[groupIndex]] = item.value;
    });
  });
  const numbersRefs: Reference<Digits>[] = [];

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} />); // Visible from the beginning (green)

  // Create numbers with proper layout
  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<Digits>();
    view.add(
      <Digits ref={num} num={`${numbers[i]}`} x={1000} y={-180} layout={true} />,
    );
    numbersRefs.push(num);
  }

  // Queue up the numbers
  yield* sorter().queueUpAll(
    numbers.map((num, i) => ({
      node: numbersRefs[i](),
      value: typeof num === 'string' ? parseInt(num) : num,
    })),
  );

  yield* waitFor(1);

  // 2. Make left digit and sorter blue at the same time
  yield* all(
    ...numbersRefs.map((num) => num().highlight(1, 0.5)),
    (sorter().funnel().children()[0] as any).fill(DIGIT_COLORMAP[1], 1),
  );
  yield* waitFor(1);

  // 3. Multiple spotlights for each digit group
  const spotlight = new MultiSpotlight(view, {
    borderColor: Solarized.yellow,
    borderWidth: 3,
    zIndex: 200,
  });

  // SHOW THE SPOTLIGHT ONCE AND KEEP IT ON
  yield* spotlight.show(0.5);
  yield* waitFor(0.5);

  // Go through each digit 0-9 and spotlight numbers starting with that digit
  for (let d = 0; d <= 9; d++) {
    // Find indices of numbers starting with digit d
    const digitIndices = numbers
      .map((num, i) => ({
        num: typeof num === 'string' ? parseInt(num) : num,
        index: i,
      }))
      .filter(({ num }) => Math.floor(num / 10) === d)
      .map(({ index }) => index);

    if (digitIndices.length <= 1) continue; // Only spotlight groups of size 2 or more

    // Add spotlight targets for this digit group
    const targets = digitIndices.map((i) => ({
      ref: () => numbersRefs[i](),
      pad: 20,
      border: false,
      shape: 'circle' as const,
      id: `digit-${d}-${i}`,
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

  // Animate clearing all spotlights and finish the first spotlight
  yield* spotlight.clearAnimatedTargets(0.3);
  yield* waitFor(0.3);
  yield* spotlight.hide(0.5);

  yield* waitFor(0.5);

  // 4. Run the bucket sort (without any spotlight)
  sorter().moveToTop();
  yield* sorter().consumeAll((x) => Math.floor(x / 10));

  yield* waitFor(1);
  const outputPos = sorter()
    .bucketPos(0)
    .add([-300, sorter().bucketHeight + 75]);
  yield* sorter().outputAll(outputPos);

  yield* waitFor(1);

  // 5. Create a brand new spotlight for the final output sequence

  // Create a fresh spotlight for the final result
  const finalSpotlight = new MultiSpotlight(view, {
    borderColor: Solarized.orange,
    borderWidth: 4,
    zIndex: 200,
  });

  const finalTargets = numbersRefs.map((ref, i) => ({
    ref: () => ref(),
    pad: 25,
    border: false,
    shape: 'rect' as const,
    id: `final-${i}`,
  }));

  yield* finalSpotlight.addAnimatedTargets(finalTargets, 0.7);
  yield* finalSpotlight.show(0.5);

  yield* waitFor(2.5);

  // Clean finish
  yield* finalSpotlight.hide(0.5);
  yield* waitFor(1);
});
