import { Layout, Line, makeScene2D, Node } from '@motion-canvas/2d';
import { all, createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { Bit32IntBlock } from '../utilities_bit32';
import { MyLatex, MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Create the initial mathematical expression
  const mathContainer = createRef<Layout>();
  const powerText = createRef<MyLatex>();
  const equalsText = createRef<MyTxt>();
  const valueText = createRef<MyTxt>();

  view.add(
    <Layout
      ref={mathContainer}
      layout
      direction="row"
      gap={40}
      alignItems="center"
      position={new Vector2(0, 0)}
    >
      <MyLatex ref={powerText} tex="2^{16}" fontSize={120} fill={Solarized.text} />
      <MyTxt
        ref={equalsText}
        text="="
        fontSize={120}
        fill={Solarized.text}
        opacity={0}
      />
      <MyTxt
        ref={valueText}
        text="65536"
        fontSize={120}
        fill={Solarized.text}
        opacity={0}
      />
    </Layout>,
  );

  yield* waitFor(1);

  // Show equals and value
  yield* all(equalsText().opacity(1, 0.8), valueText().opacity(1, 0.8));

  yield* waitFor(2);

  // Fade out the mathematical expression
  yield* mathContainer().opacity(0, 0.8);

  yield* waitFor(0.5);

  // Create the 32-bit integer block
  const bitBlock = new Bit32IntBlock(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 2,
    boxSize: 35,
    fontSize: 20,
    showValuesOnInit: true,
  });

  // Set to represent a sample 32-bit integer (all bits)
  bitBlock.setFrom32BitBinary('10110101110010110101110010110101');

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
      position={new Vector2(0, 200)}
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
      <MyTxt ref={bitLabel} text="32 bit" fontSize={48} fill={Solarized.text} />
    </Layout>,
  );

  // Show arrow and label
  yield* arrowContainer().opacity(1, 0.8);

  yield* waitFor(2);

  // Split the 32-bit block into two 16-bit blocks
  // Create two new 16-bit blocks
  const leftBlock = new Bit32IntBlock(view, {
    position: new Vector2(-200, 0),
    style: 'default',
    gap: 2,
    boxSize: 35,
    fontSize: 20,
    showValuesOnInit: true,
  });

  const rightBlock = new Bit32IntBlock(view, {
    position: new Vector2(200, 0),
    style: 'default',
    gap: 2,
    boxSize: 35,
    fontSize: 20,
    showValuesOnInit: true,
  });

  // Set the left 16 bits and right 16 bits
  leftBlock.setFrom32BitBinary('1011010111001011' + '0000000000000000'); // Left 16 bits + padding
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
  const leftArrowContainer = createRef<Layout>();
  const rightArrowContainer = createRef<Layout>();
  const leftArrow = createRef<Line>();
  const rightArrow = createRef<Line>();
  const leftLabel = createRef<MyTxt>();
  const rightLabel = createRef<MyTxt>();

  // Calculate arrow widths based on the width of 16 visible boxes
  // Since we hide half the boxes, the arrow should span only the visible 16 boxes
  const originalBlockWidth = blockWidth; // Width of full 32-bit block
  const visibleBlockWidth = originalBlockWidth / 2; // Width of 16 visible boxes
  const arrowWidth = visibleBlockWidth / 2; // Half-width for arrow endpoints

  // Calculate positions relative to block positions and heights
  const leftBlockPos = leftBlock.getPosition();
  const rightBlockPos = rightBlock.getPosition();
  const blockHeight = leftBlock.getHeight();
  const arrowYOffset = blockHeight / 2 + 40; // Position below the blocks

  const leftArrowPos = new Vector2(leftBlockPos.x, leftBlockPos.y + arrowYOffset);
  const rightArrowPos = new Vector2(rightBlockPos.x, rightBlockPos.y + arrowYOffset);

  view.add(
    <Layout
      ref={leftArrowContainer}
      layout
      direction="column"
      gap={20}
      alignItems="center"
      position={leftArrowPos}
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
      <MyTxt ref={leftLabel} text="16 bit" fontSize={48} fill={Solarized.text} />
    </Layout>,
  );

  view.add(
    <Layout
      ref={rightArrowContainer}
      layout
      direction="column"
      gap={20}
      alignItems="center"
      position={rightArrowPos}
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
      <MyTxt ref={rightLabel} text="16 bit" fontSize={48} fill={Solarized.text} />
    </Layout>,
  );

  // Animate: original arrow fades out, new arrows fade in
  yield* all(
    arrowContainer().opacity(0, 0.8),
    leftArrowContainer().opacity(1, 0.8),
    rightArrowContainer().opacity(1, 0.8),
  );

  yield* waitFor(2);

  // Calculate decimal values from the 16-bit binary strings
  const leftBinary = '1011010111001011';
  const rightBinary = '0101110010110101';
  const leftDecimal = parseInt(leftBinary, 2);
  const rightDecimal = parseInt(rightBinary, 2);

  // Create decimal value labels
  const leftDecimalLabel = createRef<MyTxt>();
  const rightDecimalLabel = createRef<MyTxt>();

  // Position the decimal labels below the arrows
  const decimalYOffset = 60; // Additional offset below the arrows
  const leftDecimalPos = new Vector2(leftArrowPos.x, leftArrowPos.y + decimalYOffset);
  const rightDecimalPos = new Vector2(
    rightArrowPos.x,
    rightArrowPos.y + decimalYOffset,
  );

  view.add(
    <MyTxt
      ref={leftDecimalLabel}
      text={leftDecimal.toString()}
      fontSize={56}
      fontWeight={600}
      fill={Solarized.text}
      position={leftDecimalPos}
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
      position={rightDecimalPos}
      opacity={0}
    />,
  );

  // Fade out arrows and labels, fade in decimal values
  yield* all(
    leftArrowContainer().opacity(0, 0.8),
    rightArrowContainer().opacity(0, 0.8),
    leftDecimalLabel().opacity(1, 0.8),
    rightDecimalLabel().opacity(1, 0.8),
  );

  yield* waitFor(3);
});
