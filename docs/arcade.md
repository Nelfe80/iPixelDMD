# PixelH Arcade

[Home](../README.md) · [Play online](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=speed) · [Start Attract](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=attract) · [Windows](https://github.com/Nelfe80/iPixelDMD/releases/latest) · [Chrome and ChatGPT](browser.md)

![Speed Pix in the Windows arcade](img/arcade.png)

## Start playing

- **Windows** — Launch **iPixel Arcade** from Start or run `bin\iPixelArcade.exe`. Choose **Current Studio display** or a saved [panel or wall](windows.md#panels-and-walls) and click **Play on panel**. **Local preview** stops broadcasting. Use **Disconnect** in Studio or `iPixelDMD stop` to release Bluetooth.
- **Web or Chrome extension** — Open **Arcade** or follow any game link below. Try the preview without hardware. For a nearby 64 × 16 panel, select **Connect**, choose the matching device, then **Play on panel**. No Windows host is required.
- **Two panels in the browser** — Choose **+ Add a DMD** after the first connection. [Mirror, join or control the panels independently](browser.md#two-panels). On a joined screen, each game keeps its 64 × 16 playfield. Side by side doubles each pixel horizontally and Stacked doubles it vertically.
- **Play** — Press **Start**, a direction or an action. Use the arrows, Space or touch controls. **P** pauses and resumes. **R** restarts. A player-controlled game normally pauses when the window loses focus.
- **Scores** — Each game starts with three lives. After GAME OVER, the score stays on the panel for roughly 2.5 seconds and the next run starts automatically. Records are separate for the browser, extension and Windows profile (`%LOCALAPPDATA%\iPixelDMD\scores`). The games stay in English in both interface languages.

## Attract mode

[Watch the tour](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=attract) or press **Attract** on the console. No game needs to be running. Use **Back / View** on a gamepad or **Attract** on the phone controller.

![Speed Pix title and Press Start](img/attract.png)

The tour opens each game with its title and PRESS START for about 1.6 seconds. A computer player uses the same controls and collision rules as a human. The next demo starts within 14.5 seconds. After all 21 games, the tour loops. It never writes scores.

On the web, **Attract → panel** starts the tour on a connected panel. If you connect during a preview, click **Play on panel** to continue the same tour on the LEDs. On Windows, select **Play on panel** before or during the demo.

Press **Start**, Enter or a gameplay control to begin a fresh game with three lives and zero points. **Exit demo** returns to the ready screen. To resume the tour later, choose **Attract** again.

A hidden web tab skips the preview drawing and uses a separate timer to advance the tour. A browser can still suspend background pages. For unattended playback, use Windows Arcade or keep the console visible.

## Trails and sound

**LED** shows raw pixels. **Glow** adds a halo to the preview. **Trails** adds fading light to the hardware as well and is the default. **Trails+** leaves a longer trace. The Pix War map, Night Pixer roadside posts and Sea Pix sight and indicators stay sharp. Effects leave collision rules and hardware brightness unchanged.

Demos start silently. Click **Muted** to listen or **Sound** to mute. The initial game volume is 32%. Audio plays on the device running the game. With a phone as a remote, the PC plays the sounds. The panel receives only images.

The 16 original clips include sonar, radar, engine revs, turbines, shots and explosions. Thirteen games use short opening and game-over themes. Automatic restarts skip the opening theme.

## Controllers and phones

Press a button on an XInput controller on Windows or a [standard browser gamepad](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API). The first detected controller is used. Move with the D-pad or left stick. **A** or the right trigger performs the main action. In Pixramble, **X** or the left trigger drops bombs even while firing. In Pixotron the right stick fires independently of movement. **Start** starts, pauses or resumes. **B** restarts and **Y** skips to the next game. Maker projects also accept directions.

### Play directly on mobile

Open [Pixong](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixong) in Chrome on Android or [Safari with beacio on iPad](browser.md#ipad-with-safari-and-beacio) and hold the touch controls. For hardware, release the previous Bluetooth connection, choose **Connect**, select the panel and choose **Play on panel**. See [Web Bluetooth in Chrome](https://developer.chrome.com/docs/capabilities/bluetooth). If [Web Bluetooth](https://caniuse.com/web-bluetooth) is unavailable, use local preview or the PC controller below.

### Use a phone as a PC controller

1. Connect the phone and PC to the same trusted private network. Open **iPixel Arcade** on Windows. Select a panel or wall if desired.
2. Choose **Phone**. If several network interfaces appear, choose the one used by the phone, then **Use network**.
3. Within two minutes scan the QR code, or open the displayed HTTP address and enter the six-digit PIN. Keep the PIN and QR code private. One phone can connect and mirror the matrix.
4. Tap **Start**. Use **Fire**, **Flip**, **Rotate**, **Brake** or **Bomb** where available. The pink directional pad fires in Pixotron. **Next** changes games. The phone stays active if Arcade loses focus.
5. **Stop phone** closes the server and connection. Closing Arcade or losing the connection ends the session. If the phone locks, open **Phone** again for a new code.

The server listens on a private IPv4 address and temporary port during pairing and use. HTTP and WebSocket traffic is unencrypted. Use a trusted network, restrict any firewall prompt to that private network and leave router ports closed. Guest networks that isolate devices may prevent pairing.

### Brightness

In Arcade choose **Play on panel**, adjust the slider and select **Set brightness**. On the web the slider appears after connection. Click **Apply**. Both start at a proposed 20%. Only applying the setting changes the panel. The UI does not read current hardware brightness.

## Games

| Open a game | How to play |
| --- | --- |
| [Speed Pix](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=speed) | Wait for a gap in oncoming traffic. Hold ← to pass and → to return. ↑ accelerates and ↓ brakes. |
| [Night Pixer](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=night) | Use ← → to follow the distant posts. Hold ↑ to accelerate and ↓ to brake before a bend. |
| [Pixong](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixong) | Defend the left with ↑ ↓. The point of contact and paddle motion change the outgoing angle. |
| [Pixout](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixout) | Move with ↑ ↓ and clear all 27 bricks on the right. Breaking the last one builds a new wall. |
| [Pixteroids](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixteroids) | Turn with ← → and thrust with ↑. Shoot the rocks and fragments. The edges wrap. |
| [Pix War](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixwar) | Move with ↑ ↓ and turn with ← →. Find your red opponent on the map and fire with Space. |
| [Pix Invaders](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=invaders) | Move with ↑ ↓ and shoot with Space. Green bunkers block both sides and collapse on the third impact. |
| [Lunar Pixer](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=lunar) | Tilt with ← →, thrust with ↑ and straighten with ↓. Land upright on green. |
| [Pix-Man](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixman) | Start with one arrow press. Queue turns and collect all the white dots. A battery reverses the chase for four seconds. |
| [Sea Pix](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=seapix) | Lead the ships with ← →. Tap Space to fire. Red bars show how many shots you have left. |
| [Pixade](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixade) | Use arrows to steer the bright green line. Trap your opponent without hitting a wall. |
| [Pixlaga](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixlaga) | Dodge diving ships with ↑ ↓. Hit the green leader twice and recover the blue wing for twin fire. |
| [Pixotron](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixotron) | Move with arrows. Fire independently with WASD, ZQSD or the right stick. Rescue the pink crew. |
| [Pixix](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixix) | Leave the edge, draw a white line and close it to capture the area without the vortex. Reach 75% to advance. |
| [Pixile Command](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixile) | Aim the turquoise sight with arrows. Fire ahead of the red missiles with Space to protect six blue cities. |
| [Pix Fight](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixfight) | Dodge with ↑ ↓. Set the angle with ← → and shoot with Space. |
| [Pixcus](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixcus) | Move the seesaw with ← →, flip with Space and pop 16 balloons per level. |
| [Pixramble](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixramble) | Fly with arrows. Space fires ahead and X drops a bomb. Destroy yellow tanks to refuel. |
| [Pixtris](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixtris) | Move ↑ ↓. Rotate with Space or ← and drop with → to fill vertical columns. |
| [Pixtcha](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixtcha) | Chase the amber runner with the arrows before the clock runs out. Watch the flashing gates. |
| [Pixtrack](https://nelfe80.github.io/iPixelDMD/?v=0.1.16#game=pixtrack) | Steer with ← →. Brake before a bend with ↓ or Space. Beat the lap clock. |

### Pixtris

![Pixtris with a yellow pair in the preview, a green trio in play and four other colors in the stack](img/pixtris.png)

Each block fills a 2 × 2 square of LEDs with one solid color. The color stays the same in the preview, during rotation and after landing or clearing a column. The elbow is **red-orange**, the trio **green**, the pair **yellow**, the five-block bar **cyan**, the arch **pink** and the stair **blue**. The trio and the counter use PixelH’s original green `#6DFF8F`.

The six PixelH shapes follow a repeating sequence of ten pieces. The first five are elbow, trio, pair, bar and arch. Then come elbow, stair, trio, pair and bar.

Pieces travel to the right along the 64-LED display. Move up or down, turn clockwise with **Space** or counterclockwise with **←**, then tap **→** to drop. The faint dots show the landing position. The left panel shows the next piece. The right counter shows the last two digits of the cleared column count.

Complete a column of seven blocks to clear it. Clearing one to five columns at once earns 100, 300, 500, 800 or 1,200 points. The fall speed increases every five columns until it reaches one step per tick. Blocking the entrance costs a life and empties the well.

### Pixtcha

![Pixtcha with a white square chasing the amber runner through moving gates](img/pixtcha.png)

Steer the white square with the arrows and catch the amber runner. It looks for a route away from you. Cut across a junction as the gates flash. A gate stays open if someone is crossing it or closing it would split the maze.

The lower strip shows the time left. Each tag earns 100 points plus the time left in ticks and resets the clock. Two tags advance the level. The runner speeds up and you have less time for the next chase. Running out of time costs one life.

### Pixtrack

![Pixtrack with the car in the first bend of the overhead circuit](img/pixtrack.png)

The car starts on the lower straight heading right. Turn left around the first bend. Release the wheel on straights. The engine accelerates on its own. Brake with **↓** or **Space** before each bend to reduce the sideways slide. The short bar inside the circuit counts down the remaining time.

Each lap starts a shorter clock, down to about 15 seconds. The first lap allows 24 seconds. Finish with time left for a bonus. A lap without hitting the rail earns 200 extra points. Driving backward or rocking over the finish line cannot earn another lap.

### Speed Pix

Drive from the driver's seat. The road has two lanes. The low wireframe cars on the right travel in your direction. The taller trucks on the left are coming toward you. Wait for the first truck to pass, move left to overtake, then return to the right. Hold **↑** for gas or **↓** to brake. Gears change automatically.

Distance adds one point per meter. Each clean pass adds 100 points. Three passes advance a level. Contact costs a life and slows you down.

### Night Pixer

![White posts revealing the next turn in Night Pixer](img/night.png)

Watch the two rows of white posts to see which way the road bends. In **Trails** and **Trails+**, the car leaves a trail and the posts stay sharp. Steer toward the curve and ease off as the posts straighten. Speed increases the outward drift, so brake before tight turns. Leaving the road costs a life. A clean bend earns 75 extra points. Every three clean bends increase the difficulty.

### Sea Pix

![Sea Pix with a red sight, five horizontal marks and four torpedoes ready](img/seapix.png)

Aim along the thin red vertical line. Five horizontal marks cross it, with the longest in the middle. Lead a ship and **tap Space** once per torpedo. A white torpedo keeps its original column when you pan. You can have all four shots in the water together. A mine intercepts the shot.

**READY** appears in red beside one red bar per available torpedo. The fourth shot switches the display to **RELOAD** for 2.2 seconds. When the red gauge fills, **READY** returns with four bars. The display moves to the other side when you aim near it.

A convoy ship earns 100 points and an escape costs a life. A small boat occasionally races across the horizon from either side. It earns 300 points and carries no penalty if missed.

![Sea Pix showing RELOAD in red after the fourth shot](img/reload.png)

### Pixotron

![Pixotron twin-stick controls](img/pixotron.png)

Movement alone never fires. Press or hold a direction on the right stick or the pink aim pad, or use WASD or ZQSD. Combine two directions for a diagonal shot. Release the aim control to stop shooting. Only the demo aims on its own.

### Pix Fight, Pixcus and Pixramble

**Pix Fight** puts you on the left. Choose one of seven arm angles, bank shots off the edges or cut a route through the cactus. The six upper-left dots show the rounds left before automatic reloading. From duel three a moving wagon intercepts bullets.

![Pix Fight with both players and the cactus](img/pixfight.png)

In **Pixcus**, catch the falling acrobat near the white tip of the purple seesaw to launch the partner higher. Tap Space to flip. The green and pink acrobats take turns popping red, yellow and turquoise balloons.

![Pixcus balloon rows and seesaw](img/pixcus.png)

In **Pixramble**, the upper-left gauge turns red below 20% fuel. Shoot red rockets and drop a bomb just before passing a yellow tank. A destroyed tank earns 100 points and restores 26 fuel, up to 100. The canyon changes color every 120 pixels.

![Pixramble canyon, tanks and rocket](img/pixramble.png)

### Pixout and Pixong

The paddles are 2 × 6 LED and the ball is 2 × 2. Pixout has nine columns of three vertical 2 × 4 bricks. Pixong increases speed by six percentage points per return, up to 220%. Each new serve adjusts to the level. Use the center for a flatter shot or move a tip through the ball for a steep angle.

![The nine columns in Pixout](img/pixout.png)

### Pix War

The 14 × 14 map uses one LED per cell. Green is your position and red is the opponent. The white edge marker shows your heading. The 93 walkable cells connect through 18 junctions. The right view shows the corridor ahead. Shots reach the end of a long passage but stop at a wall. When the divider turns red, fire or break line of sight.

![Pix War map and corridor view](img/pixwar.png)

### Pix-Man

One pixel on the leading edge of the 3 × 3 yellow pilot opens and closes. Release the controls to keep moving up to a wall. Queue a turn before a junction or reverse immediately. The latest turn replaces any pending one.

Collect the 78 white dots on the first board for 10 points each, plus 200 for clearing the maze. Both you and your pursuers can cross the side tunnel in either direction. The four optional flashing corner batteries turn pursuers blue for four seconds. They blink before returning to normal.

The pilot moves at ten LEDs per second. The 3 × 3 pursuers start at five, gain one every two levels up to eight, and slow to three under battery power. In **Patrol** each heads to a corner. In **Chase**, red follows, pink anticipates, cyan tries to intercept based on red’s position and orange retreats at close range.

The 3 × 3 center pen holds one pursuer. They leave through the upper gate one at a time. Catching a blue one earns 75 points. Two white lights mark its path back to the gate. It waits for the pen to be free and stays inside for at least 2.5 seconds.

![White dots, tunnel and center pen](img/pixman.png)

### Pixix

The yellow tip moves on the border and captured territory. Keep your exposed line clear of the vortex, avoid stopping for two seconds and watch for the red spark on the perimeter. A cut costs a life and erases the open line. Claimed territory stays yours and there is no time limit.

![Pixix territory](img/pixix.png)

### Pixile Command

Each of three silos holds five shots per wave. The closest loaded silo responds. Aim a few LEDs ahead of the white missile tip. Explosions linger and can chain together. Cities and ammunition reset at the next wave.

![Three silos and six cities](img/pixile.png)

### Lunar Pixer

Rotate in 15° steps up to 60° in either direction. Release to keep your angle. The top-center marker shows the tilt. Only thrust burns fuel. To brake a rightward drift, tilt left, tap ↑ and straighten with ↓. The upper-right light turns green when tilt, drift and descent are safe. Both feet must reach the green pad.

## Display and automation

All games use a 64 × 16 logical canvas. Windows scales it to the whole wall before splitting the image. A 128 × 32 wall doubles both axes. Other aspect ratios stretch the image, and gaps hide parts of it. Bluetooth throughput varies. New frames replace waiting ones. Keep the host running within range.

From the folder containing `bin` and `docs`, try the following commands.

```powershell
$a = ".\bin\iPixelArcade.exe"
& $a list
& $a simulate seapix "tick*73,action,tick*12"
& $a simulate pixtris "action,up,right"
& $a simulate pixtcha "down*8,right*4"
& $a simulate pixtrack "tick*26,left+down*4"
& $a simulate speed "tick*15,left*15,right*14"
& $a simulate night "tick*10,right,tick,right"
& $a play pixout
& $a play attract
& $a simulate pixout "tick*14" Trails
& $a simulate pixix "up*15,right*16,down*15,tick*10"
& $a simulate pixile "right*3,action,tick*5"
& $a simulate pixfight "action*48"
& $a simulate pixcus "left*5,action,tick*5"
& $a simulate pixramble "action+bomb*13"
& $a simulate pixong "up*3,tick*12,down*4"
& $a simulate pixotron "left+aimRight*20,up*3"
& $a send speed "right*2,up,tick*4"
```

`list` reports IDs, tick durations and controls. `play` opens the console. `simulate` reports rows, state, score, lives, level and run. `send` sends just the final frame to the active Windows target. Use `left`, `right`, `up`, `down`, `action` or `tick` for no input. Use `bomb` in Pixramble and `aimLeft`, `aimRight`, `aimUp` or `aimDown` in Pixotron. Combine with `+` and repeat with `*`.

Append `LED`, `Glow`, `Trails` or `Trails+` to `simulate` or `send` to choose an effect. With a mode, `simulate` adds `cue`, `music`, `motor` and `tail`. Each triple in `tail` holds the index `y * 64 + x`, palette character code and opacity from 0 to 255. The raw `rows` stay unchanged. Omitting the mode preserves the original JSON format.

For the web console or Chrome Auto mode, send a single object. Replace `attract` with a game ID such as `pixlaga` for a ready-to-play game.

```json
{"ipixel":1,"type":"arcade","name":"attract"}
```

Auto needs permission for a specific conversation. For custom projects and buttons see the [Maker format](maker.md#json-format).
