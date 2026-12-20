# ScholarAtlas

Find master's funding, compare eligibility requirements and track deadlines in one workspace.

## Optional personal accounts · v1.3.0

Follow the [Clerk setup and upgrade guide](docs/accounts.md) to enable sign-in. Anyone can browse. Signed-in students get separate D1 workspaces for profiles, saved opportunities, applications and checklists. Before the first save, use **Copy existing work** to preview and copy a guest or owner workspace.

## Worldwide discovery

Try Japan, Europe or Japan sustainability. Choose a continent to compare country counts. Save your preferences to see suggestions and alternatives together. The catalogue includes regional listings with unknown host countries. See the [product roadmap](docs/roadmap.md) and [upgrade guide](docs/upgrade-1.2.md).

![ScholarAtlas discovery page with search, funding filters and three scholarship cards](docs/discovery.jpg)

*The screenshot shows the original hosted edition. The owner key still opens the original private workspace. Counts change as providers update their listings.*

## Mobile app

<p>
  <img src="docs/mobile-install.png" width="285" alt="Installation help for Android and iPhone" />
  <img src="docs/mobile-documents.png" width="285" alt="Mobile document readiness checklist" />
</p>

[Deploy the Worker and database](docs/deploy.md) at the root of an HTTPS origin. Open that address on your phone and tap **Install app**. If the browser does not show an installation prompt, follow the in-app instructions.

- **Android** — In Chrome, use the menu to install the app or add it to your home screen.
- **iPhone** — In Safari, tap Share, then Add to Home Screen. Enable Open as Web App if available and tap Add.

The app needs an internet connection. Opening it or returning to it checks the latest saved feed. Reconnecting also retries the official directories. The app keeps the current search, filters and open forms during these updates.

**Feed checked** shows the last successful feed request in device time. **Daily scan** shows when the server saved a batch in India time. A successful request can still return yesterday's scan. Check **Source report** for individual failures.

To refresh while the app is closed, [configure GitHub Actions](docs/deploy.md#schedule-directory-checks). The workflow targets 7 AM India time and skips runs until you configure the Worker URL. The repository starts with an empty database. Use **Unlock** on your own deployment to access the private workspace across devices. Browser-only guest saves may be separate in the installed app.

## What you can do

- Search 23 configured university and government sources, including ten Erasmus Mundus catalog pages. Inspect retrieval failures in **Source report**.
- Narrow the list by country, funding, application fee, language evidence, degree and career interests. Compare up to four options.
- Review the original source before applying. A directory entry can remain online after funding closes. Unknown fees, dates and language waivers need confirmation.
- Bookmark programs, add opportunities, record decisions and manage application-specific checklists. Document tracking records readiness only.
- Follow new matches, updated deadlines and expired calls. The in-app alert list highlights reminders at 30, 15, 7 and 2 days and on the due date, using India time.

## Run locally

Use Node.js 24 and npm. From the extracted project directory run

```sh
npm ci
npm run dev
```

Open the URL printed by Wrangler. The command builds the React application, applies local D1 migrations and starts a local Worker. Run it again after frontend changes. Internet access is required to retrieve provider pages. Local development uses its own database.

Visitors can use a browser-only workspace immediately. For server persistence, copy `.env.example` to `.dev.vars`, set separate random owner and job keys, restart the server and select **Unlock**. The visitor workspace stays in that browser. Unlocking opens a separate shared owner workspace. Use **Lock** when finished.

## How it works

```mermaid
flowchart TD
  UI[React dashboard] --> API[Cloudflare Worker]
  API -->|Live checks| Sources[Official provider pages]
  Sources --> Parse[Source-specific parsers]
  Parse --> UI
  Job[GitHub Actions] -->|Scheduled checks| API
  Job -->|Authorized batch| Merge[Merge and track changes]
  Merge --> Watch[(D1 public feed)]
  Watch --> API
  API -->|Verified Clerk session| Accounts[(D1 account workspaces)]
  API -->|Owner access| Private[(D1 workspace)]
  UI -->|Guest mode| Browser[Browser storage]
```

The public feed holds the latest combined snapshot, first and last seen dates, and the previous deadline when it changes. If a provider fails, the most recent successful entry stays available. The filters and profile ranking run in the browser. Matching is a heuristic and does not predict admission.

## Verify the build

```sh
npm run check
npm run db:local
```

The checks exercise installation assets, launch events, reconnects, extraction, missing evidence, deduplication, deadline cycles and reminders. They build the UI, bundle the Worker in dry-run mode and test its HTTP handlers in Miniflare with a temporary D1 database. No production credentials are required.

## Repository guide

| Path | Purpose |
| --- | --- |
| [app/page.tsx](app/page.tsx) | Search, profile, comparison, applications and checklists |
| [app/sources.ts](app/sources.ts) | Allowlisted provider URLs |
| [app/extract.ts](app/extract.ts) | Source-specific HTML extraction |
| [app/monitor.ts](app/monitor.ts) | Merging, matching and reminders |
| [worker.ts](worker.ts) | HTTP routing and static assets |
| [migrations](migrations) | D1 schema |
| [scripts/refresh.py](scripts/refresh.py) | Scheduled ingestion and readback |
| [API and storage](docs/api.md) | Endpoint contracts, access and record limits |
| [Deployment](docs/deploy.md) | GitHub setup, Cloudflare and daily refresh |

## Scope

This is an independent edition of an existing ChatGPT Sites application. It starts with a blank profile and no imported application records. Its optional GitHub Actions workflow refreshes configured directories and reviewed public entries. The original hosted service's wider ChatGPT web searches, sign-in and private ChatGPT notifications stay with that service. This repository provides in-app alerts.

Anyone with the owner key can access the original workspace. Individual accounts use Clerk identities and separate D1 rows. The source parsers depend on provider HTML and may need maintenance when websites change.


## License

The project uses the [MIT License](LICENSE). Third-party dependencies retain their own licenses.
