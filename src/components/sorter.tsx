import { Line, Node, NodeProps } from '@motion-canvas/2d';
import {
  all,
  any,
  chain,
  createRef,
  easeInQuad,
  easeOutBounce,
  linear,
  PossibleVector2,
  Reference,
  sequence,
  useLogger,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';

export interface SorterProps extends NodeProps {
  nBuckets?: number;
}

export interface SortableNode {
  node: Node;
  value: number;
}

const makeFunnel = () => {
  return (
    <Line
      points={[
        [-50, 50],
        [-50, 0],
        [-75, -50],
        [75, -50],
        [50, -0],
        [50, 50],
      ]}
      lineWidth={3}
      fill={Solarized.green}
    />
  );
};

const moveAtConstantSpeed = (node: Node, pos: PossibleVector2) => {
  const distance = new Vector2(pos).sub(node.position()).magnitude;
  const speedPixelsPerSecond = 800;
  return node.position(pos, distance / speedPixelsPerSecond, linear);
};

export class Sorter extends Node {
  nBuckets: number;
  buckets: Reference<Node>;
  bucketFloors: Line[] = [];
  funnel: Reference<Node>;
  queuedNodes: SortableNode[];
  nodesInBuckets: SortableNode[][] = [];

  // Layout parameters
  bucketWidth: number = 100;
  bucketHeight: number = 200;
  queueOffset: number = 90;

  private bucketPos(i: number, absolute = true): Vector2 {
    const relative = new Vector2((i - this.nBuckets / 2 + 0.5) * this.bucketWidth, 0);
    if (absolute) {
      return this.position().add(relative);
    } else {
      return relative;
    }
  }

  queuedNodePos(i: number): Vector2 {
    const queueHeadPosition = this.position().add(this.funnel().position());
    return queueHeadPosition.add([this.queueOffset * i + 100, 0]);
  }

  public constructor(props?: SorterProps) {
    super({ ...props });
    this.nBuckets = props.nBuckets ?? 10;
    this.buckets = createRef<Node>();
    this.bucketFloors = [];
    this.funnel = createRef<Node>();
    this.queuedNodes = [];
    this.nodesInBuckets = Array.from(
      { length: this.nBuckets },
      () => [] as SortableNode[],
    );

    this.add(
      <>
        <Node ref={this.buckets} y={200} />
        <Node ref={this.funnel} x={this.bucketPos(-1, false).x} y={-150}>
          {makeFunnel()}
        </Node>
      </>,
    );
    for (let i = 0; i <= this.nBuckets; i++) {
      const pos = this.bucketPos(i - 0.5, false).x;
      const bucketFloor = (
        <Line
          points={[this.bucketPos(i - 0.5, false), this.bucketPos(i + 0.5, false)]}
          stroke={Solarized.gray}
          lineWidth={3}
        />
      );
      this.buckets().add(
        <Line
          points={[
            [pos, -this.bucketHeight],
            [pos, 0],
          ]}
          stroke={Solarized.gray}
          lineWidth={3}
        />,
      );
      if (i < this.nBuckets) {
        this.buckets().add(bucketFloor);
        this.bucketFloors.push(bucketFloor as Line);
      }
    }
  }

  *consume(sortKey: (x: number) => number) {
    if (this.queuedNodes.length === 0) {
      throw new Error('No nodes to consume');
    }
    const headSortableNode = this.queuedNodes.shift()!;
    const { node: headNode, value } = headSortableNode;

    yield* headNode.position(this.position().add(this.funnel().position()), 0.5);

    const yOffset = -50;
    const heightPerNode = 70;

    const bucket = sortKey(value);
    if (bucket < 0 || bucket >= this.nBuckets) {
      throw new Error(`Bucket index out of bounds: ${bucket}`);
    }

    yield* moveAtConstantSpeed(headNode, this.bucketPos(-1).addY(yOffset));
    yield* headNode.position(this.bucketPos(bucket).addY(yOffset), 0.5);

    const previousNNodes = this.nodesInBuckets[bucket].length;
    this.nodesInBuckets[bucket].push(headSortableNode);

    yield* all(
      headNode.position(
        this.bucketPos(bucket).addY(
          this.bucketHeight - heightPerNode * (previousNNodes + 0.5),
        ),
        0.6,
        easeOutBounce,
      ),
      headNode.opacity(1, 0.3),
    );
  }

  *output(outputStartPosition?: Vector2) {
    outputStartPosition =
      outputStartPosition || this.bucketPos(0).add([-250, this.bucketHeight + 75]);

    let outputArray: SortableNode[] = [];

    for (let i = 0; i < this.nBuckets; i++) {
      const anims = [];
      const nInBucket = this.nodesInBuckets[i].length;
      for (let j = 0; j < nInBucket; j++) {
        const sortableNode = this.nodesInBuckets[i][j];
        const targetPosition = outputStartPosition.add([
          this.queueOffset * outputArray.length,
          0,
        ]);
        anims.push(
          chain(
            sortableNode.node.position(
              [sortableNode.node.x(), outputStartPosition.y],
              0.3 + 0.1 * j,
              easeInQuad,
            ),
            sortableNode.node.position(targetPosition, 0.5, easeInQuad),
          ),
        );
        outputArray.push(sortableNode);
      }

      const delayPerNode = 0.2;
      const openDoor = chain(
        this.bucketFloors[i].end(0, 0.25),
        // The waitFor() is here because below we use any(), which waits for the first animation to finish.
        // This way we don't start emptying the next bucket too soon if there's a lot to do in this one.
        waitFor(delayPerNode * nInBucket),
      );

      if (nInBucket === 0) {
        yield* openDoor;
      } else {
        yield* any(openDoor, sequence(delayPerNode, ...anims));
      }
    }

    return outputArray;
  }

  *queueUp(queuedNode: SortableNode) {
    const targetPosition = this.queuedNodePos(this.queuedNodes.length);
    this.queuedNodes.push(queuedNode);
    yield* queuedNode.node.position(targetPosition, 0.5);
  }

  *queueUpAll(queuedNodes: SortableNode[], delay: number) {
    yield* sequence(
      delay,
      ...queuedNodes.map((queuedNode) => this.queueUp(queuedNode)),
    );
  }
}
