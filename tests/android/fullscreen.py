"""Check both installed editions on Android 15 with an unactivated recipient profile.

Set ANDROID_HOME and select the emulator through ANDROID_SERIAL. Enable its software keyboard.
"""
import os
from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET

ADB = Path(os.environ["ANDROID_HOME"]) / "platform-tools/adb"
BAR = re.compile(r"^\s*InsetsSource id=\w+ type=(statusBars|navigationBars) frame=.*? visible=(true|false)", re.M)


def shell(*args):
    return subprocess.check_output([ADB, "shell", *args], text=True, timeout=120)


def nodes():
    shell("uiautomator", "dump", "/sdcard/chamber-fullscreen.xml")
    return list(ET.fromstring(shell("cat", "/sdcard/chamber-fullscreen.xml")).iter("node"))


def tap(node):
    left, top, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
    shell("input", "tap", str((left + right) // 2), str((top + bottom) // 2))


def open_app(edition):
    component = f"com.trainingchamber.{edition}/com.trainingchamber.app.ChamberActivity"
    shell("am", "start", "-n", component)


def check_bars(edition, stage, check_keyboard=False):
    for _ in range(10):
        display = shell("dumpsys", "window", "displays")
        focused = re.search(r"mCurrentFocus=Window\{[^\n]*?com\.trainingchamber\." + edition, display)
        bars = dict(BAR.findall(display.split("mAboveInsetsState", 1)[0]))
        ime_visible = re.search(r"InsetsSource id=\w+ type=ime frame=.*? visible=true", display)
        if bars == {"statusBars":"false", "navigationBars":"false"} and not (check_keyboard and ime_visible):
            if focused:
                print(f"{stage}: status and navigation bars hidden", flush=True)
                return
            # Android can display a one-time immersive-mode tutorial over a correctly hidden bar.
            if not re.search(r"mCurrentFocus=Window\{[^\n]*? (?:android/|com.android.systemui/)", display):
                time.sleep(2)
                continue
            try:
                visible_nodes = nodes()
            except (subprocess.SubprocessError, ET.ParseError):
                time.sleep(2)
                continue
            for node in visible_nodes:
                if node.get("package") == "android" and node.get("text") == "Got it":
                    tap(node)
                    break
        time.sleep(2)
    raise AssertionError(stage)


def keyboard_round_trip():
    field = next(n for n in nodes() if n.get("package") == "com.trainingchamber.shared"
                 and n.get("class") == "android.widget.EditText")
    tap(field)
    for _ in range(10):
        display = shell("dumpsys", "window", "displays")
        if re.search(r"InsetsSource id=\w+ type=ime frame=.*? visible=true", display):
            shell("input", "keyevent", "KEYCODE_BACK")
            check_bars("shared", "After keyboard dismissal", check_keyboard=True)
            return
        time.sleep(2)
    raise AssertionError("Software keyboard never appeared")


if __name__ == "__main__":
    if shell("getprop", "ro.kernel.qemu").strip() != "1":
        raise SystemExit("Select the test emulator.")
    shell("input", "keyevent", "KEYCODE_WAKEUP")
    shell("wm", "dismiss-keyguard")
    # Check an ordinary resume separately from Android restoring an in-progress text edit.
    shell("am", "force-stop", "com.trainingchamber.shared")
    open_app("personal")
    check_bars("personal", "Personal launch")
    shell("input", "keyevent", "KEYCODE_HOME")
    open_app("personal")
    check_bars("personal", "Return from launcher")
    open_app("shared")
    check_bars("shared", "Recipient launch")
    keyboard_round_trip()
