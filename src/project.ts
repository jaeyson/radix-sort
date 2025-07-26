import { makeProject } from '@motion-canvas/core';

import './global.css';

import radixSortSecondAttempt from './scenes/radixSortSecondAttempt?scene';
import comparisonSortFlexibility from './scenes/comparisonSortFlexibility?scene';
import lensDemo from './scenes/lensDemo?scene';
import bitLensScene from './scenes/bitLensScene?scene';
import floatFormatScene from './scenes/floatFormatScene?scene';
import biasedFormatScene from './scenes/biasedFormatScene?scene';
import radixSortFloatsScene from './scenes/radixSortFloatsScene?scene';
import lensSystemDemo from './scenes/lensSystemDemo?scene';
import bit32BlockDemo from './scenes/bit32BlockDemo?scene';
import utilities_movingDemo from './scenes/utilities_movingDemo?scene';
import soundCheckScene from './scenes/soundCheck?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [comparisonSortFlexibility, radixSortSecondAttempt, bitLensScene, floatFormatScene, biasedFormatScene, radixSortFloatsScene, lensSystemDemo, bit32BlockDemo, utilities_movingDemo, soundCheckScene],
});
