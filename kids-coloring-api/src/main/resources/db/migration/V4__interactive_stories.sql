CREATE TABLE IF NOT EXISTS stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(120) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    subtitle VARCHAR(300),
    age_group VARCHAR(32) NOT NULL DEFAULT '3-6',
    cover_emoji VARCHAR(16) NOT NULL DEFAULT '📖',
    theme_color VARCHAR(32) NOT NULL DEFAULT '#6366F1',
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS story_chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    chapter_number INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    narration_text TEXT NOT NULL,
    scene_prompt VARCHAR(255),
    coloring_page_slug VARCHAR(120) NOT NULL DEFAULT 'demo-cute-cat',
    choice_question VARCHAR(255),
    choice_a_label VARCHAR(120),
    choice_a_next INT,
    choice_b_label VARCHAR(120),
    choice_b_next INT,
    UNIQUE (story_id, chapter_number)
);

INSERT INTO stories (id, slug, title, subtitle, age_group, cover_emoji, theme_color, is_premium)
VALUES
(
    '11111111-1111-1111-1111-111111111111',
    'barnaby-and-the-rainbow-forest',
    'Barnaby & The Rainbow Forest',
    'Help a curious little kitten bring bright colors back to Whispering Woods!',
    'Ages 3-6',
    '🐱',
    '#F59E0B',
    FALSE
),
(
    '22222222-2222-2222-2222-222222222222',
    'luna-and-the-starlight-express',
    'Luna & The Starlight Express',
    'Ride a magical night train across the clouds and paint the northern lights.',
    'Ages 5-8',
    '🚀',
    '#6366F1',
    TRUE
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO story_chapters (
    story_id, chapter_number, title, narration_text, scene_prompt, coloring_page_slug,
    choice_question, choice_a_label, choice_a_next, choice_b_label, choice_b_next
)
VALUES
(
    '11111111-1111-1111-1111-111111111111',
    1,
    'Chapter 1: The Sleepy Morning Sun',
    'One sunny morning, Barnaby the little kitten woke up and noticed the flowers in his garden had lost their colors! Pick your brightest crayons and color Barnaby so he is ready for his adventure.',
    'Color Barnaby with warm orange, sunny yellow, or your favorite magical fur color!',
    'demo-cute-cat',
    'Where should Barnaby explore first?',
    'Follow the Butterflies',
    2,
    'Cross the Berry Bridge',
    3
),
(
    '11111111-1111-1111-1111-111111111111',
    2,
    'Chapter 2: The Butterfly Meadow',
    'Barnaby tiptoed into the Butterfly Meadow! Hundreds of friendly butterflies danced around him, asking for bright wings to match the sky. Every stroke of your brush makes the meadow sparkle again!',
    'Paint the scene with cheerful sky blues, pinks, and golden yellows!',
    'demo-cute-cat',
    'Ready for the grand celebration?',
    'Visit the Rainbow Waterfall',
    3,
    'Visit the Rainbow Waterfall',
    3
),
(
    '11111111-1111-1111-1111-111111111111',
    3,
    'Chapter 3: The Rainbow Celebration',
    'Hooray! Thanks to your amazing artwork, the entire forest is bursting with color again. All the woodland friends cheered for Barnaby and his magic paintbrush!',
    'Give Barnaby a celebratory rainbow finish!',
    'demo-cute-cat',
    NULL, NULL, NULL, NULL, NULL
),
(
    '22222222-2222-2222-2222-222222222222',
    1,
    'Chapter 1: Ticket to the Stars',
    'At midnight, a golden whistle echoed outside Luna''s window. The Starlight Express had arrived! Before boarding, Luna needed her space suit painted in shimmering cosmic colors.',
    'Color the scene with galaxy purples, starlight gold, and midnight blue!',
    'demo-cute-cat',
    'Which planet should the train visit?',
    'Candy Cloud Planet',
    2,
    'Crystal Moon Lagoon',
    2
),
(
    '22222222-2222-2222-2222-222222222222',
    2,
    'Chapter 2: Painting the Northern Lights',
    'Zooming past twinkling comets, Luna reached the edge of the sky where the Northern Lights were waiting to be painted. Swirl emerald green and rose pink across the stars!',
    'Make the cosmic lights glow with your brightest palette!',
    'demo-cute-cat',
    NULL, NULL, NULL, NULL, NULL
)
ON CONFLICT (story_id, chapter_number) DO NOTHING;