# Loom — calorie & macro tracker

A calorie and macro tracker in the style of MyFitnessPal / Lose It. It runs entirely in the browser, has no dependencies or build step, and keeps all your data on your own device.

## Features

- **Daily diary**: Breakfast, Lunch, Dinner and Snacks. Move between days with ‹ ›.
- **Calories**: Goal − Food = Remaining, with a progress bar.
- **Macros**: protein, carbs and fat in grams against your targets, plus each one's share of your calories.
- **Other nutrients**: fiber (minimum), sugar, saturated fat and sodium (limits).
- **Built-in food database**: ~80 common foods with values per 100 g (approximated from USDA FoodData Central). Each food also shows its **per-gram** calories, e.g. *1 g chicken breast = 1.65 kcal*.
- **Flexible amounts**: log in grams, ounces, or common servings ("1 large egg", "1 cup", "2 tbsp").
- **Custom foods**: type in the values from a nutrition label for one serving and Loom converts them to per-gram values.
- **Goals**: a calorie target, a macro split in % (converted to grams), and nutrient limits.
- **Calorie calculator**: estimates how much you burn each day (Mifflin-St Jeor) and suggests a goal for losing, keeping or gaining weight.
- **Recent foods**, search, category filters, and dark mode.
- **Backup**: export and import your data as JSON.

## Run it

**Easiest:** download **`loom.html`** and double-click it. It's one self-contained file, so nothing else is needed.

`index.html` only works when it sits next to `styles.css` and the `js/` folder (for example, in a full clone of the repo). You can also serve the folder:

```bash
npm start   # python3 -m http.server 8000, then open http://localhost:8000
```

## Build

After you edit `index.html`, `styles.css` or `js/`, regenerate the single-file version:

```bash
npm run build
```

## Test

```bash
npm test
```

## Project layout

| File | Purpose |
| --- | --- |
| `js/foods.js` | Built-in food database (values per 100 g + common servings) |
| `js/nutrition.js` | Pure math: scaling, unit conversion, totals, macro targets, TDEE |
| `js/app.js` | UI rendering, events, localStorage persistence |
| `tests/` | Node unit tests (`node --test`), including sanity checks on the food data |

To add a built-in food, add a row to `ROWS` in `js/foods.js`:
`[id, name, category, kcal, protein, carbs, fat, fiber, sugar, satFat, sodiumMg, [[servingLabel, grams], …]]`, with every value per 100 g.
