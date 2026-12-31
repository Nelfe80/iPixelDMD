# Live pinball DMD on Windows

[Home](../README.md) · [Windows setup](windows.md) · [Marquee Manager](marquee.md) · [Latest release](https://github.com/Nelfe80/iPixelDMD/releases/latest)

The game produces the score and animations. Freezy's DMD Extensions or the DMDUtil plugin sends the DMD frames over a local WebSocket. iPixelDMD scales them and drives the panel or wall over Bluetooth. No screen capture, browser or per-table score script is required.

## Quick setup

1. Install iPixelDMD on the same PC as RetroBat. If upgrading, stop the old engine. Power the panel over USB and close other Bluetooth clients. In **iPixel Studio**, connect to your panel or wall and send the test pattern. Leave the engine connected.
2. Launch the simulator once to create its configuration, then close it. In the Windows Start menu, open **iPixelDMD → Set up pinball**. Select the file for your setup from the table below. Confirm the path. Repeat for another simulator if needed.
3. Choose **Test pinball score**. Look for an amber **123456** on the panel. This test needs no table or ROM. It checks the receiver and display, independently of the simulator's settings.
4. Enable the simulator's output as described below, then launch a table with a DMD. The pinball input is ready whenever the iPixelDMD engine starts. After restarting Windows, use **Start pinball input** before launching the table if Studio or Marquee Manager has not already started the engine.

| Simulator | Select this file | What to enable |
| --- | --- | --- |
| [Visual Pinball X with classic VPinMAME](https://github.com/RetroBat-Official/emulatorlauncher/blob/master/emulatorLauncher/Generators/VPinball.Generator.cs), typically up to 10.8 | `RetroBat\emulators\vpinball\VPinMAME\DmdDevice.ini` | Enable the external DMD in RetroBat's Visual Pinball options (`vpmame_dmd`). Verify that the table uses Freezy's external DMD driver. |
| [VPX 10.9 or later with built-in plugins](https://github.com/RetroBat-Official/emulatorlauncher/blob/master/emulatorLauncher/Generators/VPinball.X9.cs) | `RetroBat\emulators\vpinball\VPinballX.ini` | The wizard enables [DMDUtil and its DMDExt Stream output](https://github.com/vpinball/vpinball/blob/master/plugins/dmdutil/DMDUtilPlugin.cpp). This requires a build that includes those options. |
| [Future Pinball](https://github.com/RetroBat-Official/emulatorlauncher/blob/master/emulatorLauncher/Generators/Fpinball.Generator.cs) | The `DmdDevice.ini` beside Future Pinball's `dmdext.exe` | Enable DmdExt in RetroBat's Future Pinball options (`fpinball_dmdext`). Check that both files exist. |

**Keep the simulator's own DLLs.** The `DmdDevice.dll` and `DmdDevice64.dll` supplied by iPixelDMD are adapters for Marquee Manager. Never copy them into the simulator. The classic path requires a compatible [Freezy installation](https://github.com/freezy/dmd-extensions/releases) matching the simulator's architecture. If `DMDDEVICE_CONFIG` overrides the default INI path, select that file instead. DMDUtil builds with DMDExt Stream can publish directly.

## Switching between the menu and a table

Set up [Marquee Manager](marquee.md) separately for wheel art and videos. Check [ActiveSystemsDMD](https://github.com/Nelfe80/RetroBat-Marquee-Manager/blob/main/wiki/dmd.en.md) for the systems you use, such as `vpinball` and `fpinball`. When launching a table, Marquee Manager should release its output. The engine keeps the Bluetooth connection for the score. On exit, the next frontend frame replaces the last score. Without Marquee Manager you can still display the table directly.

Run one table at a time. Avoid playing a video or sending images from another app during a game. On a 64 × 16 panel, four dots from a 128 × 32 source share one LED. Large scores read best. A 128 × 32 wall can preserve native detail. The engine keeps the newest frame when the Bluetooth radio is busy.

## Check the signal

Run these commands from the installed or portable folder in PowerShell.

```powershell
$d = ".\bin\iPixelDMD.exe"
& $d pinball
& $d pinball --test
& $d status
```

- **No WebSocket address** means the receiver has not started. Run `pinball`. The default endpoint is `ws://127.0.0.1:17891/dmd` on this PC only.
- **No clients or incoming frames during play** means the simulator has not connected or the table provides no DMD output. Check the active INI, external DMD setting and publisher version, then restart the table. A score drawn only on the playfield or backglass needs a separate source.
- **Incoming frames but no LEDs** means you should check the selected panel in Studio, Bluetooth availability and the confirmed frame count. Confirmed frames can be fewer than received frames because the engine skips duplicates and superseded updates.
- **Menu images interrupt the game** means the frontend may still be sending. Check the system name in `ActiveSystemsDMD`.
- **Port already in use** means another program is listening there. Use the same alternative `--port` for the receiver and all publishers.

## Manual configuration and recovery

For [Freezy's network output](https://github.com/freezy/dmd-extensions/blob/master/Console/Server/README.md), edit the existing section in the simulator's `DmdDevice.ini` or add it once. Leave the virtual display and other outputs as desired.

```ini
[networkstream]
enabled = true
url = ws://127.0.0.1:17891/dmd
retry = true
retry-interval = 3
```

For the built-in VPX DMDUtil plugin, use this section in `VPinballX.ini`. Choose **DMDExt Stream** for this WebSocket. The plugin's **DMD Server** setting uses a different protocol.

```ini
[Plugin.DMDUtil]
Enable = 1
FindDisplays = 1
DMDExtStream = 1
DMDExtStreamUrl = ws://127.0.0.1:17891/dmd
DMDExtStreamRetry = 1
DMDExtStreamRetryInterval = 3
```

The CLI can make the same changes. Use your actual path. Close the simulator first.

```powershell
$d = ".\bin\iPixelDMD.exe"
$ini = "D:\RetroBat\emulators\vpinball\VPinMAME\DmdDevice.ini"
& $d pinball --config $ini --enable
```

- `pinball` starts the input for this engine session. `pinball --enable` also remembers it for future engine starts. It does not install a Windows service or change sign-in settings.
- `pinball --config $ini` configures the selected INI only. Add `--enable` to start and remember the receiver too. If the INI already streams elsewhere, the tool refuses to redirect it unless you explicitly add `--replace`. Use `--port 17892` to choose another port.
- The first setup saves `.before-ipixel-pinball` beside the original INI. Choose **Restore pinball settings** or run `& $d pinball --config $ini --restore` to restore the managed settings and keep other edits. Repeat for each configured file.
- **Disable pinball input** or `& $d pinball --disable` turns off the receiver and forgets the saved port. Other engine functions remain available. `& $d stop` shuts down the entire engine and releases Bluetooth.

## Tested scope

The [integration test](build.md#pinball-input-tests) uses the real Freezy v3.0.0 x64 library with generated 4-shade, 16-shade and RGB24 frames, the Marquee Manager adapter and a simulated 64 × 16 panel. Separate checks cover fragmented messages, color palettes and reconnects. A complete RetroBat installation, built-in DMDUtil output, real tables and Bluetooth frame rates still need hardware validation.
