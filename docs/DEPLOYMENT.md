# Deployment (Vercel)

1. Import `ViivianREINE/Mithilangann-cms` into Vercel as a Next.js project (root directory `/`).
2. Environment variables (Production and Preview):
   - `NEXT_PUBLIC_API_URL` = the Render API URL, for example `https://mithilangan-api.onrender.com`
   - `NEXT_PUBLIC_SITE_URL` = the museum's Vercel URL
3. On the API, add the CMS URL to `CORS_ORIGINS`, and because the CMS (`*.vercel.app`) and API (`*.onrender.com`) are different sites, `COOKIE_SAMESITE=none` (secure cookies are automatic in production). With a shared custom domain (`cms.example.org` + `api.example.org`) keep `lax`.
4. Deploy. Create the first admin on the API with `node dist/scripts/create-user.js` (see the backend README, "Production bootstrap"), sign in here, then create the rest of the team in **Users**.
5. Optional: protect the CMS deployment with Vercel Deployment Protection so only the team can reach the login page.

Rollback: promote the previous deployment in Vercel. The CMS is stateless, so a rollback never affects data.
