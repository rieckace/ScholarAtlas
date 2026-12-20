# Publishing and deployment

## Put the project on GitHub

Create an empty repository in your GitHub account. Leave the README, license and ignore-file options unchecked because the project already has files. Extract the ZIP and open a terminal inside the folder containing package.json. Replace the sample repository URL with your own.

```sh
git init -b main
git add .
git status --short
git commit -m "Add ScholarAtlas scholarship discovery and application tracker"
git remote add origin https://github.com/YOUR_USERNAME/ScholarAtlas.git
git push -u origin main
```

Review the staged files before committing. Never include real keys, exported profiles or local databases. Use a new branch if importing into an existing repository and review the differences before merging. GitHub Pages alone cannot run the Worker or D1 database.

## Deploy your own Worker

Use a separate Cloudflare account or project you control. This package contains no existing hosting ID or database credentials.

1. Install packages with `npm ci` and run `npm run check`.
2. Sign in with `npx wrangler login` and run `npx wrangler d1 create scholaratlas`.
3. Replace the all-zero database ID in wrangler.jsonc with the generated ID. Keep the binding name DB. Choose a unique Worker name if necessary.
4. Apply the migration and publish the compiled app.

```sh
npx wrangler d1 migrations apply DB --remote
npm run build
npx wrangler deploy
```

5. Create two distinct random keys, each at least 32 characters long. Set them at the interactive prompts.

```sh
npx wrangler secret put ATLAS_OWNER_KEY
npx wrangler secret put ATLAS_JOB_KEY
```

6. Open your Worker URL. Check guest discovery, then select Unlock with the owner key. Save a test opportunity, reload and unlock again to verify persistence. Check that the guest workspace remains separate. Avoid entering private keys on deployments you do not control.

## Schedule directory checks

The optional [daily workflow](../.github/workflows/daily.yml) runs at 01:30 UTC, corresponding to 07:00 India time. GitHub may delay scheduled jobs. It skips refreshes until configured.

Under GitHub repository settings for Actions, create a variable named ATLAS_URL with your own HTTPS Worker origin and a secret named ATLAS_JOB_KEY with the matching job key. Keep the owner key out of GitHub Actions. Limit changes to the workflow, its destination and the default branch to trusted maintainers.

Run **Refresh official directories** manually once. Look for a verified count in the run log, then check the daily scan time and source report in the dashboard. The script uses Python 3 and standard library modules. It checks all configured catalog pages and publishes a combined batch. Failed pages retain their prior entries. If all pages fail and no reviewed entries are supplied, the script exits without overwriting the feed.

## Add verified opportunities

For a one-off public listing, add an object to scripts/reviewed.json. Use a current official HTTPS page. Include name, country, provider, url and coverage. Optional fields include date in YYYY-MM-DD format, fund, fee, career, degree, lang, taught and rules. Omit uncertain fields. Entries in this file are resubmitted on every run. Review them regularly and remove stale material from the import list. Removing an entry stops new submissions and leaves prior feed history intact.

For an ongoing source, add an unused numeric key and official URL in app/sources.ts, implement an HTML parser for that key in app/extract.ts and add a test in tests/discovery.mjs. Respect provider access restrictions and request limits. Never post private scholarship documents or application records to the public feed.
