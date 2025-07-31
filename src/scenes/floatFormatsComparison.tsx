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
      blockSize: sizeForBits(8) * 0.7, // Make mini float squares smaller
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
  const mainContainer = createRef<Layout>();
  const formatContainers = formats.map(() => createRef<Layout>());
  const labelRefs = formats.map(() => createRef<MyTxt>());
  const floatBlocks = formats.map((format, i) => format.createBlock(format.blockSize));

  // Set example binary data
  formats.forEach((format, index) => {
    floatBlocks[index].setFromBinary(format.exampleBinary);
  });

  // Create single column Layout containing all row Layouts
  view.add(
    <Layout
      ref={mainContainer}
      layout // Enable layout engine
      direction="column"
      gap={40}
      alignItems="center"
      justifyContent="center"
      offset={[0.5, 0.5]} // Center origin
      position={[0, 0]}
    >
      {formats.map((format, index) => (
        <Layout
          key={index.toString()}
          ref={formatContainers[index]}
          layout // Enable layout engine for rows
          direction="row"
          gap={100}
          alignItems="center"
          justifyContent="center"
        >
          <MyTxt
            ref={labelRefs[index]}
            text={format.name}
            fontSize={48}
            fontWeight={700}
            width={300}
            textAlign="right"
          />
          {floatBlocks[index].container()}
        </Layout>
      ))}
    </Layout>,
  );

  // Ensure block containers are neutral and positioned correctly
  for (const block of floatBlocks) {
    const container = block.container();
    container.opacity(1);
    // Only set offset if the container supports it (Layout nodes)
    if ('offset' in container && typeof container.offset === 'function') {
      container.offset([0.5, 0.5]);
    }
    container.position([0, 0]); // Local position within wrapper
  }

  yield* waitFor(2);
});
