import { makeProject } from '@motion-canvas/core';

import './global.css';

import radixSortSecondAttempt from './scenes/radixSortSecondAttempt?scene';
import comparisonSortFlexibility from './scenes/comparisonSortFlexibility?scene';
import lensDemo from './scenes/lensDemo?scene';
import bitLensScene from './scenes/bitLensScene?scene';
import floatFormatScene from './scenes/floatFormatScene?scene';
import biasedFormatScene from './scenes/biasedFormatScene?scene';
import radixSortFloatsScene from './scenes/radixSortFloatsScene?scene';
// Demo scenes (kept for reference but not included in main project)
// import lensSystemDemo from './scenes/lensSystemDemo?scene';
// import bit32BlockDemo from './scenes/bit32BlockDemo?scene';
// import utilities_movingDemo from './scenes/utilities_movingDemo?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [comparisonSortFlexibility, radixSortSecondAttempt, bitLensScene, floatFormatScene, biasedFormatScene, radixSortFloatsScene],
});
