// The exercise library: your starting set of exercises, grouped by muscle group.
// This is plain data on purpose — no functions, no classes — so it's easy for
// you to scan, edit, and add to later without needing to understand any logic.
//
// Each exercise has:
//   id   - a stable, unique string used everywhere else (sets, PRs, graphs).
//          Written by hand instead of auto-generated from the name, so an id
//          never changes even if you later rename the exercise for display.
//   name - what's shown on screen.
//
// To add an exercise: copy a line inside the right group and edit it.
// To add a whole new muscle group: add a new "GroupName: [...]" entry —
// the rest of the app reads this object's keys, so it picks it up automatically.

export const EXERCISE_LIBRARY = {
  Chest: [
    { id: 'chest-flat-bench-press', name: 'Flat Bench Press' },
    { id: 'chest-incline-bench-press', name: 'Incline Bench Press' },
    { id: 'chest-decline-bench', name: 'Decline Bench' },
    { id: 'chest-machine-chest-press', name: 'Machine Chest Press' },
    { id: 'chest-dumbbell-press', name: 'Dumbbell Press' },
    { id: 'chest-incline-db-press', name: 'Incline Dumbbell Press' },
    { id: 'chest-cable-fly', name: 'Cable Fly' },
    { id: 'chest-pec-deck', name: 'Pec Deck Machine' },
    { id: 'chest-dumbbell-pullover', name: 'Dumbbell Pullover' },
    { id: 'chest-svend-press', name: 'Svend Press' },
    { id: 'chest-pushups', name: 'Push-ups' },
  ],
  Back: [
    { id: 'back-deadlift', name: 'Deadlift' },
    { id: 'back-pullups', name: 'Pull-ups' },
    { id: 'back-chinups', name: 'Chin-ups' },
    { id: 'back-lat-pulldown', name: 'Lat Pulldown' },
    { id: 'back-bent-over-row', name: 'Bent-over Row' },
    { id: 'back-pendlay-row', name: 'Pendlay Row' },
    { id: 'back-seated-cable-row', name: 'Seated Cable Row' },
    { id: 'back-t-bar-row', name: 'T-Bar Row' },
    { id: 'back-single-arm-db-row', name: 'Single-arm Dumbbell Row' },
    { id: 'back-straight-arm-pulldown', name: 'Straight-arm Pulldown' },
    { id: 'back-face-pull', name: 'Face Pull' },
    { id: 'back-hyperextension', name: 'Back Hyperextension' },
  ],
  Legs: [
    { id: 'legs-squat', name: 'Squat' },
    { id: 'legs-front-squat', name: 'Front Squat' },
    { id: 'legs-hack-squat', name: 'Hack Squat' },
    { id: 'legs-leg-press', name: 'Leg Press' },
    { id: 'legs-leg-extension', name: 'Leg Extension' },
    { id: 'legs-leg-curl', name: 'Leg Curl' },
    { id: 'legs-romanian-deadlift', name: 'Romanian Deadlift' },
    { id: 'legs-bulgarian-split-squat', name: 'Bulgarian Split Squat' },
    { id: 'legs-walking-lunges', name: 'Walking Lunges' },
    { id: 'legs-hip-thrust', name: 'Hip Thrust' },
    { id: 'legs-calf-raise', name: 'Calf Raise' },
    { id: 'legs-seated-calf-raise', name: 'Seated Calf Raise' },
  ],
  Shoulders: [
    { id: 'shoulders-overhead-press', name: 'Overhead Press' },
    { id: 'shoulders-db-shoulder-press', name: 'Dumbbell Shoulder Press' },
    { id: 'shoulders-arnold-press', name: 'Arnold Press' },
    { id: 'shoulders-lateral-raise', name: 'Lateral Raise' },
    { id: 'shoulders-cable-lateral-raise', name: 'Cable Lateral Raise' },
    { id: 'shoulders-front-raise', name: 'Front Raise' },
    { id: 'shoulders-rear-delt-fly', name: 'Rear Delt Fly' },
    { id: 'shoulders-reverse-pec-deck', name: 'Reverse Pec Deck' },
    { id: 'shoulders-upright-row', name: 'Upright Row' },
    { id: 'shoulders-shrug', name: 'Barbell Shrug' },
  ],
  Biceps: [
    { id: 'biceps-barbell-curl', name: 'Barbell Curl' },
    { id: 'biceps-ez-bar-curl', name: 'EZ-Bar Curl' },
    { id: 'biceps-dumbbell-curl', name: 'Dumbbell Curl' },
    { id: 'biceps-hammer-curl', name: 'Hammer Curl' },
    { id: 'biceps-incline-db-curl', name: 'Incline Dumbbell Curl' },
    { id: 'biceps-preacher-curl', name: 'Preacher Curl' },
    { id: 'biceps-concentration-curl', name: 'Concentration Curl' },
    { id: 'biceps-spider-curl', name: 'Spider Curl' },
    { id: 'biceps-cable-curl', name: 'Cable Curl' },
  ],
  Triceps: [
    { id: 'triceps-pushdown', name: 'Tricep Pushdown' },
    { id: 'triceps-rope-pushdown', name: 'Rope Pushdown' },
    { id: 'triceps-skull-crushers', name: 'Skull Crushers' },
    { id: 'triceps-overhead-extension', name: 'Overhead Tricep Extension' },
    { id: 'triceps-close-grip-bench', name: 'Close-Grip Bench Press' },
    { id: 'triceps-dips', name: 'Dips' },
    { id: 'triceps-bench-dips', name: 'Bench Dips' },
    { id: 'triceps-cable-kickback', name: 'Cable Kickback' },
    { id: 'triceps-diamond-pushups', name: 'Diamond Push-ups' },
  ],
};

// The fixed list of muscle groups, in the order they should display.
// Derived from the object above so there's only one place to edit.
export const MUSCLE_GROUPS = Object.keys(EXERCISE_LIBRARY);
