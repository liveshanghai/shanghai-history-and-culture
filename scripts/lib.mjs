import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

export const contentRoot = fileURLToPath(new URL('../', import.meta.url));
export const collections = ['stories', 'history', 'places', 'culture', 'guide', 'memories'];

export function readJson(relativePath) {
  const fullPath = path.join(contentRoot, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

export function walkMarkdown(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkMarkdown(fullPath));
    else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'TEMPLATE.md') files.push(fullPath);
  }
  return files.sort();
}

export function parseMarkdown(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error('Missing YAML frontmatter');
  const data = parse(match[1]) || {};
  return { filePath, data, body: match[2].trim(), raw };
}

export function loadContent() {
  const entries = [];
  for (const collection of collections) {
    const directory = path.join(contentRoot, collection);
    if (!fs.existsSync(directory)) continue;
    for (const filePath of walkMarkdown(directory)) {
      try {
        entries.push({ collection, ...parseMarkdown(filePath) });
      } catch (error) {
        entries.push({ collection, filePath, error: error.message, data: {}, body: '' });
      }
    }
  }
  return entries;
}

export function loadRegistries() {
  return {
    sources: new Set(readJson('data/sources.json').map((item) => item.id)),
    places: new Set(readJson('data/places.json').map((item) => item.id)),
    people: new Set(readJson('data/people.json').map((item) => item.id)),
    organizations: new Set(readJson('data/organizations.json').map((item) => item.id)),
    events: new Set(readJson('data/events.json').map((item) => item.id)),
    districts: new Set(readJson('data/districts.json').map((item) => item.id)),
    taxonomy: readJson('data/taxonomy.json')
  };
}

const placeholderLocator = /^(待[补定核]?(充|全)?|待确认|待定|待核|待补|TBD|TODO|N\/?A|无|—|-|pending|tbc|see website|as above)\.?$/i;
const numericLocator = /(\d|第[一二三四五六七八九十百千〇0-9]+[章节篇卷页条目册]|ISBN|ISSN|档号|馆藏号|编号|no\.|vol\.|p\.|page|leaf|folder)/i;
const namedSectionLocator = /(“|”|「|」|→|>|【|小标题|栏目|板块|章节|篇|章|节|段|概述|概况|简介|沿革|面包屑|heading|section|paragraph|breadcrumb|Part |Chapter )/i;

export function isLocatableLocator(value) {
  const locator = String(value || '').trim();
  if (locator.length < 15) return false;
  if (placeholderLocator.test(locator)) return false;
  return numericLocator.test(locator) || namedSectionLocator.test(locator);
}

export function sourceCitationGaps(data) {
  const details = Array.isArray(data.source_details) ? data.source_details : [];
  return (data.sources || []).filter((sourceId) => !details.some((detail) =>
    detail?.source_id === sourceId && String(detail.title || '').trim() && isLocatableLocator(detail.locator)
  ));
}

export function writeJson(relativePath, value) {
  const fullPath = path.join(contentRoot, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}
