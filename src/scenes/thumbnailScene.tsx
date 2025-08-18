import { Img, makeScene2D, Rect } from '@motion-canvas/2d';
import { createRef, waitFor } from '@motion-canvas/core';

import bottomRightImg from '../assets/bottom_right_image.png';
import thumbnailImg from '../assets/thumbnail_tom_clip.png';
import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export default makeScene2D(function* (view) {
  // Add solarized background
  view.fill(Solarized.background);

  const thumbnail = <Img src={thumbnailImg} x={-300} y={-200} scale={1.4} />;

  const basedText = createRef<MyTxt>();
  const bottomRightImage = createRef<Img>();

  view.add(thumbnail);
  view.add(
    <MyTxt
      ref={basedText}
      text="Based"
      fontSize={300}
      fontWeight={700}
      fill={Solarized.text}
    />,
  );
  view.add(<Img ref={bottomRightImage} src={bottomRightImg} scale={0.75} />);

  yield* basedText().toCorner('DL', -100, -40, 0);
  yield* bottomRightImage().toCorner('DR', -170, -90, 0);

  yield* waitFor(5);
});
