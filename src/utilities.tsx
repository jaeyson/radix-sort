import { Img, Layout, LayoutProps, Node, Rect } from '@motion-canvas/2d';
import {
  Color,
  createRef,
  Reference,
  useLogger,
  useRandom,
  Vector2,
  waitFor,
} from '@motion-canvas/core';

export const Solarized = {
  base03: '#002b36',
  base02: '#073642',
  base01: '#586e75',
  base00: '#657b83',
  base0: '#839496',
  base1: '#93a1a1',
  base2: '#eee8d5',
  base3: '#fdf6e3',
  yellow: '#d0b700',
  yellow2: '#b58900', // The original Solarized yellow
  orange: '#c1670c',
  orange2: '#cb4b16', // The original Solarized orange - too close to red
  red: '#dc322f',
  magenta: '#d33682',
  violet: '#6c71c4',
  blue: '#268bd2',
  cyan: '#2aa198',
  green: '#859900',

  background: '#eee8d5', // base2
  text: '#657b83', //  base00
  gray: '#657b83', //  base00
  proverText: '#b58900', // yellow
  verifierText: '#073642', // base02
};

export const solarizedPalette = [
  Solarized.red,
  Solarized.orange,
  Solarized.yellow,
  Solarized.green,
  Solarized.cyan,
  Solarized.blue,
  Solarized.violet,
  Solarized.magenta,
  '#3ecea0', // We've run out of solarized :(
];

export const FONT_FAMILY = 'Computer Modern Serif, Noto Color Emoji, sans-serif';
// sans-serif so that it's visible CMU hasn't loaded
// (if this has happened to you, just force a HMR update by touching a file)

// Animation timing constants
export const TIMING = {
  FAST: 0.5,
  MEDIUM: 1,
  SLOW: 2,
  VERY_SLOW: 3,
  EXTRA_SLOW: 5,
  DELAY_FAST: 0.05,
  DELAY_MEDIUM: 0.2,
  DELAY_SLOW: 0.5,
} as const;

// Typography constants
export const FONT_SIZES = {
  LARGE: 72,
  MEDIUM: 50,
  SMALL: 40,
  EXTRA_SMALL: 32,
  TINY: 28,
} as const;
export const fontSize = FONT_SIZES.MEDIUM;

export interface IconProps extends LayoutProps {
  path: string;
  color: Color | string;
}

export class Icon extends Layout {
  public readonly image: Reference<Img>;

  public constructor(props?: IconProps) {
    super({ ...props });

    this.image = createRef<Img>();

    this.add(
      <Layout layout cache>
        <Img ref={this.image} layout={false} src={props.path} />
        <Rect
          layout={false}
          size={() => Math.max(this.image().width(), this.image().height())}
          rotation={this.image().rotation}
          fill={props.color}
          compositeOperation={'source-in'}
        />
      </Layout>,
    );
  }
}

export function* indicate(node: Node, newScale: number = 1.5) {
  // Save current z-level
  const oldZ = node.zIndex(); // get current z-value

  // Move it to the front
  yield* node.zIndex(999, 0); // instantly set z to a very large number

  const scale = node.scale();
  // Animate scale up and back down
  yield* node.scale(scale.mul(newScale), 0.3);
  yield* waitFor(0.5);
  yield* node.scale(scale, 0.3);

  // Restore old z
  yield* node.zIndex(oldZ, 0);
}

export function shuffleArray(array: any[]) {
  const random = useRandom();
  for (let i = array.length - 1; i > 0; i--) {
    const j = random.nextInt(0, i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
}

export function bentArcPoints(
  start: Vector2,
  end: Vector2,
  deviation: number,
): Vector2[] {
  const mid = start.add(end).scale(0.5);
  const perp = end.sub(start).normalized.perpendicular;
  const third = mid.add(perp.scale(deviation));
  return [start, third, end];
}

/**
 * Debug utility to dump the scene tree with draw order, z-index, and compositing info
 * Useful for debugging draw order and masking issues
 */
export function dumpTree(n: Node, logger: ReturnType<typeof useLogger>, depth = 0) {
  const pad = '  '.repeat(depth);
  const name = n.constructor.name;
  const z = (n as any).zIndex?.() ?? 0;
  const vis = (n as any).visible?.() ?? true;
  const op = (n as any).opacity?.() ?? 1;
  logger.info(`${pad}${name} z=${z} vis=${vis} op=${op}`);
  // show composite mode if present (lens may use it)
  const comp = (n as any).compositeOperation?.();
  if (comp) logger.info(`${pad}  compositeOperation=${comp}`);
  for (const c of n.children?.() ?? []) dumpTree(c as Node, logger, depth + 1);
}

/**
 * Get world edges and bounds for a node - useful for debugging positioning
 */
export function edgesInWorld(n: Node) {
  const w = (n as any).width?.() ?? 0;
  const h = (n as any).height?.() ?? 0;
  const toWorld = n.localToWorld();
  const tl = toWorld.transformPoint({ x: -w / 2, y: -h / 2 });
  const br = toWorld.transformPoint({ x: w / 2, y: h / 2 });
  const c = toWorld.transformPoint({ x: 0, y: 0 });
  return { tl, br, c, w, h };
}
