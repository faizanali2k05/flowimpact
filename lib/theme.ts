export const colors = {
  canvas: "#f6f1ea",
  surface: "#ffffff",
  ink: "#171717",
  muted: "#6f6f73",
  line: "#ded8cf",
  orange: "#e85d04",
  blue: "#2563eb",
  green: "#059669",
  purple: "#7c3aed",
  red: "#dc2626",
  amber: "#d97706",
  slate: "#334155"
};

export const toneColors = {
  orange: { ink: colors.orange, wash: "#fff3ea", line: "#ffd9c2" },
  blue: { ink: colors.blue, wash: "#eff6ff", line: "#bfdbfe" },
  green: { ink: colors.green, wash: "#effcf6", line: "#bbf7d0" },
  purple: { ink: colors.purple, wash: "#f7f2ff", line: "#ddd6fe" },
  red: { ink: colors.red, wash: "#fff1f1", line: "#fecaca" },
  amber: { ink: colors.amber, wash: "#fffbeb", line: "#fde68a" },
  slate: { ink: colors.slate, wash: "#f8fafc", line: "#cbd5e1" }
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28
};
