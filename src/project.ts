import { makeProject } from '@motion-canvas/core';

import './monkeypatch';
import './global.css';

import arrangeInGridDemo from './scenes/arrangeInGridDemo?scene';
import biasedFormatScene from './scenes/biasedFormatScene?scene';
import bitLensScene from './scenes/bitLensScene?scene';
import bucketSortCode from './scenes/bucketSortCode?scene';
import bucketSortIntro from './scenes/bucketSortIntro?scene';
import bucketSortIsStable from './scenes/bucketSortIsStable?scene';
import bucketSortIsStableVasekVersionPart1 from './scenes/bucketSortIsStableVasekVersionPart1?scene';
import bucketSortIsStableVasekVersionPart2 from './scenes/bucketSortIsStableVasekVersionPart2?scene';
import bucketSortTable from './scenes/bucketSortTable?scene';
import bucketSplit from './scenes/bucketSplit?scene';
import comparisonSortFlexibility from './scenes/comparisonSortFlexibility?scene';
import floatFormatScene1 from './scenes/floatFormatScene1?scene';
import floatFormatScene2 from './scenes/floatFormatScene2?scene';
import floatFormatsComparison from './scenes/floatFormatsComparison?scene';
import iconDemo from './scenes/iconDemo?scene';
import ikigaiScene from './scenes/ikigaiScene?scene';
import nextToDemo from './scenes/nextToDemo?scene';
// import lensDemo from './scenes/lensDemo?scene';
import performanceComparison from './scenes/performanceComparison?scene';
import planScene from './scenes/planScene?scene';
import polylogo from './scenes/polylogo?scene';
import radix32BitIntro from './scenes/radix32BitIntro?scene';
import radixSortFirstAttempt from './scenes/radixSortFirstAttempt?scene';
import radixSortFloatsScene from './scenes/radixSortFloatsScene?scene';
import radixSortSecondAttempt from './scenes/radixSortSecondAttempt?scene';
import radixSortSecondAttemptVasekVersion from './scenes/radixSortSecondAttemptVasekVersion?scene';
import sortingComparisonTable from './scenes/sortingComparisonTable?scene';
import soundCheckScene from './scenes/soundCheck?scene';
import speedupComparisonTable from './scenes/speedupComparisonTable?scene';
import spotlightDemo from './scenes/spotlightDemo?scene';
import thumbnailScene from './scenes/thumbnailScene?scene';
import utilities_movingDemo from './scenes/utilities_movingDemo';

export default makeProject({
  experimentalFeatures: true,
  scenes: [
    thumbnailScene,
    polylogo,
    bucketSortIntro,
    bucketSortCode,
    bucketSortTable,
    bucketSplit,
    planScene,
    radixSortFirstAttempt,
    bucketSortIsStableVasekVersionPart1,
    bucketSortIsStableVasekVersionPart2,
    radixSortSecondAttemptVasekVersion,
    radix32BitIntro,
    performanceComparison,
    comparisonSortFlexibility,
    bitLensScene,
    floatFormatScene1,
    floatFormatsComparison,
    floatFormatScene2,
    biasedFormatScene,
    radixSortFloatsScene,
    sortingComparisonTable,
    speedupComparisonTable,
    ikigaiScene,
  ],
});
