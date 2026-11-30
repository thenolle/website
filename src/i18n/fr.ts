import type { Messages } from './types.ts'

export const fr: Messages = {
  meta: {
    title: 'Nolly — logiciels, outils et projets techniques',
    description: "Nolly conçoit des logiciels de l'idée à la production : web full-stack, outils pour développeurs, systèmes de jeu et infrastructure. Pilote aussi des projets techniques.",
    imageAlt: 'Nolly, rendu en ASCII'
  },
  a11y: { skipToContent: 'Aller au contenu', language: 'Langue', sections: 'Sections' },
  nav: { about: 'À propos', stack: 'Stack', journey: 'Parcours', method: 'Méthode', projects: 'Projets', contact: 'Contact' },
  hero: {
    eyebrow: "Salut, moi c'est Nolly.",
    before: 'Je construis des logiciels qui',
    accent: 'tiennent la route',
    after: ", et j'aide les équipes à avancer dans le même sens.",
    primary: 'Voir les projets',
    secondary: 'Me contacter',
    artLabel: 'Une télévision 3D dessinée en ASCII. Faites-la tourner en la faisant glisser, appuyez pour changer de chaîne.',
    hint: 'glisser pour tourner · toucher pour changer de chaîne'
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
  projects: {
    title: 'Projets',
    intro: "L'essentiel de ce que je construis en public se trouve sur GitHub.",
    cta: 'Voir sur GitHub'
  },
  contact: {
    title: 'Contact',
    body: "Le plus rapide pour me joindre est Discord. Le code est sur GitHub.",
    discord: "M'écrire sur Discord",
    github: 'Profil GitHub'
  },
  footer: { built: 'Construit avec Gambrel, Bun et TypeScript.' }
}