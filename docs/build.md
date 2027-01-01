# Build and test

[Home](../README.md)

Use Windows x64, the .NET 8 SDK, Visual C++ build tools with a Windows SDK and Inno Setup 6 or 7 with French language support. The build looks for Visual Studio using vswhere. Close the apps and stop the engine first. Run PowerShell from the repository root.

```powershell
.\build.ps1
```

Use `-SkipInstaller` to build archives without Inno Setup. The script compiles both native DLLs, publishes the five self-contained programs to a shared folder and runs self-tests. Distribution files go to `dist`. The Chrome ZIP combines the manifest, service worker and locales with the web UI, Attract clock, sample data and sound bank.

## Hardware-free checks

```powershell
.\artifacts\standalone\iPixelDMD.exe selftest
.\artifacts\standalone\iPixelMaker.exe new game .\artifacts\game.json
.\artifacts\standalone\iPixelMaker.exe check .\artifacts\game.json
.\artifacts\standalone\iPixelMaker.exe simulate .\artifacts\game.json right
.\artifacts\standalone\iPixelArcade.exe selftest
.\artifacts\standalone\iPixelArcade.exe test-phone
node tests\web.cjs
node tests\arcade.cjs
node tests\cabinet.cjs
node tests\gif.cjs
node tests\editor.cjs
```

Maker moves the starter player from (32,8) to (33,8). Arcade tests dimensions, colors, restart logic and collisions. It also checks the PixelH shape order and previews, maze connectivity after gate changes, lap times, overtaking, steering through bends and the four-torpedo reload. The cabinet test exercises all 21 demos, records, trails, 16 samples, direct launch, language changes and the hidden-tab clock. Windows also checks mixing without speaker output. The engine tests CRC32, RGB PNG, GIF, packet headers, file sources, wall rotation and 200 native frames without Bluetooth.

To test interprocess communication, run `iPixelDMD serve --simulate`. In another terminal run `iPixelDMD test`, `iPixelDMD status` and `iPixelDMD stop`. The `test-phone` command checks the phone page, code exchange and combined button press and release on loopback. Phone pairing uses [QRCoder](https://github.com/Shane32/QRCoder) and ASP.NET Core.

Use `iPixelLive.exe --probe results.txt` for an online check of the four default feeds. For interface previews, set `$env:IPIXEL_LANG = "en"` or `"fr"` in a test shell and run a GUI executable with `--preview capture.png`. This override leaves the saved language untouched.

## Pinball input tests

The engine self-test uses a temporary loopback port and temporary INI files. It checks grayscale bit planes, color palettes, RGB24 fragmentation, reconnects, size limits, the latest-frame policy and selective restoration of both INI formats.

The same self-test creates temporary RetroBat folders with inert emulator files. It checks classic and built-in plugin layouts, custom paths, missing drivers, both EmulationStation XML formats, migration, per-table overrides, conflicts, repeated setup, undo and rollback after a concurrent edit. The fixtures do not launch any simulator.

For a separate Windows x64 integration test, extract the official [Freezy v3.0.0 x64 ZIP](https://github.com/freezy/dmd-extensions/releases/tag/v3.0.0) into a test directory. Use PowerShell 7 and the .NET Framework 4 compiler included in the test machine's Windows installation. Close any running iPixelDMD engine and run the following command after building.

```powershell
.\tests\pinball.ps1 -FreezyDll "D:\Tests\freezy\DmdDevice64.dll"
```

The test runs separate publishers for the Marquee Manager adapter and the Freezy DLL. It sends a menu image, 90 synthetic pinball frames and another menu image. It then checks listener restart, the test score and INI recovery. Files and logs stay under `artifacts`. The test uses a simulated panel. Freezy is a separate download and is excluded from distribution.

## Optional WebKit checks

Run these commands from the repository root in PowerShell. The browser and its test driver stay under `artifacts`. The console itself has no Playwright dependency.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $PWD 'artifacts\webkit\browsers'
$env:NODE_PATH = Join-Path $PWD 'artifacts\webkit\node_modules'
npm install --prefix .\artifacts\webkit --ignore-scripts --no-save --no-audit --no-fund playwright@1.57.0
node .\artifacts\webkit\node_modules\playwright\cli.js install webkit
node .\tests\webkit.cjs
```

The suite loads local files in WebKit. It checks touch drawing, frame editing, portrait and landscape layouts, PNG and GIF downloads, reimport, transparency and GIF disposal with missing or failing `ImageDecoder`. A simulated panel checks both mounting directions, live sign changes and drawing while Bluetooth replies are delayed. The test verifies that the complete stroke arrives before the pointer is released. Screenshots go to `artifacts/webkit`. Physical iPad and radio tests are separate.

## Two-panel browser tests

Use the Playwright setup above. Run the first command for WebKit and the second for an installed desktop Chrome. For the extension, build the release archives first, then load the extracted ZIP in Playwright’s Chromium with a temporary profile.

```powershell
node .\tests\duo.cjs
node .\tests\duo.cjs --chrome
node .\artifacts\webkit\node_modules\playwright\cli.js install chromium --no-shell
Expand-Archive -LiteralPath .\dist\iPixel-Chrome.zip -DestinationPath .\artifacts\chrome-test -Force
node .\tests\duo.cjs --extension .\artifacts\chrome-test
```

The test simulates two compatible Bluetooth connections and an unsupported device. It checks duplicate selection, cancellation, mirrored commands, pixels on both sides of each join, delayed replies, portrait, live drawing, GIF export, Attract, two independent tickers, saved order and disconnection. The extension test also sends an Auto message from the service worker to DMD B. Test both physical panels separately to assess radio timing.

## Web and media

GitHub Pages serves `main /docs`. Use a localhost server for development. Bluetooth requires a secure context and a user gesture. Arcade embeds `docs/arcade.js` and `docs/arcade.wav` at compile time. Rebuild Windows after game or audio changes. To capture all six Pixtris colors on Windows, run `bin\iPixelArcade.exe --preview pixtris.png pixtris 113 --pilot`. Omit `--pilot` to advance without input.

To regenerate the README animations after publishing the local Windows build, run these commands from PowerShell 7. The encoder is a development tool. The captures use simulated gameplay and sample data without Bluetooth or real market requests.

```powershell
npm install --prefix .\artifacts\showcase --ignore-scripts --no-save gifenc@1.0.3
.\tools\showcase.ps1
```

Windows uses [Jint](https://github.com/sebastienros/jint), [Acornima](https://github.com/adams85/acornima) and [NAudio](https://github.com/naudio/NAudio). User JSON cannot access the script interpreter. Archives include the runtime and available notices. [Windows SDK license](https://aka.ms/WinSDKLicenseURL). The installer is unsigned. Verify its origin and SHA-256 digest on the release page.
