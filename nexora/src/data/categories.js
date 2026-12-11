import { CATEGORY_IMAGES } from '../assets/images'

export const CATEGORIES = [
  {
    id: 'smartphones',
    slug: 'smartphones',
    name: 'Smartphones',
    shortName: 'Smartphones',
    description:
      'Flagship 5G smartphones engineered with pro-grade cameras, LTPO OLED displays, and all-day battery life.',
    bannerTag: '5G Flagships & Everyday Icons',
    image: CATEGORY_IMAGES.smartphones,
    countLabel: 'Latest 5G Devices',
  },
  {
    id: 'laptops',
    slug: 'laptops',
    name: 'Laptops',
    shortName: 'Laptops',
    description:
      'Ultrabooks, creator workstations, and high-refresh gaming laptops built for peak productivity anywhere.',
    bannerTag: 'Pro Workstations & Ultrabooks',
    image: CATEGORY_IMAGES.laptops,
    countLabel: 'M-Series & Intel Core Ultra',
  },
  {
    id: 'tablets',
    slug: 'tablets',
    name: 'Tablets',
    shortName: 'Tablets',
    description:
      'Ultra-thin OLED and Liquid Retina tablets built for sketching, reading, streaming, and mobile productivity.',
    bannerTag: 'Portable Canvas & Cinema',
    image: CATEGORY_IMAGES.tablets,
    countLabel: 'Stylus Ready Displays',
  },
  {
    id: 'headphones',
    slug: 'audio',
    routeSlug: 'headphones',
    name: 'Headphones & Audio',
    shortName: 'Headphones',
    description:
      'Studio-tuned over-ear ANC headphones, true wireless earbuds, and room-filling portable speakers.',
    bannerTag: 'Hi-Res Spatial Audio',
    image: CATEGORY_IMAGES.headphones,
    countLabel: 'ANC & Spatial Sound',
  },
  {
    id: 'smart-watches',
    slug: 'smart-watches',
    name: 'Smart Watches',
    shortName: 'Smart Watches',
    description:
      'Precision health, fitness, and connected wearables with sapphire glass, GPS, and multi-day endurance.',
    bannerTag: 'Health & Connected Wristwear',
    image: CATEGORY_IMAGES.smartWatches,
    countLabel: 'ECG, GPS & Titanium',
  },
  {
    id: 'gaming',
    slug: 'gaming',
    name: 'Gaming',
    shortName: 'Gaming',
    description:
      'Low-latency wireless controllers, esports mice, rapid-trigger keyboards, and spatial gaming headsets.',
    bannerTag: 'Esports & Console Gear',
    image: CATEGORY_IMAGES.gaming,
    countLabel: 'Pro Esports Gear',
  },
  {
    id: 'accessories',
    slug: 'accessories',
    name: 'Accessories',
    shortName: 'Accessories',
    description:
      'GaN fast chargers, MagSafe battery packs, precision desk peripherals, and protective tech essentials.',
    bannerTag: 'Power, Input & Everyday Carry',
    image: CATEGORY_IMAGES.accessories,
    countLabel: 'GaN Power & Desk Tech',
  },
  {
    id: 'smart-home',
    slug: 'smart-home',
    name: 'Smart Home',
    shortName: 'Smart Home',
    description:
      'Intelligent voice hubs, Matter-compatible speakers, and connected security cameras for modern living.',
    bannerTag: 'Connected Living Ecosystem',
    image: CATEGORY_IMAGES.smartHome,
    countLabel: 'Matter & Voice Ready',
  },
]

export const CATEGORY_DETAILS = {
  smartphones: {
    name: 'Smartphones',
    description:
      'Explore 5G flagship phones with pro camera arrays, 120Hz OLED displays, and rapid USB-C charging.',
    accent: '5G Mobile Systems',
  },
  laptops: {
    name: 'Laptops',
    description:
      'Precision-milled laptops for developers, designers, students, and competitive gamers.',
    accent: 'Portable Computing',
  },
  tablets: {
    name: 'Tablets',
    description:
      'Versatile tablets with low-latency stylus support, vivid displays, and desktop-class silicon.',
    accent: 'Creative Mobility',
  },
  audio: {
    name: 'Audio & Headphones',
    description:
      'Active noise cancellation headphones, audiophile earbuds, and acoustic wireless speakers.',
    accent: 'Pure Acoustic Fidelity',
  },
  headphones: {
    name: 'Headphones',
    description:
      'Over-ear studio headphones and active noise cancellation leaders engineered for deep focus.',
    accent: 'Studio & Travel Audio',
  },
  'smart-watches': {
    name: 'Smart Watches',
    description:
      'Track workouts, sleep stages, and notifications seamlessly from precision-crafted smartwatches.',
    accent: 'Wearable Intelligence',
  },
  wearables: {
    name: 'Wearables',
    description:
      'Smartwatches and connected wearables designed for daily health insights and effortless control.',
    accent: 'Wearable Intelligence',
  },
  gaming: {
    name: 'Gaming',
    description:
      'Tournament-ready peripherals, haptic controllers, and high-polling-rate wireless gear.',
    accent: 'Competitive Hardware',
  },
  accessories: {
    name: 'Accessories',
    description:
      'Essential GaN chargers, MagSafe power banks, mechanical keyboards, and ergonomic mice.',
    accent: 'Power & Productivity',
  },
  'smart-home': {
    name: 'Smart Home',
    description:
      'Smart speakers, home assistants, and automated sensors built for seamless connected spaces.',
    accent: 'Ambient Intelligence',
  },
}
