export const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  ASSOCIATE: 'ASSOCIATE',
  TRAINER: 'TRAINER',
});

export const PROFICIENCY_LEVELS = Object.freeze([
  { value: 1, label: 'Awareness' },
  { value: 2, label: 'Beginner' },
  { value: 3, label: 'Intermediate' },
  { value: 4, label: 'Advanced' },
  { value: 5, label: 'Expert' },
]);

export const READINESS_STATUS = Object.freeze({
  INCOMPLETE: 'INCOMPLETE',
  NEEDS_IMPROVEMENT: 'NEEDS_IMPROVEMENT',
  READY: 'READY',
});

export const ROUTES = Object.freeze({
  LOGIN: '/login',
  UNAUTHORIZED: '/unauthorized',
  DESIGN_SYSTEM: '/design-system',
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    ACCOUNTS: '/admin/accounts',
    ASSOCIATES: '/admin/associates',
    TRAINERS: '/admin/trainers',
    ASSESSMENTS: '/admin/assessments',
    READINESS: '/admin/readiness',
  },
  ASSOCIATE: {
    DASHBOARD: '/associate/dashboard',
    PROFILE: '/associate/profile',
    SKILLS: '/associate/skills',
    SKILL_GAPS: '/associate/skill-gaps',
    ASSESSMENTS: '/associate/assessments',
    LEARNING: '/associate/learning',
    PROGRESS: '/associate/progress',
    READINESS: '/associate/readiness',
  },
  TRAINER: {
    DASHBOARD: '/trainer/dashboard',
    ASSOCIATES: '/trainer/associates',
    INTERVIEWS: '/trainer/interviews',
    EVALUATIONS: '/trainer/evaluations',
    HISTORY: '/trainer/history',
  },
});
