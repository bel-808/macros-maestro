# What's Cookin

Suggests meals that fit your macros and use what is already in your fridge, so you buy as little as possible. "What's Cookin" is a working title.

The app runs in the browser and makes no AI calls. What people enter stays on their own device, unless they choose to sign in with Google. Then a copy is saved to their account, so their other devices have it too.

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
| Privacy notice details | `LEGAL` in `src/config.ts` |
| Consent wording | `src/screens/Account.tsx`, and `CONSENT_WORDING` in `src/config.ts` |
| "Cooked by our team" labels | `src/data/verified.json` |
| The lowest-cost option | `FEATURES` in `src/config.ts`. It needs prices first. |

A "cooked" label belongs to one exact version of a recipe. Changing its ingredients, amounts, steps or time removes the label automatically.

## How it is built

`src/engine` holds the calculations and knows nothing about screens. `src/screens` holds the screens. `src/state.ts` saves and checks what people enter.

Accounts are optional. `src/sync` keeps a device and its account the same, and loads only when someone signs in. `supabase/schema.sql` holds the database rules: each person can reach only their own row, and nothing is saved before they agree. `supabase/test.sh` proves those rules on a plain Postgres. The answer to the health question never leaves the device. To switch accounts on, follow [docs/sign-in-setup.md](docs/sign-in-setup.md). Without those two settings, the app runs without accounts.

The foods-to-avoid filter runs before any matching and fails closed: food that nobody has checked counts as containing everything.

## Before sharing it publicly

The site asks search engines not to list it. Remove that only when all of these are settled:

- [ ] The name is cleared by a trade mark lawyer.
- [ ] A dietitian has reviewed the calorie limits, matching rules and health question.
- [ ] Allergen data and wording are checked against real packets, and reviewed by a lawyer.
- [ ] The privacy notice and consent wording are reviewed by a lawyer, and `LEGAL` in `src/config.ts` is filled in.
- [ ] The Supabase project is on a paid plan. Free projects have no backups and pause after a quiet week.
- [ ] The recipes have been cooked.
- [ ] Hosting is on a plan that allows commercial use, if the site earns money.

Then remove the `robots` line in `index.html` and `X-Robots-Tag` in `vercel.json`.

## Sources

Nutrition figures come from [USDA FoodData Central](https://fdc.nal.usda.gov/), SR Legacy, which is in the public domain. Each recipe lists the pages it was compared with.
