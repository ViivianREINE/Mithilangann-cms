# Contributing

- Branch from `main` as `feature/<topic>` or `fix/<topic>`; open a pull request.
- Before pushing: `npm run lint && npm run typecheck && npm test && npm run build`.
- Commits are authored by `ViivianREINE <reine.v.preeam@gmail.com>` only; no co-author trailers.
- Never commit `.env.local`, `.auth-*.json`, test results or secrets.
- UI rules: the palette and type in `src/app/globals.css`; no glassmorphism or generic gradients; every control must work (no placeholder buttons); every form field has a label; errors are shown in words, not only colour.
- Permission logic belongs to the API. The CMS may hide an action, but it must never be the only thing preventing it.
- Cultural content is edited in the CMS, not in code.
