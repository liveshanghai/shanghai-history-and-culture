# Contributing to Le Shanghai

Thank you for helping build an open, reliable and bilingual city archive.

## Before you start

- Read `EDITORIAL_GUIDE.md` and `TRANSLATION_GUIDE.md`.
- Choose a topic from the coverage report or propose a new one with an issue.
- Do not upload photographs, recordings or documents unless you have the right to publish them.
- Do not include private addresses, phone numbers, medical information or other sensitive personal data.

## Content requirements

- Use the frontmatter template in `TEMPLATE.md`.
- Use stable lowercase IDs.
- Add at least one registered source.
- Add `source_details` with a specific title and locator for every registered source; an institution homepage alone is not enough for publication.
- Check `reports/citation-backlog.md` to find high-priority source gaps.
- Separate facts, interpretations, disputes, legends and personal memories.
- Add the matching Chinese or English version before requesting review.
- Run `npm run content:check` and fix all errors.

## Pull Request checklist

- [ ] The ID and translation key are unique.
- [ ] Sources are registered and traceable.
- [ ] Related places and entities use existing IDs.
- [ ] Media rights are declared.
- [ ] The paired language version is included or its status is clearly marked.
- [ ] The article contains no private or unlicensed material.
- [ ] Automated checks pass.

## Corrections

Open an issue with the content ID, the disputed sentence, the proposed correction and a source. Serious factual or rights issues should be labeled `urgent`.

The website’s `/contribute` and `/en/contribute` pages provide a local Markdown generator for corrections and bilingual drafts. It does not upload form data; copy or download the generated package and attach it to the public repository’s Issue or Pull Request when available.
