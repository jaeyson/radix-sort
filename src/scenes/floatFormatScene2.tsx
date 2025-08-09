import {
  Circle,
  Img,
  Layout,
  Line,
  makeScene2D,
  Node,
  Rect,
  Txt, // using standard Txt component
} from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeInOutCubic,
  easeOutBack,
  sequence,
  tween,
  useLogger,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { dumpTree, FONT_SIZES, Solarized, TIMING } from '../utilities';
import {
  EXAMPLE_1_BITS,
  EXAMPLE_2_BITS,
  FLOAT_8BIT_EXAMPLES,
  TEXT_CONTENT,
} from '../utilities_8bitFloat';
import { lensSounds } from '../utilities_audio';
import { Bit32Block, IEEE754_COLORS, IEEE754_FIELDS } from '../utilities_bit32';
import { BoundingRect, TeXUnderbraceRedraw } from '../utilities_components';
import { LensSystem } from '../utilities_lens';
import { toCorner } from '../utilities_moving';
import { MyLatex, MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Add solarized background
  view.fill(Solarized.background);

  // Create main bit block for 8-bit float example 1 in the same position as end of scene 1
  const mainBitBlock = new Bit32Block(view, {
    position: new Vector2(0, 150), // Same position as scene 1 ended
    style: 'gray', // Already snapped together (gray style)
    gap: 0, // No gaps - already snapped
    boxSize: 140, // 2x larger (default is 70)
    fontSize: 96, // 2x larger (default is 48)
  });

  // Set to represent the same 8-bit float as scene 1
  mainBitBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);

  yield* mainBitBlock.setOpacity(1, 0);
  yield* mainBitBlock.getLayout().toCorner('UL', 220, 250);

  // Create right 8-bit block for example 2
  const rightBitBlock = new Bit32Block(view, {
    position: new Vector2(0, view.size().y * 0.15),
    style: 'gray',
    gap: 0, // no gaps - snapped together
    boxSize: 140, // 2x larger (default is 70)
    fontSize: 96, // 2x larger (default is 48)
  });

  // Set to represent 8-bit float: 01001010
  rightBitBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);

  // First position the block at its final edge location
  yield* rightBitBlock.getLayout().toCorner('DR', 220, 250);

  // Then shift it further right (off-screen)
  rightBitBlock.getLayout().absoluteShift([view.size().x, 0]);

  yield* rightBitBlock.setOpacity(1, 0);
  // Then animate it sliding left to the final position
  yield* rightBitBlock.getLayout().absoluteShift([-view.size().x, 0]);

  yield* waitFor(1);

  // Create the new lens system with improved inside/outside architecture
  //
  // HOW THE LENS SYSTEM WORKS:
  // ==========================
  // The lens uses Canvas2D `destination-out` compositing to create a "hole" effect.
  // It maintains two separate cached subtrees:
  //
  // 1. OUTSIDE ROOT: Content rendered in world space with a circular hole punched out
  //    - Uses `destination-out` to erase pixels where the lens circle is
  //    - Only affects content that is a CHILD of this cached subtree
  //    - Content in the main scene graph (view) is NOT affected by the hole
  //
  // 2. INSIDE ROOT: Content rendered only within the circular lens area
  //    - Uses circular clipping to show content only inside the lens
  //    - Can have different content than what's outside
  //    - Often used to show "alternate views" of the same data
  //
  // KEY PRINCIPLE: For content to be masked by the lens hole, it MUST be added
  // to the lens layers via buildOutside(), not directly to the main view.
  const lensSystem = new LensSystem(view, {
    radius: 800,
    stroke: 12,
    color: 'red',
    initialPosition: new Vector2(-2000, 0),
  });

  // Create float interpretation content using Bit32Block - positioned exactly like the original blocks
  const floatLeftBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'colored',
    gap: 10, // 2x larger (was 5)
    boxSize: 140, // 2x larger (default is 70)
    fontSize: 96, // 2x larger (default is 48)
  });
  // floatLeftBlock.container().scale(0.5); // for testing
  floatLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  // Start hidden - will be shown by lens system
  yield* floatLeftBlock.setOpacity(0, 0);
  // Position exactly where the main bit block is
  floatLeftBlock.getLayout().to(mainBitBlock.getLayout());

  const floatRightBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'colored',
    gap: 10, // 2x larger (was 5)
    boxSize: 140, // 2x larger (default is 70)
    fontSize: 96, // 2x larger (default is 48)
  });
  floatRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  // Start hidden - will be shown by lens system
  yield* floatRightBlock.setOpacity(0, 0);
  // Position exactly where the right bit block is
  floatRightBlock.getLayout().to(rightBitBlock.getLayout());

  // Create uncolored bit blocks for blue lens (integer interpretation)
  const intLeftBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 0, // no gaps between bit groups for integer interpretation
    boxSize: 140, // 2x larger (default is 70)
    fontSize: 96, // 2x larger (default is 48)
  });
  intLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  // Start hidden - will be shown by lens system
  yield* intLeftBlock.setOpacity(0, 0);
  // Position exactly where the main bit block is
  intLeftBlock.getLayout().to(mainBitBlock.getLayout());

  const intRightBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 0, // no gaps between bit groups for integer interpretation
    boxSize: 140, // 2x larger (default is 70)
    fontSize: 96, // 2x larger (default is 48)
  });
  intRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  // Start hidden - will be shown by lens system
  yield* intRightBlock.setOpacity(0, 0);
  // Position exactly where the right bit block is
  intRightBlock.getLayout().to(rightBitBlock.getLayout());

  // Create floating point value label references
  const floatLeftLabel = createRef<MyTxt>();
  const floatRightLabel = createRef<MyTxt>();
  const comparisonSymbol = createRef<MyTxt>();

  // Float content will be added directly to lens layers instead of main view

  // Integer content will be added directly to lens layers instead of main view
  const intLeftLabel = createRef<MyTxt>();
  const intRightLabel = createRef<MyTxt>();
  const intComparisonSymbol = createRef<MyTxt>();

  // Integer label positioning will be done after creation in the animation sequence

  // Add scene layer with green test rectangle (will be masked by lens hole)
  //
  // LENS LAYER EXPLANATION:
  // =======================
  // Each layer defines what content appears inside vs outside the lens:
  //
  // - buildOutside(container): Content added here is rendered in world space
  //   but gets a circular HOLE punched out where the lens is positioned.
  //   This creates the effect of content "disappearing under the lens".
  //
  // - buildInside(container): Content added here is rendered ONLY within
  //   the circular lens area (clipped to the circle). This is what you
  //   "see through the lens".
  lensSystem.addLayer('scene', {
    buildOutside: (container) => {
      // Add gray bit blocks so they are masked by the lens and persist across layers
      container.add(mainBitBlock.getNode());
      container.add(rightBitBlock.getNode());
    },
    buildInside: () => {
      // Nothing extra inside for scene layer - we want to see the hole effect
    },
    initialOpacity: 1,
  });

  // FLOAT INTERPRETATION LAYER:
  // ============================
  // This layer shows colored bit blocks (IEEE 754 breakdown) and float values
  // ONLY inside the red lens. Keep buildOutside empty; the gray blocks live in 'scene'.
  lensSystem.addLayer('floats', {
    backgroundInside: 'rgba(211, 54, 130, 0.2)', // magenta tint inside lens
    buildInside: (container) => {
      // All this content appears ONLY inside the circular lens area
      container.add(floatLeftBlock.getNode());
      container.add(floatRightBlock.getNode());
      // Add float labels directly to lens interior
      container.add(
        <MyTxt
          ref={floatLeftLabel}
          text={TEXT_CONTENT.FLOAT_EXAMPLE_1}
          fontSize={FONT_SIZES.EXTRA_LARGE}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={floatRightLabel}
          text={TEXT_CONTENT.FLOAT_EXAMPLE_2}
          fontSize={FONT_SIZES.EXTRA_LARGE}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={comparisonSymbol}
          text={'<'}
          fontSize={100}
          fill={Solarized.text}
          opacity={0}
        />,
      );
    },
    buildOutside: () => {
      // Empty - float blocks should only appear inside the lens, not outside
    },
    initialOpacity: 0,
  });

  // INTEGER INTERPRETATION LAYER:
  // ==============================
  // This layer shows uncolored bit blocks (raw binary) and integer values
  // ONLY inside the blue lens. Keep buildOutside empty; the gray blocks live in 'scene'.
  lensSystem.addLayer('integers', {
    backgroundInside: 'rgba(38, 139, 210, 0.2)', // blue tint inside lens
    buildInside: (container) => {
      // All this content appears ONLY inside the circular lens area
      container.add(intLeftBlock.getNode());
      container.add(intRightBlock.getNode());
      // Add integer labels directly to lens interior
      container.add(
        <MyTxt
          ref={intLeftLabel}
          text={TEXT_CONTENT.INT_EXAMPLE_1}
          fontSize={FONT_SIZES.EXTRA_LARGE}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={intRightLabel}
          text={TEXT_CONTENT.INT_EXAMPLE_2}
          fontSize={FONT_SIZES.EXTRA_LARGE}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={intComparisonSymbol}
          text={'<'}
          fontSize={100}
          fill={Solarized.text}
          opacity={0}
        />,
      );
    },
    buildOutside: () => {
      // Empty - integer blocks should only appear inside the lens, not outside
    },
    initialOpacity: 0,
  });

  // No special z-index needed - lens now uses clipping instead of global composites

  // LENS ANIMATION SEQUENCE:
  // ========================
  // 1. Show scene layer first - this makes the green test rectangle visible
  //    via buildOutside(). The rectangle appears in world space initially.
  // 2. When the lens moves over it, the green rectangle will have a circular
  //    hole punched out (destination-out compositing effect).
  // 3. When we switch to float/integer layers, only the lens interior content
  //    becomes visible (buildInside content).

  // Show scene layer initially
  yield* lensSystem.switchToLayer('scene', 0);

  yield* waitFor(TIMING.MEDIUM);
  lensSounds[0].detune(-1200).play(0.5);

  // Position float labels initially near blocks (below, aligned to inner edges)
  floatLeftLabel().nextTo(floatLeftBlock.getLayout(), 'down', 20);
  floatLeftLabel().alignTo(floatLeftBlock.getLayout(), 'left', 0);
  floatRightLabel().nextTo(floatRightBlock.getLayout(), 'up', 20);
  floatRightLabel().alignTo(floatRightBlock.getLayout(), 'right', 0);

  // Save initial positions
  const floatLeftInitialPos = floatLeftLabel().position();
  const floatRightInitialPos = floatRightLabel().position();

  // Position comparison symbol at center (initially hidden)
  comparisonSymbol().position([0, 0]);
  comparisonSymbol().opacity(0);

  // Red lens moves from left and shows float interpretation
  // No reparenting needed here; gray blocks already live in 'scene' outside
  yield* all(
    lensSystem.show(TIMING.MEDIUM),
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('floats', 0), // switch to show float content inside lens
    // Show the float blocks and labels when lens is active
    floatLeftBlock.setOpacity(1, TIMING.MEDIUM),
    floatRightBlock.setOpacity(1, TIMING.MEDIUM),
    floatLeftLabel().opacity(1, TIMING.MEDIUM),
    floatRightLabel().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.MEDIUM);

  // Save original positions before moving
  const floatLeftOriginalPos = floatLeftLabel().position();
  const floatRightOriginalPos = floatRightLabel().position();

  // Move labels next to comparison symbol and fade in "<"
  yield* all(
    floatLeftLabel().nextTo(comparisonSymbol(), 'left', 20, TIMING.MEDIUM),
    floatRightLabel().nextTo(comparisonSymbol(), 'right', 20, TIMING.MEDIUM),
    comparisonSymbol().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.MEDIUM);

  // Animate labels back to original positions while fading out "<"
  yield* all(
    floatLeftLabel().position(floatLeftOriginalPos, TIMING.MEDIUM),
    floatRightLabel().position(floatRightOriginalPos, TIMING.MEDIUM),
    comparisonSymbol().opacity(0, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.SLOW);

  // Move lens off-screen and switch to blue for integer interpretation
  lensSounds[0].detune(-1700).play(0);
  yield* lensSystem.moveTo(new Vector2(2000, 0), TIMING.SLOW);

  yield* waitFor(TIMING.FAST);

  // Change to blue lens and move from left for integer interpretation
  lensSounds[0].detune(-1000).play(0.5);
  yield* all(
    lensSystem.changeColor('blue', TIMING.FAST),
    lensSystem.moveTo(new Vector2(-2000, 0), 0), // instantly move to left
  );

  // No z-index management needed with clipping-based lens

  // Position integer labels initially near blocks (below, aligned to inner edges)
  intLeftLabel().nextTo(intLeftBlock.getLayout(), 'down', 20);
  intLeftLabel().alignTo(intLeftBlock.getLayout(), 'left', 0);
  intRightLabel().nextTo(intRightBlock.getLayout(), 'up', 20);
  intRightLabel().alignTo(intRightBlock.getLayout(), 'right', 0);

  // Save initial positions
  const intLeftInitialPos = intLeftLabel().position();
  const intRightInitialPos = intRightLabel().position();

  // Position integer comparison symbol at center (initially hidden)
  intComparisonSymbol().position([0, 0]);
  intComparisonSymbol().opacity(0);

  // Blue lens moves in and shows integer interpretation
  // No reparenting needed; gray blocks persist in 'scene' outside
  yield* all(
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('integers', 0), // instant switch to show background immediately
    // Show the integer blocks and labels when lens is active
    intLeftBlock.setOpacity(1, TIMING.MEDIUM),
    intRightBlock.setOpacity(1, TIMING.MEDIUM),
    intLeftLabel().opacity(1, TIMING.MEDIUM),
    intRightLabel().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.MEDIUM);

  // Save original positions before moving
  const intLeftOriginalPos = intLeftLabel().position();
  const intRightOriginalPos = intRightLabel().position();

  // Move labels next to comparison symbol and fade in "<"
  yield* all(
    intLeftLabel().nextTo(intComparisonSymbol(), 'left', 20, TIMING.MEDIUM),
    intRightLabel().nextTo(intComparisonSymbol(), 'right', 20, TIMING.MEDIUM),
    intComparisonSymbol().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.MEDIUM);

  // Animate labels back to original positions while fading out "<"
  yield* all(
    intLeftLabel().position(intLeftOriginalPos, TIMING.MEDIUM),
    intRightLabel().position(intRightOriginalPos, TIMING.MEDIUM),
    intComparisonSymbol().opacity(0, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.SLOW);

  // Blue lens moves away
  lensSounds[0].detune(-1500).play(0);
  yield* lensSystem.moveTo(new Vector2(2000, 0), TIMING.SLOW);

  yield* waitFor(TIMING.MEDIUM);

  // Move both bit blocks to y=0 position and scale back to original size
  const XPOS = 750; // Adjust this value as needed

  yield* all(
    mainBitBlock.getLayout().position(new Vector2(-XPOS, 0), TIMING.MEDIUM),
    rightBitBlock.getLayout().position(new Vector2(XPOS, 0), TIMING.MEDIUM),
    mainBitBlock.container().scale(0.66, TIMING.MEDIUM), // Scale back to original (0.5 of 2x = 1x)
    rightBitBlock.container().scale(0.66, TIMING.MEDIUM), // Scale back to original (0.5 of 2x = 1x)
  );

  /* final comparison summary */
  // Create final comparison elements
  const finalComparison = createRef<MyTxt>();
  const asFloatsLabel = createRef<MyTxt>();
  const asIntegersLabel = createRef<MyTxt>();

  view.add(
    <MyTxt
      ref={finalComparison}
      text={'<'}
      fontSize={100}
      fill={Solarized.text}
      position={[0, 0]}
      opacity={0}
    />,
  );
  view.add(
    <MyTxt
      ref={asFloatsLabel}
      text={'As floats'}
      fontSize={72}
      fill={Solarized.red}
      opacity={0}
    />,
  );
  view.add(
    <MyTxt
      ref={asIntegersLabel}
      text={'As integers'}
      fontSize={72}
      fill={Solarized.blue}
      opacity={0}
    />,
  );

  // Position labels vertically below each other at y=300
  asFloatsLabel().position([0, 200]);
  asIntegersLabel().position([0, 300]);

  // Show final comparison
  yield* all(
    finalComparison().opacity(1, TIMING.MEDIUM),
    asFloatsLabel().opacity(1, TIMING.MEDIUM),
    asIntegersLabel().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(1);

  /* add William Kahan image and Turing award text */
  // Create container for Kahan image and award text
  const kahanContainer = createRef<Layout>();
  const kahanImage = createRef<Img>();
  const turingAwardText = createRef<MyTxt>();

  view.add(
    <Layout
      ref={kahanContainer}
      direction={'column'}
      alignItems={'center'}
      gap={20}
      opacity={0}
    >
      <Img ref={kahanImage} src={'./src/fig/kahan-swag.png'} height={300} radius={10} />
      <MyTxt
        ref={turingAwardText}
        text={'Turing award (1989)'}
        fontSize={32}
        fill={Solarized.text}
      />
    </Layout>,
  );

  // Position the award text below the image using nextTo
  turingAwardText().nextTo(kahanImage(), 'down', 20);

  // Start with container directly at the corner position (instant positioning)
  kahanContainer().toCorner('UR', 50, 50);

  yield* waitFor(2);
  // Start invisible
  kahanContainer().opacity(0);

  // Fade in at the final position
  yield* kahanContainer().opacity(1, TIMING.MEDIUM);

  yield* waitFor(TIMING.SLOW);

  /* fade everything out */
  yield* all(
    mainBitBlock.setOpacity(0, TIMING.MEDIUM),
    rightBitBlock.setOpacity(0, TIMING.MEDIUM),
    lensSystem.hide(TIMING.MEDIUM),
    finalComparison().opacity(0, TIMING.MEDIUM),
    asFloatsLabel().opacity(0, TIMING.MEDIUM),
    asIntegersLabel().opacity(0, TIMING.MEDIUM),
    kahanContainer().opacity(0, TIMING.MEDIUM),
  );
});
