# Seven homes build tracker

A web app that turns two bills of quantities into a working plan for building
seven homes: three 4-bed (Block A) and four 5-bed (Block B).

## What it does
- **Board:** moves each stage from not started to in progress to finished, for one block or both
- **Overview:** what to do next, a timeline that plays the build stage by stage with the running cost, likely selling prices, why the total differs from the bills, and the biggest costs ahead
- **3D model:** both blocks and the yard, drawn from the architect’s picture. It starts as a paper model. A stage turns orange while in progress and into real materials when finished. Switch to Finished to see the end result, or Layers to take it apart
- **Stages:** steps, checks, materials and priced items for each stage of the build
- **Spending:** records payments and shows how far over or under budget you are, with a quick form, filters by stage, supplier and month, and a warning when a payment looks entered twice
- **Extra costs:** adds costs the bills leave out, such as land, kitchens and fencing
- **Checks:** lists possible errors in the bills, with corrections you can apply or undo
- **Land and fees:** money spent before building, kept apart from the bills, with an Excel import and the full cost of one home
- **Selling price:** break-even price, recommended price and profit per home
- **Items:** add your own to any stage, for Block A, Block B or as one item for both, with a description and a breakdown of the cost
- **Install:** works as an app on phones and computers, with a guide for each device. Prices are never kept offline
- **Export:** downloads everything as a spreadsheet

## Files
| File | Purpose |
|---|---|
| `public/index.html` | Page layout and styles |
| `public/boot.js` | Sign-in card, then loads the rest |
| `public/app.js` | Screens, forms and the board |
| `public/calc.js` | Budget, forecast and pricing rules |
| `public/install.js`, `public/sw.js`, `public/manifest.webmanifest` | Installing the app, and opening it without a connection |
| `public/scene.js` | The 3D model |
| `public/store.js` | Saving, syncing between devices |
| `public/vendor/three.min.js` | three.js r128 (MIT licence) |
| `api/session.mjs` | Signing in, joining, new password, signing out |
| `api/data.mjs` | Reads and saves entries |
| `api/plan.mjs` | Sends the bills to people who are signed in |
| `server/core.mjs` | Database, passwords and sessions |
| `server/boq.js`, `server/content.js` | Priced items, stages and bill checks |
| `server/costs.js` | Current market prices and what each kind of work uses |
| `test.js` | Calculation tests: `npm test` |

## Setting up accounts on Vercel
1. In the Vercel project, open **Storage**, create a **Neon** database and connect it
   to this project for Production. Vercel adds `DATABASE_URL` for you.
2. In **Settings > Environment Variables**, add `SIGNUP_CODE`, a secret code of at
   least 8 characters. People need it to create an account or set a new password.
3. **Redeploy**, open the site and create your account. Tables are created on first use.

Everyone with an account sees and edits the same project. To stop new sign-ups,
change `SIGNUP_CODE` and redeploy.

Until either is set, the site works without accounts: entries stay in the browser
and **anyone with the link can see the prices**. With only one of the two set, the
site is locked and says what is missing.
