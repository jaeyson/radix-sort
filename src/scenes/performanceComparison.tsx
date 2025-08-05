import { Layout, Line, makeScene2D, Node, Rect } from '@motion-canvas/2d';
import { all, createRef, sequence, Vector2, waitFor } from '@motion-canvas/core';

// Import log data as raw text using Vite's ?raw suffix
import rawLogData from '../../code/log.allN?raw';
import { indicate, Solarized } from '../utilities';
import { BoundingRect } from '../utilities_components';
import { createSpotlight } from '../utilities_spotlight';
import { MyLatex, MyTxt } from '../utilities_text';

// Performance data structure
interface DataPoint {
  n: number;
  time: number;
}

interface AlgorithmData {
  name: string;
  color: string;
  data: DataPoint[];
}

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  // Parse the data (loaded at build time via Vite's ?raw import)
  const lines = rawLogData.trim().split('\n').slice(1); // Skip header
  const dataMap = new Map<string, DataPoint[]>();

  lines.forEach((line) => {
    const [nStr, , algo, timeStr] = line.split('\t');
    const n = parseInt(nStr);
    const time = parseFloat(timeStr);

    if (!dataMap.has(algo)) {
      dataMap.set(algo, []);
    }
    dataMap.get(algo)!.push({ n, time });
  });

  // Create algorithm datasets
  const algorithms: AlgorithmData[] = [
    {
      name: 'Quicksort',
      color: Solarized.red,
      data: dataMap.get('quicksort') || [],
    },
    {
      name: 'Radixsort (16-bit base)',
      color: Solarized.blue,
      data: dataMap.get('radix16') || [],
    },
    {
      name: 'Radixsort (8-bit base)',
      color: Solarized.green,
      data: dataMap.get('radix8') || [],
    },
  ];

  // Plot configuration
  const PLOT_WIDTH = 1200;
  const PLOT_HEIGHT = 900;
  const MARGIN = 80;

  // Log scale helper functions
  const log10 = (x: number) => Math.log10(x);
  const pow10 = (x: number) => Math.pow(10, x);

  // Find data ranges
  const allN = algorithms.flatMap((alg) => alg.data.map((d) => d.n));
  const allTimes = algorithms.flatMap((alg) => alg.data.map((d) => d.time));

  const minN = Math.min(...allN);
  const maxN = Math.max(...allN);
  const minTime = Math.min(...allTimes);
  const maxTime = Math.max(...allTimes);

  // Log scale ranges
  const logMinN = Math.floor(log10(minN));
  const logMaxN = Math.ceil(log10(maxN));
  const logMinTime = Math.floor(log10(minTime));
  const logMaxTime = Math.ceil(log10(maxTime));

  // Convert data point to screen coordinates
  const toScreenCoords = (n: number, time: number): Vector2 => {
    const logN = log10(n);
    const logTime = log10(time);

    const x = ((logN - logMinN) / (logMaxN - logMinN)) * PLOT_WIDTH - PLOT_WIDTH / 2;
    const y =
      -((logTime - logMinTime) / (logMaxTime - logMinTime)) * PLOT_HEIGHT +
      PLOT_HEIGHT / 2;

    return new Vector2(x, y);
  };

  // Create plot container
  const plotContainer = createRef<Node>();
  view.add(<Node ref={plotContainer} position={new Vector2(0, -50)} />);

  // Draw axes
  const xAxis = createRef<Line>();
  const yAxis = createRef<Line>();

  plotContainer().add(
    <Line
      ref={xAxis}
      points={[
        new Vector2(-PLOT_WIDTH / 2, PLOT_HEIGHT / 2),
        new Vector2(PLOT_WIDTH / 2, PLOT_HEIGHT / 2),
      ]}
      stroke={Solarized.base01}
      lineWidth={2}
    />,
  );

  plotContainer().add(
    <Line
      ref={yAxis}
      points={[
        new Vector2(-PLOT_WIDTH / 2, -PLOT_HEIGHT / 2),
        new Vector2(-PLOT_WIDTH / 2, PLOT_HEIGHT / 2),
      ]}
      stroke={Solarized.base01}
      lineWidth={2}
    />,
  );

  // Store x-axis label references for animation
  const xAxisLabels: MyLatex[] = [];

  // Add x-axis ticks and labels
  for (let logN = logMinN; logN <= logMaxN; logN++) {
    const x = ((logN - logMinN) / (logMaxN - logMinN)) * PLOT_WIDTH - PLOT_WIDTH / 2;

    // Tick mark
    plotContainer().add(
      <Line
        points={[new Vector2(x, PLOT_HEIGHT / 2), new Vector2(x, PLOT_HEIGHT / 2 + 10)]}
        stroke={Solarized.base01}
        lineWidth={2}
      />,
    );

    // Label
    const labelRef = createRef<MyLatex>();
    plotContainer().add(
      <MyLatex
        ref={labelRef}
        tex={`10^{${logN}}`}
        fontSize={24}
        fill={Solarized.text}
        position={new Vector2(x, PLOT_HEIGHT / 2 + 30)}
      />,
    );
    xAxisLabels.push(labelRef());
  }

  // Store y-axis label references for animation
  const yAxisLabels: MyLatex[] = [];

  // Add y-axis ticks and labels
  for (let logTime = logMinTime; logTime <= logMaxTime; logTime++) {
    const y =
      -((logTime - logMinTime) / (logMaxTime - logMinTime)) * PLOT_HEIGHT +
      PLOT_HEIGHT / 2;

    // Tick mark
    plotContainer().add(
      <Line
        points={[new Vector2(-PLOT_WIDTH / 2 - 10, y), new Vector2(-PLOT_WIDTH / 2, y)]}
        stroke={Solarized.base01}
        lineWidth={2}
      />,
    );

    // Label
    const labelRef = createRef<MyLatex>();
    plotContainer().add(
      <MyLatex
        ref={labelRef}
        tex={`10^{${logTime}}`}
        fontSize={24}
        fill={Solarized.text}
        position={new Vector2(-PLOT_WIDTH / 2 - 40, y)}
      />,
    );
    yAxisLabels.push(labelRef());
  }

  // Add axis labels
  plotContainer().add(
    <MyLatex
      tex="n"
      fontSize={36}
      fill={Solarized.text}
      position={new Vector2(0, PLOT_HEIGHT / 2 + 80)}
    />,
  );

  plotContainer().add(
    <MyLatex
      tex="\text{Time (seconds)}"
      fontSize={36}
      fill={Solarized.text}
      position={new Vector2(-PLOT_WIDTH / 2 - 120, 0)}
      rotation={-90}
    />,
  );

  // Plot data lines
  algorithms.forEach((algorithm) => {
    const points = algorithm.data.map((d) => toScreenCoords(d.n, d.time));

    if (points.length > 1) {
      const line = createRef<Line>();
      plotContainer().add(
        <Line
          ref={line}
          points={points}
          stroke={algorithm.color}
          lineWidth={3}
          opacity={0}
        />,
      );
    }
  });

  // Add legend container
  const legendContainer = createRef<Layout>();
  plotContainer().add(
    <Layout
      ref={legendContainer}
      position={new Vector2(-PLOT_WIDTH / 2 + 200, -PLOT_HEIGHT / 2 + 200)}
      layout
      direction="column"
      gap={20}
      width={300} // Fixed width to prevent repositioning
      height={150} // Fixed height to prevent repositioning
      alignItems="start"
    />,
  );

  // Store line and legend references for animated reveal
  const lineRefs: Line[] = [];
  const legendRefs: Layout[] = [];

  // Store bucket line references for later animation
  let bucketLine: Line;
  let bucketLabel: MyLatex;

  // Plot data lines (initially invisible)
  algorithms.forEach((algorithm) => {
    const points = algorithm.data.map((d) => toScreenCoords(d.n, d.time));

    if (points.length > 1) {
      const line = createRef<Line>();
      plotContainer().add(
        <Line
          ref={line}
          points={points}
          stroke={algorithm.color}
          lineWidth={3}
          opacity={0}
        />,
      );
      lineRefs.push(line());
    }
  });

  yield;

  // Animate lines and legend appearing one by one
  for (let i = 0; i < algorithms.length; i++) {
    const algorithm = algorithms[i];

    // Add legend entry
    const legendEntry = createRef<Layout>();
    legendContainer().add(
      <Layout
        ref={legendEntry}
        layout
        direction="row"
        gap={10}
        alignItems="center"
        opacity={0}
      >
        <Rect width={20} height={20} fill={algorithm.color} />
        <MyTxt text={algorithm.name} fontSize={28} fill={Solarized.text} />
      </Layout>,
    );
    legendRefs.push(legendEntry());

    // Animate legend entry and corresponding line fading in with staggered effect
    if (lineRefs[i]) {
      const points = algorithms[i].data.map((d) => toScreenCoords(d.n, d.time));

      // Create individual line segments for staggered fade-in
      const segmentLines: Line[] = [];
      for (let j = 0; j < points.length - 1; j++) {
        const segmentLine = createRef<Line>();
        plotContainer().add(
          <Line
            ref={segmentLine}
            points={[points[j], points[j + 1]]}
            stroke={algorithms[i].color}
            lineWidth={3}
            opacity={0}
          />,
        );
        segmentLines.push(segmentLine());
      }

      // Hide the original full line
      lineRefs[i].opacity(0);

      yield* all(
        legendEntry().opacity(1, 0.5),
        sequence(
          0.05, // Small delay between each segment
          ...segmentLines.reverse().map((segment) => segment.opacity(1, 0.3)),
        ),
      );
    } else {
      yield* legendEntry().opacity(1, 0.5);
    }

    // Wait between animations
    if (i < algorithms.length - 1) {
      yield* waitFor(1.5);
    }

    // After adding the second curve (Radixsort 16-bit), animate the axis labels and add the bucket cost line
    if (i === 1) {
      // Animate both x-axis and y-axis labels in quick succession simultaneously
      yield* waitFor(0.5);
      yield* all(
        sequence(
          0.2, // Short delay between each x-axis label
          ...xAxisLabels.map((label) => indicate(label, 1.7)),
        ),
        sequence(
          0.2, // Short delay between each y-axis label
          ...yAxisLabels.map((label) => indicate(label, 1.7)),
        ),
      );
      yield* waitFor(0.5);

      // Add vertical arrow showing speed difference
      // Get the rightmost points of the first two curves
      const quicksortData = algorithms[0].data;
      const radix16Data = algorithms[1].data;

      // Find the last data points
      const quicksortLastPoint = quicksortData[quicksortData.length - 1];
      const radix16LastPoint = radix16Data[radix16Data.length - 1];

      // Convert to screen coordinates
      const quicksortEndPos = toScreenCoords(
        quicksortLastPoint.n,
        quicksortLastPoint.time,
      );
      const radix16EndPos = toScreenCoords(radix16LastPoint.n, radix16LastPoint.time);

      // Create arrow group
      const arrowGroup = createRef<Node>();
      plotContainer().add(<Node ref={arrowGroup} opacity={0} />);

      // Create vertical double-sided arrow
      const arrow = createRef<Line>();
      const arrowTop = createRef<Line>();
      const arrowBottom = createRef<Line>();
      const speedText = createRef<MyLatex>();

      // Arrow x position (slightly to the right of the endpoints)
      const arrowX = Math.max(quicksortEndPos.x, radix16EndPos.x);

      arrowGroup().add(
        <>
          <Line
            ref={arrow}
            points={[
              new Vector2(arrowX, quicksortEndPos.y),
              new Vector2(arrowX, radix16EndPos.y),
            ]}
            stroke={Solarized.orange}
            lineWidth={3}
          />
          {/* Top arrow head */}
          <Line
            ref={arrowTop}
            points={[
              new Vector2(arrowX - 10, quicksortEndPos.y + 15),
              new Vector2(arrowX, quicksortEndPos.y),
              new Vector2(arrowX + 10, quicksortEndPos.y + 15),
            ]}
            stroke={Solarized.orange}
            lineWidth={3}
          />
          {/* Bottom arrow head */}
          <Line
            ref={arrowBottom}
            points={[
              new Vector2(arrowX - 10, radix16EndPos.y - 15),
              new Vector2(arrowX, radix16EndPos.y),
              new Vector2(arrowX + 10, radix16EndPos.y - 15),
            ]}
            stroke={Solarized.orange}
            lineWidth={3}
          />
          <MyLatex
            ref={speedText}
            tex="\text{7x faster}"
            fontSize={32}
            fill={Solarized.orange}
            position={
              new Vector2(arrowX + 80, (quicksortEndPos.y + radix16EndPos.y) / 2)
            }
          />
        </>,
      );

      // Fade in arrow and text
      yield* waitFor(0.5);
      yield* arrowGroup().opacity(1, 0.8);
      yield* waitFor(1);

      // Move arrow to x = 10^5
      const targetX = toScreenCoords(1e5, quicksortLastPoint.time).x;
      const quicksortAt10_5 = quicksortData.find((d) => d.n >= 1e5);
      const radix16At10_5 = radix16Data.find((d) => d.n >= 1e5);

      if (quicksortAt10_5 && radix16At10_5) {
        const quicksortY = toScreenCoords(quicksortAt10_5.n, quicksortAt10_5.time).y;
        const radix16Y = toScreenCoords(radix16At10_5.n, radix16At10_5.time).y;

        yield* all(
          arrow().points(
            [new Vector2(targetX, quicksortY), new Vector2(targetX, radix16Y)],
            1.0,
          ),
          arrowTop().points(
            [
              new Vector2(targetX - 10, quicksortY + 15),
              new Vector2(targetX, quicksortY),
              new Vector2(targetX + 10, quicksortY + 15),
            ],
            1.0,
          ),
          arrowBottom().points(
            [
              new Vector2(targetX - 10, radix16Y - 15),
              new Vector2(targetX, radix16Y),
              new Vector2(targetX + 10, radix16Y - 15),
            ],
            1.0,
          ),
          speedText().position(
            new Vector2(targetX + 80, (quicksortY + radix16Y) / 2),
            1.0,
          ),
        );

        yield* waitFor(1.5);

        // Move back to original position
        yield* all(
          arrow().points(
            [
              new Vector2(arrowX, quicksortEndPos.y),
              new Vector2(arrowX, radix16EndPos.y),
            ],
            1.0,
          ),
          arrowTop().points(
            [
              new Vector2(arrowX - 10, quicksortEndPos.y + 15),
              new Vector2(arrowX, quicksortEndPos.y),
              new Vector2(arrowX + 10, quicksortEndPos.y + 15),
            ],
            1.0,
          ),
          arrowBottom().points(
            [
              new Vector2(arrowX - 10, radix16EndPos.y - 15),
              new Vector2(arrowX, radix16EndPos.y),
              new Vector2(arrowX + 10, radix16EndPos.y - 15),
            ],
            1.0,
          ),
          speedText().position(
            new Vector2(arrowX + 80, (quicksortEndPos.y + radix16EndPos.y) / 2),
            1.0,
          ),
        );

        yield* waitFor(1);

        // Fade out arrow and text
        yield* arrowGroup().opacity(0, 0.8);
        yield* waitFor(0.5);
      }

      // Add spotlight animation on second curve at 10^2
      const spotlightX = toScreenCoords(1e2, 1).x; // x = 10^2
      // Find the y-value of the second curve (Radix16) at x = 10^2
      const radix16At10_2 = radix16Data.find((d) => d.n >= 1e2);
      if (radix16At10_2) {
        const spotlightY = toScreenCoords(radix16At10_2.n, radix16At10_2.time).y;

        // Create spotlight using the utility
        const spotlight = createSpotlight(view, {
          initialWidth: 600,
          initialHeight: 600,
          initialPosition: new Vector2(spotlightX, spotlightY - 50), // Adjusted for container offset
          shape: 'rect',
          showBorder: true,
          borderColor: Solarized.yellow,
          borderWidth: 3,
        });

        // Hide spotlight initially
        spotlight.spotlightCenter().opacity(0);

        // Animate spotlight appearing
        yield* spotlight.show(0.5);
        yield* waitFor(1.0);
        yield* spotlight.hide(0.5);
        yield* waitFor(0.3);
      }

      // Now add the bucket cost line
      const bucketCostTime = 5e-5; // 5*10^-5
      const bucketCostY =
        -((log10(bucketCostTime) - logMinTime) / (logMaxTime - logMinTime)) *
          PLOT_HEIGHT +
        PLOT_HEIGHT / 2;

      // Add horizontal line at 10^-4
      const bucketLineRef = createRef<Line>();
      plotContainer().add(
        <Line
          ref={bucketLineRef}
          points={[
            new Vector2(-PLOT_WIDTH / 2, bucketCostY),
            new Vector2(PLOT_WIDTH / 2, bucketCostY),
          ]}
          stroke={Solarized.base01}
          lineWidth={2}
          opacity={0}
          lineDash={[10, 5]} // Dashed line
        />,
      );

      // Add text label above the line on the right
      const bucketLabelRef = createRef<MyLatex>();
      plotContainer().add(
        <MyLatex
          ref={bucketLabelRef}
          tex="\text{Cost of iterating over }2^{16}\text{ buckets}"
          fontSize={24}
          fill={Solarized.text}
          position={new Vector2(PLOT_WIDTH / 2 - 200, bucketCostY - 30)}
          opacity={0}
        />,
      );

      // Store references for later animation
      bucketLine = bucketLineRef();
      bucketLabel = bucketLabelRef();

      // Animate the line and label appearing
      yield* waitFor(0.5);
      yield* all(bucketLineRef().opacity(1, 0.8), bucketLabelRef().opacity(1, 0.8));
    }

    // After adding the final curve (Radixsort 8-bit), move the line and update text
    if (i === 2) {
      const newBucketCostTime = 5e-7; // 5*10^-7
      const newBucketCostY =
        -((log10(newBucketCostTime) - logMinTime) / (logMaxTime - logMinTime)) *
          PLOT_HEIGHT +
        PLOT_HEIGHT / 2;

      yield* waitFor(0.5);
      yield* all(
        // Move the line to new height
        bucketLine.points(
          [
            new Vector2(-PLOT_WIDTH / 2, newBucketCostY),
            new Vector2(PLOT_WIDTH / 2, newBucketCostY),
          ],
          1.0,
        ),
        // Move and update the text
        bucketLabel.position(
          new Vector2(PLOT_WIDTH / 2 - 200, newBucketCostY - 30),
          1.0,
        ),
        bucketLabel.tex('\\text{Cost of iterating over } 2^{8} \\text{ buckets}', 1.0),
      );
    }
  }
  yield* waitFor(2);

  // // Create highlight rectangle coordinates
  // // Offset of plotContainer we introduced at the top
  // const CONTAINER_SHIFT = new Vector2(0, -50);

  // // Helper to convert plot coordinates to local coordinates
  // const plotToLocal = (v: Vector2) => v.add(CONTAINER_SHIFT);

  // // Lower left: x = 10^2, y = bottom of plot
  // // Upper right: x = 10^10, y = 10^2 (time = 100 seconds)
  // const lowerLeftCoords = plotToLocal(toScreenCoords(1e2, pow10(logMinTime)));
  // const upperRightCoords = plotToLocal(toScreenCoords(1e10, 1e2));

  // const rectWidth = upperRightCoords.x - lowerLeftCoords.x;
  // const rectHeight = lowerLeftCoords.y - upperRightCoords.y; // Note: y is flipped
  // const rectCenter = new Vector2(
  //   (lowerLeftCoords.x + upperRightCoords.x) / 2,
  //   (lowerLeftCoords.y + upperRightCoords.y) / 2,
  // );

  // // Create spotlight using the utility
  // const spotlight = createSpotlight(view, {
  //   initialWidth: rectWidth,
  //   initialHeight: rectHeight,
  //   initialPosition: rectCenter,
  //   shape: 'rect',
  //   showBorder: true,
  //   borderColor: Solarized.blue,
  //   borderWidth: 4,
  // });

  // // Hide spotlight initially
  // spotlight.spotlightCenter().opacity(0);

  // // Add highlight text on top of the spotlight (commented out for now)
  // /*
  // const highlightText = createRef<MyTxt>();
  // view.add(
  //   <MyTxt
  //     ref={highlightText}
  //     text="Radixsort fast"
  //     fontSize={48}
  //     fontWeight={600}
  //     fill={Solarized.text}
  //     position={rectCenter}
  //     opacity={0}
  //     zIndex={200}  // Above spotlight
  //   />,
  // );
  // */

  // // Animate spotlight appearing with fade-in
  // yield* spotlight.spotlightCenter().opacity(1, 1.0);
  // yield* waitFor(0.5);
  // // yield* highlightText().opacity(1, 0.8);

  // yield* waitFor(2);

  // // Calculate new rectangle position and size for "Radixsort slow" region
  // // Use left plot border instead of x=0 (log(0) is impossible)
  // const newLowerLeftCoords = plotToLocal(
  //   toScreenCoords(pow10(logMinN), pow10(logMinTime)),
  // );
  // const newRightEdgeCoords = plotToLocal(toScreenCoords(1e2, pow10(logMinTime)));

  // const newWidth = newRightEdgeCoords.x - newLowerLeftCoords.x;
  // const newCenter = new Vector2(
  //   (newLowerLeftCoords.x + newRightEdgeCoords.x) / 2,
  //   rectCenter.y, // Keep same vertical center
  // );

  // // Animate spotlight moving and resizing to new position
  // yield* spotlight.moveAndResize(newCenter, [newWidth, rectHeight], 1.5);
  // // yield* all(
  // //   spotlight.moveAndResize(newCenter, [newWidth, rectHeight], 1.5),
  // //   highlightText().position(newCenter, 1.5),
  // //   highlightText().text('Radixsort\nslow', 1.5),
  // // );

  // yield* waitFor(2);

  // // Fade out the spotlight dimming and wait
  // yield* spotlight.hide(1.0);
  yield* waitFor(1);
});
