import { readJson, writeJson } from './lib.mjs';

const maps = readJson('data/maps.json');
const sources = new Set(readJson('data/sources.json').map((item) => item.id));
const places = new Set(readJson('data/places.json').map((item) => item.id));
const districts = new Set(readJson('data/districts.json').map((item) => item.id));
const errors = [];
const warnings = [];
const ids = new Set();
const required = [
  'id', 'title_zh', 'title_en', 'summary_zh', 'summary_en', 'period_zh', 'period_en',
  'era', 'district', 'place_ids', 'source_ids', 'map_type', 'institution_zh', 'institution_en',
  'catalog_number', 'rights_status', 'uncertainty_zh', 'uncertainty_en', 'status'
];

for (const [index, map] of maps.entries()) {
  const label = map.id || `map-${index}`;
  for (const field of required) {
    if (map[field] === undefined || map[field] === '') {
      errors.push({ id: label, rule: 'required', message: `Missing field: ${field}` });
    }
  }
  if (ids.has(map.id)) errors.push({ id: label, rule: 'unique-id', message: 'Duplicate map id' });
  ids.add(map.id);
  if (map.id && !/^[a-z0-9][a-z0-9-]*$/.test(map.id)) errors.push({ id: label, rule: 'id-format', message: 'Invalid map id' });
  if (!districts.has(map.district)) errors.push({ id: label, rule: 'district', message: `Unknown district: ${map.district}` });
  for (const sourceId of map.source_ids || []) {
    if (!sources.has(sourceId)) errors.push({ id: label, rule: 'source', message: `Unknown source: ${sourceId}` });
  }
  for (const placeId of map.place_ids || []) {
    if (!places.has(placeId)) errors.push({ id: label, rule: 'place', message: `Unknown place: ${placeId}` });
  }
  if (!['original', 'redraw', 'reconstruction', 'schematic'].includes(map.map_type)) {
    errors.push({ id: label, rule: 'map-type', message: 'Invalid map type' });
  }
  if (!['public-domain', 'permission-pending', 'unknown'].includes(map.rights_status)) {
    errors.push({ id: label, rule: 'rights', message: 'Invalid rights status' });
  }
  if (!['review', 'research', 'published', 'archived'].includes(map.status)) {
    errors.push({ id: label, rule: 'status', message: 'Invalid status' });
  }
  if (map.rights_status !== 'public-domain') {
    warnings.push({ id: label, rule: 'rights-pending', message: 'Map image is not cleared for publication' });
  }
  if (map.status === 'research') warnings.push({ id: label, rule: 'research', message: 'Map record remains research-grade' });
}

if (maps.length < 30) errors.push({ rule: 'p2-target', message: `Expected at least 30 map records, found ${maps.length}` });

const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    maps: maps.length,
    errors: errors.length,
    warnings: warnings.length,
    review: maps.filter((map) => map.status === 'review').length,
    research: maps.filter((map) => map.status === 'research').length,
    rightsCleared: maps.filter((map) => map.rights_status === 'public-domain').length
  },
  errors,
  warnings
};

writeJson('reports/maps-validation.json', report);
console.log(JSON.stringify(report.summary, null, 2));
if (errors.length) {
  for (const error of errors.slice(0, 30)) console.log(`ERROR ${error.id || error.rule}: ${error.message}`);
  process.exitCode = 1;
}
