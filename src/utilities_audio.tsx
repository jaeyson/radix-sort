import { sound } from '@motion-canvas/core';

// export const bfsSounds = Array.from({ length: 22 }, (_, i) =>
//   sound(`../../audio/bfs/bfs_${i.toString().padStart(3, '0')}.wav`),
// );

export const suckSound = sound('../../audio/49969__simonrue__studsboll-sug-v3.wav')
  .gain(-12)
  .playbackRate(2);

export const marbleSounds = Array.from({ length: 50 }, (_, i) =>
  sound(
    `../../audio/marble_combined/marble_combined_${i.toString().padStart(2, '0')}.wav`,
  ),
);
