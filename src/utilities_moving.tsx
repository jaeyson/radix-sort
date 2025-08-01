import { Layout, Node, View2D } from '@motion-canvas/2d';
import { all, useLogger, Vector2, waitFor } from '@motion-canvas/core';

import { Direction } from './monkeypatch';

// -----------------------------------------------------------------------------
// Public API: motion helpers -- deprecated, see monkeypatch
// -----------------------------------------------------------------------------

export function moveTo() {
  throw new Error('Deprecated, use node.to(other, duration).');
}

export function shift() {
  throw new Error('Deprecated, use node.shift or node.relativeShift.');
}

export function alignTo() {
  throw new Error('Deprecated, use node.alignTo.');
}

export function nextTo() {
  throw new Error('Deprecated, use node.nextTo.');
}

export function toEdge() {
  throw new Error('Deprecated, use node.toEdge.');
}

export function toCorner() {
  throw new Error('Deprecated, use node.toCorner.');
}

/**
 * Slide `node` in from outside the screen to a target position.
 *
 * @param node - The node to animate
 * @param fromDirection - Direction to slide from: 'left', 'right', 'up', 'down'
 * @param duration - Animation duration
 */
export function slideIn(node: Node, fromDirection: Direction, duration = 1.2) {
  const pos = node.position();
  node.opacity(0);
  node.nextTo(node.view(), fromDirection, 200);
  return all(node.position(pos, duration), node.opacity(1, 0.8 * duration));
}

/**
 * Arrange nodes in a grid layout (like Manim's arrange_in_grid)
 * Always uses world-space coordinates regardless of node parent structure.
 * @param nodes - Array of nodes to arrange
 * @param rows - Number of rows in the grid (if 0, auto-calculate based on cols)
 * @param cols - Number of columns in the grid (if 0, auto-calculate based on rows)
 * @param gapX - Additional horizontal gap between elements (added to computed spacing)
 * @param gapY - Additional vertical gap between elements (added to computed spacing)
 * @param duration - Animation duration (0 for instant)
 * @param center - Center point of the grid in view coordinates (default: Vector2(0, 0) - screen center)
 */
export function arrangeInGrid(
  nodes: Node[],
  rows = 0,
  cols = 0,
  gapX = 20,
  gapY = 20,
  duration: number | undefined = undefined,
  center = new Vector2(0, 0),
) {
  if (nodes.length === 0) {
    return (function* () {})();
  }

  // Auto-calculate grid dimensions if not provided
  const nodeCount = nodes.length;
  if (rows === 0 && cols === 0) {
    // Default to roughly square grid
    cols = Math.ceil(Math.sqrt(nodeCount));
    rows = Math.ceil(nodeCount / cols);
  } else if (rows === 0) {
    rows = Math.ceil(nodeCount / cols);
  } else if (cols === 0) {
    cols = Math.ceil(nodeCount / rows);
  }

  // Calculate maximum widths for each column and heights for each row IN WORLD SPACE
  const colWidths: number[] = new Array(cols).fill(0);
  const rowHeights: number[] = new Array(rows).fill(0);

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node) continue;

    const row = Math.floor(i / cols);
    const col = i % cols;

    // Get node dimensions in world space (handles transforms and parent scaling)
    const { w: width, h: height } = node.worldBBox();

    // Update maximum dimensions for this column/row
    colWidths[col] = Math.max(colWidths[col], width);
    rowHeights[row] = Math.max(rowHeights[row], height);
  }

  // Calculate cumulative positions for each column and row
  const colPositions: number[] = [];
  const rowPositions: number[] = [];

  // Calculate column positions (center of each column)
  let currentX = 0;
  for (let col = 0; col < cols; col++) {
    colPositions[col] = currentX + colWidths[col] / 2;
    currentX += colWidths[col] + gapX;
  }

  // Calculate row positions (center of each row)
  let currentY = 0;
  for (let row = 0; row < rows; row++) {
    rowPositions[row] = currentY + rowHeights[row] / 2;
    currentY += rowHeights[row] + gapY;
  }

  // Calculate total grid dimensions and adjust for centering
  const totalWidth = currentX - gapX; // Remove last gap
  const totalHeight = currentY - gapY; // Remove last gap

  const offsetX = center.x - totalWidth / 2;
  const offsetY = center.y - totalHeight / 2;

  // Debug output
  const logger = useLogger();
  logger.info('=== arrangeInGrid Debug ===');
  logger.info(`Grid: ${rows}×${cols}, ${nodes.length} nodes`);
  logger.info(
    `Column widths (world): [${colWidths.map((w) => Math.round(w)).join(', ')}]`,
  );
  logger.info(
    `Row heights (world): [${rowHeights.map((h) => Math.round(h)).join(', ')}]`,
  );
  logger.info(`Total grid size: ${Math.round(totalWidth)}×${Math.round(totalHeight)}`);
  logger.info(`Requested center: (${center.x}, ${center.y})`);
  logger.info(`Grid offset: (${Math.round(offsetX)}, ${Math.round(offsetY)})`);
  logger.info(
    `Grid bounds: left=${Math.round(offsetX)}, right=${Math.round(offsetX + totalWidth)}, top=${Math.round(offsetY)}, bottom=${Math.round(offsetY + totalHeight)}`,
  );
  logger.info(
    `Column positions: [${colPositions.map((x) => Math.round(offsetX + x)).join(', ')}]`,
  );
  logger.info(
    `Row positions: [${rowPositions.map((y) => Math.round(offsetY + y)).join(', ')}]`,
  );
  logger.info('===========================');

  const animations = [];

  // Position each node in the grid
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];

    // Skip undefined nodes
    if (!node) {
      console.warn(`arrangeInGrid: Node at index ${i} is undefined, skipping`);
      continue;
    }

    const row = Math.floor(i / cols);
    const col = i % cols;

    const x = offsetX + colPositions[col];
    const y = offsetY + rowPositions[row];
    const position = new Vector2(x, y).add(node.view().position());

    // Debug individual node positioning with current absolute position
    const currentAbsPos = node.absolutePosition();
    const worldSize = node.worldBBox();
    logger.info(
      `Node ${i} (${row},${col}): size=${Math.round(worldSize.w)}×${Math.round(worldSize.h)}`,
    );
    logger.info(
      `  Current abs pos: (${Math.round(currentAbsPos.x)}, ${Math.round(currentAbsPos.y)})`,
    );
    logger.info(`  Target abs pos:  (${Math.round(x)}, ${Math.round(y)})`);
    logger.info(
      `  Movement: Δx=${Math.round(x - currentAbsPos.x)}, Δy=${Math.round(y - currentAbsPos.y)}`,
    );

    animations.push(node.absolutePosition(position, duration));
  }

  return all(...animations);
}
