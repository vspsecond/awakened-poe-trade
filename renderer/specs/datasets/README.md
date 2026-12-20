# Data set tests

These tests run the price check over everything the game has instead of a few
chosen examples. Nothing here goes into the app.

| Test | What it goes through | What it checks |
|---|---|---|
| `every-modifier` | all modifiers items can roll or be crafted with, on every kind of item | read, searched by its own trade id, searched for better rolls |
| `every-unique` | all uniques, also on the bases they had before | read, named and searched as the trade site knows them |
| `every-stat` | all stats the app knows, English and Russian | the text is read back; wording, direction and ids fit the trade site |
| `every-item` | all items, map areas and mercenary builds, English and Russian | recognised; the search has nothing the trade site does not know |
| `every-price` | all items with a price in the price list, English and Russian | the item gets its own price |
| `real-items` | items players copied in the game | the searches stay as they are in `searches.txt` |

`npx vitest run specs/datasets` runs them, `npx vitest run` runs all tests.
No test uses the network.

## When a search changes on purpose

`npx vitest run specs/datasets/real-items -u` writes `searches.txt` again.
Read the difference before you commit it: it shows what the change does to the
search of each item. Lines with `??` are texts the trade site has no stat for.

To add an item, append its text to `real-items.ndjson` (copied in the game with
the modifier details shown, without names of players), then do the same.

## After a game patch

`update.mjs` rebuilds the other files; its first lines say what it needs. It
takes the trade site's public lists from a folder and never searches there.

## Where the data comes from

- `trade-site.json`: the trade site's public lists of stats, items and filters.
- `prices.json`: names of the items in the price list the app uses.
- `real-items.ndjson`: item texts from bug reports of Awakened PoE Trade, the old
  ones brought to the wording of today.
- `modifiers.ndjson`, `uniques.ndjson`: made from the data of
  [Path of Building](https://github.com/PathOfBuildingCommunity/PathOfBuilding):

> Copyright (c) 2016 David Gowor
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

Game data belongs to Grinding Gear Games.
