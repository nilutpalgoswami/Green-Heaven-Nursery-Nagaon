export interface PlantCategory {
  id: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  badge: string;
  sampleVarieties: string[];
}

export interface PlantItem {
  id: string;
  name: string;
  category: string;
  suitableFor: string;
  careLevel: 'Easy' | 'Moderate';
  sunlight: string;
  description: string;
  image: string;
}

export const BUSINESS_INFO = {
  name: 'Green Heaven Nursery',
  headline: 'Bring Nature Home',
  subheading: 'Beautiful plants for beautiful spaces — from Green Heaven Nursery, Nagaon, Assam.',
  locationLabel: 'Kawaimari • Haibargaon • Nagaon, Assam',
  fullAddress: 'Kawaimari, Haibargaon, Nagaon, Assam 782002',
  phone: '9954277057',
  phoneFormatted: '+91 99542 77057',
  whatsappUrl: 'https://wa.me/message/6OH3USK7QAHVD1',
  meeshoUrl: 'https://www.meesho.com/GreenHeavenNurseryNagaon?_ms=3.0.2',
  mapsUrl: 'https://share.google/nTimWWfVD9Kd9ASj5',
  instagram: 'green.heaven_nursery',
  instagramUrl: 'https://www.instagram.com/green.heaven_nursery',
  facebook: 'Green Heaven Nursery',
  facebookUrl: 'https://www.facebook.com/search/top?q=Green%20Heaven%20Nursery',
  serviceArea: 'Nagaon, Assam & Pan-India via Meesho',
  timings: 'Open Daily: 8:00 AM – 6:30 PM',
};

export const PLANT_CATEGORIES: PlantCategory[] = [
  {
    id: 'flower-plants',
    name: 'Flower Plants',
    tagline: 'Vibrant blooms for gardens & balconies',
    description: 'Brighten your outdoor and veranda spaces with fresh, flowering plants acclimated for healthy blossoming.',
    image: '/images/flower_plants.jpg',
    badge: 'Popular for Gardens',
    sampleVarieties: ['Hibiscus (Jaba)', 'Hybrid Roses', 'Bougainvillea', 'Beli / Arabian Jasmine', 'Gardenia (Gandharaj)', 'Marigold'],
  },
  {
    id: 'fruit-plants',
    name: 'Fruit Plants',
    tagline: 'Healthy saplings for homegrown harvest',
    description: 'Sturdy, graft and seedling fruit plants suited for Assam’s climate, promising bountiful seasonal yields.',
    image: '/images/fruit_plants.jpg',
    badge: 'High Yield Varieties',
    sampleVarieties: ['Assam Lemon (Kaji Nemu)', 'Sweet Mango Grafted', 'Guava (Amrud)', 'Litchi', 'Papaya Saplings', 'Pomegranate (Dalim)'],
  },
  {
    id: 'ornamental-plants',
    name: 'Ornamental Plants',
    tagline: 'Architectural foliage & landscape beauty',
    description: 'Distinctive architectural greens, palms, and shrubs that bring refined elegance to gardens and entranceways.',
    image: '/images/ornamental_plants.jpg',
    badge: 'Landscape Favorites',
    sampleVarieties: ['Areca Palm', 'Variegated Crotons', 'Ficus Benjamina', 'Dracaena Marginata', 'Golden Cypress', 'Cordyline'],
  },
  {
    id: 'indoor-plants',
    name: 'Indoor Plants',
    tagline: 'Lush greenery for homes & workspaces',
    description: 'Handpicked shade-loving and low-maintenance plants designed to enhance your interior décor and living space.',
    image: '/images/indoor_plants.jpg',
    badge: 'Home & Office Décor',
    sampleVarieties: ['Monstera Deliciosa', 'Sansevieria (Snake Plant)', 'ZZ Plant (Zamioculcas)', 'Peace Lily', 'Aglaonema (Chinese Evergreen)', 'Money Plant'],
  },
  {
    id: 'medicinal-plants',
    name: 'Medicinal Plants',
    tagline: 'Traditional wellness & healing herbs',
    description: 'Essential wellness plants deeply valued in Indian households for traditional remedies and natural fragrance.',
    image: '/images/medicinal_plants.jpg',
    badge: 'Herbal Wellness',
    sampleVarieties: ['Tulsi (Krishna & Rama)', 'Aloe Vera', 'Neem Saplings', 'Ashwagandha', 'Giloy (Amritavalli)', 'Pudina (Garden Mint)'],
  },
  {
    id: 'vegetable-plants',
    name: 'Vegetable Plants',
    tagline: 'Fresh seedlings for kitchen gardens',
    description: 'Vigorous young vegetable seedlings ready to be transplanted into garden beds, pots, or rooftop planters.',
    image: '/images/vegetable_plants.jpg',
    badge: 'Kitchen Garden Ready',
    sampleVarieties: ['Hybrid Tomato', 'Bhut Jolokia & Green Chili', 'Brinjal (Eggplant)', 'Capsicum / Bell Pepper', 'Coriander', 'Okra (Bhindi)'],
  },
];

export const FEATURED_PLANTS: PlantItem[] = [
  {
    id: 'p-1',
    name: 'Hibiscus Hybrid (Grafted)',
    category: 'Flower Plants',
    suitableFor: 'Balcony & Sunny Gardens',
    careLevel: 'Easy',
    sunlight: 'Full Sunlight (5-6 hrs)',
    description: 'Prolific year-round bloomer with large, vibrant petals. Acclimatized for Assam weather.',
    image: '/images/hibiscus.jpg',
  },
  {
    id: 'p-2',
    name: 'Kaji Nemu (Assam Lemon)',
    category: 'Fruit Plants',
    suitableFor: 'Home Gardens & Large Pots',
    careLevel: 'Easy',
    sunlight: 'Full Sun',
    description: 'Authentic GI-tagged Assam lemon saplings prized for intense aromatic juice and generous fruiting.',
    image: '/images/kaji_nemu.jpg',
  },
  {
    id: 'p-3',
    name: 'Monstera Deliciosa (Swiss Cheese)',
    category: 'Indoor Plants',
    suitableFor: 'Living Rooms & Shaded Patios',
    careLevel: 'Easy',
    sunlight: 'Bright Indirect Light',
    description: 'Iconic split-leaf tropical beauty that adds an instant luxury botanical statement indoors.',
    image: '/images/monstera.jpg',
  },
  {
    id: 'p-4',
    name: 'Areca Palm',
    category: 'Ornamental Plants',
    suitableFor: 'Entrances, Verandas & Lawns',
    careLevel: 'Easy',
    sunlight: 'Partial Sun to Bright Shaded',
    description: 'Graceful feathery fronds creating dense tropical screening and refreshing greenery.',
    image: '/images/areca_palm.jpg',
  },
  {
    id: 'p-5',
    name: 'Krishna Tulsi & Rama Tulsi',
    category: 'Medicinal Plants',
    suitableFor: 'Courtyards & Sacred Planters',
    careLevel: 'Easy',
    sunlight: 'Moderate to Full Sun',
    description: 'Aromatic sacred medicinal herb venerated for wellness, immunity teas, and spiritual presence.',
    image: '/images/tulsi.jpg',
  },
  {
    id: 'p-6',
    name: 'Sansevieria Trifasciata (Snake Plant)',
    category: 'Indoor Plants',
    suitableFor: 'Bedrooms, Desks & Hallways',
    careLevel: 'Easy',
    sunlight: 'Low to Bright Light',
    description: 'Resilient upright foliage that thrives with minimal watering and adapts to any space.',
    image: '/images/snake_plant.jpg',
  },
];

export const WHY_CHOOSE_US = [
  {
    id: 'healthy-plants',
    title: 'Healthy Plants',
    description: 'Carefully maintained plants ready for your home and garden.',
    icon: 'ShieldCheck',
  },
  {
    id: 'wide-variety',
    title: 'Wide Variety',
    description: 'Flower, fruit, ornamental, indoor, medicinal and vegetable plants.',
    icon: 'Layers',
  },
  {
    id: 'local-nursery',
    title: 'Local Nursery',
    description: 'Conveniently located in Kawaimari, Haibargaon, Nagaon.',
    icon: 'MapPin',
  },
  {
    id: 'personal-guidance',
    title: 'Personal Guidance',
    description: 'Helpful guidance to choose plants suitable for your space.',
    icon: 'Compass',
  },
  {
    id: 'vermicompost-feature',
    title: 'Vermicompost',
    description: 'Quality vermicompost for healthier plant growth.',
    icon: 'Sprout',
  },
];
