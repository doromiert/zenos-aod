# ZenOS Always On Display

GNOME Shell 50 extension for a live, dim display without locking, logging out,
pausing agents, or taking screenshots. All monitors turn black behind live window
clones. The filter finds repeated nearby surface colors and removes those
backgrounds independently in each part of a window. A 32-sample disc and local
brightness histogram avoid aliasing with glyph and line spacing. Foreground
coverage remains gradual, preserving text antialiasing instead of thresholding
it into broken, overly sharp strokes. This keeps light and dark
panels black together, without inverting pictures or choosing one polarity for
the entire window. Filled foreground strokes, narrow progress bars and thin
window frames remain dimly visible in their original hues. Content refreshes once a second; a small pixel shift
runs every minute, choosing a random offset without consecutive repeats. First pointer, keyboard, scroll or touch input wakes the display
and consumes that event so it cannot accidentally activate an underlying control.

The Quick Settings tile toggles automatic AOD; its arrow menu provides Preview
and Settings. Turning the tile off keeps the desktop awake under the selected
ZenOS AOD idle policy. Idle delay defaults to five minutes;
brightness and pixel-shift interval are adjustable. Automatic activation respects
GNOME session idle inhibitors and visible fullscreen windows on the active
workspace, across all monitors, before entry. Leaving fullscreen rechecks the
idle timeout. Manual Preview remains available in fullscreen. Once visible, AOD remains active
through new windows, focus/workspace changes, notifications and new inhibitors.
Only nonsynthetic HID input wakes it; explicit controls and real manual locking
retain their normal cleanup behavior. Locking manually remains available.

This is a local visual filter, not semantic UI extraction. Smooth picture areas
and busy textures are suppressed, but some high-contrast picture details may
remain. Solid foreground shapes thicker than the 72-logical-pixel neighborhood
may lose their centers; it cannot reliably identify every app's text or progress
controls. It reduces lit area/brightness, not the need for monitor
firmware protection. No credentials, screenshots or window contents are persisted.

Background sampling stays inside each window's client frame and excludes
transparent rounded corners and compositor shadows. The content filter replaces
the previous window-wide filter. Black monitor backdrops and thin window outlines
are separate parts of the AOD overlay and remain enabled.

The ZenOS GNOME profile enables AOD by default; set
`desktops.gnome.aod.enable = false` to keep native idle/automatic lock defaults.
Both styles preserve colors by default, with an optional **Grayscale** switch.
**Blue Output (%)** adjusts blue independently in both styles: 100 keeps normal
blue, and 0 removes the rendered blue channel. It also covers window outlines
and grayscale content. Blue-only content can disappear at zero. Changes update
an active preview immediately; returning to 100 removes the extra color effect.
This controls rendered RGB, not panel hardware: later monitor/compositor color
processing can still drive physical blue emitters. Default output is unchanged.

The ZenOS user option `users.<name>.theming.gnome.aod.enable` installs/enables the
extension and selects AOD in place of native session idle blanking/automatic
locking. Dark mode is requested only while AOD is active; the previous explicit
or unset theme preference is saved and restored on wake, disable, or recovery
after a Shell restart. Applications that ignore GNOME's color-scheme preference
may retain their own theme.

AOD Settings offers **Live windows** and **GNOME lockscreen**. The second mode
uses GNOME's actual screen-shield dialog and clock, including installed
lockscreen extension customizations, with the wallpaper hidden and content dimmed.
It activates the native curtain without setting the authenticated locked state;
first input returns to the desktop. A subsequent manual lock remains a real lock
and is never dismissed by AOD cleanup.

Removing that selection returns native policy to its other configured
values. Disabling only the extension at runtime leaves the declared AOD policy
selected; turn the user option off to return to native blanking.

## Development

`gjs -m tests/model.js` verifies idle/inhibitor/lock and window selection rules.
`python3 tools/preview.py` starts a private headless native GNOME test and writes
its result and synthetic screenshots below `.private/State/zenos-aod/preview`.
`python3 tools/preview.py --interactive` opens the MDK with a live sample progress
screen. It uses isolated HOME, settings, bus and runtime directories. Production
code never writes preview screenshots. Running Steam in the MDK is a separate,
explicit manual test using the user's normal client profile.

Native tests cover pointer and keyboard wake, live updates, cleanup, window
geometry and responsiveness. `gjs -m tools/check-preview-images.js <preview-root>`
checks actual shader output for mixed light/dark/tinted panels, filled strokes,
colored progress bars, picture suppression and grayscale. Visual acceptance is
recorded separately from tests.
Rounded/shadow fixtures also check for stray lit edge pixels. An optional private
`AOD_TEST_IMAGE` fixture runs through the full AOD overlay, including its black
backdrop and window outline, rather than displaying the filter alone.
Dense light/dark text fixtures check smooth coverage, missing stroke pixels and
spurious background pixels against the original raster. `--text-only` runs just
these image checks. Set `AOD_TEST_SIZE=3840x2160` for a native 4K run.
