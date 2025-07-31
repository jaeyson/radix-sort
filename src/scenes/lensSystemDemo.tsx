import { makeScene2D, Node, Rect } from '@motion-canvas/2d';
import { all, createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { LensSystem } from '../utilities_lens';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // Create background content - some simple shapes and text
  const backgroundContainer = createRef<Node>();

  view.add(
    <Node ref={backgroundContainer}>
      {/* Some boring gray rectangles as background */}
      <Rect
        x={-200}
        y={-100}
        width={100}
        height={60}
        radius={10}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <MyTxt text={'01101'} fontSize={24} fill={Solarized.base01} />
      </Rect>

      <Rect
        x={-50}
        y={-100}
        width={100}
        height={60}
        radius={10}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <MyTxt text={'11010'} fontSize={24} fill={Solarized.base01} />
      </Rect>

      <Rect
        x={100}
        y={-100}
        width={100}
        height={60}
        radius={10}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <MyTxt text={'00111'} fontSize={24} fill={Solarized.base01} />
      </Rect>

      <Rect
        x={-200}
        y={100}
        width={100}
        height={60}
        radius={10}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <MyTxt text={'10011'} fontSize={24} fill={Solarized.base01} />
      </Rect>

      <Rect
        x={-50}
        y={100}
        width={100}
        height={60}
        radius={10}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <MyTxt text={'01001'} fontSize={24} fill={Solarized.base01} />
      </Rect>

      <Rect
        x={100}
        y={100}
        width={100}
        height={60}
        radius={10}
        stroke={Solarized.base01}
        lineWidth={2}
        fill={'rgba(0,0,0,0)'}
      >
        <MyTxt text={'11100'} fontSize={24} fill={Solarized.base01} />
      </Rect>
    </Node>,
  );

  // Create the lens system
  const lens = new LensSystem(view, {});

  // Create content for "integers" layer
  const integersContainer = createRef<Node>();
  view.add(
    <Node ref={integersContainer}>
      <MyTxt text={'13'} fontSize={32} fill={Solarized.text} x={-200} y={-100} />
      <MyTxt text={'26'} fontSize={32} fill={Solarized.text} x={-50} y={-100} />
      <MyTxt text={'7'} fontSize={32} fill={Solarized.text} x={100} y={-100} />
      <MyTxt text={'19'} fontSize={32} fill={Solarized.text} x={-200} y={100} />
      <MyTxt text={'9'} fontSize={32} fill={Solarized.text} x={-50} y={100} />
      <MyTxt text={'28'} fontSize={32} fill={Solarized.text} x={100} y={100} />
    </Node>,
  );

  // Create content for "floats" layer
  const floatsContainer = createRef<Node>();
  view.add(
    <Node ref={floatsContainer}>
      <MyTxt text={'1.3'} fontSize={32} fill={Solarized.text} x={-200} y={-100} />
      <MyTxt text={'2.6'} fontSize={32} fill={Solarized.text} x={-50} y={-100} />
      <MyTxt text={'0.7'} fontSize={32} fill={Solarized.text} x={100} y={-100} />
      <MyTxt text={'1.9'} fontSize={32} fill={Solarized.text} x={-200} y={100} />
      <MyTxt text={'0.9'} fontSize={32} fill={Solarized.text} x={-50} y={100} />
      <MyTxt text={'2.8'} fontSize={32} fill={Solarized.text} x={100} y={100} />
    </Node>,
  );

  // Add layers to the lens system
  lens.addLayer('integers', {
    backgroundInside: 'rgba(38, 139, 210, 0.2)', // blue tint
    buildInside: (container) => container.add(integersContainer()),
    buildOutside: (container) => container.add(backgroundContainer()),
    initialOpacity: 1,
  });

  lens.addLayer('floats', {
    backgroundInside: 'rgba(220, 50, 47, 0.2)', // red tint
    buildInside: (container) => container.add(floatsContainer()),
    buildOutside: (container) => container.add(backgroundContainer()),
    initialOpacity: 1,
  });

  // Demo animation
  yield* waitFor(1);

  // Show the lens (starts as blue)
  yield* lens.show(0.8);
  yield* waitFor(0.5);

  // Move to first position and show integers
  yield* all(
    lens.moveTo(new Vector2(-200, -100), 1.5),
    lens.switchToLayer('integers', 0.8),
  );
  yield* waitFor(1);

  // Move to second position
  yield* lens.moveTo(new Vector2(-50, -100), 1.0);
  yield* waitFor(1);

  // Move to third position
  yield* lens.moveTo(new Vector2(100, -100), 1.0);
  yield* waitFor(1);

  // Move to bottom row
  yield* lens.moveTo(new Vector2(-200, 100), 1.2);
  yield* waitFor(1);

  // Switch to red lens and floats
  yield* all(lens.changeColor('red', 1.0), lens.switchToLayer('floats', 1.0));
  yield* waitFor(1);

  // Move around with floats
  yield* lens.moveTo(new Vector2(-50, 100), 1.0);
  yield* waitFor(1);

  yield* lens.moveTo(new Vector2(100, 100), 1.0);
  yield* waitFor(1);

  // Move to center
  yield* lens.moveTo(new Vector2(0, 0), 1.5);
  yield* waitFor(1);

  // Hide the lens
  yield* lens.hide(0.8);
  yield* waitFor(1);
});
