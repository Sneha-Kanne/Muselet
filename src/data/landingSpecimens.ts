import {
  CarouselSlide,
  CarouselTemplateConfig,
  InspirationSeed,
} from '@/src/types/muselet';

export const LANDING_ASSETS = {
  heroDesk: '/src/assets/images/hero_literary_desk_1795365375513.jpg',
  rainWindow: '/src/assets/images/inspiration_rain_window_1795365375140.jpg',
  cottonPaper: '/src/assets/images/carousel_cotton_paper_1795365375817.jpg',
  writerPortrait: '/src/assets/images/writer_studio_portrait_1795365375521.jpg',
} as const;

export const JOURNEY_STAGES = [
  {
    number: '01.',
    stage: 'Inspiration',
    title: 'Gather sparks from cinema, weather, and memory',
    description:
      'Feed the Inspiration Studio a half-remembered phrase, a film atmosphere, or an emotion. Receive character sketches, sensory color palettes, and grounded prompts.',
  },
  {
    number: '02.',
    stage: 'Writing',
    title: 'Write in quiet focus across English and Indic scripts',
    description:
      'A distraction-free literary editor built on Lora and Noto Sans so Devanagari, Telugu, Tamil, and Malayalam line breaks never fracture.',
  },
  {
    number: '03.',
    stage: 'Design',
    title: 'Shape stanzas into 1080×1350 editorial carousels',
    description:
      'Split poems across cotton paper, dark academia, or minimalist spreads with 10% safe-zone guides, per-slide layouts, and crisp client-side PNG/ZIP exports.',
  },
  {
    number: '04.',
    stage: 'Publish & Share',
    title: 'Open an interactive reading room for every piece',
    description:
      'Publish to a custom reading page with ambient audio, line-by-line reader highlights, auto-generated quote cards, and curated author anthologies.',
  },
] as const;

export const INSPIRATION_SEEDS: InspirationSeed[] = [
  {
    id: 'rain-tram',
    inputLabel: 'Dusk through a rain-streaked tram window',
    inputCategory: 'Scene',
    imageUrl: LANDING_ASSETS.rainWindow,
    imageAlt: 'Rain-streaked window looking onto warm amber streetlamps at dusk',
    prompt:
      'Write a four-stanza poem about two strangers sharing the fogged glass of a late evening tram—neither speaks, yet both trace the same city lights disappearing behind the rain.',
    characterIdea:
      'A retired letterpress proofreader who still carries a brass loupe in his coat pocket and notices every misaligned serif on street posters.',
    palette: [
      { name: 'Wet Slate', hex: '#2D3036' },
      { name: 'Streetlamp Amber', hex: '#C89250' },
      { name: 'Rain Fog', hex: '#9A968E' },
      { name: 'Warm Ivory', hex: '#FAF7F2' },
    ],
    moodNotes: {
      filmMood: 'Slow nocturnal European drama lit solely by sodium streetlights and wet pavement reflections.',
      bookMood: 'Quiet epistolary novella structured around missed departures and winter train timetables.',
      songMood: 'Sparse solo upright piano in D minor with soft felt hammers and distant rain texture.',
    },
  },
  {
    id: 'unmailed-letters',
    inputLabel: 'A drawer of letters folded but never posted',
    inputCategory: 'Emotion',
    imageUrl: LANDING_ASSETS.heroDesk,
    imageAlt: 'Open linen notebook with brass fountain pen and pressed botanical stem in morning light',
    prompt:
      'Begin a short story with the line: "Every envelope had a stamp already licked and dried to the corner, waiting for a courage that arrived three summers too late."',
    characterIdea:
      'An archivist cataloging her grandmother’s wooden writing desk who discovers the ink color shifts every autumn.',
    palette: [
      { name: 'Aged Linen', hex: '#E8DFD3' },
      { name: 'Brass Ink', hex: '#8F6F47' },
      { name: 'Dried Sage', hex: '#9CAF96' },
      { name: 'Espresso', hex: '#1F1B16' },
    ],
    moodNotes: {
      filmMood: 'Sunlit chamber piece told through hands, handwritten postmarks, and ticking mantel clocks.',
      bookMood: 'Linked short-story cycle spanning four generations in a coastal town.',
      songMood: 'Warm acoustic cello over muted fingerpicked guitar at 68 BPM.',
    },
  },
  {
    id: 'monsoon-terrace',
    inputLabel: 'First monsoon wind across a limestone terrace',
    inputCategory: 'Phrase',
    imageUrl: LANDING_ASSETS.cottonPaper,
    imageAlt: 'Layered handmade cotton paper sheets with eucalyptus leaf shadows',
    prompt:
      'Compose a bilingual reflection mixing English prose with a single vernacular refrain about petrichor rising from sun-baked stone before the rain breaks.',
    characterIdea:
      'A nocturnal radio host reading listener-submitted poems in Telugu and English during power outages.',
    palette: [
      { name: 'Rose Parchment', hex: '#FBF8F6' },
      { name: 'Dusty Rose', hex: '#B07D85' },
      { name: 'Eucalyptus', hex: '#76917E' },
      { name: 'Velvet Ink', hex: '#1E1719' },
    ],
    moodNotes: {
      filmMood: 'Intimate indie anthology set on rooftops before an approaching coastal storm.',
      bookMood: 'Lyrical essay collection exploring South Asian monsoons, memory, and domestic architecture.',
      songMood: 'Acoustic bansuri flute motif layered gently over soft rain and low tanpura drone.',
    },
  },
];

export const WRITING_LANGUAGE_SAMPLES: Record<
  'english' | 'hindi' | 'telugu' | 'tamil' | 'malayalam',
  { label: string; scriptName: string; title: string; body: string }
> = {
  english: {
    label: 'English',
    scriptName: 'Lora Serif',
    title: 'Inventory of Small Mercies',
    body: `We kept the window cracked an inch for the rain,
as though weather could forgive what silence left unsaid.

On the cedar table, two teacups cooled in parallel—
one ringed with cardamom, one untouched since five.`,
  },
  hindi: {
    label: 'हिन्दी',
    scriptName: 'Noto Sans Devanagari',
    title: 'बारिश के बाद का सफ़र',
    body: `भीगी हुई खिड़की पर उँगलियों से लिखे नाम,
शाम की धीमी रोशनी में अब भी साँस लेते हैं।

कुछ अनकही बातें कागज़ के कोने में ठहर जाती हैं,
जैसे कोई पुराना गीत अधूरे मोड़ पर रुक गया हो।`,
  },
  telugu: {
    label: 'తెలుగు',
    scriptName: 'Noto Sans Telugu',
    title: 'వర్షపు సాయంత్రం',
    body: `తడిసిన కిటికీ అద్దం వెనుక నిలిచిన వెలుగు,
మౌనంగా మన కథను మళ్ళీ రాస్తున్నట్టుంది.

చెప్పలేని మాటలన్నీ కాగితపు అంచున ఆగిపోయాయి,
గాలిలో తేలే ఒక పాత రాగంలా.`,
  },
  tamil: {
    label: 'தமிழ்',
    scriptName: 'Noto Sans Tamil',
    title: 'மழைக் காலக் கடிதம்',
    body: `நனைந்த சன்னல் கண்ணாடியில் வழியும் மழைத்துளி,
சொல்லாமல் விட்ட வார்த்தைகளை மெதுவாகத் தேடுகிறது.

காகிதத்தின் ஓரத்தில் தங்கியிருக்கும் மௌனம்,
மாலையின் மஞ்சள் வெளிச்சத்தில் கரைகிறது.`,
  },
  malayalam: {
    label: 'മലയാളം',
    scriptName: 'Noto Sans Malayalam',
    title: 'മഴയുടെ താളം',
    body: `നനഞ്ഞ ജനാലയ്ക്കപ്പുറം മങ്ങിയ തെരുവുവിളക്കുകൾ,
പറയാൻ മറന്ന വാക്കുകളെ ഓർമ്മിപ്പിക്കുന്നു.

കടലാസിൻ്റെ അരികിൽ നിശബ്ദത തങ്ങുന്നു,
ഒരു പഴയ കവിതയുടെ അവസാന വരിപോലെ.`,
  },
};

export const CAROUSEL_TEMPLATES: CarouselTemplateConfig[] = [
  {
    id: 'minimalist-poetry',
    name: 'Minimalist Poetry',
    category: 'minimalist',
    creatorHandle: '@muselet',
    description: 'Rose parchment rag paper with restrained Fraunces titling and generous breathing room.',
    background: '#FBF8F6',
    textColor: '#1E1719',
    mutedColor: '#726166',
    accentColor: '#945862',
    borderColor: '#E6D9D5',
    fontDisplay: 'var(--font-display)',
    fontBody: 'var(--font-literary)',
    usesPaperTexture: true,
  },
  {
    id: 'dark-academia',
    name: 'Dark Academia',
    category: 'dark-academia',
    creatorHandle: '@ananya.ink',
    description: 'Deep velvet-noir ink ground paired with luminous ivory serif typography.',
    background: '#1A1517',
    textColor: '#F6EFF0',
    mutedColor: '#C6B7BA',
    accentColor: '#C88F98',
    borderColor: '#2B2225',
    fontDisplay: 'var(--font-display)',
    fontBody: 'var(--font-literary)',
    usesPaperTexture: true,
  },
  {
    id: 'vintage-paper',
    name: 'Vintage Paper',
    category: 'vintage',
    creatorHandle: '@karthik.verse',
    description: 'Deckle-edged cotton paper texture with fine botanical light and classic margins.',
    background: '#EFE6D8',
    textColor: '#2A231B',
    mutedColor: '#6D6254',
    accentColor: '#8B5E4B',
    borderColor: '#D9CCB9',
    fontDisplay: 'var(--font-editorial)',
    fontBody: 'var(--font-literary)',
    usesPaperTexture: true,
    usesImageBackdrop: LANDING_ASSETS.cottonPaper,
  },
  {
    id: 'literary-magazine',
    name: 'Literary Magazine',
    category: 'editorial',
    creatorHandle: '@meera.reads',
    description: 'Structured broadsheet framing with crisp hairline rules and editorial folio numbering.',
    background: '#F4ECE9',
    textColor: '#1E1719',
    mutedColor: '#594A4E',
    accentColor: '#76917E',
    borderColor: '#D2C0BA',
    fontDisplay: 'var(--font-display)',
    fontBody: 'var(--font-literary)',
    usesPaperTexture: false,
  },
  {
    id: 'romantic-dreamy',
    name: 'Romantic Dreamy',
    category: 'romantic',
    creatorHandle: '@sana.letters',
    description: 'Signature dusty rose tint with Cormorant Garamond italic accents and delicate stanza spacing.',
    background: '#F6ECEE',
    textColor: '#2B1D22',
    mutedColor: '#725A62',
    accentColor: '#B07D85',
    borderColor: '#E6D3D8',
    fontDisplay: 'var(--font-editorial)',
    fontBody: 'var(--font-literary)',
    usesPaperTexture: true,
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    category: 'monochrome',
    creatorHandle: '@dev.prose',
    description: 'High-contrast charcoal and newsprint study for stark aphorisms and short prose.',
    background: '#141413',
    textColor: '#F5F4F0',
    mutedColor: '#9E9C96',
    accentColor: '#D6D3CC',
    borderColor: '#2B2B28',
    fontDisplay: 'var(--font-display)',
    fontBody: 'var(--font-literary)',
    usesPaperTexture: false,
  },
];

export const SAMPLE_CAROUSEL_SLIDES: CarouselSlide[] = [
  {
    id: 'slide-1',
    role: 'cover',
    heading: 'Inventory of Small Mercies',
    body: 'Four stanzas on late rain, cooled tea, and the patience of wooden tables.',
    alignment: 'left',
    layoutVariant: 'editorial-offset',
  },
  {
    id: 'slide-2',
    role: 'content',
    heading: 'I.',
    body: `We kept the window cracked an inch for the rain,
as though weather could forgive
what silence left unsaid.`,
    alignment: 'left',
    layoutVariant: 'classic',
  },
  {
    id: 'slide-3',
    role: 'content',
    heading: 'II.',
    body: `On the cedar table, two teacups cooled in parallel—
one ringed with cardamom,
one untouched since five.`,
    alignment: 'center',
    layoutVariant: 'centered-verse',
  },
  {
    id: 'slide-4',
    role: 'signature',
    heading: 'Written in November',
    body: 'Read the full piece & ambient notes on Muselet · @ananya',
    alignment: 'center',
    layoutVariant: 'centered-verse',
  },
];

export const READING_PAGE_STANZAS = [
  'We kept the window cracked an inch for the rain, as though weather could forgive what silence left unsaid.',
  'On the cedar table, two teacups cooled in parallel—one ringed with cardamom, one untouched since five.',
  'Outside, the tram bell dissolved into wet asphalt, carrying the last errands of an ordinary Tuesday.',
  'Still, you left the porch lamp burning until morning, a quiet pact that someone might return by memory alone.',
];

export const CAPTION_VARIANTS: Array<{
  id: string;
  label: string;
  text: string;
}> = [
  {
    id: 'short',
    label: 'Short',
    text: 'Two teacups, one rain-streaked window, and everything we left between the lines.',
  },
  {
    id: 'minimalist',
    label: 'Minimalist',
    text: 'Inventory of Small Mercies — stanza II.\n#poetry #literarywriting #muselet',
  },
  {
    id: 'editorial',
    label: 'Editorial',
    text: 'Written on a Tuesday evening while watching the streetlamps blur through rain. Read the full poem with its ambient rain score on Muselet.\n\n#modernpoetry #shortprose #bookstagram #creativewriting',
  },
];
