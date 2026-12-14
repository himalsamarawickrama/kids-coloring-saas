import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Palette, Printer, Sparkles } from 'lucide-react';

type ThemeKey = 'dinosaurs' | 'unicorns' | 'baby-animals' | 'space';

interface ThemeContent {
  title: string;
  shortTitle: string;
  description: string;
  accent: string;
  guide: string[];
  faqs: Array<{ question: string; answer: string }>;
}

const themes: Record<ThemeKey, ThemeContent> = {
  dinosaurs: {
    title: 'Free Dinosaur Coloring Pages',
    shortTitle: 'Dinosaur',
    description: 'Print and color friendly dinosaurs, prehistoric plants, and fossils.',
    accent: 'from-emerald-200 via-lime-100 to-sky-200',
    guide: [
      'Turn a dinosaur coloring session into an age-friendly paleontology lesson. Begin by asking each child to choose a dinosaur and name one feature they notice, such as spikes, horns, claws, scales, or a very long tail. Younger children can point to those shapes while older children describe their size or movement. Keep crayons, washable markers, and colored pencils within easy reach so children can experiment without waiting for supplies.',
      'Encourage observation instead of coloring “correctly.” Discuss what colors might help a dinosaur hide in plants or blend with rocks, and explain that many real dinosaur colors are not known. A child might choose green stripes, purple plates, or a blue-tipped tail. Ask open questions such as, “Why did you put the colors there?” or “How could this dinosaur protect itself?” These questions build descriptive vocabulary and decision-making skills.',
      'Next, add a simple habitat around the page. Children can draw fern leaves, volcanoes, muddy footprints, ponds, or smaller dinosaur eggs. This is also an opportunity to compare shapes: circles for eggs, triangles for teeth, and curved lines for tracks. Remind children that outlines are guides, not rules, and praise effort rather than neatness. A small nameplate at the bottom can introduce reading and writing practice.',
      'Finish with a two-minute museum walk. Each child presents their dinosaur, tells one fact or imaginative story, and points out a favorite color choice. For a group, arrange the finished pages by theme: land dwellers, flying reptiles, swimmers, plant eaters, or meat eaters. For a calmer close, invite children to trace the outline slowly with a finger while repeating the dinosaur’s name.',
      'After the museum walk, photograph the completed picture and place it in a nature journal. Invite the child to add the date and one sentence about the dinosaur’s food, habitat, or adventure.',
    ],
    faqs: [
      { question: 'Are these dinosaur coloring pages free to print?', answer: 'Yes. Use the Print A4 PDF button to print this page with your browser’s print dialog.' },
      { question: 'What ages are dinosaur coloring pages suitable for?', answer: 'The bold shapes are suitable for preschool and early elementary children, with adult help for printing and discussion.' },
      { question: 'Can I color this dinosaur page online?', answer: 'Yes. The Color Online Free button opens the interactive Color Joy studio.' },
      { question: 'Does printing require an account?', answer: 'No account is needed to print or access the guided activities on this page.' },
    ],
  },
  unicorns: {
    title: 'Free Unicorn Coloring Pages',
    shortTitle: 'Unicorn',
    description: 'Print a magical unicorn picture with stars, rainbows, and a dreamy scene.',
    accent: 'from-pink-200 via-purple-100 to-sky-200',
    guide: [
      'Create a calm, imaginative art activity by giving each child a unicorn page and a few chosen colors. Start by naming the picture’s main shapes: a curved horn, ears, muzzle, mane, stars, and heart. Younger children can practice matching each shape to a color, while older children can plan a pattern or repeat a color sequence. Allowing a few decisions helps children feel confident and engaged.',
      'Invite children to invent a personality for their unicorn. Ask whether the unicorn is brave, sleepy, funny, generous, or fast, then choose colors that seem to express that idea. There are no scientifically “correct” unicorn colors, so every choice can be creative. This supports emotional language and gives children a safe way to explain feelings through art.',
      'For a hands-on learning extension, create a repeating pattern in the mane or a rainbow in the background. Patterns may use two colors, three colors, or a short sequence with a missing part for another child to complete. You can also write the unicorn’s name and practice counting: one horn, two ears, four legs, and any number of stars or clouds.',
      'Display the artwork at child height and host a quiet “magical stable” gallery. Each child can introduce the unicorn and describe one detail that makes it special. During cleanup, sort unused materials by size or type, then revisit the pattern from the page. End by asking children to use one kind word about their own work or about a friend’s picture.',
      'After cleanup, place the finished unicorns together to create a classroom rainbow gallery. Invite children to add a name tag and write or dictate one kind wish their unicorn could grant for a friend. This short follow-up helps families remember the pattern, vocabulary, and kindness practiced during the activity and patient attention.',
    ],
    faqs: [
      { question: 'Are these unicorn coloring pages free?', answer: 'Yes, the unicorn page can be printed for free with no account required.' },
      { question: 'What materials work best?', answer: 'Crayons are great for preschoolers, while colored pencils or washable markers suit older children and detail work.' },
      { question: 'Can this page be used in a classroom?', answer: 'Parents and teachers can print it for individual, small-group, or classroom art activities.' },
      { question: 'How do I color online?', answer: 'Select Color Online Free to open the interactive sample page in the Color Joy studio.' },
    ],
  },
  'baby-animals': {
    title: 'Free Baby Animal Coloring Pages',
    shortTitle: 'Baby Animal',
    description: 'Print cute baby animals ready for crayons and playful learning.',
    accent: 'from-amber-200 via-orange-100 to-pink-200',
    guide: [
      'Begin this baby-animal coloring activity with a short conversation about the animals children recognize. The page can become a visual prompt for naming animals, identifying ears or tails, and comparing who is small, spotted, fluffy, or long-tailed. Ask children to find the largest shape and the smallest shape before they begin coloring. This builds observation skills and encourages them to scan the whole picture.',
      'Offer a limited palette at first, such as three warm colors and two cool colors. Choosing from a manageable set reduces hesitation and helps young artists plan. As children color, use simple descriptive prompts: “What texture could this fur have?” “Where should the lightest color go?” “Which shape is the animal’s face?” There is no need to draw extra marks or change the outlines.',
      'Extend the activity with movement or sound. Each child can choose one animal, copy its movement for a count of five, and make a gentle, child-safe animal sound. Follow with a sorting conversation: wild animals, pets, animals from a farm, or animals that live near a forest. If the page includes several species, compare their habitats and food without expecting formal science definitions.',
      'Close with a caring-animal story. Let children name their baby animal and imagine one kind thing it could do for a friend. Older children can add a short label or first sentence beneath the picture, while younger children can dictate it for an adult to write. Display the completed work as an art wall and invite everyone to spot one careful line or bright color choice.',
      'After cleanup, photograph the baby-animal art and place it beside a matching drawing of the habitat. Invite children to add one word about shelter, food, friendship, or movement, creating a keepsake for home and a way to continue discussing animal care together.',
    ],
    faqs: [
      { question: 'Is the baby animal coloring page free?', answer: 'Yes. It is free to print and does not require a subscription.' },
      { question: 'Can I use this for preschool activities?', answer: 'Yes. The large shapes and simple outlines suit preschool and early elementary art lessons.' },
      { question: 'Does the page include several animals?', answer: 'The printable includes a friendly collection of baby-animal shapes for coloring and learning.' },
      { question: 'Can children color it on a phone or tablet?', answer: 'Yes. Select Color Online Free to try the interactive coloring studio on a supported device.' },
    ],
  },
  space: {
    title: 'Free Space Coloring Pages',
    shortTitle: 'Space',
    description: 'Print a friendly rocket, planets, stars, and a colorful universe.',
    accent: 'from-indigo-200 via-violet-100 to-sky-200',
    guide: [
      'Use this space scene as an invitation to imagine and explore. Before coloring, ask children to point out the largest and smallest objects, identify circles and triangles, and predict which objects are nearest or farthest. You do not need to teach precise astronomy; instead, use the page to introduce wonder, direction, and new vocabulary such as planet, moon, orbit, astronaut, and rocket.',
      'Let children create their own rules for color. They may choose realistic colors or invent a new planet with purple oceans and orange moons. Encourage a pattern on the rocket, such as red, blue, yellow, red, blue, and yellow. If one child wants to use only cool colors and another wants every section to match, accept both choices. The goal is planning, experimentation, and confident use of materials.',
      'Turn the artwork into a sequencing activity by giving each child a mission. They might plan a trip to the nearest planet, count five stars, draw a moon flag, or add two space creatures outside the rocket. Ask what equipment they would need and why. A simple list or dictated sentence strengthens language while keeping the focus playful.',
      'Finish with a quiet countdown and “launch” the pictures to an imaginary display board. Each child describes one decision and one part of the scene. For groups, sort finished pages by a chosen feature: most stars, favorite planet, longest orbit, or brightest rocket. Keep the conversation positive and specific, noting careful coloring, bold choices, or creative details.',
      'After cleanup, create a mission log by writing or dictating one sentence about the rocket journey. Invite children to fold the artwork into a small poster, name the planet, and share their story again. This repeatable conclusion strengthens sequencing, presentation, and careful listening while giving families and teachers an easy evidence of learning to celebrate.',
    ],
    faqs: [
      { question: 'Is this space coloring page free to print?', answer: 'Yes. Print it as an A4 sheet using the Print A4 PDF button.' },
      { question: 'Is the activity suitable for young children?', answer: 'Yes. The large outlined objects can be completed by preschoolers with support and by older children independently.' },
      { question: 'Can teachers use the guide in class?', answer: 'Yes. The guide includes observation, pattern, vocabulary, storytelling, and display ideas.' },
      { question: 'Can I color the rocket online instead?', answer: 'Yes. Use the Color Online Free link to open the free interactive sample studio.' },
    ],
  },
};

function ThemeIllustration({ theme }: { theme: ThemeKey }) {
  if (theme === 'dinosaurs') {
    return (
      <svg viewBox="0 0 760 470" role="img" aria-label="Printable friendly dinosaur coloring page" className="h-full w-full">
        <g fill="#fff" stroke="#111827" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M175 310 C135 285 125 230 160 205 C205 175 250 185 278 220 C310 260 290 320 240 350 C215 365 190 350 175 310 Z" />
          <path d="M252 220 C318 165 420 170 468 215 C506 250 506 310 458 330 C410 350 338 340 300 310" />
          <path d="M455 220 C505 170 600 175 620 230 C640 280 610 320 565 320 C525 320 492 290 480 260" />
          <path d="M565 320 L550 392 L525 392 L530 325 M620 230 L690 205 L675 180" />
          <path d="M315 330 L300 395 L272 395 L278 345 M412 338 L428 395 L398 395 L380 345" />
          <path d="M175 205 L145 165 L120 205 L95 155 M195 190 L210 145" />
          <circle cx="518" cy="232" r="7" fill="#111827" />
          <path d="M590 260 C610 274 610 286 590 292" />
          <path d="M470 250 C445 250 425 238 410 220" />
          <path d="M175 310 C130 340 90 338 64 310 C92 305 122 288 145 260" />
          <path d="M118 395 C118 350 145 330 170 330 M170 395 C170 350 198 330 220 330" />
          <path d="M650 395 C650 350 675 330 700 330 M700 395 C700 350 720 330 740 330" />
        </g>
        <g fill="none" stroke="#111827" strokeWidth="4" strokeLinecap="round">
          <path d="M300 215 l-20 -35 M340 205 l-10 -40 M385 205 l8 -42 M430 215 l25 -30" />
          <path d="M70 370 l30 25 M75 395 l25 -25 M690 350 l25 25" />
          <circle cx="100" cy="110" r="45" /><circle cx="660" cy="105" r="28" />
        </g>
      </svg>
    );
  }

  if (theme === 'unicorns') {
    return (
      <svg viewBox="0 0 760 470" role="img" aria-label="Printable unicorn coloring page" className="h-full w-full">
        <g fill="#fff" stroke="#111827" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M270 310 C230 260 260 195 330 180 C400 165 455 200 465 255 C472 310 430 355 370 360 C320 364 290 345 270 310 Z" />
          <path d="M330 180 L348 70 L375 174 Z" />
          <path d="M275 210 C235 195 220 220 238 255 C255 280 280 275 290 255" />
          <path d="M445 220 C485 195 510 220 492 255 C475 282 450 275 440 255" />
          <path d="M300 350 L286 410 L260 410 L270 355 M410 356 L430 410 L405 410 L388 354" />
          <path d="M270 310 C220 315 180 350 155 390 C205 390 245 365 290 350" />
          <path d="M420 260 C470 225 520 235 545 270 C565 300 540 340 490 330 C460 324 438 302 420 260 Z" />
          <circle cx="324" cy="252" r="7" fill="#111827" />
          <circle cx="417" cy="252" r="7" fill="#111827" />
          <path d="M350 305 C370 315 390 315 410 305" />
        </g>
        <g fill="#fff" stroke="#111827" strokeWidth="4">
          <path d="M330 180 C290 190 280 220 300 250 C270 280 290 320 330 310 C305 340 340 355 365 330 C395 355 420 330 400 300 C440 290 430 250 400 235 C410 205 375 180 330 180 Z" />
          <path d="M545 270 l28 -20 l-8 28 l30 10 l-34 12 l5 28 l-27 -18 l-20 20 l5 -30 l-32 -8 l30 -13 Z" />
        </g>
        <g fill="none" stroke="#111827" strokeWidth="4" strokeLinecap="round">
          <path d="M120 100 l10 20 l22 3 l-16 16 l4 22 l-20 -11 l-20 11 l4 -22 l-16 -16 l22 -3 Z" />
          <path d="M625 120 l8 16 l18 3 l-13 13 l3 18 l-16 -9 l-16 9 l3 -18 l-13 -13 l18 -3 Z" />
          <path d="M90 340 C120 310 150 310 180 340 C210 370 240 370 270 340" />
          <path d="M520 390 C550 360 580 360 610 390 C640 420 670 420 700 390" />
        </g>
      </svg>
    );
  }

  if (theme === 'baby-animals') {
    return (
      <svg viewBox="0 0 760 470" role="img" aria-label="Printable baby animals coloring page" className="h-full w-full">
        <g fill="#fff" stroke="#111827" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="230" cy="220" r="115" />
          <path d="M145 135 L155 65 L205 125 M255 125 L305 65 L315 135" />
          <circle cx="230" cy="220" r="74" />
          <circle cx="190" cy="205" r="7" fill="#111827" /><circle cx="270" cy="205" r="7" fill="#111827" />
          <path d="M215 235 l15 12 l15 -12 Z" /><path d="M230 247 C220 265 210 270 195 270 M230 247 C240 265 250 270 265 270" />
          <path d="M130 315 C155 355 205 365 230 340 C255 365 305 355 330 315 C280 300 180 300 130 315 Z" />
          <circle cx="530" cy="230" r="105" />
          <circle cx="450" cy="165" r="45" /><circle cx="610" cy="165" r="45" />
          <circle cx="530" cy="230" r="68" />
          <circle cx="493" cy="215" r="7" fill="#111827" /><circle cx="567" cy="215" r="7" fill="#111827" />
          <ellipse cx="530" cy="258" rx="28" ry="21" /><circle cx="530" cy="252" r="7" fill="#111827" />
          <path d="M530 258 C520 275 510 280 495 280 M530 258 C540 275 550 280 565 280" />
          <path d="M430 315 C460 355 500 365 530 342 C560 365 600 355 630 315 C580 295 480 295 430 315 Z" />
        </g>
        <g fill="none" stroke="#111827" strokeWidth="4" strokeLinecap="round">
          <path d="M150 415 l25 -20 l25 20 l25 -20 l25 20 M450 415 l25 -20 l25 20 l25 -20 l25 20" />
          <path d="M80 80 l12 24 l26 4 l-19 18 l5 26 l-24 -12 l-24 12 l5 -26 l-19 -18 l26 -4 Z" />
          <path d="M670 65 l8 16 l18 3 l-13 13 l3 18 l-16 -9 l-16 9 l3 -18 l-13 -13 l18 -3 Z" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 760 470" role="img" aria-label="Printable rocket and planets coloring page" className="h-full w-full">
      <g fill="#fff" stroke="#111827" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M310 330 C310 250 350 150 430 115 C510 150 550 250 550 330 C470 365 390 365 310 330 Z" />
        <path d="M430 115 C400 65 460 65 430 115 Z" />
        <circle cx="430" cy="235" r="55" /><circle cx="430" cy="235" r="28" fill="#fff" />
        <path d="M310 330 C280 345 260 380 245 420 L340 360 Z M550 330 C580 345 600 380 615 420 L520 360 Z" />
        <path d="M390 355 C400 410 460 410 470 355 C450 370 410 370 390 355 Z" />
        <path d="M380 380 C395 430 465 430 480 380 C470 420 390 420 380 380 Z" fill="#fff" />
        <ellipse cx="160" cy="150" rx="65" ry="35" transform="rotate(-20 160 150)" />
        <ellipse cx="645" cy="180" rx="55" ry="28" transform="rotate(18 645 180)" />
        <circle cx="160" cy="150" r="28" />
        <circle cx="645" cy="180" r="24" />
      </g>
      <g fill="#fff" stroke="#111827" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M90 70 l8 16 l18 3 l-13 13 l3 18 l-16 -9 l-16 9 l3 -18 l-13 -13 l18 -3 Z" />
        <path d="M620 70 l6 12 l14 2 l-10 10 l2 14 l-12 -7 l-12 7 l2 -14 l-10 -10 l14 -2 Z" />
        <path d="M700 295 l6 12 l14 2 l-10 10 l2 14 l-12 -7 l-12 7 l2 -14 l-10 -10 l14 -2 Z" />
      </g>
    </svg>
  );
}

export const ColoringPage: React.FC = () => {
  const { theme } = useParams<{ theme: ThemeKey }>();
  const themeKey = (theme && theme in themes ? theme : null) as ThemeKey | null;

  useEffect(() => {
    if (!themeKey) return;
    const content = themes[themeKey];
    document.title = `${content.title} | Print & Color Free | Color Joy`;

    const setMeta = (attribute: 'name' | 'property', key: string, value: string) => {
      let element = document.querySelector(
        `meta[${attribute}="${key}"]`,
      ) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute('content', value);
    };

    setMeta('name', 'description', content.description);
    setMeta('name', 'robots', 'index,follow');
    setMeta('property', 'og:title', content.title);
    setMeta('property', 'og:description', content.description);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}/coloring-pages/${themeKey}`;
  }, [themeKey]);

  if (!themeKey) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-slate-900">Coloring theme not found</h1>
        <p className="mt-3 text-sm text-slate-600">Try dinosaurs, unicorns, baby-animals, or space.</p>
        <Link to="/explore" className="mt-6 inline-flex rounded-2xl bg-purple-600 px-6 py-3 text-sm font-extrabold text-white">
          Browse coloring pages
        </Link>
      </div>
    );
  }

  const content = themes[themeKey];
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: content.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <div className="coloring-page mx-auto max-w-5xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <section className="print-hide overflow-hidden rounded-[2rem] bg-white shadow-sm">
        <div className={`bg-gradient-to-br ${content.accent} p-6 md:p-10`}>
          <p className="text-xs font-black uppercase tracking-widest text-slate-700">{content.shortTitle} coloring activity</p>
          <h1 className="mt-2 max-w-3xl text-3xl font-black leading-tight text-slate-900 md:text-5xl">{content.title}</h1>
          <p className="mt-3 max-w-2xl text-sm font-semibold leading-relaxed text-slate-700 md:text-base">{content.description}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex h-12 items-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Print A4 PDF
            </button>
            <Link
              to="/studio/demo-cute-cat"
              className="flex h-12 items-center gap-2 rounded-2xl bg-purple-600 px-5 text-sm font-extrabold text-white shadow-sm hover:bg-purple-700"
            >
              <Palette className="h-4 w-4" />
              Color Online Free
            </Link>
          </div>
        </div>
      </section>

      <section className="print-hide mt-6 grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
        <article className="rounded-[2rem] bg-white p-6 shadow-sm md:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-black text-slate-900">Parent &amp; Teacher Activity Guide</h2>
          </div>
          <div className="mt-5 space-y-4 text-sm leading-7 text-slate-700">
            {content.guide.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </article>

        <aside className="h-fit rounded-[2rem] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-black text-slate-900">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-4">
            {content.faqs.map((faq) => (
              <details key={faq.question} className="rounded-2xl bg-slate-50 px-4 py-3">
                <summary className="cursor-pointer text-sm font-extrabold text-slate-800">{faq.question}</summary>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </aside>
      </section>

      <section className="print-sheet" aria-label={`Printable ${content.shortTitle} coloring sheet`}>
        <div className="print-sheet-heading">
          <span>COLOR JOY</span>
          <h2>{content.shortTitle} Coloring Page</h2>
        </div>
        <div className="print-artwork">
          <ThemeIllustration theme={themeKey} />
        </div>
        <p className="print-name">Name: ______________________________</p>
      </section>
    </div>
  );
};
