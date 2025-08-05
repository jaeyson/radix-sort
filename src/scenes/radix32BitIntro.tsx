import { Layout, Line, makeScene2D, Node } from '@motion-canvas/2d';
import { all, createRef, useLogger, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { Bit32IntBlock } from '../utilities_bit32';
import { MyLatex, MyTxt } from '../utilities_text';

const FADE_FAST = 0.4;

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);
  const logger = useLogger();

  // Create the initial mathematical expression - using MyLatex for all elements for consistent baselines
  const powerText = createRef<MyLatex>();
  const equalsText = createRef<MyLatex>();
  const valueText = createRef<MyLatex>();
  const mathContainer = createRef<Node>();

  // Create a container node for all math elements
  view.add(
    <Node ref={mathContainer}>
      <MyLatex
        ref={powerText}
        tex="2^{16}"
        fontSize={120}
        fill={Solarized.text}
        position={new Vector2(0, 0)}
      />
      <MyLatex
        ref={equalsText}
        tex="="
        fontSize={120}
        fill={Solarized.text}
        opacity={0}
      />
      <MyLatex
        ref={valueText}
        tex="65536"
        fontSize={120}
        fill={Solarized.text}
        opacity={0}
      />
    </Node>,
  );

  // Position elements next to each other using nextTo
  yield* equalsText().nextTo(powerText(), 'right', 40, 0);
  yield* valueText().nextTo(equalsText(), 'right', 40, 0);

  // Get the bounding box of the entire math expression and center it
  const mathBBox = mathContainer().cacheBBox();
  const centerOffset = new Vector2(-mathBBox.width / 2 - mathBBox.x, 0);

  // Use shift to center the entire container
  yield* mathContainer().shift(centerOffset, 0);

  // Debug final positions after centering
  logger.info('=== Final Positions After Centering ===');
  logger.info(
    `mathContainer: ${mathContainer().position().x}, ${mathContainer().position().y}`,
  );
  logger.info(`powerText: ${powerText().position().x}, ${powerText().position().y}`);
  logger.info(`equalsText: ${equalsText().position().x}, ${equalsText().position().y}`);
  logger.info(`valueText: ${valueText().position().x}, ${valueText().position().y}`);

  yield* waitFor(1);

  // Show equals and value
  yield* all(equalsText().opacity(1, 0.8), valueText().opacity(1, 0.8));

  yield* waitFor(2);

  // Fade out the entire mathematical expression container
  yield* mathContainer().opacity(0, 0.8);

  yield* waitFor(0.5);

  // Create the 32-bit integer block (20% larger)
  const bitBlock = new Bit32IntBlock(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 2,
    boxSize: 42, // 35 * 1.2 = 42
    fontSize: 24, // 20 * 1.2 = 24
    showValuesOnInit: true,
  });

  // Set to represent a sample 32-bit integer (first bit = 0)
  bitBlock.setFrom32BitBinary('00110101110010110101110010110101');

  // Fade in the bit block
  yield* bitBlock.setOpacity(1, 1.0);

  yield* waitFor(1);

  // Create arrow and label
  const arrowContainer = createRef<Layout>();
  const arrow = createRef<Line>();
  const bitLabel = createRef<MyTxt>();

  // Calculate arrow width based on bit block width
  const blockWidth = bitBlock.getWidth();
  const arrowHalfWidth = blockWidth / 2;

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
      <MyTxt ref={bitLabel} text="32 bits" fontSize={48} fill={Solarized.text} />
    </Layout>,
  );

  // Position arrow below bit block using nextTo
  yield* arrowContainer().nextTo(bitBlock.getLayout(), 'down', 40, 0);

  // Show arrow and label
  yield* arrowContainer().opacity(1, 0.8);

  yield* waitFor(2);

  // Split the 32-bit block into two 16-bit blocks
  // Create two new 16-bit blocks (20% larger to match main block)
  const leftBlock = new Bit32IntBlock(view, {
    position: new Vector2(-200, 0),
    style: 'default',
    gap: 2,
    boxSize: 42, // 35 * 1.2 = 42
    fontSize: 24, // 20 * 1.2 = 24
    showValuesOnInit: true,
  });

  const rightBlock = new Bit32IntBlock(view, {
    position: new Vector2(200, 0),
    style: 'default',
    gap: 2,
    boxSize: 42, // 35 * 1.2 = 42
    fontSize: 24, // 20 * 1.2 = 24
    showValuesOnInit: true,
  });

  // Set the left 16 bits and right 16 bits
  leftBlock.setFrom32BitBinary('0011010111001011' + '0000000000000000'); // Left 16 bits + padding
  rightBlock.setFrom32BitBinary('0000000000000000' + '0101110010110101'); // Padding + right 16 bits

  // Hide the padding bits (last 16 bits of left block, first 16 bits of right block)
  const leftBoxes = leftBlock.getAllBoxes();
  const rightBoxes = rightBlock.getAllBoxes();

  // Hide right half of left block and left half of right block
  for (let i = 16; i < 32; i++) {
    leftBoxes[i].opacity(0);
  }
  for (let i = 0; i < 16; i++) {
    rightBoxes[i].opacity(0);
  }

  // Position blocks off-screen initially
  leftBlock.getLayout().position(new Vector2(0, 0));
  rightBlock.getLayout().position(new Vector2(0, 0));

  // Show the new blocks with opacity 0 initially
  yield* all(leftBlock.setOpacity(0, 0), rightBlock.setOpacity(0, 0));

  // Animate the split: original block fades out while new blocks appear and move to positions
  yield* all(
    bitBlock.setOpacity(0, 1.0),
    leftBlock.setOpacity(1, 1.0),
    rightBlock.setOpacity(1, 1.0),
    leftBlock.moveTo(new Vector2(-200, 0), 1.0),
    rightBlock.moveTo(new Vector2(200, 0), 1.0),
  );

  yield* waitFor(0.5);

  // Update arrows and labels
  // Create new arrow containers for left and right
  // const leftArrowContainer = createRef<Layout>();
  // const rightArrowContainer = createRef<Layout>();
  // const leftArrow = createRef<Line>();
  // const rightArrow = createRef<Line>();
  // const leftLabel = createRef<MyTxt>();
  // const rightLabel = createRef<MyTxt>();

  // // Calculate arrow widths based on the width of 16 visible boxes
  // // Since we hide half the boxes, the arrow should span only the visible 16 boxes
  // const originalBlockWidth = blockWidth; // Width of full 32-bit block
  // const visibleBlockWidth = originalBlockWidth / 2; // Width of 16 visible boxes
  // const arrowWidth = visibleBlockWidth / 2; // Half-width for arrow endpoints

  // view.add(
  //   <Layout
  //     ref={leftArrowContainer}
  //     layout
  //     direction="column"
  //     gap={20}
  //     alignItems="center"
  //     opacity={0}
  //   >
  //     <Line
  //       ref={leftArrow}
  //       points={[new Vector2(-arrowWidth, 0), new Vector2(arrowWidth, 0)]}
  //       stroke={Solarized.base01}
  //       lineWidth={3}
  //       endArrow
  //       startArrow
  //     />
  //     <MyTxt ref={leftLabel} text="16 bits" fontSize={48} fill={Solarized.text} />
  //   </Layout>,
  // );

  // view.add(
  //   <Layout
  //     ref={rightArrowContainer}
  //     layout
  //     direction="column"
  //     gap={20}
  //     alignItems="center"
  //     opacity={0}
  //   >
  //     <Line
  //       ref={rightArrow}
  //       points={[new Vector2(-arrowWidth, 0), new Vector2(arrowWidth, 0)]}
  //       stroke={Solarized.base01}
  //       lineWidth={3}
  //       endArrow
  //       startArrow
  //     />
  //     <MyTxt ref={rightLabel} text="16 bits" fontSize={48} fill={Solarized.text} />
  //   </Layout>,
  // );

  // // Position arrows below their respective blocks using nextTo with 40px gap
  // yield* leftArrowContainer().nextTo(leftBlock.getLayout(), 'down', 40, 0);
  // yield* rightArrowContainer().nextTo(rightBlock.getLayout(), 'down', 40, 0);

  // Animate: original arrow fades out, new arrows fade in
  yield* arrowContainer().opacity(0, 0.8);

  yield* waitFor(2);

  // Calculate decimal values from the 16-bit binary strings
  const leftBinary = '0011010111001011';
  const rightBinary = '0101110010110101';
  const leftDecimal = parseInt(leftBinary, 2);
  const rightDecimal = parseInt(rightBinary, 2);

  // Create decimal value labels
  const leftDecimalLabel = createRef<MyTxt>();
  const rightDecimalLabel = createRef<MyTxt>();

  const leftNLabel = createRef<MyLatex>();
  const rightNLabel = createRef<MyLatex>();
  const leftDLabel = createRef<MyLatex>();
  const rightDLabel = createRef<MyLatex>();

  view.add(
    <MyTxt
      ref={leftDecimalLabel}
      text={leftDecimal.toString()}
      fontSize={56}
      fontWeight={600}
      fill={Solarized.text}
      opacity={0}
    />,
  );

  view.add(
    <MyTxt
      ref={rightDecimalLabel}
      text={rightDecimal.toString()}
      fontSize={56}
      fontWeight={600}
      fill={Solarized.text}
      opacity={0}
    />,
  );

  // Add future labels (hidden for now)
  view.add(
    <MyLatex ref={leftNLabel} tex={'n = 1\\,000\\,000'} fontSize={48} opacity={0} />,
  );
  view.add(
    <MyLatex ref={rightNLabel} tex={'n = 1\\,000\\,000'} fontSize={48} opacity={0} />,
  );
  view.add(
    <MyLatex
      ref={leftDLabel}
      tex={'d = 2^{16} = 65\\,536'}
      fontSize={48}
      opacity={0}
    />,
  );
  view.add(
    <MyLatex
      ref={rightDLabel}
      tex={'d = 2^{16} = 65\\,536'}
      fontSize={48}
      opacity={0}
    />,
  );

  // Position decimal labels below specific boxes for proper centering
  // Left: use box 7 (8th box, 0-indexed) - middle of visible 16 bits
  // Right: use box 23 (24th box, 0-indexed) - middle of visible 16 bits
  yield* leftDecimalLabel().nextTo(leftBoxes[7], 'down', 40, 0);
  yield* rightDecimalLabel().nextTo(rightBoxes[23], 'down', 40, 0);

  // Fade in decimal values
  yield* all(leftDecimalLabel().opacity(1, 0.8), rightDecimalLabel().opacity(1, 0.8));

  yield* waitFor(3);

  // Transform decimal labels into fire emojis
  yield* all(
    leftDecimalLabel().opacity(0, FADE_FAST),
    rightDecimalLabel().opacity(0, FADE_FAST),
  );
  leftDecimalLabel().text('🔥');
  rightDecimalLabel().text('🔥');
  leftDecimalLabel().fontSize(100);
  rightDecimalLabel().fontSize(100);
  yield* leftDecimalLabel().nextTo(leftBoxes[7], 'down', 20, 0);
  yield* rightDecimalLabel().nextTo(rightBoxes[23], 'down', 20, 0);

  // Position n and d labels
  yield* leftNLabel().nextTo(leftDecimalLabel(), 'down', 20, 0);
  yield* rightNLabel().nextTo(rightDecimalLabel(), 'down', 20, 0);
  yield* leftDLabel().nextTo(leftNLabel(), 'down', 10, 0);
  yield* rightDLabel().nextTo(rightNLabel(), 'down', 10, 0);

  // Align left edges of n and d labels with decimal labels
  yield* all(
    leftNLabel().alignTo(leftDecimalLabel(), 'left', 0, 0),
    leftDLabel().alignTo(leftDecimalLabel(), 'left', 0, 0),
    rightNLabel().alignTo(rightDecimalLabel(), 'left', 0, 0),
    rightDLabel().alignTo(rightDecimalLabel(), 'left', 0, 0),
  );

  yield* all(
    leftDecimalLabel().opacity(1, FADE_FAST),
    rightDecimalLabel().opacity(1, FADE_FAST),
    leftNLabel().opacity(1, FADE_FAST),
    rightNLabel().opacity(1, FADE_FAST),
    leftDLabel().opacity(1, FADE_FAST),
    rightDLabel().opacity(1, FADE_FAST),
  );
  yield* waitFor(2);
});
