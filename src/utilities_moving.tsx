import { Layout, Node, useScene2D, View2D } from '@motion-canvas/2d';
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
export function slideIn(node: Node, fromDirection: Direction, duration = 1) {
  const pos = node.position();
  node.opacity(0);
  node.nextTo(node.view(), fromDirection, 200);
  return all(node.position(pos, duration), node.opacity(1, 0.8 * duration));
}

type HorizontalAlignment = 'left' | 'center' | 'right';
type VerticalAlignment = 'top' | 'center' | 'bottom';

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
 * @param horizontalAlignment - Alignment for each column ('left', 'center', 'right')
 * @param verticalAlignment - Alignment for each row ('top', 'center', 'bottom')
 */
export function arrangeInGrid(
  nodes: Node[],
  rows = 0,
  cols = 0,
  gapX = 20,
  gapY = 20,
  duration?: number,
  center = new Vector2(0, 0),
  horizontalAlignment: HorizontalAlignment | HorizontalAlignment[] = 'center',
  verticalAlignment: VerticalAlignment | VerticalAlignment[] = 'center',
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

  // Validate and normalize alignment parameters
  const validateAlignment = (
    alignment:
      | HorizontalAlignment
      | VerticalAlignment
      | (HorizontalAlignment | VerticalAlignment)[],
    expectedLength: number,
    type: 'horizontal' | 'vertical',
  ): (HorizontalAlignment | VerticalAlignment)[] => {
    if (typeof alignment === 'string') {
      return new Array(expectedLength).fill(alignment);
    }

    if (!Array.isArray(alignment)) {
      throw new Error(`${type}Alignment must be a string or array of strings`);
    }

    if (alignment.length !== expectedLength) {
      throw new Error(
        `${type}Alignment array length (${alignment.length}) must match ${type === 'horizontal' ? 'columns' : 'rows'} count (${expectedLength})`,
      );
    }

    return alignment;
  };

  const horizontalAlignments = validateAlignment(
    horizontalAlignment,
    cols,
    'horizontal',
  ) as HorizontalAlignment[];
  const verticalAlignments = validateAlignment(
    verticalAlignment,
    rows,
    'vertical',
  ) as VerticalAlignment[];

  // Calculate maximum widths for each column and heights for each row IN WORLD SPACE
  const colWidths: number[] = new Array(cols).fill(0);
  const rowHeights: number[] = new Array(rows).fill(0);

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node) continue;

    const row = Math.floor(i / cols);
    const col = i % cols;

    // Get node dimensions in world space (handles transforms and parent scaling)
    const { w: width, h: height } = node.viewBBox();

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

    // Get node dimensions for alignment calculations
    const { w: width, h: height } = node.viewBBox();

    // Calculate column left edge
    let colLeft = 0;
    for (let c = 0; c < col; c++) {
      colLeft += colWidths[c] + gapX;
    }

    // Calculate row top edge
    let rowTop = 0;
    for (let r = 0; r < row; r++) {
      rowTop += rowHeights[r] + gapY;
    }

    // Apply horizontal alignment within the column
    const hAlign = horizontalAlignments[col];
    let x: number;
    switch (hAlign) {
      case 'left':
        x = offsetX + colLeft + width / 2;
        break;
      case 'right':
        x = offsetX + colLeft + colWidths[col] - width / 2;
        break;
      default: // 'center'
        x = offsetX + colPositions[col];
        break;
    }

    // Apply vertical alignment within the row
    const vAlign = verticalAlignments[row];
    let y: number;
    switch (vAlign) {
      case 'top':
        y = offsetY + rowTop + height / 2;
        break;
      case 'bottom':
        y = offsetY + rowTop + rowHeights[row] - height / 2;
        break;
      default: // 'center'
        y = offsetY + rowPositions[row];
        break;
    }

    const position = new Vector2(x, y);

    animations.push(node.viewPosition(position, duration));
  }

  return all(...animations);
}
