"""Registration checks for the four audio-driven startup animations."""
from pathlib import Path
import runpy
import unittest

import numpy as np
from PIL import Image

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
renderer = runpy.run_path(str(SCRIPTS / "render-launch.py"))


class MouthRegistration(unittest.TestCase):
    def test_in_between_motion_and_transformation_cues(self):
        import hashlib
        for fighter, (cue, _) in renderer["SCENES"].items():
            schedule = renderer["EXPOSURES"][fighter]
            pose_at = renderer["pose_at"]
            with self.subTest(fighter=fighter):
                self.assertEqual(pose_at(schedule, cue-0.01), (7,7,0.))
                self.assertEqual(pose_at(schedule, cue)[:2], (8,9))
                with Image.open(SCRIPTS / "launch-cels" / (fighter + ".webp")) as atlas:
                    w, h = atlas.width//8, atlas.height//2
                    keys = [atlas.crop((i*w,0,(i+1)*w,h)).convert("RGBA") for i in (0,1)]
                guides = [renderer["pose_guides"](key, renderer["MOUTHS"][fighter][i],
                                                   renderer["ARM_GUIDES"][fighter][i])
                          for i, key in enumerate(keys)]
                transition = renderer["PoseTransition"](*keys, guides)
                tiles = [np.asarray(key.convert("RGBa")) for key in keys]
                # With the voice and aura held out of the test, the body alone
                # must move from one frame to the next within the first hold.
                samples = []
                for frame in range(5,12):
                    first, second, f = pose_at(schedule, frame*24/60)
                    self.assertEqual((first,second), (0,1))
                    body = transition.frame(*tiles, f)
                    samples.append(hashlib.sha256(body.crop((50,190,335,h-28)).tobytes()).digest())
                self.assertEqual(len(samples), len(set(samples)))

    def test_each_voice_level_stays_on_the_painted_mouth(self):
        for fighter, mouths in renderer["MOUTHS"].items():
            with Image.open(SCRIPTS / "launch-cels" / (fighter + ".webp")) as atlas:
                width, height = atlas.width // 8, atlas.height // 2
                self.assertEqual(len(mouths), 16)
                for index, mouth in enumerate(mouths):
                    with self.subTest(fighter=fighter, pose=index):
                        x, y = index % 8 * width, index // 8 * height
                        tile = atlas.crop((x, y, x+width, y+height)).convert("RGBA")
                        left, right, upper, lower = mouth
                        original = np.asarray(tile)
                        # Clipping/padding at the hairline must never move the lips.
                        padded = tile.copy()
                        padded.putpixel((0, 0), (255, 255, 255, 255))
                        for opening in range(4):
                            speak = renderer["speaking_cel"]
                            frame = np.asarray(speak(tile, mouth, opening))
                            other = np.asarray(speak(padded, mouth, opening))
                            np.testing.assert_array_equal(frame[1:], other[1:])
                            np.testing.assert_array_equal(frame[..., 3], original[..., 3])
                            yy, xx = np.where(np.any(frame != original, axis=2))
                            if (upper == lower and opening == 0) or (upper != lower and opening == 3):
                                self.assertEqual(len(xx), 0)
                                continue
                            self.assertGreater(len(xx), 0)
                            self.assertGreaterEqual(xx.min(), left-4)
                            self.assertLessEqual(xx.max(), right+4)
                            self.assertGreaterEqual(yy.min(), upper-1)
                            self.assertLess(yy.max(), lower+5)


if __name__ == "__main__":
    unittest.main()
