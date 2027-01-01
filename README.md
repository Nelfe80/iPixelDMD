# iPixelDMD

[![Attract mode on a 64 by 16 LED display, cycling through 21 playable PixelH games](docs/img/attract.gif)](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=attract)

**[▶ Play the arcade tour](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=attract)** · [Open the web console](https://nelfe80.github.io/iPixelDMD/?v=0.1.16) · [Windows installer](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-Setup.exe) · [Portable ZIP](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-win-x64.zip) · [Chrome extension](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixel-Chrome.zip)

Turn a **64 × 16 iPixel Color** (Action Led Flexible Fun Screen DMD - B.K. Light LED Pixel Panel - Briloner LED Display Panel - ACT1026 iPixel Color) panel into an arcade, a pinball display or a live scoreboard. USB supplies power. Bluetooth LE carries the pictures. You can try every game in your browser before connecting a panel.

## From this page to your LEDs

**Using an iPad?** [Set up Safari with beacio](docs/browser.md#ipad-with-safari-and-beacio) to send directly to the panel without a PC.

1. **[Open iPixel Web](https://nelfe80.github.io/iPixelDMD/?v=0.1.16)** in Chrome on a Bluetooth-enabled computer or Android device. Close the mobile app or disconnect Studio if it already holds the panel.
2. Select **Connect** and choose your `LED_BLE_…` device. Click **Attract → panel** to start all 21 demos. If you opened the tour from the GIF above, choose **Play on panel** to send the current demo.
3. Press **Start** when you see a game you like. You begin with three lives and a fresh score. Use the keyboard, touch controls or a gamepad.

The browser runs the game and streams the frames directly to the panel. Keep the tab open. Chrome on supported computers and Android works without an extension. **Muted** enables sound during demos. **Trails+** makes moving lights linger longer.

**[Using two DMDs?](docs/browser.md#two-panels)** Connect the first, then choose **+ Add a DMD**. Mirror the same picture, join the panels side by side (128 × 16) or stacked (64 × 32), or send different content to **DMD A** and **DMD B**. These options work in iPixel Web and the Chrome extension.

## Draw, animate and write

[Draw pixel by pixel](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#draw) · [Start in portrait](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#draw&portrait=cw) · [Import a GIF](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#gif) · [Scroll a message](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#ticker=HELLO&speed=14) · [Open the counter](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#counter=open)

Tap **[Live drawing](docs/browser.md#live-drawing)** above the palette to see each stroke on your panel. You can draw with a mouse, stylus or finger, duplicate frames and set their timing. Export the selected frame as a PNG or save the entire animation as a looping GIF. Choose **64 × 16** for landscape or **16 × 64** for a panel mounted vertically in either direction.

Drawing, GIF import and export work in Safari even without the extension. See [the web guide](docs/browser.md#draw-and-animate) for mounting, transfers and live signs.

## Pick a game

| Racing and space | Aim and reaction | Mazes and quick moves |
| --- | --- | --- |
| [Speed Pix](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=speed) | [Sea Pix](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=seapix) | [Pix War](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixwar) |
| [Night Pixer](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=night) | [Pix Fight](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixfight) | [Pix-Man](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixman) |
| [Pixteroids](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixteroids) | [Pixile Command](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixile) | [Pixix](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixix) |
| [Lunar Pixer](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=lunar) | [Pixong](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixong) | [Pixade](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixade) |
| [Pixramble](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixramble) | [Pixout](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixout) | [Pixotron](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixotron) |
| [Pixlaga](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixlaga) | [Pix Invaders](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=invaders) | [Pixcus](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixcus) |
| [Pixtrack](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixtrack) | [Pixtris](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixtris) | [Pixtcha](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixtcha) |

[Game controls and scoring](docs/arcade.md#games) · [Turn a phone into a controller](docs/arcade.md#use-a-phone-as-a-pc-controller) · [Sound and trails](docs/arcade.md#trails-and-sound)

## Four more ways to use the panel

| Live data | File-driven scores |
| --- | --- |
| [![Weather, local time, Bitcoin and stock display with sample values](docs/img/live.gif)](docs/live.md) | [![Two player scores scrolling across a 64 by 16 LED display](docs/img/ticker.gif)](docs/windows.md#watch-a-file) |
| **[iPixel Live](docs/live.md)** cycles through weather, clocks, market quotes and your own feeds. The values above are examples. | **[Linked file](docs/windows.md#watch-a-file)** reads TXT, JSON or XML regularly. Update the score file while the display runs. |
| **Open or closed** | **Pixel animation** |
| [![A green OPEN sign alternating with red CLOSED](docs/img/counter.gif)](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#counter=open) | [![A small comet crossing the LED display](docs/img/comet.gif)](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#sample=comet) |
| Switch a counter between green **OPEN** and red **CLOSED** in [iPixel Web](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#counter=open) or [Studio](docs/windows.md#studio). French signs are available too. | [Try the comet](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#sample=comet), [download its editable frames](docs/samples/demo.json) or make your own GIF in [Draw](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#draw) or [Maker](docs/maker.md). |

## Pinball with RetroBat

In **iPixel Studio → RetroBat**, choose **Configure all**. The [RetroBat pinball wizard](docs/pinball.md) detects the installation, connects compatible Visual Pinball X and Future Pinball outputs, and backs up the settings for one-click recovery. Test **123456** on your panel before launching a table. Keep the simulator's own Freezy DLLs in place.

## Windows setup

Install the [Windows x64 suite](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-Setup.exe) or extract the [complete portable archive](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-win-x64.zip). Open **iPixel Studio**, select the panel, choose **Connect**, then **Send to panel** to check the test pattern. The runtime is included. The installer is unsigned. [Release notes and checksums](https://github.com/Nelfe80/iPixelDMD/releases/latest).

Use **EN / FR** in Studio, Maker, Live or Arcade to set the Windows language. The web console and extension each remember their own preference. The games stay in English.

| I want to… | Start here |
| --- | --- |
| Send pictures, change brightness or combine multiple panels into a wall | [Studio and the Windows engine](docs/windows.md) |
| Show live DMD scores and animations from Visual Pinball or Future Pinball | [Windows pinball setup](docs/pinball.md) |
| Show wheel art, videos and game titles between tables | [RetroBat Marquee Manager](docs/marquee.md) |
| Draw frames, export GIFs or build games with blocks | [Maker and its JSON format](docs/maker.md) |
| Add a custom weather, stock or local data feed | [Live source setup](docs/live.md) |
| Run the 21 games on Windows or control them from a phone | [Arcade](docs/arcade.md) |
| Send a creation from ChatGPT or Codex | [Web and Chrome](docs/browser.md) |
| Build the suite and run hardware-free tests | [Build and test](docs/build.md) |

### Run a display from PowerShell

From the folder containing `bin` and `examples`, try one display command at a time. Use `stop` to release Bluetooth.

```powershell
.\bin\iPixelDMD.exe scan
.\bin\iPixelDMD.exe test
.\bin\iPixelDMD.exe text "PLAYER ONE" --scroll left --speed 12 --color 63F0C0
.\bin\iPixelDMD.exe play -f .\examples\comete.gif
.\bin\iPixelDMD.exe stop
```

### Send a game from chat

Paste this into **Text or JSON** in [iPixel Web](https://nelfe80.github.io/iPixelDMD/?v=0.1.16), then choose **Preview** or **Send to panel**. For a custom game, copy the **Game prompt** under **Create with ChatGPT or Codex**. The optional [Chrome extension](docs/browser.md#chrome-extension) can forward marked JSON from one conversation for 30 minutes.

```json
{"ipixel":1,"type":"arcade","name":"seapix"}
```

## Compatibility and credits

The reference panel is the 64 × 16 iPixel Color reporting BLE type `0x83`. Other sizes recognized by the Windows engine still need hardware testing. Actual frame rate depends on the radio link and the images. Windows 10 version 2004 or later and Windows 11 x64 are supported.

This independent project draws on [pypixelcolor](https://github.com/lucagoc/pypixelcolor), [DonKracho’s protocol notes](https://github.com/DonKracho/ESPHome-component-iPixel-ble/blob/main/docs/IPIXEL_COMMANDS_DEMYSTIFIED.md) and [akandr’s measurements](https://github.com/akandr/ble-led-panel). See also [iPixel Bridge for Visual Pinball](https://github.com/Dcnigma/iPixel-Bridge-for-Visual-Pinball) and the [RetroBat Marquee Manager](https://github.com/Nelfe80/RetroBat-Marquee-Manager) integration used here.

Arcade plays original sound effects and short themes made with Sound through [NAudio](https://github.com/naudio/NAudio) ([MIT license](https://github.com/Nelfe80/iPixelDMD/blob/main/arcade/NAudio-LICENSE.txt)) on Windows and Web Audio in the browser.
