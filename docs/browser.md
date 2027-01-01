# iPixel Web, ChatGPT and Chrome

[Open iPixel Web](https://nelfe80.github.io/iPixelDMD/?v=0.1.16) · [iPad setup](browser.md#ipad-with-safari-and-beacio) · [Watch Attract](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=attract) · [Download the Chrome extension](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixel-Chrome.zip)

## iPad with Safari and beacio

A user confirmed direct sending from an iPad to a 64 × 16 iPixel panel with **beacio**. The extension adds Web Bluetooth to Safari. You can draw, import GIFs and preview them without it.

1. On **iPadOS 18 or later**, turn on Bluetooth and install [beacio from the App Store](https://apps.apple.com/app/id6761301368).
2. In **Settings → Apps → Safari → Extensions → beacio**, turn on **Allow Extension**. Give beacio access to `nelfe80.github.io`. The [official setup guide](https://beacio.com/setup) also shows **Other Websites → Allow**, which grants access on other sites too.
3. Power the panel over USB and disconnect any app already using it. In a regular **Safari** tab, open the [green OPEN sign](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#counter=open&lang=en). Reload if the tab was already open.
4. Tap **Connect**. Allow Bluetooth access and scanning when prompted, then choose your `LED_BLE_…` panel.
5. Tap **Send to panel**. The LEDs should show **OPEN** in green. Tap **CLOSED** to switch them to red. Tap **Stop** to end live updates.

**No device picker?** In Safari’s address bar, open **Manage Extensions → beacio → Enable Web Bluetooth** if available. Reload the page and tap **Connect** again. Keep Safari in the foreground for games and streaming. Tap **Disconnect** when finished.

## Send a game directly from GitHub Pages

1. Power the panel over USB. Close the mobile app and disconnect any other Bluetooth client. In Studio, use **Disconnect** or run `iPixelDMD stop` on the PC that last used the display.
2. Open [the HTTPS console](https://nelfe80.github.io/iPixelDMD/?v=0.1.16) in Safari with beacio on iPad or in Chrome on Windows, macOS or Android. Choose **EN** or **FR** in the header. Games remain in English.
3. Choose **Connect** and select the correct `LED_BLE_…` in the browser prompt. For a second 64 × 16 panel, select **+ Add a DMD** and choose the other device. See [Two panels](#two-panels).
4. Choose **Attract → panel** to start the rotation immediately. If you already opened [Attract](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=attract), press **Play on panel** to send the demo in progress. For a specific [game](arcade.md#games), open **Arcade**, pick the game and choose **Play on panel**, then **Start**.
5. Keep the tab open. **Stop** ends playback and leaves the last frame in place. **Disconnect** releases Bluetooth.

The device running the page handles controls, audio and game logic. Only images travel to the panel. No PC or account is required. Local preview and touch controls also work without hardware. To control a game running on a PC, use [phone controller mode](arcade.md#use-a-phone-as-a-pc-controller).

**If playback slows when you switch tabs**, keep the console visible or run Windows Arcade for an unattended display. The tour uses a separate clock and avoids repainting hidden previews. Browsers can still [slow background timers](https://developer.chrome.com/blog/timer-throttling-in-chrome-88) or [freeze a page](https://developer.chrome.com/docs/web-platform/page-lifecycle-api). A human-controlled game pauses when the browser loses focus. Press **P** to resume.

## Two panels

Use one tab in **iPixel Web** or the **Chrome extension**. Each panel must be a 64 × 16 model reporting `0x83`. Power both over USB and close other apps using either Bluetooth connection.

1. Choose **Connect** and select the first `LED_BLE_…`. Wait for its name to appear.
2. Choose **+ Add a DMD** and select the other device. The [Bluetooth picker](https://developer.chrome.com/docs/capabilities/bluetooth) opens once per device. Cancelling or picking the first device again leaves the first connection open.
3. Choose a layout above the preview. Check the names and positions, then choose **Send to panel** or **Play on panel**. Send again after changing the layout or swapping positions.

| Layout | Result |
| --- | --- |
| **Mirror** | A and B show the same 64 × 16 picture. This is the default for a new pair. |
| **Side by side** | One 128 × 16 canvas. A shows the left half, B the right. |
| **Stacked** | One 64 × 32 canvas. A shows the top half, B the bottom. |
| **Independent** | Each DMD has its own preview, content, brightness and playback controls. |

**Try a joined screen.** Use **Swap A/B** if the halves are reversed. Open **Scrolling text** and send a message across the full width, or draw across the join in **Draw**. Portrait rotates the whole canvas. **Export GIF** saves the full animation. The browser streams the two halves of each frame and waits for both replies before sending another. Keep the tab open. The slower Bluetooth link can limit the frame rate. Arcade games and JSON projects keep their 64 × 16 grid and scale to fill the combined screen.

**Try two programs.** In **Independent**, choose **DMD A**, start a scrolling message and select **Send to panel**. Switch to **DMD B**, choose **Counter** and send **OPEN**. A keeps scrolling while you update B. **Stop** and **Brightness** apply to the selected DMD. In the [Chrome extension](#chrome-extension), selection previews and Auto messages go to the DMD selected when the message arrives. To name either panel, switch back to the A console.

**Remember the pair.** Open **My panels · Saved devices**, select A or B, enter a name and choose **Remember**. A saved name can narrow the first connection to the expected device. The console remembers the order and layout for each pair locally, even if you connect in reverse order next time. The site and extension have separate settings. Use **Disconnect B** to keep A connected or **Disconnect** to release both.

Two simultaneous connections depend on the adapter and browser. The automated tests use simulated panels. Two physical radios and the two-panel setup with beacio on iPad still need testing. For more than two panels or other sizes, use [Windows walls](windows.md#panels-and-walls).

## Draw and animate

[Open Draw](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#draw) · [Live drawing](browser.md#live-drawing) · [Draw in portrait](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#draw&portrait=cw) · [Import an image or GIF](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#gif)

1. Choose **Landscape 64 × 16** or **Portrait 16 × 64** next to the preview. For portrait, select **↻** if you turned the physical panel clockwise or **↺** if you turned it counterclockwise. If the panel shows an upside-down image, switch arrows and send it again. The page layout adapts to your phone or tablet independently.
2. Open **Draw**. Pick a swatch or a custom color. Drag with a finger, pen or mouse to draw. **Eraser** turns LEDs off. **Fill** colors a connected area. Use **Zoom** and the scroll slider to reach individual pixels. With the grid focused, use the arrows to move, Space to paint and Delete to erase.
3. For an animation, choose **Duplicate**, edit the copy and set **Duration** in milliseconds. Use **＋ Frame** for a blank frame. Select a thumbnail to edit it, use the arrows below the strip to reorder it or choose **Delete frame**. **Undo** and **Redo** cover both strokes and frame edits.
4. Choose **Play animation** to see a loop. Select a frame to resume editing. **Export PNG** saves the selected frame. **Export GIF** saves the full loop in the displayed orientation, with up to 600 frames, a shared palette of up to 256 colors and delays in multiples of 10 ms (minimum 20 ms).
5. Export before closing or reloading the tab. To continue later, select the same orientation and use **Import image or GIF**. You can also open an existing file in **Image or GIF** and choose **Edit in Draw**.

Changing between landscape and portrait rotates the drawing without cropping it. Changing the portrait arrow keeps the drawing upright on screen and reverses the hardware rotation. The site converts finished portrait frames to the panel's native 64 × 16 format at send time. Arcade and JSON frame projects keep their original 64 × 16 playfield.

**Safari on iPad** can read GIFs even without `ImageDecoder`. To send your drawing or GIF directly from Safari, [set up beacio](browser.md#ipad-with-safari-and-beacio).

## Live drawing

1. Open [Draw](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#draw) and select the frame you want to show. On iPad, [enable beacio in Safari](browser.md#ipad-with-safari-and-beacio) first.
2. Tap **Live drawing** above the palette. Choose your panel if prompted. The selected frame immediately replaces what is on the panel, even if it is blank. Check the name beside the green button if several displays are nearby.
3. Draw with a finger, stylus or mouse. Strokes appear as you move. Erasing, filling, undoing, clearing and selecting another frame also update the LEDs. You can change orientation while drawing.
4. Tap **Live drawing** again or **Stop** to return to local editing. The last transmitted image stays on the panel. Playback, importing a file, changing console tabs or disconnecting also ends live drawing.

Only the selected frame is mirrored. To play a whole animation, use **Send to panel**. For a slow connection, the console combines pending edits into the next complete frame so the panel can catch up. Keep the tab visible and export your work before closing it.

## Scrolling text and counter

- [Scrolling text](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#ticker=HELLO&speed=14&dir=left&color=63F0C0) loops even a short message. Enter up to 120 characters. Choose a color, direction and speed from 2 to 40 pixels per second. In [portrait](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#ticker=HELLO&portrait=cw&dir=up), upright letters stack vertically and move up or down. Select **Send to panel** and keep the tab open. After editing the message or changing orientation, send again.
- [Counter](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#counter=open&lang=en) displays **OPEN** in green or **CLOSED** in red. Choose **Français** for [OUVERT or FERMÉ](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#counter=closed&lang=fr&portrait=ccw). Choose a status, then **Send to panel** once. Each status or panel language change now updates the connected display. **Stop**, **Preview**, switching tabs in the console, changing orientation or disconnecting ends live updates.

Links only set up the preview. Add `&portrait=cw` or `&portrait=ccw` to a drawing, file, text, scrolling text or counter link to choose a mounting direction. Keep private messages out of links.

## Images and GIFs

Open **Image or GIF**, choose the orientation, select a GIF, PNG or JPEG up to 16 MB and check the preview. Files are fitted to the display with black padding. Click **Send to panel** and wait for confirmation. Your original stays on the device.

- **Compact GIF** on a single panel, in Mirror or in Independent mode re-encodes 2–9 frames for independent playback on the panel, preserving delays and using one palette of up to 256 colors. Colors may change slightly. **Download compact GIF** saves a copy in the chosen orientation.
- **Frame streaming · RGB** sends an opaque PNG for each frame and waits for acknowledgement. The browser selects this for longer animations and when a compact GIF is explicitly rejected. Keep the tab open. Bluetooth throughput can limit playback speed.

If the preview moves but the panel stays still, select **Frame streaming** and send again. If the panel disconnects, reconnect first. The same transfer choices apply in **Draw**. The nine-frame limit only affects compact transfers.

## From chat to the display

Under **Create with ChatGPT or Codex**, copy the animation or game prompt. Paste it into the chat, add your idea, then paste the JSON reply into **Text or JSON**. Choose **Preview**. You can also drop a saved JSON file on the page. A [text link](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#text=HELLO&color=63F0C0) or [sample animation](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#sample=comet) works without a chat. Keep private information out of URLs.

## Chrome extension

Extract `iPixel-Chrome.zip` to a permanent folder. In desktop Chrome, open `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select the folder containing `manifest.json`. The extension is distributed here outside the Chrome Web Store. To update, replace the extracted files and choose **Reload**.

1. Click the extension icon and connect your panel in **that console tab**. Disconnect the GitHub Pages tab first if necessary.
2. Select text or JSON at `chatgpt.com`. Right-click and choose **Send selection to iPixel**, review the preview and send it.
3. For automatic transfer, right-click in the chosen chat and select **iPixel · Enable Auto for this chat (30 min)**. Check for the **AUTO** badge. New assistant replies containing valid JSON marked `"ipixel":1` go to the console and, when connected, to the panel without another prompt. Use a dedicated conversation. Ask for one block per reply. The limit is 150,000 characters.
4. Choose **Disable Auto** in the console or context menu to stop. Closing the source or console tab ends the session. Re-enable after changing conversations or reloading. If the chat layout changes, fall back to manual selection or paste.

Try either of these messages.

```json
{"ipixel":1,"type":"text","text":"HELLO!","color":"#6EF5B2"}
```

```json
{"ipixel":1,"type":"arcade","name":"attract"}
```

Use the [Maker JSON format](maker.md#json-format) for custom projects. The assistant can define touch labels, colors and keys through `controls`. The engine validates symbols, grid size, triggers and actions. It runs only the supported blocks.

## Local processing

The page decodes images and projects locally. Bundled examples come from the site or extension. The extension requests `activeTab`, `scripting`, `contextMenus` and `storage`. Pending selections may pass through Chrome session storage. Auto reads only the authorized chat for up to 30 minutes. The extension sends no messages to ChatGPT and uploads no conversations to an iPixel server.

[Web Bluetooth in Chrome](https://developer.chrome.com/docs/capabilities/bluetooth) · [Chrome context menus](https://developer.chrome.com/docs/extensions/reference/api/contextMenus)
