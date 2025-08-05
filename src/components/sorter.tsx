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
  useRandom,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';
import {
  doorSound,
  marbleBounceSounds,
  marbleHitSounds,
  playSuckSound,
  suckSound,
} from '../utilities_audio';

export interface SorterProps extends NodeProps {
  nBuckets?: number;
  funnelColor?: string;
  queueBase?: number;
  queueOffset?: number;
  bucketHeight?: number;
  bucketWidth?: number;
}

export interface SortableNode {
  node: Node;
  value: number;
}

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
  queueBase: number = 150;

  funnelColor: string;

  public bucketPos(i: number, absolute = true): Vector2 {
    const relative = new Vector2((i - this.nBuckets / 2 + 0.5) * this.bucketWidth, 0);
    if (absolute) {
      return this.position().add(relative);
    } else {
      return relative;
    }
  }

  queuedNodePos(i: number): Vector2 {
    const queueHeadPosition = this.position().add(this.funnel().position());
    return queueHeadPosition.add([this.queueOffset * i + this.queueBase, 0]);
  }

  public constructor(props?: SorterProps) {
    super({ ...props });
    this.nBuckets = props.nBuckets ?? 10;
    if ((props as any)?.queueBase !== undefined) {
      this.queueBase = (props as any).queueBase;
    }
    if ((props as any)?.queueOffset !== undefined) {
      this.queueOffset = (props as any).queueOffset;
    }
    this.buckets = createRef<Node>();
    this.bucketFloors = [];
    this.funnel = createRef<Node>();
    this.queuedNodes = [];
    this.nodesInBuckets = Array.from(
      { length: this.nBuckets },
      () => [] as SortableNode[],
    );
    this.funnelColor = props.funnelColor || Solarized.gray;
    this.bucketHeight = props.bucketHeight || this.bucketHeight;
    this.bucketWidth = props.bucketWidth || this.bucketWidth;

    this.add(
      <>
        <Node ref={this.buckets} y={this.bucketHeight} />
        <Node ref={this.funnel} x={this.bucketPos(-1.5, false).x} y={-170}>
          <Line
            points={[
              [-40, 70],
              [-40, 0],
              [-40, -40],
              [60, -40],
              [100, -80],
              [100, 80],
              [60, 40],
              [40, 40],
              [40, 0],
              [40, 70],
            ]}
            lineWidth={3}
            fill={this.funnelColor}
          />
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

    const random = useRandom();
    playSuckSound(0, 500);

    yield* headNode.to(this.funnel(), 0.5);

    const yOffset = -50;
    const heightPerNode = 70;

    const bucket = sortKey(value);
    if (bucket < 0 || bucket >= this.nBuckets) {
      throw new Error(`Bucket index out of bounds: ${bucket}`);
    }

    yield* moveAtConstantSpeed(headNode, this.bucketPos(-1.5).addY(yOffset));
    playSuckSound(0.1, 1200);
    yield* headNode.position(this.bucketPos(bucket).addY(yOffset), 0.5);

    const previousNNodes = this.nodesInBuckets[bucket].length;
    this.nodesInBuckets[bucket].push(headSortableNode);

    // bfsSounds[bucket].play();
    marbleBounceSounds[random.nextInt(0, marbleBounceSounds.length)]
      // .detune(random.nextInt(-100, 100))
      .gain(-11)
      .play(0);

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

  *consumeAll(sortKey: (x: number) => number) {
    const consumeAnims = [];
    for (let i = 0; i < this.queuedNodes.length; i++) {
      consumeAnims.push(this.consume(sortKey));
    }
    yield* sequence(0.5, ...consumeAnims);
  }

  /** setting outputPositionAbsolute to false means the vector will be added to
   * the default output position */
  *outputAll(outputStartPosition?: PossibleVector2, outputPositionAbsolute = true) {
    const defaultOutputStartPosition = this.bucketPos(0).add([
      -250,
      this.bucketHeight + 75,
    ]);

    let outputStartVec: Vector2;
    if (outputStartPosition) {
      if (!outputPositionAbsolute) {
        outputStartVec = defaultOutputStartPosition.add(outputStartPosition);
      } else {
        outputStartVec = new Vector2(outputStartPosition);
      }
    } else {
      if (!outputPositionAbsolute) {
        throw new Error(
          'If outputPositionAbsolute is false, outputStartPosition must be provided',
        );
      } else {
        outputStartVec = defaultOutputStartPosition;
      }
    }

    const delayPerStep = 0.2;
    const fallLengthBase = 0.3;
    const horizontalMoveTime = 0.5;
    let outputArray: SortableNode[] = [];
    let animsPerBucket = [];
    let delaySec = 0;

    const random = useRandom();

    for (let i = 0; i < this.nBuckets; i++) {
      const anims = [];
      const nInBucket = this.nodesInBuckets[i].length;
      for (let j = 0; j < nInBucket; j++) {
        const sortableNode = this.nodesInBuckets[i][j];
        const targetPosition = outputStartVec.add([
          this.queueOffset * outputArray.length,
          0,
        ]);
        const fallLength = fallLengthBase + 0.1 * j;
        anims.push(
          chain(
            sortableNode.node.position(
              [sortableNode.node.x(), outputStartVec.y],
              fallLength,
              easeInQuad,
            ),
            sortableNode.node.position(targetPosition, horizontalMoveTime, easeInQuad),
          ),
        );
        outputArray.push(sortableNode);

        const hitGroundDelay = delaySec + (1 + j) * delayPerStep + fallLength;
        marbleHitSounds[random.nextInt(0, marbleHitSounds.length)]
          .detune(random.nextInt(-100, 100))
          .gain(-10)
          .play(hitGroundDelay);

        // Horizontal hit
        marbleHitSounds[random.nextInt(0, marbleHitSounds.length)]
          .detune(random.nextInt(-100, 100))
          .gain(-15)
          .play(hitGroundDelay + horizontalMoveTime);
      }

      const openDoor = this.bucketFloors[i].end(0, delayPerStep);

      let animGroup;
      if (nInBucket === 0) {
        animGroup = openDoor;
      } else {
        animGroup = chain(openDoor, sequence(delayPerStep, ...anims));
      }
      doorSound.gain(-3).play(delaySec);

      animsPerBucket.push(delay(delaySec, animGroup));
      delaySec += delayPerStep * (1 + nInBucket);

      // Reset the bucket for the next output
      this.nodesInBuckets[i] = [];
    }

    yield* all(...animsPerBucket);

    return outputArray;
  }

  *closeDoors() {
    const closeAnims = this.bucketFloors.map((floor) => floor.end(1, 0.25));
    yield* all(...closeAnims);
  }

  *queueUp(queuedNode: SortableNode) {
    const targetPosition = this.queuedNodePos(this.queuedNodes.length);
    this.queuedNodes.push(queuedNode);
    yield* queuedNode.node.position(targetPosition, 0.5);
  }

  *queueUpAll(queuedNodes: SortableNode[], delay: number = 0.17) {
    const random = useRandom();
    for (let i = 0; i < queuedNodes.length; i++) {
      playSuckSound(delay * i);
    }

    yield* sequence(
      delay,
      ...queuedNodes.map((queuedNode) => this.queueUp(queuedNode)),
    );
  }
}
