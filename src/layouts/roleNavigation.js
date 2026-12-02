export const roleNavigation = {
  learner: [
    { label: 'Tableau de bord', icon: '🏠', to: '/dashboard' },
    {
      label: 'Catalogue des cours',
      icon: '📚',
      to: '/learner/catalogue',
    },
    {
      label: 'Mes cours inscrits',
      icon: '✏️',
      to: '/learner/courses',
    },
    {
      label: 'Ma progression',
      icon: '📈',
      to: '/learner/progress',
    },
    {
      label: 'Salle de visio',
      icon: '🎥',
      to: '/learner/visio',
    },
  ],
  teacher: [
    { label: 'Tableau de bord', icon: '📊', to: '/dashboard' },
    {
      label: 'Mes cours & leçons',
      icon: '📖',
      to: '/teacher/courses',
    },
    {
      label: 'Nouveau cours',
      icon: '✏️',
      to: '/teacher/courses/new',
    },
    {
      label: 'Planning des visios',
      icon: '🎥',
      to: '/teacher/visios',
    },
    {
      label: 'Salle hôte live',
      icon: '🔴',
      to: '/teacher/live',
    },
  ],
  admin: [
    { label: 'Tableau de bord', icon: '⚡', to: '/dashboard' },
    {
      label: 'Utilisateurs & rôles',
      icon: '👥',
      to: '/admin/users',
    },
    {
      label: 'Cours & modules',
      icon: '📚',
      to: '/admin/courses',
    },
    {
      label: 'Inscriptions',
      icon: '📝',
      to: '/admin/enrollments',
    },
    {
      label: 'Visios & salons',
      icon: '🎥',
      to: '/admin/visios',
    },
    {
      label: 'Paramètres',
      icon: '⚙️',
      to: '/admin/settings',
    },
    {
      label: "Journal d'activité",
      icon: '📜',
      to: '/admin/activity',
    },
  ],
}

export const workspaceNames = {
  learner: 'Mon Cahier',
  teacher: 'Espace Prof',
  admin: 'Admin Atelier',
}

export const workspaceHeadings = {
  learner: 'Mon tableau de bord',
  teacher: 'Espace Pédagogique',
  admin: 'Super-Administration Globale',
}
