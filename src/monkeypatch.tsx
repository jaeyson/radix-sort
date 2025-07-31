import { Node } from '@motion-canvas/2d';

(Node.prototype as any).doSomethingUseful = function () {
  this.scale(0.5);
  // test
};

declare module '@motion-canvas/2d' {
  interface Node {
    doSomethingUseful(): void;
  }
}
