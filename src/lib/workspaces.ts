/** The twelve editorial workspaces. Entry workspaces are presets over the shared entry editor. */
export interface Workspace { key: string; label: string; section?: string; kind?: string; kinds?: string[]; href: string; note: string }

export const WORKSPACES: Workspace[] = [
  { key: 'history', label: 'Historical events', section: 'origins', href: '/entries?ws=history', note: 'Eras, events, figures and source texts (Origins).' },
  { key: 'places', label: 'Regions & places', section: 'land', href: '/entries?ws=places', note: 'Regions, places and rivers with coordinates (The Land).' },
  { key: 'language', label: 'Languages & expressions', section: 'language', href: '/entries?ws=language', note: 'Languages, scripts, phrases, sayings, literature.' },
  { key: 'rituals', label: 'Lifecycle rituals', section: 'rituals', href: '/entries?ws=rituals', note: 'Rituals ordered by life stage.' },
  { key: 'festivals', label: 'Festivals', section: 'festivals', href: '/entries?ws=festivals', note: 'Festivals with month, lunar date and days.' },
  { key: 'art', label: 'Art forms & motifs', section: 'art', kinds: ['art_form', 'motif', 'craft'], href: '/entries?ws=art', note: 'Painting traditions, motifs, crafts.' },
  { key: 'artists', label: 'Artists', section: 'art', kind: 'artist', href: '/entries?ws=artists', note: 'Painters and craftspeople.' },
  { key: 'music', label: 'Music & musicians', section: 'music', href: '/entries?ws=music', note: 'Song traditions, singers, recordings, oral histories.' },
  { key: 'architecture', label: 'Architecture & heritage', section: 'art', kind: 'architecture', href: '/entries?ws=architecture', note: 'Temples, palaces, houses.' },
  { key: 'everyday', label: 'Everyday cultural life', section: 'everyday', href: '/entries?ws=everyday', note: 'Food, attire, objects, agriculture.' },
  { key: 'today', label: 'Mithila today', section: 'today', href: '/entries?ws=today', note: 'Creators, institutions, initiatives.' },
  { key: 'arrival', label: 'Welcome texts', section: 'arrival', href: '/entries?ws=arrival', note: 'Arrival page text.' },
];

export const ws = (key?: string | null) => WORKSPACES.find((w) => w.key === key);

export const KIND_LABEL: Record<string, string> = {
  welcome: 'Welcome', era: 'Era', event: 'Event', figure: 'Figure', source_text: 'Source text', region: 'Region', place: 'Place', river: 'River',
  language: 'Language', script: 'Script', phrase: 'Phrase', proverb: 'Saying', literature: 'Literature', ritual: 'Ritual', festival: 'Festival',
  art_form: 'Art form', motif: 'Motif', artist: 'Artist', architecture: 'Architecture', craft: 'Craft', song_genre: 'Song tradition',
  musician: 'Musician / poet', recording: 'Recording', oral_history: 'Oral history', food: 'Food', attire: 'Attire', household: 'Household',
  agriculture: 'Agriculture', object: 'Object', creator: 'Creator', institution: 'Institution', initiative: 'Initiative',
};

/** Structured helper fields per kind, stored in entry.attributes. Anything else can be edited as JSON. */
export const KIND_FIELDS: Record<string, { key: string; label: string; type?: 'text' | 'list' | 'select' | 'bool'; options?: string[] }[]> = {
  phrase: [{ key: 'native', label: 'Native text (Devanagari)' }, { key: 'transliteration', label: 'Transliteration' }, { key: 'meaning', label: 'Meaning' }, { key: 'usage', label: 'Usage note' }],
  proverb: [{ key: 'native', label: 'Native text' }, { key: 'transliteration', label: 'Transliteration' }, { key: 'meaning', label: 'Meaning' }, { key: 'usage', label: 'Usage note' }],
  ritual: [{ key: 'lifeStage', label: 'Life stage', type: 'select', options: ['pregnancy', 'birth', 'infancy', 'childhood', 'youth', 'marriage', 'married_life', 'death', 'remembrance'] }, { key: 'timing', label: 'Timing' }, { key: 'performedBy', label: 'Performed by' }, { key: 'place', label: 'Place' }],
  festival: [{ key: 'month', label: 'Mithila month', type: 'select', options: ['Baisakh', 'Jeth', 'Asadh', 'Saon', 'Bhado', 'Aasin', 'Kartik', 'Agahan', 'Poos', 'Magh', 'Phagun', 'Chait'] }, { key: 'lunarDate', label: 'Lunar date' }, { key: 'duration', label: 'Duration' }, { key: 'deity', label: 'Devotion to' }, { key: 'alsoCalled', label: 'Also called' }],
  place: [{ key: 'country', label: 'Country', type: 'select', options: ['India', 'Nepal'] }, { key: 'district', label: 'District' }, { key: 'placeType', label: 'Place type' }, { key: 'approximateLocation', label: 'Approximate location', type: 'bool' }],
  river: [{ key: 'approximateLocation', label: 'Approximate marker position', type: 'bool' }],
  artist: [{ key: 'born', label: 'Born' }, { key: 'died', label: 'Died' }, { key: 'honours', label: 'Honours', type: 'list' }],
  musician: [{ key: 'role', label: 'Role' }, { key: 'languages', label: 'Languages', type: 'list' }, { key: 'honours', label: 'Honours', type: 'list' }],
  motif: [{ key: 'symbolism', label: 'Symbolism' }],
  food: [{ key: 'botanical', label: 'Botanical name' }, { key: 'gi', label: 'Geographical Indication' }],
  song_genre: [{ key: 'occasion', label: 'Occasion' }, { key: 'singers', label: 'Who sings' }],
  recording: [{ key: 'occasion', label: 'Occasion' }],
};
