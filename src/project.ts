import { makeProject } from '@motion-canvas/core';

import './global.css';

import radixSortSecondAttempt from './scenes/radixSortSecondAttempt?scene';
import comparisonSortFlexibility from './scenes/comparisonSortFlexibility?scene';
import lensDemo from './scenes/lensDemo?scene';
import bitLensScene from './scenes/bitLensScene?scene';
import floatFormatScene1 from './scenes/floatFormatScene1?scene';
import floatFormatScene2 from './scenes/floatFormatScene2?scene';
import biasedFormatScene from './scenes/biasedFormatScene?scene';
import radixSortFloatsScene from './scenes/radixSortFloatsScene?scene';

import soundCheckScene from './scenes/soundCheck?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [comparisonSortFlexibility, radixSortSecondAttempt, bitLensScene, floatFormatScene1, floatFormatScene2, biasedFormatScene, radixSortFloatsScene, soundCheckScene],
});
