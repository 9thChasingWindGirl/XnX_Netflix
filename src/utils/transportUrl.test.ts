import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarGrid,
  buildMediaSourceTransportUrl,
  extractCompactStreamSpecs,
  extractStreamSpecBadges,
  filterDiscoverItems,
  formatRuntimeLabel,
  formatTimecode,
  lookupPlayableStreams,
  parseMediaSourceTransportUrl,
} from './transportUrl';
import type { MediaItem, MediaSourceInstance } from '../types/media';

test('transportUrl encodes and decodes ipc://xnx/<kind>/<base64url(config)>/manifest.json cleanly', () => {
  const payload = {
    name: 'Studio Emby',
    kind: 'emby' as const,
    serverUrl: 'https://emby.local:8096',
    catalogs: ['movies', 'series'],
  };
  const url = buildMediaSourceTransportUrl('emby', payload);
  assert.match(url, /^ipc:\/\/xnx\/emby\/[A-Za-z0-9_-]+\/manifest\.json$/);

  const parsed = parseMediaSourceTransportUrl(url);
  assert.ok(parsed);
  assert.equal(parsed.kind, 'emby');
  assert.equal(parsed.config.name, 'Studio Emby');
  assert.deepEqual(parsed.config.catalogs, ['movies', 'series']);
});

test('lookupPlayableStreams respects enabled media sources and never fabricates missing streams', () => {
  const item: MediaItem = {
    id: 'm1',
    title: 'Orbital Horizon',
    type: 'movie',
    year: 2026,
    releaseDate: '2026-09-10',
    lifecycle: 'released',
    runtimeMinutes: 132,
    rating: '8.6',
    genres: ['Sci-Fi'],
    synopsis: 'Test',
    accentColor: '#E5A93C',
    catalogIds: ['4k-cinema'],
    sourceIds: ['src-emby'],
    cast: [],
    tags: [],
    streams: [
      {
        id: 'st-1',
        sourceId: 'src-emby',
        sourceName: 'Emby NAS',
        sourceKind: 'emby',
        label: '4K Remux',
        resolution: '4K HDR',
        codec: 'HEVC',
        audioCodec: 'Atmos',
        bitrateMbps: 54,
        fileSize: '42 GB',
        externalUrl: 'https://emby.local/stream/1',
      },
    ],
  };

  const disabledSources: MediaSourceInstance[] = [
    {
      id: 'src-emby',
      name: 'Emby NAS',
      kind: 'emby',
      transportUrl: 'ipc://xnx/emby/abc/manifest.json',
      catalogs: ['4k-cinema'],
      enabled: false,
      config: { name: 'Emby NAS', kind: 'emby', catalogs: ['4k-cinema'] },
    },
  ];

  assert.equal(lookupPlayableStreams(item, disabledSources).length, 0);

  const enabledSources = [{ ...disabledSources[0], enabled: true }];
  assert.equal(lookupPlayableStreams(item, enabledSources).length, 1);
});

test('filterDiscoverItems separates origin dimension from content filter dimension', () => {
  const sources: MediaSourceInstance[] = [
    {
      id: 'src-1',
      name: 'Local',
      kind: 'local',
      transportUrl: 'ipc://xnx/local/x/manifest.json',
      catalogs: ['movies'],
      enabled: true,
      config: { name: 'Local', kind: 'local', catalogs: ['movies'] },
    },
    {
      id: 'src-2',
      name: 'Jellyfin',
      kind: 'jellyfin',
      transportUrl: 'ipc://xnx/jellyfin/y/manifest.json',
      catalogs: ['series'],
      enabled: true,
      config: { name: 'Jellyfin', kind: 'jellyfin', catalogs: ['series'] },
    },
  ];

  const items: MediaItem[] = [
    {
      id: 'a',
      title: 'Alpha Movie',
      type: 'movie',
      year: 2025,
      releaseDate: '2025-02-01',
      lifecycle: 'released',
      runtimeMinutes: 110,
      rating: '8.1',
      genres: ['Drama'],
      synopsis: '',
      accentColor: '#E5A93C',
      catalogIds: ['movies'],
      sourceIds: ['src-1'],
      cast: [],
      tags: [],
      streams: [
        {
          id: 's-a',
          sourceId: 'src-1',
          sourceName: 'Local',
          sourceKind: 'local',
          label: 'Local MKV',
          resolution: '1080p',
          codec: 'H.264',
          audioCodec: 'AAC',
          bitrateMbps: 14,
          fileSize: '8.2 GB',
          externalUrl: 'file:///movies/alpha.mkv',
        },
      ],
    },
    {
      id: 'b',
      title: 'Beta Series',
      type: 'series',
      year: 2026,
      releaseDate: '2026-04-11',
      lifecycle: 'ongoing',
      runtimeMinutes: 50,
      rating: '8.8',
      genres: ['Mystery'],
      synopsis: '',
      accentColor: '#38BDF8',
      catalogIds: ['series'],
      sourceIds: ['src-2'],
      cast: [],
      tags: [],
      streams: [
        {
          id: 's-b',
          sourceId: 'src-2',
          sourceName: 'Jellyfin',
          sourceKind: 'jellyfin',
          label: 'Direct Play',
          resolution: '4K HDR',
          codec: 'AV1',
          audioCodec: 'EAC3',
          bitrateMbps: 28,
          fileSize: '3.1 GB',
          externalUrl: 'https://jf.local/b',
        },
      ],
    },
  ];

  const byOrigin = filterDiscoverItems(
    items,
    sources,
    { sourceId: 'src-2', catalogId: 'all' },
    { type: 'all', genre: 'all', year: 'all', keyword: '' }
  );
  assert.equal(byOrigin.length, 1);
  assert.equal(byOrigin[0].id, 'b');

  const byContentFilter = filterDiscoverItems(
    items,
    sources,
    { sourceId: 'all', catalogId: 'all' },
    { type: 'movie', genre: 'Drama', year: '2025', keyword: 'alpha' }
  );
  assert.equal(byContentFilter.length, 1);
  assert.equal(byContentFilter[0].id, 'a');
});

test('buildCalendarGrid produces complete 7-column weeks and formatTimecode formats accurately', () => {
  const cells = buildCalendarGrid(2026, 10); // November 2026
  assert.equal(cells.length % 7, 0);
  const inMonthCount = cells.filter((c) => c.inMonth).length;
  assert.equal(inMonthCount, 30);
  assert.equal(formatTimecode(3665), '1:01:05');
  assert.equal(formatTimecode(75), '01:15');
});

test('extractStreamSpecBadges identifies Dolby Vision, HDR10, Blu-ray, Atmos, and DTS badges accurately', () => {
  const remuxBadges = extractStreamSpecBadges(
    {
      id: 'st-1',
      sourceId: 'src-emby',
      sourceName: 'Studio Emby NAS',
      sourceKind: 'emby',
      label: '4K Blu-ray Remux · TrueHD 7.1',
      resolution: '4K HDR',
      codec: 'HEVC Main10',
      audioCodec: 'Dolby TrueHD Atmos',
      bitrateMbps: 68.4,
      fileSize: '64.2 GB',
      externalUrl: 'https://emby.local/stream',
    },
    ['Dolby Vision', 'Anamorphic']
  );

  const ids = remuxBadges.map((b) => b.id);
  assert.ok(ids.includes('dolby-vision'));
  assert.ok(ids.includes('hdr10'));
  assert.ok(ids.includes('4k-uhd'));
  assert.ok(ids.includes('bluray'));
  assert.ok(ids.includes('dolby-atmos'));

  const dtsBadges = extractStreamSpecBadges(
    {
      id: 'st-2',
      sourceId: 'src-local',
      sourceName: 'Local',
      sourceKind: 'local',
      label: 'Local Archive · MKV Direct',
      resolution: '1080p',
      codec: 'H.264 High',
      audioCodec: 'DTS-HD MA 5.1',
      bitrateMbps: 22.1,
      fileSize: '18.6 GB',
      externalUrl: 'file:///movie.mkv',
    },
    ['Dolby Vision']
  );
  const dtsIds = dtsBadges.map((b) => b.id);
  assert.ok(dtsIds.includes('dts-hd'));
  assert.ok(dtsIds.includes('sdr'));
  assert.ok(!dtsIds.includes('dolby-vision'));

  assert.equal(formatRuntimeLabel(148), '2h 28m');
  assert.deepEqual(
    extractCompactStreamSpecs(
      {
        id: 'st-1',
        sourceId: 'src-emby',
        sourceName: 'Studio Emby NAS',
        sourceKind: 'emby',
        label: '4K Blu-ray Remux · TrueHD 7.1',
        resolution: '4K HDR',
        codec: 'HEVC Main10',
        audioCodec: 'Dolby TrueHD Atmos',
        bitrateMbps: 68.4,
        fileSize: '64.2 GB',
        externalUrl: 'https://emby.local/stream',
      },
      ['Dolby Vision']
    ),
    ['4K', 'HDR', '7.1']
  );
});
