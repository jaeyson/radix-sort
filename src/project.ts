import { makeProject } from '@motion-canvas/core';

import './global.css';

import example from './scenes/example?scene';
import radixSortExample from './scenes/radixSortExample?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [radixSortExample],
});
