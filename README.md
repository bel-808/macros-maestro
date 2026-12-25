# What's Cookin

Suggests meals that fit your macros and use what is already in your fridge, so you buy as little as possible. "What's Cookin" is a working title.

Everything runs in the browser. There are no accounts, no server and no AI calls. What people enter stays on their own device.

## Run it

You need Node 22 or newer.

```sh
npm install
npm run dev     # open the address it prints
npm test        # calculations, foods-to-avoid filter, recipe data
npm run build   # type check and production build in dist/
```

## Change something

| To change | Edit |
| --- | --- |
| The name people see | `VITE_APP_NAME` in `.env` |
| Colours and typefaces | The top of `src/theme.css` |
| Recipes | `src/data/recipes.json`, then `npm test` |
| Nutrition and allergens | `src/data/ingredients.json` |
| Matching rules and calorie limits | `src/engine/rules.ts` |
| Photos | `src/photos/`, named as in [docs/photo-prompts.md](docs/photo-prompts.md) |
| "Cooked by our team" labels | `src/data/verified.json` |
| The lowest-cost option | `FEATURES` in `src/config.ts`. It needs prices first. |

A "cooked" label belongs to one exact version of a recipe. Changing its ingredients, amounts, steps or time removes the label automatically.

## How it is built

`src/engine` holds the calculations and knows nothing about screens. `src/screens` holds the screens. `src/state.ts` saves and checks what people enter.

The foods-to-avoid filter runs before any matching and fails closed: food that nobody has checked counts as containing everything.

## Before sharing it publicly

The site asks search engines not to list it. Remove that only when all of these are settled:

- [ ] The name is cleared by a trade mark lawyer.
- [ ] A dietitian has reviewed the calorie limits, matching rules and health question.
- [ ] Allergen data and wording are checked against real packets, and reviewed by a lawyer.
- [ ] The recipes have been cooked.
- [ ] Hosting is on a plan that allows commercial use, if the site earns money.

Then remove the `robots` line in `index.html` and `X-Robots-Tag` in `vercel.json`.

## Sources

Nutrition figures come from [USDA FoodData Central](https://fdc.nal.usda.gov/), SR Legacy, which is in the public domain. Each recipe lists the pages it was compared with.
