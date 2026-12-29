// Global game configuration for Bonsai Metronome
window.BonsaiConfig = {
  WIDTH: 960,
  HEIGHT: 600,
  MAX_LEVELS: 5,

  // Timing windows in seconds
  PERFECT_WINDOW: 0.075,
  GOOD_WINDOW: 0.15,

  // Scoring & Harmony
  SCORE_PERFECT: 100,
  SCORE_GOOD: 50,
  HARMONY_START: 70,
  HARMONY_MAX: 100,
  HARMONY_GAIN_PERFECT: 6,
  HARMONY_GAIN_GOOD: 3,
  HARMONY_LOSS_MISS: 14,

  // Colors (Washi paper & Zen palette)
  COLORS: {
    bgTop: "#f7f1e3",
    bgBottom: "#e8dec8",
    ink: "#2b2623",
    inkMuted: "#6b6158",
    bark: "#5c4332",
    barkDark: "#3e2b1f",
    pot: "#3d4c53",
    potRim: "#2b373d",
    leafHealthy: "#4c7c4e",
    leafBright: "#72a666",
    blossom: "#e98fa3",
    blossomCenter: "#f7d488",
    gold: "#d99b26",
    danger: "#c44d4d",
    accent: "#3b6e5c"
  }
};
