# Mithilangan CMS

The editorial back office for **Mithilangan (मिथिलांगन)**, a digital museum of Mithila culture. Editors, cultural reviewers and publishers use it to research, write, source, translate, review and publish archive entries. The public museum (`Mithilangann-frontend`) only ever shows what is published here.

The CMS holds no data of its own. Every read and write goes to the Mithilangan API (`Mithilangann-backend`), which enforces roles, workflow and publication rules. The CMS mirrors those rules only to hide buttons a user can't use.

## Stack

- Next.js 16 (App Router, client-rendered workspace screens), React 19, TypeScript
- Tailwind CSS 4, with the same palette as the museum (plum `#42205D`, lavender `#79509B`, paper `#F4E9D9`, sindoor `#C65C42`, haldi `#D5A64C`, leaf `#526B48`)
- react-markdown for previews
- Vitest + Testing Library (unit), Playwright (end-to-end against a live API and site)

## The twelve workspaces

| Workspace | What it holds |
|---|---|
| Historical events | Eras, events, figures, source texts (Origins room) |
| Regions & places | Regions, places and rivers with coordinates (The Land) |
| Languages & expressions | Languages, scripts, phrases, sayings, literature |
| Lifecycle rituals | Rituals ordered by life stage |
| Festivals | Festivals with Mithila month, lunar date and duration |
| Art forms & motifs | Painting traditions, motifs, crafts |
| Artists | Painters and craftspeople |
| Music & musicians | Song traditions, singers, recordings, oral histories |
| Architecture & heritage | Temples, palaces, houses |
| Everyday cultural life | Food, attire, objects, agriculture |
| Mithila today | Creators, institutions, initiatives |
| Welcome texts | Arrival-page text |

Alongside them: **Sources** (bibliography and citations), **Media library** (uploads and external embeds with permission status), **Users** (admin only) and **Audit log**.

## Quick start

Requires Node 22+ and a running API (see `Mithilangann-backend/README.md`).

```bash
npm install
cp .env.example .env.local      # point NEXT_PUBLIC_API_URL at the API
npm run dev                     # http://localhost:3001
```

Sign in with a development account created by the backend seed (`admin@`, `publisher@`, `reviewer@`, `editor@mithilangan.local`; the password is `SEED_DEV_PASSWORD` from the backend `.env`). Development accounts must never be seeded in production.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server on port 3001 |
| `npm run build` / `npm start` | Production build / serve on port 3001 |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Unit tests (form mapping, payload rules) |
| `npm run test:e2e` | Full workflow in a browser; needs API on :4000, museum on :3000, CMS on :3001 and a freshly seeded database |

## Documentation

- [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md): how editors, reviewers and publishers work day to day
- [docs/ROLES.md](docs/ROLES.md): roles, permissions and workflow transitions
- [docs/API-INTEGRATION.md](docs/API-INTEGRATION.md): how the CMS talks to the API, auth and CSRF
- [ENVIRONMENT.md](ENVIRONMENT.md): environment variables
- [docs/TESTING.md](docs/TESTING.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)

## Repository boundaries

This repo contains only the CMS. It never touches the database directly and never contains secrets: the only environment variables are public URLs. See `PROJECT-OPERATIONS/REPOSITORY-BOUNDARIES.md`.
