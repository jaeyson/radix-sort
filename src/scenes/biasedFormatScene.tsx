import { Layout, makeScene2D, Rect, Node } from '@motion-canvas/2d';
import {
  all,
  createRef,
  linear,
  waitFor,
  easeInOutCubic,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // ─────────────────────────────────────────────────────────
  // 1.  Constants & helpers
  // ─────────────────────────────────────────────────────────
  const SQUARE_SIZE = 600;
  const COLUMN_WIDTH = SQUARE_SIZE / 2;
  const ROW_HEIGHT = 60;
  const FONT_SIZE = 42;
  
  const TOTAL_HEIGHT = 256 * ROW_HEIGHT;   // 256 rows: 128 … –127
  
  // helper: centre‑of‑row‑in‑container (y ↑ is negative)
  const rowCentre = (index: number) =>
    -TOTAL_HEIGHT / 2 + (index + 0.5) * ROW_HEIGHT;
  
  // index of the number we want centred at the very start (the value 0)
  const ZERO_INDEX = 128;
  
  // *** FIX ***  initial offset so "0" is centred, not –126
  const INITIAL_Y = -rowCentre(ZERO_INDEX);   // –30 with the current sizes

  // Main square container
  const mainSquare = createRef<Rect>();
  const maskGroup = createRef<Node>();
  const columnsContainer = createRef<Layout>();
  const leftColumn = createRef<Layout>();
  const rightColumn = createRef<Layout>();

  view.add(
    <Node ref={maskGroup} cache>
      {/* Background square */}
      <Rect
        ref={mainSquare}
        size={SQUARE_SIZE}
        radius={20}
        stroke={Solarized.blue}
        lineWidth={4}
        fill={Solarized.base3}
      />
      
      {/* Columns container */}
      <Layout
        ref={columnsContainer}
        layout
        direction={'row'}
        width={SQUARE_SIZE}
        height={TOTAL_HEIGHT}
        y={INITIAL_Y}
      >
        {/* Left column - 8-bit strings */}
        <Layout
          ref={leftColumn}
          layout
          direction={'column'}
          width={COLUMN_WIDTH}
          height={TOTAL_HEIGHT}
          alignItems={'center'}
          gap={0}
        />
        
        {/* Right column - numbers */}
        <Layout
          ref={rightColumn}
          layout
          direction={'column'}
          width={COLUMN_WIDTH}
          height={TOTAL_HEIGHT}
          alignItems={'center'}
          gap={0}
        />
      </Layout>
      
      {/* Mask to clip content to square bounds */}
      <Rect
        size={SQUARE_SIZE}
        radius={20}
        fill={'#ffffff'}
        compositeOperation={'destination-in'}
      />
    </Node>
  );

  // References for text elements
  const bitStringRefs: ReturnType<typeof createRef<MyTxt>>[] = [];
  const numberRefs: ReturnType<typeof createRef<MyTxt>>[] = [];

  // Generate content - numbers from 128 to -127
  // Let's verify: index 0 = 128, index 1 = 127, ..., index 128 = 0, ..., index 255 = -127
  for (let i = 128; i >= -127; i--) {
    const currentIndex = 128 - i; // So when i=0, currentIndex=128
    
    const bitRef = createRef<MyTxt>();
    const numRef = createRef<MyTxt>();
    
    bitStringRefs.push(bitRef);
    numberRefs.push(numRef);
    
    // Left column - bit strings (initially empty)
    leftColumn().add(
      <MyTxt
        ref={bitRef}
        text={''}
        fontSize={FONT_SIZE}
        fill={Solarized.text}
        height={ROW_HEIGHT}
        opacity={0}
      />
    );
    
    // Right column - numbers (initially hidden)
    rightColumn().add(
      <MyTxt
        ref={numRef}
        text={i.toString()}
        fontSize={FONT_SIZE}
        fill={Solarized.text}
        height={ROW_HEIGHT}
        opacity={0}
      />
    );
  }

  // Format label above the square
  const formatLabel = createRef<MyTxt>();
  view.add(
    <MyTxt
      ref={formatLabel}
      text={''}
      fontSize={48}
      fill={Solarized.blue}
      y={-SQUARE_SIZE / 2 - 60}
      opacity={0}
    />
  );

  // Dots and boundary indicators
  const dotsTop = createRef<MyTxt>();
  const dotsBottom = createRef<MyTxt>();
  const number127 = createRef<MyTxt>();
  const numberMinus126 = createRef<MyTxt>();

  view.add(
    <>
      <MyTxt
        ref={dotsTop}
        text={'⋮'}
        fontSize={FONT_SIZE}
        fill={Solarized.text}
        x={COLUMN_WIDTH / 2}
        y={-SQUARE_SIZE / 2 - 40}
        opacity={0}
      />
      <MyTxt
        ref={number127}
        text={'128'}
        fontSize={FONT_SIZE}
        fill={Solarized.text}
        x={COLUMN_WIDTH / 2}
        y={-SQUARE_SIZE / 2 - 80}
        opacity={0}
      />
      <MyTxt
        ref={dotsBottom}
        text={'⋮'}
        fontSize={FONT_SIZE}
        fill={Solarized.text}
        x={COLUMN_WIDTH / 2}
        y={SQUARE_SIZE / 2 + 40}
        opacity={0}
      />
      <MyTxt
        ref={numberMinus126}
        text={'-127'}
        fontSize={FONT_SIZE}
        fill={Solarized.text}
        x={COLUMN_WIDTH / 2}
        y={SQUARE_SIZE / 2 + 80}
        opacity={0}
      />
    </>
  );

  // Helper function for two's complement
  function toTwosComplement(num: number): string {
    if (num >= 0) return num.toString(2).padStart(8, '0');
    const positive = Math.abs(num);
    const binary = positive.toString(2).padStart(8, '0');
    let inverted = '';
    for (let bit of binary) {
      inverted += bit === '0' ? '1' : '0';
    }
    let carry = 1;
    let result = '';
    for (let i = 7; i >= 0; i--) {
      const bit = parseInt(inverted[i]);
      const sum = bit + carry;
      result = (sum % 2) + result;
      carry = Math.floor(sum / 2);
    }
    return result;
  }

  // Animation sequence
  yield* waitFor(0.5);
  
  // Phase 1: Show all numbers with 0 centered
  yield* all(
    ...numberRefs.map(ref => ref().opacity(1, 0.8))
  );
  
  yield* waitFor(0.5);
  
  // Phase 2: Show dots and -127 below
  yield* all(
    dotsBottom().opacity(1, 0.5),
    numberMinus126().opacity(1, 0.5),
  );
  
  yield* waitFor(1);
  
  // Phase 3: Show dots and 128 above
  yield* all(
    dotsTop().opacity(1, 0.5),
    number127().opacity(1, 0.5),
  );
  
  yield* waitFor(1);
  
  // Phase 4: Hide boundary indicators
  yield* all(
    dotsTop().opacity(0, 0.5),
    dotsBottom().opacity(0, 0.5),
    number127().opacity(0, 0.5),
    numberMinus126().opacity(0, 0.5),
  );
  
  yield* waitFor(0.5);
  
  // Phase 5: Show "Standard format" label
  formatLabel().text('Standard format');
  yield* formatLabel().opacity(1, 0.8);
  
  yield* waitFor(1);
  
  // Phase 6: Show all positive bit strings at once (0 to 128)
  for (let i = 0; i <= 128; i++) {
    const index = 128 - i;
    bitStringRefs[index]().text(i.toString(2).padStart(8, '0'));
  }
  
  yield* all(
    ...bitStringRefs.slice(0, 129).map(ref => ref().opacity(1, 0.8))
  );
  
  yield* waitFor(1);
  
  // Phase 7: Rotate until 128 is in the middle
  // Phase 7 – scroll until 128 (row 0) is centred
  const position128 = -rowCentre(0);
  yield* columnsContainer().position.y(position128, 2, easeInOutCubic);
  
  yield* waitFor(1);
  
  // Phase 8: Cyclicity - show negative numbers appearing above current view
  // First make them visible but they'll appear above 128 since they're higher in the column
  yield* all(
    ...numberRefs.slice(129).map(ref => ref().opacity(1, 0.8))
  );
  
  yield* waitFor(1);
  
  // Phase 9: Add bit strings to ALL numbers (-127 to 128) in standard format  
  for (let i = -127; i < 0; i++) {
    const index = 128 - i;
    bitStringRefs[index]().text(toTwosComplement(i));
  }
  
  yield* all(
    ...bitStringRefs.slice(129).map(ref => ref().opacity(1, 0.8))
  );
  
  yield* waitFor(1);
  
  // Phase 10: Continue scrolling upward through the cycle: 128 → -127 → -126 → ... → 0
  // Scroll to -127 (row 255), then continue up to 0
  const positionMinus127 = -rowCentre(255);
  yield* columnsContainer().position.y(positionMinus127, 2, easeInOutCubic);
  
  yield* waitFor(0.5);
  
  // Continue scrolling up to 0 (completing the cycle)
  yield* columnsContainer().position.y(INITIAL_Y, 2, easeInOutCubic);
  
  yield* waitFor(1.5);
  
  // Phase 11: Change to "Biased format" and erase bit strings
  yield* formatLabel().text('Biased format', 0.8);
  
  yield* all(
    ...bitStringRefs.map(ref => ref().opacity(0, 0.5))
  );
  
  yield* waitFor(0.5);
  
  // Phase 12: Shift so -127 is at very bottom
  // Phase 12 – scroll until –127 (row 255) sits on the bottom edge
  const minus127Bottom =
    (SQUARE_SIZE / 2 - ROW_HEIGHT / 2)   // pixel‑y of the square's lower boundary
    - rowCentre(255);
  yield* columnsContainer().position.y(minus127Bottom, 2, easeInOutCubic);
  
  yield* waitFor(0.5);
  
  // Phase 13: Show biased format bit strings progressively
  // Start with -127 = "00000000"
  const minus127Index = 255;
  bitStringRefs[minus127Index]().text('00000000');
  yield* bitStringRefs[minus127Index]().opacity(1, 0.3);
  
  yield* waitFor(0.5);
  
  // Then -126 = "00000001"
  const minus126Index = 254;
  bitStringRefs[minus126Index]().text('00000001');
  yield* bitStringRefs[minus126Index]().opacity(1, 0.3);
  
  yield* waitFor(0.5);
  
  // Show all the rest at once
  for (let i = -125; i <= 128; i++) {
    const index = 128 - i;
    const biasedValue = i + 127;  // Use bias of 127, not 128
    bitStringRefs[index]().text(biasedValue.toString(2).padStart(8, '0'));
  }
  
  yield* all(
    ...bitStringRefs.slice(0, 254).map(ref => ref().opacity(1, 1.0))
  );
  
  yield* waitFor(1);
  
  // Phase 14: Scroll to show progression - finish with 128 at top
  const position128AtTop = 
    (-SQUARE_SIZE / 2 + ROW_HEIGHT / 2)   // pixel-y of the square's upper boundary
    - rowCentre(0);                       // position of row 0 (where 128 is)
  yield* columnsContainer().position.y(position128AtTop, 3, easeInOutCubic);
  
  yield* waitFor(2);
});