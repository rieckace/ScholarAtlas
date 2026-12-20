# Install the worldwide discovery update

This is an overlay for the ScholarAtlas repository at commit cea7cf0. Keep your current project and local deployment settings. No database migration is required.

1. Back up uncommitted work and check git status. Extract the ZIP outside the repo. Copy the contents of ScholarAtlas-v1.2-Update into the existing folder containing package.json. Merge folders and replace the files in this update only. Do not remove other files.
2. Check that your local wrangler.jsonc still contains the existing D1 database ID, the DB binding and the correct custom domain. Stop if it has the all-zero placeholder. Do not create a replacement production database. Keep keys.json outside Git.
3. Run the following in that folder with Node 24, one command at a time. Stop on errors.

~~~sh
npm ci
npm run check
npm run dev
~~~

4. Visit the local address shown in the terminal. Follow the checks in [the roadmap](roadmap.md). The development database starts empty. Stop the dev server with Ctrl+C.
5. Review the modified files with git status and git diff. If Cloudflare builds on push, confirm the production config has the correct DB and hostname and the build uses npm run build. Review the local production config separately before staging it if the remote still has placeholder values. Keep all keys in Cloudflare secrets. Do not replace the production bindings with placeholders.
6. For manual publishing from the configured local project, confirm the account and build first.

~~~sh
npx wrangler whoami
npm run build
npx wrangler deploy --dry-run
npx wrangler deploy
~~~

7. Run Refresh official directories on GitHub after the Worker is updated. Confirm that the saved feed includes the new sources and the site still supports guest and owner access. Existing GitHub Actions secrets remain in place.
8. Commit the reviewed application changes. Stage only the intended files. Coordinate with any automatic deployment triggered by pushing to main.

~~~sh
git add app/extract.ts app/globals.css app/monitor.ts app/page.tsx app/places.ts app/sources.ts package.json package-lock.json tests/places.mjs README.md docs/roadmap.md docs/upgrade-1.2.md
git diff --cached --stat
git commit -m "Add worldwide destination browsing and profile-based suggestions"
git push origin main
~~~

If a release check fails, restore the previous Worker release and revert the application commit. The update does not change the database schema. Review any newly stored feed records separately.
