# 🍽️ Grocery Selector

Plan the week's dinners so they share ingredients, and get one grocery list for all of them. Mexican and Asian weeks come from a built-in cookbook with no download; for any cuisine, an AI model can write new meals right in your browser.

## 🚀 Live Demo

**[Try it now!](https://daniel085.github.io/GrocerySelector/)**

## Features

- **Your week, your numbers**: 2 to 7 dinners, for 1 to 8 people, with amounts scaled to match
- **Mix cuisines**: pick more than one and the dinners are spread across them
- **Busy nights and things to leave out**: ask for dinners of 30 minutes or less, and leave out meat, pork, fish, dairy or nuts (read from our ingredient lists, not product labels)
- **A list in two steps**: tick what's already at home so it comes off the list, then shop from a checklist in store-section order
- **A week that bends**: dinners aren't pinned to days; mark one cooked or skipped, and a skipped dinner says what to freeze or use up today
- **When you get home**: how to split and freeze the big packs
- **One-trip store plans** for Costco and Trader Joe's: dinners from one short list, with swaps for items that may be missing. The recipes are our own; see [docs/trader-joes-outreach.md](docs/trader-joes-outreach.md) for why
- **Cookbook plans, no download**: 16 recipes (8 Mexican, 8 Asian) chosen to share ingredients across the week, with make-once mixes
- **Optional in-browser AI**: WebLLM writes the week's dinners for any of six cuisines; no backend, no API keys
- **One grocery list**: amounts are added up across the week ("2 + 1 + 2 cups rice" becomes 5 cups)
- **Copy for shopping**: one line per item, like "2 lb ground beef", ready to paste into Walmart.com's search or a notes app
- **Your plan is kept**: the last plan is saved in this browser, so a reload doesn't lose it

## How It Works

1. **Say where you're shopping**: Costco or Trader Joe's for a one-trip plan, or any supermarket to choose a cuisine (Italian, Mexican, Asian, Mediterranean, American or Indian)
2. **Plan the week**:
   - Mexican or Asian: "Plan 5 dinners" works straight away
   - Any cuisine: load the AI once, then "Write 5 new dinners"
3. **Shop**: copy the grocery list

## The AI model

The AI runs on your device through WebGPU. It needs Chrome or Edge 113+, or Safari 18+. There is no CPU fallback: without WebGPU, the cookbook still works.

| Device | Model | One-time download | Graphics memory |
|---|---|---|---|
| Computer | Phi-3-mini (3.8B) | about 2.2 GB | about 3.7 GB |
| iPhone 15 Pro or newer, iPad | SmolLM2-360M | about 210 MB | about 380 MB |

Older iPhones can't run either model, so they get cookbook plans only. The model files are pinned to exact versions on Hugging Face and GitHub (`src/utils/deviceDetection.ts`), and are the only thing the app downloads from another site. Generation usually takes 10 to 60 seconds on a computer and longer on a phone (an estimate, not a measurement).

## Tech Stack

- **React 19 + TypeScript**, built with **Vite**
- **Tailwind CSS v4**, with the design tokens in `src/index.css`
- **WebLLM** for in-browser inference, loaded only when you turn on the AI
- **Vitest** for tests

## Getting Started

```bash
npm install
npm run dev      # development server
npm test         # parser, cookbook and device-detection tests
npm run lint
npm run build    # production build
```

Add `?debug` to the URL to show an on-screen console, for debugging on a phone.

## Deployment

Pushing to `main` deploys to GitHub Pages through GitHub Actions (`.github/workflows/deploy.yml`).

## Project Structure

```
src/
├── App.tsx                   # Page layout: picks which sections to show
├── components/               # StorePicker, ThemePicker, MealPlanView, GroceryChecklist, AI sheet, ...
├── hooks/
│   ├── useWebLLM.ts          # Loads the model on demand, generates text
│   ├── useMealPlan.ts        # The current plan: generate, cookbook, save, start over
│   └── useConsoleCapture.ts  # The ?debug console
├── data/recipes/             # The cookbook and its week picker
├── utils/
│   ├── mealParser.ts         # Reads the AI's reply, builds the grocery list
│   ├── prompts.ts            # The meal-plan prompt
│   └── deviceDetection.ts    # Which model this device can run
└── index.css                 # Design tokens and shared styles
```

## Limitations

- Small models sometimes return an incomplete plan; the app asks you to try again rather than show a partial week
- No direct Walmart integration: paste items into its search one at a time
- Cookbook recipes are marked "untested" until someone has cooked them

## Future Enhancements

- [ ] Cookbook recipes for the other four cuisines
- [ ] Browser extension for Walmart auto-fill
- [ ] User preferences (dietary restrictions, serving sizes)
- [ ] Share meal plans
- [ ] Recipe images (removed for now: see TODO.md)

## Privacy

Everything runs in your browser. Your plans are saved only in this browser's local storage, and nothing you plan is sent anywhere. The only network requests are the app itself and, if you load it, the AI model.

On an iPhone, iPad or Mac, the in-store list has an **Add to Reminders** button. It hands the items still to buy to a shortcut you make in Apple's Shortcuts app, on the same device. From there it's up to the shortcut: the suggested one adds each item to a Reminders list, which syncs through iCloud if you use it.

## License

MIT
