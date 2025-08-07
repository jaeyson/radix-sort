import { Layout, makeScene2D, Rect } from '@motion-canvas/2d';
import { createRef, sequence, waitFor } from '@motion-canvas/core';

import { FONT_SIZES, Solarized } from '../utilities';
import { BoundingRect } from '../utilities_components';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // Create main table container
  const tableContainer = createRef<Layout>();

  view.add(
    <Layout
      ref={tableContainer}
      layout
      direction="column"
      gap={40}
      alignItems="center"
    />,
  );

  // Create header row with algorithm groups
  const headerRow = createRef<Layout>();
  tableContainer().add(
    <Layout ref={headerRow} layout direction="row" gap={60} alignItems="center">
      {/* Empty cell for data type column header */}
      <Rect width={200} height={120} opacity={0} />

      {/* Comparison sorts column header */}
      <BoundingRect alignItems="center" justifyContent="center">
        <MyTxt
          height={180}
          text={'Quick sort\nMerge sort'}
          fontSize={FONT_SIZES.MEDIUM}
          fill={Solarized.textDarkBg}
          textAlign="center"
        />
      </BoundingRect>

      {/* Radix sort column header */}
      <BoundingRect alignItems="center" justifyContent="center">
        <MyTxt
          height={180}
          text={'Radix sort'}
          fontSize={FONT_SIZES.MEDIUM}
          fill={Solarized.textDarkBg}
          padding={[45, 0]}
        />
      </BoundingRect>
    </Layout>,
  );

  // Data types and their compatibility
  const dataTypes = ['integers', 'floats', 'strings', 'objects'];
  const comparisonSortSupport = [true, true, true, true]; // All ticks
  const radixSortSupport = [true, true, false, false]; // First two ticks, last two crosses

  // Store references to radix sort symbols
  const radixSortSymbols: Array<() => MyTxt> = [];

  // Create data rows
  dataTypes.forEach((dataType, index) => {
    const row = createRef<Layout>();
    const radixSymbol = createRef<MyTxt>();
    radixSortSymbols.push(radixSymbol);

    tableContainer().add(
      <Layout ref={row} layout direction="row" gap={60} alignItems="center">
        {/* Data type label */}
        <Layout width={200} alignItems="center" justifyContent="center">
          <MyTxt text={dataType} fontSize={FONT_SIZES.MEDIUM} fill={Solarized.text} />
        </Layout>

        {/* Comparison sort support */}
        <Layout width={300} alignItems="center" justifyContent="center">
          <MyTxt
            text={comparisonSortSupport[index] ? '✓' : '✗'}
            fontSize={FONT_SIZES.LARGE}
            fill={comparisonSortSupport[index] ? Solarized.green : Solarized.red}
          />
        </Layout>

        {/* Radix sort support - start with opacity 0 */}
        <Layout width={300} alignItems="center" justifyContent="center">
          <MyTxt
            ref={radixSymbol}
            text={radixSortSupport[index] ? '✓' : '✗'}
            fontSize={FONT_SIZES.LARGE}
            fill={radixSortSupport[index] ? Solarized.green : Solarized.red}
            opacity={0}
          />
        </Layout>
      </Layout>,
    );
  });

  // Wait a moment before starting animation
  yield* waitFor(0.5);

  // Animate radix sort symbols appearing one by one
  yield* sequence(
    0.3, // Delay between each symbol
    ...radixSortSymbols.map((symbol) => symbol().opacity(1, 0.3)),
  );

  // Wait for 2 more seconds
  yield* waitFor(2);
});
