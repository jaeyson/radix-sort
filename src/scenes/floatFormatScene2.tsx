import {
  Layout,
  makeScene2D,
  Rect,
  Line,
  Txt, // using standard Txt component
  Circle,
  Node,
} from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeOutBack,
  sequence,
  tween,
  waitFor,
  easeInOutCubic,
  Vector2,
  useLogger,
} from '@motion-canvas/core';

import { Solarized, TIMING, FONT_SIZES } from '../utilities';
import { LensSystem } from '../utilities_lens';
import { Bit32Block, IEEE754_COLORS, IEEE754_FIELDS } from '../utilities_bit32';
import { MyTxt, MyLatex } from '../utilities_text';
import { nextTo, alignTo, moveTo, toEdge, shift } from '../utilities_moving';
import { BoundingRect, TeXUnderbraceRedraw } from '../utilities_components';
import { EXAMPLE_1_BITS, EXAMPLE_2_BITS, FLOAT_8BIT_EXAMPLES, TEXT_CONTENT } from '../utilities_8bitFloat';

export default makeScene2D(function* (view) {
  const logger = useLogger();
  logger.info('=== Float Format Scene 2 Starting ===');
  
  // Add solarized background
  view.fill(Solarized.background);
  
  // Create main bit block for 8-bit float example 1 in the same position as end of scene 1
  const mainBitBlock = new Bit32Block(view, {
    position: new Vector2(0, 150), // Same position as scene 1 ended
    style: 'gray', // Already snapped together (gray style)
    gap: 0 // No gaps - already snapped
  });
  
  // Set to represent the same 8-bit float as scene 1
  mainBitBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  
  // Show the block immediately (it should already be visible from scene 1)
  yield* mainBitBlock.setOpacity(1, 0);

  yield* waitFor(TIMING.MEDIUM);

  // Continue from where scene 1 left off - move to left edge and upper area in single movement
  logger.info('About to call toEdge for mainBitBlock to LEFT edge with position');
  yield* toEdge(mainBitBlock.getLayout(), 'left', 200, TIMING.SLOW, {
    container: null, 
    viewForWorldEdges: view, 
    gapMode: 'screen',
    position: 0.35  // Position at 35% from top (upper area)
  });
  logger.info('Finished toEdge animation for mainBitBlock');

  yield* waitFor(TIMING.MEDIUM);

  // Create right 8-bit block for example 2 
  const rightBitBlock = new Bit32Block(view, {
    position: new Vector2(0, view.size().y * 0.15),
    style: 'gray',
    gap: 0 // no gaps - snapped together
  });
  
  // Set to represent 8-bit float: 01001010 
  rightBitBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  
  // Get references for compatibility
  const rightBitContainer = () => rightBitBlock.getNode();
  
  // First position the block at its final edge location
  toEdge(rightBitBlock.getLayout(), 'right', 200, 0, {
    container: null, 
    viewForWorldEdges: view, 
    gapMode: 'screen',
    position: 0.65  // Position at 65% from top (lower area)
  });
  
  // Then shift it further right (off-screen)
  shift(rightBitBlock.getLayout(), new Vector2(view.size().x, 0), 0, {container: null});
  
  // Then animate it sliding left to the final position
  logger.info('About to animate rightBitBlock sliding from right to final edge position');
  yield* shift(rightBitBlock.getLayout(), new Vector2(-view.size().x, 0), 1.2, {container: null});
  logger.info('Finished slide animation for rightBitBlock');
  
  // Debug: Print positions of both bit blocks
  const mainPos = mainBitBlock.getLayout().absolutePosition();
  const rightPos = rightBitBlock.getLayout().absolutePosition();
  logger.info(`mainBitBlock position: (${mainPos.x}, ${mainPos.y})`);
  logger.info(`rightBitBlock position: (${rightPos.x}, ${rightPos.y})`);

  yield* waitFor(1);

  // Create empty background container for the lens system (keep original blocks as direct view children)
  const lensBackgroundContainer = createRef<Node>();
  view.add(<Node ref={lensBackgroundContainer} />);

  // Create the new lens system
  const lensSystem = new LensSystem(view, lensBackgroundContainer(), {
    radius: 800,
    stroke: 12,
    color: 'red',
    initialPosition: new Vector2(-1200, 0)
  });

  // Create float interpretation content using Bit32Block - positioned exactly like the original blocks
  const floatLeftBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'colored',
    gap: 5
  });
  floatLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  // Start hidden - will be shown by lens system
  yield* floatLeftBlock.setOpacity(0, 0);
  // Position exactly where the main bit block is
  yield* moveTo(floatLeftBlock.getLayout(), mainBitBlock.getLayout(), 0, {container: null});
  
  const floatRightBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'colored', 
    gap: 5
  });
  floatRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  // Start hidden - will be shown by lens system
  yield* floatRightBlock.setOpacity(0, 0);
  // Position exactly where the right bit block is
  yield* moveTo(floatRightBlock.getLayout(), rightBitBlock.getLayout(), 0, {container: null});
  
  // Create uncolored bit blocks for blue lens (integer interpretation)
  const intLeftBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 0  // no gaps between bit groups for integer interpretation
  });
  intLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  // Start hidden - will be shown by lens system
  yield* intLeftBlock.setOpacity(0, 0);
  // Position exactly where the main bit block is
  yield* moveTo(intLeftBlock.getLayout(), mainBitBlock.getLayout(), 0, {container: null});
  
  const intRightBlock = new Bit32Block(view, {
    position: new Vector2(0, 0),
    style: 'default',
    gap: 0  // no gaps between bit groups for integer interpretation
  });
  intRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  // Start hidden - will be shown by lens system
  yield* intRightBlock.setOpacity(0, 0);
  // Position exactly where the right bit block is
  yield* moveTo(intRightBlock.getLayout(), rightBitBlock.getLayout(), 0, {container: null});
  
  // Create floating point value label references
  const floatLeftLabel = createRef<MyTxt>();
  const floatRightLabel = createRef<MyTxt>();
  const comparisonSymbol = createRef<MyTxt>();

  // Create container with colored bit blocks and labels
  const floatContentContainer = createRef<Node>();
  view.add(
    <Node ref={floatContentContainer}>
      {/* Colored bit blocks */}
      {floatLeftBlock.getNode()}
      {floatRightBlock.getNode()}
      {/* Float value labels (positioned relative to bit blocks) */}
      <MyTxt ref={floatLeftLabel} text={TEXT_CONTENT.FLOAT_EXAMPLE_1} fontSize={48} fill={Solarized.text} opacity={0} />
      <MyTxt ref={floatRightLabel} text={TEXT_CONTENT.FLOAT_EXAMPLE_2} fontSize={48} fill={Solarized.text} opacity={0} />
      <MyTxt ref={comparisonSymbol} text={'<'} fontSize={72} fill={Solarized.text} opacity={0} />
    </Node>
  );

  // Create integer interpretation content
  const intContentContainer = createRef<Node>();
  const intLeftLabel = createRef<MyTxt>();
  const intRightLabel = createRef<MyTxt>();
  const intComparisonSymbol = createRef<MyTxt>();
  
  view.add(
    <Node ref={intContentContainer}>
      {/* Uncolored bit blocks */}
      {intLeftBlock.getNode()}
      {intRightBlock.getNode()}
      {/* Integer value labels */}
      <MyTxt ref={intLeftLabel} text={TEXT_CONTENT.INT_EXAMPLE_1} fontSize={40} fill={Solarized.text} />
      <MyTxt ref={intRightLabel} text={TEXT_CONTENT.INT_EXAMPLE_2} fontSize={40} fill={Solarized.text} />
      <MyTxt ref={intComparisonSymbol} text={'<'} fontSize={72} fill={Solarized.text} x={0} y={0} />
    </Node>
  );
  
  // Position integer labels below the bit blocks
  nextTo(intLeftLabel(), intLeftBlock.getLayout(), 'down', 20, 0);
  nextTo(intRightLabel(), intRightBlock.getLayout(), 'down', 20, 0);

  // Add layers to the lens system
  lensSystem.addLayer({
    name: 'floats',
    backgroundColor: 'rgba(211, 54, 130, 0.2)', // magenta tint
    content: floatContentContainer(),
    opacity: 1
  });

  lensSystem.addLayer({
    name: 'integers',
    backgroundColor: 'rgba(38, 139, 210, 0.2)', // blue tint  
    content: intContentContainer(),
    opacity: 1
  });

  // Red lens moves from left and shows float interpretation
  logger.info('About to show red lens and float blocks');
  yield* all(
    lensSystem.show(TIMING.MEDIUM),
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('floats', 0), // instant switch to show background immediately
    // Show the float blocks when lens is active
    floatLeftBlock.setOpacity(1, TIMING.MEDIUM),
    floatRightBlock.setOpacity(1, TIMING.MEDIUM)
  );
  logger.info('Red lens and float blocks should now be visible');

  yield* waitFor(TIMING.MEDIUM);

  // Position float labels below the bit blocks
  nextTo(floatLeftLabel(), floatLeftBlock.getLayout(), 'down', 20, 0);
  nextTo(floatRightLabel(), floatRightBlock.getLayout(), 'down', 20, 0);
  
  // Position comparison symbol at center
  comparisonSymbol().position([0, 0]);

  // Show the floating point values
  yield* all(
    floatLeftLabel().opacity(1, TIMING.MEDIUM),
    floatRightLabel().opacity(1, TIMING.MEDIUM),
    comparisonSymbol().opacity(1, TIMING.MEDIUM)
  );

  yield* waitFor(TIMING.SLOW);

  // Move lens off-screen and switch to blue for integer interpretation
  yield* all(
    lensSystem.moveTo(new Vector2(1400, 0), TIMING.SLOW),
    // Hide floating point labels and blocks
    floatLeftLabel().opacity(0, TIMING.MEDIUM),
    floatRightLabel().opacity(0, TIMING.MEDIUM),
    comparisonSymbol().opacity(0, TIMING.MEDIUM),
    floatLeftBlock.setOpacity(0, TIMING.MEDIUM),
    floatRightBlock.setOpacity(0, TIMING.MEDIUM)
  );
  
  yield* waitFor(TIMING.FAST);

  // Change to blue lens and move from left for integer interpretation
  yield* all(
    lensSystem.changeColor('blue', TIMING.FAST),
    lensSystem.moveTo(new Vector2(-1400, 0), 0) // instantly move to left
  );

  // Blue lens moves in and shows integer interpretation
  logger.info('About to show blue lens and integer blocks');
  yield* all(
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('integers', 0), // instant switch to show background immediately
    // Show the integer blocks when lens is active
    intLeftBlock.setOpacity(1, TIMING.MEDIUM),
    intRightBlock.setOpacity(1, TIMING.MEDIUM)
  );
  logger.info('Blue lens and integer blocks should now be visible');

  yield* waitFor(TIMING.SLOW);

  // Blue lens moves away  
  yield* all(
    lensSystem.moveTo(new Vector2(1400, 0), TIMING.SLOW),
    // Hide integer blocks when lens moves away
    intLeftBlock.setOpacity(0, TIMING.MEDIUM),
    intRightBlock.setOpacity(0, TIMING.MEDIUM)
  );

  yield* waitFor(TIMING.MEDIUM);

  /* final comparison summary */
  // Create final comparison elements
  const finalComparison = createRef<MyTxt>();
  const asFloatsLabel = createRef<MyTxt>();
  const asIntegersLabel = createRef<MyTxt>();

  view.add(<MyTxt ref={finalComparison} text={'<'} fontSize={72} fill={Solarized.text} rotation={90} position={[0, 0]} opacity={0} />);
  view.add(<MyTxt ref={asFloatsLabel} text={'As floats'} fontSize={40} fill={Solarized.red} opacity={0} />);
  view.add(<MyTxt ref={asIntegersLabel} text={'As integers'} fontSize={40} fill={Solarized.blue} opacity={0} />);

  // Position labels relative to comparison symbol
  nextTo(asFloatsLabel(), finalComparison(), 'left', 80, 0);
  nextTo(asIntegersLabel(), finalComparison(), 'right', 80, 0);

  // Show final comparison
  yield* all(
    finalComparison().opacity(1, TIMING.MEDIUM),
    asFloatsLabel().opacity(1, TIMING.MEDIUM),
    asIntegersLabel().opacity(1, TIMING.MEDIUM)
  );

  yield* waitFor(TIMING.EXTRA_SLOW);

  /* fade everything out */
  yield* all(
    mainBitBlock.setOpacity(0, TIMING.MEDIUM),
    rightBitBlock.setOpacity(0, TIMING.MEDIUM),
    lensSystem.hide(TIMING.MEDIUM),
    finalComparison().opacity(0, TIMING.MEDIUM),
    asFloatsLabel().opacity(0, TIMING.MEDIUM),
    asIntegersLabel().opacity(0, TIMING.MEDIUM)
  );
});