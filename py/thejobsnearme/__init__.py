"""SDK for TheJobsNearMe job search and writing tools. https://thejobsnearme.com/developers"""
import json
import urllib.error
import urllib.parse
import urllib.request

__version__ = "0.3.0"
DEFAULT_BASE_URL = "https://thejobsnearme.com"


class TheJobsNearMeError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status, self.code = status, code


class TheJobsNearMe:
    def __init__(self, base_url=DEFAULT_BASE_URL, timeout=20, api_key=None):
        self.api_key = api_key
        self.base, self.timeout = base_url.rstrip("/") + "/api/v1", timeout

    def _request(self, path, body=None, method=None):
        headers = {"Accept": "application/json", "User-Agent": "thejobsnearme-python/" + __version__}
        if self.api_key:
            headers["Authorization"] = "Bearer " + self.api_key
        data = None
        if body is not None:
            data, headers["Content-Type"] = json.dumps(body).encode(), "application/json"
        try:
            with urllib.request.urlopen(urllib.request.Request(self.base + path, data=data, headers=headers, method=method), timeout=self.timeout) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            try:
                err = json.load(e)["error"]
            except Exception:
                err = {"code": "bad_response", "message": "HTTP %d" % e.code}
            raise TheJobsNearMeError(e.code, err["code"], err["message"]) from None

    def countries(self):
        return self._request("/countries")

    def search_jobs(self, country, query=None, location=None, work=None, listed=None, page=None, source=None):
        params = {"country": country, "query": query, "location": location, "work": work, "listed": listed, "page": page, "source": source}
        return self._request("/jobs?" + urllib.parse.urlencode({k: v for k, v in params.items() if v}))

    def draft_resume(self, name, **details):
        return self._request("/tools/draft_resume", {"name": name, **details})

    def draft_cover_letter(self, name, job_title, employer, examples, availability=None):
        body = {"name": name, "jobTitle": job_title, "employer": employer, "examples": examples}
        if availability:
            body["availability"] = availability
        return self._request("/tools/draft_cover_letter", body)

    def match_keywords(self, resume, posting):
        return self._request("/tools/match_keywords", {"resume": resume, "posting": posting})

    def get_job(self, job_id):
        return self._request("/jobs/" + urllib.parse.quote(job_id, safe=""))

    def find_locations(self, country, query=None):
        params = {"country": country, "query": query}
        return self._request("/locations?" + urllib.parse.urlencode({k: v for k, v in params.items() if v}))

    def list_guides(self):
        return self._request("/guides")

    def read_guide(self, slug):
        return self._request("/guides/" + urllib.parse.quote(slug, safe=""))

    def export_resume(self, name, format="md", **details):
        return self._request("/tools/export_resume", {"name": name, "format": format, **details})

    def tracker_add(self, title, url, tracker=None, employer=None, stage=None):
        body = {"tracker": tracker if tracker is not None or self.api_key else [], "title": title, "url": url, "employer": employer, "stage": stage}
        return self._request("/tools/tracker_add", {k: v for k, v in body.items() if v is not None})

    def tracker_update(self, tracker, job_id, stage):
        """Pass tracker=None with an api_key to change the synced tracker."""
        body = {"tracker": tracker, "id": job_id, "stage": stage}
        return self._request("/tools/tracker_update", {k: v for k, v in body.items() if v is not None})

    def tracker_remove(self, tracker, job_id):
        body = {"tracker": tracker, "id": job_id}
        return self._request("/tools/tracker_remove", {k: v for k, v in body.items() if v is not None})

    def tracker_list(self, tracker=None, stage=None, query=None):
        body = {"tracker": tracker, "stage": stage, "query": query}
        return self._request("/tools/tracker_list", {k: v for k, v in body.items() if v is not None})

    def get_tracker(self):
        return self._request("/account/tracker")

    def save_tracker(self, tracker, version):
        return self._request("/account/tracker", {"tracker": tracker, "version": version}, method="PUT")

    def delete_tracker(self):
        return self._request("/account/tracker", method="DELETE")
