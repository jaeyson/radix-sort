import { sound, useRandom } from '@motion-canvas/core';

// export const bfsSounds = Array.from({ length: 22 }, (_, i) =>
//   sound(`../../audio/bfs/bfs_${i.toString().padStart(3, '0')}.wav`),
// );

export const suckSound = sound('../audio/49969__simonrue__studsboll-sug-v3.wav')
  .gain(-12)
  .playbackRate(2);

export const playSuckSound = (delay: number = 0, detune: number = 0) => {
  const random = useRandom();
  suckSound
    .detune(detune + random.nextInt(-100, 100))
    .gain(random.nextInt(-14, -12))
    .play(delay);
};

export const marbleBounceSounds = Array.from({ length: 50 }, (_, i) =>
  sound(
    `../audio/marble_combined/marble_combined_${i.toString().padStart(2, '0')}.wav`,
  ),
);

export const marbleHitSounds = [1, 2, 5, 7, 8, 15].map((i) =>
  sound(`../audio/marble_hit/marble_hit_${i.toString().padStart(2, '0')}.wav`),
);

export const doorSound = sound('../audio/door/door.wav');

// Some of these seem to be clipping
export const lensSounds = Array.from({ length: 7 }, (_, i) =>
  sound(`../audio/lens/lens_${i.toString().padStart(1, '0')}.wav`),
);

export const clickSounds = Array.from({ length: 4 }, (_, i) =>
  sound(`../audio/click/click_${i}.wav`),
);

export const playRandomClickSound = (delay: number = 0, detune: number = 0) => {
  const random = useRandom();
  const randomClickSound = clickSounds[random.nextInt(0, clickSounds.length)];
  randomClickSound
    .detune(detune + random.nextInt(-50, 50))
    .gain(random.nextInt(-8, -6))
    .play(delay);
};
