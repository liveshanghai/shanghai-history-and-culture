import fs from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'yaml';
import { contentRoot, isLocatableLocator, loadContent, readJson, sourceCitationGaps } from './lib.mjs';

const args = process.argv.slice(2);
const getArg = (name) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
};
const translationKey = getArg('translation-key');
const reviewer = getArg('reviewer');
const date = getArg('date');
const notes = getArg('notes') || '';
const humanAttestation = args.includes('--attest-human');
const aiAttestation = args.includes('--attest-ai');

function refuse(message) {
  console.error(`Sign-off refused: ${message}`);
  process.exit(1);
}

if (!translationKey || !reviewer || !date || (!humanAttestation && !aiAttestation)) {
  console.error('Usage: node scripts/signoff-content.mjs --translation-key <key> --reviewer <id> --date YYYY-MM-DD (--attest-human | --attest-ai) [--notes "..."]');
  process.exit(2);
}
if (humanAttestation && aiAttestation) refuse('Choose exactly one attestation: human or ai');
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) refuse('Date must use YYYY-MM-DD');
const reviewers = readJson('data/reviewers.json');
if (!reviewers.some((item) => item.id === reviewer && item.active)) {
  refuse(`Reviewer is not registered or active: ${reviewer}`);
}
const reviewerRecord = reviewers.find((item) => item.id === reviewer);
if (aiAttestation && reviewerRecord.role !== 'ai') refuse('AI attestation requires an AI reviewer record');
if (humanAttestation && reviewerRecord.role === 'ai') refuse('An AI reviewer cannot be recorded as human attestation');

const entries = loadContent().filter((entry) => entry.data.translation_key === translationKey);
const languages = new Set(entries.map((entry) => entry.data.language));
if (entries.length !== 2 || !languages.has('zh') || !languages.has('en')) {
  refuse('Exactly one Chinese and one English file are required');
}
for (const entry of entries) {
  if (entry.data.status !== 'review') refuse(`Content is not in review status: ${entry.filePath}`);
  if (!entry.data.sources?.length) refuse(`Missing sources: ${entry.filePath}`);
  const citationGaps = sourceCitationGaps(entry.data);
  if (citationGaps.length) {
    refuse(`Missing specific source citation (title plus a findable locator) for: ${citationGaps.join(', ')} — ${entry.filePath}`);
  }
  for (const detail of entry.data.source_details || []) {
    if (!isLocatableLocator(detail.locator)) {
      refuse(`Source locator is not a real pointer for ${detail.source_id}: ${entry.filePath}`);
    }
  }
  if (!(entry.data.source_details || []).some((detail) => detail.kind !== 'context')) {
    refuse(`All citations are context-only page mentions; at least one evidence-level locator is required: ${entry.filePath}`);
  }
  if (entry.data.language === 'en' && (/\p{Script=Han}/u.test(entry.data.title || '') || /\p{Script=Han}/u.test(entry.data.summary || ''))) {
    refuse(`English title and summary must be English: ${entry.filePath}`);
  }
  if (!entry.data.rights?.text || !entry.data.rights?.media) refuse(`Missing rights: ${entry.filePath}`);
  if (entry.data.collection === 'guide' && (!entry.data.verified_at || !entry.data.review_after)) {
    refuse(`Guide content requires verified_at and review_after: ${entry.filePath}`);
  }
}

for (const entry of entries) {
  const raw = fs.readFileSync(entry.filePath, 'utf8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) refuse(`Missing frontmatter: ${entry.filePath}`);
  const data = parse(match[1]);
  data.status = 'published';
  data.published_at = data.published_at || date;
  data.updated_at = date;
  data.editorial_signoff = {
    reviewer,
    date,
    notes: aiAttestation ? `AI 审校；非人类审阅。${notes ? ` ${notes}` : ''}` : notes,
    attestation: aiAttestation ? 'ai' : 'human'
  };
  const next = `---\n${stringify(data, { lineWidth: 0 }).replace(/^(\s*(?:-\s+|[^\s:][^\n]*?:\s+)?)(\d{4}-\d{2}-\d{2})(\s*)$/gm, '$1"$2"$3')}---\n\n${match[2].trim()}\n`;
  const written = parse(next.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
  if (typeof written.updated_at !== 'string' || typeof written.published_at !== 'string') {
    refuse(`refusing to write ${entry.filePath}: dates must serialize as quoted strings`);
  }
  fs.writeFileSync(entry.filePath, next, 'utf8');
  console.log(`Published: ${path.relative(contentRoot, entry.filePath)}`);
}
