# You can run this via: uv run generate_marble_sounds.py
# /// script
# requires-python = ">=3.12"
# dependencies = [
#     "pydub",
# ]
# ///
import glob
import os
import random

from pydub import AudioSegment


def create_marble_sound_effects():
    """
    Creates random marble sound effects by combining individual hit sounds
    at specified timestamps with decreasing gain for each bounce.
    """

    # Set random seed for reproducibility
    random.seed(42)

    # Configuration
    hit_times = [0.22, 0.44, 0.54, 0.6]  # seconds
    gain_reductions = [0, -4, -8, -12]  # dB reduction for each bounce
    num_combinations = 50

    # Create output directory
    output_dir = "audio/marble_combined"
    os.makedirs(output_dir, exist_ok=True)

    # Load all marble hit sounds using glob
    marble_sounds = []
    hit_files = sorted(glob.glob("audio/marble_hit_*.wav"))

    for filename in hit_files:
        sound = AudioSegment.from_wav(filename)
        marble_sounds.append(sound)

    if not marble_sounds:
        print("Error: No marble hit sounds found!")
        return

    print(f"Loaded {len(marble_sounds)} marble hit sounds")

    # Generate combinations
    for combo_idx in range(num_combinations):
        total_duration_ms = 800

        # Create silent base track
        combined_audio = AudioSegment.silent(duration=total_duration_ms)

        # Add each hit at specified times with gain reduction
        for hit_idx, (hit_time, gain_reduction) in enumerate(
            zip(hit_times, gain_reductions)
        ):
            # Randomly select a marble hit sound
            selected_sound = random.choice(marble_sounds)

            # Apply gain reduction
            adjusted_sound = selected_sound + gain_reduction

            # Convert time to milliseconds
            hit_time_ms = int(hit_time * 1000)

            # Overlay the sound at the specified time
            combined_audio = combined_audio.overlay(
                adjusted_sound, position=hit_time_ms
            )

        # Export the combined audio
        output_filename = os.path.join(
            output_dir, f"marble_combined_{combo_idx:02d}.wav"
        )
        combined_audio.export(output_filename, format="wav")

    print(f"\nCompleted! Generated {num_combinations} marble sound combinations.")


if __name__ == "__main__":
    create_marble_sound_effects()
