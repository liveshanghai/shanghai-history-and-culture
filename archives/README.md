# Archive packages

Long-term photographs, maps, audio, video and documents should enter the archive as a package rather than as unexplained files.

## Package structure

```text
archive-package/
├─ metadata.json
├─ media/
│  ├─ item-01.jpg
│  └─ item-02.tif
└─ README.md
```

## metadata.json

```json
{
  "id": "example-archive-package",
  "title_zh": "中文标题",
  "title_en": "English title",
  "summary_zh": "中文摘要",
  "summary_en": "English summary",
  "created_at": "2026-11-25",
  "contributor_alias": "contributor-alias",
  "media": ["media/item-01.jpg"],
  "rights_id": "registered-media-right-id",
  "consent_id": null,
  "checksums": {
    "media/item-01.jpg": "sha256-checksum"
  },
  "status": "research"
}
```

Run `npm run content:archive-check -- --path <archive-package-directory>` before accepting a package.
