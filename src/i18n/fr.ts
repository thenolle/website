import type { Messages } from './types.ts'

export const fr: Messages = {
  meta: {
    title: 'Nolly — logiciels, outils et projets techniques',
    description: "Nolly conçoit des logiciels de l'idée à la production : web full-stack, outils pour développeurs, systèmes de jeu et infrastructure. Pilote aussi des projets techniques.",
    imageAlt: 'Nolly, rendu en ASCII',
    cardLines: ['JE CONSTRUIS DES', 'LOGICIELS QUI', 'TIENNENT LA ROUTE']
  },
  a11y: { skipToContent: 'Aller au contenu', language: 'Langue', sections: 'Sections', menu: 'Menu' },
  nav: { about: 'À propos', stack: 'Stack', journey: 'Parcours', method: 'Méthode', projects: 'Projets', stats: 'Stats', contact: 'Contact' },
  hero: {
    eyebrow: "Salut, moi c'est Nolly.",
    before: 'Je construis des logiciels qui',
    accent: 'tiennent la route',
    after: ", et j'aide les équipes à avancer dans le même sens.",
    primary: 'Voir les projets',
    secondary: 'Me contacter',
    artLabel:
      'Une télévision 3D dessinée en ASCII. Faites-la tourner dans toutes les directions en la faisant glisser. Les flèches la font tourner, Entrée change de chaîne, Début la remet de face.',
    hint: 'glisser pour tourner · toucher pour changer de chaîne',
    channelWord: 'chaîne',
    controls: 'Commandes de la télévision',
    prev: 'Chaîne précédente',
    next: 'Chaîne suivante',
    reset: 'remettre de face',
    free: 'rotation libre',
    snap: 'Photo',
    snapLabel: 'Prendre la télévision en photo',
    saved: 'Enregistrée sur votre appareil'
  },
    channels: {
    nolly: 'Nolly',
    trans: 'trans',
    nonbinary: 'non-binaire',
    agender: 'agenre',
    apogender: 'apogenre',
    aroace: 'aroace',
    pride: 'pride',
    progress: 'progress pride',
    bi: 'bi',
    pan: 'pan',
    lesbian: 'lesbienne',
    mlm: 'gay · MLM',
    genderfluid: 'genre fluide',
    genderqueer: 'genderqueer',
    ace: 'ace',
    aro: 'aro',
    neutrois: 'neutrois',
    bigender: 'bigenre',
    demigirl: 'demi-fille',
    demiboy: 'demi-garçon',
    androgyne: 'androgyne',
    omni: 'omnisexuel·le',
    poly: 'polysexuel·le',
    intersex: 'intersexe',
    'mc-creeper': 'creeper',
    'mc-surface': 'surface',
    'mc-diamond': 'minerai de diamant',
    'mc-portal': 'portail du Nether',
    'mc-tnt': 'TNT',
    'mc-hearts': 'vie et faim',
    'mc-ender': 'Enderman',
    'mc-sword': 'épée en diamant',
    'mc-night': 'nuit',
    'mc-nether': 'Nether',
    'val-crosshair': 'viseur',
    'val-spike': 'spike',
    'val-ace': 'ace',
    'val-logo': 'logo',
    'val-site': 'site A',
    'val-radar': 'radar',
    'tv-bars': 'mire',
    'tv-nosignal': 'pas de signal',
    'tv-grid': 'grille rétro',
    'tv-rain': 'pluie de glyphes',
    'tv-terminal': 'terminal'
  },
  share: { label: 'Copier le lien vers', copied: 'Lien copié' },
  app: {
    title: 'Rester au courant',
    intro: "Recevez une notification quand je publie un nouveau projet ou une note, et installez ce site comme une application. Rien d'autre, et vous pouvez tout désactiver à tout moment.",
    enable: 'Me prévenir',
    disable: 'Désactiver les notifications',
    install: "Installer l'application",
    installed: "Installée. Ouvrez-la depuis votre écran d'accueil ou la liste des applications.",
    status: {
      unsupported: 'Ce navigateur ne peut pas recevoir de notifications de sites web.',
      install: "Sur iPhone et iPad, installez d'abord le site (Partager, puis Sur l'écran d'accueil), puis ouvrez-le depuis l'écran d'accueil pour activer les notifications.",
      blocked: "Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur pour les activer.",
      off: 'Les notifications sont désactivées.',
      on: "Les notifications sont activées. Je n'écrirai que lorsqu'une nouveauté est publiée.",
      working: 'Un instant…',
      error: "Une erreur s'est produite. Réessayez plus tard."
    }
  },
  projects: {
    title: 'Projets',
    intro: 'Mes dépôts publics les plus étoilés et les plus récemment mis à jour, récupérés en direct depuis GitHub.',
    cta: 'Voir sur GitHub',
    summary: '{count} dépôts publics',
    empty: "GitHub n'a pas répondu à l'instant. La liste complète est sur mon profil.",
    stars: 'étoiles',
    forks: 'forks',
    commits: 'commits',
    updated: 'mis à jour',
    lastCommit: 'dernier commit',
    search: 'Rechercher un projet',
    searchPlaceholder: 'Rechercher… (touche / pour cibler)',
    sortLabel: 'Trier les projets',
    sortBest: 'Pertinence',
    sortLatest: 'Plus récents',
    sortStars: 'Plus étoilés',
    sortCommits: 'Plus de commits',
    sortName: 'Nom',
    languageLabel: 'Filtrer par langage',
    allLanguages: 'Tous',
    showing: '{shown} sur {total}',
    noResults: 'Aucun projet ne correspond. Essayez un autre mot ou effacez les filtres.',
    latestBadge: 'Dernier',
    synced: 'Synchronisé avec GitHub'
  },
  stats: {
    title: 'Stats',
    intro: "Mon rythme de commits et mes langages sur les dépôts ci-dessus, dessinés en direct depuis GitHub en ASCII.",
    commits: 'Commits',
    repos: 'Dépôts publics',
    stars: 'Étoiles',
    forks: 'Forks',
    activity: 'Commits par semaine',
    range: 'Période',
    range12: '3 mois',
    range26: '6 mois',
    range52: 'Année',
    languages: 'Langages',
    languagesHint: 'Cliquez sur un langage pour filtrer les projets.',
    hint: 'Survolez, touchez ou utilisez les flèches pour lire une semaine.',
    week: 'Semaine du {date}',
    commitsCount: '{count} commits',
    summary: '{count} commits sur les {weeks} dernières semaines.',
    empty: 'Les statistiques ne sont pas disponibles pour le moment.'
  },
  about: {
    title: 'À propos',
    paragraphs: [
      "Je travaille sur toute la vie d'une application : conception, code, intégration, déploiement, et la maintenance dont personne ne parle en réunion. TypeScript et Bun sont mon terrain, et je livre sur Linux et Docker.",
      "En dehors des missions, j'écris des plugins et mods Minecraft, des moteurs de jeu, des outils pour développeurs et, de temps en temps, un projet de microcontrôleur. J'ai aussi tenu le plan : cadrage, priorités, risques, et coordination entre développeurs, designers et testeurs. Je me suis formé au management de projet IT, et je préfère piloter ce que je saurais aussi construire."
    ]
  },
  stack: {
    title: 'Stack',
    intro: "Ce que j'utilise au quotidien, et ce que je peux apprendre quand un projet l'exige.",
    groups: [
      { name: 'Langages', items: ['TypeScript', 'JavaScript', 'Kotlin', 'Java', 'PHP', 'C (bases)'] },
      { name: 'Web', items: ['Bun', 'Node.js', 'React', 'Next.js', 'Vite', 'Fastify', 'Express', 'Tailwind CSS', 'API REST', 'PostgreSQL', 'Prisma'] },
      { name: 'Systèmes', items: ['Linux', 'Docker', 'Proxmox', 'CI/CD', 'Réseau', 'Logs', 'Monitoring'] },
      { name: 'Jeux et outils', items: ['Spigot', 'Paper', 'NeoForge', 'PacketEvents', 'Moteurs de jeu', 'Utilitaires desktop', 'Applications terminal'] },
      { name: 'Matériel', items: ['Microcontrôleurs', 'Écrans', 'LED', 'Capteurs'] },
      { name: 'Méthodes', items: ['Agile', 'Scrum', 'Kanban', 'Cycle en V', 'Waterfall', 'Hybride'] }
    ]
  },
  journey: {
    title: 'Parcours',
    intro: 'Là où le travail a eu lieu. Beaucoup de clients restent anonymes.',
    entries: [
      {
        period: "Mars 2026 – aujourd'hui",
        org: 'EPI Studios',
        role: "Développeur, chef de projet, membre du conseil d'administration",
        summary: "Une association. Je participe aux décisions du conseil et à l'organisation du travail collectif.",
        points: ["J'aide à coordonner les projets et les personnes dessus.", "J'écris du code et je suis les actions jusqu'au bout."]
      },
      {
        period: 'Sept. 2025 – mars 2026',
        org: 'NovaUniverse',
        role: 'Chef de projet et développeur référent',
        summary: "Une plateforme de tournois pour une communauté de plusieurs centaines de membres, utilisée lors d'événements d'environ 200 participants.",
        points: [
          'Coordination de 10 personnes : développeurs, designers et testeurs.',
          'Priorités, suivi des risques et arbitrages techniques.',
          "Contribution à l'infrastructure Proxmox, aux services conteneurisés et à l'automatisation du scale-up et du scale-down.",
          "Intégration d'une API externe, échanges en anglais avec les interlocuteurs du projet."
        ]
      },
      {
        period: "2024 – aujourd'hui",
        org: 'Indépendant',
        role: 'Développeur full-stack',
        summary: "Environ 30 projets, du premier échange à la livraison.",
        points: [
          'Frontend, backend, API et bases de données.',
          'Reprise de code existant : refactoring, correction de bugs, performances.',
          'Échanges clients, planification, arbitrages techniques et documentation.'
        ]
      },
      {
        period: 'Avr. 2024 – mars 2025',
        org: '42',
        role: 'Mentor technique',
        summary: "Accompagnement quotidien de dizaines d'étudiants en développement.",
        points: ['Débogage, analyse de problèmes et partage de bonnes pratiques.', "Aide à l'organisation d'événements et à la mise en place d'examens."]
      },
      {
        period: 'Sept. 2021 – juil. 2023',
        org: 'Alternance',
        role: 'Développeur full-stack',
        summary: "Conception et mise en production d'une plateforme de gestion de cimetière, puis maintenance d'applications métier en production.",
        points: ["Corrections et évolutions, de l'analyse du besoin à la mise en production.", 'Travail avec des équipes techniques et métier.']
      }
    ]
  },
  method: {
    title: 'Méthode',
    intro: 'Comment je mène un projet quand je tiens le plan.',
    items: [
      { title: "Cadrer avant de coder", body: "Transformer une demande floue en une courte liste de choses à construire, vérifier et livrer. Écrire aussi ce qui est hors périmètre." },
      { title: 'Des priorités visibles', body: "Une seule liste ordonnée que tout le monde voit. Quand une chose monte, une autre descend, et chacun sait pourquoi." },
      { title: 'Les risques tôt', body: "Nommer dès la première semaine ce qui peut mal tourner, puis le revoir chaque semaine plutôt qu'à l'échéance." },
      { title: 'Des mises en production banales', body: "CI/CD, logs et monitoring : livrer devient routinier et les pannes se voient." },
      { title: "Une doc qu'on lit", body: 'Courte, à jour, et à côté du code.' }
    ]
  },
  contact: {
    title: 'Contact',
    body: 'Le plus rapide pour me joindre est Discord. Vous pouvez aussi laisser un message ci-dessous, je lis tout.',
    discord: "M'écrire sur Discord",
    github: 'Profil GitHub',
    form: {
      name: 'Nom (facultatif)',
      reply: 'Comment puis-je répondre ? (facultatif)',
      replyHint: "Un pseudo Discord, un e-mail, ce que vous voulez partager. Sans cela, je ne peux pas répondre.",
      message: 'Message',
      send: 'Envoyer le message',
      sending: 'Envoi…',
      sent: "Envoyé. Je répondrai avec le contact laissé, dès que possible.",
      invalid: 'Écrivez un message de 5 à 2000 caractères.',
      language: 'Merci de rester respectueux. Les messages contenant des insultes, des propos haineux ou des menaces ne sont pas transmis.',
      personal: 'Merci de ne pas mettre de données personnelles (e-mails, numéros de téléphone, adresses, numéros de carte) dans le message. Utilisez le champ de réponse pour vos propres coordonnées.',
      spam: 'Ce message ressemble à du spam (trop de liens, de la promotion ou du charabia). Reformulez-le avec vos propres mots.',
      blocked: 'Trop de messages refusés. Réessayez demain, ou écrivez-moi sur Discord.',
      script: "L'envoi d'un message nécessite JavaScript, qui protège ce formulaire du spam. Activez-le, ou écrivez-moi sur Discord ou GitHub.",
      rate: "Trop de messages à l'instant. Réessayez plus tard, ou passez par Discord.",
      unavailable: "Le message n'a pas pu être livré. Passez plutôt par Discord.",
      privacy: "Votre message arrive directement sur mon Discord. Ce site ne le conserve pas.",
      back: 'Retour au site'
    }
  },
  footer: { built: 'Construit avec Gambrel, Bun et TypeScript.' }
}