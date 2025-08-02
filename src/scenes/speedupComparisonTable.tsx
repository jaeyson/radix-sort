import { makeScene2D, Node, Rect } from '@motion-canvas/2d';
import { all, createRef, sequence, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { arrangeInGrid } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Table data
  const tableData = [
    // Header row
    ['Standard Solution', 'Optimized Algorithm', 'Speedup'],
    // Data rows
    ['std::sort', 'radix sort', '7x'],
    ['std::<unordered_set>', 'ankerl::unordered_dense::map,\nemhash8::HashMap', '5x'],
    ['std::<set>', 'radix tree', '10x'],
  ];

  // Create text elements for each cell
  const cells: MyTxt[][] = [];
  const cellNodes: Node[] = [];

  for (let row = 0; row < tableData.length; row++) {
    const cellRow: MyTxt[] = [];
    for (let col = 0; col < tableData[row].length; col++) {
      const cellRef = createRef<MyTxt>();
      const isHeader = row === 0;
      const isSpeedupColumn = col === 2;

      view.add(
        <MyTxt
          ref={cellRef}
          text={tableData[row][col]}
          fontSize={isHeader ? 56 : 48}
          fontWeight={isHeader ? 700 : 400}
          fill={isSpeedupColumn && !isHeader ? Solarized.green : Solarized.text}
          opacity={0}
        />,
      );

      cellRow.push(cellRef());
      cellNodes.push(cellRef());
    }
    cells.push(cellRow);
  }

  // Position elements in a grid initially (off-screen or invisible)
  yield* arrangeInGrid(
    cellNodes,
    tableData.length, // 4 rows
    3, // 3 columns
    40, // horizontal gap
    20, // vertical gap
    0, // instant positioning
    new Vector2(0, 0), // center
  );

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

  yield* waitFor(3);
});
