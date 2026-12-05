import path from 'node:path';
import { contentRoot, isLocatableLocator, loadContent, loadRegistries, sourceCitationGaps, writeJson } from './lib.mjs';

const entries = loadContent();
const registries = loadRegistries();
const errors = [];
const warnings = [];
const required = [
  'id', 'translation_key', 'collection', 'title', 'title_en', 'summary', 'summary_en',
  'language', 'status', 'priority', 'updated_at', 'district', 'era', 'tags', 'sources', 'rights'
];
const structureRules = {
  stories: [
    { name: 'then', pattern: /^##\s+(Then|过去|当时)/im },
    { name: 'turning-point', pattern: /^##\s+(Turning Point|变化|转折)/im },
    { name: 'now', pattern: /^##\s+(Now|今天)/im },
    { name: 'see-it', pattern: /^##\s+(See It|今天|去哪里|可以去看)/im },
    { name: 'sources', pattern: /史料说明|Sources?|source notes/i }
  ],
  places: [
    { name: 'history', pattern: /历史|History|Historical/i },
    { name: 'today', pattern: /今天|Today|Contemporary|present-day|Past and present|Then and now|当代/i },
    { name: 'sources', pattern: /史料|来源|出处|资料|研究边界|Sources?|Research notes|Further reading/i }
  ],
  culture: [
    { name: 'origins', pattern: /起源|历史形成|Historical formation|Origins?/i },
    { name: 'today', pattern: /今天|Today|Contemporary|present-day|Past and present|Then and now|当代/i },
    { name: 'sources', pattern: /史料说明|Sources?|source notes/i }
  ],
  guide: [
    { name: 'route', pattern: /路线|Route/i },
    { name: 'verification', pattern: /(核实|确认|verify|confirm)/i },
    { name: 'accessibility', pattern: /(无障碍|accessibility)/i },
    { name: 'sources', pattern: /(史料|Sources?|Historical context)/i }
  ],
  memories: [
    { name: 'rights', pattern: /(授权|权利|rights|consent)/i },
    { name: 'provenance', pattern: /(来源|出处|provenance|source)/i }
  ],
  history: [
    { name: 'sources', pattern: /史料|来源|出处|资料|研究边界|Sources?|source notes|Research notes/i }
  ]
};
const ids = new Map();
const translationLanguages = new Map();
const translationGroups = new Map();
const missingSourceDetails = [];
const contextOnlySources = [];
const untranslatedEnglishMetadata = [];
const hanScript = /\p{Script=Han}/u;

for (const entry of entries) {
  const relative = path.relative(contentRoot, entry.filePath);
  const { data } = entry;

  if (entry.error) {
    errors.push({ file: relative, rule: 'frontmatter', message: entry.error });
    continue;
  }

  for (const field of required) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      errors.push({ file: relative, rule: 'required', message: `Missing field: ${field}` });
    }
  }

  if (data.id && ids.has(data.id)) {
    errors.push({ file: relative, rule: 'unique-id', message: `Duplicate id: ${data.id}` });
  } else if (data.id) {
    ids.set(data.id, relative);
  }

  if (data.collection && data.collection !== entry.collection) {
    errors.push({ file: relative, rule: 'collection-path', message: `Collection ${data.collection} does not match directory ${entry.collection}` });
  }

  if (data.id && !/^[a-z0-9][a-z0-9-]*$/.test(data.id)) {
    errors.push({ file: relative, rule: 'id-format', message: `Invalid id: ${data.id}` });
  }

  if (typeof data.updated_at !== 'string') {
    errors.push({ file: relative, rule: 'date-type', message: 'updated_at must be a quoted YYYY-MM-DD string' });
  }

  // Astro parses frontmatter with js-yaml, which turns bare ISO dates into Date objects and fails the schema.
  for (const line of entry.raw.split(/\r?\n/, 60)) {
    const match = line.match(/^(published_at|updated_at|review_after|verified_at):\s*(\d{4}-\d{2}-\d{2})\s*$/);
    if (match) errors.push({ file: relative, rule: 'date-quoting', message: `${match[1]} must be quoted, otherwise it parses as a Date` });
  }

  if (!registries.taxonomy.languages.includes(data.language)) {
    errors.push({ file: relative, rule: 'language', message: `Invalid language: ${data.language}` });
  }

  if (!registries.taxonomy.statuses.includes(data.status)) {
    errors.push({ file: relative, rule: 'status', message: `Invalid status: ${data.status}` });
  }

  if (!registries.taxonomy.priorities.includes(data.priority)) {
    errors.push({ file: relative, rule: 'priority', message: `Invalid priority: ${data.priority}` });
  }

  if (!registries.districts.has(data.district)) {
    errors.push({ file: relative, rule: 'district', message: `Unknown district: ${data.district}` });
  }

  for (const sourceId of data.sources || []) {
    if (!registries.sources.has(sourceId)) {
      errors.push({ file: relative, rule: 'source', message: `Unknown source: ${sourceId}` });
    }
  }

  if (data.source_details !== undefined && !Array.isArray(data.source_details)) {
    errors.push({ file: relative, rule: 'source-detail', message: 'source_details must be an array' });
  }
  for (const detail of (Array.isArray(data.source_details) ? data.source_details : [])) {
    if (!registries.sources.has(detail?.source_id)) {
      errors.push({ file: relative, rule: 'source-detail', message: `Unknown source_id: ${detail?.source_id}` });
    }
    if (!String(detail?.title || '').trim()) {
      errors.push({ file: relative, rule: 'source-detail', message: 'Source details require a specific title' });
    }
    if (detail?.kind && !['evidence', 'context'].includes(detail.kind)) {
      errors.push({ file: relative, rule: 'source-detail', message: `Invalid source kind: ${detail.kind}` });
    }
    if (!isLocatableLocator(detail?.locator)) {
      errors.push({ file: relative, rule: 'source-detail', message: 'Source locator must name a section, page, volume, catalogue number or other findable pointer' });
    }
  }
  const details = Array.isArray(data.source_details) ? data.source_details : [];
  if (details.length && details.every((detail) => detail.kind === 'context') && data.status !== 'research') {
    contextOnlySources.push(relative);
  }

  const incompleteSources = sourceCitationGaps(data);
  if (incompleteSources.length) {
    if (data.status === 'published') {
      errors.push({ file: relative, rule: 'source-details', message: `Published content lacks specific citations for: ${incompleteSources.join(', ')}` });
    } else {
      missingSourceDetails.push({ file: relative, sourceIds: incompleteSources });
    }
  }

  if (data.language === 'en') {
    if (hanScript.test(data.title || '')) errors.push({ file: relative, rule: 'english-title', message: 'English content requires an English title' });
    if (hanScript.test(data.summary || '')) errors.push({ file: relative, rule: 'english-summary', message: 'English content requires an English summary' });
    const metadata = [data.era, data.read_time, data.current_status, data.access, ...(data.tags || [])];
    if (metadata.some((value) => hanScript.test(value || ''))) untranslatedEnglishMetadata.push(relative);
  }

  for (const placeId of data.places || []) {
    if (!registries.places.has(placeId)) {
      errors.push({ file: relative, rule: 'place', message: `Unknown place: ${placeId}` });
    }
  }

  for (const personId of data.people || []) {
    if (!registries.people.has(personId)) {
      errors.push({ file: relative, rule: 'person', message: `Unknown person: ${personId}` });
    }
  }

  for (const organizationId of data.organizations || []) {
    if (!registries.organizations.has(organizationId)) {
      errors.push({ file: relative, rule: 'organization', message: `Unknown organization: ${organizationId}` });
    }
  }

  for (const eventId of data.events || []) {
    if (!registries.events.has(eventId)) {
      errors.push({ file: relative, rule: 'event', message: `Unknown event: ${eventId}` });
    }
  }

  if (!data.rights?.text || !data.rights?.media) {
    errors.push({ file: relative, rule: 'rights', message: 'Text and media rights must be declared' });
  }

  if (!Array.isArray(data.tags) || data.tags.length === 0) {
    errors.push({ file: relative, rule: 'tags', message: 'At least one tag is required' });
  }

  if (!data.claim_types || data.claim_types.length === 0) {
    warnings.push({ file: relative, rule: 'claim-types', message: 'No claim_types declared' });
  }

  if (['review', 'published', 'archived'].includes(data.status) && entry.body.length < 200) {
    errors.push({ file: relative, rule: 'body-length', message: 'Review-ready content must contain at least 200 characters' });
  }

  if (['review', 'published'].includes(data.status)) {
    for (const rule of structureRules[entry.collection] || []) {
      if (!rule.pattern.test(entry.body)) {
        errors.push({ file: relative, rule: 'structure', message: `Missing required section or statement: ${rule.name}` });
      }
    }
  }

  if (data.status === 'published') {
    if (!data.published_at) errors.push({ file: relative, rule: 'published-at', message: 'Published content requires published_at' });
    if (!data.editorial_signoff?.reviewer || !data.editorial_signoff?.date) {
      errors.push({ file: relative, rule: 'editorial-signoff', message: 'Published content requires editorial_signoff' });
    }
  }

  if (entry.collection === 'guide' && ['review', 'published'].includes(data.status)) {
    if (!data.verified_at) errors.push({ file: relative, rule: 'guide-verified', message: 'Guide content requires verified_at' });
    if (!data.review_after) errors.push({ file: relative, rule: 'guide-review', message: 'Guide content requires review_after' });
  }

  if (/\b(TODO|TBD|待办|待补充)\b/.test(entry.body)) {
    warnings.push({ file: relative, rule: 'open-marker', message: 'Body contains an open work marker' });
  }

  if (data.translation_key) {
    const languageKey = `${data.translation_key}:${data.language}`;
    if (translationLanguages.has(languageKey)) {
      errors.push({ file: relative, rule: 'duplicate-translation', message: `Duplicate translation_key for language: ${languageKey}` });
    } else {
      translationLanguages.set(languageKey, relative);
    }
    const group = translationGroups.get(data.translation_key) || [];
    group.push({ file: relative, language: data.language, status: data.status, collection: entry.collection });
    translationGroups.set(data.translation_key, group);
  }
}

for (const [key, group] of translationGroups) {
  const collectionSet = new Set(group.map((item) => item.collection));
  if (collectionSet.size > 1) {
    errors.push({ rule: 'translation-collection', message: `Translation key spans multiple collections: ${key}`, files: group.map((item) => item.file) });
  }
  if (['review', 'published', 'archived'].some((status) => group.some((item) => item.status === status))) {
    const languages = new Set(group.map((item) => item.language));
    if (!languages.has('zh') || !languages.has('en')) {
      errors.push({ rule: 'translation-pair', message: `Missing translation for ${key}`, files: group.map((item) => item.file) });
    }
  }
}

if (missingSourceDetails.length) {
  warnings.push({
    rule: 'source-details',
    message: `${missingSourceDetails.length} files need specific titles and locators before publication`,
    files: missingSourceDetails.slice(0, 50)
  });
}
if (contextOnlySources.length) {
  warnings.push({
    rule: 'context-only-sources',
    message: `${contextOnlySources.length} files have only page-mention context sources and need at least one evidence-level locator before sign-off`,
    files: contextOnlySources.slice(0, 50)
  });
}
if (untranslatedEnglishMetadata.length) {
  warnings.push({
    rule: 'english-metadata',
    message: `${untranslatedEnglishMetadata.length} English files still contain Chinese era, tag or practical metadata`,
    files: untranslatedEnglishMetadata.slice(0, 50)
  });
}

const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    files: entries.length,
    errors: errors.length,
    warnings: warnings.length,
    published: entries.filter((entry) => entry.data.status === 'published').length,
    review: entries.filter((entry) => entry.data.status === 'review').length,
    draft: entries.filter((entry) => entry.data.status === 'draft').length,
    sourceDetailsComplete: entries.filter((entry) => !entry.error && sourceCitationGaps(entry.data).length === 0).length,
    contextOnlySources: contextOnlySources.length,
    untranslatedEnglishMetadata: untranslatedEnglishMetadata.length
  },
  errors,
  warnings
};

writeJson('reports/validation.json', report);
console.log(JSON.stringify(report.summary, null, 2));
if (errors.length) {
  for (const error of errors.slice(0, 30)) console.log(`ERROR ${error.file || error.rule}: ${error.message}`);
  process.exitCode = 1;
}
if (warnings.length) {
  for (const warning of warnings.slice(0, 20)) console.log(`WARN ${warning.file || warning.rule}: ${warning.message}`);
}
