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
  queue: Reference<Node>;
  binWidth: number = 100;

  private binPos(i: number) {
    return new Vector2((i - this.n / 2 + 0.5) * this.binWidth, 0);
  }

  public constructor(props?: SorterProps) {
    super({ ...props });
    this.n = props.n ?? 10;
    this.bins = createRef<Node>();
    this.funnel = createRef<Node>();
    this.queue = createRef<Node>();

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
        <Node x={this.binPos(0).x} y={-200}>
          <Node ref={this.queue}></Node>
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
    // Put the object into the queue coordinate system and animate it to the queue position.
    const logger = useLogger();

    // First figure out its original position expressed in the queue's coordinate system.
    const p = obj.position().transformAsPoint(this.queue().localToWorld());
    // No idea why this offset is needed
    // .add([-60, 60]);
    logger.info(JSON.stringify(p));

    this.queue().add(obj);
    logger.info(JSON.stringify(obj.absolutePosition()));
    obj.position(p);

    // this.queue().

    yield* obj.position([0 * this.queue().children().length, 0], 1.0);
  }
}
