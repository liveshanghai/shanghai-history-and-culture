import { readJson, writeJson } from './lib.mjs';

const events = readJson('data/events.json');
const sources = new Set(readJson('data/sources.json').map((item) => item.id));
const places = new Set(readJson('data/places.json').map((item) => item.id));
const districts = new Set(readJson('data/districts.json').map((item) => item.id));
const errors = [];
const warnings = [];
const ids = new Set();
const required = [
  'id', 'title_zh', 'title_en', 'summary_zh', 'summary_en', 'date', 'date_label_zh',
  'date_label_en', 'precision', 'era', 'district', 'place_ids', 'source_ids', 'claim_type', 'status'
];

for (const [index, event] of events.entries()) {
  const label = event.id || `event-${index}`;
  for (const field of required) {
    if (event[field] === undefined || event[field] === '') {
      errors.push({ id: label, rule: 'required', message: `Missing field: ${field}` });
    }
  }
  if (ids.has(event.id)) errors.push({ id: label, rule: 'unique-id', message: 'Duplicate event id' });
  ids.add(event.id);
  if (event.id && !/^[a-z0-9][a-z0-9-]*$/.test(event.id)) {
    errors.push({ id: label, rule: 'id-format', message: 'Invalid event id' });
  }
  if (event.date !== null && !/^\d{1,4}(-\d{2}(-\d{2})?)?$/.test(event.date || '')) {
    errors.push({ id: label, rule: 'date-format', message: 'Invalid date format' });
  }
  if (!['exact', 'year', 'decade', 'century', 'period', 'unknown'].includes(event.precision)) {
    errors.push({ id: label, rule: 'precision', message: 'Invalid precision' });
  }
  if (!districts.has(event.district)) errors.push({ id: label, rule: 'district', message: `Unknown district: ${event.district}` });
  for (const sourceId of event.source_ids || []) {
    if (!sources.has(sourceId)) errors.push({ id: label, rule: 'source', message: `Unknown source: ${sourceId}` });
  }
  for (const placeId of event.place_ids || []) {
    if (!places.has(placeId)) errors.push({ id: label, rule: 'place', message: `Unknown place: ${placeId}` });
  }
  if (!['fact', 'interpretation', 'disputed', 'legend'].includes(event.claim_type)) {
    errors.push({ id: label, rule: 'claim-type', message: 'Invalid claim type' });
  }
  if (!['review', 'research', 'published', 'archived'].includes(event.status)) {
    errors.push({ id: label, rule: 'status', message: 'Invalid status' });
  }
  if (event.status === 'published' && !event.editorial_signoff?.reviewer) {
    errors.push({ id: label, rule: 'editorial-signoff', message: 'Published event requires editorial signoff' });
  }
  if (event.status === 'research') warnings.push({ id: label, rule: 'research', message: 'Event remains research-grade' });
}

if (events.length < 120) errors.push({ rule: 'p1-target', message: `Expected at least 120 timeline events, found ${events.length}` });

const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    events: events.length,
    errors: errors.length,
    warnings: warnings.length,
    review: events.filter((event) => event.status === 'review').length,
    research: events.filter((event) => event.status === 'research').length
  },
  errors,
  warnings
};

writeJson('reports/events-validation.json', report);
console.log(JSON.stringify(report.summary, null, 2));
if (errors.length) {
  for (const error of errors.slice(0, 30)) console.log(`ERROR ${error.id || error.rule}: ${error.message}`);
  process.exitCode = 1;
}
