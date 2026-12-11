# API integration

The CMS is a browser client of the Mithilangan API (`/api/v1`). All calls go through `src/lib/api.ts`.

- **Base URL**: `NEXT_PUBLIC_API_URL`.
- **Auth**: `POST /auth/login` sets the httpOnly cookie `mth_session` (JWT, 12 h). Every request uses `credentials: 'include'`. `GET /auth/me` restores the session on load; `POST /auth/logout` clears it.
- **CSRF**: every write sends the header `X-Mithilangan-Client: cms`. The API rejects cookie-authenticated writes without it, and a cross-site form can't set custom headers.
- **Errors**: the API answers `{ error: { code, message, details? } }`. The client throws an `ApiError` carrying status and message; 401 sends the user to `/login?next=…`.

## Endpoints used

| Area | Endpoints |
|---|---|
| Session | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Dashboard | `GET /admin/dashboard` |
| Entries | `GET/POST /admin/entries`, `GET/PATCH/DELETE /admin/entries/:id`, `POST /admin/entries/:id/transition`, `GET /admin/entries/:id/preview`, `GET /admin/entries/:id/revisions`, `POST /admin/entries/:id/revisions/:rid/restore`, `GET /admin/lookup/entries` |
| Sources | `GET/POST /admin/sources`, `PATCH/DELETE /admin/sources/:id` |
| Media | `GET /admin/media`, `POST /admin/media/upload` (multipart), `POST /admin/media/external`, `PATCH/DELETE /admin/media/:id` |
| Users | `GET/POST /admin/users`, `PATCH /admin/users/:id` |
| Audit | `GET /admin/audit` |
| Taxonomy | `GET /taxonomy` (public) |

The full contract is in the API's OpenAPI document at `/api/v1/openapi.json` (browsable at `/api/v1/docs`) and in `PROJECT-OPERATIONS/API-CONTRACT.md`.
