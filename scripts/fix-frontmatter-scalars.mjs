import fs from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'yaml';
import { contentRoot, collections, walkMarkdown } from './lib.mjs';

const dateKeys = new Set(['published_at', 'updated_at', 'review_after', 'verified_at']);
const files = collections.flatMap((collection) => walkMarkdown(path.join(contentRoot, collection)));
const changed = [];
const errors = [];

for (const filePath of files) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) continue;
  try {
    const data = parse(match[1]);
    let count = 0;
    for (const key of dateKeys) {
      if (data[key] instanceof Date) {
        data[key] = data[key].toISOString().slice(0, 10);
        count += 1;
      }
    }
    if (!count) continue;
    const next = `---\n${stringify(data, { defaultStringType: 'QUOTE_DOUBLE' })}---\n\n${match[2].trim()}\n`;
    fs.writeFileSync(filePath, next, 'utf8');
    changed.push({ file: path.relative(contentRoot, filePath), fields: count });
  } catch (error) {
    errors.push({ file: path.relative(contentRoot, filePath), message: error.message });
  }
}

console.log(JSON.stringify({ changedFiles: changed.length, changed, errors }, null, 2));
if (errors.length) process.exitCode = 1;
