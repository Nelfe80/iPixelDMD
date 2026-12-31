# iPixel Web, ChatGPT and Chrome

[Open iPixel Web](https://nelfe80.github.io/iPixelDMD/?v=0.1.11) · [Watch Attract](https://nelfe80.github.io/iPixelDMD/?v=0.1.11#game=attract) · [Download the Chrome extension](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixel-Chrome.zip)

## Send a game directly from GitHub Pages

1. Power the panel over USB. Close the mobile app and disconnect any other Bluetooth client. In Studio, use **Disconnect** or run `iPixelDMD stop` on the PC that last used the display.
2. Open [the HTTPS console](https://nelfe80.github.io/iPixelDMD/?v=0.1.11) in a Web Bluetooth browser such as Chrome on Windows, macOS or Android. Choose **EN** or **FR** in the header. Games remain in English.
3. Choose **Connect** and select the correct `LED_BLE_…` in the browser prompt. This console addresses one 64 × 16 panel reporting `0x83`. For a multi-panel wall, use [Windows](windows.md#panels-and-walls).
4. Choose **Attract → panel** to start the rotation immediately. If you already opened [Attract](https://nelfe80.github.io/iPixelDMD/?v=0.1.11#game=attract), press **Play on panel** to send the demo in progress. For a specific [game](arcade.md#games), open **Arcade**, pick the game and choose **Play on panel**, then **Start**.
5. Keep the tab open. **Stop** ends playback and leaves the last frame in place. **Disconnect** releases Bluetooth.

The device running the page handles controls, audio and game logic. Only images travel to the panel. No parent PC, extension or account is required. Local preview and touch controls also work without hardware. For iPhone or iPad, try [phone controller mode](arcade.md#use-a-phone-as-a-pc-controller).

**Several panels in one room?** Once connected, open **My panels · Saved devices**, give the display a name and choose **Remember**. Disconnect before switching. Select the saved name before connecting again. An unexpected device ID stops the connection. The site and extension store separate names.

**If playback slows when you switch tabs**, keep the console visible or run Windows Arcade for an unattended display. The tour uses a separate clock and avoids repainting hidden previews. Browsers can still [slow background timers](https://developer.chrome.com/blog/timer-throttling-in-chrome-88) or [freeze a page](https://developer.chrome.com/docs/web-platform/page-lifecycle-api). A human-controlled game pauses when the browser loses focus. Press **P** to resume.

## Images and GIFs

Open **Image or GIF**, choose a file and check the preview. Click **Send to panel** and wait for confirmation. Your original stays on the device.

- **Compact GIF** re-encodes 2–9 frames at 64 × 16, preserving delays and using one palette of up to 256 colors. Colors may change slightly. The panel can loop the compact file independently. Choose **Download compact GIF** to save it.
- **Frame streaming · RGB** sends an opaque PNG for each frame and waits for acknowledgement. The browser selects this for longer animations and when a compact GIF is explicitly rejected. Keep the tab open. Bluetooth throughput can limit playback speed.

If the preview moves but the panel stays still, select **Frame streaming · RGB** and send again. If the panel disconnects, reconnect first.

## From chat to the display

Under **Create with ChatGPT or Codex**, copy the animation or game prompt. Paste it into the chat, add your idea, then paste the JSON reply into **Text or JSON**. Choose **Preview**. You can also drop a saved JSON file on the page. A [text link](https://nelfe80.github.io/iPixelDMD/?v=0.1.11#text=HELLO&color=63F0C0) or [sample animation](https://nelfe80.github.io/iPixelDMD/?v=0.1.11#sample=comet) works without a chat. Keep private information out of URLs.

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
