# Stage 2 — DevRecall architecture

A developer chooses a public GitHub scope, examines the returned evidence, and decides what to share. Only the import needs an application server. The browser owns notes, report edits and exports. The [requirements](01-understand.md) define success, and the [implementation plan](implementation-plan.md) maps each requirement to a milestone.

## Components and trust boundaries

```mermaid
flowchart TB
    subgraph Browser
        Scope["Projects and import controls"]
        Demo["Bundled demo"]
        Store[("Local notes, settings and drafts")]
        Timeline["Timeline and coverage"]
        Draft["Report builder and preview"]
        Export["Clipboard or file"]
        Demo --> Timeline
        Store --> Timeline
        Timeline --> Draft
        Draft <--> Store
        Draft --> Export
    end
    subgraph Server["Next.js server"]
        Route["POST /api/activity"]
        Adapter["GitHub adapter"]
        Route --> Adapter
    end
    Scope -->|Scope only| Route
    Adapter -->|Validated activity and coverage| Timeline
    Adapter <-->|Public metadata| GH["GitHub REST"]
```

- Next.js App Router serves a stable shell. Use strict TypeScript, Tailwind CSS, shadcn/ui controls and Lucide icons with accessible labels. Hydrate a client workspace once. Bundle demo data and essential UI locally so switching views works offline after loading. Use no remote fonts, avatar requests or analytics.
- The server route accepts one explicit project query. Validate both directions with Zod. Keep upstream requests, limits and sanitization in a server-only adapter with an injectable fetch function for fixtures. Return the narrow [API contract](api-contracts.md) with caching disabled.
- Pure TypeScript functions accept validated records and explicit configuration. Separate identity and date filtering, deduplication, categorization, report assembly and serialization. Keep browser APIs, network access, wall-clock reads and random IDs outside these functions. The later digest command shares them.
- A browser persistence module validates and replaces a versioned local snapshot. Keep fetched timelines in memory. Persist only selected project settings, notes, preferences and the user's working draft, including its embedded evidence. See [reporting and privacy](reporting-and-privacy.md).

## One import through review

```mermaid
sequenceDiagram
    actor User
    participant UI as Browser
    participant API as Import route
    participant GH as GitHub
    User->>UI: Select public project and scope
    UI->>API: Validated scope only
    API->>GH: Check visibility and repository ID
    alt Public and eligible
        API->>GH: Resolve login and exact branch head
        loop Bounded pages at pinned SHA
            API->>GH: List commits in time window
            GH-->>API: Metadata and pagination
            API->>API: Project fields, match ID, filter dates
        end
        API-->>UI: Records and coverage per project
    else Unavailable
        API-->>UI: Safe error and recovery action
    end
    UI->>UI: Combine with local notes
    User->>UI: Check sources and edit draft
    UI-->>User: Reviewed export with references
```

Each run snapshots its scope. Cancel superseded requests and reject late responses by run ID. Replace a project's previous results as a unit. Keep a failed refresh visibly separate from earlier snapshots. Never mix fresh results with stale rows. A changed branch, author, timezone or expanded date range requires another import for the affected project. A narrower period can filter the existing result while retaining its coverage warnings.

## Data model

Use discriminated unions for provenance and outcomes. Treat remote numeric IDs as positive safe integers, SHAs as full lowercase hex and calendar dates as validated ISO date strings. Persist records as JSON. These are proposed domain fields.

| Record | Fields and invariants |
| --- | --- |
| Workspace | Mode (demo or public), projects, active scope, per-project import snapshots, notes, preferences and one active draft per mode. Demo IDs and data are isolated from public records. |
| Project | Stable repository ID, canonical owner and name, and chosen branch. Resolve the ID on first successful lookup. Keep an unresolved selection separate until validated. A synthetic project has its own prefixed ID. |
| Reporting scope | Sorted project and branch pairs, explicit author login and resolved account ID when available, inclusive start and end, IANA zone, week start and format. Bind successful snapshots to each head SHA. |
| Git activity | Repository ID plus SHA as key, linked author ID and login, committed instant, sanitized subject, category, subject flags and commit reference. Compute local day from scope. |
| Manual note | Local UUID, revision, project ID, local day, kind, text and optional duration in whole minutes. Kinds include work, research, debugging, testing, meeting, blocker and next step. |
| Source reference | Git uses repository ID, canonical coordinates and full SHA. Notes use local ID and revision. Demo sources resolve to fixture details. Build links from validated fields at display time. |
| Coverage | Per project, include requested scope, optional head, state, reasons, completed page count, matched count, excluded unmatched and invalid counts, and optional retry delay. Track unqueried projects explicitly. |
| Summary entry | Stable source key, day, project, section, original generated text, source reference, optional edited text and optional user-supplied minutes. Preserve the distinction between original and edited content. |
| Draft | Format, scope snapshot, coverage snapshots, ordered entries and revision. Keep the saved draft independent of the latest timeline refresh. |
| Export | Format (Markdown, text or CSV), deterministic filename, MIME type and UTF-8 content derived from a reviewed draft. A clipboard action uses the text serializer. |
| Preferences | Theme, timezone, week start, last selected projects, branch choices and author selection. Validate referenced IDs on load. |

## Interaction design

| Surface | Primary actions and feedback |
| --- | --- |
| Dashboard | Open the labeled demo or choose projects. Show selected dates, scope, factual counts and import state. Provide direct paths to supporting records. |
| Projects | Add or remove public coordinates, set branch and author, choose dates and zone, confirm eligibility and import. Show progress, cancellation, per-project failures and safe retry. |
| Timeline | Group by local day and project. Search plain text, combine category, project and date filters, reverse date order, inspect references and distinguish empty filters from failed imports. |
| Note editor | Enter project, day, kind, text and optional duration. Show validation inline, save explicitly and confirm deletion. |
| Reports | Choose format, projects and period independently of search. Show the effective scope before generation. Edit entries alongside sources and warnings, preview copy/download content and confirm replacement. |
| Settings | Review local data, change theme, timezone and week start, reset preferences or clear all DevRecall data with confirmation. |

Provide visible focus, native labels, predictable tab order, focus restoration after dialogs and live announcements for progress and errors. Keep warnings readable without color. Stack filters and wrap long content at 360 CSS pixels. Render timeline results in batches of 50 with an accessible load-more control. Derive totals and reports from all scoped records.

## Trade-offs and delivery

| Decision | Benefit | Cost and alternative |
| --- | --- | --- |
| Deterministic templates | Reproducible, source-linked output and identical logic for CLI and browser | Less fluent prose. LLM rewriting adds variable output, verification effort and potential disclosure. |
| Browser storage | No sign-in or server-side note database. Local edits work offline. | Browser clearing, quotas and shared profiles affect retention. A hosted database enables sync and adds account, deletion and access-control duties. |
| Public-only anonymous GitHub reads | No user OAuth grants or stored tokens. A small reviewable set of endpoints. | Shared request limits and incomplete attribution. OAuth could increase quota and broaden access, adding credential lifecycle and permission risk. |

Target Vercel with a Node.js route and no database. Verify time and response budgets against the chosen deployment configuration before release. Keep CI, a reusable CLI and optional weekly Markdown artifacts in Automate. Public sharing, remote workflow changes, deployment and scheduling require explicit approval.
