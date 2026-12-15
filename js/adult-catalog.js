/* UNIPLEX Dual Adult Catalogue
   apiJAV = JAV only | AdultEmbed = non-JAV AAV only
   Browser-side cache: 6 hours. No direct stream extraction. */
(function () {
  'use strict';

  const CACHE_KEY = 'uniplex_dual_adult_catalog_v1';
  const CACHE_TTL = 6 * 60 * 60 * 1000;
  const JAV_BASE = 'https://server.apijav.com/wp-json/myvideo/v1';
  const AAV_BASE = 'https://adultembed.com/api/v1';
  const state = {
    javPage: 1, aavPage: 1, javPages: 1, aavPages: 1,
    javItems: [], aavItems: [], aavHasMore: true, loading: { jav: false, aav: false },
    readyPromise: null
  };

  function asArray(value) {
    if (Array.isArray(value)) return value;
    if (value == null || value === '') return [];
    return [value];
  }
  function cleanText(value) {
    if (value == null) return '';
    if (typeof value === 'string') return value.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
    if (typeof value === 'object') return value.name || value.title || value.slug || '';
    return String(value);
  }
  function normalizeKey(value) {
    return cleanText(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  }
  function safeHttpURL(value, fallback = '') {
    try {
      const url = new URL(String(value || ''), window.location && window.location.href);
      return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : fallback;
    } catch (_) { return fallback; }
  }
  function safeDurationSeconds(value) {
    if (typeof value === 'number') return value;
    const s = cleanText(value);
    if (!s) return 0;
    if (/^\d+$/.test(s)) return Number(s);
    const p = s.split(':').map(Number);
    if (p.some(Number.isNaN)) return 0;
    return p.reduce((total, part) => total * 60 + part, 0);
  }
  async function getJSON(url) {
    const response = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
    return response.json();
  }
  function readCache() {
    try {
      const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (!cache || !cache.savedAt || Date.now() - cache.savedAt > CACHE_TTL) return null;
      return cache;
    } catch (_) { return null; }
  }
  function writeCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        savedAt: Date.now(), javPage: state.javPage, aavPage: state.aavPage,
        javPages: state.javPages, aavPages: state.aavPages, aavHasMore: state.aavHasMore,
        javItems: state.javItems, aavItems: state.aavItems
      }));
    } catch (e) { console.warn('UNIPLEX API cache could not be saved:', e); }
  }
  function mapJav(raw) {
    const id = raw.id ?? raw.post_id;
    const actors = asArray(raw.actors || raw.performers).map(cleanText).filter(Boolean);
    const categories = asArray(raw.categories).map(cleanText).filter(Boolean);
    const tags = asArray(raw.tags).map(cleanText).filter(Boolean);
    return {
      id: 'apijav-' + id, remoteId: String(id), provider: 'apijav', isRemote: true, type: 'jav',
      title: cleanText(raw.title) || 'Untitled JAV',
      thumbnail: safeHttpURL(raw.thumbnail || raw.thumb || raw.poster, 'images/default-img.png'),
      description: cleanText(raw.description || raw.content),
      duration: safeDurationSeconds(raw.duration), durationText: cleanText(raw.duration),
      genres: [...categories, ...tags].filter(Boolean), actors, performers: actors,
      studio: cleanText(raw.studio), code: cleanText(raw.code), views: raw.views || 0,
      embedUrl: raw.embed_url || '', iframeHtml: raw.iframe_html || '',
      date: raw.date || '', source: 'apiJAV',
      link: 'AVs.html?id=' + encodeURIComponent('apijav-' + id) + '&source=apijav&type=jav'
    };
  }
  function looksLikeJav(raw) {
    const labels = [...asArray(raw.categories), ...asArray(raw.category), ...asArray(raw.tags)].map(cleanText).join(' ').toLowerCase();
    return /\b(jav|japanese|japan|japanese porn|uncensored japanese)\b/.test(labels);
  }
  function mapAav(raw) {
    const id = raw.id ?? raw.video_id;
    const performers = asArray(raw.performers || raw.actors).map(cleanText).filter(Boolean);
    const categories = asArray(raw.categories).map(cleanText).filter(Boolean);
    const tags = asArray(raw.tags).map(cleanText).filter(Boolean);
    const embed = raw.embed || raw.player || {};
    const embedUrl = safeHttpURL(raw.embed_url || raw.player_url || embed.url || raw.url, 'https://adultembed.com/player/embed/' + id + '/');
    const poster = raw.thumbnail || raw.poster || raw.image || raw.cover || (raw.images && (raw.images.thumbnail || raw.images.poster)) || '';
    return {
      id: 'adultembed-' + id, remoteId: String(id), provider: 'adultembed', isRemote: true, type: 'aav',
      title: cleanText(raw.title) || 'Untitled AAV', thumbnail: safeHttpURL(poster, 'images/default-img.png'),
      description: cleanText(raw.description), duration: safeDurationSeconds(raw.duration_seconds || raw.duration),
      durationText: cleanText(raw.duration_formatted || raw.duration), genres: [...categories, ...tags],
      actors: performers, performers, studio: cleanText(raw.studio), views: raw.views || 0,
      embedUrl, iframeHtml: raw.iframe_html || embed.iframe || '', date: raw.published_at || raw.date || raw.release_date || '',
      source: 'AdultEmbed',
      link: 'AAs.html?id=' + encodeURIComponent('adultembed-' + id) + '&source=adultembed&type=aav'
    };
  }
  function mergeOne(item) {
    if (!item || !item.id || !Array.isArray(window.movieArray)) return;
    const exists = window.movieArray.some(m => String(m.id) === String(item.id));
    if (!exists) window.movieArray.push(item);
    window.movieData = window.movieData || {};
    window.movieData[item.id] = item;
  }
  function applyEnrichmentToLocal(local, match) {
    if (!local || !match) return;
    local.apiMetadata = {
      provider: match.provider, remoteId: match.remoteId, description: match.description,
      actors: match.actors, performers: match.performers, studio: match.studio,
      durationText: match.durationText, embedUrl: match.embedUrl, thumbnail: match.thumbnail
    };
    local.provider = match.provider;
    local.remoteId = match.remoteId;
    if ((!local.description || !String(local.description).trim()) && match.description) local.description = match.description;
    if ((!local.actors || !local.actors.length) && match.actors && match.actors.length) local.actors = match.actors;
    if ((!local.performers || !local.performers.length) && match.performers && match.performers.length) local.performers = match.performers;
    if ((!local.studio || !String(local.studio).trim()) && match.studio) local.studio = match.studio;
    if ((!local.duration || Number(local.duration) === 0) && match.duration) local.duration = match.duration;
    if ((!Array.isArray(local.genres) || !local.genres.length) && Array.isArray(match.genres) && match.genres.length) local.genres = match.genres;
    if ((!local.providerEmbedUrl || !String(local.providerEmbedUrl).trim()) && match.embedUrl) local.providerEmbedUrl = match.embedUrl;
    if ((!local.thumbnail || !String(local.thumbnail).trim()) && match.thumbnail) local.thumbnail = match.thumbnail;
    if (window.movieData && local.id) window.movieData[local.id] = local;
  }
  function enrichLocalRecords() {
    if (!Array.isArray(window.movieArray)) return;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('uniplex_local_enrichment_v1') || '{}') || {}; } catch (_) {}
    for (const local of window.movieArray) {
      if (!local || !local.id || !['jav', 'aav'].includes(String(local.type || '').toLowerCase()) || local.isRemote) continue;
      if (saved[local.id]) { applyEnrichmentToLocal(local, saved[local.id]); continue; }
      const key = normalizeKey(local.id);
      const titleKey = normalizeKey(local.title);
      const source = local.type === 'jav' ? state.javItems : state.aavItems;
      let match = null;
      if (local.type === 'jav') {
        match = source.find(x => (x.code && normalizeKey(x.code) === key) || (normalizeKey(x.code) && normalizeKey(x.code) === titleKey) || (titleKey && normalizeKey(x.title) === titleKey));
      } else {
        match = source.find(x => titleKey && normalizeKey(x.title) === titleKey);
      }
      if (match) {
        applyEnrichmentToLocal(local, match);
        saved[local.id] = match;
      }
    }
    try { localStorage.setItem('uniplex_local_enrichment_v1', JSON.stringify(saved)); } catch (_) {}
  }
  function ingest() {
    enrichLocalRecords();
    const matchedRemoteIds = new Set((window.movieArray || []).map(m => m && m.apiMetadata && (m.apiMetadata.provider + ':' + m.apiMetadata.remoteId)).filter(Boolean));
    state.javItems.forEach(item => { if (!matchedRemoteIds.has(item.provider + ':' + item.remoteId)) mergeOne(item); });
    state.aavItems.forEach(item => { if (!matchedRemoteIds.has(item.provider + ':' + item.remoteId)) mergeOne(item); });
    window.dispatchEvent(new CustomEvent('uniplexCatalogUpdated', { detail: { jav: state.javItems.length, aav: state.aavItems.length } }));
  }
  async function loadJavPage(page) {
    if (state.loading.jav || (page > state.javPages && state.javPages !== 1)) return [];
    state.loading.jav = true;
    try {
      const url = JAV_BASE + '/posts?per_page=100&page=' + page + '&orderby=date&order=DESC';
      const response = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('apiJAV HTTP ' + response.status);
      const data = await response.json();
      const list = Array.isArray(data) ? data : (data.posts || data.items || data.results || []);
      const mapped = list.map(mapJav).filter(x => x.remoteId && x.title);
      const seen = new Set(state.javItems.map(x => x.id));
      mapped.forEach(x => { if (!seen.has(x.id)) state.javItems.push(x); });
      state.javPage = page;
      const pages = Number(response.headers.get('X-WP-TotalPages'));
      if (Number.isFinite(pages) && pages > 0) state.javPages = pages;
      return mapped;
    } finally { state.loading.jav = false; }
  }
  async function loadAavPage(page) {
    if (state.loading.aav || (page > state.aavPage && !state.aavHasMore)) return [];
    state.loading.aav = true;
    try {
      const url = AAV_BASE + '/search?sort=newest&per_page=100&page=' + page + '&quality=all&orientation=all';
      const data = await getJSON(url);
      const list = Array.isArray(data) ? data : (data.results || data.items || data.videos || []);
      const mapped = list.filter(raw => !looksLikeJav(raw)).map(mapAav).filter(x => x.remoteId && x.title);
      const seen = new Set(state.aavItems.map(x => x.id));
      mapped.forEach(x => { if (!seen.has(x.id)) state.aavItems.push(x); });
      state.aavPage = page;
      const pages = Number(data.total_pages || data.pagination?.total_pages || data.pagination?.pages || data.pages || 0);
      const hasNext = Boolean(data.next || data.pagination?.has_next || data.pagination?.hasNext);
      if (pages > 0) { state.aavPages = pages; state.aavHasMore = page < pages; }
      else { state.aavHasMore = hasNext || list.length >= 100; state.aavPages = state.aavHasMore ? page + 1 : page; }
      return mapped;
    } finally { state.loading.aav = false; }
  }
  async function searchRemote(query) {
    const term = cleanText(query);
    if (term.length < 2) return { jav: [], aav: [] };
    const requests = await Promise.allSettled([
      getJSON(JAV_BASE + '/posts?per_page=50&page=1&search=' + encodeURIComponent(term)),
      getJSON(AAV_BASE + '/search?query=' + encodeURIComponent(term) + '&sort=newest&per_page=50&quality=all')
    ]);
    const javRaw = requests[0].status === 'fulfilled' ? requests[0].value : [];
    const aavRaw = requests[1].status === 'fulfilled' ? requests[1].value : [];
    const javList = Array.isArray(javRaw) ? javRaw : (javRaw.posts || javRaw.items || javRaw.results || []);
    const aavList = Array.isArray(aavRaw) ? aavRaw : (aavRaw.results || aavRaw.items || aavRaw.videos || []);
    const javItems = javList.map(mapJav).filter(x => x.remoteId);
    const aavItems = aavList.filter(raw => !looksLikeJav(raw)).map(mapAav).filter(x => x.remoteId);
    for (const item of javItems) {
      const local = (window.movieArray || []).find(m => m && m.type === 'jav' && !m.isRemote && ((m.code && normalizeKey(m.code) === normalizeKey(item.code)) || normalizeKey(m.title) === normalizeKey(item.title)));
      if (local) applyEnrichment(local.id, item); else mergeOne(item);
    }
    for (const item of aavItems) {
      const local = (window.movieArray || []).find(m => m && m.type === 'aav' && !m.isRemote && normalizeKey(m.title) === normalizeKey(item.title));
      if (local) applyEnrichment(local.id, item); else mergeOne(item);
    }
    return { jav: javItems, aav: aavItems };
  }
  async function getRemoteItem(provider, id) {
    const full = await getDetails(provider, id);
    const item = provider === 'apijav' ? mapJav(full) : mapAav(full);
    if (item && item.remoteId) { mergeOne(item); return item; }
    return null;
  }
  async function ready() {
    if (state.readyPromise) return state.readyPromise;
    state.readyPromise = (async () => {
      if (window.dataReady) await window.dataReady;
      const cache = readCache();
      if (cache) {
        state.javItems = Array.isArray(cache.javItems) ? cache.javItems : [];
        state.aavItems = Array.isArray(cache.aavItems) ? cache.aavItems : [];
        state.javPage = cache.javPage || 1; state.aavPage = cache.aavPage || 1;
        state.javPages = cache.javPages || 1; state.aavPages = cache.aavPages || 1; state.aavHasMore = cache.aavHasMore !== false;
        ingest();
      }
      const tasks = [];
      if (!state.javItems.length) tasks.push(loadJavPage(1).catch(e => console.warn('apiJAV unavailable:', e)));
      if (!state.aavItems.length) tasks.push(loadAavPage(1).catch(e => { state.aavHasMore = false; console.warn('AdultEmbed unavailable:', e); }));
      await Promise.all(tasks);
      ingest(); writeCache();
      return { jav: state.javItems, aav: state.aavItems };
    })();
    return state.readyPromise;
  }
  async function loadMore(type) {
    await ready();
    let added = [];
    if (type === 'jav' && state.javPage < state.javPages) added = await loadJavPage(state.javPage + 1);
    if (type === 'aav' && state.aavHasMore) added = await loadAavPage(state.aavPage + 1);
    ingest(); writeCache();
    return added;
  }
  async function getDetails(provider, id) {
    const url = provider === 'apijav' ? JAV_BASE + '/posts/' + encodeURIComponent(id) : AAV_BASE + '/videos/' + encodeURIComponent(id);
    const data = await getJSON(url);
    return data.video || data.item || data;
  }
  async function findMatch(type, query, localTitle) {
    const term = cleanText(query || localTitle);
    if (!term) return null;
    try {
      if (type === 'jav') {
        const url = JAV_BASE + '/posts?per_page=10&page=1&search=' + encodeURIComponent(term);
        const response = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!response.ok) return null;
        const data = await response.json();
        const list = Array.isArray(data) ? data : (data.posts || data.items || data.results || []);
        const q = normalizeKey(term), titleKey = normalizeKey(localTitle);
        const raw = list.find(x => (x.code && normalizeKey(x.code) === q) || (titleKey && normalizeKey(x.title) === titleKey));
        if (!raw) return null;
        return mapJav(raw);
      }
      const url = AAV_BASE + '/search?query=' + encodeURIComponent(term) + '&sort=newest&per_page=20&quality=all';
      const data = await getJSON(url);
      const list = Array.isArray(data) ? data : (data.results || data.items || data.videos || []);
      const q = normalizeKey(localTitle || term);
      const raw = list.find(x => !looksLikeJav(x) && q && normalizeKey(x.title) === q);
      if (!raw) return null;
      return mapAav(raw);
    } catch (e) {
      console.warn('Could not match existing local item with provider:', e);
      return null;
    }
  }
  function applyEnrichment(localId, match) {
    const local = (window.movieArray || []).find(item => item && String(item.id) === String(localId));
    if (!local || !match) return null;
    applyEnrichmentToLocal(local, match);
    try {
      const saved = JSON.parse(localStorage.getItem('uniplex_local_enrichment_v1') || '{}') || {};
      saved[localId] = match;
      localStorage.setItem('uniplex_local_enrichment_v1', JSON.stringify(saved));
    } catch (_) {}
    return local;
  }
  function find(id) {
    return window.movieData && window.movieData[id] ? window.movieData[id] : null;
  }
  window.UniplexCatalog = { ready, loadMore, getDetails, getRemoteItem, searchRemote, findMatch, applyEnrichment, find, normalizeKey, getState: () => state };
})();
