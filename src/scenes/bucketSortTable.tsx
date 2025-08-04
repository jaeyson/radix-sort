import { makeScene2D, Node } from '@motion-canvas/2d';
import { all, createRef, sequence, Vector2, waitFor } from '@motion-canvas/core';

// Import bucketsort data as raw text using Vite's ?raw suffix
import rawBucketSortData from '../../code/log.bucketsort?raw';
import { Solarized } from '../utilities';
import { arrangeInGrid } from '../utilities_moving';
import { MyLatex, MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Parse the bucketsort data (loaded at build time via Vite's ?raw import)
  const lines = rawBucketSortData.trim().split('\n').slice(1); // Skip header

  // Filter for bucket sort algorithm only and extract d values (2^8, 2^16, 2^32)
  const bucketData: { bits: number; time: number }[] = [];

  lines.forEach((line) => {
    // Split by whitespace (multiple spaces/tabs)
    const parts = line.trim().split(/\s+/);
    const [nStr, bitsStr, lograngeStr, algo, timeStr] = parts;

    if (algo === 'bucket') {
      const bits = parseInt(bitsStr);
      const time = parseFloat(timeStr);

      // Only include d = 2^8, 2^16, 2^32 (bits = 8, 16, 32)
      if (bits === 8 || bits === 16 || bits === 32) {
        bucketData.push({ bits, time });
      }
    }
  });

  // Sort by bits to ensure correct order
  bucketData.sort((a, b) => a.bits - b.bits);

  // Find std sort time for 32-bits for quicksort baseline
  let quicksortTime = 0;
  lines.forEach((line) => {
    const parts = line.trim().split(/\s+/);
    const [nStr, bitsStr, lograngeStr, algo, timeStr] = parts;

    if (algo === 'std' && parseInt(bitsStr) === 32) {
      quicksortTime = parseFloat(timeStr);
    }
  });

  // Create table data with header
  const tableData = [
    ['d', 'Time (seconds)'], // Header row
    ...bucketData.map(({ bits, time }) => [
      `2^{${bits}}`, // LaTeX format for d values
      time.toFixed(6), // Format time to 6 decimal places
    ]),
    ['Quicksort baseline', quicksortTime.toFixed(6)], // Add quicksort baseline
  ];

  // Create headline
  const headline = createRef<MyLatex>();
  view.add(
    <MyLatex
      ref={headline}
      tex="\text{Bucketsort for } n = 1\,000\,000"
      fontSize={64}
      fontWeight={700}
      fill={Solarized.text}
      position={new Vector2(0, -300)}
      opacity={0}
    />,
  );

  // Create text elements for each cell
  const cells: (MyTxt | MyLatex)[][] = [];
  const cellNodes: Node[] = [];
  const quicksortCells: (MyTxt | MyLatex)[] = [];
  const quicksortNodes: Node[] = [];

  for (let row = 0; row < tableData.length; row++) {
    const cellRow: (MyTxt | MyLatex)[] = [];
    const isQuicksortRow = row === tableData.length - 1; // Last row is quicksort baseline

    for (let col = 0; col < tableData[row].length; col++) {
      const isHeader = row === 0;
      const isTimeColumn = col === 1 && !isHeader;
      const isDColumn = col === 0 && !isHeader;

      if (isDColumn && !isQuicksortRow) {
        // Use LaTeX for d column mathematical expressions (except quicksort row)
        const cellRef = createRef<MyLatex>();
        view.add(
          <MyLatex
            ref={cellRef}
            tex={tableData[row][col]}
            fontSize={isHeader ? 56 : 48}
            fontWeight={isHeader ? 700 : 400}
            fill={Solarized.text}
            opacity={0}
          />,
        );
        cellRow.push(cellRef());
        if (isQuicksortRow) {
          quicksortNodes.push(cellRef());
        } else {
          cellNodes.push(cellRef());
        }
      } else {
        // Use regular text for other columns
        const cellRef = createRef<MyTxt>();
        view.add(
          <MyTxt
            ref={cellRef}
            text={tableData[row][col]}
            fontSize={isHeader ? 56 : 48}
            fontWeight={isHeader ? 700 : 400}
            fill={isTimeColumn ? Solarized.green : Solarized.text}
            opacity={0}
          />,
        );
        cellRow.push(cellRef());
        if (isQuicksortRow) {
          quicksortNodes.push(cellRef());
        } else {
          cellNodes.push(cellRef());
        }
      }
    }

    if (isQuicksortRow) {
      quicksortCells.push(...cellRow);
    } else {
      cells.push(cellRow);
    }
  }

  // Position all elements in a grid initially
  const allNodes = [...cellNodes, ...quicksortNodes];
  yield* arrangeInGrid(
    allNodes,
    tableData.length, // Number of rows (5: header + 3 bucket data + 1 quicksort baseline)
    2, // 2 columns (d, Time)
    100, // horizontal gap
    40, // vertical gap
    0, // instant positioning
    new Vector2(0, 0), // center
  );

  // Shift quicksort row down by extra spacing to make it stand out
  if (quicksortNodes.length > 0) {
    yield* all(...quicksortNodes.map((node) => node.shift(new Vector2(0, 80), 0)));
  }

  yield* waitFor(1);

  // Show headline first
  yield* headline().opacity(1, 0.8);
  yield* waitFor(1);

  // Show header row first
  yield* all(...cells[0].map((cell) => cell.opacity(1, 0.8)));

  yield* waitFor(1.5);

  // Show each data row with a delay
  for (let row = 1; row < cells.length; row++) {
    yield* sequence(
      0.3, // delay between cells in the same row
      ...cells[row].map((cell) => cell.opacity(1, 0.6)),
    );

    if (row < cells.length - 1) {
      yield* waitFor(1.2);
    }
  }

  yield* waitFor(1.5);

  // Show quicksort baseline row with extra emphasis
  yield* sequence(
    0.3, // delay between cells in the same row
    ...quicksortCells.map((cell) => cell.opacity(1, 0.8)),
  );

  yield* waitFor(3);
});
