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

import { dumpTree, edgesInWorld, FONT_SIZES, Solarized, TIMING } from '../utilities';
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
import { alignTo, moveTo, nextTo, shift, toCorner, toEdge } from '../utilities_moving';
import { MyLatex, MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  const logger = useLogger();

  // Add solarized background
  view.fill(Solarized.background);

  // Create main bit block for 8-bit float example 1 in the same position as end of scene 1
  const mainBitBlock = new Bit32Block(view, {
    position: new Vector2(0, 150), // Same position as scene 1 ended
    style: 'gray', // Already snapped together (gray style)
    gap: 0, // No gaps - already snapped
  });

  // Set to represent the same 8-bit float as scene 1
  mainBitBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);

  // Show the block immediately (it should already be visible from scene 1)
  yield* mainBitBlock.setOpacity(1, 0);

  // Green test rectangle will be added to lens layer instead of main view

  yield* waitFor(TIMING.MEDIUM);

  // Continue from where scene 1 left off - move to left edge and upper area in single movement
  yield* toEdge(mainBitBlock.getLayout(), 'left', 300, TIMING.SLOW, {
    container: null,
    viewForWorldEdges: view,
    gapMode: 'screen',
    position: 0.35, // Position at 35% from top (upper area)
  });

  yield* waitFor(TIMING.MEDIUM);

  // Create right 8-bit block for example 2
  const rightBitBlock = new Bit32Block(view, {
    position: new Vector2(0, view.size().y * 0.15),
    style: 'gray',
    gap: 0, // no gaps - snapped together
  });

  // Set to represent 8-bit float: 01001010
  rightBitBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);

  // Get references for compatibility
  const rightBitContainer = () => rightBitBlock.getNode();

  // First position the block at its final edge location
  toEdge(rightBitBlock.getLayout(), 'right', 300, 0, {
    container: null,
    viewForWorldEdges: view,
    gapMode: 'screen',
    position: 0.65, // Position at 65% from top (lower area)
  });

  // Then shift it further right (off-screen)
  shift(rightBitBlock.getLayout(), new Vector2(view.size().x, 0), 0, {
    container: null,
  });

  yield* rightBitBlock.setOpacity(1, 0);
  // Then animate it sliding left to the final position
  yield* shift(rightBitBlock.getLayout(), new Vector2(-view.size().x, 0), 1.2, {
    container: null,
  });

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
    gap: 5,
  });
  // floatLeftBlock.container().scale(0.5); // for testing
  floatLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  // Start hidden - will be shown by lens system
  yield* floatLeftBlock.setOpacity(0, 0);
  // Position exactly where the main bit block is
  yield* moveTo(floatLeftBlock.getLayout(), mainBitBlock.getLayout(), 0, {
    container: null,
  });

  const floatRightBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'colored',
    gap: 5,
  });
  floatRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  // Start hidden - will be shown by lens system
  yield* floatRightBlock.setOpacity(0, 0);
  // Position exactly where the right bit block is
  yield* moveTo(floatRightBlock.getLayout(), rightBitBlock.getLayout(), 0, {
    container: null,
  });

  // Create uncolored bit blocks for blue lens (integer interpretation)
  const intLeftBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 0, // no gaps between bit groups for integer interpretation
  });
  intLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  // Start hidden - will be shown by lens system
  yield* intLeftBlock.setOpacity(0, 0);
  // Position exactly where the main bit block is
  yield* moveTo(intLeftBlock.getLayout(), mainBitBlock.getLayout(), 0, {
    container: null,
  });

  const intRightBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 0, // no gaps between bit groups for integer interpretation
  });
  intRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  // Start hidden - will be shown by lens system
  yield* intRightBlock.setOpacity(0, 0);
  // Position exactly where the right bit block is
  yield* moveTo(intRightBlock.getLayout(), rightBitBlock.getLayout(), 0, {
    container: null,
  });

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
  //
  // The green test rectangle below should demonstrate this: it will be
  // visible everywhere EXCEPT where the red lens covers it.
  lensSystem.addLayer('scene', {
    buildOutside: (container) => {
      // Green test rectangle - will be hidden outside the lens
      // This demonstrates the lens masking: the green rect will have a
      // circular hole punched out where the lens is positioned
      container.add(<Rect width={200} height={150} fill={'green'} position={[0, 0]} />);
      // OPTIONAL: Move gray bit blocks here too if you want them masked
      // container.add(mainBitBlock.getNode());
      // container.add(rightBitBlock.getNode());
    },
    buildInside: () => {
      // Nothing extra inside for scene layer - we want to see the hole effect
    },
    initialOpacity: 1,
  });

  // FLOAT INTERPRETATION LAYER:
  // ============================
  // This layer shows colored bit blocks (IEEE 754 breakdown) and float values
  // ONLY inside the red lens. The buildOutside is empty, so there's no content
  // to be masked - everything appears exclusively within the lens circle.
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
          fontSize={48}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={floatRightLabel}
          text={TEXT_CONTENT.FLOAT_EXAMPLE_2}
          fontSize={48}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={comparisonSymbol}
          text={'<'}
          fontSize={72}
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
  // ONLY inside the blue lens. Like the float layer, buildOutside is empty.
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
          fontSize={40}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={intRightLabel}
          text={TEXT_CONTENT.INT_EXAMPLE_2}
          fontSize={40}
          fill={Solarized.text}
          opacity={0}
        />,
      );
      container.add(
        <MyTxt
          ref={intComparisonSymbol}
          text={'<'}
          fontSize={72}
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

  // Show scene layer initially (with green test rectangle visible everywhere)
  yield* lensSystem.switchToLayer('scene', 0);

  yield* waitFor(TIMING.MEDIUM);
  lensSounds[0].detune(-1200).play(0.5);

  // Red lens moves from left and shows float interpretation
  // The green rectangle should now have a circular hole where the lens is
  yield* all(
    lensSystem.show(TIMING.MEDIUM),
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('floats', 0), // switch to show float content inside lens
    // Show the float blocks when lens is active
    floatLeftBlock.setOpacity(1, TIMING.MEDIUM),
    floatRightBlock.setOpacity(1, TIMING.MEDIUM),
  );

  // Debug: Dump tree structure when red lens arrives
  logger.info('=== TREE DUMP AFTER RED LENS ARRIVES ===');
  dumpTree(view as unknown as Node, logger);

  // Debug: Check lens system internal structure
  logger.info('=== LENS SYSTEM INTERNAL STRUCTURE ===');
  const lensNode = (lensSystem as any).container || (lensSystem as any).root;
  if (lensNode) {
    logger.info('Lens system root node found, dumping lens subtree:');
    dumpTree(lensNode, logger);
  } else {
    logger.info('Could not find lens system root node');
  }

  // No compositing fix needed - lens now clips only its own content

  // Debug: Dump tree structure and positioning
  logger.info('=== SCENE TREE DUMP AFTER LENS SHOWN ===');
  dumpTree(view as unknown as Node, logger);

  // Debug: Log exact world positions and bounds
  const rLay = rightBitBlock.getLayout();
  const rPos = rLay.absolutePosition();
  logger.info(`RIGHT absPos=(${rPos.x}, ${rPos.y})`);
  logger.info(`RIGHT worldEdges=` + JSON.stringify(edgesInWorld(rLay)));

  // Log the view's frame edges
  const sz = view.size();
  logger.info(
    `VIEW frame: left=${-sz.x / 2}, right=${sz.x / 2}, top=${-sz.y / 2}, bottom=${sz.y / 2}`,
  );

  // Log lens overlay compositeOperation if available
  const overlay = (lensSystem as any).overlay || (lensSystem as any).eraseCircle;
  if (overlay?.compositeOperation) {
    logger.info('Lens overlay compositeOperation = ' + overlay.compositeOperation());
  }

  yield* waitFor(TIMING.MEDIUM);

  // Position comparison symbol at center
  comparisonSymbol().position([0, 0]);

  // Position float labels at y=0 (same as "<") aligned to block edges
  alignTo(floatLeftLabel(), floatLeftBlock.getLayout(), 'right', 0, 0);
  floatLeftLabel().position.y(0);
  alignTo(floatRightLabel(), floatRightBlock.getLayout(), 'left', 0, 0);
  floatRightLabel().position.y(0);

  // Show the floating point values
  yield* all(
    floatLeftLabel().opacity(1, TIMING.MEDIUM),
    floatRightLabel().opacity(1, TIMING.MEDIUM),
    comparisonSymbol().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.SLOW);

  // Move lens off-screen and switch to blue for integer interpretation
  lensSounds[0].detune(-1700).play(0);
  yield* all(
    lensSystem.moveTo(new Vector2(2000, 0), TIMING.SLOW),
    // Hide floating point labels and blocks
    floatLeftLabel().opacity(0, TIMING.MEDIUM),
    floatRightLabel().opacity(0, TIMING.MEDIUM),
    comparisonSymbol().opacity(0, TIMING.MEDIUM),
    floatLeftBlock.setOpacity(0, TIMING.MEDIUM),
    floatRightBlock.setOpacity(0, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.FAST);

  // Change to blue lens and move from left for integer interpretation
  lensSounds[0].detune(-1000).play(0.5);
  yield* all(
    lensSystem.changeColor('blue', TIMING.FAST),
    lensSystem.moveTo(new Vector2(-2000, 0), 0), // instantly move to left
  );

  // No z-index management needed with clipping-based lens

  // Blue lens moves in and shows integer interpretation
  yield* all(
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('integers', 0), // instant switch to show background immediately
    // Show the integer blocks when lens is active
    intLeftBlock.setOpacity(1, TIMING.MEDIUM),
    intRightBlock.setOpacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.MEDIUM);

  // Position integer labels at y=0 aligned to block edges
  alignTo(intLeftLabel(), intLeftBlock.getLayout(), 'right', 0, 0);
  intLeftLabel().position.y(0);
  alignTo(intRightLabel(), intRightBlock.getLayout(), 'left', 0, 0);
  intRightLabel().position.y(0);
  intComparisonSymbol().position([0, 0]);

  // Show the integer values
  yield* all(
    intLeftLabel().opacity(1, TIMING.MEDIUM),
    intRightLabel().opacity(1, TIMING.MEDIUM),
    intComparisonSymbol().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.SLOW);

  // Blue lens moves away
  lensSounds[0].detune(-1500).play(0);
  yield* all(
    lensSystem.moveTo(new Vector2(2000, 0), TIMING.SLOW),
    // Hide integer blocks and labels when lens moves away
    intLeftBlock.setOpacity(0, TIMING.MEDIUM),
    intRightBlock.setOpacity(0, TIMING.MEDIUM),
    intLeftLabel().opacity(0, TIMING.MEDIUM),
    intRightLabel().opacity(0, TIMING.MEDIUM),
    intComparisonSymbol().opacity(0, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.MEDIUM);

  /* final comparison summary */
  // Create final comparison elements
  const finalComparison = createRef<MyTxt>();
  const asFloatsLabel = createRef<MyTxt>();
  const asIntegersLabel = createRef<MyTxt>();

  view.add(
    <MyTxt
      ref={finalComparison}
      text={'<'}
      fontSize={72}
      fill={Solarized.text}
      position={[0, 0]}
      opacity={0}
    />,
  );
  view.add(
    <MyTxt
      ref={asFloatsLabel}
      text={'As floats'}
      fontSize={40}
      fill={Solarized.red}
      opacity={0}
    />,
  );
  view.add(
    <MyTxt
      ref={asIntegersLabel}
      text={'As integers'}
      fontSize={40}
      fill={Solarized.blue}
      opacity={0}
    />,
  );

  // Position labels relative to comparison symbol
  nextTo(asFloatsLabel(), finalComparison(), 'left', 80, 0);
  nextTo(asIntegersLabel(), finalComparison(), 'right', 80, 0);

  // Show final comparison
  yield* all(
    finalComparison().opacity(1, TIMING.MEDIUM),
    asFloatsLabel().opacity(1, TIMING.MEDIUM),
    asIntegersLabel().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.EXTRA_SLOW);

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
  nextTo(turingAwardText(), kahanImage(), 'down', 20);

  // Start with container directly at the corner position (instant positioning)
  yield* toCorner(kahanContainer(), 'UR', 50, 50, 0, { container: null });

  // Start invisible
  kahanContainer().opacity(0);

  // Fade in at the final position
  yield* kahanContainer().opacity(1, TIMING.MEDIUM);

  // Debug after toCorner
  logger.info('=== After toCorner (Rect test) ===');
  logger.info(`Container final position: ${kahanContainer().position()}`);
  logger.info(
    `Container final width: ${kahanContainer().width()}, height: ${kahanContainer().height()}`,
  );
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
