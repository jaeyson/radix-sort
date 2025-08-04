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
import { Solarized, solarizedPalette } from '../utilities';
import { playRandomClickSound } from '../utilities_audio';
import { genIcon, Icon } from '../utilities_icon';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const numbers = [8, 4, 5, 8, 3, 1, 0, 9, 8, 5, 6, 4, 6, 6, 3, 7];
  const numbersRefs: Reference<MyTxt>[] = [];
  const iconRefs: Reference<Icon>[] = [];

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter} />);
  sorter().buckets().opacity(0);
  sorter().funnel().opacity(0);

  for (let i = 0; i < numbers.length; i++) {
    const num = createRef<MyTxt>();
    view.add(
      <MyTxt ref={num} text={`${numbers[i]}`} fontSize={64} x={1000} y={-180} />,
    );
    numbersRefs.push(num);
  }

  // Create icons separately
  for (let i = 0; i < numbers.length; i++) {
    const icon = createRef<Icon>();
    view.add(
      <Icon
        ref={icon}
        iconColor={solarizedPalette[i % solarizedPalette.length]}
        iconSize={40}
        opacity={0}
        scale={0}
        fill={solarizedPalette[i % solarizedPalette.length]}
        stroke={solarizedPalette[i % solarizedPalette.length]}
      />,
    );
    iconRefs.push(icon);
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

  yield* all(
    sorter().queueUpAll(
      numbers.map((num, i) => ({
        node: numbersRefs[i](),
        value: typeof num === 'string' ? parseInt(num) : num,
      })),
    ),
    arrowWithLabel().opacity(1, 1),
  );

  // Play all click sounds with timing, similar to queueUpAll
  for (let i = 0; i < iconRefs.length; i++) {
    playRandomClickSound(0.1 * i);
  }

  // Animate icons appearing below each number
  yield* sequence(
    0.1,
    ...iconRefs.map((icon, i) => {
      // Position icon below the corresponding number
      icon().nextTo(numbersRefs[i](), 'down', 20);

      return all(icon().opacity(1, 0.2), icon().scale(1, 0.3));
    }),
  );

  yield* waitFor(1);

  // Fade out all icons in quick succession
  yield* sequence(0.05, ...iconRefs.map((icon) => icon().opacity(0, 0.2)));

  yield* waitFor(1);
  const txt = (
    <MyTxt fontSize={128} y={-400} opacity={0}>
      Bucketsort
    </MyTxt>
  );
  view.add(txt);
  yield* arrowWithLabel().opacity(0, 1);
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
  yield* waitFor(3);
});
