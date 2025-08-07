import { Circle, makeScene2D, Node } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeOutBack,
  easeOutQuad,
  useLogger,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { FONT_SIZES, indicate, Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

/*
 * Ikigai‑style four‑circle Venn animation
 */

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);
  const logger = useLogger();

  // ───────── layout constants ──────────
  const R = 250; // circle radius (slightly smaller than 276)
  const OPACITY = 1; // lower = more transparent, better overlap visibility

  const positions = {
    red: new Vector2(0, -R * 0.9), // top
    green: new Vector2(-R * 0.9, 0), // left
    blue: new Vector2(0, R * 0.9), // bottom
    yellow: new Vector2(R * 0.9, 0), // right
  } as const;

  // Text positions pushed further out from circle centers
  const textPositions = {
    red: new Vector2(0, -R * 1.0), // top text pushed further out
    green: new Vector2(-R * 1.1, 0), // left text pushed further out
    blue: new Vector2(0, R * 1.0), // bottom text pushed further out
    yellow: new Vector2(R * 0.9, R * 0.1), // right text pushed further out
  } as const;

  // Custom text shifts for fine-tuning positions
  const textShifts = {
    // Main circle labels
    red: new Vector2(0, 0),
    green: new Vector2(0, 0),
    blue: new Vector2(0, 0),
    yellow: new Vector2(0, 0),
    // Intersection labels
    passion: new Vector2(0, 0),
    mission: new Vector2(0, 0),
    profession: new Vector2(0, 0),
    vocation: new Vector2(0, 0),
  } as const;

  const colours = {
    red: 'rgba(255, 109, 109, 0.35)', // saturated red
    green: 'rgba(112, 208, 112, 0.35)', // saturated green
    blue: 'rgba(108, 166, 255, 0.35)', // saturated blue
    yellow: 'rgba(255, 213, 96, 0.35)', // saturated yellow
    stroke: '#444', // darker stroke
  } as const;

  // ───────── helpers ──────────
  const circles = {
    red: createRef<Circle>(),
    green: createRef<Circle>(),
    blue: createRef<Circle>(),
    yellow: createRef<Circle>(),
  } as const;

  const labels = {
    red: createRef<MyTxt>(),
    green: createRef<MyTxt>(),
    blue: createRef<MyTxt>(),
    yellow: createRef<MyTxt>(),
  } as const;

  type Key = keyof typeof circles;
  const order: Key[] = ['red', 'green', 'blue', 'yellow'];

  // ───────── create nodes ──────────
  order.forEach((key) => {
    view.add(
      <Circle
        ref={circles[key]}
        size={R * 2} // Use size instead of radius
        position={positions[key]}
        fill={colours[key]}
        stroke={colours.stroke}
        lineWidth={4} // slightly thicker for better visibility
        opacity={0} // back to starting invisible
        scale={0} // back to starting scale 0
        // NO compositeOperation - using transparency for overlap effect
      >
        <MyTxt
          ref={labels[key]}
          text={
            key === 'red'
              ? 'What you\nlove'
              : key === 'green'
                ? "What you\'re\ngood at"
                : key === 'blue'
                  ? 'What you can\nbe paid for'
                  : 'What the world\nneeds'
          }
          fontSize={36}
          fontWeight={600}
          fill={'#333'}
          textAlign={'center'}
          position={textPositions[key].add(textShifts[key]).div(2.4)}
          opacity={0}
        />
        ,
      </Circle>,
    );

    view.add();
  });

  // Debug: Check circle references
  logger.info('Circle refs:', {
    red: circles.red(),
    green: circles.green(),
    blue: circles.blue(),
    yellow: circles.yellow(),
  });

  // ───────── intro animation ──────────
  for (const key of order) {
    logger.info(`Animating ${key} circle`);
    yield* all(
      circles[key]().opacity(OPACITY, 0.8, easeOutQuad),
      circles[key]().scale(1, 0.8, easeOutBack),
      labels[key]().opacity(1, 0.8),
    );
    logger.info(`${key} animation complete`);
    yield* waitFor(0.4);
  }

  // ───────── intersection labels ──────────
  const ints = [
    { txt: 'passion', pos: new Vector2(-R * 0.4, -R * 0.4) },
    { txt: 'mission', pos: new Vector2(R * 0.4, -R * 0.4) },
    { txt: 'profession', pos: new Vector2(-R * 0.4, R * 0.4) },
    { txt: 'vocation', pos: new Vector2(R * 0.4, R * 0.4) },
  ] as const;

  const intRefs = ints.map(() => createRef<MyTxt>());

  ints.forEach((d, i) =>
    view.add(
      <MyTxt
        ref={intRefs[i]}
        text={d.txt}
        fontSize={36}
        fill={'#444'}
        textAlign={'center'}
        position={d.pos.add(textShifts[d.txt as keyof typeof textShifts])}
        opacity={0}
      />,
    ),
  );

  // Show intersection labels one by one in succession
  for (let i = 0; i < intRefs.length; i++) {
    yield* intRefs[i]().opacity(1, 0.8);
    if (i < intRefs.length - 1) {
      yield* waitFor(0.5);
    }
  }

  yield* waitFor(1);

  // Add attribution text to bottom right corner
  const attributionText = createRef<MyTxt>();
  view.add(
    <MyTxt
      ref={attributionText}
      text="This is a concept known as Ikigai."
      fontSize={FONT_SIZES.EXTRA_SMALL}
      fill={Solarized.base01}
      opacity={0}
    />,
  );

  yield* waitFor(1);

  // emphasise the last circle
  yield* indicate(circles.yellow());
  yield* waitFor(1);

  // Position using node's built-in toCorner method
  yield* attributionText().toCorner('DR', 80, 80, 0);
  yield* attributionText().opacity(1, 0.8);

  yield* waitFor(2);
});
