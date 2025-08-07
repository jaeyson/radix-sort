import { Layout, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeInOutCubic,
  linear,
  sequence,
  tween,
  useLogger,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { FONT_SIZES, indicate, Solarized } from '../utilities';
import { EXAMPLE_1_BITS } from '../utilities_8bitFloat';
import { playRandomClickSound, playSuckSound } from '../utilities_audio';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  const logger = useLogger();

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
  const FONT_SIZE_EXPONENT = FONT_SIZES.MEDIUM; // Made larger as requested
  const FONT_SIZE_BITS = FONT_SIZES.MEDIUM; // Made larger as requested
  const BIT_STRING_ROTATION_ANGLE = 45; // Degrees - configurable parameter for bit string rotation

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
  const bitStrings = Array.from(
    { length: 16 },
    (_, i) => i.toString(2).padStart(4, '0'), // 0000, 0001, 0010, ... 1111 in sequence
  );

  // Rotate RIGHT by 7 so that "0000" aligns under exponent value 0 (index 7)
  const rotateRightBy = 7;
  const rotatedBitStrings = [
    ...bitStrings.slice(bitStrings.length - rotateRightBy),
    ...bitStrings.slice(0, bitStrings.length - rotateRightBy),
  ];

  // Create 32 bit strings: 16 visible + 16 duplicates to the right
  const allBitStrings = [
    ...rotatedBitStrings, // visible set (indices 0‒15)
    ...rotatedBitStrings, // duplicate set (indices 16‒31)
  ];

  // Find index of "0000" for highlighting in the rotated array
  const zeroStringIndex = rotatedBitStrings.findIndex((str) => str === '0000');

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
      fontSize={FONT_SIZES.EXTRA_LARGE}
      fill={Solarized.text}
      x={0}
      y={-220}
      opacity={0}
    />,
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
      />,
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
      />,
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
    />,
  );

  // Create highlight rectangles for current example's exponent and its bit string
  const highlightExampleExponentRect = createRef<Rect>();
  const highlightExampleBitStringRect = createRef<Rect>();

  // Extract exponent from current example (automatically synced with floatFormatScene)
  const exampleBits = EXAMPLE_1_BITS; // Current example from utilities_8bitFloat
  const exponentBits = exampleBits.substring(1, 5); // Extract bits 1-4 (0100)
  const exponentValue = parseInt(exponentBits, 2); // Convert to decimal (4)
  const bias = 7;
  const actualExponent = exponentValue - bias; // 4 - 7 = -3

  // Debug outputs
  logger.info('=== Biased Format Scene Debug ===');
  logger.info(`Example bits: ${exampleBits}`);
  logger.info(`Exponent bits: ${exponentBits}`);
  logger.info(`Exponent value: ${exponentValue}`);
  logger.info(`Actual exponent (after bias): ${actualExponent}`);

  // Find index of the actual exponent in exponent values
  const exampleExponentIndex = exponentValues.findIndex(
    (val) => val === actualExponent,
  );
  logger.info(`Example exponent index: ${exampleExponentIndex}`);

  // Debug the bit strings
  logger.info(`Original bitStrings: ${bitStrings.join(', ')}`);
  logger.info(`Rotated bitStrings: ${rotatedBitStrings.join(', ')}`);

  // After the 7-position left shift, bit strings move but exponents stay in place
  // We need to find where the corresponding bit string ends up after the shift
  // First, find where "0100" is in the rotated array
  const targetBitString = exponentBits; // "0100"
  const rotatedIndex = rotatedBitStrings.findIndex((str) => str === targetBitString);
  logger.info(`Target bit string: ${targetBitString}`);
  logger.info(`Rotated index of target: ${rotatedIndex}`);

  // After shifting left by 7, the bit string at rotatedIndex is now visible under -3
  const shiftedBitStringIndex = rotatedIndex;
  logger.info(`Shifted bit string index: ${shiftedBitStringIndex}`);
  logger.info(`Bit string at shifted index: ${allBitStrings[shiftedBitStringIndex]}`);

  mainContainer().add(
    <Rect
      ref={highlightExampleExponentRect}
      width={() => exponentRefs[exampleExponentIndex]().width() + HIGHLIGHT_PADDING}
      height={() => exponentRefs[exampleExponentIndex]().height() + HIGHLIGHT_PADDING}
      radius={HIGHLIGHT_RADIUS}
      fill={HIGHLIGHT_COLOR}
      position={() => exponentRefs[exampleExponentIndex]().position()}
      opacity={0}
    />,
  );

  // Create the bit string highlight rect but don't add it yet - will add after shift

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
      ...bitStringRefs.map((ref) =>
        ref().x(ref().x() + shiftDistance, duration, easeInOutCubic),
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // Animation Sequence
  // ─────────────────────────────────────────────────────────

  // 1. Write all numbers first
  for (let i = 0; i < exponentRefs.length; i++) {
    playRandomClickSound(INITIAL_DELAY * i);
  }
  yield* sequence(INITIAL_DELAY, ...exponentRefs.map((ref) => ref().opacity(1, 0.3)));

  yield* waitFor(1.0);

  // 2. Show "Standard representation" headline
  yield* representationTypeRef().opacity(1, 1.0);

  yield* waitFor(0.5);

  // 3. Indicate 0 and write "0000" below it
  const zeroIndex = exponentValues.findIndex((val) => val === 0);
  playRandomClickSound(0);
  yield* all(
    indicate(exponentRefs[zeroIndex]()),
    bitStringRefs[zeroIndex]().opacity(1, 0.3),
  );

  yield* waitFor(0.5);

  // 4. Indicate 1 and write "0001" below it
  const oneIndex = exponentValues.findIndex((val) => val === 1);
  playRandomClickSound(0);
  yield* all(
    indicate(exponentRefs[oneIndex]()),
    bitStringRefs[oneIndex]().opacity(1, 0.3),
  );

  yield* waitFor(0.5);

  // 5. In quick succession, indicate + write the rest in binary order (2,3,4,5,6,7,8,-7,-6,-5,-4,-3,-2,-1)
  const binaryOrder = [2, 3, 4, 5, 6, 7, 8, -7, -6, -5, -4, -3, -2, -1];
  for (let i = 0; i < binaryOrder.length; i++) {
    playRandomClickSound(0.2 * i);
  }
  yield* sequence(
    0.2, // Small delay between each animation start
    ...binaryOrder.map((exponentValue) => {
      const index = exponentValues.findIndex((val) => val === exponentValue);
      return all(
        indicate(exponentRefs[index]()),
        bitStringRefs[index]().opacity(1, 0.1), // Faster appearance
      );
    }),
  );

  yield* waitFor(0.5);

  // Show highlight around 0000 string
  yield* highlightRect().opacity(0.3, 0.5);

  yield* waitFor(2);

  // Change to "Biased representation"
  yield* representationTypeRef().text('Biased representation', 0.5);

  yield* waitFor(1);

  // ─────────────────────────────────────────────────────────
  // Reveal duplicate set just before shift
  // ─────────────────────────────────────────────────────────
  yield* all(...bitStringRefs.slice(16, 32).map((ref) => ref().opacity(1, 0.1)));

  playSuckSound(0, -3000);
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
      .filter((ref) => {
        const x = ref().x();
        return x < zeroX - SPACING_X / 2 || x > onesX + SPACING_X / 2;
      })
      .map((ref) => ref().opacity(0, 0.1)),
  );

  yield* waitFor(2);

  // Create and add the bit string highlight rectangle AFTER the shift
  mainContainer().add(
    <Rect
      ref={highlightExampleBitStringRect}
      width={() => bitStringRefs[shiftedBitStringIndex]().width() + HIGHLIGHT_PADDING}
      height={() => bitStringRefs[shiftedBitStringIndex]().height() + HIGHLIGHT_PADDING}
      radius={HIGHLIGHT_RADIUS}
      fill={HIGHLIGHT_COLOR}
      position={bitStringRefs[shiftedBitStringIndex]().position()}
      rotation={BIT_STRING_ROTATION_ANGLE}
      opacity={0}
      zIndex={10} // Ensure it's above the bit strings
    />,
  );

  // Debug: log positions before highlighting
  logger.info('=== Before highlighting ===');
  logger.info(`Exponent position: ${exponentRefs[exampleExponentIndex]().position()}`);
  logger.info(
    `Bit string position: ${bitStringRefs[shiftedBitStringIndex]().position()}`,
  );
  logger.info(`Highlight rect position: ${highlightExampleBitStringRect().position()}`);

  // More detailed position debugging
  const bitStringPos = bitStringRefs[shiftedBitStringIndex]().position();
  const highlightPos = highlightExampleBitStringRect().position();
  logger.info(`Bit string X: ${bitStringPos.x}, Y: ${bitStringPos.y}`);
  logger.info(`Highlight rect X: ${highlightPos.x}, Y: ${highlightPos.y}`);
  logger.info(`Highlight rect width: ${highlightExampleBitStringRect().width()}`);
  logger.info(`Highlight rect height: ${highlightExampleBitStringRect().height()}`);
  logger.info(
    `Screen bounds: X: ${-SCREEN_WIDTH / 2} to ${SCREEN_WIDTH / 2}, Y: ${-SCREEN_HEIGHT / 2} to ${SCREEN_HEIGHT / 2}`,
  );

  // Highlight current example's exponent and its corresponding bit string
  yield* all(
    highlightExampleExponentRect().opacity(0.3, 0.5),
    highlightExampleBitStringRect().opacity(0.3, 0.5),
  );

  // Debug: log what's actually being highlighted
  logger.info('=== After animation ===');
  logger.info(
    `Highlighted exponent text: ${exponentRefs[exampleExponentIndex]().text()}`,
  );
  logger.info(
    `Highlighted bit string text: ${bitStringRefs[shiftedBitStringIndex]().text()}`,
  );
  logger.info(
    `Highlighted bit string position: ${bitStringRefs[shiftedBitStringIndex]().position()}`,
  );
  logger.info(
    `Highlight rect visible: opacity=${highlightExampleBitStringRect().opacity()}`,
  );

  // Final position check
  const finalHighlightPos = highlightExampleBitStringRect().position();
  logger.info(
    `Final highlight rect position - X: ${finalHighlightPos.x}, Y: ${finalHighlightPos.y}`,
  );
  logger.info(
    `Is highlight rect in view? X in bounds: ${Math.abs(finalHighlightPos.x) < SCREEN_WIDTH / 2}, Y in bounds: ${Math.abs(finalHighlightPos.y) < SCREEN_HEIGHT / 2}`,
  );

  yield* waitFor(2);

  // Fade out
  yield* all(
    representationTypeRef().opacity(0, 1.0),
    highlightRect().opacity(0, 1.0),
    highlightExampleExponentRect().opacity(0, 1.0),
    highlightExampleBitStringRect().opacity(0, 1.0),
    ...exponentRefs.map((ref) => ref().opacity(0, 1.0)),
    ...bitStringRefs.map((ref) => ref().opacity(0, 1.0)),
  );
});
