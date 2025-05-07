import {makeProject} from '@motion-canvas/core';

import './global.css';

import example from './scenes/example?scene';

export default makeProject({
  experimentalFeatures: true,
  scenes: [example],
});
