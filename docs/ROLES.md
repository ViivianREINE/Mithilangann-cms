# Roles and permissions

Roles are cumulative: each one can do everything the roles above it in this list can.

| Role | Can |
|---|---|
| **Editor** | Create and edit entries, translations, sources and media; submit drafts for review; restore an older revision of a draft |
| **Reviewer** | Everything an editor can, plus approve or send back entries in review, and set verification to *community reviewed* or *expert verified*. Reviewers can't approve their own entries |
| **Publisher** | Everything above, plus publish, unpublish, archive and restore from archive |
| **Admin** | Everything above, plus manage users, delete entries permanently (typed confirmation) and approve their own work |

## Workflow

```
Draft ──submit──▶ In review ──approve──▶ Approved ──publish──▶ Published
  ▲                  │                     │                     │
  └──── reject ──────┴──────── reject ─────┘         unpublish ──┘ (back to Approved)
Any state except Archived ──archive──▶ Archived ──restore──▶ Draft
```

| Action | From | Minimum role |
|---|---|---|
| submit | draft | editor |
| approve | in review | reviewer |
| reject (send back) | in review, approved | reviewer |
| publish | approved | publisher |
| unpublish | published | publisher |
| archive | draft, in review, approved, published | publisher |
| restore | archived | publisher |

## Publication rules (enforced by the API)

- At least one source is cited, unless the entry is marked illustrative or is a welcome text.
- There is an English or original-language title.
- Media without cleared permission (*pending* or *restricted*) is never shown publicly.

## Editing something already published

Saving changes to a published entry moves the working copy back to draft with a "has unpublished changes" flag. The live version on the museum stays as it was until the new version goes through review and is published again.

Every transition, edit, upload and deletion is written to the audit log with the user, time and details.
