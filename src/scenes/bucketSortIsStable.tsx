import { Circle, Line, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import {
  all,
  chain,
  createRef,
  Reference,
  sequence,
  waitFor,
} from '@motion-canvas/core';

import { Sorter } from '../components/sorter';
import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const numbers = [2, 4, 5, 2, 3, 1, 0, 9, 2];
  const numbersRefs: Reference<MyTxt>[] = [];

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} opacity={0} />);

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<MyTxt>();
    view.add(
      <MyTxt ref={num} text={`${numbers[i]}`} fontSize={64} x={1000} y={-140} />,
    );
    numbersRefs.push(num);
  }
  const highlights = [
    { index: 0, color: Solarized.red },
    { index: 3, color: Solarized.blue },
    { index: 8, color: Solarized.green },
  ];
  for (const { index, color } of highlights) {
    numbersRefs[index]().fill(color);
  }

  yield* sorter().queueUpAll(
    numbers.map((num, i) => ({
      node: numbersRefs[i](),
      value: num,
    })),
  );

  yield* waitFor(1);

  const copiedNumbers = numbersRefs.map((ref) => ref().clone());
  view.add(<>{copiedNumbers}</>);
  yield* all(
    ...copiedNumbers.map((x, i) => x.position(x.position().add([0, -200]), 1)),
  );

  yield* waitFor(1);
  yield* all(sorter().opacity(1, 1));

  // Make sure the sorter's funnel is in front of the numbers
  sorter().moveToTop();

  yield* sorter().consumeAll((x) => x);

  yield* waitFor(1);
  yield* sorter().output();
  yield* waitFor(1);
  yield* sorter().opacity(0, 1);

  const arrows = highlights.map(({ index, color }) => {
    const arrow = createRef<Line>();
    view.add(
      <Line
        ref={arrow}
        points={[copiedNumbers[index].position(), numbersRefs[index]().position()]}
        stroke={color}
        lineWidth={5}
        start={0.1}
        end={0.1}
        endArrow
      />,
    );
    return arrow;
  });

  yield* waitFor(1);
  yield* all(...arrows.map((arrow, i) => arrow().end(0.94, 1)));
  yield* waitFor(5);
});
