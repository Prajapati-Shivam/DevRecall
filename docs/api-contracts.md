# Public activity import contract

This is the proposed Stage 3 interface. Only a user-initiated import contacts the server. The browser queues up to five projects serially, sends one request per project and associates each result with its initiating scope. Demo activity uses a local fixture.

## Browser request

`POST /api/activity` accepts same-origin JSON up to 4 KiB. Reject other methods, cross-origin browser requests, extra keys and invalid values before any upstream call. Construct an explicit request from these fields. Never spread workspace state into a request.

```json
{
  "owner": "fictional-lab",
  "repo": "lantern",
  "branch": "feature/export",
  "author": "demo-writer",
  "start": "2026-03-02",
  "end": "2026-03-08",
  "timeZone": "America/New_York",
  "publicPersonalProject": true
}
```

The example is synthetic. Use it only with mocks. Require the developer to confirm this is an eligible public, non-employer project. Visibility metadata alone cannot establish that distinction.

| Field | MVP validation |
| --- | --- |
| owner, author | 1–39 ASCII letters, digits or hyphens, beginning and ending with an alphanumeric character. Require a login. Reject URLs, email and leading @. |
| repo | 1–100 ASCII letters, digits, dots, underscores or hyphens. Reject dot segments and a trailing .git suffix. |
| branch | Case-sensitive, 1–200 ASCII characters, slash-separated segments of letters, digits, dots, underscores or hyphens. Reject empty or dot-prefixed segments, double dots, trailing dots, .lock suffixes, leading hyphens and refs/ prefixes. Reject unsupported names explicitly. |
| start, end, timeZone | Real YYYY-MM-DD calendar dates in order, 1–31 days inclusive, supported named IANA zone or UTC. Validate the padded UTC query falls within 1970–2099. See [calendar rules](reporting-and-privacy.md). |
| publicPersonalProject | Literal true. Confirm again when coordinates change. |
| expectedRepoId, expectedAuthorId | Optional positive safe integers on first use. Include the previously resolved IDs on refresh and reuse the resolved author ID across the batch. Stop on identity changes until the user reviews the selection. |

## Server to GitHub

Allow only HTTPS GET requests to `api.github.com` using the paths below. Encode validated path segments separately. Build query parameters with URLSearchParams. Disable redirects, retries and caching. Use a DevRecall user agent, JSON media type and explicit API version `2026-03-10`. Never forward client headers, cookies or credentials. The MVP uses anonymous public reads. [GitHub versioning](https://docs.github.com/en/rest/about-the-rest-api/api-versions)

1. `/repos/{owner}/{repo}` must return the requested coordinates (case-insensitive), a valid ID, private false and visibility public. Reject redirects, identity changes, missing fields and inaccessible repositories before reading activity. [Repository lookup](https://docs.github.com/en/rest/repos/repos#get-a-repository)
2. `/users/{author}` must return the selected login (case-insensitive) and a valid numeric account ID. Discard other profile fields. [User lookup](https://docs.github.com/en/rest/users/users#get-a-user)
3. `/repos/{owner}/{repo}/git/ref/heads/{branch}` must return exactly the requested heads ref and a commit object with a 40-character hex SHA. Pin all pages to it. A missing head is unavailable. Only classify a repository as empty if GitHub explicitly identifies that condition. [Reference lookup](https://docs.github.com/en/rest/git/refs#get-a-reference)
4. `/repos/{owner}/{repo}/commits` uses sha set to the pinned head, since and until in UTC, per_page 100 and page starting at 1. Filter the bounded result by linked account ID on the server. This permits counting unlinked authors, at the cost of reaching the cap sooner on busy projects. Exclude all other users from the response. [Commit list](https://docs.github.com/en/rest/commits/commits#list-commits)

Fetch up to five pages (500 candidates, eight total upstream calls per project). Use the presence of a valid next relation in the Link header to advance the page number locally. Never fetch an embedded URL. A missing next relation ends a valid traversal. Treat malformed pagination, repeated pages or a next relation at the cap as limited coverage. Limit decoded bodies to 2 MiB each, individual requests to 5 seconds and the entire project to 20 seconds including body reads. Abort on client cancellation. [Pagination](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api)

## Response and failure behavior

Return JSON with `Cache-Control: no-store`. This fictional example shows a successful traversal with incomplete attribution. Echo the validated scope without the eligibility flag or expected IDs.

```json
{
  "scope": {
    "owner": "fictional-lab", "repo": "lantern", "repoId": 41,
    "branch": "feature/export", "head": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "author": "demo-writer", "authorId": 17,
    "start": "2026-03-02", "end": "2026-03-08", "timeZone": "America/New_York"
  },
  "activity": [
    {
      "sha": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      "committedAt": "2026-03-08T07:00:00Z",
      "subject": "fix(csv): quote multiline fields", "flags": [],
      "category": "fix"
    }
  ],
  "coverage": {
    "state": "partial", "reasons": ["unmatched_author"],
    "pages": 1, "matched": 1, "unmatched": 2, "invalid": 0
  }
}
```

All activity rows inherit repository and linked author identity from scope. Derive source references from validated scope and SHA. Project upstream JSON into this allowlist immediately. Never retain or forward raw payloads, author emails, messages beyond the sanitized subject, profile details, verification payloads or response links.

- **200 complete** requires an exhausted traversal with no known loss. Zero rows here means no matching activity observed. A confirmed empty repository can have a null head, zero pages and an explicit empty-repository explanation.
- **200 partial** keeps usable rows with reasons such as unmatched_author, invalid_record, page_limit, body_limit, pagination, rate_limit, timeout or upstream_failure. Include all applicable reasons even for zero matches. If a later page fails, preserve validated earlier pages. A malformed list envelope before any usable page is an error.
- **Unavailable** uses a non-2xx response with a stable code, optional field and optional retryAfterSeconds. The browser supplies the original scope, zero records and unavailable status. Use unqueried for canceled, deferred or stale scopes. Show each project separately through export. Only a complete result can support an unqualified empty state.

| HTTP status | Meaning and recovery |
| --- | --- |
| 400, 403, 405, 413, 415 | Invalid input, origin or eligibility, method, size or media type. Correct the request locally. |
| 404 | Repository unavailable, unknown account or missing branch. Identify the failing step without disclosing private visibility. |
| 409 | Repository or account changed, moved project, ambiguous empty repository or ref conflict. Review and reselect. |
| 429 | Throttled. Pause remaining projects and show the retry delay. |
| 502, 504 | Upstream failure, invalid response or budget exhausted. Retry explicitly, optionally with a narrower period. |

For upstream 429 or a 403 with rate-limit evidence, use Retry-After seconds, then the reset epoch when exhausted, otherwise wait at least 60 seconds. Propagate the delay in partial coverage too. Treat unrelated upstream access denial as unavailable. Stop further requests during cooldown and increase the delay on repeated secondary limits. Handle exhausted quota on successful pages before the next call. [GitHub rate-limit guidance](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#handle-rate-limit-errors-appropriately)

Use bounded per-instance concurrency and host-level throttling before public release. Validate the hosting controls in Deploy. Per-request limits alone cannot protect a shared anonymous quota across instances. No endpoint accepts note text, drafts, arbitrary URLs or tokens. Exclude raw errors and request bodies from logs.
