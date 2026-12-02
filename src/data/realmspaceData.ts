export type RealmspaceCategory =
  | 'Prime Material'
  | 'Parallel Reflection'
  | 'Transitive Plane'
  | 'Inner Plane'
  | 'Outer Hub'
  | 'Outer Plane'
  | 'Beyond Great Wheel';

export interface RealmspaceNode {
  id: string;
  name: string;
  subtitle: string;
  category: RealmspaceCategory;
  alignmentOrBand: string;
  description: string;
  torilCrossings: string[];
  notableSites: string[];
  connectedPlanes: string[];
  accentColor: string;
  /** Clockwise angle in degrees on the 16-plane outer wheel (0 = top / 12 o'clock) */
  wheelAngleDeg?: number;
}

export const REALMSPACE_NODES: RealmspaceNode[] = [
  // === PRIME MATERIAL CORE ===
  {
    id: 'toril-realmspace',
    name: 'Toril & Realmspace',
    subtitle: 'Prime Material Plane · Crystal Sphere & Wildspace Anchor',
    category: 'Prime Material',
    alignmentOrBand: 'Prime Material · Wildspace',
    description:
      'In Forgotten Realms 5e cosmology (Great Wheel / World Axis synthesis), Toril sits on the Prime Material Plane inside the crystal sphere and Wildspace system known as Realmspace, serving as the mortal anchor linked to overlapping reflections, transitive planes, elemental foundations, and outer divine domains.',
    torilCrossings: [
      'Faerûn (Waterdeep, Silverymoon, Candlekeep, Cormanthor, Anauroch)',
      'Evermeet & The Trackless Sea',
      'Calimshan, Zakhara & The Underdark',
      'Wildspace Orbital Lanes beyond Toril’s atmosphere',
    ],
    notableSites: ['Faerûn', 'Kara-Tur', 'Zakhara', 'Maztica', 'Selûne (Moon)', 'Tears of Selûne'],
    connectedPlanes: [
      'The Feywild (Plane of Faerie)',
      'The Shadowfell (Plane of Shadow)',
      'Abeir (Twin World)',
      'The Border Ethereal',
      'The Astral Sea (via Wildspace)',
    ],
    accentColor: '#1b6b5c',
  },

  // === 1. PARALLEL REFLECTIONS & TWIN WORLDS ===
  {
    id: 'feywild',
    name: 'The Feywild',
    subtitle: 'Plane of Faerie · Vibrant Primal Echo of Toril',
    category: 'Parallel Reflection',
    alignmentOrBand: 'Parallel Echo · Primal Magic',
    description:
      'A vibrant, untamed echo of Toril overflowing with primal magic, fey courts, and warped time. Its landscapes mirror Toril’s geography in heightened splendor, where emotion and arcane vitality reshape terrain.',
    torilCrossings: [
      'Ancient forests and moonlit glades across Cormanthor',
      'Standing stone circles and elven groves on Evermeet',
      'Natural Fey Crossings opening under twilight or full moons',
    ],
    notableSites: ['Seelie & Unseelie Courts', 'Domains of Delight', 'Senaliesse', 'Mithrendain'],
    connectedPlanes: ['Toril (Fey Crossings)', 'Arborea / Arvandor', 'The Astral Sea'],
    accentColor: '#16a34a',
  },
  {
    id: 'shadowfell',
    name: 'The Shadowfell',
    subtitle: 'Plane of Shadow · Bleak Monochrome Mirror of Toril',
    category: 'Parallel Reflection',
    alignmentOrBand: 'Parallel Echo · Shadow & Grief',
    description:
      'A bleak, monochrome mirror of Toril drained of light and warmth, home to the Raven Queen’s domains and undead realms like Evernight. Memory, loss, and necrotic energy linger across its muted horizon.',
    torilCrossings: [
      'Desolate ruins and deep caverns around Anauroch',
      'Sites linked to the former Netherese enclave of Thultanthar',
      'Battlefields, ancient crypts, and places of profound grief',
    ],
    notableSites: ['Fortress of Memories (Raven Queen)', 'Evernight', 'Gloomwrought', 'Domains of Dread'],
    connectedPlanes: ['Toril (Shadow Crossings)', 'Negative Energy Plane', 'The Fugue Plane'],
    accentColor: '#4c1d95',
  },
  {
    id: 'abeir',
    name: 'Abeir',
    subtitle: 'Toril’s Primordial Twin World · Overlapping Reality',
    category: 'Parallel Reflection',
    alignmentOrBand: 'Twin Material Reality · Primordial',
    description:
      'A primordial sister-world sharing Toril’s cosmic coordinates in an overlapping reality. Separated millennia ago by Ao during the Dawn War, Abeir briefly merged with Toril during the Spellplague—bringing dragonborn and the continent of Laerakond—before separating again during the Second Sundering.',
    torilCrossings: [
      'Historical Spellplague convergence zones (Returned Abeir / Laerakond)',
      'Rare primordial spatial folds surviving the Second Sundering',
    ],
    notableSites: ['Laerakond', 'Tymanther (lineage)', 'Dawn Titan Citadels', 'Dragon-Ruled Empires'],
    connectedPlanes: ['Toril (Shared Cosmic Coordinates)', 'Elemental Chaos'],
    accentColor: '#b45309',
  },

  // === 2. TRANSITIVE PLANES ===
  {
    id: 'ethereal',
    name: 'The Ethereal Plane',
    subtitle: 'Border Ethereal & Deep Ethereal · Misty Ghostly Dimension',
    category: 'Transitive Plane',
    alignmentOrBand: 'Transitive · Overlapping Fog',
    description:
      'A misty, ghostly dimension overlapping Toril’s physical geography as the Border Ethereal, allowing ethereal creatures and spellcasters to pass through solid walls and peer back into the Material Plane before venturing into the swirling curtain-lined Deep Ethereal.',
    torilCrossings: [
      'Coexistent across all of Toril’s surface and subterranean spaces',
      'Ethereal curtains leading to the Inner Elemental Planes and demiplanes',
    ],
    notableSites: ['Border Ethereal', 'Deep Ethereal', 'Radiant Ethereal Curtains', 'Demiplane Pockets'],
    connectedPlanes: ['Toril', 'The Four Elemental Planes', 'Feywild & Shadowfell'],
    accentColor: '#0e7490',
  },
  {
    id: 'astral',
    name: 'The Astral Plane (Astral Sea)',
    subtitle: 'Timeless Silvery Expanse · Spelljamming & Color Pools',
    category: 'Transitive Plane',
    alignmentOrBand: 'Transitive · Timeless Void',
    description:
      'The timeless, silvery expanse surrounding Realmspace. Spelljamming vessels sail out past the edge of Realmspace into the Astral Sea, while astral travelers traverse shimmering Color Pools to reach the Outer Planes.',
    torilCrossings: [
      'Wildspace edge of Realmspace (Spelljamming transit)',
      'Astral projection conduits and silvery Color Pools',
    ],
    notableSites: ['Color Pools', 'Tu’narath (Githyanki)', 'Drifting God-Isles', 'Rock of Bral Routes'],
    connectedPlanes: ['Realmspace / Toril', 'All 16 Outer Planes', 'The Fugue Plane', 'Sigil'],
    accentColor: '#1d4ed8',
  },
  {
    id: 'staircase-yggdrasil',
    name: 'Infinite Staircase & Yggdrasil',
    subtitle: 'Ancient Planar Conduits Bypassing Standard Astral Travel',
    category: 'Transitive Plane',
    alignmentOrBand: 'Transitive Conduits · Direct Paths',
    description:
      'Ancient planar conduits that bypass standard astral navigation. Hidden doorways in cities like Candlekeep and Waterdeep open onto the Infinite Staircase, while the World Tree Yggdrasil’s roots and boughs link Toril directly to Ysgard, Arborea, and the Lower Planes.',
    torilCrossings: [
      'Hidden planar doors inside Candlekeep and Waterdeep (Infinite Staircase)',
      'Ancient groves and deep-root shrines touching Yggdrasil',
    ],
    notableSites: ['Lillend Landings', 'Nidhogg’s Root Caverns', 'Boughs of Ysgard & Arborea'],
    connectedPlanes: ['Toril', 'Ysgard', 'Arborea', 'Lower Planes', 'Sigil'],
    accentColor: '#8a6d1c',
  },

  // === 3. INNER PLANES ===
  {
    id: 'elem-air',
    name: 'Elemental Plane of Air',
    subtitle: 'Inner Plane · Boundless Sky & Floating Earthmotes',
    category: 'Inner Plane',
    alignmentOrBand: 'Inner Plane · Elemental Air',
    description:
      'An endless expanse of azure sky, sweeping trade winds, and drifting cloud-citadels supplying Toril’s atmosphere and weather currents.',
    torilCrossings: [
      'High mountain peaks, tempest vortices, and cloud-giant aerie rifts',
      'Genie-forged portals across Calimshan and Zakhara',
    ],
    notableSites: ['Citadel of Ice and Steel', 'Aaqa', 'Labyrinth of Winds'],
    connectedPlanes: ['Toril', 'Deep Ethereal', 'Elemental Chaos', 'Para-Elemental Ice & Smoke'],
    accentColor: '#0284c7',
  },
  {
    id: 'elem-earth',
    name: 'Elemental Plane of Earth',
    subtitle: 'Inner Plane · Endless Cavernous Stone & Jewel Veins',
    category: 'Inner Plane',
    alignmentOrBand: 'Inner Plane · Elemental Earth',
    description:
      'A vast, solid expanse of unyielding stone, crystal geodes, and subterranean labyrinths forming the mineral foundation of Toril.',
    torilCrossings: [
      'Deep subterranean Underdark caverns and tectonic faults',
      'Dao trade portals in Calimshan and Zakhara',
    ],
    notableSites: ['Great Dismal Delve', 'Sevenfold Mazework', 'Ogrémoch’s Domain'],
    connectedPlanes: ['Toril', 'Deep Ethereal', 'Elemental Chaos', 'Para-Elemental Magma & Ooze'],
    accentColor: '#78350f',
  },
  {
    id: 'elem-fire',
    name: 'Elemental Plane of Fire',
    subtitle: 'Inner Plane · Cinder Seas & The City of Brass',
    category: 'Inner Plane',
    alignmentOrBand: 'Inner Plane · Elemental Fire',
    description:
      'A blazing domain of obsidian plains, lava rivers, and scorching skies whose thermal energy feeds Toril’s volcanoes and forge-hearts.',
    torilCrossings: [
      'Active volcanoes such as Mount Hotenow and the Smoking Mountains',
      'Efreeti-forged portals in Calimshan and Zakhara',
    ],
    notableSites: ['City of Brass', 'Sea of Fire', 'Cinder Wastes'],
    connectedPlanes: ['Toril', 'Deep Ethereal', 'Elemental Chaos', 'Para-Elemental Magma & Smoke'],
    accentColor: '#dc2626',
  },
  {
    id: 'elem-water',
    name: 'Elemental Plane of Water',
    subtitle: 'Inner Plane · Limitless Sunlit & Abyssal Ocean',
    category: 'Inner Plane',
    alignmentOrBand: 'Inner Plane · Elemental Water',
    description:
      'An unbounded pelagic realm ranging from sunlit coral shoals to crushing abyssal trenches supplying Toril’s seas and freshwater aquifers.',
    torilCrossings: [
      'Deep trenches of the Sea of Fallen Stars and Trackless Sea',
      'Marid-forged portals along the coasts of Zakhara and Calimshan',
    ],
    notableSites: ['Citadel of Ten Thousand Pearls', 'Sea of Light', 'Darkened Depths'],
    connectedPlanes: ['Toril', 'Deep Ethereal', 'Elemental Chaos', 'Para-Elemental Ice & Ooze'],
    accentColor: '#0369a1',
  },
  {
    id: 'elem-chaos',
    name: 'Elemental Chaos',
    subtitle: 'Inner Rim · Roiling Primordial Confluence & Para-Elemental Borders',
    category: 'Inner Plane',
    alignmentOrBand: 'Inner Rim · Unshaped Matter',
    description:
      'The turbulent outer frontier of the Inner Planes where Air, Earth, Fire, and Water collide into shifting storms, Para-Elemental borders (Ice, Magma, Ooze, Smoke), and primordial fury.',
    torilCrossings: ['Cataclysmic elemental rifts', 'Primordial vaults beneath Abeir and Toril'],
    notableSites: ['Para-Elemental Borders', 'Primordial Maels', 'Shattered Tempest Isles'],
    connectedPlanes: ['All Four Elemental Planes', 'Abeir', 'Abyssal Frontier'],
    accentColor: '#d97706',
  },
  {
    id: 'energy-planes',
    name: 'Positive & Negative Energy Planes',
    subtitle: 'Twin Energy Wells · Pure Radiance & Necrotic Entropy',
    category: 'Inner Plane',
    alignmentOrBand: 'Inner Envelope · Life & Entropy',
    description:
      'Flanking the Inner Planes, these twin cosmic reservoirs of pure radiant vitality and necrotic entropy fuel life, healing, soul-spark, and undeath across Toril.',
    torilCrossings: [
      'Radiant fonts and celestial nexuses (Positive)',
      'Shadowfell necrotic wells and ancient lich-sites (Negative)',
    ],
    notableSites: ['Radiant Expanse', 'Void of Unmaking'],
    connectedPlanes: ['Inner Elemental Planes', 'Toril', 'The Shadowfell'],
    accentColor: '#a16207',
  },

  // === 4. OUTER HUBS ===
  {
    id: 'sigil-outlands',
    name: 'Sigil & The Outlands',
    subtitle: 'The City of Doors · Neutral Hub of the Great Wheel',
    category: 'Outer Hub',
    alignmentOrBand: 'True Neutral · Planar Crossroads',
    description:
      'Perched atop the infinitely tall Spire at the center of the Outlands, Sigil—the City of Doors—is a hollow torus holding countless keyed doorways leading directly to cities across Faerûn as well as every Outer Plane.',
    torilCrossings: [
      'Keyed doorways in Waterdeep, Silverymoon, Candlekeep, and Skullport',
      '16 Outlands Gate-Towns ringing the Spire toward each Outer Plane',
    ],
    notableSites: ['The Lady’s Ward', 'Clerk’s Ward', 'Hall of Records', 'The Spire', '16 Gate-Towns'],
    connectedPlanes: ['Toril (Keyed Portals)', 'All 16 Outer Planes', 'Astral Sea', 'Infinite Staircase'],
    accentColor: '#d4af37',
  },
  {
    id: 'fugue-plane',
    name: 'The Fugue Plane',
    subtitle: 'City of the Dead · Kelemvor’s Crystal Spire & Soul Judgment',
    category: 'Outer Hub',
    alignmentOrBand: 'Neutral · Astral Threshold',
    description:
      'A desolate neutral realm linked to the Astral Plane where mortal souls from Toril gather to await judgment by Kelemvor at the Crystal Spire before passing onward to their patron deities’ Outer Plane domains.',
    torilCrossings: [
      'Universal mortal soul transit from Toril upon death',
      'Rare necromantic or divine summoning pathways',
    ],
    notableSites: ['City of Judgment', 'Crystal Spire of Kelemvor', 'Wall of the Faithless'],
    connectedPlanes: ['Toril', 'The Astral Sea', 'All 16 Outer Planes'],
    accentColor: '#64748b',
  },

  // === 4B. THE 16 ALIGNMENT-BASED OUTER PLANES (5e DMG CLOCKWISE ORDER) ===
  {
    id: 'mount-celestia',
    name: 'Mount Celestia',
    subtitle: 'Seven Mounting Heavens · Lawful Good Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Lawful Good (LG)',
    description:
      'A towering seven-tiered mountain rising from a silver sea of holy water, embodying disciplined mercy, justice, and radiant order.',
    torilCrossings: ['Paladin sanctuaries of Torm, Tyr, and Ilmater', 'Astral Color Pools (Gold)'],
    notableSites: ['Lunia', 'Mercuria', 'Venya', 'House of the Triad', 'Chronias'],
    connectedPlanes: ['Astral Sea', 'Sigil / Excelsior Gate-Town', 'Arcadia', 'Bytopia'],
    accentColor: '#eab308',
    wheelAngleDeg: 337.5,
  },
  {
    id: 'bytopia',
    name: 'Bytopia',
    subtitle: 'The Twin Paradises · Neutral / Lawful Good Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'NG / LG',
    description:
      'Two facing layers of pastoral hills and wild mountain valleys hanging sky-to-sky, celebrating honest craft, cooperation, and community.',
    torilCrossings: ['Gnomish craft shrines of Garl Glittergold', 'Astral Color Pools (Amber)'],
    notableSites: ['Dothion', 'Shurrock', 'The Golden Hills'],
    connectedPlanes: ['Astral Sea', 'Sigil / Tradegate', 'Mount Celestia', 'Elysium'],
    accentColor: '#ca8a04',
    wheelAngleDeg: 0,
  },
  {
    id: 'elysium',
    name: 'Elysium',
    subtitle: 'The Blessed Fields · Neutral Good Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Neutral Good (NG)',
    description:
      'A lush, serene four-layered sanctuary of pure benevolence and restful rivers whose peace gently dissuades travelers from leaving.',
    torilCrossings: ['Temples of Chauntea, Lathander, and Eldath', 'Astral Color Pools (Orange)'],
    notableSites: ['Amoria', 'Eronia', 'Belierin', 'Thalasia', 'River Oceanus'],
    connectedPlanes: ['Astral Sea', 'Sigil / Ecstasy', 'Bytopia', 'The Beastlands'],
    accentColor: '#16a34a',
    wheelAngleDeg: 22.5,
  },
  {
    id: 'beastlands',
    name: 'The Beastlands',
    subtitle: 'The Happy Hunting Grounds · Neutral / Chaotic Good Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'NG / CG',
    description:
      'Three boundless layers of untamed wilderness—eternal noon (Krigala), perpetual twilight (Brux), and moonlit night (Karasuthra)—revering nature in its purest form.',
    torilCrossings: ['Shrines of Mielikki and Silvanus across the High Forest', 'Astral Color Pools (Emerald)'],
    notableSites: ['Krigala', 'Brux', 'Karasuthra', 'Grove of the Unicorns'],
    connectedPlanes: ['Astral Sea', 'Sigil / Faunel', 'Elysium', 'Arborea'],
    accentColor: '#15803d',
    wheelAngleDeg: 45,
  },
  {
    id: 'arborea',
    name: 'Arborea (Arvandor)',
    subtitle: 'Olympian Glades · Chaotic Good Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Chaotic Good (CG)',
    description:
      'A passionate realm of towering forests, sun-drenched seas, and vibrant elven song, housing Arvandor—the ancestral domain of Corellon and the Seldarine.',
    torilCrossings: [
      'Permanent elven Worldwalk portals on Evermeet leading directly to Arvandor',
      'Upper boughs of Yggdrasil and Cormanthor mythals',
    ],
    notableSites: ['Arvandor', 'Ossa', 'Pelion', 'Brightwater (Sune & Tymora)'],
    connectedPlanes: ['Toril (Evermeet Worldwalk)', 'Yggdrasil', 'Feywild', 'Ysgard'],
    accentColor: '#059669',
    wheelAngleDeg: 67.5,
  },
  {
    id: 'ysgard',
    name: 'Ysgard',
    subtitle: 'Heroic Domains · Chaotic Good / Neutral Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'CG / CN',
    description:
      'Drifting earthbergs, fiery rivers, and storm-swept halls where fallen heroes rise anew each dawn to test their mettle.',
    torilCrossings: [
      'Great boughs of Yggdrasil linked to the Spine of the World',
      'Shrines of Tempus and Selûne’s lunar wanderers',
    ],
    notableSites: ['Asgard', 'Muspelheim', 'Nidavellir', 'Gates of the Moon'],
    connectedPlanes: ['Yggdrasil', 'Astral Sea', 'Arborea', 'Limbo'],
    accentColor: '#0d9488',
    wheelAngleDeg: 90,
  },
  {
    id: 'limbo',
    name: 'Limbo',
    subtitle: 'Ever-Changing Chaos · Chaotic Neutral Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Chaotic Neutral (CN)',
    description:
      'A roiling soup of raw elemental matter shaped moment-by-moment by focused willpower, dotted with Githzerai monasteries and Slaad spawning stones.',
    torilCrossings: ['Wild magic storms and Astral Color Pools (Jet Black)'],
    notableSites: ['Shra’kt’lor (Githzerai)', 'Spawning Stone', 'Shifting Monasteries'],
    connectedPlanes: ['Astral Sea', 'Sigil / Xaos', 'Ysgard', 'Pandemonium'],
    accentColor: '#0284c7',
    wheelAngleDeg: 112.5,
  },
  {
    id: 'pandemonium',
    name: 'Pandemonium',
    subtitle: 'Windswept Depths · Chaotic Neutral / Evil Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'CN / CE',
    description:
      'Endless subterranean stone tunnels scoured by howling, sanity-eroding gales where exiles and forgotten secrets are buried.',
    torilCrossings: ['Cursed storm-caverns and Astral Color Pools (Magenta)'],
    notableSites: ['Pandesmos', 'Cocytus', 'Phlegethon', 'Agathion', 'Winter’s Hall (Auril)'],
    connectedPlanes: ['Astral Sea', 'Sigil / Bedlam', 'Limbo', 'The Abyss'],
    accentColor: '#6d28d9',
    wheelAngleDeg: 135,
  },
  {
    id: 'abyss',
    name: 'The Abyss',
    subtitle: 'Infinite Layers · Chaotic Evil Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Chaotic Evil (CE)',
    description:
      'An endless, corrupting spiral of chaotic evil layers ruled by demon lords, locked in the eternal Blood War against the Nine Hells.',
    torilCrossings: ['Underdark Demonweb rifts (Lolth)', 'Demonic summoning breaches'],
    notableSites: ['Pazunia (Plain of Infinite Portals)', 'Demonweb Pits', 'Azzagrat', 'Gaping Maw'],
    connectedPlanes: ['River Styx', 'Astral Sea', 'Sigil / Plague-Mort', 'Carceri'],
    accentColor: '#991b1b',
    wheelAngleDeg: 157.5,
  },
  {
    id: 'carceri',
    name: 'Carceri',
    subtitle: 'The Tarterian Depths · Chaotic / Neutral Evil Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'CE / NE',
    description:
      'Six nested layers of orb-worlds functioning as a cosmic prison where every portal in is easy to find, and escape demands bitter betrayal or staggering power.',
    torilCrossings: ['Ancient planar oubliettes and Astral Color Pools (Olive)'],
    notableSites: ['Othrys', 'Cathrys', 'Minethys', 'Colothys', 'Porphatys', 'Agathys'],
    connectedPlanes: ['River Styx', 'Sigil / Curst', 'The Abyss', 'Hades'],
    accentColor: '#7f1d1d',
    wheelAngleDeg: 180,
  },
  {
    id: 'hades',
    name: 'Hades',
    subtitle: 'The Gray Waste · Neutral Evil Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Neutral Evil (NE)',
    description:
      'Three ashen glooms—Oinos, Niflheim, and Pluton—that bleed color, memory, and hope from visitors, serving as a prime battleground of the Blood War.',
    torilCrossings: ['Deep roots of Yggdrasil (Niflheim)', 'Astral Color Pools (Rust)'],
    notableSites: ['Oinos', 'Niflheim', 'Pluton', 'Khin-Oin (Wasting Tower)'],
    connectedPlanes: ['River Styx', 'Yggdrasil', 'Sigil / Hopeless', 'Gehenna'],
    accentColor: '#475569',
    wheelAngleDeg: 202.5,
  },
  {
    id: 'gehenna',
    name: 'Gehenna',
    subtitle: 'The Bleak Eternity · Neutral / Lawful Evil Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'NE / LE',
    description:
      'Four steep volcanic mountains floating in a fiery void without level ground, home to mercenary Yugoloth legions.',
    torilCrossings: ['Yugoloth contract circles and Astral Color Pools (Russet)'],
    notableSites: ['Khalas', 'Chamada', 'Mungoth', 'Krangath', 'Tower of the Arcanaloths'],
    connectedPlanes: ['River Styx', 'Sigil / Torch', 'Hades', 'The Nine Hells'],
    accentColor: '#9a3412',
    wheelAngleDeg: 225,
  },
  {
    id: 'nine-hells',
    name: 'The Nine Hells (Baator)',
    subtitle: 'Nine Infernal Layers · Lawful Evil Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Lawful Evil (LE)',
    description:
      'A ruthless hierarchy of nine descending layers ruled by Archdevils beneath Asmodeus, bound by ironclad infernal contracts and eternal warfare.',
    torilCrossings: [
      'Notorious infernal breaches at Dragonspear Castle opening into Avernus',
      'Fields of the Dead war-rifts and infernal contract circles',
    ],
    notableSites: ['Avernus', 'Dis', 'Minauros', 'Phlegethos', 'Stygia', 'Malbolge', 'Maladomini', 'Cania', 'Nessus'],
    connectedPlanes: ['Toril (Dragonspear Castle)', 'River Styx', 'Sigil / Ribcage', 'Acheron'],
    accentColor: '#b91c1c',
    wheelAngleDeg: 247.5,
  },
  {
    id: 'acheron',
    name: 'Acheron',
    subtitle: 'Infinite Battlefield · Lawful Evil / Neutral Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'LE / LN',
    description:
      'Colossal iron cubes drifting and colliding across a dark void, ringing with eternal clashes of disciplined legions and goblinoid hosts.',
    torilCrossings: ['War-shrines of Bane and Maglubiyet', 'Astral Color Pools (Flame Red)'],
    notableSites: ['Avalas', 'Thuldanin', 'Tintibulus', 'Ocanthus', 'Banehold'],
    connectedPlanes: ['River Styx', 'Sigil / Rigus', 'The Nine Hells', 'Mechanus'],
    accentColor: '#52525b',
    wheelAngleDeg: 270,
  },
  {
    id: 'mechanus',
    name: 'Mechanus',
    subtitle: 'Clockwork Nirvana · Lawful Neutral Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'Lawful Neutral (LN)',
    description:
      'Interlocking continent-sized brass and iron gears turning in absolute mathematical precision, home to Primus and the Modron hierarchy.',
    torilCrossings: ['Temples of Gond and Helm', 'Astral Color Pools (Diamond Blue)'],
    notableSites: ['Regulus', 'Neumannus', 'Hall of Concordance', 'Great Modron March'],
    connectedPlanes: ['Astral Sea', 'Sigil / Automata', 'Acheron', 'Arcadia'],
    accentColor: '#b45309',
    wheelAngleDeg: 292.5,
  },
  {
    id: 'arcadia',
    name: 'Arcadia',
    subtitle: 'Peaceable Kingdoms · Lawful Neutral / Good Outer Plane',
    category: 'Outer Plane',
    alignmentOrBand: 'LN / LG',
    description:
      'Symmetric orchards, terraced meadows, and disciplined skies where day and night divide cleanly across the horizon in orderly harmony.',
    torilCrossings: ['Monastic orders of Azuth and Helm', 'Astral Color Pools (Saffron)'],
    notableSites: ['Abellio', 'Buxenus', 'Orb of Day and Night', 'Mount Clangeddin'],
    connectedPlanes: ['Astral Sea', 'Sigil / Fortitude', 'Mechanus', 'Mount Celestia'],
    accentColor: '#d97706',
    wheelAngleDeg: 315,
  },

  // === 5. OUTSIDE THE GREAT WHEEL ===
  {
    id: 'far-realm',
    name: 'The Far Realm',
    subtitle: 'Outside the Great Wheel · Alien & Aberrant Frontier',
    category: 'Beyond Great Wheel',
    alignmentOrBand: 'Outside Cosmology · Aberrant',
    description:
      'An alien, maddening dimension existing wholly outside the boundaries of the Great Wheel cosmology. Though not naturally connected to Toril, aberrations (beholders, mind flayers, aboleths) and elder evils periodically tear aberrant rifts into the Underdark and Wildspace.',
    torilCrossings: [
      'Aberrant rifts torn into the deep Underdark',
      'Star-spawn incursions drifting through Wildspace outside Realmspace',
    ],
    notableSites: ['Translucent Shifting Layers', 'Elder Evil Thresholds', 'Mind Flayer Nautiloid Incursions'],
    connectedPlanes: ['Unnatural Tears into Underdark & Wildspace Only'],
    accentColor: '#be185d',
  },
];
