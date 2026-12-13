// The cove's fish, baits, rods and fishing spots. Where and when you cast,
// and what you tie on, decides what is likely to find your hook.

export const ZONES = [
  { id: 'shallows', name: 'Sunny Shallows', from: 330, to: 560, depth: 0.34, blurb: 'small, eager, everywhere' },
  { id: 'kelp', name: 'Kelp Beds', from: 560, to: 900, depth: 0.58, blurb: 'ambush hunters hide here' },
  { id: 'deep', name: 'Deep Channel', from: 900, to: 1240, depth: 0.86, blurb: 'slow, heavy, worth the wait' },
];

export function zoneAt(x) {
  for (const zone of ZONES) if (x >= zone.from && x < zone.to) return zone;
  return x < ZONES[0].from ? ZONES[0] : ZONES[ZONES.length - 1];
}

// pattern: stripes | spots | bands | plain | glow — how fish-art.js paints it.
// hours: [first, last] the species feeds; outside that window it is rare.
export const SPECIES = [
  { id: 'minnow', name: 'Moon Minnow', rarity: 'common', zones: ['shallows'], hours: [6, 19],
    cm: [9, 16], kgPerCm: 0.004, basePrice: 3, fight: 0.25, pattern: 'plain',
    colors: ['#cfe8ef', '#7fb6c9', '#3f7d99'], note: 'Silver as a dropped coin.' },
  { id: 'perch', name: 'Ember Perch', rarity: 'common', zones: ['shallows', 'kelp'], hours: [6, 15],
    cm: [18, 32], kgPerCm: 0.016, basePrice: 8, fight: 0.45, pattern: 'stripes',
    colors: ['#ffb35c', '#f2762e', '#9c3d14'], note: 'Warm to the touch, or so the old dockhands swear.' },
  { id: 'darter', name: 'Kelp Darter', rarity: 'uncommon', zones: ['kelp'], hours: [8, 18],
    cm: [22, 38], kgPerCm: 0.014, basePrice: 15, fight: 0.7, pattern: 'bands',
    colors: ['#a8e063', '#4e9b47', '#1f5c33'], note: 'Gone before your eyes agree it was there.' },
  { id: 'carp', name: 'Copper Carp', rarity: 'uncommon', zones: ['shallows', 'deep'], hours: [6, 12],
    cm: [35, 62], kgPerCm: 0.045, basePrice: 22, fight: 0.8, pattern: 'spots',
    colors: ['#f2c078', '#c97b3d', '#7a4318'], note: 'A patient fish. It has read your intentions.' },
  { id: 'trout', name: 'Lantern Trout', rarity: 'rare', zones: ['kelp', 'deep'], hours: [16, 20],
    cm: [30, 52], kgPerCm: 0.028, basePrice: 42, fight: 1.05, pattern: 'glow',
    colors: ['#ffe9a8', '#f2a541', '#8a4b12'], note: 'It carries the cove lights under its skin at dusk.' },
  { id: 'eel', name: 'Glass Eel', rarity: 'rare', zones: ['deep'], hours: [17, 20],
    cm: [55, 95], kgPerCm: 0.012, basePrice: 55, fight: 1.15, pattern: 'glow',
    colors: ['#d8f6ff', '#7fd4e8', '#2b7d99'], note: 'You can watch its heart decide whether to fight.' },
  { id: 'sturgeon', name: 'Velvet Sturgeon', rarity: 'epic', zones: ['deep'], hours: [6, 10],
    cm: [80, 140], kgPerCm: 0.09, basePrice: 110, fight: 1.5, pattern: 'bands',
    colors: ['#b8a6d9', '#6f5aa8', '#35255e'], note: 'Older than the dock. Possibly older than the cove.' },
  { id: 'koi', name: 'Crown Koi', rarity: 'legendary', zones: ['kelp'], hours: [18, 20],
    cm: [45, 70], kgPerCm: 0.05, basePrice: 240, fight: 1.35, pattern: 'spots',
    colors: ['#fff3d6', '#ffb347', '#c1440e'], note: 'One in the cove, the market says. One.' },
];

export const RARITY_STYLE = {
  common: { label: 'Common', color: '#b9d6de' },
  uncommon: { label: 'Uncommon', color: '#8fe388' },
  rare: { label: 'Rare', color: '#6fc3ff' },
  epic: { label: 'Epic', color: '#c39bff' },
  legendary: { label: 'Legendary', color: '#ffc94d' },
};

export const BAITS = [
  { id: 'worm', name: 'Dock Worms', price: 0, lure: 1.0, rareBoost: 1.0, blurb: 'free, honest, unremarkable' },
  { id: 'shrimp', name: 'Pink Shrimp', price: 18, lure: 1.35, rareBoost: 1.6, blurb: 'bites come faster, bigger fish notice' },
  { id: 'glow', name: 'Glow Lure', price: 45, lure: 1.15, rareBoost: 2.6, blurb: 'dusk hunters cannot leave it alone' },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, strength: 1.0, blurb: 'bends like it means it' },
  { id: 'cedar', name: 'Cedar Rod', price: 60, strength: 1.35, blurb: 'a calmer line under load' },
  { id: 'lantern', name: 'Lantern Rod', price: 150, strength: 1.8, blurb: 'built for the deep channel' },
];

const RARITY_WEIGHT = { common: 100, uncommon: 46, rare: 16, epic: 5, legendary: 1.6 };

/** Pick the species that took the bait, weighted by spot, hour and bait. */
export function rollSpecies(rng, zone, hour, bait) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.zones.includes(zone.id)) continue;
    let w = RARITY_WEIGHT[sp.rarity];
    const feeding = hour >= sp.hours[0] && hour <= sp.hours[1];
    if (!feeding) w *= 0.12;
    if (sp.rarity !== 'common' && sp.rarity !== 'uncommon') w *= bait.rareBoost;
    pool.push([sp, w]);
  }
  let total = 0;
  for (const [, w] of pool) total += w;
  let roll = rng.next() * total;
  for (const [sp, w] of pool) {
    roll -= w;
    if (roll <= 0) return sp;
  }
  return pool[0][0];
}

/** Roll one caught fish: its size, weight and what the market will pay. */
export function rollCatch(rng, species) {
  // Sizes lean small; a near-maximum fish is a story.
  const t = Math.pow(rng.next(), 1.6);
  const cm = Math.round((species.cm[0] + t * (species.cm[1] - species.cm[0])) * 10) / 10;
  const kg = Math.round(cm * species.kgPerCm * (0.85 + rng.next() * 0.4) * 100) / 100;
  const sizeBonus = 1 + t * 1.8;
  const price = Math.max(1, Math.round(species.basePrice * sizeBonus));
  return { speciesId: species.id, cm, kg, price, trophy: t > 0.82 };
}

export function speciesById(id) {
  return SPECIES.find((sp) => sp.id === id) ?? SPECIES[0];
}
