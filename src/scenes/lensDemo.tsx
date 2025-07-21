import { Circle, Line, Layout, makeScene2D } from '@motion-canvas/2d';
import { createRef, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';

/**
 * Very first prototype of the “lens / magnifying-glass” effect.
 *
 * The scene shows a simple magnifying glass shape (circle + handle)
 * that starts in the centre of the screen and then slides to a new
 * position after a brief pause.  No masking / magnification yet –
 * that will come next iterations.
 */

export default makeScene2D(function* (view) {
  // Use the same background colour as the rest of the project.
  view.fill(Solarized.background);

  const R = 300; // radius of the glass (doubled)
  const STROKE = 12; // slightly thicker stroke to match larger size

  // Lens colour can be blue or red – pick one for now (easy to parameterise later)
  const primaryColor = Solarized.blue; // change to Solarized.red for red lens

  // Semi-transparent overlay to simulate coloured glass
  // 0.25 alpha gives a subtle tint; tweak to taste.
  const tintedFill = 'rgba(38, 139, 210, 0.25)'; // derived from Solarized.blue

  // We use a Layout so we can move the whole glass (circle+handle) as one.
  const glass = createRef<Layout>();

  view.add(
    <Layout ref={glass} cache>
      {/* Glass circle */}
      <Circle
        size={R * 2}
        stroke={primaryColor}
        lineWidth={STROKE}
        fill={tintedFill}
      />

      {/* Handle – simple line at 45° angle */}
      <Line
        points={[
          [R * 0.7, R * 0.7], // start roughly on the rim
          [R * 1.7, R * 1.7], // end outside the circle
        ]}
        stroke={primaryColor}
        lineWidth={STROKE}
        lineCap="round"
      />
    </Layout>,
  );

  // Start in the middle (0,0). Wait a moment, then move.
  yield* waitFor(1);

  // Slide the lens towards the bottom-right over two seconds.
  yield* glass().position([400, 200], 2);

  // Hold so the viewer can see the final position.
  yield* waitFor(2);
}); 