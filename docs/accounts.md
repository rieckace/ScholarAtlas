# ScholarAtlas 1.3 · Personal accounts

This update targets the standalone Worker from main at 18617e1. It keeps the existing database binding, domain, refresh job and owner login. No production settings change when you extract the files.

## Install on Windows

Start in the existing folder containing package.json. Run `git status --short` and keep any local changes safe. Switch to the feature branch before copying the files.

```sh
git switch main
git pull --ff-only
git switch -c feature/authentication
```

If the branch already exists, use `git switch feature/authentication`. Copy the contents of the extracted update folder here, merging folders and replacing matching files. Keep your existing wrangler.jsonc, .dev.vars and deploy script. Use Node 24.

```sh
npm ci
npm run check
```

## Local sign-in

1. In the [Clerk dashboard](https://dashboard.clerk.com/), create ScholarAtlas. Enable email with verification, password and Google for sign-up and sign-in. Use the default single-session flow and keep the standard session claims. Leave organizations and forced onboarding tasks disabled for this release.
2. In Development, open API keys. Copy only the publishable key beginning with pk_test_. In VS Code, create or edit .dev.vars beside package.json. Preserve other values. Replace the example below with your full key. Do not add a Clerk secret key. The publishable key is intentionally visible to the browser.
3. Run `npm run dev`. Open the printed address using localhost, usually http://localhost:8787. Wrangler applies migrations to a local database. Restart after changing .dev.vars.

```dotenv
CLERK_PUBLISHABLE_KEY=pk_test_REPLACE_ME
```

## Test before merging

- Browse Japan and Europe while signed out. Save one guest entry. Sign up with Google and confirm the account starts blank. Use **Copy existing work** before saving anything, preview the guest data and confirm. Reload and check the entry.
- Edit the profile, save, sign out and verify only the guest workspace is visible. Create a second account using a different email and password. Verify its profile and tracker start empty. Try email verification and password recovery. Sign back into the first account and confirm its profile persists.
- Check desktop and phone in separate sessions. Open two tabs of one account and change the same profile. A stale save must prompt you to export and reload. Keep exported files private.
- If you want to test the owner flow locally, use a throwaway long local owner key in .dev.vars. The local database starts empty. Never paste production owner credentials into a test site.
- Without the publishable key the app keeps working with guest and owner access. Test keys work only on localhost and 127.0.0.1. Preview hosts have sign-in disabled.

## Review and deploy

Review the files below with `git diff --cached --stat` after staging. Exclude .dev.vars, exports, real keys and local deployment scripts.

```sh
git add .env.example README.md app/account.ts app/copy.tsx app/globals.css app/login.tsx app/main.tsx app/page.tsx docs/accounts.md migrations/0002_accounts.sql package.json package-lock.json tests/accounts-api.mjs tests/local-api.mjs worker.ts
git diff --cached --stat
git commit -m "Add optional Clerk login and isolated D1 workspaces"
git push -u origin feature/authentication
```

Open a PR to main and wait for the checks. Before enabling sign-in, verify the production DB binding in wrangler.jsonc, confirm the correct Cloudflare account and back up D1 to a new private file outside Git. The following commands target the live database. Use a unique backup filename in a private location.

```sh
npx wrangler whoami
npx wrangler d1 export DB --remote --output=../scholaratlas-before-accounts.sql
npx wrangler d1 migrations list DB --remote
```

Confirm the export succeeded and only 0002_accounts.sql is pending on the existing installation. Resolve any unexpected migrations first. Apply the additive migration during a quiet period.

```sh
npx wrangler d1 migrations apply DB --remote
```

Merge the reviewed PR and let the existing Cloudflare production build finish. Check public search, owner unlock and the daily refresh with Clerk still disabled.

## Activate at scholaratlas.rikeshyadav.com.np

1. Follow [Clerk production setup](https://clerk.com/docs/guides/development/deployment/production) for scholaratlas.rikeshyadav.com.np. Use the DNS records shown for your instance. Set Clerk verification CNAMEs to DNS only in Cloudflare. Keep the existing Worker domain in place.
2. Configure [Google sign-in](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google) with your production Google OAuth credentials and Clerk's exact redirect URI. Keep the Google secret inside Clerk. Verify email sign-up, verification and password recovery settings in Production.
3. In Cloudflare, open Workers & Pages → scholaratlas → Settings → Variables and Secrets. Add CLERK_PUBLISHABLE_KEY as a runtime secret with the production pk_live_ value. The secret binding keeps it managed separately from Wrangler config. The app returns this public value to the browser. Leave ATLAS_OWNER_KEY and ATLAS_JOB_KEY unchanged. Deploy the setting. No GitHub Actions variable is needed.
4. Repeat the two-account checks on the real domain. Development accounts and local saves do not transfer. For your existing data, sign into the intended production account and choose **Copy existing work** before saving your profile. Preview with the original owner key, check the target email and confirm. Verify after reload. The old workspace stays accessible through **Owner unlock** while signed out. The copies do not sync with each other.
5. If necessary, remove CLERK_PUBLISHABLE_KEY and deploy the settings again. Reload. This hides sign-in and disables account access without deleting D1 data. Keep the account tables and restore the same Clerk instance to reconnect users.

## How it works and limits

The Worker derives the issuer and signing-key endpoint from the configured publishable key. It uses jose to verify signed Clerk session tokens with cached public keys. It checks issuer, time, origin and session ID before selecting a workspace by issuer and subject. It ignores account IDs sent by the browser. Offline signature verification means an issued token can remain valid until its expiry. The owner and daily job use separate authorization paths.

Clerk manages login. D1 holds one versioned workspace per account. Guest saves use local browser storage and remain on that device after sign-out. Avoid guest saves on shared devices. No automatic merge, document file upload or email notifications are included. Account deletion in Clerk does not erase D1 rows. Before inviting the public, publish a privacy notice, establish a verified deletion process and review retention and backups. Keep self-service account deletion disabled until cleanup is wired up.

If sign-in is missing, check /api/auth/config on the same host. A null publishableKey means the runtime key is missing, invalid or in the wrong environment. If sign-in works but loading fails, check the migration, normal session claims, Clerk DNS and Worker connectivity to the Clerk instance. Retry after fixing the cause. Signed-in saves never fall back to guest storage.
