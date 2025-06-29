import { makeProject } from '@motion-canvas/core';

import './global.css';

import radixSortSecondAttempt from './scenes/radixSortSecondAttempt?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [radixSortSecondAttempt],
});
