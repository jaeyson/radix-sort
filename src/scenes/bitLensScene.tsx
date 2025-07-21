import { Circle, Line, Layout, Node, makeScene2D } from '@motion-canvas/2d';
import {
  all,
  createRef,
  delay,
  easeInOutCubic,
  useRandom,
  Vector2,
  waitFor,
  ThreadGenerator,
  linear,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

// Scene constants
const LENS_RADIUS = 300;
const LENS_STROKE = 12;
const TOTAL_DURATION = 30; // scene length for spawning bits - extended to 30s
const SPAWN_INTERVAL = 0.33; // every 0.33s = 3 per second
const BIT_SPEED = 180; // pixels per second (constant speed) - slightly slower
const BIT_COUNT = Math.floor(TOTAL_DURATION / SPAWN_INTERVAL); // 90 strings total
const PHASE_DURATION = 15; // each phase lasts 15 seconds

// Float encoding function: 0.B2B3B4B5 * 2^-(B0B1)
function encodeAsFloat(bits: string): string {
  const B0 = parseInt(bits[0]);
  const B1 = parseInt(bits[1]);
  const B2 = parseInt(bits[2]);
  const B3 = parseInt(bits[3]);
  const B4 = parseInt(bits[4]);
  const B5 = parseInt(bits[5]);
  
  // Exponent: -(B0B1) in binary = -(B0*2 + B1)
  const exponent = -(B0 * 2 + B1);
  
  // Mantissa: 0.B2B3B4B5 in binary
  const mantissa = (B2 * 0.5) + (B3 * 0.25) + (B4 * 0.125) + (B5 * 0.0625);
  
  // Final value: mantissa * 2^exponent
  const floatValue = mantissa * Math.pow(2, exponent);
  
  // Format to reasonable decimal places
  return floatValue.toFixed(4);
}

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  const rand = useRandom();

  // ---- Containers ---------------------------------------------------------
  const bitsContainer = createRef<Node>();
  const eraseCircle = createRef<Circle>();
  const intsMaskGroup = createRef<Node>();
  const intsContainer = createRef<Node>();
  const floatsMaskGroup = createRef<Node>();
  const floatsContainer = createRef<Node>();
  const lens = createRef<Layout>();
  const maskCircle = createRef<Circle>();
  const floatsMaskCircle = createRef<Circle>();

  // Layer 1: Bit strings (removed cache to fix composite operations)
  view.add(
    <Node ref={bitsContainer}>
      {/* All bit strings will be added here */}
    </Node>
  );

  // Layer 2: Hole cutter as separate node to ensure proper compositing
  view.add(
    <Circle
      ref={eraseCircle}
      size={LENS_RADIUS * 2}
      fill={'#000000'} // black will cut a hole
      compositeOperation={'destination-out'}
      position={() => lens().position()}
    />
  );

  // Layer 3: Opaque background to block any bleed-through
  view.add(
    <Circle
      size={LENS_RADIUS * 2}
      fill={Solarized.background} // Opaque background color
      position={() => lens().position()}
    />
  );

  // Layer 4: Lens area with integers and bluish background (Phase 1)
  view.add(
    <Node ref={intsMaskGroup} cache>
      {/* Bluish background circle */}
      <Circle
        size={LENS_RADIUS * 2}
        fill={'rgba(38, 139, 210, 0.2)'} // background + 20% blue opacity
        position={() => lens().position()}
      />
      {/* Integers go here */}
      <Node ref={intsContainer} />
      {/* Circular mask - clip everything to lens shape */}
      <Circle
        ref={maskCircle}
        size={LENS_RADIUS * 2}
        fill={'#ffffff'}
        compositeOperation={'destination-in'}
        position={() => lens().position()}
      />
    </Node>
  );

  // Layer 5: Lens area with floats and reddish background (Phase 2)
  view.add(
    <Node ref={floatsMaskGroup} cache opacity={0}>
      {/* Reddish background circle */}
      <Circle
        size={LENS_RADIUS * 2}
        fill={'rgba(220, 50, 47, 0.2)'} // background + 20% red opacity
        position={() => lens().position()}
      />
      {/* Floats go here */}
      <Node ref={floatsContainer} />
      {/* Circular mask - clip everything to lens shape */}
      <Circle
        ref={floatsMaskCircle}
        size={LENS_RADIUS * 2}
        fill={'#ffffff'}
        compositeOperation={'destination-in'}
        position={() => lens().position()}
      />
    </Node>
  );

  // Visual lens (outline + handle) - starts blue, changes to red in phase 2
  const lensCircle = createRef<Circle>();
  const lensHandle = createRef<Line>();
  
  view.add(
    <Layout ref={lens} cache>
      <Circle
        ref={lensCircle}
        size={LENS_RADIUS * 2}
        stroke={Solarized.blue}
        lineWidth={LENS_STROKE}
        fill={'rgba(38, 139, 210, 0.20)'}
      />
      <Line
        ref={lensHandle}
        points={[
          [LENS_RADIUS * 0.7, LENS_RADIUS * 0.7],
          [LENS_RADIUS * 1.7, LENS_RADIUS * 1.7],
        ]}
        stroke={Solarized.blue}
        lineWidth={LENS_STROKE}
        lineCap="round"
      />
    </Layout>,
  );

  // ---- Bit strings & corresponding integers ------------------------------
  const bitAnims: ThreadGenerator[] = [];

  // Semi-random line distribution system
  const NUM_LINES = 12; // split screen into 12 horizontal lines
  const LINE_HEIGHT = 800 / NUM_LINES; // screen height divided by lines
  const LINE_POSITIONS = Array.from({length: NUM_LINES}, (_, i) => 
    -400 + (i * LINE_HEIGHT) + (LINE_HEIGHT / 2) // center of each line
  );
  
  // Track recently used lines to avoid repetition
  const recentLines: number[] = [];
  
  function getRandomLine(): number {
    let attempts = 0;
    let lineIndex: number;
    
    do {
      lineIndex = rand.nextInt(0, NUM_LINES);
      attempts++;
    } while (recentLines.includes(lineIndex) && attempts < 20);
    
    // Add to recent lines and maintain max size of 3
    recentLines.push(lineIndex);
    if (recentLines.length > 3) {
      recentLines.shift(); // remove oldest
    }
    
    return lineIndex;
  }

  for (let i = 0; i < BIT_COUNT; i++) {
    const spawnDelay = i * SPAWN_INTERVAL;

    const value = rand.nextInt(0, 64);
    const bits = value.toString(2).padStart(6, '0');

    const startX = 1100; // consistent entry point off-screen right (not visible)
    const endX = -1400; // exit off-screen left - push even further to fully disappear
    const distance = startX - endX;
    const duration = distance / BIT_SPEED; // ensures constant speed
    
    // Use semi-random line positioning
    const lineIndex = getRandomLine();
    const y = LINE_POSITIONS[lineIndex];

    const bitRef = createRef<MyTxt>();
    bitsContainer().add(
      <MyTxt ref={bitRef} text={bits} fontSize={60} position={[startX, y]} />,
    );

    // Add integer representation
    intsContainer().add(
      <MyTxt
        text={`${value}`}
        fontSize={60}
        position={() => bitRef().position()}
      />,
    );

    // Add float representation  
    const floatValue = encodeAsFloat(bits);
    floatsContainer().add(
      <MyTxt
        text={floatValue}
        fontSize={60}
        position={() => bitRef().position()}
      />,
    );

    // Animate with delay so that spawning is staggered without blocking
    bitAnims.push(
      delay(spawnDelay, bitRef().position([endX, y], duration, linear)),
    );
  }

  // ---- Launch animations --------------------------------------------------

  // Parallel thread: all bit-string movements
  const bitsThread = all(...bitAnims);

  // Lens wandering path with phase transition
  function* wander(): ThreadGenerator {
    // PHASE 1: Blue lens with integers (0-15s)
    yield* waitFor(3); // Wait before lens appears
    
    // Move to initial position
    const initialTarget = new Vector2(rand.nextInt(-500, 500), rand.nextInt(-300, 300));
    yield* lens().position(initialTarget, 1.0, easeInOutCubic);
    
    // Phase 1 movement pattern (until 15s mark)
    const phase1Duration = PHASE_DURATION - 3; // remaining time in phase 1
    const phase1Cycles = Math.floor(phase1Duration / 2);
    
    for (let i = 0; i < phase1Cycles; i++) {
      yield* waitFor(1.0); // 1 second stay
      const target = new Vector2(rand.nextInt(-500, 500), rand.nextInt(-300, 300));
      yield* lens().position(target, 1.0, easeInOutCubic); // 1 second move
    }
    
    // PHASE TRANSITION: Blue lens fades out, red lens fades in
    yield* all(
      intsMaskGroup().opacity(0, 1.0), // fade out integers
      lensCircle().stroke(Solarized.red, 1.0), // change lens to red
      lensHandle().stroke(Solarized.red, 1.0),
      lensCircle().fill('rgba(220, 50, 47, 0.20)', 1.0), // red tint
      floatsMaskGroup().opacity(1, 1.0), // fade in floats
    );
    
    // PHASE 2: Red lens with floats (15-30s)
    const phase2Cycles = Math.floor(PHASE_DURATION / 2);
    
    for (let i = 0; i < phase2Cycles; i++) {
      yield* waitFor(1.0); // 1 second stay
      const target = new Vector2(rand.nextInt(-500, 500), rand.nextInt(-300, 300));
      yield* lens().position(target, 1.0, easeInOutCubic); // 1 second move
    }
    
    // Hold at last position until animation ends
    yield* waitFor(2);
  }

  // Run bit movements and lens wander concurrently – scene ends when both complete
  yield* all(bitsThread, wander());

  // Final pause for a beat
  yield* waitFor(2);
}); 