import { makeProject } from '@motion-canvas/core';

import './global.css';

import biasedFormatScene from './scenes/biasedFormatScene?scene';
import bitLensScene from './scenes/bitLensScene?scene';
import bucketSortIntro from './scenes/bucketSortIntro?scene';
import bucketSortIsStable from './scenes/bucketSortIsStable?scene';
import comparisonSortFlexibility from './scenes/comparisonSortFlexibility?scene';
import debugToCornerScene from './scenes/debugToCornerScene?scene';
import floatFormatScene1 from './scenes/floatFormatScene1?scene';
import floatFormatScene2 from './scenes/floatFormatScene2?scene';
import lensDemo from './scenes/lensDemo?scene';
import radixSortFirstAttempt from './scenes/radixSortFirstAttempt?scene';
import radixSortFloatsScene from './scenes/radixSortFloatsScene?scene';
import radixSortSecondAttempt from './scenes/radixSortSecondAttempt?scene';
import soundCheckScene from './scenes/soundCheck?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [
    debugToCornerScene,
    bucketSortIntro,
    bucketSortIsStable,
    radixSortFirstAttempt,
    radixSortSecondAttempt,
    bitLensScene,
    floatFormatScene1,
    floatFormatScene2,
    biasedFormatScene,
    radixSortFloatsScene,
    soundCheckScene,
    comparisonSortFlexibility,
  ],
});
