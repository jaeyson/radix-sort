import { makeProject } from '@motion-canvas/core';

import './global.css';

import radixSortFirstAttempt from './scenes/radixSortFirstAttempt?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [radixSortFirstAttempt],
});
