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
  const FONT_SIZE_EXPONENT = 48; // Made larger as requested
  const FONT_SIZE_BITS = 40; // Made larger as requested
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
  
  // 32 bit strings: first 16 are the main sequence, next 16 are duplicates for cyclical shifting
  // Standard representation: 0000 below 0, 0001 below 1, etc.
  const bitStrings = Array.from({ length: 16 }, (_, i) => 
    i.toString(2).padStart(4, '0') // 0000, 0001, 0010, ... 1111 in sequence
  );
  
  // Rotate RIGHT by 7 so that "0000" aligns under exponent value 0 (index 7)
  const rotateRightBy = 7;
  const rotatedBitStrings = [
    ...bitStrings.slice(bitStrings.length - rotateRightBy),
    ...bitStrings.slice(0, bitStrings.length - rotateRightBy),
  ];
  
  // Create 32 bit strings: 16 visible + 16 duplicates to the right
  const allBitStrings = [
    ...rotatedBitStrings,     // visible set (indices 0‒15)
    ...rotatedBitStrings,     // duplicate set (indices 16‒31)
  ];
  
  // Find index of "0000" for highlighting in the rotated array
  const zeroStringIndex = rotatedBitStrings.findIndex(str => str === '0000');
  
  // ─────────────────────────────────────────────────────────
  // Create Visual Elements
  // ─────────────────────────────────────────────────────────
  
  // Container for all elements
  const mainContainer = createRef<Node>();
  view.add(<Node ref={mainContainer} />);
  
  // Add representation type text (no initial title/subtitle with IEEE)
  const representationTypeRef = createRef<MyTxt>();
  
  mainContainer().add(
    <MyTxt
      ref={representationTypeRef}
      text="Standard representation"
      fontSize={72} // enlarged header font size
      fill={Solarized.green}
      x={0}
      y={-220}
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
        opacity={0} // start invisible so we can fade in one-after-another
      />
    );
  });
  
  // Create bit string displays with rotation - now 32 strings total
  const bitStringRefs: Array<() => MyTxt> = [];
  allBitStrings.forEach((bitString, index) => {
    const ref = createRef<MyTxt>();
    bitStringRefs.push(ref);
    
    // Position: first 16 are visible, next 16 are off-screen to the right
    const xPosition = START_X + index * SPACING_X;
    
    mainContainer().add(
      <MyTxt
        ref={ref}
        text={bitString}
        fontSize={FONT_SIZE_BITS}
        fill={BIT_STRING_COLOR}
        x={xPosition}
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
   * Performs cyclical shift by moving all 32 bit strings left by specified positions
   * @param positions - number of positions to shift left (default 1)
   * @param duration - animation duration
   */
  function* cyclicalShift(positions: number = 1, duration: number = ROTATION_DURATION) {
    // Move all 32 bit strings left by positions * SPACING_X
    const shiftDistance = -positions * SPACING_X;
    
    yield* all(
      ...bitStringRefs.map(ref => 
        ref().x(ref().x() + shiftDistance, duration, easeInOutCubic)
      )
    );
  }
  
  // ─────────────────────────────────────────────────────────
  // Animation Sequence
  // ─────────────────────────────────────────────────────────
  
  // Fade in exponent numbers with small delays, one after each other (no heading at first)
  yield* sequence(
    INITIAL_DELAY,
    ...exponentRefs.map(ref => ref().opacity(1, 0.3))
  );
  
  yield* waitFor(1.0);
  
  // Fade in only the first 16 visible bit strings. The duplicate set stays hidden for now.
  yield* sequence(
    INITIAL_DELAY,
    ...bitStringRefs.slice(0, 16).map(ref => ref().opacity(1, 0.3))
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

  // ─────────────────────────────────────────────────────────
  // Reveal duplicate set just before shift
  // ─────────────────────────────────────────────────────────
  yield* all(
    ...bitStringRefs.slice(16, 32).map(ref => ref().opacity(1, 0.1))
  );

  // Shift 0000 left 7 times to position it below -7
  yield* cyclicalShift(7, 2.0); // 7 positions left, 2 seconds duration

  // ─────────────────────────────────────────────────────────
  // Hide any bit strings now sitting to the left of 0000
  // ─────────────────────────────────────────────────────────
  const zeroX = bitStringRefs[zeroStringIndex]().x();
  // After the 7-step shift, 1111 sits 15 positions to the right of 0000
  const onesX = zeroX + 15 * SPACING_X;

  yield* all(
    ...bitStringRefs
      .filter(ref => {
        const x = ref().x();
        return x < zeroX - SPACING_X / 2 || x > onesX + SPACING_X / 2;
      })
      .map(ref => ref().opacity(0, 0.1))
  );
  
  yield* waitFor(2);
  
  // Fade out
  yield* all(
    representationTypeRef().opacity(0, 1.0),
    highlightRect().opacity(0, 1.0),
    ...exponentRefs.map(ref => ref().opacity(0, 1.0)),
    ...bitStringRefs.map(ref => ref().opacity(0, 1.0))
  );
});