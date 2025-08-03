import { Circle, makeScene2D, Node, Rect, Txt } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeInOutCubic,
  linear,
  sequence,
  waitFor,
} from '@motion-canvas/core';

export default makeScene2D(function* (view) {
  // Create a container for our scene content
  const sceneContent = createRef<Node>();

  // Create the spotlight rectangle reference
  const spotlightRect = createRef<Rect>();

  // Create the mask overlay reference
  const maskOverlay = createRef<Rect>();

  // Add scene content - some shapes and text to demonstrate the effect
  view.add(
    <Node ref={sceneContent}>
      {/* Background */}
      <Rect width={1920} height={1080} fill={'#1a1a1a'} />

      {/* Some content elements */}
      <Circle x={-400} y={-200} size={150} fill={'#ff6b6b'} />

      <Rect x={400} y={-200} size={200} fill={'#4ecdc4'} rotation={45} />

      <Txt
        y={200}
        text={'Motion Canvas Spotlight Demo'}
        fontSize={48}
        fill={'#ffffff'}
        fontFamily={'Arial'}
      />

      <Circle x={-300} y={300} size={100} fill={'#f7b731'} />

      <Rect x={300} y={300} size={120} fill={'#5f27cd'} />
    </Node>,
  );

  // Create the dimming overlay with a rectangular hole
  // We'll use a custom component that draws the overlay with a hole
  view.add(
    <>
      {/* Full screen semi-transparent overlay */}
      <Rect
        ref={maskOverlay}
        width={1920}
        height={1080}
        fill={'rgba(0, 0, 0, 0.7)'}
        compositeOperation={'source-over'}
      />

      {/* The spotlight rectangle that will "cut through" the overlay */}
      <Rect
        ref={spotlightRect}
        x={0}
        y={0}
        width={400}
        height={300}
        fill={'#ffffff'}
        compositeOperation={'destination-out'}
      />
    </>,
  );

  // Animation sequence
  yield* sequence(
    // Initial pause
    waitFor(0.5),

    // Move the spotlight to the red circle
    all(
      spotlightRect().position.x(-400, 1.5, easeInOutCubic),
      spotlightRect().position.y(-200, 1.5, easeInOutCubic),
      spotlightRect().size([200, 200], 1.5, easeInOutCubic),
    ),

    waitFor(0.5),

    // Move to the cyan rectangle
    all(
      spotlightRect().position.x(400, 1.5, easeInOutCubic),
      spotlightRect().position.y(-200, 1.5, easeInOutCubic),
      spotlightRect().size([300, 300], 1.5, easeInOutCubic),
    ),

    waitFor(0.5),

    // Move to the text and expand
    all(
      spotlightRect().position.x(0, 1.5, easeInOutCubic),
      spotlightRect().position.y(200, 1.5, easeInOutCubic),
      spotlightRect().size([800, 150], 1.5, easeInOutCubic),
    ),

    waitFor(0.5),

    // Move to bottom left circle
    all(
      spotlightRect().position.x(-300, 1, easeInOutCubic),
      spotlightRect().position.y(300, 1, easeInOutCubic),
      spotlightRect().size([150, 150], 1, easeInOutCubic),
    ),

    waitFor(0.3),

    // Move to bottom right rectangle
    all(
      spotlightRect().position.x(300, 1, easeInOutCubic),
      spotlightRect().position.y(300, 1, easeInOutCubic),
      spotlightRect().size([180, 180], 1, easeInOutCubic),
    ),

    waitFor(0.5),

    // Return to center and expand
    all(
      spotlightRect().position([0, 0], 2, easeInOutCubic),
      spotlightRect().size([600, 400], 2, easeInOutCubic),
    ),

    waitFor(1),

    // Animate the rectangle size in a loop
    spotlightRect().size([400, 300], 2, easeInOutCubic),
    spotlightRect().size([700, 500], 2, easeInOutCubic),
    spotlightRect().size([400, 300], 2, easeInOutCubic),
  );
});

/**
 * Alternative implementation using clip masks:
 *
 * If the compositeOperation approach doesn't work in your Motion Canvas version,
 * you can use clip masks instead:
 *
 * import {makeScene2D, Rect, Circle, Txt, Node, Layout} from '@motion-canvas/2d';
 *
 * // In the scene, use a Layout with clip:
 *
 * <Layout clip>
 *   <Rect
 *     ref={spotlightRect}
 *     x={0}
 *     y={0}
 *     width={400}
 *     height={300}
 *   />
 * </Layout>
 *
 * // Then apply the dimming effect only to areas outside the clip
 */
