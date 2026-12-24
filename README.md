# Seven homes build tracker

A web app that turns two bills of quantities into a working plan for building
seven homes: three 4-bed (Block A) and four 5-bed (Block B).

## What it does
- **Board:** moves each stage from not started to in progress to finished, for one block or both
- **3D model:** a paper model of both blocks. A stage turns orange while in progress and into real materials when finished. Switch to Finished to see the end result, or Layers to take it apart
- **Stages:** steps, checks, materials and priced items for each stage of the build
- **Spending:** records payments and shows how far over or under budget you are
- **Extra costs:** adds costs the bills leave out, such as land, kitchens and fencing
- **Checks:** lists possible errors in the bills, with corrections you can apply or undo
- **Selling price:** break-even price, recommended price and profit per home
- **Export:** downloads everything as a spreadsheet

## Files
| File | Purpose |
|---|---|
| `index.html` | Page layout and styles |
| `app.js` | Screens, forms and the board |
| `scene.js` | The 3D model |
| `store.js` | Where entries are saved |
| `calc.js` | Budget, forecast and pricing rules |
| `content.js` | Stages, checklists and bill checks |
| `boq.js` | Priced items from both bills |
| `vendor/three.min.js` | three.js r128 (MIT licence) |
| `test.js` | Calculation tests: `node test.js` |

## Running it
The app is plain HTML and JavaScript with no build step, so any static host
works. Vercel needs no settings.

## Where entries are saved
- **On a website such as Vercel:** in the visitor's own browser, on that device
  only. Use **Back up** and **Restore** in the footer to move entries to another
  device. Clearing the browser's site data deletes them.
- **As a Claude artifact:** in the artifact's own database.
