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
} from '@motion-canvas/core';

import { Solarized, TIMING, FONT_SIZES } from '../utilities';
import { LensSystem } from '../utilities_lens';
import { Bit32Block, IEEE754_COLORS, IEEE754_FIELDS } from '../utilities_bit32';
import { MyTxt, MyLatex } from '../utilities_text';
import { nextTo, alignTo, moveTo, toEdge } from '../utilities_moving';
import { BoundingRect, TeXUnderbraceRedraw } from '../utilities_components';
import { EXAMPLE_1_BITS, EXAMPLE_2_BITS, FLOAT_8BIT_EXAMPLES, TEXT_CONTENT } from '../utilities_8bitFloat';

//--------------------------------------------------------------------
// ANIMATION CONSTANTS -----------------------------------------------
//--------------------------------------------------------------------

// Constants imported from utilities_8bitFloat

// Layout constants
const SCREEN_POSITION = {
  PI_BOX_Y: -200,
  SCI_BOX_Y: 200,
  ARROW_START_Y: -50,
  ARROW_END_Y: 50,
  UPPER_THIRD_OFFSET: 1/6,  // fraction of screen height
  MAIN_BITS_Y_OFFSET: 1/6,  // fraction of screen height
  UPPER_BITS_Y: -150,
} as const;


// Superscript constants
const SUPERSCRIPT = {
  SIZE_RATIO: 0.6,     // superscript is 60% of base font size
  Y_OFFSET_RATIO: 0.35, // raised by 35% of base font size
} as const;

// Underbrace constants
const UNDERBRACE = {
  THICKNESS: 3,
  GAP_FROM_TARGET: 8,
  INTERNAL_GAP: 6,
  BRACE_GAP_MULTIPLIER: 2, // gap * 2 for left and right gaps
} as const;

// Highlight styling constants
const HIGHLIGHT = {
  RADIUS: 15,
  STROKE_WIDTH: 5,
  PADDING: 10,
  OPACITY: 0.3,
} as const;

// Arrow styling constants
const ARROW = {
  STROKE_WIDTH: 8,
  SIZE: 20,
  THIN_STROKE_WIDTH: 3,
  SMALL_SIZE: 15,
} as const;

// Bit block constants
const BIT_BLOCK = {
  GAP_SPACED: 40,
  GAP_NONE: 0,
  GAP_SMALL: 5,
  OFF_SCREEN_OFFSET: 200,
  BOX_SIZE: 70,        // matches Bit32Block default
  FONT_SIZE: FONT_SIZES.MEDIUM,       // matches Bit32Block default
  RADIUS: 5,           // bit box corner radius
  LINE_WIDTH: 2,       // bit box border width
} as const;

// Lens constants
const LENS = {
  RADIUS: 600,
  STROKE_WIDTH: 12,
  OFF_SCREEN_X: 1400,
  BACKGROUND_OPACITY: 0.2,
} as const;


// Data constants - removed since we use explicit 8-bit examples above

// Text content constants - computed from bit patterns
// TEXT_CONTENT now imported from utilities_8bitFloat

// Position calculation constants
const POSITIONING = {
  LABEL_OFFSET: 6,
  BRACE_OFFSET: 6,
  BIASED_FORMAT_OFFSET: 30,
  DUPLICATE_MOVEMENT_OFFSET: 300,
} as const;

//--------------------------------------------------------------------
// COMPONENT DEFINITIONS ----------------------------------------------
//--------------------------------------------------------------------


// LaTeX-based superscript component (much simpler and more accurate)
const Superscript = ({
  tex = '\\,\\times\\,2^{0}',  // default with thin spaces around ×, using base-2
  fontSize = FONT_SIZES.LARGE,
  color = Solarized.text,
  ref,
}: {
  tex?: string;
  fontSize?: number;
  color?: string;
  ref?: any;
}) => (
  <MyLatex
    ref={ref}
    fontSize={fontSize}
    fill={color}
    tex={tex}
  />
);


export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);
  
  //--------------------------------------------------------------------
  // 1.  BASIC STYLES & LENS CONSTANTS ---------------------------------
  //--------------------------------------------------------------------
  const FONT = { fontSize: FONT_SIZES.MEDIUM, fill: Solarized.text };

  //--------------------------------------------------------------------
  // 2.  π  BOX  --------------------------------------------------------
  //--------------------------------------------------------------------
  const piBox = createRef<Rect>();
  const piLayout = createRef<Layout>();
  
  view.add(
    <BoundingRect
      ref={piBox}
      contentRef={piLayout}
      y={SCREEN_POSITION.PI_BOX_Y}
      opacity={0}
    >
      <Layout ref={piLayout} layout alignItems={'center'} justifyContent={'center'}>
        <MyTxt text={FLOAT_8BIT_EXAMPLES.EXAMPLE_1.DISPLAY} {...FONT} />
      </Layout>
    </BoundingRect>,
  );

  //--------------------------------------------------------------------
  // 3.  SCI-NOTATION BOX  (each part wrapped in its own Rect) ----------
  //--------------------------------------------------------------------
  const sciBox = createRef<Rect>();
  const sciLayout = createRef<Layout>();
  const signHighlight = createRef<Rect>();
  const mantissaHi = createRef<Rect>();
  const exponentHi = createRef<Rect>();

  const signTxt = createRef<MyTxt>();
  const mantissaTxt = createRef<MyTxt>();
  const exponentTxt = createRef<Layout>();
  const exponentLatex = createRef<MyLatex>();
  const signLabel = createRef<MyTxt>();
  const mantissaLabel = createRef<MyTxt>();
  const exponentLabel = createRef<MyTxt>();

  view.add(
    <BoundingRect
      ref={sciBox}
      contentRef={sciLayout}
      y={SCREEN_POSITION.SCI_BOX_Y}
      opacity={0}
    >
      <Layout ref={sciLayout} layout direction={'row'} alignItems={'baseline'} gap={POSITIONING.LABEL_OFFSET}>
        {/* sign group */}
        <Layout>
          <MyTxt ref={signTxt} text={TEXT_CONTENT.SIGN_PLUS} {...FONT} />
          <Rect
            ref={signHighlight}
            layout={false}
            radius={HIGHLIGHT.RADIUS}
            stroke={Solarized.green}
            fill={`rgba(42,161,152,${HIGHLIGHT.OPACITY})`}
            lineWidth={HIGHLIGHT.STROKE_WIDTH}
            width={() => signTxt().width() + HIGHLIGHT.PADDING}
            height={() => signTxt().height() + HIGHLIGHT.PADDING}
            position={() => signTxt().position()}
            opacity={0}
            scale={0}
          />
        </Layout>

        {/* 0. ---------------------------------------------------------- */}
        <MyTxt text={TEXT_CONTENT.DECIMAL_POINT} {...FONT} />

        {/* mantissa group */}
        <Layout>
          <MyTxt ref={mantissaTxt} text={TEXT_CONTENT.MANTISSA_1} {...FONT} />
          <Rect
            ref={mantissaHi}
            layout={false}
            radius={HIGHLIGHT.RADIUS}
            stroke={Solarized.yellow}
            fill={`rgba(181,137,0,${HIGHLIGHT.OPACITY})`}
            lineWidth={HIGHLIGHT.STROKE_WIDTH}
            width={() => mantissaTxt().width() + HIGHLIGHT.PADDING}
            height={() => mantissaTxt().height() + HIGHLIGHT.PADDING}
            position={() => mantissaTxt().position()}
            opacity={0}
            scale={0}
          />
        </Layout>

        {/* exponent group with LaTeX base and superscript */}
        <Layout ref={exponentTxt} direction={'row'} alignItems={'baseline'}>
          <Superscript 
            tex={'\\,\\times\\,2'}
            fontSize={FONT_SIZES.MEDIUM} 
            color={Solarized.text}
          />
          {/* Wrap the superscript and its highlight in the same (non-layout) container */}
          <Layout layout={false}>
            <Superscript 
              ref={exponentLatex}
              tex={`^{${TEXT_CONTENT.EXPONENT_1}}`}
              fontSize={FONT_SIZES.MEDIUM} 
              color={Solarized.text}
            />
            <Rect
              ref={exponentHi}
              layout={false}
              radius={HIGHLIGHT.RADIUS}
              stroke={IEEE754_COLORS.exponent}
              fill={`rgba(211,54,130,${HIGHLIGHT.OPACITY})`}
              lineWidth={HIGHLIGHT.STROKE_WIDTH}
              width={() => exponentLatex().width() + HIGHLIGHT.PADDING}
              height={() => exponentLatex().height() + HIGHLIGHT.PADDING}
              position={() => exponentLatex().position()}
              opacity={0}
              scale={0}
            />
          </Layout>
        </Layout>
      </Layout>
    </BoundingRect>,
  );

  {/* exponentHi is now parented with exponentLatex above */}

  // Labels for the three parts
  view.add(
    <MyTxt
      ref={signLabel}
      text={TEXT_CONTENT.SIGN_LABEL}
      fontSize={FONT_SIZES.SMALL}
      fill={IEEE754_COLORS.sign}
      opacity={0}
    />
  );

  view.add(
    <MyTxt
      ref={mantissaLabel}
      text={TEXT_CONTENT.MANTISSA_LABEL}
      fontSize={FONT_SIZES.SMALL}
      fill={IEEE754_COLORS.mantissa}
      opacity={0}
    />
  );

  view.add(
    <MyTxt
      ref={exponentLabel}
      text={TEXT_CONTENT.EXPONENT_LABEL}
      fontSize={FONT_SIZES.SMALL}
      fill={IEEE754_COLORS.exponent}
      opacity={0}
    />
  );


  //--------------------------------------------------------------------
  // 4.  ARROW BETWEEN THE TWO BOXES ------------------------------------
  //--------------------------------------------------------------------
  const arrow = createRef<Line>();
  view.add(
    <Line
      ref={arrow}
      points={[
        [0, SCREEN_POSITION.ARROW_START_Y],
        [0, SCREEN_POSITION.ARROW_END_Y],
      ]}
      stroke={Solarized.text}
      lineWidth={ARROW.STROKE_WIDTH}
      endArrow
      arrowSize={ARROW.SIZE}
      opacity={0}
    />,
  );

  //--------------------------------------------------------------------
  // 5.  ANIMATION ------------------------------------------------------
  //--------------------------------------------------------------------
  /* phase 1 – show π ----------------------------------------------- */
  yield* piBox().opacity(1, TIMING.SLOW);
  yield* waitFor(TIMING.MEDIUM);

  /* phase 2 – arrow -------------------------------------------------- */
  yield* arrow().opacity(1, TIMING.MEDIUM);
  yield* waitFor(TIMING.FAST);

  /* phase 3 – scientific notation box ------------------------------ */
  yield* sciBox().opacity(1, TIMING.SLOW);
  yield* waitFor(TIMING.MEDIUM);

  /* phase 4 – focus and move to upper third ------------------------- */
  yield* all(
    piBox().opacity(0, TIMING.MEDIUM),
    arrow().opacity(0, TIMING.MEDIUM),
    sciLayout().scale(1.5, TIMING.EXTRA_SLOW), // scale the content instead of zooming
    sciBox().position.y(-view.size().y * SCREEN_POSITION.UPPER_THIRD_OFFSET, TIMING.EXTRA_SLOW),
  );

  /* phase 5 – pop highlights with labels --------------------------- */
  // Position labels now that sciBox is in its final position
  // Center mantissa label on mantissa highlight using moveTo in world space
  nextTo(mantissaLabel(), mantissaHi(), 'down', 100, 0);
  nextTo(signLabel(), signHighlight(), 'down', 100, 0);
  nextTo(exponentLabel(), exponentHi(), 'down', 0, 0);
  //yield* waitFor(0.001);
  alignTo(exponentLabel(), mantissaLabel(), 'up', 0, 0);
  //moveTo(exponentLabel(), mantissaLabel().position(), 0);
  // Then move it down below the highlight  
  
  yield* sequence(
     TIMING.DELAY_MEDIUM,
    all(
      signHighlight().opacity(1, 0),
      signHighlight().scale(1, TIMING.FAST, easeOutBack),
      signLabel().opacity(1, TIMING.FAST)
    ),
    all(
      mantissaHi().opacity(1, 0),
      mantissaHi().scale(1, TIMING.FAST, easeOutBack),
      mantissaLabel().opacity(1, TIMING.FAST)
    ),
    all(
      exponentHi().opacity(1, 0),
      exponentHi().scale(1, TIMING.FAST, easeOutBack),
      exponentLabel().opacity(1, TIMING.FAST)
    ),
  );

  yield* waitFor(TIMING.MEDIUM);

  /* phase 6 – erase labels ------------------------------------------ */
  yield* all(
    signLabel().opacity(0, TIMING.FAST),
    mantissaLabel().opacity(0, TIMING.FAST),
    exponentLabel().opacity(0, TIMING.FAST),
  );

  yield* waitFor(TIMING.SLOW);

  /* phase 7 – IEEE 754 bit representation ---------------------------- */
  // Create main bit block for 8-bit float example 1 (will be positioned on the right)
  const mainBitBlock = new Bit32Block(view, {
    position: new Vector2(view.size().x, 0), // Start off-screen, will move to right side
    style: 'default',
    gap: BIT_BLOCK.GAP_NONE
  });
  
  // Set to represent 8-bit float: 01110101 = 1.625
  mainBitBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  
  // Get references to groups for compatibility with existing animations
  const signGroup = () => mainBitBlock.getSignGroup();
  const exponentGroup = () => mainBitBlock.getExponentGroup();
  const mantissaGroup = () => mainBitBlock.getMantissaGroup();
  const bitGroupContainer = () => mainBitBlock.getNode();
  
  // Start invisible initially
  yield* mainBitBlock.setOpacity(0);

  // Animate boxes arriving from right and position below center
  yield* all(
    mainBitBlock.moveTo(new Vector2(0, 150), TIMING.SLOW), // Position below center
    mainBitBlock.fadeIn(TIMING.SLOW)
  );

  yield* waitFor(TIMING.FAST);

  // Add spacing between groups
  yield* mainBitBlock.setGaps(BIT_BLOCK.GAP_SPACED, BIT_BLOCK.GAP_NONE, TIMING.FAST);

  // Create braces and labels using LaTeX underbraces
  const signBitsLabel = createRef<MyTxt>();
  const exponentBitsLabel = createRef<MyTxt>();
  const mantissaBitsLabel = createRef<MyTxt>();
  
  const signBrace = createRef<MyLatex>();
  const exponentBrace = createRef<MyLatex>();
  const mantissaBrace = createRef<MyLatex>();

  // Create LaTeX braces that automatically match group widths
  view.add(<TeXUnderbraceRedraw container={view} ref={signBrace} target={signGroup} color={IEEE754_COLORS.sign} fontSize={40} gap={8} />);
  view.add(<TeXUnderbraceRedraw container={view} ref={exponentBrace} target={exponentGroup} color={IEEE754_COLORS.exponent} fontSize={40} gap={8} />);
  view.add(<TeXUnderbraceRedraw container={view} ref={mantissaBrace} target={mantissaGroup} color={IEEE754_COLORS.mantissa} fontSize={40} gap={8} />);

  view.add(<MyTxt ref={signBitsLabel} text={TEXT_CONTENT.SIGN_BITS_LABEL} fontSize={FONT_SIZES.TINY} fill={IEEE754_COLORS.sign} opacity={0} />);
  view.add(<MyTxt ref={exponentBitsLabel} text={TEXT_CONTENT.EXPONENT_BITS_LABEL} fontSize={FONT_SIZES.TINY} fill={IEEE754_COLORS.exponent} opacity={0} />);
  view.add(<MyTxt ref={mantissaBitsLabel} text={TEXT_CONTENT.MANTISSA_BITS_LABEL} fontSize={FONT_SIZES.TINY} fill={IEEE754_COLORS.mantissa} opacity={0} />);

  // Position labels below the braces
  nextTo(signBitsLabel(), signBrace(), 'down', POSITIONING.BRACE_OFFSET, 0);
  nextTo(exponentBitsLabel(), exponentBrace(), 'down', POSITIONING.BRACE_OFFSET, 0);
  nextTo(mantissaBitsLabel(), mantissaBrace(), 'down', POSITIONING.BRACE_OFFSET, 0);

  yield* waitFor(TIMING.FAST);

  // Show braces and labels
  yield* all(
    signBrace().opacity(1, TIMING.FAST),
    exponentBrace().opacity(1, TIMING.FAST),
    mantissaBrace().opacity(1, TIMING.FAST),
    signBitsLabel().opacity(1, TIMING.FAST),
    exponentBitsLabel().opacity(1, TIMING.FAST),
    mantissaBitsLabel().opacity(1, TIMING.FAST),
  );

  yield* waitFor(TIMING.SLOW);

  // Keep braces and labels visible during the flying animations
  // (They'll be hidden later after all the duplicated rectangles have animated)

  /* phase 8 – duplicate green box animation -------------------------- */
  // Create a duplicate of the green highlight box around the "+" sign
  const duplicateSignBox = createRef<Rect>();
  const duplicateText = createRef<MyTxt>();
  
  view.add(
    <Rect
      ref={duplicateSignBox}
      radius={15}
      stroke={Solarized.green}
      fill={'rgba(42,161,152,.3)'}
      lineWidth={5}
      width={() => signHighlight().width()}
      height={() => signHighlight().height()}
      position={() => view.worldToLocal().transformPoint(signHighlight().localToWorld().transformPoint({x: 0, y: 0}))}
      scale={() => signHighlight().scale()}
    >
      <MyTxt ref={duplicateText} text={'0'} fontSize={BIT_BLOCK.FONT_SIZE} fill={Solarized.text} opacity={0} />
    </Rect>
  );

  // Animate the duplicate box to the sign-bit position while transforming
  const transformDuration = TIMING.EXTRA_SLOW;
  
  yield* all(
    moveTo(duplicateSignBox(), signGroup(), transformDuration),
    duplicateSignBox().width(BIT_BLOCK.BOX_SIZE, transformDuration),
    duplicateSignBox().height(BIT_BLOCK.BOX_SIZE, transformDuration), 
    duplicateSignBox().radius(BIT_BLOCK.RADIUS, transformDuration),
    duplicateSignBox().lineWidth(BIT_BLOCK.LINE_WIDTH, transformDuration),
    duplicateText().opacity(1, transformDuration),
    duplicateText().fontSize(BIT_BLOCK.FONT_SIZE, transformDuration),
  );

  yield* waitFor(TIMING.MEDIUM);

  /* phase 9 – duplicate exponent box animation ---------------------- */
  // Create a duplicate of the yellow highlight box around the "¹" 
  const duplicateExponentBox = createRef<Rect>();
  const duplicateExponentTexts: MyTxt[] = [];
  
  view.add(
    <Rect
      ref={duplicateExponentBox}
      radius={15}
      stroke={IEEE754_COLORS.exponent}
      fill={`rgba(211,54,130,${HIGHLIGHT.OPACITY})`}
      lineWidth={5}
      width={() => exponentHi().width()}
      height={() => exponentHi().height()}
      position={() => view.worldToLocal().transformPoint(exponentHi().localToWorld().transformPoint({x: 0, y: 0}))}
      scale={() => exponentHi().scale()}
    />
  );

  // Create 4 individual text elements using the actual exponent bits from mainBitBlock
  const exponentBits = mainBitBlock.getBits().exponent;
  for (let i = 0; i < IEEE754_FIELDS.EXPONENT; i++) {
    const textRef = createRef<MyTxt>();
    duplicateExponentBox().add(
      <MyTxt ref={textRef} text={exponentBits[i]} fontSize={BIT_BLOCK.FONT_SIZE} fill={Solarized.text} opacity={0} />
    );
    duplicateExponentTexts.push(textRef());
  }

  // Animate the duplicate box to the exponent group position while transforming into 4 boxes
  const exponentWidth = exponentGroup().width();
  const exponentHeight = exponentGroup().height();
  
  yield* all(
    moveTo(duplicateExponentBox(), exponentGroup(), 1.2),
    duplicateExponentBox().width(exponentWidth, 1.2),
    duplicateExponentBox().height(exponentHeight, 1.2),
    duplicateExponentBox().radius(5, 1.2),
    duplicateExponentBox().lineWidth(2, 1.2),
    ...duplicateExponentTexts.map((text, i) => all(
      text.opacity(1, 1.2),
      text.position([
        -exponentWidth/2 + (i + 0.5) * (exponentWidth/IEEE754_FIELDS.EXPONENT), // spread across width
        0
      ], 1.2)
    ))
  );

  yield* waitFor(1);

  /* phase 10 – duplicate mantissa box animation --------------------- */
  // Create a duplicate of the yellow highlight box around "314159265"
  const duplicateMantissaBox = createRef<Rect>();
  const duplicateMantissaTexts: MyTxt[] = [];
  
  view.add(
    <Rect
      ref={duplicateMantissaBox}
      radius={15}
      stroke={Solarized.yellow}
      fill={'rgba(181,137,0,.3)'}
      lineWidth={5}
      width={() => mantissaHi().width()}
      height={() => mantissaHi().height()}
      position={() => view.worldToLocal().transformPoint(mantissaHi().localToWorld().transformPoint({x: 0, y: 0}))}
      scale={() => mantissaHi().scale()}
    />
  );

  // Create 3 individual text elements using the actual mantissa bits from mainBitBlock
  const mantissaBits = mainBitBlock.getBits().mantissa;
  for (let i = 0; i < IEEE754_FIELDS.MANTISSA; i++) {
    const textRef = createRef<MyTxt>();
    duplicateMantissaBox().add(
      <MyTxt ref={textRef} text={mantissaBits[i]} fontSize={BIT_BLOCK.FONT_SIZE} fill={Solarized.text} opacity={0} />
    );
    duplicateMantissaTexts.push(textRef());
  }

  // Animate the duplicate box to the mantissa group position while transforming into 3 boxes
  const mantissaWidth = mantissaGroup().width();
  const mantissaHeight = mantissaGroup().height();
  
  yield* all(
    moveTo(duplicateMantissaBox(), mantissaGroup(), 1.2),
    duplicateMantissaBox().width(mantissaWidth, 1.2),
    duplicateMantissaBox().height(mantissaHeight, 1.2),
    duplicateMantissaBox().radius(5, 1.2),
    duplicateMantissaBox().lineWidth(2, 1.2),
    ...duplicateMantissaTexts.map((text, i) => all(
      text.opacity(1, 1.2),
      text.position([
        -mantissaWidth/2 + (i + 0.5) * (mantissaWidth/IEEE754_FIELDS.MANTISSA), // spread across width
        0
      ], 1.2)
    ))
  );

  yield* waitFor(1);

  // Now hide braces and labels after all flying animations are complete
  yield* all(
    signBrace().opacity(0, TIMING.FAST),
    exponentBrace().opacity(0, TIMING.FAST),
    mantissaBrace().opacity(0, TIMING.FAST),
    signBitsLabel().opacity(0, TIMING.FAST),
    exponentBitsLabel().opacity(0, TIMING.FAST),
    mantissaBitsLabel().opacity(0, TIMING.FAST),
  );

  yield* waitFor(TIMING.MEDIUM);

  /* phase 11 – add biased format text and arrows -------------------- */
  // Add "biased format" text below the red exponent boxes
  const biasedFormatText = createRef<MyTxt>();
  view.add(
    <MyTxt 
      ref={biasedFormatText}
      text={'biased format'}
      fontSize={32}
      fill={IEEE754_COLORS.exponent}
      opacity={0}
    />
  );
  
  // Position below the exponent group
  nextTo(biasedFormatText(), duplicateExponentBox(), 'down', 30, 0);
  
  // Create arrows from top boxes to bottom boxes using proper coordinate transforms
  const exponentArrow = createRef<Line>();
  const mantissaArrow = createRef<Line>();
  
  view.add(
    <Line
      ref={exponentArrow}
      stroke={IEEE754_COLORS.exponent}
      lineWidth={3}
      endArrow
      arrowSize={15}
      opacity={0}
      points={() => {
        const startPoint = view.worldToLocal().transformPoint(exponentHi().localToWorld().transformPoint({x: 0, y: exponentHi().height()/2}));
        const endPoint = view.worldToLocal().transformPoint(duplicateExponentBox().localToWorld().transformPoint({x: 0, y: -duplicateExponentBox().height()/2 - 15}));
        return [startPoint, endPoint];
      }}
    />
  );
  
  view.add(
    <Line
      ref={mantissaArrow}
      stroke={Solarized.yellow}
      lineWidth={3}
      endArrow
      arrowSize={15}
      opacity={0}
      points={() => {
        const startPoint = view.worldToLocal().transformPoint(mantissaHi().localToWorld().transformPoint({x: 0, y: mantissaHi().height()/2}));
        const endPoint = view.worldToLocal().transformPoint(duplicateMantissaBox().localToWorld().transformPoint({x: 0, y: -duplicateMantissaBox().height()/2 - 15}));
        return [startPoint, endPoint];
      }}
    />
  );
  
  // Show "biased format" text first
  yield* biasedFormatText().opacity(1, TIMING.MEDIUM);
  yield* waitFor(1);
  
  // Then show the arrows
  yield* all(
    exponentArrow().opacity(1, TIMING.MEDIUM),
    mantissaArrow().opacity(1, TIMING.MEDIUM),
  );

  yield* waitFor(TIMING.SLOW);

  /* phase 12 – comparison animation --------------------------------- */
  // First, erase everything except the 32 bit-blocks (signGroup, exponentGroup, mantissaGroup)
  const elementsToHide = [
    sciBox(), signHighlight(), mantissaHi(), exponentHi(),
    duplicateSignBox(), duplicateExponentBox(), duplicateMantissaBox(),
    biasedFormatText(), exponentArrow(), mantissaArrow()
  ];
  yield* all(...elementsToHide.map(el => el.opacity(0, TIMING.MEDIUM)));

  // Make the main bit blocks gray and snap together (remove gaps)
  yield* mainBitBlock.snapTogether(TIMING.FAST);

  yield* waitFor(TIMING.MEDIUM);
});
