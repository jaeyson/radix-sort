import { Node } from '@motion-canvas/2d';
import { SimpleVector2Signal } from '@motion-canvas/core';

(Node.prototype as any).to = function (this: Node, other: Node, duration?: number) {
  return this.absolutePosition(other.absolutePosition(), duration);
};

declare module '@motion-canvas/2d' {
  interface Node {
    to(other: Node, duration?: number): SimpleVector2Signal<this>;
  }
}
