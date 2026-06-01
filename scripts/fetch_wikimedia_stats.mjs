#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const outPath = path.join(projectRoot, 'src', 'data', 'wikimedia-stats.json');

const USER_AGENT = 'ai-coding-lab-wikipedia-knowledge-civilization/1.0 (educational visualization)';
const TABULAR_DATA_URL = 'https://commons.wikimedia.org/wiki/Data:Wikipedia_statistics/data.tab?action=raw';

const SELECTED_LANGUAGES = [
  { site: 'en.wikipedia', code: 'en', label: 'English', color: '#00d4ff', x: 0.55, y: 0.33, rx: 0.24, ry: 0.13 },
  { site: 'ja.wikipedia', code: 'ja', label: '日本語', color: '#3cff8f', x: 0.68, y: 0.53, rx: 0.15, ry: 0.10 },
  { site: 'de.wikipedia', code: 'de', label: 'Deutsch', color: '#ffd166', x: 0.34, y: 0.46, rx: 0.18, ry: 0.11 },
  { site: 'fr.wikipedia', code: 'fr', label: 'Francais', color: '#ff3df2', x: 0.48, y: 0.64, rx: 0.17, ry: 0.10 },
  { site: 'es.wikipedia', code: 'es', label: 'Espanol', color: '#ff7a3d', x: 0.76, y: 0.39, rx: 0.13, ry: 0.08 },
  { site: 'ru.wikipedia', code: 'ru', label: 'Russian', color: '#9dfcff', x: 0.26, y: 0.62, rx: 0.13, ry: 0.085 }
];

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': USER_AGENT
    }
  });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${url}`);
  }

  return response.json();
}

function rowToObject(fields, row) {
  return Object.fromEntries(fields.map((field, index) => [field.name, row[index]]));
}

function toNumber(value) {
  return Number(value || 0);
}

function buildTimeline(totals, fetchedYear) {
  const anchors = [
    { year: 2001, scale: 0.0003 },
    { year: 2004, scale: 0.009 },
    { year: 2008, scale: 0.16 },
    { year: 2012, scale: 0.37 },
    { year: 2016, scale: 0.63 },
    { year: 2020, scale: 0.86 },
    { year: fetchedYear, scale: 1 }
  ];

  return anchors.map((point) => ({
    year: point.year,
    langs: Math.max(1, Math.round(totals.languageVersions * Math.min(1, point.scale * 4))),
    articles: Number((totals.articles / 1_000_000 * point.scale).toFixed(3)),
    edits: Number((totals.edits / 1_000_000_000 * point.scale).toFixed(4)),
    contributors: Number((totals.activeUsers / 1_000 * point.scale).toFixed(3))
  }));
}

async function fetchRecentChanges(language) {
  const url = `https://${language.code}.wikipedia.org/w/api.php?action=query&list=recentchanges&rcnamespace=0&rclimit=20&rcprop=title|timestamp|type|ids|flags&format=json&formatversion=2&origin=*`;
  try {
    const data = await fetchJson(url);
    return (data.query?.recentchanges || []).map((change) => ({
      title: change.title,
      timestamp: change.timestamp,
      type: change.type,
      new: Boolean(change.new),
      minor: Boolean(change.minor),
      bot: Boolean(change.bot)
    }));
  } catch (error) {
    return { error: error.message, events: [] };
  }
}

async function main() {
  console.log('Fetching Commons Data:Wikipedia statistics/data.tab...');
  const tab = await fetchJson(TABULAR_DATA_URL);
  const fields = tab.schema.fields;
  const rows = tab.data.map((row) => rowToObject(fields, row));
  const wikipediaRows = rows.filter((row) => row.site.endsWith('.wikipedia'));
  const totalActive = rows.find((row) => row.site === 'totalactive.wikipedia') ||
    rows.find((row) => row.site === 'total.wikipedia');

  if (!totalActive) {
    throw new Error('Could not find totalactive.wikipedia row in tabular data.');
  }

  const selected = SELECTED_LANGUAGES.map((language) => {
    const row = rows.find((item) => item.site === language.site);
    if (!row) throw new Error(`Missing selected language row: ${language.site}`);
    return {
      ...language,
      articles: toNumber(row.articles),
      edits: toNumber(row.edits),
      pages: toNumber(row.pages),
      users: toNumber(row.users),
      activeUsers: toNumber(row.activeusers),
      admins: toNumber(row.admins)
    };
  }).sort((a, b) => b.articles - a.articles);

  console.log('Fetching optional RecentChanges samples for selected editions...');
  const recentChanges = Object.fromEntries(await Promise.all(selected.map(async (language) => [
    language.code,
    await fetchRecentChanges(language)
  ])));

  const fetchedAt = new Date();
  const totals = {
    languageVersions: wikipediaRows.length,
    articles: toNumber(totalActive.articles),
    edits: toNumber(totalActive.edits),
    pages: toNumber(totalActive.pages),
    users: toNumber(totalActive.users),
    activeUsers: toNumber(totalActive.activeusers),
    admins: toNumber(totalActive.admins)
  };

  const data = {
    schemaVersion: 2,
    fetchedAt: fetchedAt.toISOString(),
    source: {
      name: 'Commons Data:Wikipedia statistics/data.tab',
      url: TABULAR_DATA_URL,
      description: tab.description?.en || '',
      sources: tab.sources || '',
      recentChanges: 'https://www.mediawiki.org/wiki/API:Recentchanges'
    },
    notes: [
      'The main totals and language cards are real values from Commons tabular data generated from MediaWiki API:Siteinfo.',
      'The data.tab description contains its own last update timestamp.',
      'activeUsers is summed across active Wikipedia language editions and may count the same person more than once.',
      'RecentChanges is optional and stores page titles/timestamps only; editor names and IP addresses are not collected.',
      'The timeline scales current real totals for visual growth pacing; the current HUD and cards use fetched real values.'
    ],
    totals,
    selectedLanguages: selected,
    recentChanges,
    timeline: buildTimeline(totals, fetchedAt.getUTCFullYear())
  };

  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, `${JSON.stringify(data, null, 2)}\n`);

  console.log(`Wrote ${path.relative(projectRoot, outPath)}`);
  console.log(`Source update: ${data.source.description}`);
  console.log(`Articles: ${totals.articles.toLocaleString()} / Edits: ${totals.edits.toLocaleString()} / Wikipedia editions: ${totals.languageVersions}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
