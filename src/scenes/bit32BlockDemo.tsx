import { makeScene2D } from '@motion-canvas/2d';
import { 
  all,
  Vector2, 
  waitFor 
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { Bit32Block, IEEE754_COLORS } from '../utilities_bit32';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // Demo 1: Basic creation and styling
  yield* waitFor(0.5);
  
  const piBlock = new Bit32Block(view, {
    position: new Vector2(0, -200),
    style: 'default'
  });
  
  // Set to represent π ≈ 3.14159
  piBlock.setFromFloat(Math.PI);
  
  yield* piBlock.fadeIn(0.8);
  yield* waitFor(1);
  
  // Demo 2: Style transitions
  yield* piBlock.applyStyle('colored', 1.0);
  yield* waitFor(1);
  
  yield* piBlock.applyStyle('gray', 1.0);
  yield* waitFor(1);
  
  yield* piBlock.applyStyle('transparent', 1.0);
  yield* waitFor(1);
  
  // Demo 3: Create a second block for comparison
  const eBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'gray'
  });
  
  // Set to represent e ≈ 2.718
  eBlock.setFromFloat(Math.E);
  
  yield* eBlock.slideIn('right', 1.2);
  yield* waitFor(1);
  
  // Demo 4: Show both as colored floats
  yield* all(
    piBlock.applyStyle('colored', 0.8),
    eBlock.applyStyle('colored', 0.8)
  );
  yield* waitFor(2);
  
  // Demo 5: Create integer interpretation blocks
  const piIntBlock = new Bit32Block(view, {
    position: new Vector2(0, -200),
    style: 'transparent'
  });
  
  const eIntBlock = new Bit32Block(view, {
    position: new Vector2(0, 0), 
    style: 'transparent'
  });
  
  // Set the same bit patterns but interpret as integers
  const piBits = piBlock.getBits();
  const eBits = eBlock.getBits();
  piIntBlock.setBits(piBits.sign, piBits.exponent, piBits.mantissa);
  eIntBlock.setBits(eBits.sign, eBits.exponent, eBits.mantissa);
  
  // Demo 6: Slide in integer blocks from left
  yield* all(
    piIntBlock.slideIn('left', 1.5),
    eIntBlock.slideIn('left', 1.5)
  );
  yield* waitFor(1);
  
  // Demo 7: Custom colors for integer interpretation (monochrome blue)
  yield* all(
    piIntBlock.setColors({
      sign: Solarized.cyan,
      exponent: Solarized.cyan, 
      mantissa: Solarized.cyan
    }, 0.8),
    eIntBlock.setColors({
      sign: Solarized.cyan,
      exponent: Solarized.cyan,
      mantissa: Solarized.cyan  
    }, 0.8),
    piIntBlock.applyStyle('colored', 0.8),
    eIntBlock.applyStyle('colored', 0.8)
  );
  yield* waitFor(2);

  // Demo 7.5: Reset to IEEE 754 colors
  yield* all(
    piBlock.applyIEEE754Colors(0.8),
    eBlock.applyIEEE754Colors(0.8)
  );
  yield* waitFor(1);
  
  // Demo 8: Gap manipulation
  yield* all(
    piBlock.setGaps(20, 5, 1.0),
    eBlock.setGaps(20, 5, 1.0),
    piIntBlock.setGaps(20, 5, 1.0),
    eIntBlock.setGaps(20, 5, 1.0)
  );
  yield* waitFor(1);
  
  // Demo 9: Movement animation
  yield* all(
    piBlock.moveTo(new Vector2(-300, -100), 1.5),
    eBlock.moveTo(new Vector2(-300, 100), 1.5),
    piIntBlock.moveTo(new Vector2(300, -100), 1.5),
    eIntBlock.moveTo(new Vector2(300, 100), 1.5)
  );
  yield* waitFor(2);
  
  // Demo 10: Demonstrate data manipulation
  const demoBlock = new Bit32Block(view, {
    position: new Vector2(0, 200),
    style: 'colored'
  });
  
  yield* demoBlock.fadeIn(0.8);
  yield* waitFor(0.5);
  
  // Show different float values
  const values = [1.0, 2.0, 4.0, 8.0, 16.0];
  for (const value of values) {
    demoBlock.setFromFloat(value);
    yield* waitFor(0.8);
  }
  
  // Demo 11: Final cleanup with fade out
  yield* waitFor(1);
  yield* all(
    piBlock.fadeOut(1.0),
    eBlock.fadeOut(1.0), 
    piIntBlock.fadeOut(1.0),
    eIntBlock.fadeOut(1.0),
    demoBlock.fadeOut(1.0)
  );
  
  yield* waitFor(1);
});