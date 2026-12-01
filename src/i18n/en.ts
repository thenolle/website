import type { Messages } from './types.ts'

export const en: Messages = {
  meta: {
    title: 'Nolly — software, tools and technical projects',
    description: 'Nolly builds software from first idea to production: full-stack web, developer tools, game systems and the infrastructure underneath. Also leads technical projects.',
    imageAlt: 'Nolly, rendered in ASCII',
    cardLines: ['I BUILD SOFTWARE', 'THAT HOLDS UP'],
  },
  a11y: { skipToContent: 'Skip to content', language: 'Language', sections: 'Sections', menu: 'Menu' },
  nav: { about: 'About', stack: 'Stack', journey: 'Journey', method: 'Method', projects: 'Projects', stats: 'Stats', contact: 'Contact' },
  hero: {
    eyebrow: "Hi, I'm Nolly.",
    before: 'I build software that',
    accent: 'holds up',
    after: ', and keep the people building it pointed the same way.',
    primary: 'See the projects',
    secondary: 'Get in touch',
    artLabel: 'A 3D television drawn in ASCII. Drag to rotate it in any direction. Arrow keys rotate, Enter changes channel, Home resets.',
    hint: 'drag to rotate · tap for the next channel',
    channelWord: 'channel',
    controls: 'Television controls',
    prev: 'Previous channel',
    next: 'Next channel',
    reset: 'reset view',
    free: 'free rotation',
    snap: 'Snap',
    snapLabel: 'Take a picture of the television',
    saved: 'Saved to your device'
  },
    channels: {
    nolly: 'Nolly',
    trans: 'trans',
    nonbinary: 'non-binary',
    agender: 'agender',
    apogender: 'apogender',
    aroace: 'aroace',
    pride: 'pride',
    progress: 'progress pride',
    bi: 'bi',
    pan: 'pan',
    lesbian: 'lesbian',
    mlm: 'gay · MLM',
    genderfluid: 'genderfluid',
    genderqueer: 'genderqueer',
    ace: 'ace',
    aro: 'aro',
    neutrois: 'neutrois',
    bigender: 'bigender',
    demigirl: 'demigirl',
    demiboy: 'demiboy',
    androgyne: 'androgyne',
    omni: 'omnisexual',
    poly: 'polysexual',
    intersex: 'intersex',
    'mc-creeper': 'creeper',
    'mc-surface': 'overworld',
    'mc-diamond': 'diamond ore',
    'mc-portal': 'Nether portal',
    'mc-tnt': 'TNT',
    'mc-hearts': 'health and food',
    'mc-ender': 'Enderman',
    'mc-sword': 'diamond sword',
    'mc-night': 'night',
    'mc-nether': 'Nether',
    'val-crosshair': 'crosshair',
    'val-spike': 'spike',
    'val-ace': 'ace',
    'val-logo': 'logo',
    'val-site': 'site A',
    'val-radar': 'radar',
    'tv-bars': 'test card',
    'tv-nosignal': 'no signal',
    'tv-grid': 'retro grid',
    'tv-rain': 'glyph rain',
    'tv-terminal': 'terminal'
  },
  share: { label: 'Copy the link to', copied: 'Link copied' },
  app: {
    title: 'Stay in the loop',
    intro: 'Get a notification when I publish a new project or note, and install this site as an app. Nothing else, and you can switch it off at any time.',
    enable: 'Notify me',
    disable: 'Turn notifications off',
    install: 'Install the app',
    installed: 'Installed. Open it from your home screen or app list.',
    status: {
      unsupported: 'This browser cannot receive notifications from websites.',
      install: 'On iPhone and iPad, install the site first (Share, then Add to Home Screen), then open it from your home screen to turn notifications on.',
      blocked: 'Notifications are blocked for this site. Allow them in your browser settings to turn them on.',
      off: 'Notifications are off.',
      on: 'Notifications are on. I will only write when something new is published.',
      working: 'One moment…',
      error: 'Something went wrong. Please try again later.'
    }
  },
  projects: {
    title: 'Projects',
    intro: 'My most starred and most recently updated public repositories, pulled live from GitHub.',
    cta: 'Browse on GitHub',
    summary: '{count} public repositories',
    empty: 'GitHub did not answer just now. The full list is on my profile.',
    stars: 'stars',
    forks: 'forks',
    commits: 'commits',
    updated: 'updated',
    lastCommit: 'last commit',
    search: 'Search projects',
    searchPlaceholder: 'Search projects… (press / to focus)',
    sortLabel: 'Sort projects',
    sortBest: 'Best match',
    sortLatest: 'Latest first',
    sortStars: 'Most starred',
    sortCommits: 'Most commits',
    sortName: 'Name',
    languageLabel: 'Filter by language',
    allLanguages: 'All',
    showing: 'Showing {shown} of {total}',
    noResults: 'No project matches. Try another word or clear the filters.',
    latestBadge: 'Latest',
    synced: 'Synced with GitHub'
  },
  stats: {
    title: 'Stats',
    intro: 'My commit rhythm and languages across the repositories above, drawn live from GitHub in ASCII.',
    commits: 'Commits',
    repos: 'Public repos',
    stars: 'Stars',
    forks: 'Forks',
    activity: 'Commits per week',
    range: 'Time range',
    range12: '3 months',
    range26: '6 months',
    range52: 'Year',
    languages: 'Languages',
    languagesHint: 'Click a language to filter the projects.',
    hint: 'Hover, tap or use the arrow keys to read a week.',
    week: 'Week of {date}',
    commitsCount: '{count} commits',
    summary: '{count} commits in the last {weeks} weeks.',
    empty: 'Statistics are not available right now.'
  },
  about: {
    title: 'About',
    paragraphs: [
      "I work across the whole life of an application: design, code, integration, deployment, and the maintenance nobody puts on a slide. TypeScript and Bun are home, and I ship on Linux and Docker.",
      "Outside client work I write Minecraft plugins and mods, game engines, developer tools and the odd microcontroller project. I've also been the person running the plan: scope, priorities, risks, and keeping developers, designers and testers moving together. I trained in IT project management, and I'd rather lead something I could also build."
    ]
  },
  stack: {
    title: 'Stack',
    intro: 'What I reach for, and what I can pick up when a project needs it.',
    groups: [
      { name: 'Languages', items: ['TypeScript', 'JavaScript', 'Kotlin', 'Java', 'PHP', 'C (basics)'] },
      { name: 'Web', items: ['Bun', 'Node.js', 'React', 'Next.js', 'Vite', 'Fastify', 'Express', 'Tailwind CSS', 'REST APIs', 'PostgreSQL', 'Prisma'] },
      { name: 'Systems', items: ['Linux', 'Docker', 'Proxmox', 'CI/CD', 'Networking', 'Logging', 'Monitoring'] },
      { name: 'Games and tools', items: ['Spigot', 'Paper', 'NeoForge', 'PacketEvents', 'Game engines', 'Desktop utilities', 'Terminal apps'] },
      { name: 'Hardware', items: ['Microcontrollers', 'Displays', 'LEDs', 'Sensors'] },
      { name: 'Methods', items: ['Agile', 'Scrum', 'Kanban', 'V-model', 'Waterfall', 'Hybrid'] }
    ]
  },
  journey: {
    title: 'Journey',
    intro: 'Where the work happened. Many clients stay unnamed.',
    entries: [
      {
        period: 'Mar 2026 – now',
        org: 'EPI Studios',
        role: 'Developer, project lead, board member',
        summary: 'An association. I take part in board decisions and in how the group organises its work.',
        points: ['Help coordinate projects and the people on them.', 'Write code and follow actions through.']
      },
      {
        period: 'Sep 2025 – Mar 2026',
        org: 'NovaUniverse',
        role: 'Project lead and lead developer',
        summary: 'A tournament platform for a community of several hundred members, used at events of around 200 participants.',
        points: [
          'Coordinated 10 people: developers, designers and testers.',
          'Set priorities, tracked risks and made the technical calls.',
          'Helped build the Proxmox infrastructure, containerised services and automatic scale-up and scale-down.',
          'Integrated an external API and worked in English with the people involved.'
        ]
      },
      {
        period: '2024 – now',
        org: 'Independent',
        role: 'Full-stack developer',
        summary: 'Around 30 projects, from the first call to delivery.',
        points: [
          'Frontend, backend, APIs and databases.',
          'Taking over existing code: refactoring, bug fixing, performance.',
          'Client conversations, planning, technical trade-offs and documentation.'
        ]
      },
      {
        period: 'Apr 2024 – Mar 2025',
        org: '42',
        role: 'Technical mentor',
        summary: 'Daily help for dozens of software students.',
        points: ['Debugging, problem analysis and sharing good practice.', 'Helped organise events and set up exams.']
      },
      {
        period: 'Sep 2021 – Jul 2023',
        org: 'Work-study placement',
        role: 'Full-stack developer',
        summary: 'Designed and shipped a cemetery management platform, then maintained business applications running in production.',
        points: ['Fixes and new features, from understanding the need to release.', 'Worked with both technical and business teams.']
      }
    ]
  },
  method: {
    title: 'Method',
    intro: 'How I run a project when I am the one holding the plan.',
    items: [
      { title: 'Scope before code', body: 'Turn a vague request into a short list of things that can be built, checked and shipped. Write down what is out, too.' },
      { title: 'Priorities in the open', body: 'One ordered list everyone can see. When something moves up, something moves down, and people know why.' },
      { title: 'Risks early', body: 'Name what could go wrong in week one, then look at it weekly instead of at the deadline.' },
      { title: 'Boring releases', body: 'CI/CD, logs and monitoring, so shipping is routine and failures are visible.' },
      { title: 'Docs that get read', body: 'Short, current, and next to the code.' }
    ]
  },
  contact: {
    title: 'Contact',
    body: "The fastest way to reach me is Discord. You can also leave a message below, I read everything there.",
    discord: 'Message me on Discord',
    github: 'GitHub profile',
    form: {
      name: 'Name (optional)',
      reply: 'How can I reply? (optional)',
      replyHint: 'A Discord username, an email, anything you are happy to share. Without it I cannot answer.',
      message: 'Message',
      send: 'Send message',
      sending: 'Sending…',
      sent: 'Sent. I will reply using the contact you left, when I can.',
      invalid: 'Please write a message of 5 to 2000 characters.',
      language: 'Please keep it respectful. Messages with insults, slurs or threats are not delivered.',
      personal: 'Please do not put personal data such as emails, phone numbers, addresses or card numbers in the message. Use the reply field for your own contact.',
      spam: 'That looks like spam (too many links, promotion or gibberish). Please rewrite it in your own words.',
      blocked: 'Too many rejected messages. Please try again tomorrow, or write to me on Discord.',
      script: 'Sending a message needs JavaScript, which protects this form from spam. Please enable it, or write to me on Discord or GitHub.',
      rate: 'Too many messages just now. Try again later, or use Discord.',
      unavailable: 'The message could not be delivered. Please use Discord instead.',
      privacy: 'Your message goes straight to my Discord. This site does not store it.',
      back: 'Back to the site'
    }
  },
  footer: { built: 'Built with Gambrel, Bun and TypeScript.' }
}