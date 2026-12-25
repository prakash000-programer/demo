import {
  Activity,
  Award,
  BookOpen,
  Building2,
  Calendar,
  ClipboardCheck,
  FileBarChart2,
  History,
  LayoutDashboard,
  MessageSquareCheck,
  Target,
  TrendingUp,
  UserCircle,
  UserCog,
  Users,
  Wrench,
} from 'lucide-react';
import { ROUTES } from '../utils/constants';

export const ADMIN_NAV_ITEMS = [
  { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD, icon: LayoutDashboard },
  { label: 'Client Accounts', to: ROUTES.ADMIN.ACCOUNTS, icon: Building2 },
  { label: 'Associates', to: ROUTES.ADMIN.ASSOCIATES, icon: Users },
  { label: 'Trainers', to: ROUTES.ADMIN.TRAINERS, icon: UserCog },
  { label: 'Assessments', to: ROUTES.ADMIN.ASSESSMENTS, icon: ClipboardCheck },
  { label: 'Readiness Monitoring', to: ROUTES.ADMIN.READINESS, icon: Activity },
];

export const ASSOCIATE_NAV_ITEMS = [
  { label: 'Dashboard', to: ROUTES.ASSOCIATE.DASHBOARD, icon: LayoutDashboard },
  { label: 'My Profile', to: ROUTES.ASSOCIATE.PROFILE, icon: UserCircle },
  { label: 'My Skills', to: ROUTES.ASSOCIATE.SKILLS, icon: Wrench },
  { label: 'Skill Gap Analysis', to: ROUTES.ASSOCIATE.SKILL_GAPS, icon: Target },
  { label: 'Assessments', to: ROUTES.ASSOCIATE.ASSESSMENTS, icon: ClipboardCheck },
  { label: 'Learning Recommendations', to: ROUTES.ASSOCIATE.LEARNING, icon: BookOpen },
  { label: 'Learning Progress', to: ROUTES.ASSOCIATE.PROGRESS, icon: TrendingUp },
  { label: 'Readiness Report', to: ROUTES.ASSOCIATE.READINESS, icon: Award },
];

export const TRAINER_NAV_ITEMS = [
  { label: 'Dashboard', to: ROUTES.TRAINER.DASHBOARD, icon: LayoutDashboard },
  { label: 'Assigned Associates', to: ROUTES.TRAINER.ASSOCIATES, icon: Users },
  { label: 'Mock Interviews', to: ROUTES.TRAINER.INTERVIEWS, icon: Calendar },
  { label: 'Evaluations', to: ROUTES.TRAINER.EVALUATIONS, icon: MessageSquareCheck },
  { label: 'Interview History', to: ROUTES.TRAINER.HISTORY, icon: History },
];

// Exported icon alias if needed elsewhere
export { FileBarChart2 };
