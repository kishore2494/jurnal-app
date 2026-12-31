/* The built-in gym plan. Each exercise has a stable id, sets/duration, an `anim` key (drawn by workout-anims.js, renderAnim)
   and a form tip. Edit freely: the Gym tab and the sync pick up changes automatically. */

const WORKOUT_PLAN = [
  { id: 'cardio', name: 'Cardio', emoji: '🏃', color: '#ef4444', exercises: [
    { name: 'Warm Up',       sets: '10 min',   anim: 'jog' },
    { name: 'Treadmill',     sets: '10 min',   anim: 'jog' },
    { name: 'Cross Trainer', sets: '10 min',   anim: 'cross' },
    { name: 'Spin Bike',     sets: '10 min',   anim: 'bike' },
    { name: 'Warm Down',     sets: '5 min',    anim: 'stretch' },
    { name: 'Jumping Jacks', sets: '3 × 25',   anim: 'jack' },
    { name: 'High Knees',    sets: '3 × 25',   anim: 'knees' },
    { name: 'Step Ups',      sets: '3 × 25',   anim: 'step' },
    { name: 'Run in Place',  sets: '3 × 25',   anim: 'jog' },
    { name: 'Sprint',        sets: '3 × 25',   anim: 'sprint' },
    { name: 'Skipping',      sets: '3 × 50',   anim: 'skip' },
  ]},
  { id: 'abs', name: 'Abs', emoji: '🔥', color: '#f59e0b', exercises: [
    { name: 'Crunches',  sets: '3 × 15', anim: 'crunch',   tip: 'Curl up with your belly and leave the neck loose. Breathe out on the way up.' },
    { name: 'Leg Raise', sets: '3 × 15', anim: 'legraise', tip: 'If your lower back comes off the floor, lower the legs less far.' },
  ]},
  { id: 'side', name: 'Sides', emoji: '🌀', color: '#f59e0b', exercises: [
    { name: 'DB Side Bend', sets: '3 × 30', anim: 'sidebend', tip: 'Weight in one hand. Lean to that side and come back up, without turning.' },
  ]},
  { id: 'core', name: 'Core', emoji: '🪨', color: '#f59e0b', exercises: [
    { name: 'Planks',      sets: '3 × 30 sec', anim: 'plank',     tip: 'Tighten belly and bottom so that the hips do not drop.' },
    { name: 'Side Planks', sets: '3 × 30 sec', anim: 'sideplank', tip: 'Push the hips up until shoulder, hip and ankle are in one line.' },
  ]},
  { id: 'chest', name: 'Chest', emoji: '💪', color: '#3b82f6', exercises: [
    { name: 'Push Up',                     sets: '3 × 15', anim: 'pushup',   tip: 'Stay stiff like a board. Elbows halfway between your sides and straight out.' },
    { name: 'Machine Chest Press',         sets: '3 × 15', anim: 'press',    tip: 'Stop just before the arms are straight, and take your time going back.' },
    { name: 'Machine Incline Chest Press', sets: '3 × 15', anim: 'incline',  tip: 'The slope moves the work to the top of the chest.' },
    { name: 'Machine Pec Fly',             sets: '3 × 15', anim: 'fly',      tip: 'Keep the arms a little bent and pause when the hands meet.' },
    { name: 'DB Pullover',                 sets: '3 × 15', anim: 'pullover', tip: 'On your back, take the weight behind your head in a wide curve and bring it back.' },
  ]},
  { id: 'triceps', name: 'Triceps & Wrist', emoji: '🦾', color: '#8b5cf6', exercises: [
    { name: 'Cable Push Down',   sets: '3 × 15', anim: 'pushdown', tip: 'Only the forearms move. The upper arms stay next to your body.' },
    { name: 'DB Extension',      sets: '3 × 15', anim: 'ext',      tip: 'Weight above your head. The elbows point forward, not out.' },
    { name: 'Skull Crunches',    sets: '3 × 15', anim: 'skull',    tip: 'Let the bar come down slowly to just above the forehead.' },
    { name: 'Seated Tricep Dips',sets: '3 × 15', anim: 'dip',      tip: 'Bend the elbows behind you, close to the body.' },
  ]},
  { id: 'shoulder', name: 'Shoulder', emoji: '🏔️', color: '#10b981', exercises: [
    { name: 'DB Shoulder Press', sets: '3 × 15', anim: 'shpress',  tip: 'Push straight up and do not arch your back.' },
    { name: 'DB Lateral Raise',  sets: '3 × 15', anim: 'lateral',  tip: 'Raise from the elbows, and no higher than your shoulders.' },
    { name: 'Machine Rear Fly',  sets: '3 × 15', anim: 'rearfly',  tip: 'Hold for a moment with the arms open; you feel it at the back of the shoulders.' },
    { name: 'DB Shrug',          sets: '3 × 15', anim: 'shrug',    tip: 'Shoulders towards the ears and down again. No circles.' },
  ]},
  { id: 'biceps', name: 'Biceps', emoji: '💪', color: '#ec4899', exercises: [
    { name: 'Cable Biceps Curl',     sets: '3 × 15', anim: 'curl',    tip: 'Upper arms still. All the way down and all the way up.' },
    { name: 'DB Alternate Curl',     sets: '3 × 15', anim: 'altcurl', tip: 'Left, then right. If you need to swing, take less weight.' },
    { name: 'DB Hammer Curl',        sets: '3 × 15', anim: 'hammer',  tip: 'Thumbs up all the way. This trains the outer side of the upper arm.' },
    { name: 'DB Concentration Curl', sets: '3 × 15', anim: 'concurl', tip: 'Sit down and rest the elbow on the inside of your leg.' },
  ]},
  { id: 'back', name: 'Back & Lat', emoji: '🦅', color: '#06b6d4', exercises: [
    { name: 'Machine Lat Pull Down',  sets: '3 × 15', anim: 'latpull',  tip: 'Bring the bar to the top of your chest and think of pulling with the elbows.' },
    { name: 'Machine Back Pull Down', sets: '3 × 15', anim: 'backpull', tip: 'End each pull with the shoulder blades close together.' },
    { name: 'Machine Seated Rows',    sets: '3 × 15', anim: 'row',      tip: 'Sit tall and draw the handle to your belly.' },
    { name: 'DB Rows',                sets: '3 × 15', anim: 'dbrow',    tip: 'Back level like a table. The elbow goes back along your side.' },
  ]},
  { id: 'legs', name: 'Legs & Calf', emoji: '🦵', color: '#f97316', exercises: [
    { name: 'Free Squats',   sets: '3 × 15', anim: 'squat',    tip: 'Knees go the way your toes point. Look ahead and keep the chest open.' },
    { name: 'Leg Press',     sets: '3 × 15', anim: 'legpress', tip: 'Leave a small bend in the knees at the far end.' },
    { name: 'Leg Extension', sets: '3 × 15', anim: 'legext',   tip: 'Pause with the legs straight and tighten the front of the thigh.' },
    { name: 'Leg Curl',      sets: '3 × 15', anim: 'legcurl',  tip: 'Let the weight back slowly. The back of the thigh does the work.' },
    { name: 'Calf Raise',    sets: '3 × 15', anim: 'calf',     tip: 'Heels as low as they go, then up onto your toes and hold.' },
  ]},
];

// Assign a stable id to each exercise + build a flat lookup by id.
const WORKOUT_BY_ID = {};
WORKOUT_PLAN.forEach(g => g.exercises.forEach((ex, i) => {
  ex.id = g.id + '-' + i;
  ex.group = g.id;
  WORKOUT_BY_ID[ex.id] = ex;
}));

/* ---------------------------------------------------------------
   6-DAY SPLIT (from the Fitness Zone card).
   Each day = mandatory Cardio + that day's muscle workout + the rotating
   Abs/Sides/Core group:  Day1 Abs · Day2 Sides · Day3 Core · Day4 Abs ·
   Day5 Sides · Day6 Core.
     main : muscle group id  (chest | triceps | shoulder | biceps | back | legs)
     ab   : 'abs' | 'side' | 'core'
   --------------------------------------------------------------- */
const WORKOUT_DAYS = [
  { id: 'day1', name: 'Day 1', main: 'chest',    ab: 'abs'  },
  { id: 'day2', name: 'Day 2', main: 'triceps',  ab: 'side' },
  { id: 'day3', name: 'Day 3', main: 'shoulder', ab: 'core' },
  { id: 'day4', name: 'Day 4', main: 'biceps',   ab: 'abs'  },
  { id: 'day5', name: 'Day 5', main: 'back',     ab: 'side' },
  { id: 'day6', name: 'Day 6', main: 'legs',     ab: 'core' },
];
const groupById = id => WORKOUT_PLAN.find(g => g.id === id) || WORKOUT_PLAN[0];
const CARDIO_GROUP = groupById('cardio');
// A day's main muscle group (used for the card label/color).
function dayMain(day) { return groupById(day.main); }
// Compose a day's blocks: Cardio (always) + muscle group + the rotating ab group.
function dayBlocks(day) {
  const main = groupById(day.main);
  const ab = groupById(day.ab);
  return [
    { title: '🏃 Cardio',                  color: CARDIO_GROUP.color, exercises: CARDIO_GROUP.exercises },
    { title: main.emoji + ' ' + main.name, color: main.color,        exercises: main.exercises },
    { title: ab.emoji + ' ' + ab.name,     color: ab.color,          exercises: ab.exercises },
  ];
}
function dayExercises(day) { return dayBlocks(day).reduce((a, b) => a.concat(b.exercises), []); }
