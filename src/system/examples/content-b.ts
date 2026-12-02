import type { CategoryContent } from './types';

/*
 * Made-up creators and their words for the other five example categories.
 * No name here is anyone's real page; links go to example.com.
 */

export const COACHING: CategoryContent = {
  id: 'coaching',
  title: 'Coaching and teaching',
  people: 'coaches, tutors, consultants and course creators',
  summary: 'Calls, courses, cohorts and free guides.',
  intro:
    'Pages for coaches, tutors, consultants and course creators: book discovery calls, sell a course, fill a cohort and give away a guide that starts the conversation. Clear, trustworthy themes with reviews up front.',
  recipes: ['book', 'shop', 'club', 'story', 'hub'],
  themes: [
    'harbour',
    'ink-paper',
    'lavender',
    'sand',
    'deep-sky',
    'mint',
    'forest-night',
  ],
  brands: [
    ['Career Compass', 'Find work that fits, in six weeks.', 'in six weeks'],
    [
      'Spanish with Sol',
      'Speak Spanish with confidence, not flashcards.',
      'not flashcards',
    ],
    [
      'Maths Made Kind',
      'Maths tutoring for kids who think they hate maths.',
      'think they hate maths',
    ],
    [
      'The Founder Desk',
      'Coaching for first-time founders.',
      'first-time founders',
    ],
    [
      'Speak Up Studio',
      'Public speaking without the shaking hands.',
      'without the shaking hands',
    ],
    ['Money Calm', 'Budgeting for people who hate budgets.', 'hate budgets'],
    [
      'UX in Practice',
      'A hands-on course for career switchers.',
      'career switchers',
    ],
    ['Parenting Pause', 'Gentle coaching for tired parents.', 'tired parents'],
    [
      'Code Kitchen',
      'Learn to code by building real projects.',
      'real projects',
    ],
    [
      'Write Your Book',
      'From blank page to finished draft in 90 days.',
      '90 days',
    ],
    ['Leadership Lab', 'Coaching for new managers.', 'new managers'],
    ['IELTS with Iqbal', 'Band 8 strategies, one lesson at a time.', 'Band 8'],
    [
      'Focus Coach Fern',
      'ADHD-friendly planning that actually works.',
      'actually works',
    ],
    [
      'Piano for Grown-ups',
      'Never too late to play your first song.',
      'Never too late',
    ],
    [
      'Interview Ready',
      'Mock interviews and honest feedback.',
      'honest feedback',
    ],
    [
      'Data Skills Daily',
      'SQL and spreadsheets for analysts.',
      'SQL and spreadsheets',
    ],
    ['Calm Exams', 'Study plans and exam nerves, sorted.', 'exam nerves'],
    ['Negotiation Notes', 'Ask for more, and get it.', 'and get it'],
    [
      'Mindful Manager',
      'Run a team without burning out.',
      'without burning out',
    ],
    ['Chess with Chen', 'Lessons from beginner to club player.', 'club player'],
  ],
  socials: ['youtube', 'instagram', 'website', 'email'],
  links: [
    { label: 'Free guide: where to start', detail: 'PDF, 12 pages' },
    { label: 'Next cohort starts soon', detail: '8 places left' },
    { label: 'Book a free call' },
    { label: 'Podcast episodes' },
    { label: 'Student results' },
    { label: 'Corporate workshops' },
    { label: 'Weekly newsletter', detail: 'One idea a week' },
    { label: 'Resources I recommend' },
  ],
  products: [
    {
      title: 'The 6-Week Course',
      detail: 'Video lessons, worksheets and a community, at your own pace.',
    },
    {
      title: 'Free Starter Guide',
      detail: 'The first three steps, in twelve pages you can read tonight.',
    },
    {
      title: 'Template Library',
      detail: 'The forms and scripts my clients use every week.',
    },
  ],
  bookings: [
    {
      title: 'Free discovery call',
      detail: 'Tell me what you want to change. I’ll tell you if I can help.',
      duration: '20 min',
      price: 'Free',
    },
    {
      title: '1:1 coaching session',
      detail: 'A focused hour on your next step, with notes after.',
      duration: '60 min',
      price: '$90',
    },
  ],
  memberships: [
    {
      title: 'Cohort membership',
      price: '$39',
      period: 'a month',
      perks: [
        'Weekly group call',
        'All courses included',
        'Feedback on your work',
      ],
    },
    {
      title: 'Learning club',
      price: '$12',
      period: 'a month',
      perks: ['A new lesson every week', 'Practice sheets', 'Monthly live Q&A'],
    },
  ],
  testimonials: [
    {
      quote: 'I got the job three weeks after our last call.',
      name: 'Neha',
      detail: 'Coaching client',
    },
    {
      quote: 'My son asks for extra lessons now. Unbelievable.',
      name: 'Carlos',
      detail: 'Parent',
    },
    {
      quote: 'The course paid for itself in the first month.',
      name: 'Hannah',
      detail: '6-Week Course',
    },
    {
      quote: 'Warm, sharp and always prepared.',
      name: 'Yusuf',
      detail: '1:1 sessions',
    },
  ],
  faqs: [
    {
      question: 'Is the first call really free?',
      answer: 'Yes, twenty minutes, with no pressure to buy.',
    },
    {
      question: 'What if the course isn’t right for me?',
      answer: 'Ask for a refund within 14 days and you get it.',
    },
    {
      question: 'Do you offer group rates?',
      answer: 'Yes, for teams of five or more. Send me a message.',
    },
    {
      question: 'How long do I have access?',
      answer: 'For life, including future updates.',
    },
  ],
  quotes: [
    {
      quote: 'Small steps, every week, beat big plans every time.',
      name: 'My coaching rule',
      detail: 'Session one',
    },
    {
      quote: 'You already know more than you think.',
      name: 'What I tell every student',
      detail: 'Always',
    },
  ],
  about: [
    'I help people **make the next step feel small**.\n\n- 1:1 coaching\n- A six-week course\n- A free guide to start\n\nNot sure? Book a free call.',
    'Ten years of teaching showed me that **anyone can learn this**. My lessons are short, practical and kind.',
  ],
  headings: [
    { title: 'Work with me', detail: 'Calls, courses and cohorts.' },
    { title: 'Start free', detail: 'Guides and lessons to try first.' },
  ],
  videos: [
    'Three questions to ask yourself first',
    'A free lesson from the course',
    'Student story: from stuck to hired',
  ],
  message: 'Questions about the course? Send me a message.',
  pictures: ['coaching-1', 'coaching-2', 'coaching-3', 'coaching-4'],
};

export const DIGITAL: CategoryContent = {
  id: 'digital',
  title: 'Digital products and AI prompts',
  people: 'creators who sell packs, prompts, templates and guides',
  summary: 'Prompt packs, templates, presets and guides.',
  intro:
    'Pages for creators who sell downloads: AI prompt packs, Notion templates, presets, eBooks and guides. One clear offer at the top, proof from buyers and a short FAQ turn a link in bio into a small shop.',
  recipes: ['shop', 'club', 'hub', 'video', 'story'],
  themes: [
    'neon-night',
    'terminal',
    'coral-pop',
    'highlighter',
    'aurora',
    'lavender',
    'gallery-white',
  ],
  brands: [
    [
      'Prompt Smith',
      'AI prompts that sound like you, not a robot.',
      'not a robot',
    ],
    [
      'Notion Nest',
      'Templates for a calmer second brain.',
      'calmer second brain',
    ],
    [
      'Reel Recipes',
      '100 reel ideas a month for small brands.',
      '100 reel ideas',
    ],
    [
      'Desi Origins',
      'How everyday things began, in reel packs.',
      'everyday things began',
    ],
    [
      'Preset Palace',
      'Lightroom presets for moody, warm photos.',
      'moody, warm',
    ],
    ['Canva Corner', 'Editable Canva kits for coaches.', 'Editable Canva kits'],
    [
      'Midjourney Muse',
      'Style codes and prompts for dreamy art.',
      'dreamy art',
    ],
    [
      'Spreadsheet Sensei',
      'Budget and habit trackers that do the maths.',
      'do the maths',
    ],
    [
      'Script Stack',
      'YouTube scripts that keep people watching.',
      'keep people watching',
    ],
    ['Cold Email Kit', 'Templates that get replies.', 'get replies'],
    ['Study Notes Hub', 'Exam notes, made by toppers.', 'made by toppers'],
    [
      'GPT for Teachers',
      'Lesson-planning prompts that save hours.',
      'save hours',
    ],
    [
      'Font Foundry Fin',
      'Handmade display fonts for brands.',
      'Handmade display fonts',
    ],
    [
      'Résumé Remix',
      'Résumé templates that pass the robots.',
      'pass the robots',
    ],
    [
      'Wedding Planner Pack',
      'Checklists and timelines for the big day.',
      'the big day',
    ],
    [
      'Sound Kit Supply',
      'Drum kits and loops for beatmakers.',
      'for beatmakers',
    ],
    [
      'Social Calendar Co.',
      'A year of posts, planned for you.',
      'planned for you',
    ],
    ['Pitch Deck Lab', 'Decks that raised real rounds.', 'raised real rounds'],
    ['Icon Party', 'Two thousand icons, one style.', 'one style'],
    [
      'Habit Hacker',
      'Printable planners for focus and rest.',
      'focus and rest',
    ],
  ],
  socials: ['instagram', 'youtube', 'tiktok', 'email'],
  links: [
    { label: 'Free sample pack', detail: '10 prompts' },
    { label: 'Best seller: the full pack', detail: 'Updated monthly' },
    { label: 'Bundle and save', detail: 'Three packs, one price' },
    { label: 'How to use the prompts', detail: 'Video guide' },
    { label: 'What buyers made with it' },
    { label: 'Affiliate programme', detail: '30% per sale' },
    { label: 'Requests and custom packs' },
    { label: 'Join the newsletter', detail: 'New drops first' },
  ],
  products: [
    {
      title: 'The Prompt Pack',
      detail:
        '300 tested prompts with examples, sorted by task. Instant download.',
    },
    {
      title: 'Creator Template Bundle',
      detail: 'Twelve Notion and Canva templates in one download.',
    },
    {
      title: 'Reel Ideas Pack',
      detail: '100 hooks, scripts and captions for a month of posts.',
    },
  ],
  bookings: [
    {
      title: 'Custom pack, made for you',
      detail: 'We plan a pack for your niche together, delivered in a week.',
      duration: '30 min call',
      price: '$150',
    },
    {
      title: 'Prompt clinic',
      detail: 'Bring your prompts and we fix them live.',
      duration: '45 min',
      price: '$40',
    },
  ],
  memberships: [
    {
      title: 'All-access pass',
      price: '$12',
      period: 'a month',
      perks: [
        'Every pack, old and new',
        'A new drop every month',
        'Request a prompt',
      ],
    },
    {
      title: 'Creator vault',
      price: '$19',
      period: 'a month',
      perks: [
        'Templates and prompts',
        'Monthly workshop',
        'Commercial licence',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'I posted every day for a month without running out of ideas.',
      name: 'Ishaan',
      detail: 'Reel Ideas Pack',
    },
    {
      quote: 'Worth ten times the price. I use it daily.',
      name: 'Bea',
      detail: 'The Prompt Pack',
    },
    {
      quote: 'My Notion finally looks calm.',
      name: 'Okafor',
      detail: 'Template Bundle',
    },
    {
      quote: 'The all-access pass is a no-brainer.',
      name: 'Luz',
      detail: 'Member',
    },
  ],
  faqs: [
    {
      question: 'How do I get my files?',
      answer: 'A download link arrives by email the moment you pay.',
    },
    {
      question: 'Which AI tools do the prompts work with?',
      answer: 'Claude, ChatGPT, Gemini and most others.',
    },
    {
      question: 'Can I use them for client work?',
      answer: 'Yes. The licence covers personal and client projects.',
    },
    {
      question: 'Do I get updates?',
      answer: 'Yes, every update is free and arrives by email.',
    },
  ],
  quotes: [
    {
      quote: 'Make the thing you wish someone had sold you.',
      name: 'Why I started',
      detail: '2023',
    },
    {
      quote: 'Good prompts are just good questions.',
      name: 'Page one of the pack',
      detail: 'The Prompt Pack',
    },
  ],
  about: [
    'I make **ready-to-use packs** so you can skip the blank page.\n\n- Tested before they ship\n- Updated every month\n- Instant download\n\nTry the free sample first.',
    'I built these packs for my own work, then friends asked for them. Now **over ten thousand creators** use them every week.',
  ],
  headings: [
    { title: 'Shop the packs', detail: 'Instant download, lifetime updates.' },
    { title: 'Free to try', detail: 'Samples before you buy.' },
  ],
  videos: [
    'How to use the prompt pack',
    'What’s inside the template bundle',
    'Ten reels from one prompt',
  ],
  message: 'Need a custom pack? Send me a message.',
  pictures: ['digital-1', 'digital-2', 'digital-3', 'digital-4'],
};

export const WRITERS: CategoryContent = {
  id: 'writers',
  title: 'Podcasts and writing',
  people: 'podcasters, newsletter writers and authors',
  summary: 'Episodes, newsletters, books and supporters.',
  intro:
    'Pages for podcasters, newsletter writers, poets and authors: the newest episode first, a sign-up for the newsletter, links to buy the book and a way for fans to support the work. Book serifs and paper colours read beautifully.',
  recipes: ['story', 'club', 'video', 'hub', 'shop'],
  themes: [
    'ink-paper',
    'sand',
    'noir-gold',
    'deep-sky',
    'rose-wine',
    'terracotta',
    'harbour',
  ],
  brands: [
    [
      'The Long Way Round',
      'A podcast about careers that zigzag.',
      'careers that zigzag',
    ],
    ['Small Hours Letters', 'A weekly essay for night owls.', 'for night owls'],
    [
      'Monsoon Mysteries',
      'True crime from the Indian subcontinent.',
      'True crime',
    ],
    [
      'Poems for Tuesdays',
      'One short poem, every Tuesday morning.',
      'every Tuesday',
    ],
    [
      'The Debut Desk',
      'Interviews with first-time novelists.',
      'first-time novelists',
    ],
    [
      'Startup Field Notes',
      'What founders wish they’d known.',
      'wish they’d known',
    ],
    [
      'History in Five',
      'Five-minute history lessons, five days a week.',
      'Five-minute history',
    ],
    ['Quiet Science', 'Big ideas, explained gently.', 'explained gently'],
    ['Book Club Bina', 'One book a month, read together.', 'read together'],
    ['Dear Future Me', 'Letters about growing up, at any age.', 'at any age'],
    ['The Cricket Pod', 'Ball-by-ball opinions, no apologies.', 'no apologies'],
    ['Fiction Friday', 'A short story in your inbox each week.', 'each week'],
    [
      'Climate Kitchen Table',
      'Climate news you can talk about at dinner.',
      'at dinner',
    ],
    ['Two Moms Talking', 'Parenting, honestly, with snacks.', 'with snacks'],
    [
      'Design Matters Less',
      'Essays on design, minus the jargon.',
      'minus the jargon',
    ],
    [
      'Haunted Hindi',
      'Ghost stories told in Hindi and English.',
      'Ghost stories',
    ],
    ['The Money Diaries Pod', 'Real people, real budgets.', 'real budgets'],
    [
      'Midnight Manuscripts',
      'A writer’s diary of finishing a novel.',
      'finishing a novel',
    ],
    [
      'Film Club Fridays',
      'One old film, one long conversation.',
      'one long conversation',
    ],
    ['Travel Tales Audio', 'Stories from the road, read aloud.', 'read aloud'],
  ],
  socials: ['spotify', 'youtube', 'instagram', 'email'],
  links: [
    { label: 'Latest episode', detail: 'Out today' },
    { label: 'Subscribe to the newsletter', detail: 'Free, weekly' },
    { label: 'Buy the book', detail: 'Hardback and eBook' },
    { label: 'Listen on Apple Podcasts' },
    { label: 'Best episodes to start with' },
    { label: 'Sponsor the show' },
    { label: 'Pitch me a guest' },
    { label: 'Reading list' },
  ],
  products: [
    {
      title: 'The book is out',
      detail: 'Two hundred pages of stories you won’t hear anywhere else.',
    },
    {
      title: 'Bonus episodes',
      detail: 'Twelve extra episodes, ad-free, for supporters.',
    },
    {
      title: 'The Writing Kit',
      detail: 'My outline template, prompts and a 30-day plan.',
    },
  ],
  bookings: [
    {
      title: 'Book me to speak',
      detail: 'Talks for schools, festivals and teams.',
      duration: '45 min',
      price: 'From $300',
    },
    {
      title: 'Manuscript feedback',
      detail: 'I read your first chapter and we talk it through.',
      duration: '60 min',
      price: '$80',
    },
  ],
  memberships: [
    {
      title: 'Supporters',
      price: '$5',
      period: 'a month',
      perks: [
        'Ad-free episodes',
        'A bonus episode every month',
        'Your name in the credits',
      ],
    },
    {
      title: 'Paid newsletter',
      price: '$6',
      period: 'a month',
      perks: [
        'Two essays a week',
        'The full archive',
        'Comments and community',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'The only newsletter I open the second it arrives.',
      name: 'Rhea',
      detail: 'Reader',
    },
    {
      quote: 'I’ve listened to every episode twice.',
      name: 'Sam',
      detail: 'Listener',
    },
    {
      quote: 'The book kept me up until 2 am.',
      name: 'Elif',
      detail: 'Reader',
    },
    {
      quote: 'Supporting the show is the best $5 I spend.',
      name: 'Jonas',
      detail: 'Supporter',
    },
  ],
  faqs: [
    {
      question: 'Where can I listen?',
      answer: 'Everywhere: Spotify, Apple Podcasts, YouTube and more.',
    },
    {
      question: 'Is the newsletter free?',
      answer: 'Yes. Supporters get a second essay each week.',
    },
    {
      question: 'Can I be a guest?',
      answer: 'Send a pitch with one story you’d tell on the show.',
    },
    {
      question: 'Do you ship signed books?',
      answer: 'Yes, signed copies ship worldwide.',
    },
  ],
  quotes: [
    {
      quote: 'Every good story is someone being brave on purpose.',
      name: 'From episode 100',
      detail: 'The Long Way Round',
    },
    {
      quote: 'Write the letter you’d like to receive.',
      name: 'My only rule',
      detail: 'Week one',
    },
  ],
  about: [
    'I make **stories you can take on a walk**.\n\n- A new episode every week\n- A newsletter on Sundays\n- A book, out now\n\nStart with the episode listeners love most.',
    'I’ve written online for ten years. Here is **the newsletter, the podcast and the book**, all in one place.',
  ],
  headings: [
    { title: 'Listen and read', detail: 'The newest first.' },
    { title: 'Support the work', detail: 'Ad-free, with bonus episodes.' },
  ],
  videos: [
    'Episode 100: the full video',
    'Reading the first chapter',
    'Behind the mic',
  ],
  message: 'Want to be on the show? Send me a message.',
  pictures: ['writers-1', 'writers-2', 'writers-3', 'writers-4'],
};

export const LOCAL: CategoryContent = {
  id: 'local',
  title: 'Local businesses',
  people: 'cafés, salons, studios, shops and small venues',
  summary: 'Menus, bookings, opening hours and directions.',
  intro:
    'Pages for cafés, bakeries, salons, studios and small shops: the menu, opening hours, a map, bookings and a WhatsApp button. Everything a neighbour needs in one place, without a full website.',
  recipes: ['local', 'book', 'portfolio', 'hub'],
  themes: [
    'terracotta',
    'saffron',
    'matcha',
    'harbour',
    'coral-pop',
    'sand',
    'forest-night',
  ],
  brands: [
    [
      'Corner Crumb Bakery',
      'Fresh bread at 7, cinnamon buns by 9.',
      'cinnamon buns',
    ],
    ['Brew Lab Café', 'Speciality coffee and slow mornings.', 'slow mornings'],
    [
      'Petal & Stem',
      'Flowers for every day, delivered by bike.',
      'delivered by bike',
    ],
    [
      'The Yoga Loft',
      'A small studio above the bookshop.',
      'above the bookshop',
    ],
    [
      'Fix-It Fred',
      'Phone and laptop repairs while you wait.',
      'while you wait',
    ],
    [
      'Paws & Bubbles',
      'Dog grooming with patience and treats.',
      'patience and treats',
    ],
    [
      'Little Ink Bookshop',
      'New and second-hand books, and good advice.',
      'good advice',
    ],
    [
      'Spin City Records',
      'Vinyl, turntables and Saturday listening.',
      'Saturday listening',
    ],
    ['Chaiwala & Co.', 'Masala chai and samosas since 1998.', 'since 1998'],
    [
      'Studio Clayhouse',
      'Pottery classes for curious beginners.',
      'curious beginners',
    ],
    [
      'Green Basket Grocer',
      'Local veg boxes every Thursday.',
      'every Thursday',
    ],
    ['Pedal Repair Co.', 'Bike repairs and tune-ups in a day.', 'in a day'],
    [
      'Sweet Tooth Ice Cream',
      'Small-batch ice cream, twenty flavours.',
      'twenty flavours',
    ],
    ['The Tailor’s Nook', 'Alterations done right, done fast.', 'done fast'],
    [
      'Board Game Café',
      'Three hundred games and good coffee.',
      'Three hundred games',
    ],
    [
      'Little Climbers Nursery',
      'Play-based care for little ones.',
      'Play-based care',
    ],
    ['Harbour Fish Bar', 'Today’s catch, fried or grilled.', 'Today’s catch'],
    [
      'Mehendi Corner Salon',
      'Hair, nails and henna, walk-ins welcome.',
      'walk-ins welcome',
    ],
    [
      'The Wine Cellar',
      'Natural wines and Friday tastings.',
      'Friday tastings',
    ],
    [
      'Sunny Side Diner',
      'All-day breakfast and bottomless coffee.',
      'All-day breakfast',
    ],
  ],
  socials: ['instagram', 'website', 'email', 'tiktok'],
  links: [
    { label: 'See the menu', detail: 'Updated daily' },
    { label: 'Order for pick-up' },
    { label: 'Reviews', detail: '4.9 stars' },
    { label: 'Gift vouchers' },
    { label: 'Private events and parties' },
    { label: 'We’re hiring', detail: 'Weekend staff' },
    { label: 'Loyalty card' },
    { label: 'Find us', detail: 'Map and parking' },
  ],
  products: [
    {
      title: 'Order ahead and skip the queue',
      detail: 'Pick up in ten minutes, paid and ready.',
    },
    { title: 'Gift vouchers', detail: 'Any amount, sent by email in seconds.' },
    {
      title: 'This weekend: tasting night',
      detail: 'Six tastes, one ticket, Friday from 7 pm.',
    },
  ],
  bookings: [
    {
      title: 'Book a table or a slot',
      detail: 'Pick a time and we’ll have it ready for you.',
      duration: '60 min',
      price: 'Free to book',
    },
    {
      title: 'Book a class',
      detail: 'Small groups, all materials included.',
      duration: '2 hours',
      price: '$35',
    },
  ],
  memberships: [
    {
      title: 'Regulars’ club',
      price: '$10',
      period: 'a month',
      perks: [
        'A free drink every week',
        'Members’ evenings',
        '10% off everything',
      ],
    },
    {
      title: 'Class pass',
      price: '$60',
      period: 'a month',
      perks: [
        'Four classes a month',
        'Bring a friend once',
        'Priority booking',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'The best cinnamon bun in the city. I’ve checked.',
      name: 'Ana',
      detail: 'Google review',
    },
    {
      quote: 'Fixed my phone while I had a coffee next door.',
      name: 'Ben',
      detail: 'Customer',
    },
    {
      quote: 'Friendly, fast and always a smile.',
      name: 'Kiran',
      detail: 'Regular',
    },
    {
      quote: 'Our favourite Saturday spot with the kids.',
      name: 'The Okafors',
      detail: 'Neighbours',
    },
  ],
  faqs: [
    {
      question: 'Do you take walk-ins?',
      answer: 'Yes, though booking ahead guarantees a spot.',
    },
    {
      question: 'Is there parking?',
      answer: 'Free parking behind the building, and bike racks out front.',
    },
    {
      question: 'Are you open on holidays?',
      answer: 'Most of them. Holiday hours go up here a week ahead.',
    },
    { question: 'Can I pay by card?', answer: 'Yes, card, phone and cash.' },
  ],
  quotes: [
    {
      quote: 'Come as a customer, leave as a neighbour.',
      name: 'Painted on our door',
      detail: 'Since day one',
    },
    {
      quote: 'Good things take the time they take.',
      name: 'Our founder',
      detail: 'Opening day',
    },
  ],
  about: [
    'A **small place with a big heart**, run by the same family for years.\n\n- Open seven days\n- Walk-ins welcome\n- Free parking behind us\n\nSee you soon.',
    'We opened with one table and a lot of hope. Now we’re **the neighbourhood’s favourite stop**, and we still know most of you by name.',
  ],
  headings: [
    { title: 'Visit us', detail: 'Hours, map and parking.' },
    { title: 'What’s on', detail: 'This week at the shop.' },
  ],
  videos: [
    'A morning at the shop',
    'How we make it, start to finish',
    'Meet the team',
  ],
  place: {
    place: 'Find us here',
    address: '5 High Street\nPune',
    lat: 18.5204,
    lng: 73.8567,
  },
  message: 'Questions or a big order? Message us on WhatsApp.',
  pictures: ['local-1', 'local-2', 'local-3', 'local-4'],
};

export const TRAVEL: CategoryContent = {
  id: 'travel',
  title: 'Travel and lifestyle',
  people: 'travel creators, guides, vloggers and lifestyle creators',
  summary: 'Guides, itineraries, tours and gear lists.',
  intro:
    'Pages for travel creators, local guides, vloggers and lifestyle creators: sell itineraries, book tours, share the gear you pack and send fans to the newest vlog. Big pictures and sky colours make people want to go.',
  recipes: ['video', 'portfolio', 'story', 'shop', 'hub'],
  themes: [
    'sunset',
    'harbour',
    'deep-sky',
    'mint',
    'forest-night',
    'saffron',
    'gallery-white',
  ],
  brands: [
    [
      'Wander Wednesday',
      'Slow travel guides for long weekends.',
      'long weekends',
    ],
    ['Backpack Bharat', 'India on a student budget.', 'student budget'],
    [
      'Island Hopper Isla',
      'Greek islands, one ferry at a time.',
      'one ferry at a time',
    ],
    ['Van Life Vik', 'Two years, one van, no regrets.', 'no regrets'],
    ['Tokyo Side Streets', 'The Tokyo the guidebooks miss.', 'guidebooks miss'],
    ['Solo & Safe', 'Travel tips for women going alone.', 'going alone'],
    [
      'Mountain Mornings',
      'Treks in the Himalaya, planned for you.',
      'planned for you',
    ],
    ['Little Explorers', 'Travelling with toddlers, honestly.', 'honestly'],
    ['Lisbon Locals', 'Walking tours by people who live here.', 'live here'],
    [
      'Cabin Crew Clara',
      'Layover guides from a flight attendant.',
      'Layover guides',
    ],
    ['Desert Nights', 'Camps and stargazing in Rajasthan.', 'stargazing'],
    ['Rail Romance', 'Slow trains across Europe.', 'Slow trains'],
    ['Dive Log Dan', 'The world’s best dive spots, ranked.', 'ranked'],
    [
      'Weekend Wild',
      'Camping trips within two hours of the city.',
      'two hours',
    ],
    [
      'Nomad Desk',
      'Cities for remote workers, tested for a month.',
      'tested for a month',
    ],
    [
      'Street Eats Atlas',
      'Where locals eat, in thirty cities.',
      'where locals eat',
    ],
    [
      'Safari Notes',
      'Small-group safaris in East Africa.',
      'Small-group safaris',
    ],
    ['Cosy Home Club', 'Small flats, big comfort.', 'big comfort'],
    [
      'Road Trip Riya',
      'Playlists, routes and roadside stops.',
      'roadside stops',
    ],
    [
      'Northern Lights Nina',
      'Chasing auroras in Norway and Iceland.',
      'Chasing auroras',
    ],
  ],
  socials: ['instagram', 'youtube', 'tiktok', 'pinterest'],
  links: [
    { label: 'Latest vlog', detail: 'New every Sunday' },
    { label: 'Free packing list' },
    { label: 'My travel gear' },
    { label: 'Where I stayed', detail: 'Every hotel, rated' },
    { label: 'Travel insurance I use' },
    { label: 'Map of every place I’ve been' },
    { label: 'Work with me', detail: 'Tourism boards and brands' },
    { label: 'Join the newsletter', detail: 'Cheap flights first' },
  ],
  products: [
    {
      title: '7-Day Itinerary Guide',
      detail: 'Day by day, with maps, prices and where to eat.',
    },
    {
      title: 'The Packing System',
      detail: 'A checklist and gear guide for any trip, carry-on only.',
    },
    {
      title: 'City Map Collection',
      detail: 'Twenty saved maps with my favourite spots pinned.',
    },
  ],
  bookings: [
    {
      title: 'Small-group walking tour',
      detail: 'Three hours, eight people, all the stories.',
      duration: '3 hours',
      price: '$30',
    },
    {
      title: 'Trip planning call',
      detail: 'We plan your route, stays and budget together.',
      duration: '45 min',
      price: '$45',
    },
  ],
  memberships: [
    {
      title: 'Travel club',
      price: '$6',
      period: 'a month',
      perks: [
        'Cheap-flight alerts',
        'A new guide every month',
        'Members’ meetups',
      ],
    },
    {
      title: 'Nomad circle',
      price: '$9',
      period: 'a month',
      perks: [
        'City guides for remote work',
        'Monthly live Q&A',
        'Discounts on stays',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'The itinerary was perfect. We didn’t open a guidebook once.',
      name: 'Laura',
      detail: '7-Day Guide',
    },
    {
      quote: 'The best tour we did in all of Portugal.',
      name: 'Ken and Mia',
      detail: 'Walking tour',
    },
    {
      quote: 'Packed carry-on for three weeks thanks to the list.',
      name: 'Ola',
      detail: 'Packing System',
    },
    {
      quote: 'The flight alerts paid for the club ten times over.',
      name: 'Dev',
      detail: 'Member',
    },
  ],
  faqs: [
    {
      question: 'Do the guides work offline?',
      answer: 'Yes, they’re PDFs and saved maps.',
    },
    {
      question: 'How big are the tour groups?',
      answer: 'Eight people at most.',
    },
    {
      question: 'Can I change my tour date?',
      answer: 'Yes, up to 48 hours before, at no cost.',
    },
    {
      question: 'Are prices up to date?',
      answer: 'I update every guide twice a year.',
    },
  ],
  quotes: [
    {
      quote: 'Go slowly. The best places don’t have signs.',
      name: 'Lesson from year one',
      detail: 'On the road',
    },
    {
      quote: 'Collect moments, not things.',
      name: 'A note in my passport',
      detail: 'Since 2015',
    },
  ],
  about: [
    'I travel **slowly and write it all down**.\n\n- Day-by-day guides\n- Honest stays and prices\n- A new vlog every Sunday\n\nStart with the free packing list.',
    'Forty countries, one backpack. I share **the routes, the stays and the mistakes** so your trip goes smoother than mine did.',
  ],
  headings: [
    { title: 'Plan your trip', detail: 'Guides, maps and gear.' },
    { title: 'Where I’ve been', detail: 'Pictures from the road.' },
  ],
  videos: [
    'Two days in Lisbon on a budget',
    'What I pack for a month',
    'Sunrise trek, no cuts',
  ],
  place: {
    place: 'Where tours start',
    address: 'Praça do Comércio\nLisbon',
    lat: 38.7075,
    lng: -9.1364,
  },
  message: 'Planning a trip? Ask me anything.',
  pictures: ['travel-1', 'travel-2', 'travel-3', 'travel-4'],
};
