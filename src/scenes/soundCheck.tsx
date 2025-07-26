import { makeScene2D, Rect } from '@motion-canvas/2d';
import {
  all,
  createRef,
  easeInExpo,
  easeInOutExpo,
  sound,
  waitFor,
} from '@motion-canvas/core';

import bookAudio from '../../audio/click_0.wav';

const book = sound(bookAudio); //.trim(1.3, 3);

export default makeScene2D(function* (view) {
  const rect = createRef<Rect>();

  view.add(<Rect ref={rect} size={320} radius={80} smoothCorners fill={'#f3303f'} />);

  yield* waitFor(0.3);
  yield* rect().scale(2, 0.1, easeInOutExpo).to(1, 0.6, easeInExpo);
  rect().fill('#ffa56d');
  book.play();
  yield* all(rect().ripple(1));
  yield* waitFor(3);
});
