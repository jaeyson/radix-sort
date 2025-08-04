import { Shape, ShapeProps } from '@motion-canvas/2d';
import {
  Color,
  createSignal,
  SignalValue,
  SimpleSignal,
  Vector2,
} from '@motion-canvas/core';

import { Solarized } from './utilities';

export interface IconProps extends ShapeProps {
  iconColor?: SignalValue<Color | string>;
  iconSize?: SignalValue<number>;
}

/**
 * Generates an icon shape based on the gen_icon function from rubiks-cube-video
 * The icon is created using 5 points connected by arcs with specific radii
 */
export class Icon extends Shape {
  public readonly iconColor: SimpleSignal<Color, this>;
  public readonly iconSize: SimpleSignal<number, this>;

  public constructor(props?: IconProps) {
    super(props);

    const initialColor = props?.iconColor ?? Solarized.blue;
    const colorValue =
      typeof initialColor === 'string'
        ? new Color(initialColor)
        : (initialColor as Color);

    this.iconColor = createSignal(colorValue, Color.lerp, this);

    this.iconSize = createSignal(props?.iconSize ?? 100, undefined, this);
  }

  protected override draw(context: CanvasRenderingContext2D) {
    const color = this.iconColor();
    const size = this.iconSize();

    // Original points from the Python code
    const originalPoints = [
      new Vector2(407.837, 313.233),
      new Vector2(340.843, 431.234),
      new Vector2(297.995, 558.503),
      new Vector2(253.986, 431.689),
      new Vector2(187.414, 311.624),
    ];

    // Calculate center and scale points
    const minX = Math.min(...originalPoints.map((p) => p.x));
    const maxX = Math.max(...originalPoints.map((p) => p.x));
    const minY = Math.min(...originalPoints.map((p) => p.y));
    const maxY = Math.max(...originalPoints.map((p) => p.y));
    const originalWidth = maxX - minX;
    const originalHeight = maxY - minY;
    const scale = size / originalHeight;

    // Transform points to be centered and scaled
    const center = new Vector2((minX + maxX) / 2, (minY + maxY) / 2);
    const points = originalPoints.map((p) => p.sub(center).mul(scale));

    // Arc radii from the Python code, scaled
    const radii = [119.256, 70.9444, 70.9444, 119.256, 216.488].map((r) => r * scale);

    context.fillStyle = color.toString();
    context.strokeStyle = color.toString();
    context.lineWidth = this.lineWidth();

    context.save();
    // Rotate 180 degrees to match expected orientation
    context.rotate(Math.PI);

    context.beginPath();

    // Start at the first point
    context.moveTo(points[0].x, points[0].y);

    // Draw arcs between consecutive points
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      const radius = radii[i];

      // Calculate the arc parameters
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const chord = Math.sqrt(dx * dx + dy * dy);

      if (chord > 0 && radius > chord / 2) {
        // Calculate the center of the arc
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;

        // Height of the arc (sagitta)
        const h = radius - Math.sqrt(radius * radius - (chord / 2) * (chord / 2));

        // Direction perpendicular to the chord
        const perpX = -dy / chord;
        const perpY = dx / chord;

        // Center of the circle
        const centerX = midX + perpX * (radius - h);
        const centerY = midY + perpY * (radius - h);

        // Calculate angles
        const angle1 = Math.atan2(p1.y - centerY, p1.x - centerX);
        const angle2 = Math.atan2(p2.y - centerY, p2.x - centerX);

        // Draw the arc
        context.arc(centerX, centerY, radius, angle1, angle2, false);
      } else {
        // If the chord is too long for the given radius, draw a line
        context.lineTo(p2.x, p2.y);
      }
    }

    context.closePath();

    if (this.fill()) {
      context.fill();
    }
    if (this.stroke()) {
      context.stroke();
    }

    context.restore();
  }
}

/**
 * Helper function to create an Icon with default properties
 * Similar to the original gen_icon function
 */
export function genIcon(
  color: Color | string = Solarized.blue,
  size: number = 100,
  props?: IconProps,
): Icon {
  return new Icon({
    ...props,
    iconColor: color,
    iconSize: size,
    fill: color,
    stroke: color,
  });
}
