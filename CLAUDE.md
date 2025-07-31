## Important Notes
- Useful instructions are in docs/instructions.md. The user updates this file often, read it often even if not prompted.

## Scene Refinement Techniques
- In scenes like floatFormatScene, use dynamic width and height calculations for rectangles based on content size
  - Example: `width={() => mainLayout().width() + 120}, height={() => mainLayout().height() + 80}`
  - This approach solves sizing issues by auto-binding rectangle dimensions to inner layout plus margin
  - Learned from comparisonSortFlexibility scene's implementation of dynamic sizing
- When positioning is complex, consider creating overlays that follow actual text positions instead of manual offset calculations
- When scaling scenes, always recalculate Y positions to account for the scale factor
  - Example: If scene is scaled by 1.5x, divide Y offsets by the scaling factor to maintain intended positioning

## Utility Functions
- In utilities_moving.tsx we implement manim-like functions that you can use for positioning. Its often much better than use motion canvas directly
- Motion Canvas Positioning Utilities

  The utilities_moving.tsx module provides a comprehensive set of functions for positioning and animating nodes in Motion Canvas. All functions support both instant positioning
  (duration=0) and smooth animations (duration>0), and can work in either local coordinate space (relative to a container) or world coordinate space (absolute screen positioning). However, absolute screen positioning is always preferred unless stated otherwise.

  Core Positioning Functions

  moveTo(node, target, duration, opts) - Moves a node to a specific position or to another node's center. Use this for basic positioning when you know the exact coordinates or
  want to center one element on another.
  // Move box to coordinates (100, 50) instantly
  yield* moveTo(box, new Vector2(100, 50));

  // Move box 50 pixels right and 30 pixels down
  yield* shift(box, new Vector2(50, 30), 1.0);

  Edge and Corner Positioning

  toEdge(node, direction, gap, duration, opts) - Snaps a node to the edge of a container or screen while preserving the perpendicular coordinate. The gap creates space between the node's edge and the container edge. Use the optional position parameter (0-1) to override the perpendicular coordinate.
  // Move box to right edge with 20px gap, keep current Y position
  yield* toEdge(box, 'right', 20);

  // Animate to top edge over 1 second, position at 25% from left
  yield* toEdge(box, 'up', 50, 1.0, {position: 0.25});

  // Snap to screen's left edge (world mode)
  yield* toEdge(box, 'left', 10, 0, {container: null});

  toCorner(node, corner, gapX, gapY, duration, opts) - Positions a node at a corner with separate horizontal and vertical gaps. Corners are specified as 'UL' (upper-left), 'UR' (upper-right), 'DL' (down-left), 'DR' (down-right).
  // Move to upper-right corner with 30px gaps
  yield* toCorner(logo, 'UR', 30, 30);

  // Animate to bottom-left with different X/Y gaps
  yield* toCorner(watermark, 'DL', 50, 20, 2.0);

  Relative Positioning

  nextTo(node, target, direction, gap, duration, opts) - Places a node adjacent to another node with automatic center alignment on the perpendicular axis. Essential for creating
  layouts where elements need to be positioned relative to each other.

  // Animate title above the main content
  yield* nextTo(title, content, 'up', 40, 1.5);

  alignTo(node, target, direction, gap, duration, opts) - Aligns one edge of a node with the same edge of another node, useful when you want edges to line up rather than centering.
  // Align left edges of two elements
  yield* alignTo(sidebar, mainContent, 'left', 0);

  betweenY(node, upper, lower, duration, opts) - Positions a node vertically centered between two other nodes while preserving its X coordinate. Perfect for placing comparison symbols, arrows, or labels between elements.
  // Place comparison arrow between two numbers
  yield* betweenY(arrow, topNumber, bottomNumber);

  Advanced Features

  slideIn(node, targetPosition, fromDirection, duration, opts) - Animates a node sliding in from off-screen to a target position with fade-in effect. Great for introducing elements dramatically.
  // Slide title in from the left
  yield* slideIn(title, new Vector2(0, -200), 'left', 1.5);

  Coordinate Spaces and Options

  All functions accept an opts parameter to control coordinate space and behavior:
  - container: null - Use world/screen coordinates (absolute positioning)
  - container: myLayout - Use local coordinates relative to a container
  - gapMode: 'screen' - Interpret gaps as screen pixels (useful when zoomed)
  - viewForWorldEdges: myView - Override which view defines screen edges

  These utilities eliminate the need for manual coordinate calculations and provide consistent, predictable positioning behavior across different scenarios and coordinate systems.

## Screen Dimensions in Motion Canvas
- You can get screen dimensions dynamically using view or project settings
  - From view object:
    ```typescript
    const screenWidth = view.size().x;  // or view.width()
    const screenHeight = view.size().y; // or view.height()
    ```
  - From project settings:
    ```typescript
    import { useProjectSettings } from '@motion-canvas/core';
    const settings = useProjectSettings();
    const screenWidth = settings.size.x;
    const screenHeight = settings.size.y;
    ```
  - Most Motion Canvas projects use 1920x1080 by default
    - Center is at (0,0)
    - Coordinates range from -960 to 960 horizontally
    - Coordinates range from -540 to 540 vertically
  - Always prefer `view.size()` over hardcoded numbers for dynamic positioning
    - Example: `sciBox().position.y(-view.size().y / 6, 0.6)` calculates upper third dynamically
    - This approach works regardless of screen resolution

## Code Development Best Practices
- Whenever you do complicated change or write substantial new code, you should check that it compiles
- There should be as few "magic" numbers inside the code as possible -- Ideally, all important numbers are defined as constants at the top of the file
- The code should be structured - You should create new classes whenever the same code might be used in the future

## Custom classes in utilities_text.mdx
- You should always use MyTxt, never Txt
- You should always use MyLatex, never Latex

## IEEE 754 Color Scheme
- Use the global `IEEE754_COLORS` constant from `utilities_bit32.tsx` for consistent IEEE 754 bit representation colors:
  - **Sign bit**: Green (`IEEE754_COLORS.sign`)
  - **Exponent bits**: Magenta (`IEEE754_COLORS.exponent`)
  - **Mantissa bits**: Yellow (`IEEE754_COLORS.mantissa`)
  - This ensures consistent colors across all scenes and components

## Transforms and Positioning
- Prefer world/local transforms when connecting distant nodes. It prevents misalignment when the camera scales.

## Code Refinement and Readability
- When updating complex scenes like floatFormatScene, prioritize code succinctness and readability
  - Use array operations and functional programming techniques to reduce code complexity
  - Example: Replace repetitive opacity animations with a concise map operation
    ```typescript
    const elementsToHide = [
      sciBox(), signHighlight(), mantissaHi(), exponentHi(),
      duplicateSignBox(), duplicateExponentBox(), duplicateMantissaBox(),
      biasedFormatText(), exponentArrow(), mantissaArrow()
    ];
    yield* all(...elementsToHide.map(el => el.opacity(0, TIMING.MEDIUM)));
    ```
  - This approach reduces code duplication and makes the intention clearer
  - Use consistent timing constants like `TIMING.MEDIUM` and `TIMING.SLOW` instead of hardcoded values

## Positioning Techniques
- nextTo always centers the element in the other coordinate.

## Bugs and Limitations
- `alignTo` does not have option center, this is bug:  `alignTo(mantissaLabel(), mantissaHi(), 'center', 0, 0);`

## Logging Syntax
- Logging works using the `useLogger()` hook
  - Example:
    ```typescript
    const logger = useLogger();
    logger.info('=== Float Format Scene 2 Starting ===');
    ```
  - Do not use console.log. You are doing this error often, please keep this in mind!!

## Node Sizing and Bounding Box Techniques

Not all `Node`s expose `width()` and `height()` methods — especially when layout is disabled (`layout={false}`), like in `Rect`, `Line`, `Txt`, etc.

* `cacheBBox()` gives the **rendered** bounding box after transforms (without triggering reflows).
* This allows you to compute "what's the size of this thing in its own local coordinates".

If you're sure you're only dealing with `Layout`s with known `width()` and `height()`, you could skip `cacheBBox()` — but for general utilities like `edgesInRef`, it's the right call, and it never hurts to use it.
