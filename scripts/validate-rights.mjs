import { readJson, writeJson } from './lib.mjs';

const mediaRights = readJson('rights/media-rights.json');
const consents = readJson('rights/oral-history-consents.json');
const errors = [];
const warnings = [];
const mediaIds = new Set();
const consentIds = new Set();
const requiredMedia = [
  'id', 'title_zh', 'title_en', 'media_type', 'creator', 'institution', 'rights_status',
  'license', 'permission_reference', 'allowed_uses', 'attribution_zh', 'attribution_en',
  'reviewed_by', 'reviewed_at'
];
const requiredConsent = [
  'id', 'project_id', 'participant_alias', 'consent_type', 'granted_at', 'scope',
  'territories', 'term', 'withdrawal_contact', 'signed_reference', 'status', 'reviewer', 'reviewed_at'
];

for (const [index, item] of mediaRights.entries()) {
  const label = item.id || `media-${index}`;
  for (const field of requiredMedia) {
    if (item[field] === undefined || item[field] === '') errors.push({ id: label, rule: 'required', message: `Missing field: ${field}` });
  }
  if (mediaIds.has(item.id)) errors.push({ id: label, rule: 'unique-id', message: 'Duplicate media rights id' });
  mediaIds.add(item.id);
  if (!['photo', 'map', 'audio', 'video', 'document', 'object'].includes(item.media_type)) errors.push({ id: label, rule: 'media-type', message: 'Invalid media type' });
  if (!['public-domain', 'cc0', 'cc-by', 'cc-by-sa', 'project-generated', 'permission-pending', 'unknown', 'restricted'].includes(item.rights_status)) errors.push({ id: label, rule: 'rights-status', message: 'Invalid rights status' });
  if (['public-domain', 'cc0', 'cc-by', 'cc-by-sa', 'project-generated'].includes(item.rights_status) && (!Array.isArray(item.allowed_uses) || item.allowed_uses.length === 0)) errors.push({ id: label, rule: 'allowed-uses', message: 'Cleared media requires at least one allowed use' });
  if (['permission-pending', 'unknown', 'restricted'].includes(item.rights_status)) warnings.push({ id: label, rule: 'not-cleared', message: 'Media is not cleared for publication' });
  if (item.rights_status === 'public-domain' && (!item.license || !item.permission_reference)) errors.push({ id: label, rule: 'public-domain-basis', message: 'Public-domain status requires a documented basis' });
  if (item.rights_status === 'project-generated' && (!item.license || !item.permission_reference)) errors.push({ id: label, rule: 'generated-basis', message: 'Project-generated status requires a generation record and licence note' });
}

for (const [index, item] of consents.entries()) {
  const label = item.id || `consent-${index}`;
  for (const field of requiredConsent) {
    if (item[field] === undefined || item[field] === '') errors.push({ id: label, rule: 'required', message: `Missing field: ${field}` });
  }
  if (consentIds.has(item.id)) errors.push({ id: label, rule: 'unique-id', message: 'Duplicate consent id' });
  consentIds.add(item.id);
  if (!['interview', 'recording', 'transcript', 'photo', 'publication'].includes(item.consent_type)) errors.push({ id: label, rule: 'consent-type', message: 'Invalid consent type' });
  if (!['granted', 'pending', 'withdrawn'].includes(item.status)) errors.push({ id: label, rule: 'status', message: 'Invalid consent status' });
  if (item.status !== 'granted') warnings.push({ id: label, rule: 'not-granted', message: 'Consent is not granted for publication' });
  if (/@|\d{7,}/.test(item.participant_alias || '')) errors.push({ id: label, rule: 'privacy', message: 'Participant alias must not contain contact details' });
}

const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    mediaRights: mediaRights.length,
    consents: consents.length,
    errors: errors.length,
    warnings: warnings.length,
    mediaCleared: mediaRights.filter((item) => ['public-domain', 'cc0', 'cc-by', 'cc-by-sa', 'project-generated'].includes(item.rights_status)).length,
    consentsGranted: consents.filter((item) => item.status === 'granted').length
  },
  errors,
  warnings
};

writeJson('reports/rights-validation.json', report);
console.log(JSON.stringify(report.summary, null, 2));
if (errors.length) {
  for (const error of errors.slice(0, 30)) console.log(`ERROR ${error.id || error.rule}: ${error.message}`);
  process.exitCode = 1;
}
