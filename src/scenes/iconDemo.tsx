import { Circle, Layout, makeScene2D, Rect } from '@motion-canvas/2d';
import {
  all,
  createRef,
  createSignal,
  easeInOutQuad,
  loop,
  sequence,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { Solarized, solarizedPalette } from '../utilities';
import { genIcon, Icon } from '../utilities_icon';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const mainIcon = createRef<Icon>();
  const coloredIcons = createRef<Layout>();
  const animatedIcon = createRef<Icon>();
  const title = createRef<MyTxt>();

  const iconScale = createSignal(1);
  const iconRotation = createSignal(0);
  const iconColor = createSignal(Solarized.blue);

  view.add(
    <>
      <MyTxt
        ref={title}
        text="Icon Utility Demo"
        fontSize={64}
        fontWeight={700}
        fill={Solarized.text}
        position={new Vector2(0, -400)}
        opacity={0}
      />

      {/* Main showcase icon */}
      <Icon
        ref={mainIcon}
        iconColor={Solarized.blue}
        iconSize={200}
        position={new Vector2(0, -100)}
        opacity={0}
      />

      {/* Grid of different colored icons */}
      <Layout
        ref={coloredIcons}
        layout
        gap={80}
        position={new Vector2(0, 200)}
        opacity={0}
      >
        {genIcon(Solarized.red, 100)}
        {genIcon(Solarized.green, 100)}
        {genIcon(Solarized.yellow, 100)}
        {genIcon(Solarized.magenta, 100)}
        {genIcon(Solarized.cyan, 100)}
        {genIcon(Solarized.orange, 100)}
      </Layout>

      {/* Animated icon for continuous animation */}
      <Icon
        ref={animatedIcon}
        iconColor={() => iconColor()}
        iconSize={() => 150 * iconScale()}
        rotation={() => iconRotation()}
        position={new Vector2(0, -100)}
        opacity={0}
      />
    </>,
  );

  // Animate title
  yield* all(title().opacity(1, 1), title().position.y(-350, 1, easeInOutQuad));

  // Show main icon with scale animation
  yield* all(
    mainIcon().opacity(1, 0.5),
    mainIcon().scale(0, 0).to(1, 1, easeInOutQuad),
  );

  yield* waitFor(0.5);

  // Rotate the main icon
  yield* mainIcon().rotation(360, 2, easeInOutQuad);

  yield* waitFor(0.5);

  // Fade out main icon and show colored icons
  yield* all(mainIcon().opacity(0, 0.5), coloredIcons().opacity(1, 0.5));

  // Animate each colored icon in sequence
  yield* sequence(
    0.1,
    ...coloredIcons()
      .children()
      .map((icon, i) =>
        all(
          icon.scale(1.2, 0.3, easeInOutQuad).to(1, 0.3, easeInOutQuad),
          icon.rotation(45, 0.3, easeInOutQuad).to(0, 0.3, easeInOutQuad),
        ),
      ),
  );

  yield* waitFor(0.5);

  // Transition to animated icon
  yield* all(coloredIcons().opacity(0, 0.5), animatedIcon().opacity(1, 0.5));

  // Continuous animation loop
  yield* loop(3, () =>
    all(
      iconScale(1.5, 1, easeInOutQuad).to(1, 1, easeInOutQuad),
      iconRotation(0, 2).to(360, 2),
      iconColor(Solarized.blue, 0)
        .to(Solarized.magenta, 0.5, easeInOutQuad)
        .to(Solarized.yellow, 0.5, easeInOutQuad)
        .to(Solarized.green, 0.5, easeInOutQuad)
        .to(Solarized.blue, 0.5, easeInOutQuad),
    ),
  );

  // Create a grid pattern with small icons
  const gridContainer = createRef<Layout>();

  view.add(<Layout ref={gridContainer} position={new Vector2(0, 0)} opacity={0} />);

  // Fade out animated icon
  yield* animatedIcon().opacity(0, 0.5);

  // Create grid of small icons
  const gridSize = 7;
  const spacing = 120;

  for (let i = -gridSize / 2; i <= gridSize / 2; i++) {
    for (let j = -gridSize / 2; j <= gridSize / 2; j++) {
      const distance = Math.sqrt(i * i + j * j);
      const colorIndex = Math.floor(
        (distance / (gridSize / 2)) * (solarizedPalette.length - 1),
      );
      const color = solarizedPalette[Math.min(colorIndex, solarizedPalette.length - 1)];

      gridContainer().add(
        genIcon(color, 40, {
          position: new Vector2(i * spacing, j * spacing),
          scale: 0,
          rotation: distance * 20,
        }),
      );
    }
  }

  yield* gridContainer().opacity(1, 0.5);

  // Animate grid icons in a wave pattern
  yield* sequence(
    0.02,
    ...gridContainer()
      .children()
      .map((icon, i) => icon.scale(1, 0.5, easeInOutQuad)),
  );

  yield* waitFor(1);

  // Rotate all grid icons
  yield* all(
    ...gridContainer()
      .children()
      .map((icon, i) => icon.rotation(icon.rotation() + 180, 2, easeInOutQuad)),
  );

  yield* waitFor(1);

  // Fade out everything
  yield* all(title().opacity(0, 1), gridContainer().opacity(0, 1));

  yield* waitFor(0.5);
});
