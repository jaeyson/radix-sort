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

import { Solarized } from '../utilities';
import { LensSystem } from '../utilities_lens';
import { nextTo, alignTo, moveTo } from '../utilities_moving';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);
  
  //--------------------------------------------------------------------
  // 1.  BASIC STYLES & LENS CONSTANTS ---------------------------------
  //--------------------------------------------------------------------
  const FONT = { fontSize: 72, fill: Solarized.text };
  const LENS_RADIUS = 500; // Larger lens to cover most of the screen
  const LENS_STROKE = 12;

  //--------------------------------------------------------------------
  // 2.  π  BOX  --------------------------------------------------------
  //--------------------------------------------------------------------
  const piBox = createRef<Rect>();
  const piLayout = createRef<Layout>();
  
  view.add(
    <Rect
      ref={piBox}
      radius={30}
      stroke={Solarized.blue}
      lineWidth={5}
      fill={Solarized.base3}
      width={() => piLayout().width() + 120}
      height={() => piLayout().height() + 80}
      y={-200}
      opacity={0}
    >
      <Layout ref={piLayout} layout alignItems={'center'} justifyContent={'center'}>
        <Txt text={'31.4159265'} {...FONT} />
      </Layout>
    </Rect>,
  );

  //--------------------------------------------------------------------
  // 3.  SCI-NOTATION BOX  (each part wrapped in its own Rect) ----------
  //--------------------------------------------------------------------
  const sciBox = createRef<Rect>();
  const sciLayout = createRef<Layout>();
  const signHighlight = createRef<Rect>();
  const mantissaHi = createRef<Rect>();
  const exponentHi = createRef<Rect>();

  const signTxt = createRef<Txt>();
  const mantissaTxt = createRef<Txt>();
  const exponentTxt = createRef<Txt>();
  const signLabel = createRef<Txt>();
  const mantissaLabel = createRef<Txt>();
  const exponentLabel = createRef<Txt>();

  view.add(
    <Rect
      ref={sciBox}
      radius={30}
      stroke={Solarized.blue}
      lineWidth={5}
      fill={Solarized.base3}
      width={() => sciLayout().width() + 120}
      height={() => sciLayout().height() + 80}
      y={200}
      opacity={0}
    >
      <Layout ref={sciLayout} layout direction={'row'} alignItems={'baseline'} gap={6}>
        {/* sign group */}
        <Layout>
          <Txt ref={signTxt} text={'+'} {...FONT} />
          <Rect
            ref={signHighlight}
            layout={false}
            radius={15}
            stroke={Solarized.green}
            fill={'rgba(42,161,152,.3)'}
            lineWidth={5}
            width={() => signTxt().width() + 10}
            height={() => signTxt().height() + 10}
            position={() => signTxt().position()}
            opacity={0}
            scale={0}
          />
        </Layout>

        {/* 0. ---------------------------------------------------------- */}
        <Txt text={'0.'} {...FONT} />

        {/* mantissa group */}
        <Layout>
          <Txt ref={mantissaTxt} text={'314159265'} {...FONT} />
          <Rect
            ref={mantissaHi}
            layout={false}
            radius={15}
            stroke={Solarized.yellow}
            fill={'rgba(181,137,0,.3)'}
            lineWidth={5}
            width={() => mantissaTxt().width() + 10}
            height={() => mantissaTxt().height() + 10}
            position={() => mantissaTxt().position()}
            opacity={0}
            scale={0}
          />
        </Layout>

        {/* × 10 -------------------------------------------------------- */}
        <Txt text={' × 10'} {...FONT} />

        {/* exponent group */}
        <Layout>
          <Txt ref={exponentTxt} text={'²'} {...FONT} />
          <Rect
            ref={exponentHi}
            layout={false}
            radius={15}
            stroke={Solarized.red}
            fill={'rgba(220,50,47,.3)'}
            lineWidth={5}
            width={() => exponentTxt().width() + 10}
            height={() => exponentTxt().height() + 10}
            position={() => exponentTxt().position()}
            opacity={0}
            scale={0}
          />
        </Layout>
      </Layout>
    </Rect>,
  );

  // Labels for the three parts
  view.add(
    <Txt
      ref={signLabel}
      text={'sign'}
      fontSize={40}
      fill={Solarized.green}
      opacity={0}
    />
  );

  view.add(
    <Txt
      ref={mantissaLabel}
      text={'mantissa'}
      fontSize={40}
      fill={Solarized.yellow}
      opacity={0}
    />
  );

  view.add(
    <Txt
      ref={exponentLabel}
      text={'exponent'}
      fontSize={40}
      fill={Solarized.red}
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
        [0, -50],
        [0, 50],
      ]}
      stroke={Solarized.text}
      lineWidth={8}
      endArrow
      arrowSize={20}
      opacity={0}
    />,
  );

  //--------------------------------------------------------------------
  // 5.  ANIMATION ------------------------------------------------------
  //--------------------------------------------------------------------
  /* phase 1 – show π ----------------------------------------------- */
  yield* piBox().opacity(1, 0.8);
  yield* waitFor(1.2);

  /* phase 2 – arrow -------------------------------------------------- */
  yield* arrow().opacity(1, 0.6);
  yield* waitFor(0.6);

  /* phase 3 – scientific notation box ------------------------------ */
  yield* sciBox().opacity(1, 0.8);
  yield* waitFor(1.5);

  /* phase 4 – focus and move to upper third ------------------------- */
  yield* all(
    piBox().opacity(0, 0.6),
    arrow().opacity(0, 0.6),
    view.scale(1.5, 1.2), // zoom in
    sciBox().position.y(-view.size().y / 6, 0.6), // move to upper third (height/6 from center)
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
     0.2,
    all(
      signHighlight().opacity(1, 0),
      signHighlight().scale(1, 0.4, easeOutBack),
      signLabel().opacity(1, 0.4)
    ),
    all(
      mantissaHi().opacity(1, 0),
      mantissaHi().scale(1, 0.4, easeOutBack),
      mantissaLabel().opacity(1, 0.4)
    ),
    all(
      exponentHi().opacity(1, 0),
      exponentHi().scale(1, 0.4, easeOutBack),
      exponentLabel().opacity(1, 0.4)
    ),
  );

  yield* waitFor(1.5);

  /* phase 6 – erase labels ------------------------------------------ */
  yield* all(
    signLabel().opacity(0, 0.5),
    mantissaLabel().opacity(0, 0.5),
    exponentLabel().opacity(0, 0.5),
  );

  yield* waitFor(2);

  /* phase 7 – IEEE 754 bit representation ---------------------------- */
  // Create containers for the three groups: sign(1), exponent(8), mantissa(23)
  const signGroup = createRef<Layout>();
  const exponentGroup = createRef<Layout>();
  const mantissaGroup = createRef<Layout>();
  const bitGroupContainer = createRef<Layout>();
  
  // Refs for individual boxes to change colors later
  const signBox = createRef<Rect>();
  const exponentBoxes: Rect[] = [];
  const mantissaBoxes: Rect[] = [];
  
  view.add(
    <Layout 
      ref={bitGroupContainer}
      layout
      direction={'row'}
      gap={0}
      x={view.size().x} // start off-screen right
      y={view.size().y / 6} // original vertical offset
    >
      {/* Sign bit group (1 bit) */}
      <Layout ref={signGroup} layout direction={'row'} gap={0}>
        <Rect
          ref={signBox}
          width={35}
          height={35}
          radius={5}
          stroke={Solarized.base01}
          lineWidth={2}
          fill={Solarized.base2}
        />
      </Layout>
      
      {/* Exponent group (8 bits) */}
      <Layout ref={exponentGroup} layout direction={'row'} gap={0} />
      
      {/* Mantissa group (23 bits) */}
      <Layout ref={mantissaGroup} layout direction={'row'} gap={0} />
    </Layout>
  );

  // Create exponent boxes
  for (let i = 0; i < 8; i++) {
    const box = createRef<Rect>();
    exponentGroup().add(
      <Rect
        ref={box}
        width={35}
        height={35}
        radius={5}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={Solarized.base2}
      />
    );
    exponentBoxes.push(box());
  }

  // Create mantissa boxes  
  for (let i = 0; i < 23; i++) {
    const box = createRef<Rect>();
    mantissaGroup().add(
      <Rect
        ref={box}
        width={35}
        height={35}
        radius={5}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={Solarized.base2}
      />
    );
    mantissaBoxes.push(box());
  }

  // Animate boxes arriving from right
  yield* bitGroupContainer().x(0, 1.2);

  yield* waitFor(0.5);

  // Add spacing between groups
  yield* all(
    signGroup().gap(0, 0.5),
    exponentGroup().gap(0, 0.5),
    mantissaGroup().gap(0, 0.5),
    bitGroupContainer().gap(40, 0.5), // increase gap between groups
  );

  // Create braces and labels (create them earlier)
  const signBitsBrace = createRef<Txt>();
  const exponentBitsBrace = createRef<Txt>();
  const mantissaBitsBrace = createRef<Txt>();
  const signBitsLabel = createRef<Txt>();
  const exponentBitsLabel = createRef<Txt>();
  const mantissaBitsLabel = createRef<Txt>();

  view.add(<Txt ref={signBitsBrace} text={'{'} fontSize={40} fill={Solarized.green} opacity={0} rotation={90} />);
  view.add(<Txt ref={exponentBitsBrace} text={'{'} fontSize={40} fill={Solarized.red} opacity={0} rotation={90} />);
  view.add(<Txt ref={mantissaBitsBrace} text={'{'} fontSize={40} fill={Solarized.yellow} opacity={0} rotation={90} />);

  view.add(<Txt ref={signBitsLabel} text={'1 bit'} fontSize={28} fill={Solarized.green} opacity={0} />);
  view.add(<Txt ref={exponentBitsLabel} text={'8 bits'} fontSize={28} fill={Solarized.red} opacity={0} />);
  view.add(<Txt ref={mantissaBitsLabel} text={'23 bits'} fontSize={28} fill={Solarized.yellow} opacity={0} />);

  // Position braces and labels using utilities_moving
  nextTo(signBitsBrace(), signGroup(), 'down', 0, 0);
  nextTo(signBitsLabel(), signBitsBrace(), 'down', 0, 0);

  nextTo(exponentBitsBrace(), exponentGroup(), 'down', 0, 0);
  nextTo(exponentBitsLabel(), exponentBitsBrace(), 'down', 0, 0);

  nextTo(mantissaBitsBrace(), mantissaGroup(), 'down', 0, 0);
  nextTo(mantissaBitsLabel(), mantissaBitsBrace(), 'down', 0, 0);

  yield* waitFor(0.5);

  // Show braces and labels
  yield* all(
    signBitsBrace().opacity(1, 0.5),
    exponentBitsBrace().opacity(1, 0.5),
    mantissaBitsBrace().opacity(1, 0.5),
    signBitsLabel().opacity(1, 0.5),
    exponentBitsLabel().opacity(1, 0.5),
    mantissaBitsLabel().opacity(1, 0.5),
  );

  yield* waitFor(2);

  // Hide braces and labels
  yield* all(
    signBitsBrace().opacity(0, 0.5),
    exponentBitsBrace().opacity(0, 0.5),
    mantissaBitsBrace().opacity(0, 0.5),
    signBitsLabel().opacity(0, 0.5),
    exponentBitsLabel().opacity(0, 0.5),
    mantissaBitsLabel().opacity(0, 0.5),
  );

  yield* waitFor(1);

  /* phase 8 – duplicate green box animation -------------------------- */
  // Create a duplicate of the green highlight box around the "+" sign
  const duplicateSignBox = createRef<Rect>();
  const duplicateText = createRef<Txt>();
  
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
      <Txt ref={duplicateText} text={'0'} fontSize={72} fill={Solarized.text} opacity={0} />
    </Rect>
  );

  // Animate the duplicate box to the sign-bit position while transforming
  yield* all(
    moveTo(duplicateSignBox(), signGroup(), 1.2),
    duplicateSignBox().width(35, 1.2), // match the bit box size
    duplicateSignBox().height(35, 1.2), // match the bit box size
    duplicateSignBox().radius(5, 1.2),
    duplicateSignBox().lineWidth(2, 1.2),
    duplicateText().opacity(1, 1.2),
    duplicateText().fontSize(24, 1.2), // smaller text to fit in the 35x35 box
  );

  yield* waitFor(1);

  /* phase 9 – duplicate exponent box animation ---------------------- */
  // Create a duplicate of the yellow highlight box around the "¹" 
  const duplicateExponentBox = createRef<Rect>();
  const duplicateExponentTexts: Txt[] = [];
  
  view.add(
    <Rect
      ref={duplicateExponentBox}
      radius={15}
      stroke={Solarized.red}
      fill={'rgba(220,50,47,.3)'}
      lineWidth={5}
      width={() => exponentHi().width()}
      height={() => exponentHi().height()}
      position={() => view.worldToLocal().transformPoint(exponentHi().localToWorld().transformPoint({x: 0, y: 0}))}
      scale={() => exponentHi().scale()}
    />
  );

  // Create 8 individual text elements for the bits "10000011"
  const exponentBits = "10000011";
  for (let i = 0; i < 8; i++) {
    const textRef = createRef<Txt>();
    duplicateExponentBox().add(
      <Txt ref={textRef} text={exponentBits[i]} fontSize={24} fill={Solarized.text} opacity={0} />
    );
    duplicateExponentTexts.push(textRef());
  }

  // Animate the duplicate box to the exponent group position while transforming into 8 boxes
  const exponentWidth = exponentGroup().width();
  const exponentHeight = 35;
  
  yield* all(
    moveTo(duplicateExponentBox(), exponentGroup(), 1.2),
    duplicateExponentBox().width(exponentWidth, 1.2),
    duplicateExponentBox().height(exponentHeight, 1.2),
    duplicateExponentBox().radius(5, 1.2),
    duplicateExponentBox().lineWidth(2, 1.2),
    ...duplicateExponentTexts.map((text, i) => all(
      text.opacity(1, 1.2),
      text.position([
        -exponentWidth/2 + (i + 0.5) * (exponentWidth/8), // spread across width
        0
      ], 1.2)
    ))
  );

  yield* waitFor(1);

  /* phase 10 – duplicate mantissa box animation --------------------- */
  // Create a duplicate of the yellow highlight box around "314159265"
  const duplicateMantissaBox = createRef<Rect>();
  const duplicateMantissaTexts: Txt[] = [];
  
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

  // Create 23 individual text elements for the bits "11110110100100111110000"
  const mantissaBits = "11110110100100111110000";
  for (let i = 0; i < 23; i++) {
    const textRef = createRef<Txt>();
    duplicateMantissaBox().add(
      <Txt ref={textRef} text={mantissaBits[i]} fontSize={24} fill={Solarized.text} opacity={0} />
    );
    duplicateMantissaTexts.push(textRef());
  }

  // Animate the duplicate box to the mantissa group position while transforming into 23 boxes
  const mantissaWidth = mantissaGroup().width();
  const mantissaHeight = 35;
  
  yield* all(
    moveTo(duplicateMantissaBox(), mantissaGroup(), 1.2),
    duplicateMantissaBox().width(mantissaWidth, 1.2),
    duplicateMantissaBox().height(mantissaHeight, 1.2),
    duplicateMantissaBox().radius(5, 1.2),
    duplicateMantissaBox().lineWidth(2, 1.2),
    ...duplicateMantissaTexts.map((text, i) => all(
      text.opacity(1, 1.2),
      text.position([
        -mantissaWidth/2 + (i + 0.5) * (mantissaWidth/23), // spread across width
        0
      ], 1.2)
    ))
  );

  yield* waitFor(1);

  /* phase 11 – add biased format text and arrows -------------------- */
  // Add "biased format" text below the red exponent boxes
  const biasedFormatText = createRef<Txt>();
  view.add(
    <Txt 
      ref={biasedFormatText}
      text={'biased format'}
      fontSize={32}
      fill={Solarized.red}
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
      stroke={Solarized.red}
      lineWidth={3}
      endArrow
      arrowSize={15}
      opacity={0}
      points={() => {
        const startPoint = view.worldToLocal().transformPoint(exponentHi().localToWorld().transformPoint({x: 0, y: exponentHi().height()/2}));
        const endPoint = view.worldToLocal().transformPoint(duplicateExponentBox().localToWorld().transformPoint({x: 0, y: -duplicateExponentBox().height()/2}));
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
        const endPoint = view.worldToLocal().transformPoint(duplicateMantissaBox().localToWorld().transformPoint({x: 0, y: -duplicateMantissaBox().height()/2}));
        return [startPoint, endPoint];
      }}
    />
  );
  
  // Show "biased format" text first
  yield* biasedFormatText().opacity(1, 0.8);
  yield* waitFor(1);
  
  // Then show the arrows
  yield* all(
    exponentArrow().opacity(1, 0.8),
    mantissaArrow().opacity(1, 0.8),
  );

  yield* waitFor(2);

  /* phase 12 – comparison animation --------------------------------- */
  // First, erase everything except the 32 bit-blocks (signGroup, exponentGroup, mantissaGroup)
  yield* all(
    sciBox().opacity(0, 0.8),
    signHighlight().opacity(0, 0.8),
    mantissaHi().opacity(0, 0.8),
    exponentHi().opacity(0, 0.8),
    duplicateSignBox().opacity(0, 0.8),
    duplicateExponentBox().opacity(0, 0.8),
    duplicateMantissaBox().opacity(0, 0.8),
    biasedFormatText().opacity(0, 0.8),
    exponentArrow().opacity(0, 0.8),
    mantissaArrow().opacity(0, 0.8),
  );

  // Make the bit blocks gray
  const lowerSignBoxes: Rect[] = [];
  const lowerExponentBoxes: Rect[] = [];
  const lowerMantissaBoxes: Rect[] = [];
  
  // Get references to existing boxes
  signGroup().children().forEach((child, i) => {
    if (child instanceof Rect) lowerSignBoxes.push(child);
  });
  exponentGroup().children().forEach((child, i) => {
    if (child instanceof Rect) lowerExponentBoxes.push(child);
  });
  mantissaGroup().children().forEach((child, i) => {
    if (child instanceof Rect) lowerMantissaBoxes.push(child);
  });

  // Make all boxes gray (no background, just gray border and text)
  yield* all(
    ...lowerSignBoxes.map(box => all(
      box.fill('rgba(0,0,0,0)', 0.5), // transparent background
      box.stroke(Solarized.base01, 0.5) // gray border
    )),
    ...lowerExponentBoxes.map(box => all(
      box.fill('rgba(0,0,0,0)', 0.5),
      box.stroke(Solarized.base01, 0.5)
    )),
    ...lowerMantissaBoxes.map(box => all(
      box.fill('rgba(0,0,0,0)', 0.5),
      box.stroke(Solarized.base01, 0.5)
    )),
  );

  yield* waitFor(1);

  // Create new 32-bit blocks above (for a smaller number like e ≈ 2.718)
  const upperBitContainer = createRef<Layout>();
  const upperSignGroup = createRef<Layout>();
  const upperExponentGroup = createRef<Layout>();
  const upperMantissaGroup = createRef<Layout>();

  view.add(
    <Layout ref={upperBitContainer} layout direction={'row'} gap={5} y={-150} opacity={0}>
      <Layout ref={upperSignGroup} layout direction={'row'} gap={0} />
      <Layout ref={upperExponentGroup} layout direction={'row'} gap={0} />
      <Layout ref={upperMantissaGroup} layout direction={'row'} gap={0} />
    </Layout>
  );

  const upperSignBoxes: Rect[] = [];
  const upperExponentBoxes: Rect[] = [];
  const upperMantissaBoxes: Rect[] = [];

  // Create upper sign box (1 bit) - e is positive so 0
  const upperSignBox = createRef<Rect>();
  upperSignGroup().add(
    <Rect
      ref={upperSignBox}
      width={35}
      height={35}
      radius={5}
      stroke={Solarized.base01}
      lineWidth={2}
      fill={'rgba(0,0,0,0)'}
    >
      <Txt text={'0'} fontSize={24} fill={Solarized.text} />
    </Rect>
  );
  upperSignBoxes.push(upperSignBox());

  // Create upper exponent boxes (8 bits) - e ≈ 2.718 → 1.359... × 2^1 → biased exp = 1+127 = 128 = 10000000
  const upperExponentBits = "10000000";
  for (let i = 0; i < 8; i++) {
    const box = createRef<Rect>();
    upperExponentGroup().add(
      <Rect
        ref={box}
        width={35}
        height={35}
        radius={5}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <Txt text={upperExponentBits[i]} fontSize={24} fill={Solarized.text} />
      </Rect>
    );
    upperExponentBoxes.push(box());
  }

  // Create upper mantissa boxes (23 bits) - for e ≈ 2.718
  const upperMantissaBits = "01011110111110000101010";
  for (let i = 0; i < 23; i++) {
    const box = createRef<Rect>();
    upperMantissaGroup().add(
      <Rect
        ref={box}
        width={35}
        height={35}
        radius={5}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <Txt text={upperMantissaBits[i]} fontSize={24} fill={Solarized.text} />
      </Rect>
    );
    upperMantissaBoxes.push(box());
  }

  // Animate the new blocks arriving from the right
  upperBitContainer().x(800);
  yield* all(
    upperBitContainer().opacity(1, 0.6),
    upperBitContainer().x(0, 1.2),
  );

  yield* waitFor(1);

  // Create background container for the lens system
  const lensBackgroundContainer = createRef<Node>();
  view.add(
    <Node ref={lensBackgroundContainer}>
      {/* This contains both upper and lower bit containers */}
      {upperBitContainer()}
      {bitGroupContainer()}
    </Node>
  );

  // Create the new lens system
  const lensSystem = new LensSystem(view, lensBackgroundContainer(), {
    radius: LENS_RADIUS,
    stroke: LENS_STROKE,
    color: 'red',
    initialPosition: new Vector2(-1200, 0)
  });

  // Create float interpretation content
  const floatContentContainer = createRef<Node>();
  const floatSignGroup = createRef<Layout>();
  const floatExponentGroup = createRef<Layout>();
  const floatMantissaGroup = createRef<Layout>();
  const floatLowerSignGroup = createRef<Layout>();
  const floatLowerExponentGroup = createRef<Layout>();
  const floatLowerMantissaGroup = createRef<Layout>();
  
  view.add(
    <Node ref={floatContentContainer}>
      {/* Upper bit container with colors */}
      <Layout layout direction={'row'} gap={5} y={-150}>
        <Layout ref={floatSignGroup} layout direction={'row'} gap={0} />
        <Layout ref={floatExponentGroup} layout direction={'row'} gap={0} />
        <Layout ref={floatMantissaGroup} layout direction={'row'} gap={0} />
      </Layout>
      
      {/* Lower bit container with colors */}
      <Layout layout direction={'row'} gap={5} y={0}>
        <Layout ref={floatLowerSignGroup} layout direction={'row'} gap={0} />
        <Layout ref={floatLowerExponentGroup} layout direction={'row'} gap={0} />
        <Layout ref={floatLowerMantissaGroup} layout direction={'row'} gap={0} />
      </Layout>
      
      {/* Float value labels */}
      <Txt text={'2.71828'} fontSize={48} fill={Solarized.text} y={-100} />
      <Txt text={'31.4159'} fontSize={48} fill={Solarized.text} y={100} />
      <Txt text={'<'} fontSize={72} fill={Solarized.text} x={0} y={0} rotation={90} />
    </Node>
  );

  // Create colored float interpretation blocks
  // Upper sign box (green)
  floatSignGroup().add(
    <Rect width={35} height={35} radius={5} fill={Solarized.green} stroke={Solarized.base01} lineWidth={2}>
      <Txt text={'0'} fontSize={24} fill={Solarized.text} />
    </Rect>
  );

  // Upper exponent boxes (red)
  for (let i = 0; i < 8; i++) {
    floatExponentGroup().add(
      <Rect width={35} height={35} radius={5} fill={Solarized.red} stroke={Solarized.base01} lineWidth={2}>
        <Txt text={upperExponentBits[i]} fontSize={24} fill={Solarized.text} />
      </Rect>
    );
  }

  // Upper mantissa boxes (yellow)
  for (let i = 0; i < 23; i++) {
    floatMantissaGroup().add(
      <Rect width={35} height={35} radius={5} fill={Solarized.yellow} stroke={Solarized.base01} lineWidth={2}>
        <Txt text={upperMantissaBits[i]} fontSize={24} fill={Solarized.text} />
      </Rect>
    );
  }

  // Lower sign box (green)
  floatLowerSignGroup().add(
    <Rect width={35} height={35} radius={5} fill={Solarized.green} stroke={Solarized.base01} lineWidth={2}>
      <Txt text={'0'} fontSize={24} fill={Solarized.text} />
    </Rect>
  );

  // Lower exponent boxes (red) - 10π ≈ 31.416 → 1.96125 × 2^4 → biased exp = 4+127 = 131 = 10000011
  const lowerExponentBits = "10000011";
  for (let i = 0; i < 8; i++) {
    floatLowerExponentGroup().add(
      <Rect width={35} height={35} radius={5} fill={Solarized.red} stroke={Solarized.base01} lineWidth={2}>
        <Txt text={lowerExponentBits[i]} fontSize={24} fill={Solarized.text} />
      </Rect>
    );
  }

  // Lower mantissa boxes (yellow) - for 10π ≈ 31.416
  const lowerMantissaBits = "11110101001111000110101";
  for (let i = 0; i < 23; i++) {
    floatLowerMantissaGroup().add(
      <Rect width={35} height={35} radius={5} fill={Solarized.yellow} stroke={Solarized.base01} lineWidth={2}>
        <Txt text={lowerMantissaBits[i]} fontSize={24} fill={Solarized.text} />
      </Rect>
    );
  }

  // Create integer interpretation content
  const intContentContainer = createRef<Node>();
  view.add(
    <Node ref={intContentContainer}>
      {/* Integer value labels */}
      <Txt text={'1074340905'} fontSize={40} fill={Solarized.text} y={-100} />
      <Txt text={'1107067329'} fontSize={40} fill={Solarized.text} y={100} />
      <Txt text={'<'} fontSize={72} fill={Solarized.text} x={0} y={0} rotation={90} />
    </Node>
  );

  // Add layers to the lens system
  lensSystem.addLayer({
    name: 'floats',
    backgroundColor: 'rgba(220, 50, 47, 0.2)', // red tint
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
    lensSystem.show(0.8),
    lensSystem.moveTo(new Vector2(0, 0), 1.5),
    lensSystem.switchToLayer('floats', 0.8)
  );

  yield* waitFor(2);

  // Move lens off-screen and switch to blue for integer interpretation
  yield* lensSystem.moveTo(new Vector2(1200, 0), 1.5);
  
  yield* waitFor(0.5);

  // Change to blue lens and move from left for integer interpretation
  yield* all(
    lensSystem.changeColor('blue', 0.5),
    lensSystem.moveTo(new Vector2(-1200, 0), 0) // instantly move to left
  );

  // Blue lens moves in and shows integer interpretation
  yield* all(
    lensSystem.moveTo(new Vector2(0, 0), 1.5),
    lensSystem.switchToLayer('integers', 0.8)
  );

  yield* waitFor(2);

  // Blue lens moves away
  yield* lensSystem.moveTo(new Vector2(1200, 0), 1.5);

  yield* waitFor(1);

  /* phase 13 – fade everything out ---------------------------------- */
  yield* all(
    bitGroupContainer().opacity(0, 1),
    upperBitContainer().opacity(0, 1),
    lensSystem.hide(1),
    view.scale(1, 1),
  );
});