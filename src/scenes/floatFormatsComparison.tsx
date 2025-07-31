import { Layout, makeScene2D } from '@motion-canvas/2d';
import { all, createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized, TIMING } from '../utilities';
import {
  FloatBlock8,
  FloatBlock16,
  FloatBlock32,
  FloatBlock64,
} from '../utilities_floatBlock';
import { nextTo, slideIn } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Apply Solarized background so all scenes match
  view.fill(Solarized.background);

  // Calculate dynamic square sizes so every row has roughly the same visual width
  const screenWidth = view.size().x;
  const BIT_AREA_RATIO = 0.65; // Portion of the width reserved for bit blocks (labels take the rest)
  const bitAreaWidth = screenWidth * BIT_AREA_RATIO;

  // Column centers for alignment (centered table)
  const gapBetweenColumns = 100;
  const labelColumnX = -gapBetweenColumns / 2 - 200; // Left column for labels
  const blockColumnX = gapBetweenColumns / 2; // Right column for blocks
  const rowStartY = -150; // Center vertically
  const rowGap = 100;

  // Helper that returns an appropriate square size so a given number of bits fits the bit area
  const sizeForBits = (bitsPerRow: number, gap: number = 5) => {
    // Account for gaps between bits
    const totalGaps = gap * (bitsPerRow + 2); // gaps between groups + inner gaps
    return (bitAreaWidth - totalGaps) / bitsPerRow;
  };

  // Format specifications with calculated box sizes
  const formats = [
    {
      name: 'Mini Float',
      bits: 8,
      blockSize: sizeForBits(8),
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
      blockSize: sizeForBits(16),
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
      blockSize: sizeForBits(32),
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
      blockSize: sizeForBits(32), // Two rows of 32 bits – same size as 32-bit float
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

  // Create containers for each format
  const formatContainers = formats.map(() => createRef<Layout>());
  const labelRefs = formats.map(() => createRef<MyTxt>());
  const floatBlocks = formats.map((format, i) => format.createBlock(format.blockSize));

  // Create format rows (initially positioned off-screen)
  formats.forEach((format, index) => {
    view.add(
      <Layout
        ref={formatContainers[index]}
        layout={false} // No auto-flow
        offset={[0.5, 0.5]} // Center origin
        opacity={0}
        position={[0, -2000]} // Start off-screen
      >
        <MyTxt
          ref={labelRefs[index]}
          text={format.name}
          fontSize={48}
          fontWeight={700}
          opacity={0}
        />
        {/* Float block will be added dynamically */}
      </Layout>,
    );

    // Set example binary data
    floatBlocks[index].setFromBinary(format.exampleBinary);
  });

  // Position all elements statically first
  for (let i = 0; i < formats.length; i++) {
    const rowY = rowStartY + i * rowGap;

    // Position the row container
    formatContainers[i]().position([0, rowY]);
    formatContainers[i]().opacity(1);

    // Add the float block to the container
    const blockNode = floatBlocks[i].container();
    formatContainers[i]().add(blockNode);

    // Position label and block in their columns
    const labelTarget = new Vector2(labelColumnX, rowY);
    const blockTarget = new Vector2(blockColumnX, rowY);

    labelRefs[i]().absolutePosition(labelTarget);
    labelRefs[i]().opacity(1);

    blockNode.absolutePosition(blockTarget);
    blockNode.opacity(1);
  }

  yield* waitFor(2);
});
