import { Circle, Line, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import { all, chain, createRef, sequence, waitFor } from '@motion-canvas/core';

import { Sorter } from '../components/sorter';
import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const numbers = [8, 4, 5, 8, 3, 1, 0, 9, 8, 5, 6, 4, 6, 6, 3, 7];
  const numbersRefs = [];

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} />);
  sorter().buckets().opacity(0);
  sorter().funnel().opacity(0);

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<MyTxt>();
    view.add(
      <MyTxt ref={num} text={`${numbers[i]}`} fontSize={64} x={1000} y={-140} />,
    );
    numbersRefs.push(num);
  }

  const arrowWithLabel = createRef<Rect>();

  view.add(
    <Rect
      layout
      ref={arrowWithLabel}
      direction={'column'}
      gap={10}
      alignContent={'center'}
      justifyContent={'center'}
      x={20}
      y={-300}
      opacity={0}
    >
      <MyTxt textAlign={'center'} fontSize={60}>
        a whole lotta numbers
      </MyTxt>
      <Line
        points={[
          [0, 0],
          [1000, 0],
        ]}
        stroke={Solarized.gray}
        fill={Solarized.gray}
        lineWidth={5}
        endArrow
      />
    </Rect>,
  );

  const queueUpAnims = [];
  for (let i = 0; i < numbers.length; i++) {
    queueUpAnims.push(sorter().queueUp({ node: numbersRefs[i](), value: numbers[i] }));
  }
  yield* sequence(0.1, arrowWithLabel().opacity(1, 1), ...queueUpAnims);

  yield* waitFor(2);
  const txt = (
    <MyTxt fontSize={128} y={-400} opacity={0}>
      Bucketsort
    </MyTxt>
  );
  view.add(txt);
  yield* arrowWithLabel().opacity(0, 1);
  yield* waitFor(1);
  yield* all(sorter().buckets().opacity(1, 1), txt.opacity(1, 1));
  yield* waitFor(1);
  yield* sorter().funnel().opacity(1, 1);

  // Make sure the sorter's funnel is in front of the numbers
  sorter().moveToTop();

  const consumeAnims = [];
  for (let i = 0; i < numbers.length; i++) {
    consumeAnims.push(chain(sorter().consume((x) => x)));
  }
  yield* sequence(0.5, ...consumeAnims);

  yield* waitFor(1);
  sorter().queueOffset = 70;
  yield* sorter().outputAll();
  yield* waitFor(5);
});
