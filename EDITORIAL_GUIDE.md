# Le Shanghai Editorial Guide

## Editorial purpose

Le Shanghai explains how Shanghai became Shanghai and helps readers find that history in the city today. Every article should connect the past with the present and should be understandable to both local and overseas readers.

## Source rules

1. Important factual claims need traceable sources.
2. Use the source registry in `data/sources.json`.
3. Prefer archives, museum collections, academic research and local gazetteers.
4. Personal memories and oral histories must be labeled as such.
5. Legends and disputed claims must not be presented as settled facts.
6. AI-generated summaries are research aids, not sources.
7. Before publication, every `sources` ID needs a matching `source_details` entry with a specific title and a findable locator: a section, heading, paragraph, chapter, page, volume, catalogue or archive number, ISBN/ISSN, or an equivalent anchor on the cited page. An institution homepage alone is not a complete citation, and placeholders such as “待补充”, “机构主页”, “see website” or “TBD” are rejected by the automated checks.

## Claim labels

Use `claim_types` in frontmatter:

- `fact` — supported by evidence.
- `interpretation` — a scholarly or editorial interpretation.
- `disputed` — sources disagree.
- `editorial` — the site’s own framing or recommendation.
- `legend` — traditional or popular narrative.
- `memory` — personal recollection or oral history.
- `contemporary` — current practical information.

## Dates and places

- Do not invent precision.
- Use approximate language when only a broad period is known.
- Historical places need a modern reference point.
- Coordinates must be marked approximate when they are not survey-grade.

## Rights and privacy

- Text and media rights are separate.
- A public website does not make an image public domain.
- Oral histories require informed consent.
- Personal memories must not expose private information without permission.

## Publishing gate

Content may move to `published` only when:

- sources are complete;
- facts have been checked;
- the paired language is complete;
- media rights are clear;
- a human editor has signed off;
- practical information has a verification date.

Machine review must be recorded as machine review and must not be used as a substitute for human editorial sign-off.
