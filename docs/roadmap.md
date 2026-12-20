# ScholarAtlas product roadmap

The public catalogue works without an account. A profile changes the ordering and explains suggestions. Only explicit filters should narrow the browse results. A listing is never a promise of eligibility or funding.

## 1 · Worldwide discovery — v1.2 release candidate

Search destinations or choose a continent, then a country. Combine a destination with keywords and the existing funding, fee, language, degree and career filters. Default results show all non-expired listings, including unknown deadlines. With a saved profile, Recommended and Profile fit group suggestions and alternatives. Sorting alphabetically or by deadline gives a single ordered list. Profile matches is an optional narrower view.

Regional records stay separate until an official programme page names host countries. Some destinations belong to more than one region, so regional counts can overlap. Countries with no matching records have no chip. Source coverage is incomplete. The sample counts below describe a local test, not a fixed catalogue.

Release check
- Search Japan with and without a profile. Change the profile's preferred country and confirm that other Japanese listings remain accessible.
- Search Europe, inspect the country counts, choose Germany, then reset. No programme tagged only Europe should appear as German.
- Verify combinations of search and filters, the zero-results recovery action, saving, comparison and returning to a saved profile on a narrow phone.
- Check the first successful scheduled refresh after release. Inspect the source report and verify that existing saved IDs still resolve.

## 2 · Accounts and private workspaces

Start with a managed identity provider and verified email or Google sign-in. Decide on provider and account recovery before coding. Keep anonymous discovery. Replace the single owner workspace with per-user records. Derive user identity on the server from the signed-in session. Enforce ownership on every read and write, including exports and alerts.

Use a stable user ID and separate profiles, bookmarks, applications, checklist progress and notification settings. Store document readiness only at first. Use secure session cookies, request forgery protection, rate limits and revocable sessions. Keep keys off the client. Provide sign-out, export and deletion.

Migration requires a backup and a verified owner claim. Never let the first signup inherit the existing owner data. Offer an explicit preview and merge for browser saves, preserve existing records on conflicts and keep a rollback path. Clear private UI state on logout.

Exit test — two users save the same scholarship with different notes and statuses. Neither user can see or change the other's records. A returning user sees the same workspace on a second device. Guests cannot access private records.

## 3 · Reusable profile and application drafts

Store personal and academic details once, including citizenship separately from country of study, qualification, grading scale, graduation date, languages, evidence, destinations, budget and field. Pre-fill each new internal application using a profile snapshot. Keep overrides per application. Editing a draft must never change the base profile. When the base profile changes, offer a field-by-field update for existing drafts. Never silently change submitted records. Provide a copy-ready summary for external portals. Require explicit consent before any future external data transfer.

Exit test — update a phone number in one draft, edit the base profile and reopen a second draft on another device. Each value must match the user's chosen scope.

## 4 · Evidence and coverage

Expand country by country, starting with Japan and the programme websites behind Erasmus Mundus. Track award and intake separately. Store host country lists, scholarship and admission deadlines, time zones, fees for each application stage, MOI conditions, nationality restrictions, required credits and funding components. Keep official URLs and field-level evidence with a verification date. Distinguish an automated fetch from human verification. Label unknowns, stale records and missing deadlines. Add an administrator review queue, source health monitoring, correction reports and a way to request missing destinations. Review the DAAD source.

Exit test — expired or unconfirmed calls cannot be labelled open. General programme rules cannot establish that a particular intake is funded or free. A failed source never erases saved history.

## 5 · Recommendations and notifications

Separate hard eligibility rules, preferences and unknowns. Show which evidence supports a match, which requirements conflict and what to check. Keep alternatives visible. Support saved searches and independent controls for each user's daily digest, new awards, reopened calls, date changes and deadline reminders. Use consent-based email first, then optional web push. Schedule reminders at 30, 15, 7, 2 and 0 days with time zones, deduplication, unsubscribe and suppression after submission. The GitHub refresh job writes public data only. Run private matching inside the application backend.

Exit test — two users with different subscriptions see different alerts. Reprocessing a batch sends no duplicates. A changed date invalidates obsolete reminders.

## 6 · Public discovery and 3D globe

Create shareable scholarship, country and region pages, with accessible navigation and correction links. Give the globe the same filters, counts and selected destination as the list. Load it on demand and support reduced motion, keyboard navigation and a lightweight list fallback. Avoid precision markers for regional-only awards.

Exit test — choosing Japan on the globe and searching Japan return the same IDs. Search works with WebGL disabled.

## 7 · Source-backed assistant

Start read-only. Translate questions to filters, retrieve matching records, cite the official evidence per claim and flag unknown fields. Ask permission before using private profile data and keep other accounts out of retrieval. Never automatically submit an application. Evaluate incorrect claims, prompt injection in source pages and cross-account isolation before launch.

Exit test — the assistant can explain a recommendation with citations, identify missing evidence and decline to invent a deadline or waiver.

## Measures to review after each release

Track coverage by country, listings with verified deadlines, fees and English evidence, failed sources, searches with zero results and time to first save. Use aggregate metrics and avoid logging raw profiles, personal searches or document contents.
