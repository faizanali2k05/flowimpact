export type AppRole = "platform_owner" | "gym_admin" | "manager" | "trainer" | "member";

export type ModuleKey =
  | "member_management"
  | "billing"
  | "trainer_assignment"
  | "chat"
  | "health_records"
  | "progress_tracking"
  | "exercise_plans"
  | "ai_chat"
  | "social_ai"
  | "fee_reminders"
  | "reports";

export type Profile = {
  id: string;
  gym_id: string | null;
  role: AppRole;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
};

export type DashboardMetric = {
  label: string;
  value: string;
  tone: "orange" | "blue" | "green" | "purple" | "red" | "slate";
};

export type DashboardAction = {
  title: string;
  subtitle: string;
  href: string;
  icon: keyof typeof import("@expo/vector-icons").Ionicons.glyphMap;
  tone: "orange" | "blue" | "green" | "purple" | "red" | "amber" | "slate";
};
