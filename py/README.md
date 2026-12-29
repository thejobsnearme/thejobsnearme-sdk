# thejobsnearme

```sh
pip install thejobsnearme
```

```python
from thejobsnearme import TheJobsNearMe
jobs = TheJobsNearMe().search_jobs("US", query="engineer", location="Austin, Texas")["jobs"]
```

Also: `get_job`, `find_locations`, `list_guides`, `read_guide`, `draft_resume`, `export_resume`, `draft_cover_letter`, `match_keywords`, `tracker_add`, `tracker_update`, `tracker_remove`, `tracker_list`. Pass `source="official"` to `search_jobs` for US, SE, DE and CZ official feeds.

## Synced tracker

Create a key at https://thejobsnearme.com/user. JavaScript: `new TheJobsNearMe({ apiKey })`. Python: `TheJobsNearMe(api_key=...)`. CLI: `tjn login <key>` or set `TJN_API_KEY`.
