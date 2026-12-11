# Editorial guide

This guide is for the people who keep the archive: editors, cultural reviewers, publishers and admins.

## 1. Signing in

Open the CMS (locally `http://localhost:3001`) and sign in with your email and password. Sessions last 12 hours. Five failed attempts in a row slow the login down: wait a few minutes before trying again.

## 2. The dashboard

The dashboard shows counts by status, what is waiting for your review, recently changed entries and drafts with unpublished changes. Each card opens the filtered entry list.

## 3. Writing an entry

1. Pick the workspace on the left, for example **Festivals**, and choose **New entry**.
2. **Basics** tab: kind, slug (lowercase, hyphens), section, original language, the "illustrative" switch (use it only for explanatory text that is not a factual claim), and the kind-specific fields (for a festival: month, lunar date, duration, deity).
3. **Text** tab: one tab per language — Maithili (`mai`), Angika (`anp`), Hindi (`hi`), English (`en`). Write in the language you know. **Do not machine-translate Maithili or Angika.** Leave a language empty rather than guess; the museum shows the original with a note.
4. **Sources** tab: attach at least one source with the page, timestamp or note that supports the entry. Add a new source in **Sources** first if it isn't there.
5. **Media** tab: attach images or embeds from the media library. Each must have a credit and a permission status.
6. **Relations** tab: link related entries (a festival to its songs, an artist to an art form).
7. **Editorial** tab: internal notes for the reviewer, verification status.
8. **Save**. The entry is a draft. When it is ready, choose **Submit for review**.

## 4. Reviewing

Reviewers open **In review** from the dashboard. Check:

- Every factual claim is backed by a cited source, and the source actually says it.
- Maithili and Angika text was written or checked by a speaker. If not, say so in the note and send it back.
- Nothing is presented as tradition that is a single family's or village's practice without saying so.
- Media has a real credit and permission; no screenshots of other people's videos.

Then **Approve** (optionally raising verification) or **Send back to draft** with a note. You can't approve your own entry.

## 5. Publishing

Publishers open **Approved**, read the **Preview** (it renders exactly as the museum will), and **Publish**. The museum updates within about 30 seconds. **Unpublish** takes it off the site without losing anything; **Archive** retires it.

## 6. Sources

Every source has a type (book, article, website, video, interview, archive record…), title, author or creator, publisher, year, URL and an access date. For an oral source, record who, where, when and the consent given. Sources can't be deleted while an entry cites them.

## 7. Media

Upload JPEG, PNG, WebP, GIF, SVG, MP3, OGG, WAV, MP4 or WebM (the server checks the real file type, not the extension). Or add an external embed (YouTube, Wikimedia Commons). Always fill in credit, licence and permission:

| Permission | Shown publicly? |
|---|---|
| Public domain, Open licence, Permission granted, Embed only | yes |
| Pending | no (hidden until cleared) |
| Restricted | no |

YouTube is shown as a click-to-load embed through youtube-nocookie; we never download or re-host other creators' videos.

## 8. Revisions

Each save creates a revision. **Revisions** on an entry lists them with author and time; you can compare and restore one (restoring creates a new draft, it never rewrites history).

## 9. Users (admins)

Admins create accounts, change roles and deactivate users. Deactivate rather than delete people who have contributed so the audit trail stays readable. Give each person the lowest role they need.

## 10. Deleting

Permanent deletion is admin-only and asks you to type the slug. Prefer **Archive**.

## 11. Oral histories (future)

The data model already supports oral-history entries with recordings, transcripts, speaker consent and place. Record them only with written or recorded consent from the speaker, store the consent note in the source, and never generate synthetic voices for real people.
