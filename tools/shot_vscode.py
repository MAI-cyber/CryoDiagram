"""Capture the VSCode window, and nothing else on screen.

Brings VSCode to the front, then captures exactly its window rectangle.

Two other approaches failed first, and both failures are worth keeping here.
Capturing by screen region alone returned the desktop wallpaper, because the
window was on another Space. Capturing by window id is refused outright by
macOS ("could not create image from window"). So the window has to be frontmost
and visible, and activating it first is what guarantees that.

Deliberately narrow: it targets VSCode only, activates only VSCode, and
refuses rather than falling back to a full-screen grab.
"""

from __future__ import annotations

import subprocess
import sys
import time

from Quartz import (
    CGWindowListCopyWindowInfo,
    kCGNullWindowID,
    kCGWindowListExcludeDesktopElements,
    kCGWindowListOptionOnScreenOnly,
)

OWNERS = ("Code", "Code - Insiders", "Visual Studio Code", "Electron")
MIN_AREA = 200_000  # ignore tooltips, panels, and other chrome windows


def vscode_window() -> tuple[int, int, int, int]:
    options = kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements
    windows = CGWindowListCopyWindowInfo(options, kCGNullWindowID)

    best = None
    for window in windows:
        owner = window.get("kCGWindowOwnerName", "")
        if owner not in OWNERS:
            continue
        bounds = window.get("kCGWindowBounds") or {}
        width, height = int(bounds.get("Width", 0)), int(bounds.get("Height", 0))
        area = width * height
        if area < MIN_AREA:
            continue
        if best is None or area > best[0]:
            best = (area, int(bounds.get("X", 0)), int(bounds.get("Y", 0)), width, height)

    if best is None:
        raise SystemExit(
            "No VSCode window found on screen. Refusing to capture anything else."
        )
    return best[1], best[2], best[3], best[4]


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("usage: shot_vscode.py <output.png>")
    out = sys.argv[1]
    # Front and visible, or the region below captures whatever is there instead.
    subprocess.run(["open", "-a", "Visual Studio Code"], check=False)
    time.sleep(1.5)

    x, y, width, height = vscode_window()
    subprocess.run(
        ["screencapture", "-x", "-o", "-R", f"{x},{y},{width},{height}", out],
        check=True,
    )
    print(f"captured VSCode {width}x{height} at ({x},{y}) -> {out}")


if __name__ == "__main__":
    main()
