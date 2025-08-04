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

import { Sorter } from '../components/sorter';
import { Solarized } from '../utilities';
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

  const numbers = [
    '24',
    '36',
    '68',
    '78',
    '06',
    '28',
    '47',
    '12',
    '39',
    '81',
    '62',
    '65',
    '73',
  ];
  const numbersNodes: MyTxt[] = [];

  for (let i = 0; i < numbers.length; i++) {
    const numberNode = (
      <Layout x={1000} y={-240} layout={true}>
        <MyTxt text={`${numbers[i][0]}`} fontSize={64} fill={Solarized.blue} />
        <MyTxt text={`${numbers[i][1]}`} fontSize={64} />
      </Layout>
    ) as Node;
    cameraRef().add(numberNode);
    numbersNodes.push(numberNode as MyTxt);
  }

  yield* waitFor(1);

  const queuedNodes = numbers.map((num, i) => ({
    node: numbersNodes[i],
    value: parseInt(num),
  }));
  yield* sorter1().queueUpAll(queuedNodes);

  yield* waitFor(1);

  const digitToHighlight = 6;
  const colorAnims = numbers
    .map((num, i) => {
      return { num, i };
    })
    .filter(({ num }) => Math.floor(parseInt(num) / 10) === digitToHighlight)
    .map(({ num, i }) => {
      return numbersNodes[i].children().map((child, i) => {
        if ('fontWeight' in child && typeof child.fontWeight === 'function') {
          child.fontWeight(600);
        }
      });
    });

  yield* waitFor(1);

  const copiedNumbers = numbersNodes.map((node) => node.clone());
  cameraRef().add(<>{copiedNumbers}</>);
  yield* all(...copiedNumbers.map((x, i) => x.position.add([0, -150], 1)));

  yield* waitFor(1);

  // Make sure the sorter's funnel is in front of the numbers
  sorter1().moveToTop();
  sorter2().moveToTop();

  yield* sorter1().consumeAll((x) => x % 10);

  yield* waitFor(1);
  const intermediateNumbers = yield* sorter1().outputAll([0, 100], false);
  yield* waitFor(1);

  yield* waitFor(1);
  yield* all(cameraRef().position.add([0, -600], 1), sorter2().opacity(1, 1));
  yield* waitFor(1);

  const copiedIntermediateNumbers = intermediateNumbers.map(({ node }) => node.clone());
  cameraRef().add(<>{copiedIntermediateNumbers}</>);

  yield* sorter2().queueUpAll(intermediateNumbers);
  yield* sorter2().consumeAll((x) => Math.floor(x / 10));
  yield* sorter2().outputAll([0, 100], false);

  yield* waitFor(3);
  yield* all(cameraRef().position([0, -150], 1), cameraRef().scale(0.6, 1));
  yield* waitFor(3);
});
