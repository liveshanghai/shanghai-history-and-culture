import path from 'node:path';
import { contentRoot, collections, loadContent, readJson, sourceCitationGaps, writeJson } from './lib.mjs';

const entries = loadContent().filter((entry) => !entry.error);
const targets = readJson('data/targets.json');
const events = readJson('data/events.json');
const maps = readJson('data/maps.json');
const byCollection = {};
const byLanguage = {};
const byStatus = {};
const byDistrict = {};
const byEra = {};
const themeCounts = {};
const translationGroups = new Map();
const taxonomy = readJson('data/taxonomy.json');
const districts = readJson('data/districts.json');

for (const collection of collections) {
  byCollection[collection] = { total: 0, zh: 0, en: 0, review: 0, published: 0 };
}

for (const entry of entries) {
  const { data } = entry;
  byCollection[entry.collection] ||= { total: 0, zh: 0, en: 0, review: 0, published: 0 };
  byCollection[entry.collection].total += 1;
  byCollection[entry.collection][data.language] = (byCollection[entry.collection][data.language] || 0) + 1;
  if (data.status === 'review') byCollection[entry.collection].review += 1;
  if (data.status === 'published') byCollection[entry.collection].published += 1;
  byLanguage[data.language] = (byLanguage[data.language] || 0) + 1;
  byStatus[data.status] = (byStatus[data.status] || 0) + 1;
  byDistrict[data.district] = (byDistrict[data.district] || 0) + 1;
  byEra[data.era] = (byEra[data.era] || 0) + 1;
  for (const tag of data.tags || []) {
    if (taxonomy.themes.includes(tag)) themeCounts[tag] = (themeCounts[tag] || 0) + 1;
  }
  const group = translationGroups.get(data.translation_key) || [];
  group.push({ language: data.language, status: data.status, collection: entry.collection });
  translationGroups.set(data.translation_key, group);
}

const bilingualPairs = [...translationGroups.values()].filter((group) => {
  const languages = new Set(group.map((item) => item.language));
  return languages.has('zh') && languages.has('en');
}).length;

const incompletePairs = [...translationGroups.entries()]
  .filter(([, group]) => !(group.some((item) => item.language === 'zh') && group.some((item) => item.language === 'en')))
  .map(([key]) => key);

const sourceComplete = entries.filter((entry) => entry.data.sources?.length > 0).length;
const sourceDetailsComplete = entries.filter((entry) => sourceCitationGaps(entry.data).length === 0).length;
const englishEntries = entries.filter((entry) => entry.data.language === 'en');
const englishMetadataComplete = englishEntries.filter((entry) => {
  const fields = [entry.data.era, entry.data.read_time, entry.data.current_status, entry.data.access, ...(entry.data.tags || [])];
  return fields.every((value) => !/\p{Script=Han}/u.test(value || ''));
}).length;
const rightsComplete = entries.filter((entry) => entry.data.rights?.text && entry.data.rights?.media).length;
const signoffComplete = entries.filter((entry) => entry.data.status !== 'published' || entry.data.editorial_signoff?.reviewer).length;

const storyPairs = [...translationGroups.values()].filter((group) => group.every((item) => item.collection === 'stories')).length;
const placePairs = [...translationGroups.values()].filter((group) => group.every((item) => item.collection === 'places')).length;
const guidePairs = [...translationGroups.values()].filter((group) => group.every((item) => item.collection === 'guide')).length;
const culturePairs = [...translationGroups.values()].filter((group) => group.every((item) => item.collection === 'culture')).length;
const memoryPairs = [...translationGroups.values()].filter((group) => group.every((item) => item.collection === 'memories')).length;
const timelineByEra = events.reduce((acc, event) => {
  acc[event.era] = (acc[event.era] || 0) + 1;
  return acc;
}, {});

const progress = {
  P0: {
    bilingual_stories: { current: storyPairs, target: targets.P0.bilingual_stories },
    core_places: { current: placePairs, target: targets.P0.core_places },
    routes: { current: guidePairs, target: targets.P0.routes }
  },
  P1: {
    timeline_entries: { current: events.length, target: targets.P1.timeline_entries },
    bilingual_stories: { current: storyPairs, target: targets.P1.bilingual_stories },
    places: { current: placePairs, target: targets.P1.places },
    routes: { current: guidePairs, target: targets.P1.routes },
    culture_entries: { current: culturePairs, target: targets.P1.culture_entries },
    guide_entries: { current: guidePairs, target: targets.P1.guide_entries },
    memory_entries: { current: memoryPairs, target: targets.P1.memory_entries }
  },
  P2: {
    bilingual_stories: { current: storyPairs, target: targets.P2.bilingual_stories },
    places: { current: placePairs, target: targets.P2.places },
    culture_entries: { current: culturePairs, target: targets.P2.culture_entries },
    guide_entries: { current: guidePairs, target: targets.P2.guide_entries },
    memory_entries: { current: memoryPairs, target: targets.P2.memory_entries },
    historical_maps: { current: maps.length, target: targets.P2.historical_maps }
  }
};

const districtMatrix = districts.map((district) => {
  const districtEntries = entries.filter((entry) => entry.data.district === district.id);
  const eras = [...new Set(districtEntries.map((entry) => entry.data.era))];
  const themes = [...new Set(districtEntries.flatMap((entry) => entry.data.tags || []).filter((tag) => taxonomy.themes.includes(tag)))];
  return {
    district: district.id,
    name_zh: district.name_zh,
    name_en: district.name_en,
    entries: districtEntries.length,
    eras,
    themes
  };
});

const gaps = {
  districts: districtMatrix.filter((row) => row.entries === 0).map((row) => row.district),
  eras: taxonomy.eras.filter((era) => !byEra[era]),
  themes: taxonomy.themes.filter((theme) => !themeCounts[theme])
};

const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    markdownFiles: entries.length,
    translationGroups: translationGroups.size,
    bilingualPairs,
    incompletePairs: incompletePairs.length,
    timelineEvents: events.length,
    historicalMaps: maps.length,
    sourceComplete,
    sourceDetailsComplete,
    englishMetadataComplete,
    rightsComplete,
    signoffComplete
  },
  byCollection,
  byLanguage,
  byStatus,
  byDistrict,
  byEra,
  themeCounts,
  timelineByEra,
  districtMatrix,
  gaps,
  incompletePairKeys: incompletePairs,
  progress
};

writeJson('reports/coverage.json', report);
console.log(JSON.stringify(report.summary, null, 2));
console.log(`Report: ${path.relative(contentRoot, path.join(contentRoot, 'reports/coverage.json'))}`);
