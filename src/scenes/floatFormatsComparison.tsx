import { Layout, makeScene2D } from '@motion-canvas/2d';
import { all, createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import {
  FloatBlock8,
  FloatBlock16,
  FloatBlock32,
  FloatBlock64,
} from '../utilities_floatBlock';
import { nextTo, slideIn } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  const TIMING = {
    SLIDE_IN: 0.8,
    LABEL_IN: 0.6,
    PAUSE_BETWEEN: 0.3,
  };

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
        direction="row"
        gap={80}
        opacity={0}
        alignItems="center"
        position={new Vector2(0, -2000)} // Start off-screen
      >
        <MyTxt
          ref={labelRefs[index]}
          text={format.name}
          fontSize={48}
          fontWeight={700}
          opacity={0}
        />

        {/* Placeholder for float block container - will be added dynamically */}
      </Layout>,
    );

    // Set example binary data
    floatBlocks[index].setFromBinary(format.exampleBinary);
  });

  // Animation: Slide in each format row by row, positioning them below each other
  for (let i = 0; i < formats.length; i++) {
    // Position the row using nextTo (below the previous row)
    if (i === 0) {
      // First row - position at the top center
      yield* formatContainers[i]().position(new Vector2(0, -300), 0);
    } else {
      // Position below the previous row
      yield* nextTo(formatContainers[i](), formatContainers[i - 1](), 'down', 60, 0);
    }

    // Make container visible
    formatContainers[i]().opacity(1);

    // Add the float block to the container
    formatContainers[i]().add(floatBlocks[i].container());

    // Position float block properly before sliding
    floatBlocks[i].container().position(new Vector2(1000, 0)); // Start off-screen right
    floatBlocks[i].container().opacity(1);

    // Slide in bit blocks from right
    yield* floatBlocks[i].moveTo(new Vector2(0, 0), TIMING.SLIDE_IN);

    yield* waitFor(0.1);

    // Slide in label from left
    yield* slideIn(labelRefs[i](), new Vector2(-300, 0), 'left', TIMING.LABEL_IN);

    yield* waitFor(TIMING.PAUSE_BETWEEN);
  }

  yield* waitFor(2);
});
