# DeskVNC, Galastri build

Based on DeskVNC 0.37.8, commit `8abc6cb2e42411658d76ca2f8cb5d343f2dcfab6`.
The upstream licenses and attribution apply.

## Always start in view only

In **Preferences > Session**, the existing **Start in view only** option is
now **Always start in view only**. It uses the same stored preference, so an
already enabled option stays enabled after installing this build.

When enabled, every new VNC and RDP session starts in view only, including
hosts whose last session had control enabled. Control can still be enabled
from the toolbar for the current session. Opening or reconnecting starts in
view only again. Monitor selection, zoom and the other saved view settings
are preserved. Boundary support permissions keep their upstream behaviour.

The startup choice is passed to the native protocol driver before it starts,
and the canvas input handler is initialized in the same mode. Changing the
global option does not interrupt a currently connected session.

## Per-host VNC encoding

The Add/Edit host dialog has a **VNC encoding** dropdown on the main form:
Auto, Hextile, ZRLE, Tight, Zlib, RRE and Raw. Save and reconnect to apply it.
Existing hosts stay on Auto. Each host keeps its own choice across restarts,
reconnections and quality changes. RDP and SSH do not show this control.

Manual choices advertise the chosen codec and the mandatory Raw fallback,
without CopyRect or H.264, to isolate compatibility problems. Auto preserves
the upstream codec list. Apple's encrypted Screen Sharing protocol keeps its
required encoding negotiation. This change enables comparison; it does not
claim to fix the reported UltraVNC capture/reconnection problem.

## UltraVNC cursor negotiation

Advertise and read the PointerPos extension (-232) alongside cursor shapes.
UltraVNC can otherwise disable separate cursor updates and switch the
DDengine cursor capture mode when the viewer does not request PointerPos.
Its coordinates are forwarded through the existing cursor-position event;
the rectangle consumes no pixel payload. This addresses a concrete protocol
compatibility gap; the reported flicker still needs a Windows test.

## Windows installers

The **Galastri Windows installers** GitHub Actions workflow checks the UI,
builds on Windows with the upstream release dependencies, and uploads both
the NSIS `*-Setup.exe` installer and the WiX `.msi` installer with SHA-256
checksums. The original app identifier is kept to retain existing profiles.

The fork's installers are unsigned. They do not carry the upstream author's
signing identity. The installer and actual remote interaction should be
tested on Windows before relying on this build for daily work.

The upstream update checker only offers a download link, it does not install
updates. Installing an upstream build replaces this customization.
