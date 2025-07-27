import { makeScene2D, Rect, Txt } from '@motion-canvas/2d';
import { all, createRef, sequence, useLogger, waitFor } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { toCorner, toEdge } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  const logger = useLogger();

  // Helper function to log position
  const logPosition = (label: string) => {
    const pos = testRect().position();
    const absPos = testRect().absolutePosition();
    const size = { w: testRect().width(), h: testRect().height() };
    const edges = {
      left: pos.x - size.w / 2,
      right: pos.x + size.w / 2,
      top: pos.y - size.h / 2,
      bottom: pos.y + size.h / 2,
    };
    logger.info(
      `[${label}] Position: (${pos.x.toFixed(0)}, ${pos.y.toFixed(0)}) | Edges: L=${edges.left.toFixed(0)}, R=${edges.right.toFixed(0)}, T=${edges.top.toFixed(0)}, B=${edges.bottom.toFixed(0)}`,
    );
  };

  // Create a test rectangle with visible size
  const testRect = createRef<Rect>();
  const label = createRef<MyTxt>();

  view.add(
    <Rect
      ref={testRect}
      width={200}
      height={150}
      fill={Solarized.blue}
      stroke={Solarized.yellow}
      lineWidth={3}
      radius={10}
    >
      <MyTxt ref={label} text={'Test Box'} fontSize={24} fill={Solarized.text} />
    </Rect>,
  );

  // Add screen border for reference
  const screenBorder = createRef<Rect>();
  view.add(
    <Rect
      ref={screenBorder}
      width={view.size().x - 4}
      height={view.size().y - 4}
      stroke={Solarized.red}
      lineWidth={2}
      fill={null}
      opacity={0.3}
    />,
  );

  // Log screen dimensions and scaling
  logger.info(`Screen dimensions: ${view.size().x} x ${view.size().y}`);
  logger.info(
    `Screen edges: L=${-view.size().x / 2}, R=${view.size().x / 2}, T=${-view.size().y / 2}, B=${view.size().y / 2}`,
  );
  logger.info(`View scale: ${view.scale()}`);
  logger.info(`View absoluteScale: ${view.absoluteScale()}`);
  logger.info(`View position: ${view.position()}`);
  logger.info(`View absolutePosition: ${view.absolutePosition()}`);

  // Test if each corner of the object is visible
  const checkVisibility = (label: string) => {
    const pos = testRect().position();
    const size = { w: testRect().width(), h: testRect().height() };
    const objectCorners = {
      topLeft: { x: pos.x - size.w / 2, y: pos.y - size.h / 2 },
      topRight: { x: pos.x + size.w / 2, y: pos.y - size.h / 2 },
      bottomLeft: { x: pos.x - size.w / 2, y: pos.y + size.h / 2 },
      bottomRight: { x: pos.x + size.w / 2, y: pos.y + size.h / 2 },
    };
    const screenEdges = {
      left: -view.size().x / 2,
      right: view.size().x / 2,
      top: -view.size().y / 2,
      bottom: view.size().y / 2,
    };

    const cornerVisible = {
      TL:
        objectCorners.topLeft.x >= screenEdges.left &&
        objectCorners.topLeft.x <= screenEdges.right &&
        objectCorners.topLeft.y >= screenEdges.top &&
        objectCorners.topLeft.y <= screenEdges.bottom,
      TR:
        objectCorners.topRight.x >= screenEdges.left &&
        objectCorners.topRight.x <= screenEdges.right &&
        objectCorners.topRight.y >= screenEdges.top &&
        objectCorners.topRight.y <= screenEdges.bottom,
      BL:
        objectCorners.bottomLeft.x >= screenEdges.left &&
        objectCorners.bottomLeft.x <= screenEdges.right &&
        objectCorners.bottomLeft.y >= screenEdges.top &&
        objectCorners.bottomLeft.y <= screenEdges.bottom,
      BR:
        objectCorners.bottomRight.x >= screenEdges.left &&
        objectCorners.bottomRight.x <= screenEdges.right &&
        objectCorners.bottomRight.y >= screenEdges.top &&
        objectCorners.bottomRight.y <= screenEdges.bottom,
    };

    logger.info(
      `[${label}] Corner visibility: TL=${cornerVisible.TL}, TR=${cornerVisible.TR}, BL=${cornerVisible.BL}, BR=${cornerVisible.BR}`,
    );
    logger.info(
      `[${label}] Corner coords: TL=(${objectCorners.topLeft.x.toFixed(0)},${objectCorners.topLeft.y.toFixed(0)}), TR=(${objectCorners.topRight.x.toFixed(0)},${objectCorners.topRight.y.toFixed(0)}), BL=(${objectCorners.bottomLeft.x.toFixed(0)},${objectCorners.bottomLeft.y.toFixed(0)}), BR=(${objectCorners.bottomRight.x.toFixed(0)},${objectCorners.bottomRight.y.toFixed(0)})`,
    );
  };

  // Start in center
  testRect().position({ x: 0, y: 0 });
  logPosition('Start - Center');
  yield* waitFor(1);

  // Test toCorner with all corners
  const corners: Array<['UL' | 'UR' | 'DL' | 'DR', string]> = [
    ['UR', 'Upper Right'],
    ['UL', 'Upper Left'],
    ['DL', 'Down Left'],
    ['DR', 'Down Right'],
  ];

  for (const [corner, cornerName] of corners) {
    yield* label().text(cornerName, 0.2);
    yield* toCorner(testRect(), corner, 50, 50, 0.8);
    logPosition(`toCorner ${corner}`);
    checkVisibility(`toCorner ${corner}`);
    yield* waitFor(0.8);
  }

  // Return to center
  yield* all(testRect().position({ x: 0, y: 0 }, 0.8), label().text('Test Box', 0.2));
  logPosition('Return to Center');
  yield* waitFor(0.5);

  // Test toEdge with all directions
  const edges: Array<['left' | 'right' | 'up' | 'down', string]> = [
    ['right', 'Right Edge'],
    ['left', 'Left Edge'],
    ['up', 'Up Edge'],
    ['down', 'Down Edge'],
  ];

  for (const [edge, edgeName] of edges) {
    yield* label().text(edgeName, 0.2);
    yield* toEdge(testRect(), edge, 50, 0.8);
    logPosition(`toEdge ${edge}`);
    yield* waitFor(0.8);
  }

  // Test with different gap values
  yield* all(testRect().position({ x: 0, y: 0 }, 0.8), label().text('Gap Test', 0.2));
  logPosition('Return to Center for Gap Test');
  yield* waitFor(0.5);

  // Test with no gap
  yield* label().text('No Gap', 0.2);
  yield* toCorner(testRect(), 'UR', 0, 0, 0.8);
  logPosition('toCorner UR - No Gap');
  yield* waitFor(0.8);

  // Test with large gap
  yield* label().text('Large Gap', 0.2);
  yield* toCorner(testRect(), 'UL', 100, 100, 0.8);
  logPosition('toCorner UL - Large Gap (100px)');
  yield* waitFor(0.8);

  // Test with different gap modes
  yield* all(testRect().position({ x: 0, y: 0 }, 0.8), label().text('Screen Gap', 0.2));
  logPosition('Return to Center for Gap Mode Test');
  yield* waitFor(0.5);

  // Test screen gap mode
  yield* toCorner(testRect(), 'DR', 50, 50, 0.8, { gapMode: 'screen' });
  logPosition('toCorner DR - Screen Gap Mode');
  yield* waitFor(0.8);

  // Show the actual position values
  const positionDisplay = createRef<MyTxt>();
  view.add(
    <MyTxt
      ref={positionDisplay}
      text={''}
      fontSize={20}
      fill={Solarized.green}
      position={{ x: 0, y: -300 }}
    />,
  );

  // Update position display
  const updatePositionDisplay = () => {
    const pos = testRect().position();
    const absPos = testRect().absolutePosition();
    const size = { w: testRect().width(), h: testRect().height() };
    positionDisplay().text(
      `Position: (${pos.x.toFixed(0)}, ${pos.y.toFixed(0)}) | ` +
        `Absolute: (${absPos.x.toFixed(0)}, ${absPos.y.toFixed(0)}) | ` +
        `Size: ${size.w}x${size.h}`,
    );
  };

  // Animate with position updates
  yield* label().text('Position Test', 0.2);
  updatePositionDisplay();

  yield* toCorner(testRect(), 'UR', 50, 50, 2, {
    gapMode: 'screen',
  });

  // Update display during animation
  yield* sequence(
    0.1,
    ...Array(20)
      .fill(0)
      .map(() => {
        updatePositionDisplay();
        return waitFor(0.1);
      }),
  );

  yield* waitFor(1);
});
