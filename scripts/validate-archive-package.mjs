import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { readJson } from './lib.mjs';

const args = process.argv.slice(2);
const index = args.indexOf('--path');
const packagePath = index >= 0 ? args[index + 1] : undefined;
if (!packagePath) {
  console.error('Usage: npm run content:archive-check -- --path <archive-package-directory>');
  process.exit(2);
}
const metadataPath = path.join(packagePath, 'metadata.json');
if (!fs.existsSync(metadataPath)) throw new Error('Missing metadata.json');
const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
const rights = readJson('rights/media-rights.json');
const consents = readJson('rights/oral-history-consents.json');
const errors = [];
const required = ['id', 'title_zh', 'title_en', 'summary_zh', 'summary_en', 'created_at', 'contributor_alias', 'media', 'rights_id', 'checksums', 'status'];
for (const field of required) {
  if (metadata[field] === undefined || metadata[field] === '') errors.push(`Missing field: ${field}`);
}
const right = rights.find((item) => item.id === metadata.rights_id);
if (!right) errors.push(`Unknown rights_id: ${metadata.rights_id}`);
else if (!['public-domain', 'cc-by', 'cc-by-sa'].includes(right.rights_status)) errors.push('Media rights are not cleared');
if (metadata.consent_id) {
  const consent = consents.find((item) => item.id === metadata.consent_id);
  if (!consent) errors.push(`Unknown consent_id: ${metadata.consent_id}`);
  else if (consent.status !== 'granted') errors.push('Oral history consent is not granted');
}
for (const file of metadata.media || []) {
  const fullPath = path.join(packagePath, file);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing media file: ${file}`);
    continue;
  }
  const expected = metadata.checksums?.[file];
  if (!expected) {
    errors.push(`Missing checksum: ${file}`);
    continue;
  }
  const actual = crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');
  if (actual !== expected) errors.push(`Checksum mismatch: ${file}`);
}
if (!['research', 'review', 'published', 'archived'].includes(metadata.status)) errors.push('Invalid status');
if (metadata.status === 'published' && errors.length) errors.push('Published package has blocking errors');
console.log(JSON.stringify({package: metadata.id, errors}, null, 2));
if (errors.length) process.exitCode = 1;
