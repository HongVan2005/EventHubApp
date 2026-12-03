export const colors = {
  primary: "#6C5DD3",
  primaryDark: "#4E3FC9",
  primaryLight: "#8B7CF6",
  gradientStart: "#7B6EF6",
  gradientEnd: "#5B4FE0",
  teal: "#1FD1C4",
  white: "#FFFFFF",
  black: "#1E1E2D",
  text: "#1E1E2D",
  textLight: "#9E9EA7",
  textMuted: "#B5B5C3",
  bg: "#F7F7FC",
  card: "#FFFFFF",
  border: "#ECECF4",
  danger: "#FF6B6B",
  success: "#2ED47A",
  star: "#FFB800",
  chipSports: "#FF7A7A",
  chipMusic: "#7B6EF6",
  chipFood: "#2ED47A",
};

export const gradients = {
  primary: [colors.gradientStart, colors.gradientEnd],
  logo: [colors.primary, colors.teal],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  full: 999,
};

export const font = {
  h1: { fontSize: 26, fontWeight: "700", color: colors.text },
  h2: { fontSize: 20, fontWeight: "700", color: colors.text },
  h3: { fontSize: 16, fontWeight: "600", color: colors.text },
  body: { fontSize: 14, fontWeight: "400", color: colors.text },
  small: { fontSize: 12, fontWeight: "400", color: colors.textLight },
};

export default { colors, gradients, spacing, radius, font };
