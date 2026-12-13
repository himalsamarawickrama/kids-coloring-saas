import type { StoryBook } from './types';

export const FALLBACK_STORIES: StoryBook[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    slug: 'barnaby-and-the-rainbow-forest',
    title: 'Barnaby & The Rainbow Forest',
    subtitle: 'Help a curious little kitten bring bright colors back to Whispering Woods!',
    ageGroup: 'Ages 3-6',
    coverEmoji: '🐱',
    themeColor: '#F59E0B',
    isPremium: false,
    chapters: [
      {
        id: 'ch-1',
        chapterNumber: 1,
        title: 'Chapter 1: The Sleepy Morning Sun',
        narrationText:
          'One sunny morning, Barnaby the little kitten woke up and noticed the flowers in his garden had lost their colors! Pick your brightest crayons and color Barnaby so he is ready for his adventure.',
        scenePrompt: 'Color Barnaby with warm orange, sunny yellow, or your favorite magical fur color!',
        coloringPageSlug: 'demo-cute-cat',
        choiceQuestion: 'Where should Barnaby explore first?',
        choiceALabel: 'Follow the Butterflies',
        choiceANext: 2,
        choiceBLabel: 'Cross the Berry Bridge',
        choiceBNext: 3,
      },
      {
        id: 'ch-2',
        chapterNumber: 2,
        title: 'Chapter 2: The Butterfly Meadow',
        narrationText:
          'Barnaby tiptoed into the Butterfly Meadow! Hundreds of friendly butterflies danced around him, asking for bright wings to match the sky. Every stroke of your brush makes the meadow sparkle again!',
        scenePrompt: 'Paint the scene with cheerful sky blues, pinks, and golden yellows!',
        coloringPageSlug: 'demo-cute-cat',
        choiceQuestion: 'Ready for the grand celebration?',
        choiceALabel: 'Visit the Rainbow Waterfall',
        choiceANext: 3,
        choiceBLabel: 'Dance with the Butterflies',
        choiceBNext: 3,
      },
      {
        id: 'ch-3',
        chapterNumber: 3,
        title: 'Chapter 3: The Rainbow Celebration',
        narrationText:
          'Hooray! Thanks to your amazing artwork, the entire forest is bursting with color again. All the woodland friends cheered for Barnaby and his magic paintbrush!',
        scenePrompt: 'Give Barnaby a celebratory rainbow finish!',
        coloringPageSlug: 'demo-cute-cat',
      },
    ],
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    slug: 'luna-and-the-starlight-express',
    title: 'Luna & The Starlight Express',
    subtitle: 'Ride a magical night train across the clouds and paint the northern lights.',
    ageGroup: 'Ages 5-8',
    coverEmoji: '🚀',
    themeColor: '#6366F1',
    isPremium: true,
    chapters: [
      {
        id: 'ch-l1',
        chapterNumber: 1,
        title: 'Chapter 1: Ticket to the Stars',
        narrationText:
          'At midnight, a golden whistle echoed outside Luna’s window. The Starlight Express had arrived! Before boarding, Luna needed her space suit painted in shimmering cosmic colors.',
        scenePrompt: 'Color the scene with galaxy purples, starlight gold, and midnight blue!',
        coloringPageSlug: 'demo-cute-cat',
        choiceQuestion: 'Which planet should the train visit?',
        choiceALabel: 'Candy Cloud Planet',
        choiceANext: 2,
        choiceBLabel: 'Crystal Moon Lagoon',
        choiceBNext: 2,
      },
      {
        id: 'ch-l2',
        chapterNumber: 2,
        title: 'Chapter 2: Painting the Northern Lights',
        narrationText:
          'Zooming past twinkling comets, Luna reached the edge of the sky where the Northern Lights were waiting to be painted. Swirl emerald green and rose pink across the stars!',
        scenePrompt: 'Make the cosmic lights glow with your brightest palette!',
        coloringPageSlug: 'demo-cute-cat',
      },
    ],
  },
];