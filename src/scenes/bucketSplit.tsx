import { Layout, Line, makeScene2D, Node } from '@motion-canvas/2d';
import { all, createRef, useLogger, Vector2, waitFor } from '@motion-canvas/core';

import { FONT_SIZES, Solarized } from '../utilities';
import { Bit16IntBlock } from '../utilities_bit16';
import { Bit32IntBlock } from '../utilities_bit32';
import { MyTxt } from '../utilities_text';

const TIMING = {
  FAST: 0.4,
  MEDIUM: 0.8,
  SLOW: 1.2,
};

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);
  const logger = useLogger();

  const boxSize = 50;
  const baselineY = -100;
  const SHIFT_DISTANCE = 350;

  // Create the 32-bit block in the center (empty initially)
  const bitBlock = new Bit32IntBlock(view, {
    position: new Vector2(0, baselineY),
    style: 'default',
    gap: 2,
    boxSize: boxSize,
    fontSize: 36,
    showValuesOnInit: false, // Start with empty squares
  });

  // Start with opacity 0
  yield* bitBlock.setOpacity(0, 0);

  // Fade in the empty bit block
  yield* bitBlock.setOpacity(1, TIMING.MEDIUM);

  yield* waitFor(TIMING.FAST);

  // Create arrow and label container
  const arrowContainer = createRef<Layout>();
  const arrow = createRef<Line>();
  const bitLabel = createRef<MyTxt>();

  // Calculate arrow width based on bit block width
  const blockWidth = bitBlock.getWidth();
  const arrowHalfWidth = blockWidth / 2;
  const signFontSize = 60;

  view.add(
    <Layout
      ref={arrowContainer}
      layout
      direction="column"
      gap={20}
      alignItems="center"
      opacity={0}
    >
      <Line
        ref={arrow}
        points={[new Vector2(-arrowHalfWidth, 0), new Vector2(arrowHalfWidth, 0)]}
        stroke={Solarized.base01}
        lineWidth={3}
        endArrow
        startArrow
      />
      <MyTxt
        ref={bitLabel}
        text="32 bits"
        fontSize={signFontSize}
        fill={Solarized.text}
      />
    </Layout>,
  );

  // Position arrow below bit block
  yield* arrowContainer().nextTo(bitBlock.getLayout(), 'down', 40, 0);

  // Show arrow and label
  yield* arrowContainer().opacity(1, TIMING.MEDIUM);

  yield* waitFor(TIMING.FAST);

  // Add turtle emoji below the arrow
  const turtleEmoji = createRef<MyTxt>();
  const turtleFontSize = 120;
  view.add(<MyTxt ref={turtleEmoji} text="🐢" fontSize={turtleFontSize} opacity={0} />);

  // Position turtle below the arrow container
  yield* turtleEmoji().nextTo(arrowContainer(), 'down', 0, 0);

  // Show turtle
  yield* turtleEmoji().opacity(1, TIMING.MEDIUM);

  yield* waitFor(TIMING.SLOW);

  yield* all(
    bitBlock.getLayout().shift(new Vector2(0, -SHIFT_DISTANCE), TIMING.MEDIUM),
    arrowContainer().shift(new Vector2(0, -SHIFT_DISTANCE), TIMING.MEDIUM),
    turtleEmoji().shift(new Vector2(0, -SHIFT_DISTANCE), TIMING.MEDIUM),
  );

  // Create a 16-bit block below
  const sixteenBitBlock = new Bit16IntBlock(view, {
    position: new Vector2(0, baselineY + 150), // Position below the shifted elements
    style: 'default',
    gap: 2,
    boxSize: boxSize,
    fontSize: 36,
    showValuesOnInit: false, // Empty squares
  });

  // Create arrow and label for 16-bit block
  const sixteenBitArrowContainer = createRef<Layout>();
  const sixteenBitArrow = createRef<Line>();
  const sixteenBitLabel = createRef<MyTxt>();
  const sixteenBitFire = createRef<MyTxt>();

  // Calculate arrow width for 16 bits
  const sixteenBitArrowWidth = sixteenBitBlock.getWidth() / 2; // Half width for arrow endpoints

  view.add(
    <Layout
      ref={sixteenBitArrowContainer}
      layout
      direction="column"
      gap={20}
      alignItems="center"
      opacity={0}
    >
      <Line
        ref={sixteenBitArrow}
        points={[
          new Vector2(-sixteenBitArrowWidth, 0),
          new Vector2(sixteenBitArrowWidth, 0),
        ]}
        stroke={Solarized.base01}
        lineWidth={3}
        endArrow
        startArrow
      />
      <MyTxt
        ref={sixteenBitLabel}
        text="16 bits"
        fontSize={signFontSize}
        fill={Solarized.text}
      />
    </Layout>,
  );

  view.add(
    <MyTxt ref={sixteenBitFire} text="🔥" fontSize={turtleFontSize} opacity={0} />,
  );

  // Position arrow below 16-bit block
  yield* sixteenBitArrowContainer().nextTo(sixteenBitBlock.getLayout(), 'down', 40, 0);

  // Position fire emoji below arrow
  yield* sixteenBitFire().nextTo(sixteenBitArrowContainer(), 'down', 40, 0);

  // Fade in 16-bit block, arrow, and fire
  yield* all(
    sixteenBitBlock.setOpacity(1, TIMING.MEDIUM),
    sixteenBitArrowContainer().opacity(1, TIMING.MEDIUM),
    sixteenBitFire().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.SLOW);

  // Fade out 16-bit block and its elements
  yield* all(
    sixteenBitBlock.setOpacity(0, TIMING.MEDIUM),
    sixteenBitArrowContainer().opacity(0, TIMING.MEDIUM),
    sixteenBitFire().opacity(0, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.FAST);

  // Shift original elements back down
  yield* all(
    bitBlock.getLayout().shift(new Vector2(0, SHIFT_DISTANCE), TIMING.MEDIUM),
    arrowContainer().shift(new Vector2(0, SHIFT_DISTANCE), TIMING.MEDIUM),
    turtleEmoji().shift(new Vector2(0, SHIFT_DISTANCE), TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.FAST);

  // Don't fade out turtle yet - we'll use it in the animation
  yield* waitFor(TIMING.FAST);

  // Calculate x positions so 16-bit blocks overlap with 32-bit block
  // Each 16-bit block has width = 16 * boxSize + 15 * gap
  // 32-bit block center is at x=0, so its left edge is at -blockWidth/2
  const sixteenBlockWidth = 16 * boxSize + 15 * 2; // 16 boxes + 15 gaps
  const leftBlockX = -sixteenBlockWidth / 2 - 2; // Left block aligned to left half of 32-bit, -2 for gap
  const rightBlockX = sixteenBlockWidth / 2 + 2; // Right block aligned to right half of 32-bit, +2 for gap

  const xShift = 470;
  // Create two 16-bit blocks for the split
  const leftBlock = new Bit16IntBlock(view, {
    position: new Vector2(leftBlockX, baselineY),
    style: 'default',
    gap: 2,
    boxSize: boxSize,
    fontSize: 36,
    showValuesOnInit: false, // Empty squares
  });

  const rightBlock = new Bit16IntBlock(view, {
    position: new Vector2(rightBlockX, baselineY),
    style: 'default',
    gap: 2,
    boxSize: boxSize,
    fontSize: 36,
    showValuesOnInit: false, // Empty squares
  });

  // Blocks already positioned to overlap with original 32-bit block

  // Initially invisible
  yield* all(leftBlock.setOpacity(0, 0), rightBlock.setOpacity(0, 0));

  // Create arrow containers for left and right blocks before animation
  const leftArrowContainer = createRef<Layout>();
  const rightArrowContainer = createRef<Layout>();
  const leftArrow = createRef<Line>();
  const rightArrow = createRef<Line>();
  const leftLabel = createRef<MyTxt>();
  const rightLabel = createRef<MyTxt>();

  // Calculate arrow width for 16 bits
  const arrowWidth = leftBlock.getWidth() / 2;

  // Create arrow containers without labels
  view.add(
    <Layout
      ref={leftArrowContainer}
      layout
      direction="column"
      gap={20}
      alignItems="center"
      opacity={0}
    >
      <Line
        ref={leftArrow}
        points={[new Vector2(-arrowWidth, 0), new Vector2(arrowWidth, 0)]}
        stroke={Solarized.base01}
        lineWidth={3}
        endArrow
        startArrow
      />
    </Layout>,
  );

  view.add(
    <Layout
      ref={rightArrowContainer}
      layout
      direction="column"
      gap={20}
      alignItems="center"
      opacity={0}
    >
      <Line
        ref={rightArrow}
        points={[new Vector2(-arrowWidth, 0), new Vector2(arrowWidth, 0)]}
        stroke={Solarized.base01}
        lineWidth={3}
        endArrow
        startArrow
      />
    </Layout>,
  );

  // Create separate labels positioned at the "32 bits" label position
  view.add(
    <MyTxt
      ref={leftLabel}
      text="16 bits"
      fontSize={signFontSize}
      fill={Solarized.text}
      opacity={0}
    />,
  );

  view.add(
    <MyTxt
      ref={rightLabel}
      text="16 bits"
      fontSize={signFontSize}
      fill={Solarized.text}
      opacity={0}
    />,
  );

  // Position labels at the same position as the "32 bits" label, shifted 10px down
  const bitLabelPos = bitLabel().position();
  leftLabel().position(new Vector2(bitLabelPos.x, bitLabelPos.y + 20));
  rightLabel().position(new Vector2(bitLabelPos.x, bitLabelPos.y + 20));

  // Create two turtle copies and two fire emojis for the animation
  const leftTurtle = createRef<MyTxt>();
  const rightTurtle = createRef<MyTxt>();
  const leftFireEmoji = createRef<MyTxt>();
  const rightFireEmoji = createRef<MyTxt>();

  view.add(<MyTxt ref={leftTurtle} text="🐢" fontSize={turtleFontSize} opacity={0} />);

  view.add(<MyTxt ref={rightTurtle} text="🐢" fontSize={turtleFontSize} opacity={0} />);

  view.add(
    <MyTxt ref={leftFireEmoji} text="🔥" fontSize={turtleFontSize} opacity={0} />,
  );

  view.add(
    <MyTxt ref={rightFireEmoji} text="🔥" fontSize={turtleFontSize} opacity={0} />,
  );

  // Position turtles and fires at the original turtle position
  const turtlePos = turtleEmoji().position();
  leftTurtle().position(turtlePos);
  rightTurtle().position(turtlePos);
  leftFireEmoji().position(turtlePos);
  rightFireEmoji().position(turtlePos);

  // Position arrows below their respective blocks (at initial overlapping position)
  yield* leftArrowContainer().nextTo(leftBlock.getLayout(), 'down', 35, 0);
  yield* rightArrowContainer().nextTo(rightBlock.getLayout(), 'down', 35, 0);

  // Show the new blocks (they overlap with the original)
  yield* all(leftBlock.setOpacity(1, 0), rightBlock.setOpacity(1, 0));

  // Remove the original 32-bit block from the scene
  bitBlock.container().remove();

  // Calculate final label positions (below the arrows)
  const leftLabelFinalY = leftArrowContainer().position.y() + 80; // Below arrow
  const rightLabelFinalY = rightArrowContainer().position.y() + 80; // Below arrow

  // Calculate final emoji positions (below the labels)
  const leftEmojiFinalY = leftLabelFinalY + 100;
  const rightEmojiFinalY = rightLabelFinalY + 100;

  // Show turtles at starting position
  leftTurtle().opacity(1);
  rightTurtle().opacity(1);

  // Hide original turtle
  turtleEmoji().opacity(0);

  // Animate the split: fade out original arrow and label, show new arrows and labels, and move everything
  // Also animate turtles fading out while moving, and fires fading in while moving
  yield* all(
    arrowContainer().opacity(0, TIMING.MEDIUM),
    bitLabel().opacity(0, TIMING.MEDIUM),
    leftArrowContainer().opacity(1, TIMING.MEDIUM),
    rightArrowContainer().opacity(1, TIMING.MEDIUM),
    leftLabel().opacity(1, TIMING.MEDIUM),
    rightLabel().opacity(1, TIMING.MEDIUM),
    leftBlock.moveTo(new Vector2(-xShift, baselineY), TIMING.MEDIUM),
    rightBlock.moveTo(new Vector2(xShift, baselineY), TIMING.MEDIUM),
    leftArrowContainer().position.x(-xShift, TIMING.MEDIUM),
    rightArrowContainer().position.x(xShift, TIMING.MEDIUM),
    leftLabel().position(new Vector2(-xShift, leftLabelFinalY), TIMING.MEDIUM),
    rightLabel().position(new Vector2(xShift, rightLabelFinalY), TIMING.MEDIUM),
    // Turtle animations - move and fade out
    // leftTurtle().position(new Vector2(-xShift, leftEmojiFinalY), TIMING.MEDIUM),
    // rightTurtle().position(new Vector2(xShift, rightEmojiFinalY), TIMING.MEDIUM),
    leftTurtle().opacity(0, TIMING.MEDIUM),
    rightTurtle().opacity(0, TIMING.MEDIUM),
    // Fire animations - move and fade in
  );

  // Fire emojis are already visible from the animation

  yield* waitFor(TIMING.SLOW * 2);

  yield* leftFireEmoji().nextTo(leftLabel(), 'down', 0, 0);
  yield* rightFireEmoji().nextTo(rightLabel(), 'down', 0, 0);

  yield* leftFireEmoji().opacity(1, TIMING.MEDIUM);
  yield* waitFor(1);
  yield* rightFireEmoji().opacity(1, TIMING.MEDIUM);
  yield* waitFor(1);

  // Final animation: fade arrows/labels, move blocks together, center and scale fires
  // Calculate positions for blocks to be next to each other in the center
  const centerLeftX = -sixteenBlockWidth / 2 - 2;
  const centerRightX = sixteenBlockWidth / 2 + 2;

  // Get current Y positions of fire emojis to maintain them
  const leftFireY = leftFireEmoji().position.y();
  const rightFireY = rightFireEmoji().position.y();

  yield* all(
    // Fade out arrows and labels
    leftArrowContainer().opacity(0, TIMING.MEDIUM),
    rightArrowContainer().opacity(0, TIMING.MEDIUM),
    leftLabel().opacity(0, TIMING.MEDIUM),
    rightLabel().opacity(0, TIMING.MEDIUM),
    // Move blocks back together
    leftBlock.moveTo(new Vector2(centerLeftX, baselineY), TIMING.MEDIUM),
    rightBlock.moveTo(new Vector2(centerRightX, baselineY), TIMING.MEDIUM),
    // Move fires to center X while keeping Y, and scale them
    leftFireEmoji().position(new Vector2(0, leftFireY), TIMING.MEDIUM),
    rightFireEmoji().position(new Vector2(0, rightFireY), TIMING.MEDIUM),
    leftFireEmoji().scale(2, TIMING.MEDIUM),
    rightFireEmoji().scale(2, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.SLOW);

  // Now fade everything out
  yield* all(
    leftBlock.setOpacity(0, TIMING.MEDIUM),
    rightBlock.setOpacity(0, TIMING.MEDIUM),
    leftFireEmoji().opacity(0, TIMING.MEDIUM),
    rightFireEmoji().opacity(0, TIMING.MEDIUM),
  );
});
