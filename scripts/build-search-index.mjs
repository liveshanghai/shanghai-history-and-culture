import { loadContent, readJson, writeJson } from './lib.mjs';

const entries = loadContent()
  .filter((entry) => !entry.error && !['idea', 'research', 'archived'].includes(entry.data.status))
  .map((entry) => {
    const { data } = entry;
    const base = data.language === 'en' ? '/en' : '';
    const path = data.collection === 'stories'
      ? `${base}/story/${data.translation_key}`
      : `${base}/${data.collection}/${data.translation_key}`;
    return {
      id: data.id,
      translation_key: data.translation_key,
      collection: data.collection,
      language: data.language,
      title: data.language === 'zh' ? data.title : data.title_en,
      summary: data.language === 'zh' ? data.summary : data.summary_en,
      district: data.district,
      era: data.era,
      tags: data.tags,
      status: data.status,
      url: path
    };
  });

const events = readJson('data/events.json').map((event) => ({
  id: event.id,
  translation_key: event.id,
  collection: 'history',
  language: 'event',
  title: `${event.title_zh} / ${event.title_en}`,
  summary: `${event.summary_zh} / ${event.summary_en}`,
  district: event.district,
  era: event.era,
  tags: ['时间线', 'Timeline'],
  status: event.status,
  url: `/timeline#${event.id}`
}));

const maps = readJson('data/maps.json').map((map) => ({
  id: map.id,
  translation_key: map.id,
  collection: 'places',
  language: 'map',
  title: `${map.title_zh} / ${map.title_en}`,
  summary: `${map.summary_zh} / ${map.summary_en}`,
  district: map.district,
  era: map.era,
  tags: ['历史地图', 'Historical map', map.map_type],
  status: map.status,
  url: `/maps#${map.id}`
}));

const rights = readJson('rights/media-rights.json');
const clearedRights = new Set(rights.filter((right) => ['public-domain', 'cc-by', 'cc-by-sa'].includes(right.rights_status)).map((right) => right.id));
const media = readJson('data/media.json')
  .filter((item) => clearedRights.has(item.rights_id) && item.status !== 'archived')
  .map((item) => ({
    id: item.id,
    translation_key: item.id,
    collection: 'memories',
    language: 'archive',
    title: `${item.title_zh} / ${item.title_en}`,
    summary: `${item.summary_zh} / ${item.summary_en}`,
    district: item.place_id,
    era: item.period_en,
    tags: ['历史档案', 'Historical archive', item.media_type],
    status: item.status,
    url: `/archive/${item.id}`
  }));

writeJson('reports/search-index.json', {
  generatedAt: new Date().toISOString(),
  count: entries.length + events.length + maps.length + media.length,
  entries: [...entries, ...events, ...maps, ...media]
});

console.log(`Search index: ${entries.length + events.length + maps.length + media.length} entries`);
