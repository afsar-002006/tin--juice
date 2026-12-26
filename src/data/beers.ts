export type IngredientKind =
  | "hop"
  | "grapefruit"
  | "grain"
  | "lime"
  | "salt"
  | "bean"
  | "nib"
  | "oat"
  | "lemon"
  | "mango"
  | "kokum"
  | "berry";

export type MotifKind = "flames" | "waves" | "stars" | "rays" | "halftone" | "rings";
export type BreathKind = "fire" | "frost" | "steam" | "sparkle" | "juice" | "sour";

export interface BeerMark {
  phrase: string;
  style: "band" | "underline" | "ring";
  note: string;
}

export interface TastingNote {
  title: string;
  text: string;
  color: string;
}

export interface BeerIngredient {
  type: IngredientKind;
  label: string;
  color?: string;
}

export interface Beer {
  id: string;
  index: number;
  name: string;
  canWord: string;
  style: string;
  release: string;
  abv: string;
  ibu: number;
  volume: string;
  price: number;
  serveTemp: number;
  features: [string, string, string];
  blurb: string;
  description: string;
  marks: [BeerMark, BeerMark, BeerMark];
  tastingNotes: [TastingNote, TastingNote, TastingNote];
  pourNote: string;
  windUnit: string;
  colors: {
    can: string;
    labelInk: string;
    accent: string;
    deep: string;
    lid: string;
    liquid: string;
    foam: string;
    splash: [string, string, string, string];
  };
  motif: MotifKind;
  breath: BreathKind;
  ingredients: [BeerIngredient, BeerIngredient, BeerIngredient];
}

export const BEERS: Beer[] = [
  {
    id: "ember",
    index: 0,
    name: "Ember",
    canWord: "EMBER",
    style: "West Coast IPA",
    release: "BATCH 01",
    abv: "6.5%",
    ibu: 62,
    volume: "500 ml",
    price: 240,
    serveTemp: 5,
    features: ["Piney resin", "Ruby grapefruit", "Dry crisp finish"],
    blurb:
      "Our loudest can. Piney resin up front, a flash of grapefruit, and a bitterness that knows exactly when to leave.",
    description:
      "Our loudest can. Piney resin up front, a flash of grapefruit, and a bitterness that knows exactly when to leave. Brewed for people who read the hop bill first.",
    marks: [
      {
        phrase: "loudest can",
        style: "band",
        note: "Double dry-hopped in the cold tank before canning.",
      },
      {
        phrase: "flash of grapefruit",
        style: "underline",
        note: "Pithy citrus from a heavy whirlpool of Citra.",
      },
      {
        phrase: "hop bill",
        style: "ring",
        note: "Simcoe, Chinook, and Mosaic in bold equal measure.",
      },
    ],
    tastingNotes: [
      {
        title: "GRAPEFRUIT",
        text: "Pithy citrus from a heavy whirlpool of Citra.",
        color: "#f6a444",
      },
      {
        title: "TOASTED MALT",
        text: "A thin crust of caramel to hold it all up.",
        color: "#16120e",
      },
      {
        title: "PINE RESIN",
        text: "Mosaic dry-hop, sticky and green.",
        color: "#2d6a36",
      },
    ],
    pourNote: "ember pours bright gold",
    windUnit: "HOPS / SEC",
    colors: {
      can: "#d23a22",
      labelInk: "#ffffff",
      accent: "#d23a22",
      deep: "#781d0f",
      lid: "#d8dcd8",
      liquid: "#d87c24",
      foam: "#fff3de",
      splash: ["#d23a22", "#e85d35", "#f0854a", "#9c2212"],
    },
    motif: "flames",
    breath: "fire",
    ingredients: [
      { type: "hop", label: "HOPS", color: "#80b844" },
      { type: "grapefruit", label: "GRAPEFRUIT", color: "#ff7251" },
      { type: "grain", label: "MALT", color: "#c99244" },
    ],
  },
  {
    id: "tide",
    index: 1,
    name: "Tide",
    canWord: "TIDE",
    style: "Coastal Lager",
    release: "BATCH 02",
    abv: "4.8%",
    ibu: 18,
    volume: "500 ml",
    price: 190,
    serveTemp: 3,
    features: ["Coastal lime", "Pinch of sea salt", "Snap-cold finish"],
    blurb:
      "Cold-conditioned with coastal lime and sea salt. Crisp as wet stone, bright on the tongue, and built for sunny afternoons.",
    description:
      "Cold-conditioned with coastal lime and sea salt. Crisp as wet stone, bright on the tongue, and built for Bengaluru afternoons that refuse to cool down.",
    marks: [
      {
        phrase: "coastal lime",
        style: "band",
        note: "Zested fresh by hand at the end of the boil.",
      },
      {
        phrase: "wet stone",
        style: "underline",
        note: "Soft Bengaluru water tuned with mineral salts.",
      },
      {
        phrase: "Bengaluru afternoons",
        style: "ring",
        note: "Lagered cold for 28 days until crystal clear.",
      },
    ],
    tastingNotes: [
      {
        title: "KEY LIME",
        text: "Bright zest and clean tartness right on the nose.",
        color: "#69b842",
      },
      {
        title: "SEA SALT",
        text: "A brisk mineral snap that keeps you reaching back.",
        color: "#2457d6",
      },
      {
        title: "PILS MALT",
        text: "Cracker-light cereal sweetness underneath.",
        color: "#16120e",
      },
    ],
    pourNote: "tide pours pale straw",
    windUnit: "LIMES / SEC",
    colors: {
      can: "#2457d6",
      labelInk: "#ffffff",
      accent: "#2457d6",
      deep: "#132f7a",
      lid: "#d8dcd8",
      liquid: "#e8cb5c",
      foam: "#ffffff",
      splash: ["#2457d6", "#4278f5", "#72a0ff", "#153a99"],
    },
    motif: "waves",
    breath: "frost",
    ingredients: [
      { type: "lime", label: "LIME", color: "#70c43c" },
      { type: "salt", label: "SEA SALT", color: "#dbe8f8" },
      { type: "grain", label: "MALT", color: "#d4b068" },
    ],
  },
  {
    id: "nightjar",
    index: 2,
    name: "Nightjar",
    canWord: "NIGHTJAR",
    style: "Coffee Oat Stout",
    release: "BATCH 03",
    abv: "7.2%",
    ibu: 35,
    volume: "500 ml",
    price: 260,
    serveTemp: 9,
    features: ["Estate coffee", "Raw cacao nibs", "Silky rolled oats"],
    blurb:
      "Velvet-black and roasted deep. Cold-steeped Chikmagalur coffee meets cacao nibs and rolled oats for a midnight sip.",
    description:
      "Velvet-black and roasted deep. Cold-steeped Chikmagalur coffee meets raw cacao nibs and rolled oats for a stout that drinks like midnight.",
    marks: [
      {
        phrase: "Velvet-black",
        style: "band",
        note: "Flaked and malted oats make the body plush.",
      },
      {
        phrase: "Chikmagalur coffee",
        style: "underline",
        note: "Single-estate medium roast steeped cold for 18 hours.",
      },
      {
        phrase: "drinks like midnight",
        style: "ring",
        note: "Smooth roasted bitterness without acridity.",
      },
    ],
    tastingNotes: [
      {
        title: "COLD BREW",
        text: "Toasted hazelnut and dark espresso crema.",
        color: "#c9962f",
      },
      {
        title: "CACAO NIB",
        text: "Bittersweet dark chocolate on the mid-palate.",
        color: "#4a2c1c",
      },
      {
        title: "ROLLED OATS",
        text: "Creamy, lingering velvet mouthfeel.",
        color: "#16120e",
      },
    ],
    pourNote: "nightjar pours obsidian",
    windUnit: "BEANS / SEC",
    colors: {
      can: "#181412",
      labelInk: "#f4d37e",
      accent: "#c9962f",
      deep: "#42300c",
      lid: "#d9b45a",
      liquid: "#26160e",
      foam: "#c8a982",
      splash: ["#c9962f", "#e0b34f", "#8a6216", "#2b211a"],
    },
    motif: "stars",
    breath: "steam",
    ingredients: [
      { type: "bean", label: "COFFEE", color: "#4e2e1a" },
      { type: "nib", label: "CACAO", color: "#3b2316" },
      { type: "oat", label: "OATS", color: "#d9c297" },
    ],
  },
  {
    id: "golden-hour",
    index: 3,
    name: "Golden Hour",
    canWord: "GOLDEN HOUR",
    style: "Czech Pilsner",
    release: "BATCH 04",
    abv: "5.0%",
    ibu: 32,
    volume: "500 ml",
    price: 200,
    serveTemp: 4,
    features: ["Whole-cone Saaz", "Bright lemon peel", "Dense noble foam"],
    blurb:
      "Slow-lagered for five weeks over whole-cone Saaz hops and lemon peel. Snappy bitter finish and foam that lingers.",
    description:
      "Slow-lagered for five weeks over whole-cone Saaz hops and lemon peel. Snappy bitter finish, honeyed malt backbone, and foam that stays to the last sip.",
    marks: [
      {
        phrase: "whole-cone Saaz",
        style: "band",
        note: "Spicy herbal aroma straight from Bohemia.",
      },
      {
        phrase: "Snappy bitter finish",
        style: "underline",
        note: "Decoction mashed for depth without heaviness.",
      },
      {
        phrase: "last sip",
        style: "ring",
        note: "Natural carbonation gives a fine, tight lace.",
      },
    ],
    tastingNotes: [
      {
        title: "SAAZ HOPS",
        text: "Peppery meadow herbs and floral spice.",
        color: "#76a838",
      },
      {
        title: "LEMON ZEST",
        text: "Sunny citrus brightness cutting the rich malt.",
        color: "#e9a800",
      },
      {
        title: "HONEY MALT",
        text: "Warm baked bread crust from Czech floor malt.",
        color: "#16120e",
      },
    ],
    pourNote: "golden hour pours pure amber",
    windUnit: "GRAINS / SEC",
    colors: {
      can: "#e9a800",
      labelInk: "#16120e",
      accent: "#e9a800",
      deep: "#805900",
      lid: "#e6d8a8",
      liquid: "#e6a622",
      foam: "#fff8e8",
      splash: ["#e9a800", "#ffbe1f", "#f58f00", "#a67500"],
    },
    motif: "rays",
    breath: "sparkle",
    ingredients: [
      { type: "hop", label: "SAAZ", color: "#88be42" },
      { type: "lemon", label: "LEMON", color: "#f6d128" },
      { type: "grain", label: "MALT", color: "#cfa246" },
    ],
  },
  {
    id: "haze",
    index: 4,
    name: "Haze",
    canWord: "HAZE",
    style: "Mango NEIPA",
    release: "BATCH 05",
    abv: "6.8%",
    ibu: 25,
    volume: "500 ml",
    price: 250,
    serveTemp: 6,
    features: ["Alphonso mango", "Pillowy oats", "Zero harsh bite"],
    blurb:
      "Thick with Alphonso mango purée and flaked oats, pillowy on the palate with zero harsh bite. Like sunrise in a glass.",
    description:
      "Thick with Alphonso mango purée and flaked oats, pillowy on the palate with zero harsh bite. Looks like sunrise in a glass and disappears twice as fast.",
    marks: [
      {
        phrase: "Alphonso mango",
        style: "band",
        note: "Ripe Ratnagiri purée added at peak fermentation.",
      },
      {
        phrase: "pillowy on the palate",
        style: "underline",
        note: "22% flaked oats and wheat for dense haze.",
      },
      {
        phrase: "sunrise in a glass",
        style: "ring",
        note: "Galaxy and Azacca hops double down on tropical juice.",
      },
    ],
    tastingNotes: [
      {
        title: "ALPHONSO",
        text: "Lush tropical nectar, sweet and aromatic.",
        color: "#ff7a45",
      },
      {
        title: "SOFT OATS",
        text: "Creamy cloud-like texture with soft bitterness.",
        color: "#16120e",
      },
      {
        title: "JUICY HOPS",
        text: "Passionfruit and peach skin on the finish.",
        color: "#e64a78",
      },
    ],
    pourNote: "haze pours glowing nectar",
    windUnit: "MANGOS / SEC",
    colors: {
      can: "#ff7a45",
      labelInk: "#ffffff",
      accent: "#ff7a45",
      deep: "#943915",
      lid: "#d8dcd8",
      liquid: "#f28e2c",
      foam: "#fff1d9",
      splash: ["#ff7a45", "#ff9d66", "#ff5c8a", "#c24b1d"],
    },
    motif: "halftone",
    breath: "juice",
    ingredients: [
      { type: "mango", label: "MANGO", color: "#ffa233" },
      { type: "hop", label: "HOPS", color: "#7eb844" },
      { type: "oat", label: "OATS", color: "#e8d2a6" },
    ],
  },
  {
    id: "kokum",
    index: 5,
    name: "Kokum",
    canWord: "KOKUM",
    style: "Pink-Salt Sour",
    release: "BATCH 06",
    abv: "4.2%",
    ibu: 8,
    volume: "500 ml",
    price: 220,
    serveTemp: 4,
    features: ["Konkan kokum", "Pink rock salt", "Wild berry snap"],
    blurb:
      "Tangy Konkan kokum steeped with wild berries and a pinch of pink rock salt. Electric magenta and impossibly refreshing.",
    description:
      "Tangy Konkan kokum steeped with wild berries and a pinch of pink rock salt. Electric magenta, mouth-watering tart, and impossibly refreshing.",
    marks: [
      {
        phrase: "Konkan kokum",
        style: "band",
        note: "Sun-dried rinds steeped cold for ruby colour and tang.",
      },
      {
        phrase: "pink rock salt",
        style: "underline",
        note: "Kala namak and Himalayan pink salt balance the sourness.",
      },
      {
        phrase: "Electric magenta",
        style: "ring",
        note: "No dyes—just hibiscus, kokum, and crushed berries.",
      },
    ],
    tastingNotes: [
      {
        title: "KOKUM",
        text: "Bright, savoury-sweet coastal fruit acidity.",
        color: "#9b2f7c",
      },
      {
        title: "PINK SALT",
        text: "A clean mineral lip-smack on the finish.",
        color: "#f29ab8",
      },
      {
        title: "WILD BERRY",
        text: "Jammy raspberry tartness that pops cold.",
        color: "#16120e",
      },
    ],
    pourNote: "kokum pours ruby magenta",
    windUnit: "KOKUM / SEC",
    colors: {
      can: "#9b2f7c",
      labelInk: "#ffffff",
      accent: "#9b2f7c",
      deep: "#541342",
      lid: "#d8dcd8",
      liquid: "#b82c7d",
      foam: "#fde6f4",
      splash: ["#9b2f7c", "#c94aa4", "#e369b8", "#61174d"],
    },
    motif: "rings",
    breath: "sour",
    ingredients: [
      { type: "kokum", label: "KOKUM", color: "#68194a" },
      { type: "salt", label: "PINK SALT", color: "#f6acc5" },
      { type: "berry", label: "BERRY", color: "#c8235d" },
    ],
  },
];

export function formatINR(amount: number): string {
  return "₹" + amount.toLocaleString("en-IN");
}

export function packPrice(sum: number): number {
  if (sum <= 0) return 0;
  return Math.ceil((sum * 0.88 + 1) / 10) * 10 - 1;
}
