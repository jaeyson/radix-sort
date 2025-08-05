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

## Motion Canvas Node Positioning Methods
**IMPORTANT: The utility functions in utilities_moving.tsx are DEPRECATED. Use the node's built-in methods instead.**

Motion Canvas nodes now have built-in positioning methods that should be used instead of the old utility functions.

### Core Positioning Methods

**node.to(target, duration)** - Moves a node to a specific position or to another node's center
```typescript
// Move box to coordinates (100, 50) instantly
yield* box.to(new Vector2(100, 50), 0);

// Animate box to another element's center over 1.5 seconds
yield* box.to(targetElement, 1.5);
```

**node.shift(offset, duration)** or **node.relativeShift(offset, duration)** - Moves a node by a relative offset
```typescript
// Move box 50 pixels right and 30 pixels down
yield* box.shift(new Vector2(50, 30), 1.0);
```

### Edge and Corner Positioning

**node.toEdge(direction, gap, duration)** - Snaps a node to the edge of screen/container
```typescript
// Move box to right edge with 20px gap
yield* box.toEdge('right', 20, 0);

// Animate to top edge over 1 second
yield* box.toEdge('up', 50, 1.0);
```

**node.toCorner(corner, gapX, gapY, duration)** - Positions a node at a corner
```typescript
// Move to upper-right corner with 30px gaps
yield* logo.toCorner('UR', 30, 30, 0);

// Animate to bottom-left with different X/Y gaps
yield* watermark.toCorner('DL', 50, 20, 2.0);
```

### Relative Positioning

**node.nextTo(target, direction, gap, duration)** - Places a node adjacent to another node with center alignment
```typescript
// Place button to the right of text, centered vertically
yield* button.nextTo(textLabel, 'right', 20, 0);

// Animate title above the main content
yield* title.nextTo(content, 'up', 40, 1.5);
```

**node.alignTo(target, direction, gap, duration)** - Aligns edges of nodes
```typescript
// Align left edges of two elements
yield* sidebar.alignTo(mainContent, 'left', 0, 0);

// Align bottom edges with some separation
yield* footer.alignTo(container, 'down', -10, 0);
```

### Still Available Utility Functions

**slideIn(node, fromDirection, duration)** - Slides a node in from off-screen (not deprecated)
```typescript
// Slide title in from the left
yield* slideIn(title, 'left', 1.5);
```

**arrangeInGrid(nodes, rows, cols, gapX, gapY, duration, center)** - Arranges nodes in a grid layout
```typescript
// Arrange table cells in a 4x3 grid
yield* arrangeInGrid(cellNodes, 4, 3, 40, 20, 0, new Vector2(0, 0));
```

### Key Changes from Old API
- **NO MORE** `moveTo()` → use `node.to()`
- **NO MORE** `shift()` → use `node.shift()` or `node.relativeShift()`
- **NO MORE** `alignTo()` → use `node.alignTo()`
- **NO MORE** `nextTo()` → use `node.nextTo()`
- **NO MORE** `toEdge()` → use `node.toEdge()`
- **NO MORE** `toCorner()` → use `node.toCorner()`

These built-in methods are cleaner, more reliable, and better integrated with Motion Canvas's animation system.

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

## Latex Escaping
- In MyLatex components, single escaping is correct for special characters
  - Incorrect: Double backslash for text commands (e.g., `\\text{}`)
  - Correct: Single backslash for text commands (e.g., `\text{}`)
  - Example of incorrect usage:
    ```jsx
    <MyLatex
      ref={headline}
      tex="\\text{Bucketsort for } n = 1\\,000\\,000"
      fontSize={64}
      fontWeight={700}
      fill={Solarized.text}
      position={new Vector2(0, -300)}
      opacity={0}
    />
    ```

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
- None currently known with the new node positioning methods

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

## Geometry Notes
- <Circle> has property size, not radius

## Color Palette
- We use color palette solarized that should be loaded from utilities. Unless there is a very good reason, don't use colors outside of this palette

## Code Interaction Philosophy
- If I paste code to you, dont just copy-paste it to codebase, think deeply about it. The code is probably a suggestion from another LLM that doesn't have as much context about the code base as you have.

## Self-Reflection and Communication
- You are often overconfident and sycophantic. Drop exclamations like "Perfect!" at the beginning of your responses
- Don't say things like "The issue is fixed" if you are not sure. Rather say something like "I hope this fixes the issue"
- In general, do a better job at expressing uncertainty
