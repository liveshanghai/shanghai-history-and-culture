# Editorial review workflow

This workflow keeps machine checks separate from human editorial sign-off.

## 1. Queue

Run `npm run review:queue` to generate:

- `reports/review-queue.json`
- `reports/review-queue.md`

Items enter the queue when their status is `review`. Draft and research items remain separate.

Run `npm run citations:queue` to generate `reports/citation-backlog.json` and `reports/citation-backlog.md`, which list every translation group still missing a specific citation, grouped by priority. Run `npm run citations:test` to check that the citation rule still rejects placeholder locators.

## 2. Reviewer registration

Add a reviewer to `data/reviewers.json`:

```json
{
  "id": "reviewer-id",
  "name": "Reviewer name",
  "role": "Editor",
  "languages": ["zh", "en"],
  "active": true
}
```

Do not register an AI assistant as a human reviewer.

## 3. Review checks

A reviewer checks:

- factual accuracy;
- source traceability;
- Chinese-English consistency;
- media rights;
- privacy and consent;
- practical information verification;
- accessibility and structure.

Record findings in a review issue or Pull Request.

## 4. Sign-off

Only a registered human reviewer may run:

```bash
npm run review:signoff -- --translation-key <key> --reviewer <reviewer-id> --date YYYY-MM-DD --attest-human --notes "..."
```

The command refuses to publish when:

- the reviewer is not registered or active;
- the human attestation flag is missing;
- the bilingual pair is incomplete;
- the content is not in review status;
- sources or rights are missing;
- a source citation lacks a specific title, or its locator is a placeholder rather than a findable pointer;
- every citation is `kind: context` (a page only mentions the name); at least one `kind: evidence` locator is required;
- guide verification dates are missing.

A locator counts as findable when it names a section, heading, paragraph, chapter, page, volume, catalogue or archive number, ISBN/ISSN, or an equivalent anchor on the cited page. Values such as “待补充”, “机构主页”, “see website” or “TBD” are rejected by `npm run check` and by sign-off.

## 5. Machine review

Automated checks may triage content and identify likely issues. They must not create `editorial_signoff`, impersonate a reviewer, or change content to `published`.
