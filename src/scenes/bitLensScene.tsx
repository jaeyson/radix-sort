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
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

// Scene constants
const LENS_RADIUS = 300;
const LENS_STROKE = 12;
const SPAWN_INTERVAL = 0.1; // spawn quickly
const BIT_COUNT = 20; // about 20 bit strings as requested
const ARRIVAL_DURATION = 0.8; // time for bit strings to arrive at their positions
const ARRIVAL_PHASE_DURATION = 5; // time for all strings to arrive
const LENS_PHASE_DURATION = 25; // remaining time for lens movement
const PHASE_DURATION = 12.5; // each lens phase (blue/red) lasts 12.5 seconds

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
      opacity={0}
    />
  );

  // Layer 3: Opaque background to block any bleed-through
  const opaqueBackground = createRef<Circle>();
  view.add(
    <Circle
      ref={opaqueBackground}
      size={LENS_RADIUS * 2}
      fill={Solarized.background} // Opaque background color
      position={() => lens().position()}
      opacity={0}
    />
  );

  // Layer 4: Lens area with integers and bluish background (Phase 1)
  view.add(
    <Node ref={intsMaskGroup} cache opacity={0}>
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
    <Layout ref={lens} cache opacity={0}>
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
  const occupiedPositions: Vector2[] = [];
  const MIN_X_DISTANCE = 150; // Minimum x distance between bit strings on same line
  
  // Define 12 horizontal lines
  const NUM_LINES = 12;
  const Y_MIN = -400;
  const Y_MAX = 400;
  const Y_SPACING = (Y_MAX - Y_MIN) / (NUM_LINES - 1);
  const Y_LINES: number[] = [];
  
  for (let i = 0; i < NUM_LINES; i++) {
    Y_LINES.push(Y_MIN + i * Y_SPACING);
  }
  
  function isColliding(candidate: Vector2): boolean {
    // Check if this position collides with any existing position
    // Collision = same Y line and X positions too close
    for (const pos of occupiedPositions) {
      if (Math.abs(pos.y - candidate.y) < 1) { // Same Y line
        if (Math.abs(pos.x - candidate.x) < MIN_X_DISTANCE) {
          return true;
        }
      }
    }
    return false;
  }
  
  function findUniformPosition(): Vector2 {
    // Sample up to 3 valid (non-colliding) candidate positions
    const candidates: Vector2[] = [];
    const candidateDistances: number[] = [];
    const MAX_ATTEMPTS = 50; // Max attempts to find non-colliding positions
    let attempts = 0;
    
    while (candidates.length < 3 && attempts < MAX_ATTEMPTS) {
      attempts++;
      const x = rand.nextInt(-800, 800);
      const yIndex = rand.nextInt(0, NUM_LINES);
      const y = Y_LINES[yIndex];
      const candidate = new Vector2(x, y);
      
      // Skip if this position collides
      if (isColliding(candidate)) {
        continue;
      }
      
      // Calculate minimum distance to any existing position
      let minDistance = Infinity;
      if (occupiedPositions.length === 0) {
        minDistance = 1000; // Large value for first position
      } else {
        for (const pos of occupiedPositions) {
          const distance = candidate.sub(pos).magnitude;
          minDistance = Math.min(minDistance, distance);
        }
      }
      
      candidates.push(candidate);
      candidateDistances.push(minDistance);
    }
    
    // If we couldn't find any valid candidates, fall back to a random position
    if (candidates.length === 0) {
      const x = rand.nextInt(-800, 800);
      const yIndex = rand.nextInt(0, NUM_LINES);
      const y = Y_LINES[yIndex];
      const fallback = new Vector2(x, y);
      occupiedPositions.push(fallback);
      return fallback;
    }
    
    // Pick the candidate with the largest minimum distance
    let bestIndex = 0;
    let bestDistance = candidateDistances[0];
    for (let i = 1; i < candidateDistances.length; i++) {
      if (candidateDistances[i] > bestDistance) {
        bestDistance = candidateDistances[i];
        bestIndex = i;
      }
    }
    
    const chosen = candidates[bestIndex];
    occupiedPositions.push(chosen);
    return chosen;
  }

  for (let i = 0; i < BIT_COUNT; i++) {
    const spawnDelay = i * SPAWN_INTERVAL;

    const value = rand.nextInt(0, 64);
    const bits = value.toString(2).padStart(6, '0');

    // Find uniform position
    const targetPos = findUniformPosition();
    const targetX = targetPos.x;
    const targetY = targetPos.y;
    
    // Start position - from the right edge with same Y as target
    const startX = 1100;
    const startY = targetY; // Same Y coordinate - only horizontal movement

    const bitRef = createRef<MyTxt>();
    bitsContainer().add(
      <MyTxt ref={bitRef} text={bits} fontSize={60} position={[startX, startY]} opacity={0} />,
    );

    // Add integer representation
    intsContainer().add(
      <MyTxt
        text={`${value}`}
        fontSize={60}
        position={() => bitRef().position()}
        opacity={() => bitRef().opacity()}
      />,
    );

    // Add float representation  
    const floatValue = encodeAsFloat(bits);
    floatsContainer().add(
      <MyTxt
        text={floatValue}
        fontSize={60}
        position={() => bitRef().position()}
        opacity={() => bitRef().opacity()}
      />,
    );

    // Animate arrival with fade-in effect
    bitAnims.push(
      delay(spawnDelay, all(
        bitRef().position([targetX, targetY], ARRIVAL_DURATION, easeInOutCubic),
        bitRef().opacity(1, ARRIVAL_DURATION * 0.5),
      )),
    );
  }

  // ---- Launch animations --------------------------------------------------

  // First, animate all bit strings arriving
  yield* all(...bitAnims);
  
  // Wait a moment after all strings have arrived
  yield* waitFor(1);

  // Lens wandering path with phase transition
  function* lensAnimation(): ThreadGenerator {
    // First, position the lens at initial location (off-screen or centered)
    const initialTarget = new Vector2(rand.nextInt(-500, 500), rand.nextInt(-300, 300));
    lens().position(initialTarget);
    
    // Fade in all lens-related elements
    yield* all(
      lens().opacity(1, 0.8),
      eraseCircle().opacity(1, 0.8),
      opaqueBackground().opacity(1, 0.8),
      intsMaskGroup().opacity(1, 0.8),
    );
    
    // PHASE 1: Blue lens with integers
    const phase1Cycles = Math.floor(PHASE_DURATION / 2);
    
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
    
    // PHASE 2: Red lens with floats
    const phase2Cycles = Math.floor(PHASE_DURATION / 2);
    
    for (let i = 0; i < phase2Cycles; i++) {
      yield* waitFor(1.0); // 1 second stay
      const target = new Vector2(rand.nextInt(-500, 500), rand.nextInt(-300, 300));
      yield* lens().position(target, 1.0, easeInOutCubic); // 1 second move
    }
    
    // Hold at last position
    yield* waitFor(2);
  }

  // Run lens animation
  yield* lensAnimation();

  // Final pause
  yield* waitFor(1);
}); 