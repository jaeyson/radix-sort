import {
  Code,
  makeScene2D,
  Rect,
} from '@motion-canvas/2d';
import {
  all,
  createRef,
  waitFor,
} from '@motion-canvas/core';

import { Solarized } from '../utilities';

export default makeScene2D(function* (view) {
  // Background
  view.fill(Solarized.background);

  // Code container
  const codeRef = createRef<Code>();
  
  const codeContainer = createRef<Rect>();
  
  view.add(
    <Rect
      ref={codeContainer}
      radius={20}
      stroke={Solarized.blue}
      lineWidth={4}
      fill={Solarized.base3}
      width={() => codeRef().width() + 80}
      height={() => codeRef().height() + 60}
      y={0}
      opacity={0}
    >
      <Code
        ref={codeRef}
        fontSize={32}
        language={'cpp'}
        code={''}
        fontFamily={'JetBrains Mono, Consolas, monospace'}
        fill={Solarized.text}
      />
    </Rect>
  );

  const fullCode = `void radix_sort_positive_floats(float* arr, int n) {
    // 🔥🐷🔥🐷🔥🐷
    radix_sort(reinterpret_cast<uint32_t*>(arr), n);
}`;

  // Animation sequence
  yield* waitFor(0.5);
  
  // Fade in the container
  yield* codeContainer().opacity(1, 0.8);
  
  yield* waitFor(0.5);
  
  // Type the code letter by letter
  codeRef().code('');
  for (let i = 0; i <= fullCode.length; i++) {
    const currentCode = fullCode.substring(0, i);
    codeRef().code(currentCode);
    yield* waitFor(0.05); // 50ms per character
  }
  
  yield* waitFor(1);
  
  // Highlight the comment
  yield* codeRef().selection(lines(1), 0.6);
  
  yield* waitFor(1.5);
  
  // Highlight the reinterpret_cast line
  yield* codeRef().selection(lines(2), 0.6);
  
  yield* waitFor(2);
  
  // Remove selection
  yield* codeRef().selection([], 0.4);
  
  yield* waitFor(1);
  
  // Fade out
  yield* codeContainer().opacity(0, 0.8);
  
  yield* waitFor(0.5);
});

// Helper function for line selection
function lines(start: number, end?: number) {
  return [[start, 0], [end ?? start, Infinity]];
}