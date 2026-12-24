# Dawnstone Quest

A pixel-art role-playing game for phones, in the style of classic 1980s console RPGs. Explore a medieval kingdom, win turn-based battles, solve riddles, rescue a princess and defeat the Shadow King.

All names, art, music, maps and text are original. The game has no ads, accounts or data collection.

## Play

Open `index.html` in a browser. There is nothing to install or build. An internet connection is used only to load the pixel fonts.

| Action | Phone | Keyboard |
|---|---|---|
| Walk | D-pad | Arrow keys or WASD |
| Talk, search, confirm | A | Z, Space or Enter |
| Back | B | X or Esc |
| Menu | Menu | M |

The game saves automatically in the browser. Menu, then Save, shows a code that restores progress on another device.

## Files

| File | Contents |
|---|---|
| `data.js` | Monsters, items, spells, levels and shops. Change difficulty here. |
| `maps.js` | Overworld, towns, dungeons and treasure chests |
| `story.js` | Dialogue, quests and clues |
| `sprites.js` | Pixel art, drawn in code |
| `audio.js` | Music and sound effects |
| `battle.js` | Battle rules |
| `save.js` | Autosave and save codes |
| `main.js` | Game loop, movement, menus and controls |

To keep old saves working, only add to the end of the flag, item and equipment lists.

## Tests

The tests need Node.js. The last two also need Playwright with Chromium.

```bash
node test-maps.js      # every place can be reached; save codes work
node test-balance.js   # simulates thousands of battles
node test-ui.js        # touch controls, menus and saving
node test-play.js 4    # plays the whole game four times
```
