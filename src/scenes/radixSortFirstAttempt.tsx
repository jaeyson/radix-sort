import { Circle, Layout, makeScene2D } from '@motion-canvas/2d';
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
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} />);

  const numbers = [
    '10',
    '03',
    '75',
    '57',
    '17',
    '25',
    '78',
    '53',
    '12',
    '79',
    '64',
    '02',
    '87',
  ];
  const numbersRefs: Reference<Digits>[] = [];

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<MyTxt>();
    view.add(<Digits x={1000} y={-180} layout={true} ref={num} num={numbers[i]} />);
    numbersRefs.push(num);
  }

  yield* waitFor(1);

  const queuedNodes = numbers.map((num, i) => ({
    node: numbersRefs[i](),
    value: typeof num === 'string' ? parseInt(num) : num,
  }));
  yield* sorter().queueUpAll(queuedNodes);

  yield* waitFor(1);

  yield* all(
    ...numbersRefs.map((num) => num().highlight(1, 0.5)),
    sorter().funnel().children()[0].fill(digitColormap[1], 1),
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
  yield* waitFor(1);
  yield* all(...numbersRefs.map((x) => x().position(x().position().add([0, -700]), 1)));

  yield* all(
    ...numbersRefs.map((x, i) =>
      x().position(
        x()
          .position()
          .add([
            0,
            Math.floor(
              (typeof numbers[i] === 'string'
                ? parseInt(numbers[i] as string)
                : (numbers[i] as number)) / 10,
            ) % 2
              ? 20
              : -20,
          ]),
        1,
      ),
    ),
  );
  yield* waitFor(1);
  yield* sorter().funnel().children()[0].fill(digitColormap[0], 1);
  let nSeen = 0;
  for (let j = 0; j < 10; j++) {
    const queuedNodes = numbers
      .map((value, i) => ({
        node: numbersRefs[i](),
        value: typeof value === 'string' ? parseInt(value) : value,
      }))
      .filter(({ value }) => j * 10 <= value && value < (j + 1) * 10);

    if (queuedNodes.length === 0) continue;

    yield* all(
      sorter().closeDoors(),
      sorter().queueUpAll(queuedNodes),
      ...queuedNodes.map((num) => num.node.highlight(0, 0.5)),
    );
    yield* sorter().consumeAll((x) => Math.floor(x % 10));
    yield* sorter().outputAll([-850 + nSeen * sorter().queueOffset, 400]);
    yield* all(...queuedNodes.map((num) => num.node.unhighlight(0.5)));

    nSeen += queuedNodes.length;
  }

  yield* waitFor(5);
});
