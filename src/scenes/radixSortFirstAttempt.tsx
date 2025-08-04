import { Circle, Layout, Line, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import {
  all,
  chain,
  createRef,
  Reference,
  sequence,
  ThreadGenerator,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { DIGIT_COLORMAP, Digits } from '../components/digits';
import { Sorter } from '../components/sorter';
import { commonNumbers, Solarized } from '../utilities';
import { BoundingRect } from '../utilities_components';
import { Spotlight } from '../utilities_spotlight';
import { MyLatex, MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Create camera node to contain all elements
  const cameraRef = createRef<Node>();
  view.add(<Node ref={cameraRef} />);

  const sorter = createRef<Sorter>();
  const sorter2 = createRef<Sorter>();
  cameraRef().add(<Sorter ref={sorter} />);
  cameraRef().add(
    <Sorter ref={sorter2} y={600} opacity={0} funnelColor={DIGIT_COLORMAP[0]} />,
  );

  const numbers = commonNumbers;
  const numbersRefs: Reference<Digits>[] = [];

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<Digits>();
    cameraRef().add(
      <Digits x={1000} y={-180} layout={true} ref={num} num={numbers[i]} />,
    );
    numbersRefs.push(num);
  }

  yield* waitFor(1);

  const queuedNodes = numbers.map((num, i) => ({
    node: numbersRefs[i](),
    value: typeof num === 'string' ? parseInt(num) : num,
  }));
  yield* sorter().queueUpAll(queuedNodes);

  // Save positions after queueUpAll (this is where numbers should return to)
  const queuedPositions = numbersRefs.map((ref) => ref().position());

  yield* waitFor(1);

  yield* all(
    ...numbersRefs.map((num) => num().highlight(1, 0.5)),
    (sorter().funnel().children()[0] as any).fill(DIGIT_COLORMAP[1], 1),
  );
  yield* waitFor(1);

  // Original highlighting sequence (commented out for simplification):
  // yield* all(...numbersRefs.map((num) => num().highlight(1, 0.5)));
  // yield* waitFor(1);
  // yield* all(...numbersRefs.map((num) => num().highlight(0, 0.5)));
  // yield* waitFor(1);
  // yield* all(
  //   ...numbersRefs.map((num) => num().highlight(1, 0.5)),
  //   sorter().funnel().children()[0].fill(digitColormap[1], 1),
  // );
  // yield* waitFor(1);

  // Make sure the sorter's funnel is in front of the numbers
  sorter().moveToTop();

  yield* sorter().consumeAll((x) => Math.floor(x / 10));

  yield* waitFor(1);
  yield* sorter().outputAll(
    sorter()
      .bucketPos(0)
      .add([-300, sorter().bucketHeight + 75]),
  );

  // Save positions after first sort output (this is what we need for second sort)
  const sortedPositions = numbersRefs.map((ref) => ref().position());

  yield* waitFor(1);

  // Group numbers by tens digit for spotlight
  const tensDigitGroups = new Map<number, number[]>();
  numbers.forEach((num, i) => {
    const tensDigit = Math.floor((typeof num === 'string' ? parseInt(num) : num) / 10);
    if (!tensDigitGroups.has(tensDigit)) {
      tensDigitGroups.set(tensDigit, []);
    }
    tensDigitGroups.get(tensDigit)!.push(i);
  });

  // Sort groups by tens digit
  const sortedGroups = Array.from(tensDigitGroups.entries()).sort(
    (a, b) => a[0] - b[0],
  );

  // Add small gaps between groups with same tens digit for spotlight
  yield* all(
    ...numbersRefs.map((ref, i) => {
      const tensDigit = Math.floor(
        (typeof numbers[i] === 'string'
          ? parseInt(numbers[i] as string)
          : (numbers[i] as number)) / 10,
      );

      // Find which group index this tens digit belongs to
      const groupIndex = sortedGroups.findIndex(([digit]) => digit === tensDigit);
      const spacing = groupIndex * 40; // 40px spacing per group
      return ref().position(ref().position().add([spacing, 0]), 0.8);
    }),
  );

  yield* waitFor(0.5);

  // Create single spotlight that we'll reuse
  const SPOTLIGHT_PADDING = 20;
  const spotlight = new Spotlight(view, {
    initialWidth: 100,
    initialHeight: 60,
    initialPosition: new Vector2(0, 0),
    dimOpacity: 0.6,
  });

  // Initially hide the spotlight
  spotlight.spotlightCenter().opacity(0);

  // Spotlight numbers by their tens digit (0, 1, 2, etc.)
  let firstSpotlight = true;
  let groupCount = 0;
  const totalGroups = sortedGroups.length;

  for (let tensDigit = 0; tensDigit <= 9; tensDigit++) {
    // Find all numbers that start with this tens digit
    const numbersWithTensDigit = numbersRefs.filter(
      (_, i) =>
        Math.floor(
          (typeof numbers[i] === 'string'
            ? parseInt(numbers[i] as string)
            : (numbers[i] as number)) / 10,
        ) === tensDigit,
    );

    if (numbersWithTensDigit.length === 0) continue;

    // Calculate spotlight bounds for these numbers
    const positions = numbersWithTensDigit.map((ref) => ref().position());
    const minX = Math.min(...positions.map((p) => p.x));
    const maxX = Math.max(...positions.map((p) => p.x));
    const minY = Math.min(...positions.map((p) => p.y));
    const maxY = Math.max(...positions.map((p) => p.y));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const width = Math.max(maxX - minX + 70, 100); // Add padding, minimum width
    const height = Math.max(maxY - minY + 80, 60); // Add padding, minimum height

    // Move and resize spotlight, show it if first time
    if (firstSpotlight) {
      yield* spotlight.moveAndResize(
        new Vector2(centerX, centerY),
        [width + SPOTLIGHT_PADDING, height + SPOTLIGHT_PADDING],
        0,
      );
      yield* spotlight.show(0.5);
      firstSpotlight = false;
    } else {
      yield* spotlight.moveAndResize(
        new Vector2(centerX, centerY),
        [width + SPOTLIGHT_PADDING, height + SPOTLIGHT_PADDING],
        0.5,
      );
    }

    // First two waits are 0.5s, all others are 0
    const waitTime = groupCount < 2 ? 0.5 : 0;
    yield* waitFor(waitTime);

    groupCount++;
  }

  // Hide spotlight after going through all digits
  yield* spotlight.hide(0.5);

  // Move existing numbers back to their sorted positions (remove group spacing)
  yield* all(...numbersRefs.map((ref, i) => ref().position(sortedPositions[i], 0.8)));

  // Move camera down to reveal second sorter
  yield* all(cameraRef().position([0, -600], 1), sorter2().opacity(1, 1));

  yield* waitFor(1);

  // Queue up the existing numbers for second sort
  const secondQueuedNodes = numbers.map((num, i) => ({
    node: numbersRefs[i](),
    value: typeof num === 'string' ? parseInt(num) : num,
  }));

  // Create text box for operations info
  const operationsContainer = createRef<Layout>();
  const firstLine = createRef<Layout>();
  const secondLine = createRef<Layout>();
  const firstNumber = createRef<MyLatex>();
  const secondNumber = createRef<MyLatex>();
  const thirdNumber = createRef<MyLatex>();
  const timesText = createRef<MyLatex>();
  const bucketsortText = createRef<MyLatex>();
  const bucketsText = createRef<MyLatex>();
  const arrowText = createRef<MyLatex>();
  const operationsText = createRef<MyLatex>();

  // Create container with two separate lines - Layout will automatically arrange them
  cameraRef().add(
    <BoundingRect
      ref={operationsContainer}
      x={600}
      y={400}
      opacity={0}
      direction="column"
      gap={20}
      alignItems="center"
    >
      <Layout ref={firstLine} layout direction="row" gap={10} alignItems="end">
        <MyLatex ref={firstNumber} tex="10" fontSize={32} fill={Solarized.textDarkBg} />
        <MyLatex
          ref={timesText}
          tex="\times"
          fontSize={32}
          fill={Solarized.textDarkBg}
        />
        <MyLatex
          ref={bucketsortText}
          tex="\text{Bucketsort with }"
          fontSize={32}
          fill={Solarized.textDarkBg}
        />
        <MyLatex
          ref={secondNumber}
          tex="10"
          fontSize={32}
          fill={Solarized.textDarkBg}
        />
        <MyLatex
          ref={bucketsText}
          tex="\text{ buckets}"
          fontSize={32}
          fill={Solarized.textDarkBg}
        />
      </Layout>
      <Layout ref={secondLine} layout direction="row" gap={10} alignItems="end">
        <MyLatex
          ref={arrowText}
          tex="\Rightarrow"
          fontSize={32}
          fill={Solarized.textDarkBg}
        />
        <MyLatex
          ref={thirdNumber}
          tex="100"
          fontSize={32}
          fill={Solarized.textDarkBg}
        />
        <MyLatex
          ref={operationsText}
          tex="\text{ operations}"
          fontSize={32}
          fill={Solarized.textDarkBg}
          marginBottom={-5}
        />
      </Layout>
    </BoundingRect>,
  );

  // ────────────────────────────────────────────────────────────────────────────
  // helpers
  // ────────────────────────────────────────────────────────────────────────────
  function* animateBucket(
    sorter: Sorter,
    queued: { node: Digits; value: number }[],
    offset: [number, number],
  ) {
    yield* all(
      sorter.closeDoors(),
      sorter.queueUpAll(queued),
      ...queued.map(({ node }) => node.highlight(0, 0.5)),
    );
    yield* sorter.consumeAll((x) => Math.floor(x % 10));
    yield* sorter.outputAll(offset, false);
    yield* all(...queued.map(({ node }) => node.unhighlight(0.5)));
  }

  function* updateNumbers(
    first: any,
    second: any,
    third: any,
    newA: string,
    newB: string,
    newC: string,
  ) {
    // fade out one by one
    yield* first.opacity(0, 0.3);
    yield* second.opacity(0, 0.3);
    yield* third.opacity(0, 0.3);
    // swap tex
    yield* all(first.tex(newA, 0), second.tex(newB, 0), third.tex(newC, 0));
    // fade in one by one
    yield* first.opacity(1, 0.2);
    yield* second.opacity(1, 0.2);
    yield* third.opacity(1, 0.2);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // main second-pass loop
  // ────────────────────────────────────────────────────────────────────────────
  sorter2().moveToTop();

  const total = numbers.length;
  let processed = 0;
  let shown = false;
  let updated = false;

  for (let j = 0; j < 10; j++) {
    const batch = numbers
      .map((value, i) => ({
        node: numbersRefs[i](),
        value: typeof value === 'string' ? parseInt(value) : value,
      }))
      .filter(({ value }) => j * 10 <= value && value < (j + 1) * 10);

    if (batch.length === 0) continue;

    yield* animateBucket(sorter2(), batch, [processed * sorter2().queueOffset, 100]);
    processed += batch.length;

    const progress = processed / total; // 0 → 1

    if (!shown && progress >= 1 / 3) {
      // first threshold
      yield* operationsContainer().opacity(1, 0.8);
      shown = true;
    }

    if (!updated && progress >= 2 / 3) {
      // second threshold
      yield* updateNumbers(
        firstNumber(),
        secondNumber(),
        thirdNumber(),
        '2^{16}',
        '2^{16}',
        '2^{32}',
      );
      updated = true;
    }
  }

  if (shown) yield* operationsContainer().opacity(0, 0.5);

  yield* waitFor(5);
});
