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

## Naming Conventions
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