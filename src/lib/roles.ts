import type { Role, Status } from './types';

/** Mirrors the API's role rules for UX only. The API remains the authority and rejects anything not allowed. */
const RANK: Record<Role, number> = { editor: 1, reviewer: 2, publisher: 3, admin: 4 };
export const atLeast = (role: Role | undefined, min: Role) => !!role && RANK[role] >= RANK[min];

export const ACTIONS = {
  submit: { label: 'Submit for review', from: ['draft'], min: 'editor', tone: 'primary' },
  approve: { label: 'Approve', from: ['in_review'], min: 'reviewer', tone: 'primary' },
  reject: { label: 'Send back to draft', from: ['in_review', 'approved'], min: 'reviewer', tone: 'default' },
  publish: { label: 'Publish', from: ['approved'], min: 'publisher', tone: 'primary' },
  unpublish: { label: 'Unpublish', from: ['published'], min: 'publisher', tone: 'default' },
  archive: { label: 'Archive', from: ['draft', 'in_review', 'approved', 'published'], min: 'publisher', tone: 'danger' },
  restore: { label: 'Restore from archive', from: ['archived'], min: 'publisher', tone: 'default' },
} as const satisfies Record<string, { label: string; from: Status[]; min: Role; tone: string }>;
export type Action = keyof typeof ACTIONS;

export const availableActions = (role: Role | undefined, status: Status) =>
  (Object.keys(ACTIONS) as Action[]).filter((a) => (ACTIONS[a].from as readonly Status[]).includes(status) && atLeast(role, ACTIONS[a].min));

export const STATUS_STYLE: Record<Status, string> = {
  draft: 'bg-ink/10 text-ink',
  in_review: 'bg-haldi/40 text-ink',
  approved: 'bg-plum/20 text-night',
  published: 'bg-leaf/20 text-leaf',
  archived: 'bg-ink/5 text-ink-soft line-through',
};

export const VERIFICATION_LABEL: Record<string, string> = {
  unverified: 'Unverified', source_cited: 'Source cited', community_reviewed: 'Community reviewed', expert_verified: 'Expert verified',
};
export const PERMISSION_LABEL: Record<string, string> = {
  public_domain: 'Public domain', open_license: 'Open licence', permission_granted: 'Permission granted', embed_only: 'Embed only',
  pending: 'Pending (hidden)', restricted: 'Restricted (hidden)',
};
