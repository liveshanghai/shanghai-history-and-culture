# Shanghai History and Culture

This repository is the open bilingual Markdown source for **Shanghai History and Culture** and the **Le Shanghai** city archive. Narrative content lives in `stories/`, `history/`, `places/`, `culture/`, `guide/` and `memories/`; structured registries in `data/`, media in `media/`, and rights records in `rights/`.

- Main site: https://liveshanghai.com/
- Stories: https://stories.liveshanghai.com/
- History: https://history.liveshanghai.com/
- Places: https://places.liveshanghai.com/
- Culture: https://culture.liveshanghai.com/
- Guide: https://guide.liveshanghai.com/
- Memories: https://memories.liveshanghai.com/

## Content collections

- `stories/` — human-centered narratives.
- `history/` — timelines, events and historical context.
- `places/` — districts, streets, buildings, sites and maps.
- `culture/` — language, food, arts, religion, customs and design.
- `guide/visit/` — practical visitor information.
- `guide/live/` — practical resident information.
- `memories/` — photographs, maps, audio, oral history and personal archives.

## Workflow

1. Copy `TEMPLATE.md`.
2. Choose a unique `id` and `translation_key`.
3. Add sources from `data/sources.json`.
4. Add related place IDs from `data/places.json`.
5. Write the Chinese or English version.
6. Add the paired language version before moving to `review`.
7. Run `npm run content:check`.
8. Run `npm run content:coverage`.
9. Open a Pull Request for editorial review.

## Status rules

- `idea`, `research`, `draft` are not public.
- `review` means the content is ready for human editorial review.
- `published` requires an editorial sign-off and a publication date.
- `archived` content remains traceable but is not presented as current information.

## License

Original text is provided under CC BY-SA 4.0 unless a file states otherwise. Third-party media and sources retain their own rights. See `LICENSE`.
