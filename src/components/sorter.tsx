import { Circle, Line, Node, NodeProps } from '@motion-canvas/2d';
import {
  createRef,
  easeInBounce,
  easeInQuad,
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

export class Sorter extends Node {
  n: number;
  bins: Reference<Node>;
  funnel: Reference<Node>;
  queuedNodes: Node[];
  binWidth: number = 100;

  private binPos(i: number) {
    return new Vector2((i - this.n / 2 + 0.5) * this.binWidth, 0);
  }

  public constructor(props?: SorterProps) {
    super({ ...props });
    this.n = props.n ?? 10;
    this.bins = createRef<Node>();
    this.funnel = createRef<Node>();
    this.queuedNodes = [];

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
            stroke={Solarized.gray}
            lineWidth={3}
          />
        </Node>
      </>,
    );
    for (let i = 0; i <= this.n; i++) {
      const pos = this.binPos(i - 0.5).x;
      this.bins().add(
        <Line
          points={[
            [pos, -200],
            [pos, 0],
          ]}
          stroke={Solarized.gray}
          lineWidth={3}
        />,
      );
    }
  }

  *consume(obj: Node, bin: number) {
    const abs = this.bins().localToWorld().transformPoint(this.binPos(bin).addY(-50));
    yield* obj.absolutePosition(abs, 0.5, easeInQuad);
  }

  *queueUp(obj: Node) {
    const logger = useLogger();

    const queueHeadPosition = this.funnel().position().add([0, -100]);
    let targetPosition: Vector2;
    if (this.queuedNodes.length > 0) {
      const lastNode = this.queuedNodes[this.queuedNodes.length - 1];
      const lastNodePosition = lastNode.position();
      targetPosition = new Vector2(lastNodePosition.x + 50, lastNodePosition.y);
    } else {
      targetPosition = queueHeadPosition;
    }
    yield* obj.position(targetPosition, 1.0);
    this.queuedNodes.push(obj);
  }
}
