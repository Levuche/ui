import { createElement } from 'react';
import type {
  CourseOutlineItem,
  CourseOutlineSection,
  LessonPart,
  QuizQuestion,
} from '../src';

/*
 * One made-up course for the course pages' specs, stories and gallery, so
 * all three draw the same thing. Names, dates and prices are invented.
 */

export const COURSE = 'Spice blending at home';

/** Every kind of step and state, on three levels. */
export const COURSE_ITEMS: CourseOutlineItem[] = [
  {
    title: 'Welcome',
    href: '/learn/spice/welcome',
    state: 'done',
    length: '3 min',
  },
  {
    kind: 'section',
    title: 'Whole spices',
    items: [
      {
        kind: 'section',
        title: 'Buying well',
        items: [
          {
            title: 'Your spice box',
            href: '/learn/spice/box',
            state: 'started',
            length: '12 min',
            current: true,
          },
          {
            title: 'Where to buy',
            href: '/learn/spice/shops',
            state: 'open',
            optional: true,
            length: '6 min',
            isNew: true,
          },
        ],
      },
      {
        kind: 'section',
        title: 'Roasting',
        items: [
          {
            kind: 'quiz',
            title: 'Which one is burnt?',
            href: '/learn/spice/quiz-1',
            state: 'failed',
          },
          {
            kind: 'assignment',
            title: 'Roast your own cumin',
            href: '/learn/spice/roast',
            state: 'waiting',
            label: 'Practice',
          },
          {
            kind: 'assignment',
            title: 'Write down your blend',
            href: '/learn/spice/blend',
            state: 'sent-back',
          },
        ],
      },
    ],
  },
  {
    kind: 'section',
    title: 'Blends',
    locked: true,
    opensOn: '2027-01-05T03:30:00Z',
    items: [
      { title: 'Garam masala', state: 'locked', length: '9 min', day: 8 },
      { title: 'Sambar powder', state: 'locked', length: '14 min', day: 9 },
    ],
  },
  {
    kind: 'section',
    title: 'Going further',
    items: [
      {
        title: 'Keeping blends fresh',
        state: 'locked',
        why: 'after-item',
        after: 'Garam masala',
      },
      {
        title: 'A call about your blend',
        state: 'locked',
        why: 'other-tier',
      },
      { title: 'Old recipe', state: 'locked', why: 'taken-down' },
    ],
  },
];

/** A course of `count` lessons, `size` to a section. */
export function longOutline(count: number, size = 12): CourseOutlineSection[] {
  const sections: CourseOutlineSection[] = [];
  for (let at = 0; at < count; at += size) {
    const n = sections.length + 1;
    sections.push({
      kind: 'section',
      title: `Part ${n}`,
      items: Array.from({ length: Math.min(size, count - at) }, (_, i) => ({
        title: `Lesson ${at + i + 1}`,
        href: `/learn/long/${at + i + 1}`,
        state: at + i < 100 ? 'done' : 'open',
        length: '5 min',
      })),
    });
  }
  return sections;
}

/** The app's player frame, as it hands it in: an empty page here. */
export const samplePlayer = (title: string) =>
  createElement('iframe', {
    title,
    src: 'about:blank',
    allow: 'fullscreen',
    loading: 'lazy',
  });

export const LESSON_TEXT = `Keep **whole** spices in a dark tin, away from the stove. Buy little and often.

## What you need

- A heavy pan
- A tin with a tight lid
- Something to grind with, a stone or a mill

> My grandmother roasted by smell, never by the clock.

### How long each one keeps

| Spice | Whole | Ground | Smells of |
| :--- | ---: | ---: | :--- |
| Cumin | 12 months | 2 months | Earth and warm bread |
| Coriander | 12 months | 3 months | Lemon and hay |
| Cardamom | 24 months | 1 month | Mint and pine |

> [!tip] Write the date on the tin.

> [!warning] Chilli smoke hurts your eyes. Open a window first.

For a jar of 100 g, mix like this:

\`\`\`text
cumin      40 g
coriander  40 g
cardamom   20 g
\`\`\`

Label it \`house blend 1\` so you can find it again.`;

export const CHECK_QUESTION: QuizQuestion = {
  id: 'store',
  kind: 'one_answer',
  text: 'Where do ground spices keep best?',
  options: [
    { id: 'sun', text: 'On a sunny shelf' },
    { id: 'tin', text: 'In a dark tin with a tight lid' },
    { id: 'stove', text: 'Beside the stove' },
  ],
};

/** One lesson with every kind of part in it. */
export const LESSON_PARTS: LessonPart[] = [
  {
    kind: 'video',
    title: 'A walk through the box',
    length: '12 min',
    player: samplePlayer('A walk through the box'),
    captions: 'automatic',
    transcript:
      'Hello and welcome to my kitchen.\n\nToday we open the box and smell each one.',
  },
  { kind: 'text', text: LESSON_TEXT },
  {
    kind: 'picture',
    src: '/pictures/spice-box.jpg',
    alt: 'A round steel box with seven small bowls of spices',
    caption: 'Seven bowls are plenty to start with.',
  },
  {
    kind: 'pdf',
    name: 'Spice chart.pdf',
    size: '2 MB, 4 pages',
    openHref: '/learn/spice/files/chart',
    action: '/learn/spice/files/chart',
    fields: { file: 'f1' },
  },
  {
    kind: 'audio',
    title: 'The sound of a good roast',
    length: '1 min',
    player: samplePlayer('The sound of a good roast'),
    captions: 'checked',
  },
  {
    kind: 'checklist',
    title: 'Before you start',
    items: [
      { id: 'pan', text: 'The pan is dry', done: true },
      { id: 'window', text: 'A window is open' },
      { id: 'tin', text: 'The tin is clean and dry' },
    ],
    action: '/learn/spice/box/ticks',
  },
  {
    kind: 'question',
    question: CHECK_QUESTION,
    action: '/learn/spice/box/check',
  },
  {
    kind: 'embed',
    url: 'https://vimeo.com/76979871',
    title: 'A market at dawn',
  },
  {
    kind: 'link',
    href: 'https://example.com/mill',
    title: 'The mill I use',
    detail: 'Hand cranked, easy to clean',
    sponsored: 'affiliate',
  },
  { kind: 'callout', tone: 'note', text: 'Next we roast. Have the pan ready.' },
  { kind: 'code_text', code: 'heat: low\ntime: 3 min' },
  {
    kind: 'item_ref',
    title: 'Which one is burnt?',
    href: '/learn/spice/quiz-1',
  },
];

/** One question of each kind. */
export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    kind: 'one_answer',
    text: 'Which spice burns first?',
    points: 2,
    required: true,
    hint: 'It’s the smallest one.',
    options: [
      { id: 'a', text: 'Cumin' },
      { id: 'b', text: 'Cinnamon' },
      { id: 'c', text: 'Black cardamom' },
    ],
  },
  {
    id: 'q2',
    kind: 'several_answers',
    text: 'Which of these are seeds?',
    points: 3,
    options: [
      { id: 'a', text: 'Coriander' },
      { id: 'b', text: 'Fennel' },
      { id: 'c', text: 'Turmeric' },
      { id: 'd', text: 'Cloves' },
    ],
  },
  {
    id: 'q3',
    kind: 'true_false',
    text: 'Ground spices keep longer than whole ones.',
    points: 1,
  },
  {
    id: 'q4',
    kind: 'short_text',
    text: 'What do we call the smell that tells you to stop?',
    points: 1,
  },
  {
    id: 'q5',
    kind: 'number',
    text: 'How many grams of cumin go in a 100 g jar?',
    unit: 'g',
    points: 1,
  },
  {
    id: 'q6',
    kind: 'long_text',
    text: 'Describe your own blend.\nWhat would you change next time?',
    points: 5,
  },
];

export const QUIZ_VALUES = {
  q1: 'b',
  q2: ['a', 'b'],
  q3: 'false',
  q4: 'nutty',
  q5: '35',
  q6: 'Two parts cumin, one part coriander.',
};

/** A certificate as the app hands it over. */
export const CERTIFICATE = {
  learner: 'Asha Rao',
  courseTitle: COURSE,
  seller: 'Desi Origins',
  wording: 'Twelve blends, roasted and ground by hand.',
  finishedOn: '2026-12-28',
  hours: '12 hours',
  number: 'DO-7K4M-92QX',
  checkAddress: 'desi.levuche.page/certificate/DO-7K4M-92QX',
  signer: { name: 'Mira Shah', role: 'Cook and teacher' },
};
