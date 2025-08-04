import { Circle, makeScene2D, Rect, Txt } from '@motion-canvas/2d';
import { all, easeInOutCubic, sequence, Vector2, waitFor } from '@motion-canvas/core';

import { createSpotlight } from '../utilities_spotlight';

export default makeScene2D(function* (view) {
  // Create the scene content
  const createContent = () => (
    <>
      {/* Background */}
      <Rect width={1920} height={1080} fill={'#1a1a1a'} />

      {/* Content elements */}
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
    </>
  );

  // Add the regular content (this will be visible but dimmed)
  view.add(createContent());

  // Create the spotlight using the utility
  const spotlight = createSpotlight(view, {
    initialWidth: 400,
    initialHeight: 300,
    shape: 'rect',
    showBorder: true,
    dimOpacity: 0.7,
  });

  // Animation sequence using the spotlight utility methods
  yield* sequence(
    // Initial pause
    waitFor(0.5),

    // Move the spotlight to the red circle
    spotlight.moveAndResize(new Vector2(-400, -200), [200, 200], 1.5, easeInOutCubic),

    waitFor(0.5),

    // Move to the cyan rectangle
    spotlight.moveAndResize(new Vector2(400, -200), [300, 300], 1.5, easeInOutCubic),

    waitFor(0.5),

    // Move to the text and expand
    spotlight.moveAndResize(new Vector2(0, 200), [800, 150], 1.5, easeInOutCubic),

    waitFor(0.5),

    // Move to bottom left circle
    spotlight.moveAndResize(new Vector2(-300, 300), [150, 150], 1, easeInOutCubic),

    waitFor(0.3),

    // Move to bottom right rectangle
    spotlight.moveAndResize(new Vector2(300, 300), [180, 180], 1, easeInOutCubic),

    waitFor(0.5),

    // Return to center and expand
    spotlight.moveAndResize(new Vector2(0, 0), [600, 400], 2, easeInOutCubic),

    waitFor(1),

    // Animate the rectangle size in a loop
    spotlight.resize([400, 300], 2, easeInOutCubic),
    spotlight.resize([700, 500], 2, easeInOutCubic),
    spotlight.resize([400, 300], 2, easeInOutCubic),

    waitFor(1),
  );
});

/*
 * Example of creating a circular spotlight:
 *
 * const spotlight = createSpotlight(view, {
 *   shape: 'circle',
 *   initialWidth: 300,
 *   showBorder: true,
 *   borderColor: 'rgba(255, 255, 0, 0.5)',
 * });
 *
 * // For circles, use a single value for size
 * yield* spotlight.resize(400, 1.5);
 */
