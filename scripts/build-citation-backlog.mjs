import fs from 'node:fs';
import path from 'node:path';
import { contentRoot, loadContent, readJson, sourceCitationGaps, writeJson } from './lib.mjs';

const entries = loadContent().filter((entry) => !entry.error);
const sources = new Map(readJson('data/sources.json').map((source) => [source.id, source]));
const groups = new Map();
const priorityOrder = ['P0', 'P1', 'P2', 'P3'];

for (const entry of entries) {
  const missing = sourceCitationGaps(entry.data);
  if (!missing.length) continue;
  const key = entry.data.translation_key;
  const group = groups.get(key) || {
    translation_key: key,
    collection: entry.data.collection,
    priority: entry.data.priority,
    status: entry.data.status,
    district: entry.data.district,
    languages: [],
    files: [],
    missing_source_ids: []
  };
  group.languages.push(entry.data.language);
  group.files.push(path.relative(contentRoot, entry.filePath).split(path.sep).join('/'));
  group.missing_source_ids = [...new Set([...group.missing_source_ids, ...missing])];
  groups.set(key, group);
}

const items = [...groups.values()].sort((a, b) =>
  priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority) ||
  a.collection.localeCompare(b.collection) ||
  a.translation_key.localeCompare(b.translation_key)
);
const byCollection = {};
const byPriority = {};
for (const item of items) {
  byCollection[item.collection] = (byCollection[item.collection] || 0) + 1;
  byPriority[item.priority] = (byPriority[item.priority] || 0) + 1;
}
const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    incompleteTranslationGroups: items.length,
    incompleteFiles: items.reduce((sum, item) => sum + item.files.length, 0),
    byCollection,
    byPriority
  },
  items
};
writeJson('reports/citation-backlog.json', report);

const lines = [
  '# Citation backlog',
  '',
  `Generated: ${report.generatedAt}`,
  '',
  'Every item needs a specific title and locator for each listed source before publication. Institution homepages alone do not satisfy the gate.',
  '',
  '## Summary',
  '',
  `- Incomplete translation groups: ${items.length}`,
  `- Incomplete files: ${report.summary.incompleteFiles}`,
  ...priorityOrder.filter((priority) => byPriority[priority]).map((priority) => `- ${priority}: ${byPriority[priority]} groups`),
  ''
];
for (const priority of priorityOrder) {
  const section = items.filter((item) => item.priority === priority);
  if (!section.length) continue;
  lines.push(`## ${priority}`, '');
  for (const item of section) {
    const missing = item.missing_source_ids.map((sourceId) => {
      const source = sources.get(sourceId);
      return `\`${sourceId}\`${source ? ` — ${source.title_zh} / ${source.title_en}` : ''}`;
    }).join('; ');
    lines.push(`- \`${item.translation_key}\` — ${item.collection}, ${item.district}, ${item.languages.join('/')} — ${missing}`);
  }
  lines.push('');
}
fs.writeFileSync(path.join(contentRoot, 'reports/citation-backlog.md'), lines.join('\n'), 'utf8');
console.log(JSON.stringify(report.summary, null, 2));
console.log(`Report: reports/citation-backlog.md`);
