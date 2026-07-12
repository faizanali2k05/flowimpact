import type { AppRole, DashboardAction, ModuleKey, Profile } from "@/types/gympro";
import { defaultEnabledModules } from "./modules";

export const demoProfiles: Record<AppRole, Profile> = {
  platform_owner: {
    id: "demo-platform-owner",
    gym_id: null,
    role: "platform_owner",
    full_name: "GymPro Platform",
    is_active: true
  },
  gym_admin: {
    id: "demo-admin",
    gym_id: "demo-gym",
    role: "gym_admin",
    full_name: "Gym Owner",
    is_active: true
  },
  manager: {
    id: "demo-manager",
    gym_id: "demo-gym",
    role: "manager",
    full_name: "Operations Manager",
    is_active: true
  },
  trainer: {
    id: "demo-trainer",
    gym_id: "demo-gym",
    role: "trainer",
    full_name: "Lead Trainer",
    is_active: true
  },
  member: {
    id: "demo-member",
    gym_id: "demo-gym",
    role: "member",
    full_name: "Gym Member",
    is_active: true
  }
};

export const demoModules: ModuleKey[] = defaultEnabledModules;

// Live metrics are computed from the demo store in lib/metrics.ts (useRoleMetrics).

export const actionsByRole: Record<AppRole, DashboardAction[]> = {
  platform_owner: [
    { title: "Gym Tenants", subtitle: "Review gyms, plans, and modules", href: "/(admin)/dashboard", icon: "business-outline", tone: "slate" },
    { title: "SaaS Reports", subtitle: "MRR, retention, and module usage", href: "/(admin)/reports", icon: "analytics-outline", tone: "orange" }
  ],
  gym_admin: [
    { title: "Trainers", subtitle: "Add trainer accounts and schedules", href: "/(admin)/trainers", icon: "barbell-outline", tone: "orange" },
    { title: "Managers", subtitle: "Manage operations users", href: "/(admin)/managers", icon: "briefcase-outline", tone: "blue" },
    { title: "Members", subtitle: "View active and inactive members", href: "/(admin)/members", icon: "people-outline", tone: "purple" },
    { title: "Reports", subtitle: "Revenue, retention, performance", href: "/(admin)/reports", icon: "stats-chart-outline", tone: "green" }
  ],
  manager: [
    { title: "Add Member", subtitle: "Create account and login credentials", href: "/(manager)/add-member", icon: "person-add-outline", tone: "blue" },
    { title: "Assign Trainer", subtitle: "Create trainer/member relationship", href: "/(manager)/assign-trainer", icon: "git-merge-outline", tone: "purple" },
    { title: "Fees", subtitle: "Mark paid, unpaid, or overdue", href: "/(manager)/fees", icon: "card-outline", tone: "orange" },
    { title: "Records", subtitle: "Update attendance and member info", href: "/(manager)/records", icon: "clipboard-outline", tone: "slate" }
  ],
  trainer: [
    { title: "Assigned Members", subtitle: "Health, plans, and chats", href: "/(trainer)/members", icon: "people-circle-outline", tone: "green" },
    { title: "Exercise Plans", subtitle: "Build plans and attach files", href: "/(trainer)/plans", icon: "fitness-outline", tone: "purple" },
    { title: "Progress", subtitle: "Review weekly submissions", href: "/(trainer)/progress", icon: "trending-up-outline", tone: "blue" }
  ],
  member: [
    { title: "Health Record", subtitle: "Conditions, injuries, notes, files", href: "/(member)/health-record", icon: "heart-outline", tone: "red" },
    { title: "Progress Log", subtitle: "Submit weekly stats and photos", href: "/(member)/progress-log", icon: "bar-chart-outline", tone: "green" },
    { title: "AI Coach", subtitle: "Ask fitness and diet questions", href: "/(member)/ai-chat", icon: "sparkles-outline", tone: "amber" },
    { title: "Exercise Plans", subtitle: "View trainer-assigned workouts", href: "/(member)/exercises", icon: "reader-outline", tone: "purple" }
  ]
};
