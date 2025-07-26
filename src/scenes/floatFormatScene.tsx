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

import { Solarized, TIMING } from '../utilities';
import { LensSystem } from '../utilities_lens';
import { Bit32Block, IEEE754_COLORS, IEEE754_FIELDS } from '../utilities_bit32';
import { MyTxt, MyLatex } from '../utilities_text';
import { nextTo, alignTo, moveTo, toEdge } from '../utilities_moving';
import { BoundingRect, TeXUnderbraceRedraw } from '../utilities_components';

//--------------------------------------------------------------------
// ANIMATION CONSTANTS -----------------------------------------------
//--------------------------------------------------------------------

// ===================================================================
// 8-BIT FLOAT CONSTANTS - ALL VALUES COMPUTED FROM THESE PATTERNS
// ===================================================================

// Primary 8-bit patterns for our examples
const EXAMPLE_1_BITS = '01000101'; // Must be positive (starts with 0) - gives 3.250
const EXAMPLE_2_BITS = '01001010'; // Must be positive (starts with 0) - changed to positive

// Computed values from the bit patterns
function decode8BitFloat(bits: string) {
  console.assert(bits.length === 8, `Bit string must be 8 bits, got ${bits.length}`);
  console.assert(bits[0] === '0', `Example must be positive (sign bit = 0), got ${bits[0]}`);
  
  const sign = parseInt(bits[0]);
  const exponentBits = bits.substring(1, 5);
  const mantissaBits = bits.substring(5, 8);
  
  const exponentValue = parseInt(exponentBits, 2);
  const mantissaValue = parseInt(mantissaBits, 2);
  const bias = 7;
  const actualExponent = exponentValue - bias;
  
  // Calculate mantissa in decimal (fractional part after implicit 1)
  const mantissaFraction = mantissaValue / 8.0; // 3 bits = 2^3 = 8
  const mantissaDecimal = 1.0 + mantissaFraction; // Add implicit 1
  
  // Calculate final float value
  const floatValue = Math.pow(2, actualExponent) * mantissaDecimal;
  
  return {
    BINARY: bits,
    SIGN: bits[0],
    EXPONENT: exponentBits,
    MANTISSA: mantissaBits,
    EXPONENT_DECIMAL: exponentValue,
    EXPONENT_UNBIASED: actualExponent,
    MANTISSA_DECIMAL: mantissaDecimal,
    MANTISSA_FRACTION: mantissaFraction,
    FLOAT_VALUE: floatValue,
    DISPLAY: floatValue < 0.001 ? floatValue.toFixed(6) : floatValue.toFixed(3)
  };
}

// Computed examples
const FLOAT_8BIT_EXAMPLES = {
  EXAMPLE_1: decode8BitFloat(EXAMPLE_1_BITS),
  EXAMPLE_2: decode8BitFloat(EXAMPLE_2_BITS)
} as const;

// Assertions to ensure examples are positive
console.assert(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.SIGN === '0', 'Example 1 must be positive');
console.assert(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.SIGN === '0', 'Example 2 must be positive');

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


// Typography constants
const FONT_SIZES = {
  MAIN: 72,
  LABEL: 40,
  BIT_LABEL: 28,
  BRACE: 40,
  FLOAT_VALUE: 48,
  INT_VALUE: 40,
  BIASED_FORMAT: 32,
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
  FONT_SIZE: 48,       // matches Bit32Block default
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
const TEXT_CONTENT = {
  SIGN_PLUS: '+',
  DECIMAL_POINT: '',
  EXPONENT_BASE: ' × 2',
  SIGN_LABEL: 'sign',
  MANTISSA_LABEL: 'mantissa', 
  EXPONENT_LABEL: 'exponent',
  SIGN_BITS_LABEL: '1 bit',
  EXPONENT_BITS_LABEL: '4 bits',
  MANTISSA_BITS_LABEL: '3 bits',
  BIASED_FORMAT: 'biased format',
  BRACE_LEFT: '{',
  BRACE_RIGHT: '}',
  COMPARISON_LESS: '<',
  // Computed values from bit patterns
  FLOAT_EXAMPLE_1: FLOAT_8BIT_EXAMPLES.EXAMPLE_1.DISPLAY,
  FLOAT_EXAMPLE_2: FLOAT_8BIT_EXAMPLES.EXAMPLE_2.DISPLAY,
  INT_EXAMPLE_1: parseInt(EXAMPLE_1_BITS, 2).toString(), // Binary to decimal
  INT_EXAMPLE_2: parseInt(EXAMPLE_2_BITS, 2).toString(), // Binary to decimal
  EXPONENT_1: FLOAT_8BIT_EXAMPLES.EXAMPLE_1.EXPONENT_UNBIASED.toString(),
  EXPONENT_2: FLOAT_8BIT_EXAMPLES.EXAMPLE_2.EXPONENT_UNBIASED.toString(),
  MANTISSA_1: FLOAT_8BIT_EXAMPLES.EXAMPLE_1.MANTISSA_DECIMAL.toFixed(3),
  MANTISSA_2: FLOAT_8BIT_EXAMPLES.EXAMPLE_2.MANTISSA_DECIMAL.toFixed(3),
} as const;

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
  fontSize = FONT_SIZES.MAIN,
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
  const FONT = { fontSize: FONT_SIZES.MAIN, fill: Solarized.text };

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
            fontSize={FONT_SIZES.MAIN} 
            color={Solarized.text}
          />
          <Superscript 
            ref={exponentLatex}
            tex={`^{${TEXT_CONTENT.EXPONENT_1}}`}
            fontSize={FONT_SIZES.MAIN} 
            color={Solarized.text}
          />
        </Layout>
      </Layout>
    </BoundingRect>,
  );

  {/* highlight that hugs the entire exponent LaTeX */}
  view.add(
    <Rect
      ref={exponentHi}
      layout={false}
      radius={HIGHLIGHT.RADIUS}
      stroke={IEEE754_COLORS.exponent}
      fill={`rgba(211,54,130,${HIGHLIGHT.OPACITY})`}
      lineWidth={HIGHLIGHT.STROKE_WIDTH}
      width={() => exponentLatex().width() + HIGHLIGHT.PADDING}
      height={() => exponentLatex().height() + HIGHLIGHT.PADDING}
      // follow the exponent LaTeX in world space
      position={() =>
        view.worldToLocal().transformPoint(
          exponentLatex().localToWorld().transformPoint({x: 0, y: 0})
        )
      }
      opacity={0}
      scale={0}
    />
  );

  // Labels for the three parts
  view.add(
    <MyTxt
      ref={signLabel}
      text={TEXT_CONTENT.SIGN_LABEL}
      fontSize={FONT_SIZES.LABEL}
      fill={IEEE754_COLORS.sign}
      opacity={0}
    />
  );

  view.add(
    <MyTxt
      ref={mantissaLabel}
      text={TEXT_CONTENT.MANTISSA_LABEL}
      fontSize={FONT_SIZES.LABEL}
      fill={IEEE754_COLORS.mantissa}
      opacity={0}
    />
  );

  view.add(
    <MyTxt
      ref={exponentLabel}
      text={TEXT_CONTENT.EXPONENT_LABEL}
      fontSize={FONT_SIZES.LABEL}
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
    view.scale(1.5, TIMING.EXTRA_SLOW), // zoom in
    sciBox().position.y(-view.size().y * SCREEN_POSITION.UPPER_THIRD_OFFSET, TIMING.MEDIUM),
  );

  /* phase 5 – pop highlights with labels --------------------------- */
  // Position labels now that sciBox is in its final position
  nextTo(signLabel(), signTxt(), 'down', 0, 0);
  alignTo(signLabel(), sciBox(), 'down', 0, 0);
  nextTo(mantissaLabel(), mantissaTxt(), 'down', 0, 0);
  alignTo(mantissaLabel(), sciBox(), 'down', 0, 0);
  nextTo(exponentLabel(), exponentTxt(), 'down', 0, 0);
  alignTo(exponentLabel(), sciBox(), 'down', 0, 0);
  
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

  view.add(<MyTxt ref={signBitsLabel} text={TEXT_CONTENT.SIGN_BITS_LABEL} fontSize={FONT_SIZES.BIT_LABEL} fill={IEEE754_COLORS.sign} opacity={0} />);
  view.add(<MyTxt ref={exponentBitsLabel} text={TEXT_CONTENT.EXPONENT_BITS_LABEL} fontSize={FONT_SIZES.BIT_LABEL} fill={IEEE754_COLORS.exponent} opacity={0} />);
  view.add(<MyTxt ref={mantissaBitsLabel} text={TEXT_CONTENT.MANTISSA_BITS_LABEL} fontSize={FONT_SIZES.BIT_LABEL} fill={IEEE754_COLORS.mantissa} opacity={0} />);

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

  // Move the existing main block to the left edge and upper area
  yield* mainBitBlock.moveTo(new Vector2(0, -view.size().y * 0.15), TIMING.SLOW);
  
  // Align to left edge of screen with consistent visual gap
  toEdge(mainBitBlock.getLayout(), 'left', 50, 0, {container: null, viewForWorldEdges: view, gapMode: 'screen'});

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
  
  // Animate the new blocks arriving from the right
  yield* rightBitBlock.slideIn('right', 1.2);
  
  // Align to right edge of screen with consistent visual gap
  toEdge(rightBitBlock.getLayout(), 'right', 50, 0, {container: null, viewForWorldEdges: view, gapMode: 'screen'});

  yield* waitFor(1);

  // Create background container for the lens system
  const lensBackgroundContainer = createRef<Node>();
  view.add(
    <Node ref={lensBackgroundContainer}>
      {/* This contains both left and right bit containers */}
      {bitGroupContainer()}
      {rightBitContainer()}
    </Node>
  );

  // Create the new lens system
  const lensSystem = new LensSystem(view, lensBackgroundContainer(), {
    radius: LENS.RADIUS,
    stroke: LENS.STROKE_WIDTH,
    color: 'red',
    initialPosition: new Vector2(-1200, 0)
  });

  // Create float interpretation content using Bit32Block  
  const floatLeftBlock = new Bit32Block(view, {
    position: new Vector2(0, -view.size().y * 0.15),
    style: 'colored',
    gap: 5
  });
  floatLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  toEdge(floatLeftBlock.getLayout(), 'left', 50, 0, {container: null, viewForWorldEdges: view, gapMode: 'screen'});
  
  const floatRightBlock = new Bit32Block(view, {
    position: new Vector2(0, view.size().y * 0.15),
    style: 'colored', 
    gap: 5
  });
  floatRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  toEdge(floatRightBlock.getLayout(), 'right', 50, 0, {container: null, viewForWorldEdges: view, gapMode: 'screen'});
  
  // Create uncolored bit blocks for blue lens (integer interpretation)
  const intLeftBlock = new Bit32Block(view, {
    position: new Vector2(0, -view.size().y * 0.15),
    style: 'default',
    gap: 0  // no gaps between bit groups for integer interpretation
  });
  intLeftBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_1.BINARY);
  toEdge(intLeftBlock.getLayout(), 'left', 50, 0, {container: null, viewForWorldEdges: view, gapMode: 'screen'});
  
  const intRightBlock = new Bit32Block(view, {
    position: new Vector2(0, view.size().y * 0.15),
    style: 'default',
    gap: 0  // no gaps between bit groups for integer interpretation
  });
  intRightBlock.setFrom8BitBinary(FLOAT_8BIT_EXAMPLES.EXAMPLE_2.BINARY);
  toEdge(intRightBlock.getLayout(), 'right', 50, 0, {container: null, viewForWorldEdges: view, gapMode: 'screen'});

  // Start with all lens blocks hidden, they'll be shown when their respective lens is active
  yield* all(
    floatLeftBlock.setOpacity(0),
    floatRightBlock.setOpacity(0),
    intLeftBlock.setOpacity(0),
    intRightBlock.setOpacity(0)
  );
  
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
  yield* all(
    lensSystem.show(TIMING.MEDIUM),
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('floats', 0), // instant switch to show background immediately
    // Show the colored bit blocks behind the red lens
    floatLeftBlock.setOpacity(1, TIMING.MEDIUM),
    floatRightBlock.setOpacity(1, TIMING.MEDIUM)
  );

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
    lensSystem.moveTo(new Vector2(LENS.OFF_SCREEN_X, 0), TIMING.SLOW),
    // Hide floating point labels
    floatLeftLabel().opacity(0, TIMING.MEDIUM),
    floatRightLabel().opacity(0, TIMING.MEDIUM),
    comparisonSymbol().opacity(0, TIMING.MEDIUM)
  );
  
  yield* waitFor(TIMING.FAST);

  // Change to blue lens and move from left for integer interpretation
  yield* all(
    lensSystem.changeColor('blue', TIMING.FAST),
    lensSystem.moveTo(new Vector2(-LENS.OFF_SCREEN_X, 0), 0) // instantly move to left
  );

  // Blue lens moves in and shows integer interpretation
  yield* all(
    lensSystem.moveTo(new Vector2(0, 0), TIMING.SLOW),
    lensSystem.switchToLayer('integers', 0), // instant switch to show background immediately
    // Hide the colored bit blocks from red lens
    floatLeftBlock.setOpacity(0, TIMING.MEDIUM),
    floatRightBlock.setOpacity(0, TIMING.MEDIUM),
    // Show the uncolored bit blocks behind blue lens
    intLeftBlock.setOpacity(1, TIMING.MEDIUM),
    intRightBlock.setOpacity(1, TIMING.MEDIUM)
  );

  yield* waitFor(TIMING.SLOW);

  // Blue lens moves away
  yield* lensSystem.moveTo(new Vector2(LENS.OFF_SCREEN_X, 0), TIMING.SLOW);

  yield* waitFor(TIMING.MEDIUM);

  /* phase 13 – final comparison summary ------------------------------- */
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

  /* phase 14 – fade everything out ---------------------------------- */
  yield* all(
    bitGroupContainer().opacity(0, TIMING.MEDIUM),
    rightBitContainer().opacity(0, TIMING.MEDIUM),
    lensSystem.hide(TIMING.MEDIUM),
    finalComparison().opacity(0, TIMING.MEDIUM),
    asFloatsLabel().opacity(0, TIMING.MEDIUM),
    asIntegersLabel().opacity(0, TIMING.MEDIUM),
    view.scale(1, TIMING.MEDIUM),
  );
});