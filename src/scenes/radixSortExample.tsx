import { Circle, makeScene2D } from '@motion-canvas/2d';
import { all, chain, createRef, sequence, waitFor } from '@motion-canvas/core';

import { Sorter } from '../components/sorter';
import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const sorter1 = createRef<Sorter>();
  const sorter2 = createRef<Sorter>();
  view.add(<Sorter ref={sorter1} x={200} y={-250} />);
  view.add(<Sorter ref={sorter2} x={-200} y={150} />);

  const numbers = [26, 73, 18, 84, 75, 45, 78, 11, 27, 14, 83, 54];

  const numbersRefs = [];

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<MyTxt>();
    view.add(<MyTxt ref={num} text={`${numbers[i]}`} fontSize={64} x={800} y={-300} />);
    numbersRefs.push(num);
  }
  // Make sure the sorter's funnel is in front of the numbers
  sorter1().moveToTop();
  sorter2().moveToTop();

  yield* waitFor(1);

  const sortableNodes = numbersRefs.map((ref, i) => ({
    node: ref(),
    value: numbers[i],
  }));
  yield* sorter1().queueUpAll(sortableNodes, 0.1);

  yield* waitFor(1);

  const consumeAnims = [];
  for (let i = 0; i < numbers.length; i++) {
    consumeAnims.push(chain(sorter1().consume((x) => x % 10)));
  }
  yield* sequence(0.5, ...consumeAnims);

  yield* waitFor(1);
  let sortableNodes2 = yield* sorter1().outputAll(sorter2().queuedNodePos(0));

  ///////////////////////////// Second pass /////////////////////////////
  yield* waitFor(1);

  yield* sorter2().queueUpAll(sortableNodes2, 0.0);

  const consumeAnims2 = [];
  for (let i = 0; i < numbers.length; i++) {
    consumeAnims2.push(chain(sorter2().consume((x) => Math.floor(x / 10))));
  }
  yield* sequence(0.5, ...consumeAnims2);
  yield* waitFor(1);

  yield* waitFor(1);
  yield* sorter2().outputAll();
  yield* waitFor(3);
});
