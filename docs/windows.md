# Windows and PowerShell

[Home](../README.md) · [Install Windows x64](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-Setup.exe) · [Portable ZIP](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-win-x64.zip)

The default per-user installation is `%LOCALAPPDATA%\Programs\iPixelDMD`. Keep the entire `bin` folder together. Extract the full ZIP before starting the portable version. The suite includes the .NET runtime. No Python or special USB driver is required.

## Studio

![Studio showing the 64 by 16 color test](img/studio.png)

Power the panel over USB, close other Bluetooth clients and open **iPixel Studio**. Select the `LED_BLE_…` device, choose **Connect**, then **Send to panel**. Connecting synchronizes the panel clock. Closing Studio leaves the shared engine available for Marquee Manager. Use **Disconnect** before moving to a phone or browser.

The **EN / FR** selector switches the current interface and saves the preference for the next Windows app you open. The first launch follows the Windows display language, with English as the fallback. The web console and extension keep separate settings. Game titles, controls and play remain in English.

- **Image or GIF** accepts drag and drop. **Fit** adds margins, **Fill** crops from the center and **Stretch** uses the entire display. A compatible native-size GIF up to 12 KiB can play directly on the panel. Windows streams larger or resized animations and all wall animations. Keep imports within 1,500 frames and six million pixels total.
- **Text** accepts up to 120 characters. Choose a color, direction and speed. Use scrolling for long messages.
- **Linked file** reads a UTF-8 TXT, JSON or XML file. Set color and speed under Text first. Choose the file, optional field and interval, then **Watch file**. Text scrolls left unless you selected right. Identical values keep scrolling uninterrupted. On read failure, the last display remains. Switching tabs or closing Studio stops monitoring.
- **Counter** sends a green open sign or a red closed sign immediately. Select **Show OPEN / CLOSED on the panel** for English, or clear it for OUVERT / FERMÉ. The sign language is independent of the interface.
- **Set brightness** applies the slider value. The slider starts at a preset and does not read the firmware setting. **Black screen** sends black pixels without clearing programs. **Power off** and **Power on** control the display.
- **Pause** pauses the local preview. To replace a loop already on the panel, send another frame or use `black`.

![Open and closed signs](img/counter.gif)

## Pinball input

Close RetroBat and the simulators. In Studio's **DMD engine** card, choose **RetroBat → Configure all**. The **Set up RetroBat pinball** Start menu shortcut opens the same wizard. The [pinball guide](pinball.md) covers automatic detection, the test score, recovery and manual setup for a single simulator.

## Panels and walls

Use the circular scan button and **Panels & walls** to find panels by Bluetooth address. Give each a local name, select **Use selection**, then **Connect**. If several have the same name, power just one at a time for initial identification. The engine remembers the last successful target and will not choose a stronger nearby signal instead.

Choose each panel, its top-left pixel coordinates and a rotation of 0, 90, 180 or 270 degrees. Click **Place panel** after each one, then **Create wall**. Check the dimensions after connecting.

| Two 64 × 16 panels | First origin | Second origin | Result |
| --- | --- | --- | --- |
| Side by side | (0, 0) | (64, 0) | 128 × 16 |
| Stacked | (0, 0) | (0, 16) | 64 × 32 |

Different panel sizes are allowed. A gap stays invisible. A panel can belong to multiple walls but can appear only once per wall. One Windows session controls one target at a time. The engine slices frames and transmits the regions concurrently. Your adapter must support simultaneous connections. The software accepts up to 16 panels within 1024 × 256 pixels. Slicing and rotation have been tested in simulation. Physical walls still need validation and radio timing may vary.

## CLI

Run these commands from the folder containing `bin`. Replace the sample addresses with the ones from `scan`. Choose the single panel or create the wall after naming both panels.

```powershell
$d = ".\bin\iPixelDMD.exe"
& $d scan
& $d pair Left --device AA:BB:CC:DD:EE:01
& $d pair Right --device AA:BB:CC:DD:EE:02
& $d panels
& $d connect --device Left
& $d test
& $d stop
& $d wall Duo --layout "Left@0,0,0;Right@64,0,0"
& $d connect --device Duo
& $d text "SCORE 100" --color FFBB22
& $d status
& $d stop
```

Use `Name@X,Y,rotation` for each placement. `connect --device` also accepts a Bluetooth address or unique advertised name. Run `stop` before `forget Duo` and remove a wall before forgetting its members. Settings stay in `%LOCALAPPDATA%\iPixelDMD` after uninstalling.

```powershell
& $d info
& $d on
& $d brightness 30
& $d counter open
& $d counter closed --en
& $d text "Welcome to the tournament!" --scroll left --speed 12 --color 62FABC
& $d play -f .\examples\comete.gif --stream
& $d clock
& $d black
& $d off
& $d stop
```

Use `--en` for English counter signs. Scrolling accepts 2–40 pixels per second. `play` supports `--fit contain`, `--fit cover` and `--fit stretch`. Use `--stream` to force PC playback. Video loops while its player runs. MP4, MOV, WebM, AVI and MKV decoding depends on installed Windows codecs. Slow links can skip frames.

## Watch a file

![Example scrolling score](img/ticker.gif)

Run one command at a time. Edit the file, save and wait for the next poll. Stop with Ctrl+C.

```powershell
& $d watch -f .\examples\message.txt --every 2
& $d watch -f .\examples\score.json --field match.score --every 3 --speed 10
& $d watch -f .\examples\score.xml --field /match/score --every 5 --scroll right
```

For JSON you can also use paths such as `items[0].name`. XML accepts element or attribute XPath expressions. DTDs are disabled. Files are limited to 2 MB. Whitespace is normalized and output is limited to 120 characters.

## Frame input and diagnostics

`iPixelDMD rgb24 --width 128 --height 32` reads raw RGB24 from standard input. Each frame has exactly width × height × 3 bytes, in red, green, blue order, left to right and top to bottom with no padding.

Run `serve --trace` for foreground logs or `serve --simulate` for a virtual 64 × 16 display. Use `stop` before starting another instance and before `selftest`.

If a panel stops responding, close other Bluetooth clients, power-cycle it and scan again. Windows pairing is usually unnecessary. Check Bluetooth and location permissions if advertisements are missing. Avoid competing sources as the most recent frame wins.
