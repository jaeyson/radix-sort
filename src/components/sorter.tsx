import { Line, Node, NodeProps } from '@motion-canvas/2d';
import {
  all,
  any,
  chain,
  createRef,
  delay,
  easeInQuad,
  easeOutBounce,
  linear,
  PossibleVector2,
  Reference,
  sequence,
  useLogger,
  Vector2,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';

export interface SorterProps extends NodeProps {
  n?: number;
}

export interface SortedNode {
  node: Node;
  sortKey: number;
}

const makeFunnel = () => {
  return (
    <Line
      points={[
        [-50, 100],
        [-50, 0],
        [-100, -50],
        [100, -50],
        [50, -0],
        [50, 100],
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
  funnel: Reference<Node>;
  queuedNodes: SortedNode[];
  nodesInBuckets: SortedNode[][] = [];
  bucketWidth: number = 100;
  bucketHeight: number = 200;

  private bucketPos(i: number) {
    return new Vector2((i - this.nBuckets / 2 + 0.5) * this.bucketWidth, 0);
  }

  public constructor(props?: SorterProps) {
    super({ ...props });
    this.nBuckets = props.n ?? 10;
    this.buckets = createRef<Node>();
    this.funnel = createRef<Node>();
    this.queuedNodes = [];
    this.nodesInBuckets = Array.from({ length: this.nBuckets }, () => []);

    this.add(
      <>
        <Node ref={this.buckets} y={200} />
        <Node ref={this.funnel} x={this.bucketPos(0).x} y={-200}>
          {makeFunnel()}
        </Node>
      </>,
    );
    for (let i = 0; i <= this.nBuckets; i++) {
      const pos = this.bucketPos(i - 0.5).x;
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
    }
  }

  getNodePosition(i: number): Vector2 {
    const queueHeadPosition = this.funnel().position().add([0, -100]);
    return queueHeadPosition.add([80 * i, 0]);
  }

  *consume() {
    if (this.queuedNodes.length === 0) {
      throw new Error('No nodes to consume');
    }
    const headSortedNode = this.queuedNodes.shift()!;
    const { node: headNode, sortKey } = headSortedNode;

    yield* headNode.position(this.getNodePosition(0), 0.5);

    const anims = [headNode.position.add([0, 100], 0.5)];

    yield* all(...anims);

    const yOffset = -50;
    const heightPerNode = 70;

    yield* moveAtConstantSpeed(headNode, this.bucketPos(0).addY(yOffset));
    yield* moveAtConstantSpeed(headNode, this.bucketPos(sortKey).addY(yOffset));

    yield* headNode.position(
      this.bucketPos(sortKey).addY(
        this.bucketHeight - heightPerNode * (this.nodesInBuckets[sortKey].length + 0.5),
      ),
      0.5,
      easeOutBounce,
    );
    this.nodesInBuckets[sortKey].push(headSortedNode);
  }

  *output() {
    const outputFunnel = makeFunnel();
    outputFunnel.opacity(0);
    outputFunnel.position(this.bucketPos(0).addY(this.bucketHeight + 75));
    this.view().add(outputFunnel);
    yield* outputFunnel.opacity(1, 0.5);

    const outputStartPosition = outputFunnel.position().add([-300, 150]);
    let nOutputted = 0;

    for (let i = 0; i < this.nBuckets; i++) {
      const anims = [];
      for (const sortedNode of this.nodesInBuckets[i]) {
        const targetPosition = outputStartPosition.add([80 * nOutputted, 0]);
        anims.push(
          chain(
            sortedNode.node.position(
              [sortedNode.node.x(), outputStartPosition.y],
              0.5,
              easeInQuad,
            ),
            sortedNode.node.position(targetPosition, 0.5, easeInQuad),
          ),
        );
        nOutputted++;
      }
      const nInBucket = this.nodesInBuckets[i].length;
      const moveFunnelToNextBucket = moveAtConstantSpeed(outputFunnel, [
        this.bucketPos(i + 1).x,
        outputFunnel.position.y(),
      ]);
      if (nInBucket === 0) {
        yield* moveFunnelToNextBucket;
      } else {
        yield* any(
          sequence(0.3, ...anims),
          delay(0.3 * nInBucket + 0.3, moveFunnelToNextBucket),
        );
      }
    }
  }

  *queueUp(queuedNode: SortedNode) {
    const targetPosition = this.getNodePosition(this.queuedNodes.length);
    this.queuedNodes.push(queuedNode);
    yield* queuedNode.node.position(targetPosition, 0.5);
  }
}
