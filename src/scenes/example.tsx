import {Circle, makeScene2D} from '@motion-canvas/2d';
import {createRef} from '@motion-canvas/core';
import { MyTxt } from '../utilities_text';
import { Solarized } from '../utilities';
import { Sorter } from '../components/sorter';

export default makeScene2D(function* (view) {
  view.fill(Solarized.background);

  const sorter = createRef<Sorter>();
  view.add(<Sorter ref={sorter}/>);

  const num = createRef<MyTxt>();
  view.add(<MyTxt ref={num} text="5" fontSize={64}/>);

  yield* sorter().consume(num(), 0);
});
