import { Line, makeScene2D, Node, Rect, View2D } from '@motion-canvas/2d';
import { all, createRef, Vector2, waitFor } from '@motion-canvas/core';

import { Solarized, TIMING } from '../utilities';
import { arrangeInGrid, moveTo } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

// Debug kit functions
function addWorldGuides(view: View2D) {
  const s = view.size();
  view.add(
    <>
      {/* world axes */}
      <Line
        points={[
          [-s.x, 0],
          [s.x, 0],
        ]}
        lineWidth={2}
        stroke={'#c00'}
      />
      <Line
        points={[
          [0, -s.y],
          [0, s.y],
        ]}
        lineWidth={2}
        stroke={'#c00'}
      />
      {/* view frame */}
      <Rect
        width={s.x}
        height={s.y}
        position={[0, 0]}
        fill={null}
        stroke={'#888'}
        lineWidth={2}
      />
    </>,
  );
}

function markPivot(view: View2D, node: Node, label = '') {
  const p = node.absolutePosition();
  view.add(<Rect width={6} height={6} fill={'#0c0'} position={p} />);
  if (label) console.info(`pivot ${label} @`, p.toString());
}

function dumpChain(node: Node) {
  let i = 0,
    cur: Node | null = node;
  while (cur) {
    const name = cur.constructor?.name ?? 'Node';
    const pos = (cur as any).position?.()?.toString?.() ?? '';
    const abs = cur.absolutePosition()?.toString?.() ?? '';
    const off = (cur as any).offset?.()?.toString?.() ?? '';
    const scl = cur.absoluteScale()?.toString?.() ?? '';
    const rot = (cur as any).rotation?.() ?? '';
    const lay = (cur as any).layout?.() ?? '';
    console.info(`[${i}] ${name}`, {
      pos,
      abs,
      offset: off,
      absScale: scl,
      rot,
      layout: lay,
    });
    cur = cur.parent() as Node | null;
    i++;
  }
}

function drawWorldBox(view: View2D, node: Node) {
  const bb = node.cacheBBox();
  const M = node.localToWorld();
  const pts = [
    M.transformPoint({ x: -bb.width / 2, y: -bb.height / 2 }),
    M.transformPoint({ x: bb.width / 2, y: -bb.height / 2 }),
    M.transformPoint({ x: bb.width / 2, y: bb.height / 2 }),
    M.transformPoint({ x: -bb.width / 2, y: bb.height / 2 }),
  ];
  // draw the four corners
  pts.forEach((p) =>
    view.add(<Rect width={6} height={6} fill={'#0a0'} position={[p.x, p.y]} />),
  );
}

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Create some elements to arrange
  const elements: Rect[] = [];
  const elementRefs = Array.from({ length: 12 }, () => createRef<Rect>());

  // Create colorful squares with numbers
  const colors = [
    Solarized.red,
    Solarized.green,
    Solarized.blue,
    Solarized.yellow,
    Solarized.magenta,
    Solarized.cyan,
    Solarized.orange,
    Solarized.violet,
    Solarized.red,
    Solarized.green,
    Solarized.blue,
    Solarized.yellow,
  ];

  view.add(
    <>
      {elementRefs.map((ref, i) => (
        <Rect
          ref={ref}
          width={80}
          height={80}
          radius={8}
          fill={colors[i]}
          stroke={Solarized.base01}
          lineWidth={2}
          opacity={1}
          offset={[0.5, 0.5]}
          layout={false}
          // Start them all at random positions off-screen
          position={
            new Vector2((Math.random() - 0.5) * 2000, (Math.random() - 0.5) * 1200)
          }
        >
          <MyTxt
            text={(i + 1).toString()}
            fontSize={32}
            fontWeight={700}
            fill={Solarized.base03}
          />
        </Rect>
      ))}
    </>,
  );

  // Wait a frame to ensure nodes are properly initialized
  yield;
  yield* waitFor(0.5);

  // Now populate the elements array after the refs are properly assigned
  elementRefs.forEach((ref) => elements.push(ref()));

  // Demo 1: Auto-arrange in roughly square grid
  const title1 = createRef<MyTxt>();
  view.add(
    <MyTxt
      ref={title1}
      text="Auto Grid (√12 ≈ 3×4)"
      fontSize={48}
      fontWeight={600}
      fill={Solarized.base0}
      position={new Vector2(0, -400)}
      opacity={0}
    />,
  );

  yield* title1().opacity(1, 0.5);
  yield* arrangeInGrid(elements, 0, 0, 20, 20, TIMING.MEDIUM, new Vector2(0, 0));

  // Compact debug kit - identify coordinate space issue quickly
  console.info('=== COMPACT DEBUG START ===');

  // 1) Force centered pivots (litmus test)
  elements.forEach((e) => e.offset([0.5, 0.5]));
  console.info(
    'offsets:',
    elements.map((e) => e.offset().toString()),
  );

  // 2) Prove we're looking at the same nodes
  elements[0].opacity(0); // the square "1" should disappear
  console.info('view children:', view.children().length);
  view.children().forEach((c, i) => {
    console.info(i, c.constructor?.name, (c as any).text?.() ?? '');
  });

  // 3) Draw each Rect's true world bounding box
  elements.forEach((e) => drawWorldBox(view, e));

  // 4) Dump transform/layout chain
  dumpChain(elements[0]);

  // 5) World axes for sanity check
  const s = view.size();
  view.add(
    <Line
      points={[
        [-s.x, 0],
        [s.x, 0],
      ]}
      lineWidth={2}
      stroke={'#c00'}
    />,
  );
  view.add(
    <Line
      points={[
        [0, -s.y],
        [0, s.y],
      ]}
      lineWidth={2}
      stroke={'#c00'}
    />,
  );

  console.info('=== COMPACT DEBUG END ===');

  yield* waitFor(2); // Wait 2 seconds with element 0 hidden

  // Restore element 0 visibility
  elements[0].opacity(1);
  console.info('Element 0 restored');

  yield* waitFor(TIMING.MEDIUM - 2);

  // Demo 2: Force 2 rows
  yield* title1().text('2 Rows × 6 Columns', 0.3);
  yield* arrangeInGrid(elements, 2, 0, 20, 20, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 3: Force 4 columns
  yield* title1().text('4 Columns × 3 Rows', 0.3);
  yield* arrangeInGrid(elements, 0, 4, 20, 20, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 4: Tight spacing
  yield* title1().text('Tight Spacing (5px gaps)', 0.3);
  yield* arrangeInGrid(elements, 3, 4, 5, 5, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 5: Wide spacing
  yield* title1().text('Wide Spacing (50px gaps)', 0.3);
  yield* arrangeInGrid(elements, 2, 6, 50, 30, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 6: Single row
  yield* title1().text('Single Row (1×12)', 0.3);
  yield* arrangeInGrid(elements, 1, 0, 25, 20, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 7: Single column
  yield* title1().text('Single Column (12×1)', 0.3);
  yield* arrangeInGrid(elements, 0, 1, 20, 15, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo 8: Instant arrangement (duration = 0)
  yield* title1().text('Instant Arrangement', 0.3);
  yield* arrangeInGrid(elements, 3, 4, 30, 25, 0, new Vector2(0, 0)); // duration = 0
  yield* waitFor(TIMING.MEDIUM);

  // Demo 9: Scatter randomly then arrange back to grid
  yield* title1().text('Scatter & Re-arrange', 0.3);

  // Scatter elements randomly
  const scatterAnimations = elements.map((el) =>
    moveTo(
      el,
      new Vector2((Math.random() - 0.5) * 800, (Math.random() - 0.5) * 400),
      0.8,
    ),
  );
  yield* all(...scatterAnimations);
  yield* waitFor(0.5);

  // Arrange back to grid
  yield* arrangeInGrid(elements, 3, 4, 25, 20, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Final demo: Show with different element sizes
  yield* title1().text('Different Element Sizes', 0.3);

  // Resize some elements
  yield* all(
    elements[0].size([120, 60], 0.5),
    elements[3].size([60, 120], 0.5),
    elements[6].size([100, 100], 0.5),
    elements[9].size([80, 40], 0.5),
  );

  yield* arrangeInGrid(elements, 3, 4, 30, 25, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  // Demo: Custom grid centers
  yield* title1().text('Custom Grid Centers', 0.3);

  // Top-left quadrant
  yield* arrangeInGrid(elements, 3, 4, 20, 15, TIMING.MEDIUM, new Vector2(-300, -150));
  yield* waitFor(TIMING.MEDIUM * 0.8);

  // Top-right quadrant
  yield* arrangeInGrid(elements, 3, 4, 20, 15, TIMING.MEDIUM, new Vector2(300, -150));
  yield* waitFor(TIMING.MEDIUM * 0.8);

  // Bottom-left quadrant
  yield* arrangeInGrid(elements, 3, 4, 20, 15, TIMING.MEDIUM, new Vector2(-300, 150));
  yield* waitFor(TIMING.MEDIUM * 0.8);

  // Bottom-right quadrant
  yield* arrangeInGrid(elements, 3, 4, 20, 15, TIMING.MEDIUM, new Vector2(300, 150));
  yield* waitFor(TIMING.MEDIUM * 0.8);

  // Back to center
  yield* arrangeInGrid(elements, 3, 4, 20, 15, TIMING.MEDIUM, new Vector2(0, 0));
  yield* waitFor(TIMING.MEDIUM);

  yield* title1().opacity(0, 0.5);
  yield* waitFor(1);
});
