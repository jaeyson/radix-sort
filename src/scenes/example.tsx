import { Circle, makeScene2D } from '@motion-canvas/2d';
import { all, chain, createRef, sequence, waitFor } from '@motion-canvas/core';

import { Sorter } from '../components/sorter';
import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} />);

  const numbers = [2, 5, 2, 4]; //[2, 4, 5, 2, 3, 1, 0, 9, 2, 5, 6, 4];
  const numbersRefs = [];

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<MyTxt>();
    view.add(<MyTxt ref={num} text={`${numbers[i]}`} fontSize={64} x={200} />);
    numbersRefs.push(num);
  }

  // const num = createRef<MyTxt>();
  // view.add(<MyTxt ref={num} text="5" fontSize={64} />);

  yield* waitFor(1);

  for (let i = 0; i < numbers.length; i++) {
    yield* sorter().queueUp({ node: numbersRefs[i](), sortKey: numbers[i] });
  }

  // yield* sorter().consume(num(), 0);
  yield* waitFor(1);

  // Make sure the sorter's funnel is in front of the numbers
  sorter().moveToTop();

  const consumeAnims = [];
  for (let i = 0; i < numbers.length; i++) {
    consumeAnims.push(chain(sorter().consume()));
  }
  yield* sequence(0.5, ...consumeAnims);

  yield* waitFor(1);
});
