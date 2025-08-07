import { makeScene2D, Node } from '@motion-canvas/2d';
import { all, createRef, sequence, Vector2, waitFor } from '@motion-canvas/core';

// Import bucketsort data as raw text using Vite's ?raw suffix
import rawBucketSortData from '../../code/log.bucketsort?raw';
import { FONT_SIZES, Solarized } from '../utilities';
import { arrangeInGrid } from '../utilities_moving';
import { MultiSpotlight } from '../utilities_multispotlight';
import { MyLatex, MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Parse the bucket sort data (loaded at build time via Vite's ?raw import)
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

  // Use specific quicksort baseline: 10000000 16 16 std 0.621585
  const quicksortTime = 0.621585;

  // Create table data with header
  const tableData = [
    ['d', 'Time (s)', 'Complexity'], // Header row
    ...bucketData.map(({ bits, time }) => [
      `2^{${bits}}`, // LaTeX format for d values
      time.toFixed(3), // Format time to 6 decimal places
      'O(n + d)', // Complexity for bucket sort
    ]),
    ['Quick sort', quicksortTime.toFixed(3), 'O(n \\log n)'], // Add quicksort baseline with complexity
  ];

  // Create headline
  const headline = createRef<MyLatex>();
  view.add(
    <MyLatex
      ref={headline}
      tex="\text{Bucket sort for } n = 1\,000\,000"
      fontSize={64}
      fontWeight={700}
      fill={Solarized.text}
      position={new Vector2(0, -400)}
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
      const isDColumn = col === 0;
      const isComplexityColumn = col === 2;

      if (
        (isDColumn && !isQuicksortRow) ||
        (isComplexityColumn && !isHeader && tableData[row][col] !== '')
      ) {
        // Use LaTeX for d column including header and mathematical expressions (except quicksort row)
        // Also use LaTeX for complexity column when it contains mathematical notation
        const cellRef = createRef<MyLatex>();
        view.add(
          <MyLatex
            ref={cellRef}
            tex={tableData[row][col]}
            fontSize={FONT_SIZES.MEDIUM}
            fontWeight={isHeader ? 700 : 400}
            fill={isComplexityColumn && !isHeader ? Solarized.orange : Solarized.text}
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
            fontSize={FONT_SIZES.MEDIUM}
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
    3, // 3 columns (d, Time, Complexity)
    150, // horizontal gap (increased for wider time column)
    40, // vertical gap
    0, // instant positioning
    new Vector2(-100, 0), // center moved left and down
    ['right', 'center', 'left'], // horizontal alignment per column
    'center', // vertical alignment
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

  // Show first two data rows (2^8 and 2^16)
  for (let row = 1; row <= 2; row++) {
    yield* sequence(
      0.3, // delay between cells in the same row
      ...cells[row].map((cell) => cell.opacity(1, 0.6)),
    );
    yield* waitFor(1.2);
  }

  // Create and add "\approx O(n)" texts for the first two rows
  const approxOn1 = createRef<MyLatex>();
  const approxOn2 = createRef<MyLatex>();

  view.add(
    <MyLatex
      ref={approxOn1}
      tex="\approx O(n)"
      fontSize={FONT_SIZES.MEDIUM}
      fill={Solarized.orange}
      opacity={0}
    />,
  );

  view.add(
    <MyLatex
      ref={approxOn2}
      tex="\approx O(n)"
      fontSize={FONT_SIZES.MEDIUM}
      fill={Solarized.orange}
      opacity={0}
    />,
  );

  // Position and show "\approx O(n)" next to the complexity cells of first two rows
  yield* approxOn1().nextTo(cells[1][2], 'right', 20, 0);
  yield* approxOn2().nextTo(cells[2][2], 'right', 20, 0);
  yield* all(approxOn1().opacity(1, 0.6), approxOn2().opacity(1, 0.6));
  yield* waitFor(1.5);

  // Add fire emojis after O(n) annotations are shown
  const fireEmojis: MyTxt[] = [];
  for (let row = 1; row <= 2; row++) {
    const fireEmoji = createRef<MyTxt>();
    view.add(
      <MyTxt ref={fireEmoji} text="🔥" fontSize={FONT_SIZES.MEDIUM} opacity={0} />,
    );
    yield* fireEmoji().nextTo(cells[row][1], 'right', 0, 0);
    fireEmojis.push(fireEmoji());
  }

  // Animate fire emojis appearing
  yield* all(...fireEmojis.map((emoji) => emoji.opacity(1, 0.6)));
  yield* waitFor(0.5);

  // Show quicksort baseline row with extra emphasis
  yield* sequence(
    0.3, // delay between cells in the same row
    ...quicksortCells.map((cell) => cell.opacity(1, 0.8)),
  );
  yield* waitFor(1.5);

  // Show the third data row (2^32)
  yield* sequence(
    0.3, // delay between cells in the same row
    ...cells[3].map((cell) => cell.opacity(1, 0.6)),
  );

  // Add turtle emoji next to the time cell for 2^32
  const turtleEmoji = createRef<MyTxt>();
  view.add(
    <MyTxt ref={turtleEmoji} text="🐢" fontSize={FONT_SIZES.MEDIUM} opacity={0} />,
  );
  yield* turtleEmoji().nextTo(cells[3][1], 'right', 0, 0);
  yield* turtleEmoji().opacity(1, 0.6);

  yield* waitFor(1.2);

  // Create and add "\approx O(d)" text for the third row
  const approxOd = createRef<MyLatex>();

  view.add(
    <MyLatex
      ref={approxOd}
      tex="\approx O(d)"
      fontSize={FONT_SIZES.MEDIUM}
      fill={Solarized.orange}
      opacity={0}
    />,
  );

  // Position and show "\approx O(d)" next to the complexity cell of third row
  yield* approxOd().nextTo(cells[3][2], 'right', 20, 0);
  yield* approxOd().opacity(1, 0.6);

  yield* waitFor(2);

  // Create spotlight to highlight the O(n + d) complexity and ≈ O(d) in the third row
  const spotlight = new MultiSpotlight(view, {
    borderColor: Solarized.yellow,
    borderWidth: 3,
    zIndex: 200,
  });

  // Add spotlight targets for both the complexity cell and the approximation text
  const targets = [
    {
      ref: () => cells[3][2], // Third data row (index 3), complexity column (index 2)
      pad: 15,
      border: false,
      shape: 'rect' as const,
      id: 'complexity-cell',
    },
    {
      ref: () => approxOd(), // The "≈ O(d)" text
      pad: 15,
      border: false,
      shape: 'rect' as const,
      id: 'approximation-text',
    },
  ];

  spotlight.addStickyTargets(targets);
  yield* spotlight.show(0.5);
  yield* waitFor(2);

  yield* spotlight.hide(0.5);
  yield* waitFor(1);
});
