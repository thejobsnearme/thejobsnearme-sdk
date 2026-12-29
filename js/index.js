export const DEFAULT_BASE_URL = 'https://thejobsnearme.com';

export class TheJobsNearMeError extends Error {
  constructor(status, code, message) { super(message); this.name = 'TheJobsNearMeError'; this.status = status; this.code = code; }
}

export class TheJobsNearMe {
  constructor({ baseUrl = DEFAULT_BASE_URL, fetch: fetcher = globalThis.fetch, timeoutMs = 20000, apiKey } = {}) {
    this.apiKey = apiKey;
    this.base = baseUrl.replace(/\/$/, '') + '/api/v1'; this.fetch = fetcher; this.timeoutMs = timeoutMs;
  }
  async request(path, body, method) {
    const res = await this.fetch(this.base + path, {
      method: method ?? (body ? 'POST' : 'GET'), signal: AbortSignal.timeout(this.timeoutMs),
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(this.apiKey ? { authorization: 'Bearer ' + this.apiKey } : {}) }, body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new TheJobsNearMeError(res.status, data?.error?.code ?? 'bad_response', data?.error?.message ?? `HTTP ${res.status}`);
    return data;
  }
  countries() { return this.request('/countries'); }
  searchJobs(params) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== '') q.set(k, String(v));
    return this.request('/jobs?' + q);
  }
  draftResume(details) { return this.request('/tools/draft_resume', details); }
  draftCoverLetter(details) { return this.request('/tools/draft_cover_letter', details); }
  matchKeywords({ resume, posting }) { return this.request('/tools/match_keywords', { resume, posting }); }
  getJob(id) { return this.request('/jobs/' + encodeURIComponent(id)); }
  findLocations(country, query = '') { return this.request('/locations?' + new URLSearchParams(query ? { country, query } : { country })); }
  listGuides() { return this.request('/guides'); }
  readGuide(slug) { return this.request('/guides/' + encodeURIComponent(slug)); }
  exportResume(details) { return this.request('/tools/export_resume', details); }
  trackerAdd(args) { return this.request('/tools/tracker_add', args); }
  trackerUpdate(args) { return this.request('/tools/tracker_update', args); }
  trackerRemove(args) { return this.request('/tools/tracker_remove', args); }
  trackerList(args = {}) { return this.request('/tools/tracker_list', args); }
  getTracker() { return this.request('/account/tracker'); }
  saveTracker(tracker, version) { return this.request('/account/tracker', { tracker, version }, 'PUT'); }
  deleteTracker() { return this.request('/account/tracker', undefined, 'DELETE'); }
}
