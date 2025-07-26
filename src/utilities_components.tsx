import { Layout, Rect, View2D } from '@motion-canvas/2d';
import { createRef } from '@motion-canvas/core';
import { Solarized } from './utilities';
import { MyTxt, MyLatex } from './utilities_text';

// Box styling constants for consistent bounding rectangles
export const BOX_STYLE = {
  RADIUS: 30,
  STROKE_WIDTH: 5,
  PADDING_WIDTH: 120,
  PADDING_HEIGHT: 80,
} as const;

// Reusable bounding rectangle with consistent styling
export const BoundingRect = ({
  children,
  contentRef,
  stroke = Solarized.blue,
  fill = Solarized.base3,
  radius = BOX_STYLE.RADIUS,
  lineWidth = BOX_STYLE.STROKE_WIDTH,
  paddingWidth = BOX_STYLE.PADDING_WIDTH,
  paddingHeight = BOX_STYLE.PADDING_HEIGHT,
  ref,
  ...props
}: {
  children: any;
  contentRef: () => Layout;
  stroke?: string;
  fill?: string;
  radius?: number;
  lineWidth?: number;
  paddingWidth?: number;
  paddingHeight?: number;
  ref?: any;
  [key: string]: any;
}) => (
  <Rect
    ref={ref}
    radius={radius}
    stroke={stroke}
    lineWidth={lineWidth}
    fill={fill}
    width={() => {
      const wLocal = contentRef().width();
      const sx = Math.abs(contentRef().absoluteScale().x);
      return wLocal * sx + paddingWidth;
    }}
    height={() => {
      const hLocal = contentRef().height();
      const sy = Math.abs(contentRef().absoluteScale().y);
      return hLocal * sy + paddingHeight;
    }}
    {...props}
  >
    {children}
  </Rect>
);

// Highlight styling constants
export const HIGHLIGHT_STYLE = {
  RADIUS: 15,
  STROKE_WIDTH: 5,
  PADDING: 10,
  OPACITY: 0.3,
} as const;

// Reusable highlight rectangle that follows a target element
export const HighlightRect = ({
  targetRef,
  stroke,
  fill,
  radius = HIGHLIGHT_STYLE.RADIUS,
  lineWidth = HIGHLIGHT_STYLE.STROKE_WIDTH,
  padding = HIGHLIGHT_STYLE.PADDING,
  ref,
  ...props
}: {
  targetRef: () => MyTxt | Layout;
  stroke: string;
  fill: string;
  radius?: number;
  lineWidth?: number;
  padding?: number;
  ref?: any;
  [key: string]: any;
}) => (
  <Rect
    ref={ref}
    layout={false}
    radius={radius}
    stroke={stroke}
    fill={fill}
    lineWidth={lineWidth}
    width={() => targetRef().width() + padding}
    height={() => targetRef().height() + padding}
    position={() => targetRef().position()}
    opacity={0}
    scale={0}
    {...props}
  />
);

// Dynamic TeX underbrace: re-typesets (no scaleX), full brace, correct length.
type UnderbraceProps = {
  container: View2D | Layout; // parent you add the brace to
  target: () => Layout;       // the group of boxes
  color: string;
  fontSize?: number;          // px for 1em on the latex node
  gap?: number;               // px gap below the boxes
  depthEm?: number;           // visual depth of brace tip (~0.55–0.65)
  minEm?: number;             // optional lower bound to avoid "wings only"
  ref?: any;
};

export function TeXUnderbraceRedraw({
  container,
  target,
  color,
  fontSize = 40,
  gap = 8,
  depthEm = 0.6,
  minEm = 0,   // set to 3 if you *always* want a visible middle segment
  ref,
}: UnderbraceProps) {
  const latexRef = ref;

  // width of target in the coordinate space of `container`
  const targetWidthPx = () => {
    const t = target();
    const Lw = t.localToWorld().transformPoint({x: -t.width()/2, y: 0});
    const Rw = t.localToWorld().transformPoint({x:  t.width()/2, y: 0});
    const L  = container.worldToLocal().transformPoint(Lw).x;
    const R  = container.worldToLocal().transformPoint(Rw).x;
    return Math.abs(R - L);
  };

  // point *under* the target, in `container` space
  const underCenter = () => {
    const t = target();
    const world = t.localToWorld().transformPoint({
      x: 0,
      y: t.height()/2 + gap + depthEm*fontSize,
    });
    return container.worldToLocal().transformPoint(world);
  };

  // convert px→em using the latex node's absolute horizontal scale
  const widthEm = () => {
    const s = (latexRef?.() ?? container).absoluteScale().x || 1;
    const pxPerEm = fontSize * s;
    return Math.max(minEm, targetWidthPx() / pxPerEm);
  };

  return (
    <MyLatex
      ref={latexRef}
      layout={false}
      fontSize={fontSize}
      fill={color}
      // re-typeset every frame; force display style for full-size brace
      tex={() =>
        `\\displaystyle\\underbrace{\\kern0pt\\rule{${widthEm().toFixed(4)}em}{0pt}\\kern0pt}`
      }
      position={() => underCenter()}
      opacity={0} // animate in as you do now
    />
  );
}