# CMS environment

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | `http://localhost:4000` (prod: `https://<api>.onrender.com`) | API base URL, called from the browser with `credentials: 'include'` |
| `NEXT_PUBLIC_SITE_URL` | yes | `http://localhost:3000` (prod: the Vercel museum URL) | "View on site" links and previews |

Both are public by design: they are baked into the browser bundle. **Never put a key, token, password or database URL in a `NEXT_PUBLIC_` variable.** The CMS needs no secrets; the session is an httpOnly cookie set by the API.

The API must list the CMS origin in `CORS_ORIGINS`, and production cookies are always Secure. If the CMS and API are on different sites, set `COOKIE_SAMESITE=none` on the API (see the backend's `.env.example`).
