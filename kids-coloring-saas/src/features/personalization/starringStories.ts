export interface StarringStoryScene {
  id: string;
  emoji: string;
  bgGradient: string;
  textTemplate: string;
  choiceA: { labelTemplate: string; reactionTemplate: string };
  choiceB: { labelTemplate: string; reactionTemplate: string };
}

export interface StarringStoryTemplate {
  id: string;
  titleTemplate: string;
  isFreeSample: boolean;
  ageRange: string;
  coverEmoji: string;
  scenes: StarringStoryScene[];
}

export const STARRING_STORIES: StarringStoryTemplate[] = [
  {
    id: 'starring-magic-paintbrush',
    titleTemplate: '{name} and the {Color} {Pet}',
    isFreeSample: true,
    ageRange: 'Ages 3–6',
    coverEmoji: '🎨',
    scenes: [
      {
        id: 's1',
        emoji: '🌈',
        bgGradient: 'from-sky-200 via-purple-100 to-pink-100',
        textTemplate: 'One sunny morning, {name} found a sparkling {color} paintbrush under a giant daisy.',
        choiceA: {
          labelTemplate: 'Paint a {color} {pet}',
          reactionTemplate: 'Pop! A tiny {color} {pet} jumped right off the paper and wagged its tail at {name}!',
        },
        choiceB: {
          labelTemplate: 'Paint a {color} rocket',
          reactionTemplate: 'Whoosh! A friendly {color} {pet} hopped inside the rocket to ride with {name}!',
        },
      },
      {
        id: 's2',
        emoji: '⭐',
        bgGradient: 'from-amber-100 via-yellow-100 to-emerald-100',
        textTemplate: 'Together, {name} and the little {pet} danced across a bridge made of {color} stars.',
        choiceA: {
          labelTemplate: 'Share a snack',
          reactionTemplate: 'The {pet} gave {name} a big happy hug and twinkled bright {color}!',
        },
        choiceB: {
          labelTemplate: 'Sing a song',
          reactionTemplate: 'Every flower sang "{name} is the best artist!" in {color} musical notes.',
        },
      },
    ],
  },
  {
    id: 'starring-dino-picnic',
    titleTemplate: "{name}'s {Color} Dinosaur Picnic",
    isFreeSample: false,
    ageRange: 'Ages 3–7',
    coverEmoji: '🦕',
    scenes: [
      {
        id: 'd1',
        emoji: '🌋',
        bgGradient: 'from-emerald-200 via-lime-100 to-amber-100',
        textTemplate: 'Deep in Dino Valley, {name} packed a {color} basket with crunchy apples for a baby {pet}.',
        choiceA: {
          labelTemplate: 'Follow the footprints',
          reactionTemplate: '{name} found a gentle Brontosaurus wearing a {color} party hat!',
        },
        choiceB: {
          labelTemplate: 'Call out "Hello!"',
          reactionTemplate: 'A cheerful baby {pet} bounced out from behind a {color} fern!',
        },
      },
    ],
  },
  {
    id: 'starring-ocean-castle',
    titleTemplate: '{name} and the Underwater {Pet}',
    isFreeSample: false,
    ageRange: 'Ages 4–8',
    coverEmoji: '🐠',
    scenes: [
      {
        id: 'o1',
        emoji: '🫧',
        bgGradient: 'from-cyan-200 via-sky-200 to-indigo-100',
        textTemplate: 'Wearing a {color} bubble helmet, {name} swam down to a glowing coral castle.',
        choiceA: {
          labelTemplate: 'Open the clam shell',
          reactionTemplate: 'Inside was a {color} pearl shaped just like a smiling {pet}!',
        },
        choiceB: {
          labelTemplate: 'Ride a seahorse',
          reactionTemplate: '{name} zoomed past friendly jellyfish with a brave sea-{pet} leading the way!',
        },
      },
    ],
  },
  {
    id: 'starring-space-mission',
    titleTemplate: 'Captain {name} to Planet {Color}',
    isFreeSample: false,
    ageRange: 'Ages 4–8',
    coverEmoji: '🚀',
    scenes: [
      {
        id: 'sp1',
        emoji: '🌙',
        bgGradient: 'from-indigo-200 via-purple-200 to-pink-100',
        textTemplate: '3, 2, 1, blast off! Captain {name} steered the {color} spaceship toward the twinkling moon.',
        choiceA: {
          labelTemplate: 'Land on the moon',
          reactionTemplate: 'Moon bunnies cheered for Captain {name} and Co-Pilot {pet}!',
        },
        choiceB: {
          labelTemplate: 'Wave at Saturn',
          reactionTemplate: 'Saturn spun its {color} rings just to say hello to {name}!',
        },
      },
    ],
  },
  {
    id: 'starring-bedtime-cloud',
    titleTemplate: 'Goodnight, {name} & Little {Pet}',
    isFreeSample: false,
    ageRange: 'Ages 3–6',
    coverEmoji: '🌜',
    scenes: [
      {
        id: 'b1',
        emoji: '💤',
        bgGradient: 'from-slate-200 via-indigo-100 to-purple-100',
        textTemplate: 'As the sleepy stars came out, {name} climbed onto a soft {color} cloud pillow.',
        choiceA: {
          labelTemplate: 'Count glowing stars',
          reactionTemplate: 'One, two, three {color} stars tucked {name} and the sleepy {pet} in tight.',
        },
        choiceB: {
          labelTemplate: 'Listen to the moon',
          reactionTemplate: 'The moon hummed a gentle lullaby for {name} until sweet dreams began.',
        },
      },
    ],
  },
];
