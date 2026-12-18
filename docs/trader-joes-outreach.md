# Trader Joe's: recipes and outreach

## Why the Trader Joe's recipes are our own

Trader Joe's publishes about 536 recipes at <https://www.traderjoes.com/home/recipes>.
We don't use them. Their site's terms of use, read on 2026-12-13
(<https://www.traderjoes.com/home/terms-of-use>, dated March 23, 2021), say
site material may be used "for personal, informational and shopping purposes
only". They also say you may not "distribute, publish, transmit, modify,
display or create copied works" without written consent. GrocerySelector is
public, so carrying their recipes would be publishing them. Crediting the
source doesn't change that.

US copyright doesn't protect a bare list of ingredients or simple directions
(US Copyright Office, Circular 33). The wording, photos and the collection
itself can be protected, and the site's terms apply on top of copyright either
way.

What we do instead:

- **Original recipes.** `src/data/recipes/traderJoes.ts` has 8 recipes written
  for this project, built around what the store is good at: frozen rice and
  vegetables, jarred sauces, shelf-stable gnocchi, small packs. They were not
  written from Trader Joe's recipes. Before commit they were checked against
  the private recipe scans: no shared names and no shared run of 8 words.
- **Plain item names.** "Frozen jasmine rice", not a Trader Joe's product
  name. This avoids leaning on their trademarks, and their range changes
  often, so plain names keep the swaps simple. A test checks no recipe or
  item names the store.
- **No branding.** A plain white tile, no logo or store colours, and the list
  says the app isn't affiliated with Trader Joe's.
- **A link out.** The start screen links to their recipes page for more
  ideas. Linking copies nothing.

## Asking permission

Trader Joe's has no general contact form or public email address. Its
Contact Us page (<https://www.traderjoes.com/home/contact-us>) offers forms
for store feedback, product feedback, store requests, vendors and media. The
closest fit for a content request is the **Media Request** form:
<https://www.traderjoes.com/home/contact-us/media-requests>.

How the request fits its fields:

| Field | What to put |
| --- | --- |
| Title/Role | Developer, GrocerySelector |
| Name of Media Organization | GrocerySelector (free, non-commercial web app) |
| Focus of Story | A meal planner that builds one shopping list for a week of dinners, including a one-trip Trader Joe's plan |
| Request of Trader Joe's | Permission to show some traderjoes.com recipes in the app, with credit and a "View on Trader Joe's" link on each, no logo or photos, and a clear not-affiliated notice. Linking only, or a no, will be respected. |
| Deadline | None |

## Log

| Date | What happened |
| --- | --- |
| 2026-12-13 | Read the terms of use. Decided to write our own recipes and link to theirs. Drafted the request above. |
| 2026-12-13 | Request sent through the Media Request form. Waiting for a reply. |

Add a row when the request is sent and when any reply comes. If they say yes,
note exactly what they allowed, and keep the reply somewhere private. Their
recipes would then go in a separate file with a source link on each one, and
our own recipes stay.
