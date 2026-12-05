import fs from 'node:fs';
import path from 'node:path';
import { contentRoot, loadContent, writeJson } from './lib.mjs';

const entries = loadContent().filter((entry) => !entry.error);
const groups = new Map();
for (const entry of entries) {
  const key = entry.data.translation_key;
  if (!key) continue;
  const group = groups.get(key) || [];
  group.push(entry);
  groups.set(key, group);
}

const reviewItems = [];
const draftItems = [];
const researchItems = [];
const publishedItems = [];

for (const [key, group] of groups) {
  const statuses = [...new Set(group.map((entry) => entry.data.status))];
  const languages = [...new Set(group.map((entry) => entry.data.language))];
  const first = group[0];
  const item = {
    translation_key: key,
    collection: first.data.collection,
    district: first.data.district,
    title_zh: first.data.title,
    title_en: first.data.title_en,
    languages,
    paired: languages.includes('zh') && languages.includes('en'),
    statuses,
    files: group.map((entry) => path.relative(contentRoot, entry.filePath))
  };
  if (statuses.includes('review')) reviewItems.push(item);
  else if (statuses.includes('draft')) draftItems.push(item);
  else if (statuses.includes('research')) researchItems.push(item);
  else if (statuses.includes('published')) publishedItems.push(item);
}

const summarize = (items) => items.reduce((acc, item) => {
  acc[item.collection] = (acc[item.collection] || 0) + 1;
  return acc;
}, {});

const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    review: reviewItems.length,
    draft: draftItems.length,
    research: researchItems.length,
    published: publishedItems.length,
    reviewByCollection: summarize(reviewItems),
    draftByCollection: summarize(draftItems),
    researchByCollection: summarize(researchItems)
  },
  reviewItems,
  draftItems,
  researchItems,
  publishedItems
};

writeJson('reports/review-queue.json', report);
const md = [
  '# Editorial review queue',
  '',
  `Generated: ${report.generatedAt}`,
  '',
  '## Summary',
  '',
  `- Review: ${reviewItems.length}`,
  `- Draft: ${draftItems.length}`,
  `- Research: ${researchItems.length}`,
  `- Published: ${publishedItems.length}`,
  '',
  '## Review items',
  '',
  ...reviewItems.map((item) => `- \`${item.translation_key}\` — ${item.title_zh} / ${item.title_en} (${item.collection}, ${item.district})`)
];
fs.writeFileSync(path.join(contentRoot, 'reports/review-queue.md'), md.join('\n') + '\n', 'utf8');
console.log(JSON.stringify(report.summary, null, 2));
