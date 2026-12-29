# thejobsnearme

SDK and `tjn` command line for [TheJobsNearMe](https://thejobsnearme.com/developers). No key needed, except for the tracker synced to your account.

```sh
npm install -g https://thejobsnearme.com/downloads/thejobsnearme-0.3.0.tgz
tjn search US engineer --location "Austin, Texas"
```

```js
import { TheJobsNearMe } from 'thejobsnearme';
const tjn = new TheJobsNearMe();
const { jobs } = await tjn.searchJobs({ country: 'GB', query: 'engineer' });
```

The writing tools arrange only what you send and store nothing. Only a tracker you choose to sync is stored.

## Everything else

`searchJobs({ country: 'SE', source: 'official' })`, `getJob(id)`, `findLocations(country, query)`, `listGuides()`, `readGuide(slug)`,
`draftResume`, `exportResume`, `draftCoverLetter`, `matchKeywords`, `trackerAdd`, `trackerUpdate`, `trackerRemove`, `trackerList`.

CLI: `tjn job`, `tjn locations`, `tjn guides`, `tjn guide`, `tjn export`, `tjn track`. Run `tjn help`.

## Synced tracker

Create a key at https://thejobsnearme.com/user. JavaScript: `new TheJobsNearMe({ apiKey })`. Python: `TheJobsNearMe(api_key=...)`. CLI: `tjn login <key>` or set `TJN_API_KEY`.
