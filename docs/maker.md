# iPixel Maker

[Home](../README.md) · [Play in a browser](browser.md) · [Try the comet](https://nelfe80.github.io/iPixelDMD/?v=0.1.12#sample=comet)

![Maker with a board, palette and rules](img/maker.png)

## Draw a GIF

1. Choose **New GIF** or open an image, GIF or JSON project. Maker uses a 64 × 16 grid with 16 colors. For full-color images, send the original in [Studio](windows.md#studio).
2. Pick a color. Left-click to paint, right-click to erase and use **Undo stroke** to undo the last gesture.
3. Set **Step (ms)**, then use **Duplicate** or **New frame**. Select a thumbnail to edit that frame.
4. Choose **Play** to preview. **On panel** streams while playing. **Send** transfers the animation. Compatible Maker GIFs up to 16 frames can play directly on a 64 × 16 panel. The engine plays longer animations.
5. **Save** keeps an editable JSON project. **Export GIF** creates a looping 64 × 16 GIF. Exporting a game captures the board. Keep the JSON to preserve the rules.

![Comet animation](img/comet.gif)

## Build a game

Choose **New game**. The starter board has one player and movement, collection and trap rules. Paint blue walls, yellow stars and red traps. Placing the green player again moves it. Add a star and the **No stars left → Win** rule to give the player a goal.

Click a purple block or drop it on a rule. The orange menu selects the trigger and the blue menu sets the action. Reorder rules with the handle or arrows. Click × to delete one. Rules run in order on every input and timer tick. Put movement before collisions, then the win test after collection.

Set the step between 50 and 5,000 ms. Click **Play**, use the arrows and press Esc to stop. **On panel** sends the frames while the PC runs the game. A new round starts 2.5 seconds after a win or loss.

| Trigger | Runs when |
| --- | --- |
| `left`, `right`, `up`, `down` | A direction is pressed |
| `tick` | The game timer advances |
| `star`, `danger` | The player is on a star or trap at this point in the rule list |
| `empty` | The board has no stars left |

| Action | Result |
| --- | --- |
| `left`, `right`, `up`, `down` | Move one cell unless blocked by a wall or edge |
| `fall` | Move objects down and wrap to the top |
| `collect` | Remove the current star and score one point |
| `score` | Add one point |
| `reset` | Return to the starting position |
| `win`, `lose` | End the round |

## CLI and automation

Run from the iPixelDMD root. Only `send` needs a panel.

```powershell
$m = ".\bin\iPixelMaker.exe"
& $m schema
& $m new game game.json
& $m check game.json
& $m simulate game.json right,down,tick
& $m render game.json preview.png right,down
& $m edit game.json
& $m new demo animation.json
& $m export animation.json export.gif
& $m import export.gif copy.json
& $m send copy.json
```

`new` accepts `game`, `demo` and `gif`. Omit the output path to print a JSON project. Use `-` to read JSON from standard input. `add-block game.json tick right` appends a rule and saves the file. `simulate` reports state, coordinates, score and board. `render` produces a PNG. `send` transmits an animation or starting board. To play, open the project in Maker or the browser.

Machine commands write JSON to standard output and exit with 0 on success. Errors use exit code 1 and a JSON object on standard error. Projects use a fixed set of rules and cannot execute scripts or shell commands.

## JSON format

- `ipixel` is 1, `name` is the title and `mode` is `game` or `animation`.
- `frames` contains 1–600 objects. Each has `ms` from 20 to 60,000 and exactly 16 `rows` of 64 characters. A game has one frame.
- The alphabet is `.@#*!abcdefghijk`. A period is black. `@` is the player, `#` a wall, `*` a star and `!` a trap. Run `schema` for exact colors.
- `tickMs` is the game interval. `blocks` accepts up to 64 objects with `when` and `do`.
- The browser accepts up to six optional buttons in `controls`. For example, `[{"dir":"right","key":"d","label":"Forward","color":"#205090"}]`. Maker preserves these in JSON and uses the arrow keys on Windows.

The [comet example](samples/demo.json) is a complete animation. [Arcade](arcade.md) runs its own built-in games. For an assistant workflow, request `schema`, generate the project, then run `check` and `simulate` before sending.
