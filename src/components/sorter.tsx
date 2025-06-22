import { Circle, Line, Node, NodeProps } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeInBounce,
  easeInQuad,
  easeOutBounce,
  linear,
  Reference,
  useLogger,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { moveTo, nextTo } from '../utilities_moving';
import { MyTxt } from '../utilities_text';

export interface SorterProps extends NodeProps {
  n?: number;
}

export interface SortedNode {
  node: Node;
  sortKey: number;
}

export class Sorter extends Node {
  n: number;
  bins: Reference<Node>;
  funnel: Reference<Node>;
  queuedNodes: SortedNode[];
  nodesInBuckets: SortedNode[][] = [];
  binWidth: number = 100;
  binHeight: number = 200;

  private binPos(i: number) {
    return new Vector2((i - this.n / 2 + 0.5) * this.binWidth, 0);
  }

  public constructor(props?: SorterProps) {
    super({ ...props });
    this.n = props.n ?? 10;
    this.bins = createRef<Node>();
    this.funnel = createRef<Node>();
    this.queuedNodes = [];
    this.nodesInBuckets = Array.from({ length: this.n }, () => []);

    this.add(
      <>
        <Node ref={this.bins} y={200} />
        <Node ref={this.funnel} x={this.binPos(0).x} y={-200}>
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
        </Node>
      </>,
    );
    for (let i = 0; i <= this.n; i++) {
      const pos = this.binPos(i - 0.5).x;
      this.bins().add(
        <Line
          points={[
            [pos, -this.binHeight],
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

    const anims = [headNode.position.add([0, 100], 0.5)];
    for (let i = 0; i < this.queuedNodes.length; i++) {
      anims.push(this.queuedNodes[i].node.position(this.getNodePosition(i), 0.5));
    }

    yield* all(...anims);

    const timeToLast = 1.2;
    const distanceToLast = this.binPos(0).sub(this.binPos(this.n - 1)).magnitude;
    const timePerDistance = timeToLast / distanceToLast;

    const yOffset = -50;
    const heightPerNode = 70;

    const moveAtConstantSpeed = (pos: Vector2) => {
      const distance = pos.sub(headNode.position()).magnitude;
      return headNode.position(pos, distance * timePerDistance, linear);
    };

    yield* moveAtConstantSpeed(this.binPos(0).addY(yOffset));
    yield* moveAtConstantSpeed(this.binPos(sortKey).addY(yOffset));

    yield* headNode.position(
      this.binPos(sortKey).addY(
        this.binHeight - heightPerNode * this.nodesInBuckets[sortKey].length,
      ),
      0.5,
      easeOutBounce,
    );

    this.nodesInBuckets[sortKey].push(headSortedNode);
  }

  *queueUp(queuedNode: SortedNode) {
    const logger = useLogger();

    const queueHeadPosition = this.funnel().position().add([0, -100]);
    const targetPosition = this.getNodePosition(this.queuedNodes.length);
    yield* queuedNode.node.position(targetPosition, 0.5);
    this.queuedNodes.push(queuedNode);
  }
}
