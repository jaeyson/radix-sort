## Important Notes
- Useful instructions are in docs/instructions.md. The user updates this file often, read it often even if not prompted.

## Scene Refinement Techniques
- In scenes like floatFormatScene, use dynamic width and height calculations for rectangles based on content size
  - Example: `width={() => mainLayout().width() + 120}, height={() => mainLayout().height() + 80}`
  - This approach solves sizing issues by auto-binding rectangle dimensions to inner layout plus margin
  - Learned from comparisonSortFlexibility scene's implementation of dynamic sizing
- When positioning is complex, consider creating overlays that follow actual text positions instead of manual offset calculations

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

## Naming Conventions
- You should always use MyTxt, never Txt