import type { ColoringPageData } from '../features/studio/types';
import { DEMO_CAT_PAGE } from '../features/studio/cat';

export type BookCategory = 'Baby Animals' | 'Fantasy' | 'Dinosaurs' | 'Nature';

export interface ColoringBook {
  id: string;
  title: string;
  category: BookCategory;
  ageRange: string;
  description: string;
  coverBg: string;
  coverEmoji: string;
  pages: Array<{
    id: string;
    title: string;
    isFreeSample: boolean;
    data: ColoringPageData;
  }>;
}

const DEMO_DINO_PAGE: ColoringPageData = {
  id: 'demo-baby-dino',
  title: 'Tiny Bronto',
  viewBox: { width: 800, height: 800 },
  regions: [
    {
      id: 'dino-body',
      label: 'Body & Neck',
      subtractIds: ['dino-spot-1', 'dino-spot-2'],
      d: 'M 220 580 C 190 480, 260 400, 380 410 C 440 415, 480 320, 490 210 C 495 160, 560 155, 575 200 C 585 235, 545 255, 535 280 C 520 380, 540 490, 510 580 L 450 580 L 450 510 L 390 510 L 390 580 L 320 580 L 320 510 L 270 510 L 270 580 Z',
    },
    {
      id: 'dino-spot-1',
      label: 'Back Spot 1',
      d: 'M 310 445 A 24 20 0 1 0 358 445 A 24 20 0 1 0 310 445 Z',
    },
    {
      id: 'dino-spot-2',
      label: 'Back Spot 2',
      d: 'M 385 455 A 20 18 0 1 0 425 455 A 20 18 0 1 0 385 455 Z',
    },
    {
      id: 'sun',
      label: 'Happy Sun',
      d: 'M 140 160 A 55 55 0 1 0 250 160 A 55 55 0 1 0 140 160 Z',
    },
  ],
  outlines: [
    'M 220 580 C 190 480, 260 400, 380 410 C 440 415, 480 320, 490 210 C 495 160, 560 155, 575 200 C 585 235, 545 255, 535 280 C 520 380, 540 490, 510 580 L 450 580 L 450 510 L 390 510 L 390 580 L 320 580 L 320 510 L 270 510 L 270 580 Z',
    'M 310 445 A 24 20 0 1 0 358 445 A 24 20 0 1 0 310 445 Z',
    'M 385 455 A 20 18 0 1 0 425 455 A 20 18 0 1 0 385 455 Z',
    'M 140 160 A 55 55 0 1 0 250 160 A 55 55 0 1 0 140 160 Z',
    'M 530 195 A 6 6 0 1 0 542 195 A 6 6 0 1 0 530 195 Z',
    'M 535 225 Q 552 238 568 222',
  ],
};

export const COLORING_BOOKS: ColoringBook[] = [
  {
    id: 'book-baby-pets',
    title: 'Cuddly Baby Pets',
    category: 'Baby Animals',
    ageRange: 'Ages 3–6',
    description: 'Big friendly outlines of kittens, puppies, and bunnies designed for little fingers.',
    coverBg: 'from-pink-200 via-rose-100 to-amber-100',
    coverEmoji: '🐱',
    pages: [
      { id: 'demo-cute-cat', title: 'Playful Kitten (Free Sample)', isFreeSample: true, data: DEMO_CAT_PAGE },
      { id: 'pet-puppy-2', title: 'Sleepy Puppy', isFreeSample: false, data: { ...DEMO_CAT_PAGE, id: 'pet-puppy-2', title: 'Sleepy Puppy' } },
      { id: 'pet-bunny-3', title: 'Garden Bunny', isFreeSample: false, data: { ...DEMO_CAT_PAGE, id: 'pet-bunny-3', title: 'Garden Bunny' } },
    ],
  },
  {
    id: 'book-dino-world',
    title: 'Friendly Dinosaurs',
    category: 'Dinosaurs',
    ageRange: 'Ages 3–8',
    description: 'Gentle herbivores, baby T-Rexes, and sunny prehistoric volcanoes.',
    coverBg: 'from-sky-200 via-cyan-100 to-emerald-100',
    coverEmoji: '🦕',
    pages: [
      { id: 'demo-baby-dino', title: 'Tiny Bronto (Free Sample)', isFreeSample: true, data: DEMO_DINO_PAGE },
      { id: 'dino-stego-2', title: 'Spiky Stego', isFreeSample: false, data: { ...DEMO_DINO_PAGE, id: 'dino-stego-2', title: 'Spiky Stego' } },
    ],
  },
  {
    id: 'book-magic-kingdom',
    title: 'Pastel Unicorn & Castle',
    category: 'Fantasy',
    ageRange: 'Ages 4–8',
    description: 'Sparkling unicorns, friendly dragons, and rainbow cloud castles.',
    coverBg: 'from-purple-200 via-fuchsia-100 to-pink-100',
    coverEmoji: '🦄',
    pages: [
      { id: 'fantasy-unicorn-1', title: 'Cloud Unicorn (Free Sample)', isFreeSample: true, data: { ...DEMO_CAT_PAGE, id: 'fantasy-unicorn-1', title: 'Cloud Unicorn' } },
      { id: 'fantasy-castle-2', title: 'Starlight Castle', isFreeSample: false, data: { ...DEMO_CAT_PAGE, id: 'fantasy-castle-2', title: 'Starlight Castle' } },
    ],
  },
  {
    id: 'book-forest-friends',
    title: 'Woodland & Garden',
    category: 'Nature',
    ageRange: 'Ages 3–7',
    description: 'Butterflies, mushrooms, smiling sunflowers, and forest cubs.',
    coverBg: 'from-amber-200 via-yellow-100 to-lime-100',
    coverEmoji: '🌻',
    pages: [
      { id: 'nature-sunflower-1', title: 'Sunny Meadow (Free Sample)', isFreeSample: true, data: { ...DEMO_DINO_PAGE, id: 'nature-sunflower-1', title: 'Sunny Meadow' } },
      { id: 'nature-butterfly-2', title: 'Flutter Butterfly', isFreeSample: false, data: { ...DEMO_DINO_PAGE, id: 'nature-butterfly-2', title: 'Flutter Butterfly' } },
    ],
  },
];
