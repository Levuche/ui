import type { CategoryContent } from './types';

/*
 * Made-up creators and their words for five of the example categories. No
 * name here is anyone's real page; links go to example.com.
 */

export const FOOD: CategoryContent = {
  id: 'food',
  title: 'Food and cooking',
  people: 'food creators, home cooks and bakers',
  summary: 'Recipe packs, cooking classes and supper clubs.',
  intro:
    'Pages for recipe writers, bakers and home cooks: sell a recipe pack, fill a cooking class, run a supper club or simply send people to the newest video. Warm colours and big pictures make food look as good as it tastes.',
  recipes: ['shop', 'story', 'club', 'video', 'local', 'hub', 'book'],
  themes: [
    'saffron',
    'terracotta',
    'matcha',
    'sand',
    'sunset',
    'ink-paper',
    'mint',
  ],
  brands: [
    [
      'Tamarind Table',
      'South Indian home cooking for busy weeknights.',
      'busy weeknights',
    ],
    [
      'Crumb Theory',
      'Sourdough that rises, explained without the jargon.',
      'without the jargon',
    ],
    [
      'The Lentil Diaries',
      'One pot, ten minutes of washing up, a week of lunches.',
      'a week of lunches',
    ],
    [
      'Mama Ngozi Cooks',
      'West African classics from my mother’s kitchen.',
      'my mother’s kitchen',
    ],
    [
      'Little Bao House',
      'Steamed buns, dumplings and the joy of folding.',
      'the joy of folding',
    ],
    [
      'Saltbush Kitchen',
      'Seasonal plates from a tiny coastal garden.',
      'tiny coastal garden',
    ],
    [
      'Pasta Nonna Rita',
      'Hand-rolled pasta, the way my nonna taught me.',
      'Hand-rolled pasta',
    ],
    [
      'Green Thali Club',
      'Plant-based thalis you can make on a Sunday.',
      'on a Sunday',
    ],
    [
      'Batch & Bowl',
      'Meal prep that doesn’t taste like meal prep.',
      'doesn’t taste',
    ],
    [
      'Smoke & Ember BBQ',
      'Low and slow, from my backyard to yours.',
      'Low and slow',
    ],
    [
      'Kimchi Corner',
      'Ferments for beginners, one jar at a time.',
      'one jar at a time',
    ],
    [
      'Sugar & Saffron',
      'Indian sweets for every festival of the year.',
      'every festival',
    ],
    [
      'The Sunday Roast Co.',
      'Big family lunches without the stress.',
      'without the stress',
    ],
    [
      'Taco Tuesday Tom',
      'Tortillas from scratch and salsas that bite.',
      'salsas that bite',
    ],
    ['Chai & Crumble', 'Bakes to go with your afternoon cup.', 'afternoon cup'],
    [
      'Dal Diaries',
      'Twenty dals, twenty regions, one pot each.',
      'one pot each',
    ],
    ['Mezze Mornings', 'Levantine breakfasts to share slowly.', 'share slowly'],
    [
      'Rice Bowl Republic',
      'Bowls that come together in fifteen minutes.',
      'fifteen minutes',
    ],
    [
      'Lazy Gourmet Lou',
      'Fancy-looking food with five ingredients.',
      'five ingredients',
    ],
    [
      'Pickle Patch',
      'Small-batch pickles and the stories behind them.',
      'Small-batch pickles',
    ],
  ],
  socials: ['instagram', 'youtube', 'tiktok', 'pinterest'],
  links: [
    { label: 'This week’s recipe', detail: 'New every Friday' },
    { label: 'My cookbook', detail: '60 recipes, out now' },
    { label: 'Kitchen tools I use', detail: 'The short list' },
    { label: 'Free 7-day meal plan' },
    { label: 'Cook-along on YouTube', detail: 'Sundays, 11 am' },
    { label: 'Join the newsletter', detail: '12,000 readers' },
    { label: 'Spice blends shop' },
    { label: 'Work with me', detail: 'Brands and events' },
  ],
  products: [
    {
      title: 'The Weeknight Pack',
      detail: '40 dinners in 30 minutes, with shopping lists for each week.',
    },
    {
      title: 'Bread for Beginners',
      detail: 'A video course and a 50-page guide to your first great loaf.',
    },
    {
      title: 'Festival Sweets eBook',
      detail: 'Twenty family recipes, tested in my own kitchen.',
    },
  ],
  bookings: [
    {
      title: 'Private cooking class',
      detail: 'Two hours on a cuisine you choose, online or in your kitchen.',
      duration: '2 hours',
      price: '$60',
    },
    {
      title: 'Menu planning call',
      detail: 'We plan a dinner party menu together, with a timeline.',
      duration: '45 min',
      price: '$35',
    },
  ],
  memberships: [
    {
      title: 'Supper Club',
      price: '$7',
      period: 'a month',
      perks: [
        'A members-only recipe every week',
        'Monthly live cook-along',
        'Ask me anything in the chat',
      ],
    },
    {
      title: 'Bakers’ Circle',
      price: '$9',
      period: 'a month',
      perks: [
        'A new bake every Friday',
        'Video walk-throughs',
        'Troubleshooting help',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'I finally cook during the week instead of ordering in.',
      name: 'Priya',
      detail: 'Weeknight Pack',
    },
    {
      quote: 'My first loaf came out better than the bakery’s.',
      name: 'Daniel',
      detail: 'Bread for Beginners',
    },
    {
      quote: 'The class was the most fun I’ve had in a kitchen.',
      name: 'Aiko',
      detail: 'Private class',
    },
    {
      quote: 'Every recipe works the first time. Every single one.',
      name: 'Marcus',
      detail: 'Supper Club member',
    },
  ],
  faqs: [
    {
      question: 'Do I need special equipment?',
      answer: 'No. A pot, a pan and a sharp knife cover nearly everything.',
    },
    {
      question: 'Are the recipes vegetarian?',
      answer: 'Most are, and each one says so at the top.',
    },
    {
      question: 'How do I get the pack after buying?',
      answer: 'You get a download link by email straight away.',
    },
    {
      question: 'Can I cancel the club?',
      answer: 'Yes, any time, in one tap.',
    },
  ],
  quotes: [
    {
      quote: 'Cook what you love, and share it while it’s warm.',
      name: 'My grandmother',
      detail: 'Who taught me everything',
    },
    {
      quote: 'Good food is mostly patience and salt.',
      name: 'A note on my fridge',
      detail: 'Since 2016',
    },
  ],
  about: [
    'I write **simple recipes for busy weeks**.\n\n- One-pan dinners\n- Bakes without a mixer\n- Lunches that travel\n\nNew here? Start with *this week’s recipe*.',
    'Cooking was how my family said **I love you**. I share those recipes here, tested twice and written so anyone can make them.',
  ],
  headings: [
    {
      title: 'Start cooking',
      detail: 'The recipes and packs people love most.',
    },
    { title: 'From my kitchen', detail: 'Everything I cooked this month.' },
  ],
  videos: [
    'How I fold dumplings',
    'The 10-minute dal',
    'Shaping a sourdough loaf',
  ],
  place: {
    place: 'The test kitchen',
    address: '12 Market Street\nBengaluru',
    lat: 12.9716,
    lng: 77.5946,
  },
  message: 'Questions about a recipe? Send me a message.',
  pictures: ['food-1', 'food-2', 'food-3', 'food-4'],
};

export const FITNESS: CategoryContent = {
  id: 'fitness',
  title: 'Fitness and wellness',
  people: 'personal trainers, yoga teachers and wellness coaches',
  summary: 'Training plans, classes and coaching clients.',
  intro:
    'Pages for trainers, yoga and pilates teachers and wellness coaches: book a session, sell a training plan, run a membership or point people to your classes. Clear buttons and calm colours keep the next step obvious.',
  recipes: ['book', 'club', 'video', 'shop', 'hub'],
  themes: [
    'mint',
    'forest-night',
    'harbour',
    'coral-pop',
    'lavender',
    'highlighter',
    'deep-sky',
  ],
  brands: [
    [
      'Strong at Home',
      'Strength training with a mat and two dumbbells.',
      'two dumbbells',
    ],
    ['Breathe with Kai', 'Yoga for stiff backs and busy minds.', 'busy minds'],
    [
      'Run Club Ravi',
      'From your first 5k to your first half marathon.',
      'first half marathon',
    ],
    [
      'Pilates by Inès',
      'Slow, strong, low-impact. Every body welcome.',
      'Every body welcome',
    ],
    ['Mobility Lab', 'Ten minutes a day to move without pain.', 'without pain'],
    ['The Kettlebell Co.', 'One bell, endless workouts.', 'endless workouts'],
    [
      'Calm Body Collective',
      'Gentle movement and breathwork for stress.',
      'breathwork',
    ],
    [
      'Lift with Lena',
      'Coaching for women new to the weights room.',
      'new to the weights room',
    ],
    [
      'Desk Body Fix',
      'Undo eight hours of sitting in fifteen minutes.',
      'fifteen minutes',
    ],
    [
      'Boxfit Bharat',
      'Boxing workouts that burn and build confidence.',
      'build confidence',
    ],
    [
      'Sunrise Flow',
      'Morning yoga to start the day clear-headed.',
      'clear-headed',
    ],
    [
      'Climb Stronger',
      'Training plans for bouldering and sport climbing.',
      'bouldering',
    ],
    [
      'Postnatal Strong',
      'Safe strength for the year after birth.',
      'Safe strength',
    ],
    [
      'Nourish & Move',
      'Food and movement habits that stick.',
      'habits that stick',
    ],
    [
      'Swim Smooth Sara',
      'Calm, efficient swimming for grown-ups.',
      'for grown-ups',
    ],
    [
      'The 6 AM Crew',
      'Short, hard, early workouts with friends.',
      'with friends',
    ],
    [
      'Senior Strength',
      'Balance and strength for your sixties and beyond.',
      'sixties and beyond',
    ],
    ['Hike Ready', 'Get fit for your next big trail.', 'next big trail'],
    ['Dance Cardio Dee', 'Workouts that feel like a night out.', 'a night out'],
    [
      'Stillpoint Meditation',
      'Ten quiet minutes, every day.',
      'Ten quiet minutes',
    ],
  ],
  socials: ['instagram', 'youtube', 'tiktok', 'spotify'],
  links: [
    { label: 'Free 4-week starter plan', detail: 'No gym needed' },
    { label: 'Class timetable', detail: 'Updated weekly' },
    { label: 'My workout playlist' },
    { label: 'The gear I actually use' },
    { label: 'Free 10-minute flow', detail: 'On YouTube' },
    { label: 'Corporate wellness sessions' },
    { label: 'Join the newsletter', detail: 'One tip a week' },
    { label: 'Studio address and parking' },
  ],
  products: [
    {
      title: '12-Week Strength Plan',
      detail: 'Three workouts a week with videos and a progress tracker.',
    },
    {
      title: 'Morning Mobility Course',
      detail: 'Fourteen short follow-along videos for stiff mornings.',
    },
    {
      title: 'Couch to 10k Guide',
      detail: 'A plan, a playlist and the gear list I wish I had.',
    },
  ],
  bookings: [
    {
      title: '1:1 coaching session',
      detail: 'We check your form, set goals and plan your next month.',
      duration: '60 min',
      price: '$45',
    },
    {
      title: 'Free intro call',
      detail: 'Tell me where you are and where you want to be.',
      duration: '15 min',
      price: 'Free',
    },
  ],
  memberships: [
    {
      title: 'Online studio',
      price: '$15',
      period: 'a month',
      perks: [
        'Five live classes a week',
        'All replays, any time',
        'A community that shows up',
      ],
    },
    {
      title: 'Coaching club',
      price: '$29',
      period: 'a month',
      perks: [
        'A plan written for you',
        'Weekly check-ins',
        'Message me any day',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'I deadlifted my bodyweight for the first time at 41.',
      name: 'Sunita',
      detail: '12-week plan',
    },
    {
      quote: 'My back pain is gone. I didn’t think that was possible.',
      name: 'Tom',
      detail: 'Mobility course',
    },
    {
      quote: 'The classes are the best part of my week.',
      name: 'Grace',
      detail: 'Online studio',
    },
    {
      quote: 'Clear, kind and never boring.',
      name: 'Ahmed',
      detail: '1:1 coaching',
    },
  ],
  faqs: [
    {
      question: 'I’m a complete beginner. Is this for me?',
      answer: 'Yes. Every workout has an easier version, and we start slow.',
    },
    {
      question: 'Do I need equipment?',
      answer: 'A mat is enough to start. I’ll tell you if a plan needs more.',
    },
    {
      question: 'Can I join from another time zone?',
      answer:
        'Yes. Every class is recorded and the replay is up within the hour.',
    },
    {
      question: 'How do I cancel?',
      answer: 'In one tap, any time, with no fee.',
    },
  ],
  quotes: [
    {
      quote: 'Strong is a feeling before it’s a number.',
      name: 'What I tell every client',
      detail: 'Day one',
    },
    {
      quote: 'Move a little, every day. That’s the whole secret.',
      name: 'My first coach',
      detail: '2012',
    },
  ],
  about: [
    'I help people **get strong without a gym**.\n\n- Short workouts that fit a lunch break\n- Plans that grow with you\n- Form checks on video\n\nNew here? Start with the free plan.',
    'Fifteen years of coaching taught me one thing: **the best plan is the one you keep**. Mine are short, kind and built around your week.',
  ],
  headings: [
    { title: 'Train with me', detail: 'Plans, classes and coaching.' },
    { title: 'Start here', detail: 'Free workouts to try first.' },
  ],
  videos: [
    'A 10-minute morning flow',
    'Squat form in three cues',
    'Full-body dumbbell workout',
  ],
  place: {
    place: 'The studio',
    address: '48 Harbour Road\nLisbon',
    lat: 38.7223,
    lng: -9.1393,
  },
  message:
    'Not sure where to start? Message me and I’ll point you the right way.',
  pictures: ['fitness-1', 'fitness-2', 'fitness-3', 'fitness-4'],
};

export const MUSIC: CategoryContent = {
  id: 'music',
  title: 'Music and DJs',
  people: 'musicians, DJs, producers and bands',
  summary: 'New releases, tour dates, merch and fan clubs.',
  intro:
    'Pages for musicians, DJs and producers: put the new single first, sell tickets and merch, grow a fan club and send every streaming platform the plays. Dark, glowing themes let the artwork shine.',
  recipes: ['video', 'hub', 'club', 'story', 'portfolio'],
  themes: [
    'aurora',
    'neon-night',
    'deep-sky',
    'noir-gold',
    'coral-pop',
    'terminal',
    'highlighter',
  ],
  brands: [
    ['Velvet Static', 'Dream pop from a bedroom in Pune.', 'Dream pop'],
    [
      'DJ Monsoon',
      'Deep house for long nights and early mornings.',
      'Deep house',
    ],
    [
      'The Paper Lanterns',
      'Folk songs about leaving and coming home.',
      'coming home',
    ],
    ['Nova Rae', 'Soul singer, songwriter, night owl.', 'night owl'],
    [
      'Low Tide Collective',
      'Lo-fi beats to study and drift to.',
      'study and drift',
    ],
    ['Kofi Strings', 'Highlife guitar with a modern groove.', 'modern groove'],
    [
      'Midnight Matinee',
      'Synthwave for driving with the windows down.',
      'windows down',
    ],
    ['Sitar & Sub', 'Classical ragas meet bass music.', 'meet bass music'],
    [
      'Juniper Hollow',
      'Indie folk duo, two voices and one banjo.',
      'one banjo',
    ],
    [
      'MC Kestrel',
      'Bars about home, hustle and hope.',
      'home, hustle and hope',
    ],
    ['Glasshouse Choir', 'Twelve voices, no instruments.', 'no instruments'],
    [
      'Polar Echo',
      'Ambient soundscapes recorded outdoors.',
      'recorded outdoors',
    ],
    [
      'Brass Republic',
      'A street band that plays every wedding.',
      'every wedding',
    ],
    ['Luna Vega', 'Latin pop with a heart full of summer.', 'full of summer'],
    ['The Basement Tapes', 'Garage rock, loud on purpose.', 'loud on purpose'],
    ['Aria Piano Studio', 'Film scores and piano covers.', 'piano covers'],
    ['Drift Theory', 'Producer duo making melodic techno.', 'melodic techno'],
    ['Saffron Skies', 'Bollywood covers with a jazz twist.', 'jazz twist'],
    ['One Take Sessions', 'Live music recorded in one take.', 'one take'],
    ['Wildflower Ivy', 'Country songs for city kids.', 'city kids'],
  ],
  socials: ['spotify', 'youtube', 'instagram', 'soundcloud'],
  links: [
    { label: 'New single: listen everywhere', detail: 'Out Friday' },
    { label: 'Tour dates and tickets', detail: '14 cities' },
    { label: 'Merch store' },
    { label: 'Music video', detail: '1M views' },
    { label: 'Book me for your event' },
    { label: 'Join the mailing list', detail: 'Hear it first' },
    { label: 'Press kit' },
    { label: 'Sample pack for producers' },
  ],
  products: [
    {
      title: 'New album: Night Swimming',
      detail: 'Eleven songs, out now. Listen on every platform.',
    },
    {
      title: 'Signed vinyl, limited run',
      detail: '300 copies, numbered and signed by hand.',
    },
    {
      title: 'Producer sample pack',
      detail: '120 drums, loops and textures from the record.',
    },
  ],
  bookings: [
    {
      title: 'Book a DJ set',
      detail: 'Weddings, launches and late nights. Tell me the date.',
      duration: '3 hours',
      price: 'From $400',
    },
    {
      title: 'Songwriting session',
      detail: 'We write a song together, online or in the studio.',
      duration: '90 min',
      price: '$70',
    },
  ],
  memberships: [
    {
      title: 'Inner circle',
      price: '$5',
      period: 'a month',
      perks: [
        'Demos before anyone else',
        'Monthly live session',
        'Your name in the album notes',
      ],
    },
    {
      title: 'Backstage club',
      price: '$10',
      period: 'a month',
      perks: ['Presale tickets', 'Members-only merch', 'A thank-you video'],
    },
  ],
  testimonials: [
    {
      quote: 'They turned our wedding into a festival.',
      name: 'Anika and Joe',
      detail: 'Wedding set',
    },
    {
      quote: 'The best live show I’ve seen this year.',
      name: 'Ravi',
      detail: 'Mumbai, March',
    },
    {
      quote: 'The sample pack is all over my new EP.',
      name: 'Lior',
      detail: 'Producer',
    },
    {
      quote: 'Being in the inner circle feels like being in the band.',
      name: 'Maya',
      detail: 'Member since day one',
    },
  ],
  faqs: [
    {
      question: 'Do you play private events?',
      answer: 'Yes, weddings and launches. Send the date and the city.',
    },
    {
      question: 'When does the vinyl ship?',
      answer: 'Within two weeks, with tracking to your door.',
    },
    {
      question: 'Can I use the samples in my songs?',
      answer: 'Yes, royalty-free, in anything you release.',
    },
    {
      question: 'How do I get presale tickets?',
      answer: 'Join the club. Presale codes go to members first.',
    },
  ],
  quotes: [
    {
      quote: 'Every song starts as a voice note at 3 am.',
      name: 'From the liner notes',
      detail: 'Night Swimming',
    },
    {
      quote: 'Play it loud, then play it again.',
      name: 'Our sound engineer',
      detail: 'Every session',
    },
  ],
  about: [
    'We make **songs for long drives** and late kitchens.\n\n- New single out Friday\n- Touring all spring\n- Merch restocked\n\nListen first, then come say hi at a show.',
    'Music has been **the one thing I never stopped doing**. Here is everything I’ve made, and where to hear it live.',
  ],
  headings: [
    { title: 'Listen', detail: 'The new single and everything before it.' },
    { title: 'On tour', detail: 'Come see us live.' },
  ],
  videos: [
    'Night Swimming (official video)',
    'Live from the rooftop',
    'Studio session: making the drop',
  ],
  message: 'Booking a show? Send a message with the date and city.',
  pictures: ['music-1', 'music-2', 'music-3', 'music-4'],
};

export const ART: CategoryContent = {
  id: 'art',
  title: 'Photography and art',
  people: 'photographers, illustrators and artists',
  summary: 'Portfolios, prints, commissions and shoots.',
  intro:
    'Pages for photographers, illustrators, painters and designers: show your best work big, sell prints, take commissions and book shoots. Quiet themes keep the attention on the pictures.',
  recipes: ['portfolio', 'book', 'shop', 'story', 'hub'],
  themes: [
    'gallery-white',
    'ink-paper',
    'noir-gold',
    'sand',
    'lavender',
    'highlighter',
    'deep-sky',
  ],
  brands: [
    [
      'Ochre & Ink',
      'Botanical illustration and hand-lettered prints.',
      'hand-lettered prints',
    ],
    [
      'Lens of Lagos',
      'Street portraits from a city that never sits still.',
      'never sits still',
    ],
    [
      'Studio Hana',
      'Watercolour animals for nurseries and notebooks.',
      'Watercolour animals',
    ],
    ['North Light Photo', 'Weddings photographed like films.', 'like films'],
    ['Pixel Orchard', 'Pixel art, game assets and tiny worlds.', 'tiny worlds'],
    ['The Clay Room', 'Hand-thrown ceramics, one at a time.', 'one at a time'],
    [
      'Mira Sketches',
      'Urban sketching from a different city each month.',
      'different city',
    ],
    [
      'Wild Frame',
      'Wildlife photography from the Western Ghats.',
      'Western Ghats',
    ],
    [
      'Paper Moon Prints',
      'Risograph prints in small, bright editions.',
      'small, bright editions',
    ],
    [
      'Kavi Tattoo Art',
      'Fine-line tattoos and flash designs.',
      'Fine-line tattoos',
    ],
    [
      'Golden Hour Studio',
      'Family portraits in the last light of the day.',
      'last light',
    ],
    [
      'Inkwell Comics',
      'A weekly comic about two cats and a landlord.',
      'two cats',
    ],
    ['Frame by Femi', 'Product photography for small brands.', 'small brands'],
    ['Mural Mehta', 'Murals for cafés, schools and offices.', 'cafés, schools'],
    [
      'Analog Hearts',
      'Film photography, developed by hand.',
      'developed by hand',
    ],
    ['Thread & Hoop', 'Embroidery patterns and kits.', 'patterns and kits'],
    [
      'Bold Type Studio',
      'Logos and lettering for indie brands.',
      'indie brands',
    ],
    ['Aerial Atlas', 'Drone photography of coastlines.', 'coastlines'],
    ['Charcoal Nights', 'Portrait drawings on commission.', 'on commission'],
    ['Glaze & Gather', 'Pottery classes and a little shop.', 'Pottery classes'],
  ],
  socials: ['instagram', 'pinterest', 'website', 'email'],
  links: [
    { label: 'Print shop', detail: 'Signed and numbered' },
    { label: 'Commission a piece', detail: 'Two spots this month' },
    { label: 'Full portfolio' },
    { label: 'Behind the scenes', detail: 'On YouTube' },
    { label: 'Workshops and classes' },
    { label: 'Licensing and press' },
    { label: 'Studio newsletter', detail: 'Monthly' },
    { label: 'Gear and brushes I use' },
  ],
  products: [
    {
      title: 'Spring print collection',
      detail: 'Twelve giclée prints on cotton paper, signed by hand.',
    },
    {
      title: 'Preset pack: Golden Hour',
      detail: 'Fifteen editing presets for warm, soft light.',
    },
    {
      title: 'Brush set for Procreate',
      detail: 'Forty textured brushes I use every day.',
    },
  ],
  bookings: [
    {
      title: 'Portrait session',
      detail: 'An hour outdoors, with twenty edited photos.',
      duration: '60 min',
      price: '$180',
    },
    {
      title: 'Commission consultation',
      detail: 'We talk about your idea, size and timeline.',
      duration: '20 min',
      price: 'Free',
    },
  ],
  memberships: [
    {
      title: 'Studio patrons',
      price: '$8',
      period: 'a month',
      perks: [
        'A small print every quarter',
        'Process videos',
        'First pick of new work',
      ],
    },
    {
      title: 'Sketch club',
      price: '$5',
      period: 'a month',
      perks: [
        'A drawing prompt every week',
        'Monthly live demo',
        'Feedback on your work',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'The print looks even better on our wall than on screen.',
      name: 'Clara',
      detail: 'Print shop',
    },
    {
      quote: 'Our wedding photos made my grandmother cry, in the best way.',
      name: 'Arjun',
      detail: 'Wedding',
    },
    {
      quote: 'The commission was exactly what I imagined, and more.',
      name: 'Sofia',
      detail: 'Commission',
    },
    {
      quote: 'Patient, talented and a joy to work with.',
      name: 'Leo',
      detail: 'Product shoot',
    },
  ],
  faqs: [
    {
      question: 'Do you ship prints abroad?',
      answer: 'Yes, flat in a sturdy box, with tracking.',
    },
    {
      question: 'How long does a commission take?',
      answer:
        'Usually three to four weeks, and I share progress along the way.',
    },
    {
      question: 'Can I use the photos commercially?',
      answer: 'Personal use is included. Ask me about a licence for more.',
    },
    {
      question: 'Do you travel for shoots?',
      answer: 'Yes, travel costs are added to the quote.',
    },
  ],
  quotes: [
    {
      quote: 'I draw what I want to remember.',
      name: 'On my studio wall',
      detail: 'Since art school',
    },
    {
      quote: 'Light is the whole story. The rest is waiting.',
      name: 'My mentor',
      detail: 'First assignment',
    },
  ],
  about: [
    'I make **small things with a lot of care**.\n\n- Prints in limited runs\n- Commissions twice a month\n- Workshops in spring\n\nStart with the print shop.',
    'I’ve been drawing since I could hold a pencil. Now I make **prints, commissions and classes** from a small studio by the river.',
  ],
  headings: [
    { title: 'Selected work', detail: 'A few favourites from this year.' },
    { title: 'Prints and commissions', detail: 'Take a piece home.' },
  ],
  videos: [
    'Painting a fern, start to finish',
    'A day on a wedding shoot',
    'How I make a risograph print',
  ],
  place: {
    place: 'The studio',
    address: '7 Canal Lane\nAmsterdam',
    lat: 52.3676,
    lng: 4.9041,
  },
  message: 'Have an idea for a commission? Tell me about it.',
  pictures: ['art-1', 'art-2', 'art-3', 'art-4'],
};

export const BEAUTY: CategoryContent = {
  id: 'beauty',
  title: 'Beauty and fashion',
  people: 'makeup artists, stylists, nail artists and fashion creators',
  summary: 'Bookings, favourite products, lookbooks and shops.',
  intro:
    'Pages for makeup artists, hair and nail artists, stylists and fashion creators: take bookings, share the products you love, show a lookbook and sell your own line. Elegant serifs and soft glows make it feel like a boutique.',
  recipes: ['shop', 'book', 'portfolio', 'video', 'hub'],
  themes: [
    'rose-wine',
    'noir-gold',
    'bubblegum',
    'lavender',
    'sunset',
    'gallery-white',
    'aurora',
  ],
  brands: [
    [
      'Glow by Zara',
      'Soft glam makeup for brides and big nights.',
      'Soft glam',
    ],
    ['Nail Theory', 'Hand-painted nail art in a tiny studio.', 'Hand-painted'],
    ['Curl Club', 'Care routines for curly and coily hair.', 'curly and coily'],
    [
      'Thrift & Tailor',
      'Second-hand outfits, styled three ways.',
      'styled three ways',
    ],
    [
      'Saree Stories',
      'Draping tutorials and handloom finds.',
      'handloom finds',
    ],
    [
      'Skin Notes',
      'Simple skincare, explained by ingredients.',
      'explained by ingredients',
    ],
    [
      'Brow Bar Bella',
      'Brows shaped to your face, not a trend.',
      'not a trend',
    ],
    [
      'The Capsule Edit',
      'Thirty pieces, a hundred outfits.',
      'a hundred outfits',
    ],
    [
      'Melanin Makeup',
      'Shades and tutorials for deeper skin tones.',
      'deeper skin tones',
    ],
    ['Lash & Linen', 'Lash lifts and a slow beauty ritual.', 'slow beauty'],
    ['Streetwear Sunny', 'Sneaker drops and fit checks.', 'fit checks'],
    [
      'Vintage Vera',
      'Sixties dresses, restored and resold.',
      'restored and resold',
    ],
    [
      'Bridal by Noor',
      'Bridal hair and makeup that lasts all night.',
      'lasts all night',
    ],
    ['Barber Bros', 'Fades, beards and hot-towel shaves.', 'hot-towel shaves'],
    [
      'Petal Perfumery',
      'Small-batch perfumes made from flowers.',
      'Small-batch perfumes',
    ],
    [
      'Color Me Kira',
      'Colour analysis to find your best shades.',
      'your best shades',
    ],
    ['Knit Wit', 'Knitwear patterns for modern wardrobes.', 'modern wardrobes'],
    [
      'Gold Thread Jewels',
      'Handmade jewellery in recycled gold.',
      'recycled gold',
    ],
    ['Plus Style Priya', 'Size-inclusive style with zero rules.', 'zero rules'],
    [
      'Henna by Hira',
      'Mehndi for weddings, Eid and every party.',
      'every party',
    ],
  ],
  socials: ['instagram', 'tiktok', 'youtube', 'pinterest'],
  links: [
    { label: 'Book an appointment', detail: 'Next opening Thursday' },
    { label: 'Products I swear by' },
    { label: 'This week’s lookbook' },
    { label: 'Shop my outfits', detail: 'Links to everything' },
    { label: 'Bridal enquiries' },
    { label: 'Tutorials on YouTube' },
    { label: 'Gift cards' },
    { label: 'Brand partnerships' },
  ],
  products: [
    {
      title: 'The Everyday Glam Guide',
      detail: 'A ten-minute routine with every product and shade.',
    },
    {
      title: 'Capsule Wardrobe Planner',
      detail: 'A workbook to build thirty pieces that all go together.',
    },
    {
      title: 'Skincare Starter Kit',
      detail: 'Three steps, morning and night, picked for your skin type.',
    },
  ],
  bookings: [
    {
      title: 'Bridal trial',
      detail: 'We try your wedding look and fine-tune every detail.',
      duration: '2 hours',
      price: '$120',
    },
    {
      title: 'Style consultation',
      detail: 'We go through your wardrobe and plan what to keep.',
      duration: '60 min',
      price: '$55',
    },
  ],
  memberships: [
    {
      title: 'Beauty club',
      price: '$6',
      period: 'a month',
      perks: [
        'A new tutorial every week',
        'Members-only discounts',
        'Monthly live Q&A',
      ],
    },
    {
      title: 'Style circle',
      price: '$9',
      period: 'a month',
      perks: [
        'A seasonal lookbook',
        'Outfit feedback',
        'Early access to drops',
      ],
    },
  ],
  testimonials: [
    {
      quote: 'My makeup lasted from the ceremony to the last dance.',
      name: 'Fatima',
      detail: 'Bride',
    },
    {
      quote: 'I finally know what to wear in the morning.',
      name: 'Jess',
      detail: 'Capsule planner',
    },
    {
      quote: 'The nail art gets compliments every single day.',
      name: 'Rin',
      detail: 'Studio client',
    },
    {
      quote: 'Kind, precise and so, so talented.',
      name: 'Amara',
      detail: 'Style consultation',
    },
  ],
  faqs: [
    {
      question: 'Do you travel for weddings?',
      answer: 'Yes, within 100 km, and further with travel costs added.',
    },
    {
      question: 'Which brands do you use?',
      answer: 'They’re all on my products page, with the shades.',
    },
    {
      question: 'Can I reschedule?',
      answer: 'Yes, up to 48 hours before, at no cost.',
    },
    {
      question: 'Are the products cruelty-free?',
      answer: 'Everything I recommend is, and the page says so.',
    },
  ],
  quotes: [
    {
      quote: 'Beauty is feeling like yourself, only louder.',
      name: 'What I tell every client',
      detail: 'In the chair',
    },
    {
      quote: 'Buy less, choose well, make it last.',
      name: 'My style rule',
      detail: 'Always',
    },
  ],
  about: [
    'I make people **feel like themselves, only more**.\n\n- Bridal and events\n- Lessons for everyday makeup\n- Products I actually use\n\nBookings open every Monday.',
    'Fashion should be **fun, kind to the planet and kind to you**. Here are my looks, my favourite finds and how to book me.',
  ],
  headings: [
    { title: 'Book me', detail: 'Appointments and events.' },
    { title: 'My favourites', detail: 'What I use and wear right now.' },
  ],
  videos: [
    'A 10-minute everyday look',
    'Five ways to style one blazer',
    'Bridal makeup, start to finish',
  ],
  place: {
    place: 'The salon',
    address: '21 Rose Street\nLondon',
    lat: 51.5072,
    lng: -0.1276,
  },
  message: 'Questions before you book? Message me.',
  pictures: ['beauty-1', 'beauty-2', 'beauty-3', 'beauty-4'],
};
