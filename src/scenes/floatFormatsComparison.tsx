import { makeScene2D, Node } from '@motion-canvas/2d';
import { createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized, TIMING } from '../utilities';
import {
  FloatBlock8,
  FloatBlock16,
  FloatBlock32,
  FloatBlock64,
} from '../utilities_floatBlock';
import { arrangeInGrid } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Apply Solarized background so all scenes match
  view.fill(Solarized.background);

  // Calculate dynamic square sizes so every row has roughly the same visual width
  const screenWidth = view.size().x;
  const BIT_AREA_RATIO = 0.65; // Portion of the width reserved for bit blocks (labels take the rest)
  const bitAreaWidth = screenWidth * BIT_AREA_RATIO;

  // Helper that returns an appropriate square size so a given number of bits fits the bit area
  const sizeForBits = (bitsPerRow: number, gap: number = 5) => {
    // Account for gaps between bits
    const totalGaps = gap * (bitsPerRow + 2); // gaps between groups + inner gaps
    return (bitAreaWidth - totalGaps) / bitsPerRow;
  };

  // Use the smallest block size for all formats (Double format size)
  const uniformBlockSize = sizeForBits(32); // Same as Double was using

  // Format specifications with uniform box size
  const formats = [
    {
      name: 'Mini Float',
      bits: 8,
      blockSize: uniformBlockSize,
      createBlock: (size: number) =>
        new FloatBlock8(view, {
          style: 'colored',
          gap: 5,
          boxSize: size,
          showValuesOnInit: false,
        }),
      exampleBinary: '01110101',
    },
    {
      name: 'BFloat16',
      bits: 16,
      blockSize: uniformBlockSize,
      createBlock: (size: number) =>
        new FloatBlock16(view, {
          style: 'colored',
          gap: 5,
          boxSize: size,
          showValuesOnInit: false,
        }),
      exampleBinary: '0100000001001100',
    },
    {
      name: 'Float',
      bits: 32,
      blockSize: uniformBlockSize,
      createBlock: (size: number) =>
        new FloatBlock32(view, {
          style: 'colored',
          gap: 5,
          innerGap: 1,
          boxSize: size,
          showValuesOnInit: false,
        }),
      exampleBinary: '01000000010010010000111111011011',
    },
    {
      name: 'Double',
      bits: 64,
      blockSize: uniformBlockSize,
      createBlock: (size: number) =>
        new FloatBlock64(view, {
          style: 'colored',
          gap: 5,
          innerGap: 1,
          boxSize: size,
          showValuesOnInit: false,
        }),
      exampleBinary: '0100000000000010010010000111111011011001110111100100110110101001',
    },
  ];

  // Create all elements as individual nodes
  const allElements: Node[] = [];
  const labelRefs = formats.map(() => createRef<MyTxt>());
  const floatBlocks = formats.map((format, i) => format.createBlock(format.blockSize));

  // Set example binary data
  formats.forEach((format, index) => {
    floatBlocks[index].setFromBinary(format.exampleBinary);
  });

  // Create labels and add them to view
  formats.forEach((format, index) => {
    view.add(
      <MyTxt
        ref={labelRefs[index]}
        text={format.name}
        fontSize={48}
        fontWeight={700}
        textAlign="right"
        position={[-1000, -1000]} // Start off-screen
      />,
    );
  });

  // Add float blocks to view
  floatBlocks.forEach((block) => {
    const container = block.container();
    container.position([-1000, -1000]); // Start off-screen
  });

  // Zip labels and blocks so each row has label on left, block on right
  for (let i = 0; i < formats.length; i++) {
    allElements.push(labelRefs[i]()); // Label first (left column)
    allElements.push(floatBlocks[i].container()); // Block second (right column)
  }

  // Wait for initialization
  yield;

  // Use arrangeInGrid to position elements in a 4x2 grid (4 rows, 2 columns)
  // Each row has a label and a float block
  yield* arrangeInGrid(
    allElements,
    4, // 4 rows
    2, // 2 columns (label, block)
    200, // horizontal gap between columns
    40, // vertical gap between rows
    0, // instant positioning
    new Vector2(0, 0),
    undefined, // opts
    ['right', 'left'], // horizontal alignment: labels right-aligned, blocks left-aligned
    'center', // vertical alignment: center all rows
  );

  yield* waitFor(2);
});
