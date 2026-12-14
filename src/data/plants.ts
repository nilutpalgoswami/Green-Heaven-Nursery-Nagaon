import type {
  CareLevel,
  IndoorSubCategory,
  Product,
  SpaceTag,
  SunlightRequirement,
  WateringLevel,
} from '../types/nursery';

export interface IndoorPlantSeed {
  slug: string;
  name: string;
  subCategory: IndoorSubCategory;
  price: number;
  sunlight: SunlightRequirement;
  watering: WateringLevel;
  careTip: string;
  petFriendly: boolean;
  badge: string;
  careLevel?: CareLevel;
  spaceTags?: SpaceTag[];
}

const DEFAULT_PACK_SIZE = 'Pack of 1 (Grow Bag / 4-5 inch Nursery Pot)';

function wateringGuideFor(w: WateringLevel): string {
  switch (w) {
    case 'Low':
      return 'Low watering: water once every 10–14 days only after soil dries completely.';
    case 'Keep Lightly Moist':
      return 'Keep lightly moist: water 2–3 times a week and mist foliage in dry weather.';
    default:
      return 'Moderate watering: water every 4–6 days when the top 1–2 inches of soil feel dry.';
  }
}

function deriveCareLevel(subCategory: IndoorSubCategory, watering: WateringLevel): CareLevel {
  if (watering === 'Low' || subCategory === 'Air Purifying' || subCategory === 'Succulents') {
    return 'Low Maintenance';
  }
  if (subCategory === 'Calathea & Ficus' || subCategory === 'Exotic & Monstera') {
    return 'Moderate';
  }
  return 'Easy';
}

function resolvePlantImage(seed: IndoorPlantSeed): string {
  const slug = seed.slug;

  // Specific plant-to-photo matches
  if (slug.includes('snake-plant') || slug.includes('zz-plant')) {
    return '/images/snake_plant.jpg';
  }
  if (slug.includes('palm')) {
    return '/images/areca_palm.jpg';
  }
  if (slug.includes('monstera') || slug === 'alocasia-polly') {
    return '/images/monstera.jpg';
  }
  if (slug === 'anthurium-indoor-flowering' || slug === 'kalanchoe-indoor-flowering') {
    return '/images/flower_plants.jpg';
  }
  if (
    slug === 'philodendron-imperial-red' ||
    slug === 'philodendron-prince-of-orange' ||
    slug === 'philodendron-pink-princess-sapling' ||
    slug === 'rex-begonia'
  ) {
    return '/images/aglaonema_colorful.jpg';
  }
  if (
    slug.includes('rubber-plant') ||
    slug.includes('ficus') ||
    slug === 'fiddle-leaf-fig' ||
    slug === 'song-of-india' ||
    slug === 'dracaena-mahatma'
  ) {
    return '/images/ornamental_plants.jpg';
  }
  if (
    slug === 'peace-lily-spathiphyllum' ||
    slug === 'spider-plant-chlorophytum' ||
    slug.includes('dieffenbachia') ||
    slug.includes('dracaena-')
  ) {
    return '/images/indoor_plants.jpg';
  }
  if (slug === 'fittonia-pink-red-vein') {
    return '/images/syngonium_pink_green.jpg';
  }
  if (slug === 'watermelon-peperomia' || slug === 'emerald-ripple-peperomia') {
    return '/images/indoor_plants.jpg';
  }
  if (
    slug === 'english-ivy' ||
    slug === 'string-of-hearts' ||
    slug === 'turtle-vine' ||
    slug === 'purple-heart-tradescantia' ||
    slug === 'golden-money-plant'
  ) {
    return '/images/pothos_money_plant.jpg';
  }

  // Subcategory-level verified nursery photography
  switch (seed.subCategory) {
    case 'Pothos & Vines':
      return '/images/pothos_money_plant.jpg';
    case 'Syngonium':
      return '/images/syngonium_pink_green.jpg';
    case 'Aglaonema':
      return '/images/aglaonema_colorful.jpg';
    case 'Exotic & Monstera':
      return '/images/monstera.jpg';
    case 'Succulents':
      return '/images/succulents_jade_aloe.jpg';
    case 'Lucky & Desk':
      return '/images/lucky_bamboo_desk.jpg';
    case 'Palms & Dracaena':
      return '/images/areca_palm.jpg';
    case 'Calathea & Ficus':
    case 'Ferns & Hanging':
      return '/images/calathea_ferns_hanging.jpg';
    case 'Air Purifying':
    default:
      return '/images/indoor_plants.jpg';
  }
}

function buildIndoorPlant(seed: IndoorPlantSeed): Product {
  const originalPrice = Math.round(seed.price * 1.25);
  const careLevel = seed.careLevel ?? deriveCareLevel(seed.subCategory, seed.watering);
  const spaceTags = new Set<SpaceTag>(seed.spaceTags ?? []);
  if (seed.sunlight === 'Low Light') spaceTags.add('low-light');
  if (seed.petFriendly) spaceTags.add('pet-friendly');
  if (careLevel === 'Easy' || careLevel === 'Low Maintenance') spaceTags.add('beginner-friendly');
  if (seed.subCategory === 'Lucky & Desk' || seed.subCategory === 'Succulents') {
    spaceTags.add('office-desk');
    spaceTags.add('gifting');
  }

  const imageUrl = resolvePlantImage(seed);

  return {
    id: seed.slug,
    name: seed.name,
    category: 'Indoor Plants',
    subCategory: seed.subCategory,
    price: seed.price,
    originalPrice,
    stock: 25,
    image: imageUrl,
    images: [imageUrl],
    description: `${seed.name} (${seed.subCategory}) — healthy live indoor plant grown at Green Heaven Nursery, Kawaimari, Nagaon. ${seed.careTip}`,
    careLevel,
    sunlight: seed.sunlight,
    watering: seed.watering,
    wateringGuide: wateringGuideFor(seed.watering),
    packSize: DEFAULT_PACK_SIZE,
    potSize: DEFAULT_PACK_SIZE,
    careTip: seed.careTip,
    petFriendly: seed.petFriendly,
    badge: seed.badge,
    whatsappOrderText: `Hello Green Heaven Nursery, I want to order "${seed.name}" at ₹${seed.price} (${DEFAULT_PACK_SIZE}). Please confirm availability.`,
    rating: 0,
    reviewsCount: 0,
    isAvailable: true,
    isFeatured: false,
    status: 'published',
    spaceTags: Array.from(spaceTags),
  };
}

/**
 * Complete 100 Indoor Plants catalog (10 sub-categories × 10 plants each)
 * with genuine, budget-friendly Indian nursery pricing.
 */
const INDOOR_PLANT_SEEDS: IndoorPlantSeed[] = [
  // =========================================================================
  // 1. SUBCATEGORY: Air Purifying (1–10)
  // =========================================================================
  {
    slug: 'golden-money-plant',
    name: 'Golden Money Plant (Epipremnum aureum)',
    subCategory: 'Air Purifying',
    price: 59,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Grows effortlessly in soil or water; trim trailing vines in monsoon to encourage fuller indoor growth.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly', 'gifting'],
  },
  {
    slug: 'snake-plant-green',
    name: 'Snake Plant Green (Sansevieria zeylanica)',
    subCategory: 'Air Purifying',
    price: 89,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Avoid overwatering during Assam humidity; let the potting mix dry fully between waterings.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'snake-plant-laurentii',
    name: 'Snake Plant Laurentii (Golden Edged)',
    subCategory: 'Air Purifying',
    price: 119,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Keep near a bright window to preserve the bright yellow leaf edges and use well-draining sandy soil.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['low-light', 'office-desk', 'gifting'],
  },
  {
    slug: 'dwarf-snake-plant-hahnii',
    name: 'Dwarf Snake Plant (Sansevieria hahnii)',
    subCategory: 'Air Purifying',
    price: 99,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Water at the soil rim instead of the leaf rosette center to prevent rot in humid weather.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'office-desk', 'gifting'],
  },
  {
    slug: 'snake-plant-moonshine',
    name: 'Snake Plant Moonshine (Silver Green)',
    subCategory: 'Air Purifying',
    price: 149,
    sunlight: 'Bright Indirect Light',
    watering: 'Low',
    careTip: 'Give bright filtered indoor light to maintain its signature pale silvery-green leaves.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light', 'office-desk'],
  },
  {
    slug: 'areca-palm-sapling',
    name: 'Areca Palm (1–1.5 ft Sapling)',
    subCategory: 'Air Purifying',
    price: 119,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Loves Assam humidity; mist fronds weekly and keep away from harsh afternoon sun to stop brown tips.',
    petFriendly: true,
    badge: 'Air Purifier',
    spaceTags: ['pet-friendly', 'beginner-friendly'],
  },
  {
    slug: 'peace-lily-spathiphyllum',
    name: 'Peace Lily (Spathiphyllum)',
    subCategory: 'Air Purifying',
    price: 149,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Leaves droop gently to remind you when thirsty; feed diluted vermicompost tea monthly for white blooms.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['low-light', 'gifting'],
  },
  {
    slug: 'spider-plant-chlorophytum',
    name: 'Spider Plant (Chlorophytum comosum)',
    subCategory: 'Air Purifying',
    price: 69,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Use stored or filtered water when possible to prevent leaf-tip browning in warm Indian summers.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'beginner-friendly'],
  },
  {
    slug: 'green-zz-plant',
    name: 'Green ZZ Plant (Zamioculcas zamiifolia)',
    subCategory: 'Air Purifying',
    price: 149,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Stores water in underground rhizomes; water only once every 2 weeks in Indian monsoon and winter.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'raven-zz-plant',
    name: 'Raven ZZ Plant (Black Foliage)',
    subCategory: 'Air Purifying',
    price: 249,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'New shoots emerge lime-green and mature into glossy jet-black; keep soil airy with cocopeat and perlite.',
    petFriendly: false,
    badge: 'Rare',
    spaceTags: ['low-light', 'office-desk', 'gifting'],
  },

  // =========================================================================
  // 2. SUBCATEGORY: Pothos & Vines (11–20)
  // =========================================================================
  {
    slug: 'neon-money-plant',
    name: 'Neon Money Plant (Epipremnum Neon)',
    subCategory: 'Pothos & Vines',
    price: 79,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Place in bright indirect light near a window so the electric lime leaves stay glowing and bright.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'beginner-friendly'],
  },
  {
    slug: 'marble-queen-pothos',
    name: 'Marble Queen Pothos',
    subCategory: 'Pothos & Vines',
    price: 89,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Needs slightly brighter indirect light than Golden Pothos to preserve crisp creamy-white marbling.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['beginner-friendly'],
  },
  {
    slug: 'njoy-pothos',
    name: "N'Joy Pothos (Compact Variegated)",
    subCategory: 'Pothos & Vines',
    price: 99,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Allow top 2 inches of soil to dry before watering to prevent brown spots on white leaf patches.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['office-desk', 'beginner-friendly'],
  },
  {
    slug: 'manjula-pothos',
    name: 'Manjula Pothos',
    subCategory: 'Pothos & Vines',
    price: 129,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Thrives in humid Indian rooms with gentle airflow; wipe wide variegated leaves monthly with a damp cloth.',
    petFriendly: false,
    badge: 'Air Purifier',
  },
  {
    slug: 'satin-pothos-scindapsus',
    name: 'Satin Pothos (Scindapsus pictus)',
    subCategory: 'Pothos & Vines',
    price: 139,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Leaves curl slightly when ready for water; avoid misting velvety silver leaves heavily at night.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light'],
  },
  {
    slug: 'cebu-blue-pothos',
    name: 'Cebu Blue Pothos',
    subCategory: 'Pothos & Vines',
    price: 149,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Train onto a cocopeat moss pole during monsoon to unlock larger silvery-blue foliage.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'heartleaf-philodendron',
    name: 'Heartleaf Philodendron (P. hederaceum)',
    subCategory: 'Pothos & Vines',
    price: 89,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'One of the easiest trailing plants for Indian apartments; pinch tips every 2 months for a bushy basket.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'beginner-friendly'],
  },
  {
    slug: 'philodendron-brasil',
    name: 'Philodendron Brasil',
    subCategory: 'Pothos & Vines',
    price: 119,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Keep in bright curtain-filtered light so every heart-shaped leaf shows vibrant lemon-yellow stripes.',
    petFriendly: false,
    badge: 'Air Purifier',
  },
  {
    slug: 'philodendron-micans',
    name: 'Philodendron Micans (Velvet Leaf)',
    subCategory: 'Pothos & Vines',
    price: 159,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Keep out of direct harsh sun to protect its shimmering bronze-green velvety leaf sheen.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'wandering-jew-zebrina',
    name: 'Wandering Jew (Tradescantia zebrina)',
    subCategory: 'Pothos & Vines',
    price: 59,
    sunlight: 'Filtered Morning Sun',
    watering: 'Moderate',
    careTip: 'Water directly at the soil base rather than over leaves, and give 1–2 hours of gentle morning light for rich purple stripes.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['beginner-friendly'],
  },

  // =========================================================================
  // 3. SUBCATEGORY: Syngonium (21–30)
  // =========================================================================
  {
    slug: 'syngonium-green-classic',
    name: 'Syngonium Green Classic (Arrowhead Plant)',
    subCategory: 'Syngonium',
    price: 59,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Adapts wonderfully to Indian indoor humidity; prune leggy stems anytime to keep a lush table bush.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'syngonium-white-butterfly',
    name: 'Syngonium White Butterfly',
    subCategory: 'Syngonium',
    price: 69,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Rotate the pot weekly near a bright window so the creamy-white arrowhead foliage grows evenly.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['office-desk', 'beginner-friendly'],
  },
  {
    slug: 'syngonium-pink-allusion',
    name: 'Syngonium Pink Allusion',
    subCategory: 'Syngonium',
    price: 99,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Give bright indirect daylight to intensify the pastel blush-pink veins on every new leaf.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['office-desk', 'gifting'],
  },
  {
    slug: 'syngonium-neon-robusta',
    name: 'Syngonium Neon Robusta (Full Pink)',
    subCategory: 'Syngonium',
    price: 119,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Keep in bright filtered light and feed balanced vermicompost once a month for bubblegum-pink leaves.',
    petFriendly: false,
    badge: 'Vastu Favorite',
    spaceTags: ['office-desk', 'gifting'],
  },
  {
    slug: 'syngonium-pixie',
    name: 'Syngonium Pixie (Mini Dwarf)',
    subCategory: 'Syngonium',
    price: 79,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Naturally compact desk plant; water only when the top inch of cocopeat-rich soil turns dry.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'syngonium-berry-allusion',
    name: 'Syngonium Berry Allusion',
    subCategory: 'Syngonium',
    price: 99,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Thrives in warm Assam summers; mist lightly in dry winter afternoons to prevent crispy margins.',
    petFriendly: false,
    badge: 'Under ₹99',
  },
  {
    slug: 'syngonium-confetti',
    name: 'Syngonium Confetti (Pink Splash)',
    subCategory: 'Syngonium',
    price: 149,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Bright morning window light brings out vibrant magenta speckles across the soft green leaves.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'syngonium-albo-variegata',
    name: 'Syngonium Albo Variegata',
    subCategory: 'Syngonium',
    price: 249,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Provide bright indirect light and a chunky airy mix with bark and perlite to keep half-moon white leaves crisp.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'syngonium-mojito',
    name: 'Syngonium Mojito (Mottled)',
    subCategory: 'Syngonium',
    price: 229,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Thrives in warm humid balconies or bright indoor corners; avoid cold AC drafts directly on leaves.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'syngonium-wendlandii',
    name: 'Syngonium Wendlandii (Velvet Silver)',
    subCategory: 'Syngonium',
    price: 179,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Loves shaded humid spots; keep potting mix evenly moist without letting water stagnate in the saucer.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light'],
  },

  // =========================================================================
  // 4. SUBCATEGORY: Aglaonema (31–40)
  // =========================================================================
  {
    slug: 'aglaonema-silver-bay',
    name: 'Aglaonema Silver Bay',
    subCategory: 'Aglaonema',
    price: 149,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Super forgiving indoor foliage; tolerates AC offices and low-light corners when watered sparingly.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'aglaonema-lipstick',
    name: 'Aglaonema Lipstick (Siam Aurora)',
    subCategory: 'Aglaonema',
    price: 169,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Bright filtered indoor light intensifies the fiery crimson leaf rims; use loose cocopeat-perlite soil.',
    petFriendly: false,
    badge: 'Vastu Favorite',
    spaceTags: ['gifting'],
  },
  {
    slug: 'aglaonema-snow-white',
    name: 'Aglaonema Snow White',
    subCategory: 'Aglaonema',
    price: 159,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Water only when top 2 inches dry out; keep away from harsh midday sun so white spots never scorch.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['low-light', 'office-desk'],
  },
  {
    slug: 'aglaonema-pink-valentine',
    name: 'Aglaonema Pink Valentine',
    subCategory: 'Aglaonema',
    price: 199,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Protect from soggy monsoon pots by using a terracotta or well-drained pot with airy potting mix.',
    petFriendly: false,
    badge: 'Vastu Favorite',
    spaceTags: ['gifting'],
  },
  {
    slug: 'aglaonema-super-red',
    name: 'Aglaonema Super Red',
    subCategory: 'Aglaonema',
    price: 229,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Give bright indirect light near an east window to keep new leaves rich scarlet-red all year.',
    petFriendly: false,
    badge: 'Rare',
    spaceTags: ['gifting'],
  },
  {
    slug: 'aglaonema-super-white',
    name: 'Aglaonema Super White',
    subCategory: 'Aglaonema',
    price: 219,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Wipe white foliage softly every 2 weeks so dust never blocks light absorption indoors.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'aglaonema-sparkling-sarah',
    name: 'Aglaonema Sparkling Sarah',
    subCategory: 'Aglaonema',
    price: 199,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Thrives in warm humid rooms; reduce watering frequency to once a week during cool Assam winters.',
    petFriendly: false,
    badge: 'Air Purifier',
  },
  {
    slug: 'aglaonema-dove',
    name: 'Aglaonema Dove (Classic Green-White)',
    subCategory: 'Aglaonema',
    price: 139,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Excellent beginner Chinese Evergreen that stays lush even in dim living rooms with minimal watering.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light', 'beginner-friendly'],
  },
  {
    slug: 'aglaonema-tricolor',
    name: 'Aglaonema Tricolor (Pictum Camouflage)',
    subCategory: 'Aglaonema',
    price: 299,
    sunlight: 'Bright Indirect Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Collector gem that loves high humidity and chunky aerated soil; never let roots sit in wet saucers.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'aglaonema-peacock',
    name: 'Aglaonema Peacock (Striped Foliage)',
    subCategory: 'Aglaonema',
    price: 179,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Place in medium-to-low indirect light and feed mild organic vermicompost every 45 days.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light'],
  },

  // =========================================================================
  // 5. SUBCATEGORY: Exotic & Monstera (41–50)
  // =========================================================================
  {
    slug: 'monstera-deliciosa-sapling',
    name: 'Monstera Deliciosa (Swiss Cheese Plant)',
    subCategory: 'Exotic & Monstera',
    price: 229,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Add a moss stick as it matures and keep in bright filtered light to develop dramatic split leaves.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['gifting'],
  },
  {
    slug: 'monstera-adansonii',
    name: 'Monstera Adansonii (Broken Heart Plant)',
    subCategory: 'Exotic & Monstera',
    price: 119,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Grows rapidly in humid Assam summers; use chunky cocopeat-bark soil and let it trail or climb.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['beginner-friendly'],
  },
  {
    slug: 'philodendron-birkin',
    name: 'Philodendron Birkin (Pinstripe White)',
    subCategory: 'Exotic & Monstera',
    price: 179,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Compact upright grower; keep in bright indirect window light so creamy pinstripes stay sharp.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['office-desk', 'gifting'],
  },
  {
    slug: 'philodendron-xanadu',
    name: 'Philodendron Xanadu',
    subCategory: 'Exotic & Monstera',
    price: 149,
    sunlight: 'Filtered Morning Sun',
    watering: 'Moderate',
    careTip: 'Forms a sculpted architectural mound; loves shaded verandas and bright airy living rooms.',
    petFriendly: false,
    badge: 'Air Purifier',
  },
  {
    slug: 'philodendron-selloum',
    name: 'Philodendron Selloum (Tree Philodendron)',
    subCategory: 'Exotic & Monstera',
    price: 129,
    sunlight: 'Filtered Morning Sun',
    watering: 'Moderate',
    careTip: 'Hardy tropical statement plant that handles Assam heat well in bright shade with weekly deep watering.',
    petFriendly: false,
    badge: 'Air Purifier',
  },
  {
    slug: 'philodendron-imperial-red',
    name: 'Philodendron Imperial Red',
    subCategory: 'Exotic & Monstera',
    price: 189,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'New leaves unfurl glossy burgundy-red before deepening to dark green; wipe leaves to keep them shiny.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'philodendron-moonlight',
    name: 'Philodendron Moonlight (Neon Gold)',
    subCategory: 'Exotic & Monstera',
    price: 169,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Self-heading tabletop plant; bright curtain-filtered sunlight keeps fresh leaves glowing chartreuse.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['office-desk'],
  },
  {
    slug: 'philodendron-prince-of-orange',
    name: 'Philodendron Prince of Orange',
    subCategory: 'Exotic & Monstera',
    price: 199,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Watch new shoots shift from bright tangerine to copper and emerald; water when top 2 inches dry.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'philodendron-pink-princess-sapling',
    name: 'Philodendron Pink Princess (Sapling)',
    subCategory: 'Exotic & Monstera',
    price: 299,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Place in bright indirect light with warm humidity and chunky aroid soil to encourage bold pink variegation.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'alocasia-polly',
    name: 'Alocasia Polly (African Mask)',
    subCategory: 'Exotic & Monstera',
    price: 199,
    sunlight: 'Bright Indirect Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Use an ultra-draining mix and reduce watering if it slows down in winter; it rebounds vigorously in spring.',
    petFriendly: false,
    badge: 'Rare',
  },

  // =========================================================================
  // 6. SUBCATEGORY: Succulents (51–60)
  // =========================================================================
  {
    slug: 'lucky-jade-plant',
    name: 'Lucky Jade Plant (Crassula ovata)',
    subCategory: 'Succulents',
    price: 69,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Give 2–3 hours of soft morning sunlight and water only when soil is bone dry to avoid soggy stems.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['office-desk', 'beginner-friendly', 'gifting'],
  },
  {
    slug: 'mini-dwarf-jade',
    name: 'Mini Dwarf Jade (Portulacaria afra)',
    subCategory: 'Succulents',
    price: 59,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Ideal for bonsai shaping; keep on a sunny balcony or bright sill with gritty fast-draining soil.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['office-desk', 'beginner-friendly', 'gifting'],
  },
  {
    slug: 'aloe-vera-live-plant',
    name: 'Aloe Vera Live Plant',
    subCategory: 'Succulents',
    price: 49,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Thrives on neglect in a terracotta pot with river sand mix; water once every 10–12 days.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['beginner-friendly'],
  },
  {
    slug: 'haworthia-zebra-succulent',
    name: 'Haworthia Zebra Succulent',
    subCategory: 'Succulents',
    price: 99,
    sunlight: 'Bright Indirect Light',
    watering: 'Low',
    careTip: 'One of the best true indoor desk succulents for Indian homes; tolerates indirect light and dry air.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'office-desk', 'beginner-friendly', 'gifting'],
  },
  {
    slug: 'echeveria-elegans',
    name: 'Echeveria Elegans (Rosette Succulent)',
    subCategory: 'Succulents',
    price: 99,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Water directly into the soil beneath the rosette and keep in a breezy bright spot during monsoon.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'office-desk', 'gifting'],
  },
  {
    slug: 'sedum-burrito-burros-tail',
    name: "Sedum Burrito (Burro's Tail)",
    subCategory: 'Succulents',
    price: 109,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Handle trailing plump leaves gently; any dropped leaf easily sprouts a new baby plant on dry soil.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly'],
  },
  {
    slug: 'string-of-pearls',
    name: 'String of Pearls (Senecio rowleyanus)',
    subCategory: 'Succulents',
    price: 119,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Let the top crown receive bright light and water only when the green pearls look slightly matte.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'string-of-bananas',
    name: 'String of Bananas',
    subCategory: 'Succulents',
    price: 99,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Faster and hardier than String of Pearls in warm Indian weather; hang in a bright breezy window.',
    petFriendly: false,
    badge: 'Under ₹99',
  },
  {
    slug: 'kalanchoe-indoor-flowering',
    name: 'Kalanchoe Indoor Flowering',
    subCategory: 'Succulents',
    price: 99,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Deadhead spent flower clusters after winter bloom and water moderately once soil dries out.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['gifting'],
  },
  {
    slug: 'bunny-ear-cactus',
    name: 'Bunny Ear Cactus (Opuntia microdasys)',
    subCategory: 'Succulents',
    price: 89,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Use tongs or gloves when repotting due to tiny bristles; keep in dry sandy mix with plenty of morning light.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['office-desk'],
  },

  // =========================================================================
  // 7. SUBCATEGORY: Lucky & Desk (61–70)
  // =========================================================================
  {
    slug: 'two-layer-lucky-bamboo',
    name: '2-Layer Lucky Bamboo (Dracaena sanderiana)',
    subCategory: 'Lucky & Desk',
    price: 99,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Keep roots submerged in 1 inch of filtered/RO water and refresh water every 5–7 days.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly', 'gifting'],
  },
  {
    slug: 'three-layer-lucky-bamboo',
    name: '3-Layer Lucky Bamboo (Feng Shui)',
    subCategory: 'Lucky & Desk',
    price: 149,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Place in bright indirect room light away from direct sun and rinse glass bowl weekly to keep water clear.',
    petFriendly: false,
    badge: 'Vastu Favorite',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly', 'gifting'],
  },
  {
    slug: 'lucky-bamboo-single-spiral',
    name: 'Lucky Bamboo Single Spiral Stick',
    subCategory: 'Lucky & Desk',
    price: 59,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Use chlorine-free drinking water in a tall vase and add 2 drops of liquid plant food once a month.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly', 'gifting'],
  },
  {
    slug: 'chinese-money-plant-pilea',
    name: 'Chinese Money Plant (Pilea peperomioides)',
    subCategory: 'Lucky & Desk',
    price: 159,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Rotate the pot a quarter turn every week so the round coin-shaped leaves stay symmetrical.',
    petFriendly: true,
    badge: 'Vastu Favorite',
    spaceTags: ['pet-friendly', 'office-desk', 'gifting'],
  },
  {
    slug: 'watermelon-peperomia',
    name: 'Watermelon Peperomia',
    subCategory: 'Lucky & Desk',
    price: 129,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Water gently when the top 2 inches feel dry; shallow roots prefer a small snug pot with airy soil.',
    petFriendly: true,
    badge: 'Vastu Favorite',
    spaceTags: ['pet-friendly', 'office-desk'],
  },
  {
    slug: 'baby-rubber-plant-peperomia',
    name: 'Baby Rubber Plant (Peperomia obtusifolia)',
    subCategory: 'Lucky & Desk',
    price: 89,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Thick glossy leaves store moisture like a succulent; water every 7–10 days for zero fuss on office desks.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'variegated-peperomia-obtusifolia',
    name: 'Variegated Peperomia Obtusifolia',
    subCategory: 'Lucky & Desk',
    price: 99,
    sunlight: 'Bright Indirect Light',
    watering: 'Low',
    careTip: 'Keep in bright indirect light to maintain golden-cream leaf borders without scorching.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'emerald-ripple-peperomia',
    name: 'Emerald Ripple Peperomia (Caperata)',
    subCategory: 'Lucky & Desk',
    price: 109,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Bottom-water occasionally so the crinkled foliage stays dry and healthy in humid Indian monsoons.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light', 'office-desk'],
  },
  {
    slug: 'fittonia-green-nerve-plant',
    name: 'Fittonia Green (Nerve Plant)',
    subCategory: 'Lucky & Desk',
    price: 79,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Dramatically wilts if soil dries out but perks right back up within an hour of watering.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'low-light', 'office-desk'],
  },
  {
    slug: 'fittonia-pink-red-vein',
    name: 'Fittonia Pink / Red Vein',
    subCategory: 'Lucky & Desk',
    price: 89,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Perfect for shaded study tables and terrariums; mist weekly to keep its pink-veined leaves crisp.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'low-light', 'office-desk', 'gifting'],
  },

  // =========================================================================
  // 8. SUBCATEGORY: Palms & Dracaena (71–80)
  // =========================================================================
  {
    slug: 'song-of-india',
    name: 'Song of India (Dracaena reflexa)',
    subCategory: 'Palms & Dracaena',
    price: 89,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Acclimatized to Indian homes; trim tall tips once a year to encourage dense golden-green side shoots.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['beginner-friendly'],
  },
  {
    slug: 'dracaena-marginata',
    name: 'Dracaena Marginata (Dragon Tree)',
    subCategory: 'Palms & Dracaena',
    price: 119,
    sunlight: 'Bright Indirect Light',
    watering: 'Low',
    careTip: 'Allow the upper half of soil to dry before watering; use filtered water if tips turn brown.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['beginner-friendly'],
  },
  {
    slug: 'dracaena-mahatma',
    name: 'Dracaena Mahatma (Red Cordyline)',
    subCategory: 'Palms & Dracaena',
    price: 99,
    sunlight: 'Filtered Morning Sun',
    watering: 'Moderate',
    careTip: 'Bright filtered balcony or window light brings out dramatic magenta-red leaves year-round.',
    petFriendly: false,
    badge: 'Under ₹99',
  },
  {
    slug: 'dracaena-massangeana',
    name: 'Dracaena Massangeana (Corn Plant)',
    subCategory: 'Palms & Dracaena',
    price: 149,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Thrives in living room corners; wipe broad striped leaves clean to boost natural air purification.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['low-light', 'beginner-friendly'],
  },
  {
    slug: 'dracaena-compacta',
    name: 'Dracaena Compacta (Janet Craig)',
    subCategory: 'Palms & Dracaena',
    price: 129,
    sunlight: 'Low Light',
    watering: 'Low',
    careTip: 'Slow-growing dark emerald foliage ideal for AC offices and low-light hallways with minimal watering.',
    petFriendly: false,
    badge: 'Low Light',
    spaceTags: ['low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'parlour-palm',
    name: 'Parlour Palm (Chamaedorea elegans)',
    subCategory: 'Palms & Dracaena',
    price: 119,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Compact pet-safe indoor palm that prefers gentle shade and evenly moist, well-drained soil.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light', 'office-desk', 'beginner-friendly'],
  },
  {
    slug: 'chamaedorea-bamboo-palm',
    name: 'Chamaedorea Bamboo Palm',
    subCategory: 'Palms & Dracaena',
    price: 139,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Natural indoor humidifier; keep out of midday sun and feed organic vermicompost every 6 weeks.',
    petFriendly: true,
    badge: 'Air Purifier',
    spaceTags: ['pet-friendly', 'low-light'],
  },
  {
    slug: 'rhapis-lady-palm',
    name: 'Rhapis Lady Palm (Indoor Fan Palm)',
    subCategory: 'Palms & Dracaena',
    price: 249,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Hardy luxury indoor palm that resists pests and thrives in shaded Indian living rooms for decades.',
    petFriendly: true,
    badge: 'Rare',
    spaceTags: ['pet-friendly', 'low-light', 'gifting'],
  },
  {
    slug: 'rubber-plant-burgundy',
    name: 'Rubber Plant Burgundy (Ficus elastica)',
    subCategory: 'Palms & Dracaena',
    price: 159,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Give bright indirect light for deep chocolate-burgundy leaves and water only when top 2 inches dry.',
    petFriendly: false,
    badge: 'Air Purifier',
    spaceTags: ['beginner-friendly', 'gifting'],
  },
  {
    slug: 'rubber-plant-variegated-tineke',
    name: 'Rubber Plant Variegated (Tineke)',
    subCategory: 'Palms & Dracaena',
    price: 229,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Needs bright window light to preserve creamy pink-and-white variegation without leaf drop.',
    petFriendly: false,
    badge: 'Rare',
    spaceTags: ['gifting'],
  },

  // =========================================================================
  // 9. SUBCATEGORY: Calathea & Ficus (81–90)
  // =========================================================================
  {
    slug: 'fiddle-leaf-fig',
    name: 'Fiddle Leaf Fig (Ficus lyrata)',
    subCategory: 'Calathea & Ficus',
    price: 199,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Pick one bright spot near a window and avoid moving it often; water thoroughly once topsoil dries.',
    petFriendly: false,
    badge: 'Air Purifier',
  },
  {
    slug: 'ficus-bonsai-microcarpa',
    name: 'Ficus Bonsai (Ginseng / Microcarpa)',
    subCategory: 'Calathea & Ficus',
    price: 299,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Keep in bright filtered light and trim new shoots to maintain its sculptural miniature canopy.',
    petFriendly: false,
    badge: 'Vastu Favorite',
    spaceTags: ['office-desk', 'gifting'],
  },
  {
    slug: 'ficus-benjamina-weeping-fig',
    name: 'Ficus Benjamina (Weeping Fig)',
    subCategory: 'Calathea & Ficus',
    price: 89,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Keep watering schedule consistent; mist foliage in dry summer months for lush glossy leaves.',
    petFriendly: false,
    badge: 'Under ₹99',
  },
  {
    slug: 'calathea-makoyana-peacock',
    name: 'Calathea Makoyana (Peacock Plant)',
    subCategory: 'Calathea & Ficus',
    price: 179,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Use rainwater or RO water to prevent crisp edges; thrives naturally in humid Assam rooms.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light'],
  },
  {
    slug: 'calathea-orbifolia',
    name: 'Calathea Orbifolia (Silver Stripes)',
    subCategory: 'Calathea & Ficus',
    price: 229,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Protect broad striped leaves from direct sun and dry AC blasts; keep soil lightly moist with filtered water.',
    petFriendly: true,
    badge: 'Rare',
    spaceTags: ['pet-friendly', 'low-light'],
  },
  {
    slug: 'calathea-medallion',
    name: 'Calathea Medallion',
    subCategory: 'Calathea & Ficus',
    price: 189,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Leaves fold upward every evening in prayer motion; group with other plants to maintain cozy humidity.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light'],
  },
  {
    slug: 'calathea-rattlesnake',
    name: 'Calathea Rattlesnake (Lancifolia)',
    subCategory: 'Calathea & Ficus',
    price: 179,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'One of the hardiest Calatheas for beginners; enjoys shaded indoor corners and soft filtered water.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light', 'beginner-friendly'],
  },
  {
    slug: 'maranta-prayer-plant',
    name: 'Maranta Prayer Plant (Red Vein)',
    subCategory: 'Calathea & Ficus',
    price: 159,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Keep potting mix evenly damp like a wrung-out sponge and mist lightly in dry winter afternoons.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light'],
  },
  {
    slug: 'dieffenbachia-camille',
    name: 'Dieffenbachia Camille (Dumb Cane)',
    subCategory: 'Calathea & Ficus',
    price: 99,
    sunlight: 'Low Light',
    watering: 'Moderate',
    careTip: 'Brightens dim corners with creamy central leaves; keep out of reach of children and pets as sap is irritating.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['low-light', 'beginner-friendly'],
  },
  {
    slug: 'dieffenbachia-reflector',
    name: 'Dieffenbachia Reflector (Camouflage)',
    subCategory: 'Calathea & Ficus',
    price: 179,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Velvety speckled foliage loves warm indoor shade; water once the top 2 inches of soil dry out.',
    petFriendly: false,
    badge: 'Rare',
  },

  // =========================================================================
  // 10. SUBCATEGORY: Ferns & Hanging (91–100)
  // =========================================================================
  {
    slug: 'boston-fern',
    name: 'Boston Fern (Nephrolepis exaltata)',
    subCategory: 'Ferns & Hanging',
    price: 89,
    sunlight: 'Bright Indirect Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Loves humid shaded balconies and bathrooms; keep soil consistently moist and mist fronds in summer.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'beginner-friendly'],
  },
  {
    slug: 'maidenhair-fern',
    name: 'Maidenhair Fern (Adiantum)',
    subCategory: 'Ferns & Hanging',
    price: 109,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Never let the root ball dry out completely; place on a pebble water tray for lush delicate fronds.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light'],
  },
  {
    slug: 'asparagus-foxtail-fern',
    name: 'Asparagus Foxtail Fern',
    subCategory: 'Ferns & Hanging',
    price: 89,
    sunlight: 'Filtered Morning Sun',
    watering: 'Moderate',
    careTip: 'Very hardy in Indian heat thanks to moisture-storing tubers; trims neatly for hanging baskets or pots.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['beginner-friendly'],
  },
  {
    slug: 'birds-nest-fern',
    name: "Bird's Nest Fern (Asplenium nidus)",
    subCategory: 'Ferns & Hanging',
    price: 149,
    sunlight: 'Low Light',
    watering: 'Keep Lightly Moist',
    careTip: 'Water into the soil around the edges—avoid pouring water into the central crown to prevent rot.',
    petFriendly: true,
    badge: 'Low Light',
    spaceTags: ['pet-friendly', 'low-light'],
  },
  {
    slug: 'english-ivy',
    name: 'English Ivy (Hedera helix)',
    subCategory: 'Ferns & Hanging',
    price: 99,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Keep in a cool airy room away from hot afternoon sun and rinse leaves occasionally to prevent mites.',
    petFriendly: false,
    badge: 'Under ₹99',
  },
  {
    slug: 'string-of-hearts',
    name: 'String of Hearts (Ceropegia woodii)',
    subCategory: 'Ferns & Hanging',
    price: 149,
    sunlight: 'Bright Indirect Light',
    watering: 'Low',
    careTip: 'Semi-succulent trailing vine; water sparingly only when the soil dries completely.',
    petFriendly: true,
    badge: 'Rare',
    spaceTags: ['pet-friendly', 'gifting'],
  },
  {
    slug: 'turtle-vine',
    name: 'Turtle Vine (Callisia repens)',
    subCategory: 'Ferns & Hanging',
    price: 49,
    sunlight: 'Filtered Morning Sun',
    watering: 'Moderate',
    careTip: 'Fastest cascading hanging plant for Indian balconies; pinch stems and tuck into soil for instant lushness.',
    petFriendly: true,
    badge: 'Under ₹99',
    spaceTags: ['pet-friendly', 'beginner-friendly'],
  },
  {
    slug: 'purple-heart-tradescantia',
    name: 'Purple Heart (Tradescantia pallida)',
    subCategory: 'Ferns & Hanging',
    price: 49,
    sunlight: 'Filtered Morning Sun',
    watering: 'Low',
    careTip: 'Nearly indestructible in Assam climate; more morning sunlight creates deeper royal-purple foliage.',
    petFriendly: false,
    badge: 'Under ₹99',
    spaceTags: ['beginner-friendly'],
  },
  {
    slug: 'rex-begonia',
    name: 'Rex Begonia (Painted Foliage)',
    subCategory: 'Ferns & Hanging',
    price: 129,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Water at soil level keeping metallic leaves dry, and place in bright shade with gentle airflow.',
    petFriendly: false,
    badge: 'Rare',
  },
  {
    slug: 'anthurium-indoor-flowering',
    name: 'Anthurium Indoor Flowering (Red / Pink)',
    subCategory: 'Ferns & Hanging',
    price: 249,
    sunlight: 'Bright Indirect Light',
    watering: 'Moderate',
    careTip: 'Thrives in Assam humidity in a chunky cocopeat-charcoal mix; blooms continuously in bright filtered light.',
    petFriendly: false,
    badge: 'Vastu Favorite',
    spaceTags: ['gifting'],
  },
];

export const INDOOR_PLANTS_CATALOG: Product[] = INDOOR_PLANT_SEEDS.map(buildIndoorPlant);
