# Testing

## Unit

```bash
npm test
```

Covers the editor's form ↔ API payload mapping (empty fields are omitted, attributes are kept, lists are split) and role helpers.

## End-to-end

The suite drives the real stack: API, museum and CMS.

```bash
# backend repo
npm run db:reset                 # migrate + seed (105 entries, 4 dev users)
LOGIN_RATE_LIMIT=100 npm run dev # API on :4000
# frontend repo
npm run build && npm start       # museum on :3000
# this repo
npm run build && npm start       # CMS on :3001
npm run test:e2e
```

`tests/e2e/global-setup.ts` signs in once per role and stores the sessions (gitignored `.auth-*.json`). The 11 serial tests cover: login and failed login, dashboard, an editor creating and submitting an entry, drafts staying off the public site, editors being blocked from user management, reviewer approval and publisher publishing (then checking the museum shows it in Maithili), source creation and citation, media upload with type checking and permission, archive and typed-confirmation delete, and the audit trail. Run `npm run db:reset` afterwards to remove test entries (their slugs start with `e2e-`).

Raise `LOGIN_RATE_LIMIT` on the API for test runs only; production keeps the default of 10 per 15 minutes.
