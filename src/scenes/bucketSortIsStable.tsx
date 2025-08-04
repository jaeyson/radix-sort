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

import { Sorter } from '../components/sorter';
import { Solarized } from '../utilities';
import { playSuckSound } from '../utilities_audio';
import { MyTxt } from '../utilities_text';

function zip<T, U>(a: T[], b: U[]): [T, U][] {
  return a.map((k, i) => [k, b[i]]);
}

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const numbers = [17, '03', 75, 57, 10, 25, 78, 53, 12, 79, 64, '02', 87];
  const numbersRefs: Reference<MyTxt>[] = [];

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} opacity={0} />);

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<MyTxt>();
    view.add(
      <MyTxt ref={num} text={`${numbers[i]}`} fontSize={64} x={1000} y={-180} />,
    );
    numbersRefs.push(num);
  }
  const highlights = [
    { index: 2, color: Solarized.red },
    { index: 6, color: Solarized.blue },
    { index: 9, color: Solarized.green },
  ];
  for (const { index, color } of highlights) {
    numbersRefs[index]().fill(color);
  }

  yield* sorter().queueUpAll(
    numbers.map((num, i) => ({
      node: numbersRefs[i](),
      value: typeof num === 'string' ? parseInt(num) : num,
    })),
  );

  yield* waitFor(1);

  const copiedNumbers = numbersRefs.map((ref) => ref().clone());
  view.add(<>{copiedNumbers}</>);
  yield* all(...copiedNumbers.map((x, i) => x.position.add([0, -200], 1)));

  yield* waitFor(1);
  yield* all(sorter().opacity(1, 1));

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
  yield* sorter().opacity(0, 1);

  const FADED_ARROW_OPACITY = 0.3;
  const arrows = Array.from({ length: numbers.length }, (_, i) => {
    const arrow = createRef<Line>();
    const highlightColor =
      highlights.find(({ index }) => index === i)?.color || Solarized.gray;
    view.add(
      <Line
        ref={arrow}
        points={() => [copiedNumbers[i].position(), numbersRefs[i]().position()]}
        stroke={highlightColor}
        lineWidth={5}
        start={0.05}
        end={0.05}
        opacity={highlightColor === Solarized.gray ? FADED_ARROW_OPACITY : 1.0}
        endArrow
      />,
    );
    return arrow;
  });

  yield* waitFor(1);
  // Arrows show that the sort is stable
  yield* sequence(0.1, ...arrows.map((arrow, i) => arrow().end(0.94, 1)));
  yield* waitFor(2);

  yield* all(
    ...arrows.map((arrow) => arrow().opacity(FADED_ARROW_OPACITY, 1)),
    ...arrows.map((arrow) => arrow().stroke(Solarized.gray, 1)),
    ...highlights.map(({ index }) => numbersRefs[index]().fill(Solarized.gray, 1)),
    ...highlights.map(({ index }) => copiedNumbers[index].fill(Solarized.gray, 1)),
  );
  yield* waitFor(1);

  // If we had an input where the numbers are sorted within each bucket, bucket sort
  // would output a fully sorted array
  for (let j = 0; j < 10; j++) {
    numbersRefs[0]().position.add(1, 1);

    const indices = numbers
      .map((num, idx) => ({ num: typeof num === 'string' ? parseInt(num) : num, idx }))
      .filter(({ num }) => Math.floor(num / 10) === j)
      .map(({ idx }) => idx);

    if (indices.length === 0) continue;

    playSuckSound();
    yield* all(
      ...indices.map((i) => copiedNumbers[i].position.add([0, 100], 0.5)),
      ...indices.map((i) => numbersRefs[i]().position.add([0, -100], 0.5)),
      ...indices.map((i) => arrows[i]().opacity(1.0, 0.5)),
    );

    const sortedIndices = indices
      .map((i) => ({ i, x: copiedNumbers[i].position().x }))
      .sort((a, b) => {
        const aVal =
          typeof numbers[a.i] === 'string'
            ? parseInt(numbers[a.i] as string)
            : (numbers[a.i] as number);
        const bVal =
          typeof numbers[b.i] === 'string'
            ? parseInt(numbers[b.i] as string)
            : (numbers[b.i] as number);
        return aVal - bVal;
      })
      .map(({ i }) => i);

    if (
      indices.length === sortedIndices.length &&
      indices.every((v, i) => v === sortedIndices[i])
    ) {
      yield* waitFor(0.2);
      yield* all(...indices.map((i) => arrows[i]().opacity(FADED_ARROW_OPACITY, 0.5)));

      continue;
    }

    yield* waitFor(0.5);
    playSuckSound(0, -800);
    playSuckSound(0.1, -500);

    yield* all(
      ...zip(indices, sortedIndices).map(([iFr, iTo]) =>
        copiedNumbers[iTo].position.x(copiedNumbers[iFr].position().x, 0.5),
      ),
      delay(
        0.1,
        all(
          ...zip(indices, sortedIndices).map(([iFr, iTo]) =>
            numbersRefs[iTo]().position.x(numbersRefs[iFr]().position().x, 0.5),
          ),
        ),
      ),
      delay(
        0.6,
        all(...indices.map((i) => arrows[i]().opacity(FADED_ARROW_OPACITY, 0.5))),
      ),
    );
  }

  yield* waitFor(5);
});
