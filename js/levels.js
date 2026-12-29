// 5 levels for Bonsai Metronome (Phase 1)
window.BonsaiLevels = [
  {
    id: 1,
    name: "Spring Sprout",
    bpm: 60,
    totalTargets: 12,
    moves: 16,
    hint: "Match platform BPM (60, 90, 120) to solidify steps and reach the gate!",
    platforms: [
      { x: 0, y: 485, w: 960, h: 115, bpm: 60, solid: true, baseX: 0, moveRange: 0, matchedOnce: true },
      { x: 170, y: 400, w: 130, h: 18, bpm: 60, solid: true, baseX: 170, moveRange: 35, matchedOnce: false },
      { x: 410, y: 340, w: 130, h: 18, bpm: 90, solid: false, baseX: 410, moveRange: 40, matchedOnce: false },
      { x: 650, y: 390, w: 130, h: 18, bpm: 120, solid: false, baseX: 650, moveRange: 40, matchedOnce: false }
    ],
    knots: [],
    subtitle: "Find the rhythm. Press SPACE or Click on the beat."
  },
  {
    id: 2,
    name: "Morning Dew",
    bpm: 75,
    totalTargets: 16,
    moves: 20,
    splitLanes: true,
    upperBpm: 75,
    lowerBpm: 105,
    timeLimit: 90,
    hint: "Press TAB to switch Upper/Lower metronome. Press both exit switches!",
    platforms: [
      { x: 0, y: 485, w: 960, h: 115, bpm: 105, solid: true, baseX: 0, moveRange: 0, matchedOnce: true },
      { x: 140, y: 260, w: 220, h: 18, bpm: 75, solid: true, baseX: 140, moveRange: 0, matchedOnce: false },
      { x: 430, y: 260, w: 200, h: 18, bpm: 75, solid: true, baseX: 430, moveRange: 30, matchedOnce: false },
      { x: 680, y: 260, w: 160, h: 18, bpm: 75, solid: true, baseX: 680, moveRange: 0, matchedOnce: false },
      { x: 260, y: 390, w: 150, h: 18, bpm: 105, solid: false, baseX: 260, moveRange: 35, matchedOnce: false },
      { x: 540, y: 390, w: 150, h: 18, bpm: 105, solid: false, baseX: 540, moveRange: 35, matchedOnce: false }
    ],
    switches: [
      { x: 750, y: 230, w: 24, h: 30, pressed: false, lane: "upper" },
      { x: 750, y: 455, w: 24, h: 30, pressed: false, lane: "lower" }
    ],
    knots: [],
    subtitle: "The branches awaken. Keep your timing steady."
  },
  {
    id: 3,
    name: "Summer Canopy",
    bpm: 90,
    totalTargets: 20,
    moves: 22,
    tempoShift: true,
    shiftInterval: 8,
    shiftWarning: 2,
    hint: "Watch for the 2s warning! Shifting platforms change BPM every 8s.",
    platforms: [
      { x: 0, y: 485, w: 960, h: 115, bpm: 90, solid: true, baseX: 0, moveRange: 0, matchedOnce: true },
      { x: 160, y: 400, w: 130, h: 18, bpm: 90, altBpm: 60, solid: true, baseX: 160, moveRange: 35, matchedOnce: false },
      { x: 400, y: 335, w: 130, h: 18, bpm: 60, altBpm: 90, solid: false, baseX: 400, moveRange: 45, matchedOnce: false },
      { x: 640, y: 385, w: 130, h: 18, bpm: 90, altBpm: 120, solid: true, baseX: 640, moveRange: 40, matchedOnce: false }
    ],
    knots: [],
    subtitle: "Sunlight pours in. Prune and nurture with precision."
  },
  {
    id: 4,
    name: "Autumn Wind",
    bpm: 105,
    totalTargets: 24,
    moves: 22,
    hint: "Narrower steps & more growing knots! Climb carefully to the gate.",
    platforms: [
      { x: 0, y: 485, w: 960, h: 115, bpm: 105, solid: true, baseX: 0, moveRange: 0, matchedOnce: true },
      { x: 180, y: 420, w: 95, h: 16, bpm: 105, solid: true, baseX: 180, moveRange: 25, matchedOnce: false },
      { x: 340, y: 345, w: 95, h: 16, bpm: 105, solid: true, baseX: 340, moveRange: 30, matchedOnce: false },
      { x: 510, y: 270, w: 95, h: 16, bpm: 105, solid: true, baseX: 510, moveRange: 30, matchedOnce: false },
      { x: 680, y: 345, w: 100, h: 16, bpm: 105, solid: true, baseX: 680, moveRange: 25, matchedOnce: false }
    ],
    knots: [
      { x: 280, y: 380, cycleSpeed: 2.0, phaseOffset: 0 },
      { x: 445, y: 305, cycleSpeed: 2.2, phaseOffset: 1.5 },
      { x: 615, y: 295, cycleSpeed: 2.0, phaseOffset: 3.1 },
      { x: 740, y: 410, cycleSpeed: 2.3, phaseOffset: 4.5 }
    ],
    subtitle: "Brisk tempo. Stay calm as the leaves turn."
  },
  {
    id: 5,
    name: "Zen Master",
    bpm: 120,
    totalTargets: 28,
    moves: 30,
    splitLanes: true,
    upperBpm: 90,
    lowerBpm: 120,
    tempoShift: true,
    shiftInterval: 8,
    shiftWarning: 2,
    hint: "FINALE: TAB switches lanes, platforms shift every 8s, hit checkpoints & both switches!",
    platforms: [
      { x: 0, y: 485, w: 960, h: 115, bpm: 120, solid: true, baseX: 0, moveRange: 0, matchedOnce: true },
      { x: 150, y: 260, w: 180, h: 18, bpm: 90, altBpm: 120, solid: true, baseX: 150, moveRange: 25, matchedOnce: false },
      { x: 390, y: 260, w: 180, h: 18, bpm: 90, solid: true, baseX: 390, moveRange: 0, matchedOnce: false },
      { x: 640, y: 260, w: 180, h: 18, bpm: 90, altBpm: 120, solid: true, baseX: 640, moveRange: 25, matchedOnce: false },
      { x: 250, y: 385, w: 140, h: 18, bpm: 120, altBpm: 90, solid: true, baseX: 250, moveRange: 35, matchedOnce: false },
      { x: 520, y: 385, w: 140, h: 18, bpm: 120, altBpm: 90, solid: true, baseX: 520, moveRange: 35, matchedOnce: false }
    ],
    switches: [
      { x: 750, y: 230, w: 24, h: 30, pressed: false, lane: "upper" },
      { x: 750, y: 455, w: 24, h: 30, pressed: false, lane: "lower" }
    ],
    checkpoints: [
      { x: 470, y: 220, w: 20, h: 40, reached: false },
      { x: 470, y: 445, w: 20, h: 40, reached: false }
    ],
    knots: [
      { x: 330, y: 325, cycleSpeed: 2.0, phaseOffset: 0 },
      { x: 590, y: 325, cycleSpeed: 2.2, phaseOffset: 1.8 },
      { x: 690, y: 420, cycleSpeed: 2.1, phaseOffset: 3.4 }
    ],
    subtitle: "Final mastery. Become one with the metronome."
  }
];
