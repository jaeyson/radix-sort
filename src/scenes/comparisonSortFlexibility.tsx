import { Layout, makeScene2D, Rect } from '@motion-canvas/2d';
import {
  all,
  createRef,
  delay,
  easeInOutQuint,
  sequence,
  tween,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { BoundingRect } from '../utilities_components';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // CENTRAL LABEL WITH ROUNDED RECTANGLE
  const centralLabel = createRef<Layout>();
  const centralBox = centralLabel;

  view.add(
    <BoundingRect ref={centralLabel} layout direction={'column'} alignItems={'center'}>
      <MyTxt text={'Quick sort'} fontSize={72} fill={Solarized.textDarkBg} />
      <MyTxt text={'Merge sort'} fontSize={72} fill={Solarized.textDarkBg} />
    </BoundingRect>,
  );

  centralBox().nextTo(view, 'right', 100);
  // Bring central label to centre of the screen
  yield* centralBox().position.x(0, 1.2);

  // DATA TYPE LABELS & EXAMPLES
  const types = ['integers', 'floats', 'strings', 'objects'] as const;
  const examples = ['42', '3.14', '"Hi"', '{x: 4, y: 2}'] as const;

  type Group = {
    group: ReturnType<typeof createRef<Layout>>;
    label: ReturnType<typeof createRef<MyTxt>>;
    example: ReturnType<typeof createRef<MyTxt>>;
    mark: ReturnType<typeof createRef<MyTxt>>;
  };

  const groups: Group[] = [];

  // Track each group's current angle
  const angleById = new Map<Group, number>();

  // Helper to compute orbit radius dynamically based on central box width
  const orbitRadiusX = () => (centralBox().width() / 2 + 120) * 1.2;
  const ELLIPSE_FACTOR = 0.6; // vertical flattening
  const orbitRadiusY = () => orbitRadiusX() * ELLIPSE_FACTOR;

  // Create group layouts off-screen
  types.forEach((type, i) => {
    const groupRef = createRef<Layout>();
    const labelRef = createRef<MyTxt>();
    const exRef = createRef<MyTxt>();
    const markRef = createRef<MyTxt>();

    view.add(
      <Layout
        key={`group-${type}`}
        ref={groupRef}
        layout
        direction={'column'}
        alignItems={'center'}
        x={1000}
        y={() => centralBox().y() - orbitRadiusY()}
        opacity={0}
      >
        <MyTxt key={`label-${type}`} ref={labelRef} text={type} fontSize={68} />
        <MyTxt key={`example-${type}`} ref={exRef} text={examples[i]} fontSize={40} />
      </Layout>,
    );

    // Marks rendered separately so they don't inherit group opacity when fading later
    view.add(
      <MyTxt
        key={`mark-${type}`}
        ref={markRef}
        text={'✓'}
        fontSize={80}
        fill={Solarized.green}
        opacity={0}
      />,
    );

    groups.push({ group: groupRef, label: labelRef, example: exRef, mark: markRef });
  });

  // Helper to compute point on circle around central
  const ellipsePoint = (angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    const c = 5;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const x = Math.sign(cos) * Math.pow(Math.abs(cos), 2 / c) * orbitRadiusX();
    const y = Math.sign(sin) * Math.pow(Math.abs(sin), 2 / c) * orbitRadiusY();
    return centralBox().position().add([x, y]);
  };

  // Position mark next to group
  function updateMarkPosition(group: Group) {
    const { mark, label } = group;
    mark().nextTo(group.group(), 'right', -70);
  }

  //////////////////////////////////////////////////////////////////////////
  // FIRST SEQUENCE - Baseball style rotation
  //////////////////////////////////////////////////////////////////////////

  const activeGroups: Group[] = [];

  // Helper to rotate all active groups by 90 degrees
  function* rotateActiveGroups() {
    yield* all(
      ...activeGroups.map((g) => {
        const currentAngle = angleById.get(g)!;
        const nextAngle = currentAngle - 90; // Rotate 90 degrees clockwise
        angleById.set(g, nextAngle); // Update stored angle
        return tween(1.0, (t) => {
          const angle = currentAngle + (nextAngle - currentAngle) * easeInOutQuint(t);
          g.group().position(ellipsePoint(angle));
          updateMarkPosition(g);
        });
      }),
    );
  }

  // Process each group
  for (let i = 0; i < 4; i++) {
    const group = groups[i];

    // Arrive at top (270 degrees)
    angleById.set(group, 270);
    yield* all(group.group().opacity(1, 0.3), group.group().position.x(0, 0.8));

    // Show checkmark
    group.mark().text('✓');
    group.mark().fill(Solarized.green);
    updateMarkPosition(group);
    yield* group.mark().opacity(1, 0.3);

    // Add to active groups
    activeGroups.push(group);

    // If not the last group, rotate all active groups while next arrives
    if (i < 3) {
      const nextGroup = groups[i + 1];
      yield* all(
        rotateActiveGroups(),
        sequence(
          0.2, // Small delay before next arrival
          all(nextGroup.group().opacity(1, 0.3), nextGroup.group().position.x(0, 0.8)),
        ),
      );
    }
  }

  // Hold final frame
  yield* waitFor(1.5);

  // Add comparison animation before fade-out
  const comparisonContainer = createRef<Layout>();
  const leftSquare = createRef<Rect>();
  const rightSquare = createRef<Rect>();
  const comparisonSymbol = createRef<MyTxt>();

  view.add(
    <Layout
      ref={comparisonContainer}
      layout
      direction="row"
      gap={40}
      alignItems="center"
      opacity={0}
    >
      <Rect
        ref={leftSquare}
        width={60}
        height={60}
        radius={8}
        fill={Solarized.base03}
      />
      <MyTxt
        ref={comparisonSymbol}
        text=">"
        opacity={0}
        fontSize={48}
        fontWeight={700}
        fill={Solarized.base0}
      />
      <Rect
        ref={rightSquare}
        width={60}
        height={60}
        radius={8}
        fill={Solarized.base03}
      />
    </Layout>,
  );

  // Position comparison container next to objects tick mark
  const objectsGroup = groups[3]; // objects is the 4th group (index 3)
  comparisonContainer().nextTo(objectsGroup.mark(), 'right', 50);

  // Show comparison container
  yield* comparisonContainer().opacity(1, 0.3);

  // Animate comparisons
  const comparisons = ['>', '<', '>', '<', '>'];

  for (const symbol of comparisons) {
    comparisonSymbol().text(symbol);
    yield* comparisonSymbol().opacity(1, 0.6);
  }

  // Fade everything out
  yield* all(
    ...groups.map(({ group }) => group().opacity(0, 0.6)),
    ...groups.map(({ mark }) => mark().opacity(0, 0.6)),
    centralBox().opacity(0, 0.6),
    comparisonContainer().opacity(0, 0.6),
  );

  yield* waitFor(1);

  //////////////////////////////////////////////////////////////////////////
  // SECOND SEQUENCE (Radixsort - floats get ✗)
  //////////////////////////////////////////////////////////////////////////

  // Replace central label with "Radixsort"
  centralLabel()
    .children()
    .forEach((c) => c.remove());
  centralLabel().add(
    <MyTxt text={'Radix sort'} fontSize={72} fill={Solarized.textDarkBg} />,
  );
  centralBox().nextTo(view, 'right');
  centralBox().opacity(1);
  yield* centralBox().position.x(0, 1);

  // Reset groups - only use integers and floats
  groups.forEach(({ group, mark }) => {
    group().opacity(0);
    group().position.x(1000);
    group().position.y(centralBox().y() - orbitRadiusY());
    mark().opacity(0);
  });

  const groupsSecond = groups.slice(0, 2); // Only integers and floats
  const activeGroupsSecond: Group[] = [];

  // Process integers
  const integers = groupsSecond[0];
  angleById.set(integers, 270); // Integers start at top
  yield* all(integers.group().opacity(1, 0.3), integers.group().position.x(0, 0.8));

  integers.mark().text('✓');
  integers.mark().fill(Solarized.green);
  updateMarkPosition(integers);
  yield* integers.mark().opacity(1, 0.3);
  activeGroupsSecond.push(integers);

  // Process floats - arrives while integers rotate
  const floats = groupsSecond[1];
  yield* all(
    // Integers rotate 90 degrees to 9 o'clock
    tween(1.0, (t) => {
      const currentAngle = angleById.get(integers)!;
      const nextAngle = currentAngle - 90;
      const angle = currentAngle + (nextAngle - currentAngle) * easeInOutQuint(t);
      integers.group().position(ellipsePoint(angle));
      updateMarkPosition(integers);
      if (t === 1) angleById.set(integers, nextAngle); // Update angle at end
    }),
    // Floats arrive at top
    sequence(
      0.2,
      all(floats.group().opacity(1, 0.3), floats.group().position.x(0, 0.8)),
    ),
  );

  // Set angle for floats after they arrive
  angleById.set(floats, 270);

  // Show red cross for floats
  floats.mark().text('✗');
  floats.mark().fill(Solarized.red);
  updateMarkPosition(floats);
  yield* floats.mark().opacity(1, 0.3);

  // Floats slide left with cross
  yield* all(
    floats.group().position.x(-1200, 0.6),
    floats.mark().position.x(floats.mark().position.x() - 1200, 0.6),
  );

  yield* waitFor(2);

  // Transform red cross into a questioning yellow mark and zoom on "floats"
  floats.mark().text('?');
  floats.mark().fill(Solarized.orange);
  floats.mark().opacity(0);
  // Floats return
  yield* all(
    floats.group().position.x(0, 0.6),
    floats.mark().position.x(floats.mark().position.x() + 1200, 0.6),
  );

  // Zoom in effect centred on floats text label
  const zoomFactor = 4;
  // When scaling, we need to adjust the position to keep the focus point centered
  yield* all(
    view.scale(zoomFactor, 0.8),
    view.viewPosition(
      floats.label().viewPosition().mul(-zoomFactor).div(view.scale()),
      0.8,
    ),
    delay(0.3, floats.mark().opacity(1, 1)),
  );
  // keep zoomed in
  yield* waitFor(3);
});
function easeInOutQuadratic(t: number) {
  throw new Error('Function not implemented.');
}
