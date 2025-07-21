import { makeProject } from '@motion-canvas/core';

import './global.css';

import radixSortSecondAttempt from './scenes/radixSortSecondAttempt?scene';
import comparisonSortFlexibility from './scenes/comparisonSortFlexibility?scene';
import lensDemo from './scenes/lensDemo?scene';
import bitLensScene from './scenes/bitLensScene?scene';
import floatFormatScene from './scenes/floatFormatScene?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [comparisonSortFlexibility, radixSortSecondAttempt, lensDemo, bitLensScene, floatFormatScene],
});
