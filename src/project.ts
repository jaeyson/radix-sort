import { makeProject } from '@motion-canvas/core';

import './global.css';

import bucketSortIsStable from './scenes/bucketSortIsStable?scene';
import radixSortFirstAttempt from './scenes/radixSortFirstAttempt?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [bucketSortIsStable],
});
