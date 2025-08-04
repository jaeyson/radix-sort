import { Circle, Line, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import {
  all,
  chain,
  createRef,
  easeInOutBounce,
  easeInOutElastic,
  Reference,
  sequence,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { Sorter } from '../components/sorter';
import { Solarized, solarizedPalette } from '../utilities';
import { playRandomClickSound } from '../utilities_audio';
import { genIcon, Icon } from '../utilities_icon';
import { Spotlight } from '../utilities_spotlight';
import { MyLatex, MyTxt } from '../utilities_text';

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
        //        opacity={0}
        scale={0}
        fill={solarizedPalette[i % solarizedPalette.length]}
        //stroke={solarizedPalette[i % solarizedPalette.length]}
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

      return all(icon().scale(1, 0.4, easeInOutBounce));
    }),
  );

  yield* waitFor(1);

  // Fade out all icons in quick succession
  yield* sequence(0.05, ...iconRefs.map((icon) => icon().scale(0, 0.2)));

  yield* waitFor(1);
  const txt = (
    <MyTxt fontSize={128} y={-400} opacity={0}>
      Bucketsort
    </MyTxt>
  );
  view.add(txt);
  yield* arrowWithLabel().opacity(0, 1);
  yield* all(sorter().buckets().opacity(1, 1), txt.opacity(1, 1));

  // Create Latex numbers 0-9 below buckets
  const bucketLabels: Reference<MyLatex>[] = [];
  for (let i = 0; i < 10; i++) {
    const label = createRef<MyLatex>();
    view.add(
      <MyLatex
        ref={label}
        tex={`${i}`}
        fontSize={48}
        fill={Solarized.text}
        opacity={0}
        scale={0}
      />,
    );
    bucketLabels.push(label);
  }

  // Position labels below each bucket using bucketPos
  for (let i = 0; i < 10; i++) {
    const bucketPosition = sorter().bucketPos(i);
    bucketLabels[i]().position([bucketPosition.x, bucketPosition.y + 250]);
  }

  // Play click sounds for labels appearing
  for (let i = 0; i < 10; i++) {
    playRandomClickSound(0.05 * i);
  }

  // Animate labels appearing in sequence
  yield* sequence(
    0.05,
    ...bucketLabels.map((label) => all(label().opacity(1, 0.2), label().scale(1, 0.3))),
  );

  yield* waitFor(1);

  // Remove labels in quick succession
  yield* sequence(0.05, ...bucketLabels.map((label) => label().opacity(0, 0.2)));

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
  const outputArray = yield* sorter().outputAll();

  // Calculate spotlight bounds based on actual output positions
  if (outputArray.length > 0) {
    // Get positions of first and last numbers in the sorted sequence
    const firstPos = outputArray[0].node.position();
    const lastPos = outputArray[outputArray.length - 1].node.position();

    // Calculate center position and dimensions
    const centerX = (firstPos.x + lastPos.x) / 2;
    const centerY = firstPos.y; // All numbers should be at the same Y level
    const width = Math.abs(lastPos.x - firstPos.x) + 150; // Add padding
    const height = 120; // Height to cover the numbers

    // Create spotlight with calculated dimensions
    const spotlight = new Spotlight(view, {
      initialWidth: width,
      initialHeight: height,
      initialPosition: new Vector2(centerX, centerY),
      dimOpacity: 0.6,
      showBorder: true,
      borderColor: Solarized.yellow,
      borderWidth: 3,
    });

    // Initially hide the spotlight
    spotlight.spotlightCenter().opacity(0);

    // Show the spotlight to highlight the sorted sequence
    yield* spotlight.show(0.8);

    yield* waitFor(2);

    // Hide the spotlight
    yield* spotlight.hide(0.5);
  }

  yield* waitFor(1);
});
