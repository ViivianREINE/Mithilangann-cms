export type Role = 'editor' | 'reviewer' | 'publisher' | 'admin';
export type Locale = 'mai' | 'anp' | 'hi' | 'en';
export type Status = 'draft' | 'in_review' | 'approved' | 'published' | 'archived';
export type Verification = 'unverified' | 'source_cited' | 'community_reviewed' | 'expert_verified';
export type Permission = 'public_domain' | 'open_license' | 'permission_granted' | 'embed_only' | 'pending' | 'restricted';

export interface User { id: string; email: string; name: string; role: Role; active?: boolean; lastLoginAt?: string | null }
export interface Meta { page: number; pageSize: number; total: number; totalPages: number }

export interface Translation {
  locale: Locale; title: string; subtitle?: string | null; summary?: string | null; body?: string | null;
  significance?: string | null; regionalVariation?: string | null; reviewed?: boolean; translatorNote?: string | null;
}

export interface Source {
  id: string; title: string; author?: string | null; institution?: string | null; url?: string | null; archivalRef?: string | null;
  sourceType: string; year?: string | null; notes?: string | null; verification: Verification; usage?: number;
  lastReviewedAt?: string | null; reviewedBy?: string | null; locator?: string | null; claim?: string | null;
  usedBy?: { id: string; slug: string; status: Status }[];
}

export interface Media {
  id: string; kind: 'image' | 'audio' | 'video_embed' | 'document'; url: string; title: string; caption?: string | null; altText?: string | null;
  creator?: string | null; credit?: string | null; license?: string | null; licenseUrl?: string | null; permission: Permission;
  sourcePageUrl?: string | null; embedProvider?: string | null; embedId?: string | null; category?: string | null; isIllustration: boolean;
  mimeType?: string | null; bytes?: number | null; width?: number | null; height?: number | null; usage?: number; role?: string; createdAt?: string;
}

export interface EntryListItem {
  id: string; slug: string; section: string; kind: string; status: Status; verification: Verification; version: number;
  publishedVersion?: number | null; hasUnpublishedChanges: boolean; isIllustrative: boolean; updatedAt: string; title: string | null;
  locales: Locale[] | null; sourceCount: number; mediaCount: number; isLive: boolean;
}

export interface Entry {
  id: string; slug: string; section: string; kind: string; status: Status; verification: Verification; nature: string; originalLocale: Locale;
  regions: string[]; period?: string | null; dateLabel?: string | null; startYear?: number | null; endYear?: number | null;
  latitude?: number | null; longitude?: number | null; tags: string[]; attributes: Record<string, unknown>; editorialNotes?: string | null;
  isIllustrative: boolean; featured: boolean; sortOrder: number; version: number; publishedVersion?: number | null; hasUnpublishedChanges: boolean;
  reviewNote?: string | null; reviewedAt?: string | null; updatedAt: string; createdAt: string;
  translations: Translation[]; sources: Source[]; media: Media[]; relations: { toId: string; relation: string; slug: string; section: string; kind: string }[];
  live?: { version: number; publishedAt: string } | null; publishBlockers?: string[];
}

export interface Revision { id: string; version: number; status: Status; note: string | null; createdAt: string; author: string | null; snapshot: Record<string, unknown> }
export interface AuditRow { id: string; action: string; entityType: string; entityId: string | null; meta: Record<string, unknown>; createdAt: string; actor: string | null }

export interface Taxonomy {
  sections: { key: string; order: number; title: Record<string, string>; kinds: string[] }[];
  locales: Locale[]; lifeStages: string[]; natures: string[]; verification: Verification[];
}
