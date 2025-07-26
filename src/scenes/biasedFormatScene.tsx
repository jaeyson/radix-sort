import { Layout, makeScene2D, Rect, Node } from '@motion-canvas/2d';
import {
  all,
  createRef,
  linear,
  waitFor,
  easeInOutCubic,
  Vector2,
  tween,
  sequence,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // ─────────────────────────────────────────────────────────
  // Constants & Configuration
  // ─────────────────────────────────────────────────────────
  
  // Layout parameters
  const SCREEN_WIDTH = view.size().x;
  const SCREEN_HEIGHT = view.size().y;
  const EXPONENT_Y = 0; // Vertical center for exponent values
  const BIT_STRING_Y = 150; // Below exponents
  const SPACING_X = SCREEN_WIDTH / 17; // 16 positions plus margins
  const START_X = -SCREEN_WIDTH / 2 + SPACING_X; // Starting X position
  
  // Visual parameters
  const FONT_SIZE_EXPONENT = 36;
  const FONT_SIZE_BITS = 32;
  const BIT_STRING_ROTATION_ANGLE = 30; // Degrees - configurable parameter for bit string rotation
  
  // Color scheme
  const EXPONENT_COLOR = Solarized.blue;
  const BIT_STRING_COLOR = Solarized.cyan;
  const HIGHLIGHT_COLOR = Solarized.yellow;
  
  // Animation parameters
  const ROTATION_DURATION = 1.0; // Duration for one cyclical move
  const PAUSE_DURATION = 0.5; // Pause between moves
  const INITIAL_DELAY = 0.1; // Delay between individual number appearances
  
  // Highlight parameters
  const HIGHLIGHT_RADIUS = 8;
  const HIGHLIGHT_PADDING = 12;
  
  // ─────────────────────────────────────────────────────────
  // Data Setup
  // ─────────────────────────────────────────────────────────
  
  // 16 exponent values: -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8
  const exponentValues = Array.from({ length: 16 }, (_, i) => i - 7);
  
  // 16 bit strings: initially positioned so 0000 is below 0
  // Standard representation: 0000 below 0, 0001 below 1, etc.
  const bitStrings = Array.from({ length: 16 }, (_, i) => 
    i.toString(2).padStart(4, '0') // 0000, 0001, 0010, ... 1111 in sequence
  );
  
  // Rearrange so 0000 is at position 7 (below exponent value 0)
  // We need to rotate the array so that 0000 (index 0) moves to position 7
  const rotatedBitStrings = [...bitStrings.slice(7), ...bitStrings.slice(0, 7)];
  
  // Find index of "0000" for highlighting in the rotated array
  const zeroStringIndex = rotatedBitStrings.findIndex(str => str === '0000');
  
  // ─────────────────────────────────────────────────────────
  // Create Visual Elements
  // ─────────────────────────────────────────────────────────
  
  // Container for all elements
  const mainContainer = createRef<Node>();
  view.add(<Node ref={mainContainer} />);
  
  // Add title and description
  const titleRef = createRef<MyTxt>();
  const subtitleRef = createRef<MyTxt>();
  const representationTypeRef = createRef<MyTxt>();
  
  mainContainer().add(
    <MyTxt
      ref={titleRef}
      text="IEEE 754 Exponent Bias Representation"
      fontSize={48}
      fill={Solarized.text}
      x={0}
      y={-300}
      opacity={0}
    />
  );
  
  mainContainer().add(
    <MyTxt
      ref={subtitleRef}
      text="4-bit Exponent Values: Biased (-7 to +8) ↔ Binary (0000 to 1111)"
      fontSize={28}
      fill={Solarized.base01}
      x={0}
      y={-250}
      opacity={0}
    />
  );
  
  mainContainer().add(
    <MyTxt
      ref={representationTypeRef}
      text="Standard representation"
      fontSize={36}
      fill={Solarized.green}
      x={0}
      y={-180}
      opacity={0}
    />
  );
  
  // Create exponent number displays
  const exponentRefs: Array<() => MyTxt> = [];
  exponentValues.forEach((value, index) => {
    const ref = createRef<MyTxt>();
    exponentRefs.push(ref);
    
    mainContainer().add(
      <MyTxt
        ref={ref}
        text={value.toString()}
        fontSize={FONT_SIZE_EXPONENT}
        fill={EXPONENT_COLOR}
        x={START_X + index * SPACING_X}
        y={EXPONENT_Y}
      />
    );
  });
  
  // Create bit string displays with rotation
  const bitStringRefs: Array<() => MyTxt> = [];
  rotatedBitStrings.forEach((bitString, index) => {
    const ref = createRef<MyTxt>();
    bitStringRefs.push(ref);
    
    mainContainer().add(
      <MyTxt
        ref={ref}
        text={bitString}
        fontSize={FONT_SIZE_BITS}
        fill={BIT_STRING_COLOR}
        x={START_X + index * SPACING_X}
        y={BIT_STRING_Y}
        rotation={BIT_STRING_ROTATION_ANGLE}
        opacity={0}
      />
    );
  });
  
  // Create highlight rectangle for 0000 string
  const highlightRect = createRef<Rect>();
  mainContainer().add(
    <Rect
      ref={highlightRect}
      width={() => bitStringRefs[zeroStringIndex]().width() + HIGHLIGHT_PADDING}
      height={() => bitStringRefs[zeroStringIndex]().height() + HIGHLIGHT_PADDING}
      radius={HIGHLIGHT_RADIUS}
      fill={HIGHLIGHT_COLOR}
      position={() => bitStringRefs[zeroStringIndex]().position()}
      rotation={BIT_STRING_ROTATION_ANGLE}
      opacity={0}
    />
  );
  
  // ─────────────────────────────────────────────────────────
  // Cyclical Rotation Functions
  // ─────────────────────────────────────────────────────────
  
  /**
   * Performs cyclical rotation by specified number of positions
   * @param clockwise - true for clockwise, false for counterclockwise
   * @param positions - number of positions to shift (default 1)
   * @param duration - animation duration
   */
  function* cyclicalRotate(clockwise: boolean = true, positions: number = 1, duration: number = ROTATION_DURATION) {
    const direction = clockwise ? 1 : -1;
    
    // Calculate off-screen positions with extra distance for wrapping elements
    const leftOffScreen = START_X - SPACING_X * 2;
    const rightOffScreen = START_X + (16 + 1) * SPACING_X;
    
    if (clockwise) {
      // Move all bit strings to the left by 'positions' steps
      
      // Get the elements that will wrap around (rightmost 'positions' elements)
      const wrappingElements = bitStringRefs.slice(-positions);
      const remainingElements = bitStringRefs.slice(0, -positions);
      
      // First, move wrapping elements off-screen to the left (spread them out)
      yield* all(
        ...wrappingElements.map((ref, index) => 
          ref().x(leftOffScreen - index * SPACING_X, 0) // Spread them out off-screen
        )
      );
      
      // Animate all elements moving to their new positions
      yield* all(
        // Remaining elements move left by 'positions' slots
        ...remainingElements.map((ref, index) => 
          ref().x(START_X + index * SPACING_X, duration, easeInOutCubic)
        ),
        // Wrapping elements move from left off-screen to the end
        ...wrappingElements.map((ref, index) => 
          ref().x(START_X + (remainingElements.length + index) * SPACING_X, duration, easeInOutCubic)
        )
      );
      
      // Update the refs array to reflect new positions
      for (let i = 0; i < positions; i++) {
        const temp = bitStringRefs.pop()!;
        bitStringRefs.unshift(temp);
      }
      
    } else {
      // Move all bit strings to the right by 'positions' steps
      
      // Get the elements that will wrap around (leftmost 'positions' elements)
      const wrappingElements = bitStringRefs.slice(0, positions);
      const remainingElements = bitStringRefs.slice(positions);
      
      // First, move wrapping elements off-screen to the right (spread them out)
      yield* all(
        ...wrappingElements.map((ref, index) => 
          ref().x(rightOffScreen + index * SPACING_X, 0) // Spread them out off-screen
        )
      );
      
      // Animate all elements moving to their new positions
      yield* all(
        // Remaining elements move right by 'positions' slots
        ...remainingElements.map((ref, index) => 
          ref().x(START_X + (index + positions) * SPACING_X, duration, easeInOutCubic)
        ),
        // Wrapping elements move from right off-screen to the beginning
        ...wrappingElements.map((ref, index) => 
          ref().x(START_X + index * SPACING_X, duration, easeInOutCubic)
        )
      );
      
      // Update the refs array to reflect new positions
      for (let i = 0; i < positions; i++) {
        const temp = bitStringRefs.shift()!;
        bitStringRefs.push(temp);
      }
    }
  }
  
  // ─────────────────────────────────────────────────────────
  // Animation Sequence
  // ─────────────────────────────────────────────────────────
  
  // Initial display - fade in title first
  yield* titleRef().opacity(1, 1.0);
  yield* waitFor(0.5);
  yield* subtitleRef().opacity(1, 1.0);
  yield* waitFor(1.0);
  
  // Fade in exponent numbers with small delays, one after each other
  yield* sequence(
    INITIAL_DELAY,
    ...exponentRefs.map(ref => ref().opacity(1, 0.3))
  );
  
  yield* waitFor(1.0);
  
  // Fade in bit strings with small delays
  yield* sequence(
    INITIAL_DELAY,
    ...bitStringRefs.map(ref => ref().opacity(1, 0.3))
  );
  
  yield* waitFor(0.5);
  
  // Now show "Standard representation" heading
  yield* representationTypeRef().opacity(1, 1.0);
  
  // Show highlight around 0000 string
  yield* highlightRect().opacity(0.3, 0.5);
  
  yield* waitFor(2);
  
  // Change to "Biased representation"
  yield* representationTypeRef().text("Biased representation", 0.5);
  yield* representationTypeRef().fill(Solarized.red, 0.5);
  
  yield* waitFor(1);
  
  // Rotate 0000 left 7 times to position it below -7
  yield* cyclicalRotate(true, 7, 2.0); // clockwise, 7 positions, 2 seconds duration
  
  yield* waitFor(2);
  
  // Demonstrate a few more shifts
  for (let i = 0; i < 3; i++) {
    yield* cyclicalRotate(true, 1, ROTATION_DURATION);
    yield* waitFor(PAUSE_DURATION);
  }
  
  yield* waitFor(2);
  
  // Fade out
  yield* all(
    titleRef().opacity(0, 1.0),
    subtitleRef().opacity(0, 1.0),
    representationTypeRef().opacity(0, 1.0),
    highlightRect().opacity(0, 1.0),
    ...exponentRefs.map(ref => ref().opacity(0, 1.0)),
    ...bitStringRefs.map(ref => ref().opacity(0, 1.0))
  );
});