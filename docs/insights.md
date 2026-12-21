# Notes cards (folder `src/content/insights/`)

Short cards (thesis + 3 takeaways) that point to full articles on lmanchu.github.io. Site content, **All rights reserved**; not part of `data/v1` (CC BY 4.0). Never copy source text here.

- One JSON file per card per locale: `src/content/insights/<locale>/<slug>.json`, `<locale>` is `en` or `zh-tw`, the file name is `<slug>.json`.
- A card page pairs across locales by slug. hreflang is emitted only where both locales have the card. A locale gets the list page and the nav link once it has one card.
- The schema is `src/lib/insights.ts` (Zod). The same schema feeds the Astro content collection in `src/content.config.ts`, and an invalid card fails the build with the file name.
- The URL section is the constant `INSIGHTS_SECTION = 'notes'` in `src/lib/insights.ts`, so the routes are `/<locale>/notes/` and `/<locale>/notes/<slug>/`. The English label is "Notes", the Chinese label 觀點. The content folder keeps its internal name `insights`.

Exact format:

```json
{
  "slug": "who-holds-your-context",
  "locale": "en",
  "title": "Who Holds Your Context",
  "thesis": "The model is a commodity and it gets swapped. The record an agent builds about you is what to keep.",
  "takeaways": [
    "First takeaway.",
    "Second takeaway.",
    "Third takeaway."
  ],
  "source_url": "https://lmanchu.github.io/writing/who-holds-your-context/",
  "source_title": "Who Holds Your Context",
  "source_published": "2026-09-19",
  "updated": "2026-12-21"
}
```

Rules enforced by the schema: no other fields; `slug` lowercase letters, digits and `-`; `thesis` is 1 to 2 sentences (max 400 characters); `takeaways` is exactly 3 non-empty strings; `source_url` starts with `https://lmanchu.github.io/`; dates are real `YYYY-MM-DD` dates.
