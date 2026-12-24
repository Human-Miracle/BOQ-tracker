# Seven homes build tracker

A web app that turns two bills of quantities into a working plan for building
seven homes: three 4-bed (Block A) and four 5-bed (Block B).

## What it does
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
| `app.js` | Screens, forms and saving |
| `calc.js` | Budget, forecast and pricing rules |
| `content.js` | Stages, checklists and bill checks |
| `boq.js` | Priced items from both bills |
| `test.js` | Calculation tests: `node test.js` |

## Running it
The app is plain HTML and JavaScript with no build step. Saving and spreadsheet
downloads use Claude's artifact storage, so they only work when it is opened on
claude.ai. Anywhere else, it is read-only.
