// Exercise names include the original routines, setup wizard and library aliases.
const movementNames = {
  "band hamstring curl": "Seated_Band_Hamstring_Curl",
  "barbell romanian deadlift": "Romanian_Deadlift",
  "barbell back squat": "Barbell_Squat",
  "barbell bench press": "Barbell_Bench_Press_-_Medium_Grip",
  "barbell bent-over row": "Bent_Over_Barbell_Row",
  "barbell calf raise": "Standing_Barbell_Calf_Raise",
  "barbell close-grip bench press": "Close-Grip_Barbell_Bench_Press",
  "barbell curl": "Barbell_Curl",
  "barbell deadlift": "Barbell_Deadlift",
  "barbell floor press": "Floor_Press",
  "barbell front squat": "Front_Barbell_Squat",
  "barbell glute bridge": "Barbell_Glute_Bridge",
  "barbell hip thrust": "Barbell_Hip_Thrust",
  "barbell incline bench press": "Barbell_Incline_Bench_Press_-_Medium_Grip",
  "barbell overhead press": "Standing_Military_Press",
  "barbell reverse lunge": "barbell-rear-lunge",
  "barbell row": "Bent_Over_Barbell_Row",
  "barbell squat": "Barbell_Squat",
  "bird dog": "bird-dog",
  "bodyweight squat": "Bodyweight_Squat",
  "bulgarian split squat": "Split_Squat_with_Dumbbells",
  "cable pallof press": "Pallof_Press",
  "cable chest fly": "Cable_Crossover",
  "cable curl": "Standing_Biceps_Cable_Curl",
  "cable face pull": "Face_Pull",
  "cable lat pulldown": "Wide-Grip_Lat_Pulldown",
  "cable overhead extension": "Cable_Rope_Overhead_Triceps_Extension",
  "cable pushdown": "Triceps_Pushdown",
  "cable seated row": "Seated_Cable_Rows",
  "calf raise": "Standing_Dumbbell_Calf_Raise",
  "chest press": "Machine_Bench_Press",
  "chin-up": "Chin-Up",
  "close-grip bench": "Close-Grip_Barbell_Bench_Press",
  "crunch": "Crunches",
  "db chest fly": "Dumbbell_Flyes",
  "db curl": "Dumbbell_Bicep_Curl",
  "db skull crusher": "Lying_Dumbbell_Tricep_Extension",
  "deadlift": "Barbell_Deadlift",
  "decline push-up": "Decline_Push-Up",
  "dumbbell romanian deadlift": "dumbbell-hinge",
  "dumbbell bench press": "Dumbbell_Bench_Press",
  "dumbbell calf raise": "Standing_Dumbbell_Calf_Raise",
  "dumbbell concentration curl": "Concentration_Curls",
  "dumbbell curl": "Dumbbell_Bicep_Curl",
  "dumbbell floor press": "Dumbbell_Floor_Press",
  "dumbbell fly": "Dumbbell_Flyes",
  "dumbbell front raise": "Front_Dumbbell_Raise",
  "dumbbell hammer curl": "Hammer_Curls",
  "dumbbell incline press": "Incline_Dumbbell_Press",
  "dumbbell lateral raise": "Side_Lateral_Raise",
  "dumbbell reverse fly": "Reverse_Flyes",
  "dumbbell reverse lunge": "Dumbbell_Rear_Lunge",
  "dumbbell row": "One-Arm_Dumbbell_Row",
  "dumbbell shoulder press": "Dumbbell_Shoulder_Press",
  "dumbbell single-arm row": "One-Arm_Dumbbell_Row",
  "dumbbell split squat": "split-squat",
  "dumbbell squat": "Dumbbell_Squat",
  "glute bridge": "Butt_Lift_Bridge",
  "goblet squat": "Goblet_Squat",
  "hammer curl": "Hammer_Curls",
  "hip thrust": "Barbell_Hip_Thrust",
  "incline db press": "Incline_Dumbbell_Press",
  "incline push-up": "Incline_Push-Up",
  "inverted row": "Inverted_Row",
  "lat pulldown": "Wide-Grip_Lat_Pulldown",
  "lateral raise": "Side_Lateral_Raise",
  "leg curl": "Lying_Leg_Curls",
  "leg extension": "Leg_Extensions",
  "leg press": "Leg_Press",
  "machine chest press": "Machine_Bench_Press",
  "machine lat pulldown": "Wide-Grip_Lat_Pulldown",
  "machine leg extension": "Leg_Extensions",
  "machine leg press": "Leg_Press",
  "machine lying leg curl": "Lying_Leg_Curls",
  "machine preacher curl": "Machine_Preacher_Curls",
  "machine seated leg curl": "Seated_Leg_Curl",
  "machine shoulder press": "Machine_Shoulder_Military_Press",
  "one-arm db row": "One-Arm_Dumbbell_Row",
  "plank": "Plank",
  "pull-up": "Pullups",
  "push-up": "Pushups",
  "reverse fly": "Reverse_Flyes",
  "reverse lunge": "Dumbbell_Rear_Lunge",
  "romanian deadlift": "Romanian_Deadlift",
  "seated db shoulder press": "Dumbbell_Shoulder_Press",
  "seated cable row": "Seated_Cable_Rows",
  "side plank": "Side_Bridge",
  "single-leg db rdl": "single-leg-dumbbell-hinge",
  "squat": "Bodyweight_Squat",
  "step-up": "step-up",
  "wall push-up": "wall-push-up"
};
const movementDetails = {
 "Barbell_Bench_Press_-_Medium_Grip": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "From the starting position, breathe in and begin coming down slowly until the bar touches your middle chest."
 },
 "Barbell_Curl": {
  "primary": [
   "biceps"
  ],
  "secondary": [
   "forearms"
  ],
  "cue": "While holding the upper arms stationary, curl the weights forward while contracting the biceps as you breathe out. Tip: Only the forearms should move."
 },
 "Barbell_Deadlift": {
  "primary": [
   "lower back"
  ],
  "secondary": [
   "calves",
   "forearms",
   "glutes",
   "hamstrings",
   "lats",
   "middle back",
   "quadriceps",
   "traps"
  ],
  "cue": "While keeping the back as straight as possible, bend your knees, bend forward and grasp the bar using a medium (shoulder width) overhand grip. This will be the starting position of the exercise. Tip: If it is difficult to hold on to the bar with this grip, alternate your grip or use wrist straps."
 },
 "Barbell_Glute_Bridge": {
  "primary": [
   "glutes"
  ],
  "secondary": [
   "calves",
   "hamstrings"
  ],
  "cue": "Begin the movement by driving through with your heels, extending your hips vertically through the bar. Your weight should be supported by your upper back and the heels of your feet."
 },
 "Barbell_Hip_Thrust": {
  "primary": [
   "glutes"
  ],
  "secondary": [
   "calves",
   "hamstrings"
  ],
  "cue": "Roll the bar so that it is directly above your hips, and lean back against the bench so that your shoulder blades are near the top of it."
 },
 "Barbell_Incline_Bench_Press_-_Medium_Grip": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "As you breathe in, come down slowly until you feel the bar on you upper chest."
 },
 "Barbell_Squat": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "calves",
   "glutes",
   "hamstrings",
   "lower back"
  ],
  "cue": "Hold on to the bar using both arms at each side and lift it off the rack by first pushing with your legs and at the same time straightening your torso."
 },
 "Bent_Over_Barbell_Row": {
  "primary": [
   "middle back"
  ],
  "secondary": [
   "biceps",
   "lats",
   "shoulders"
  ],
  "cue": "Now, while keeping the torso stationary, breathe out and lift the barbell to you. Keep the elbows close to the body and only use the forearms to hold the weight. At the top contracted position, squeeze the back muscles and hold for a brief pause."
 },
 "Bodyweight_Squat": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "glutes",
   "hamstrings"
  ],
  "cue": "Begin the movement by flexing your knees and hips, sitting back with your hips."
 },
 "Butt_Lift_Bridge": {
  "primary": [
   "glutes"
  ],
  "secondary": [
   "hamstrings"
  ],
  "cue": "Pushing mainly with your heels, lift your hips off the floor while keeping your back straight. Breathe out as you perform this part of the motion and hold at the top for a second."
 },
 "Cable_Crossover": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders"
  ],
  "cue": "Step forward in front of an imaginary straight line between both pulleys while pulling your arms together in front of you. Your torso should have a small forward bend from the waist. This will be your starting position."
 },
 "Cable_Rope_Overhead_Triceps_Extension": {
  "primary": [
   "triceps"
  ],
  "secondary": [],
  "cue": "Grasping the rope with both hands, extend your arms with your hands directly above your head using a neutral grip (palms facing each other). Your elbows should be in close to your head and the arms should be perpendicular to the floor with the knuckles aimed at the ceiling. This will be your starting position."
 },
 "Chin-Up": {
  "primary": [
   "lats"
  ],
  "secondary": [
   "biceps",
   "forearms",
   "middle back"
  ],
  "cue": "As you have both arms extended in front of you holding the bar at the chosen grip width, keep your torso as straight as possible while creating a curvature on your lower back and sticking your chest out. This is your starting position. Tip: Keeping the torso as straight as possible maximizes biceps stimulation while minimizing back involvement."
 },
 "Close-Grip_Barbell_Bench_Press": {
  "primary": [
   "triceps"
  ],
  "secondary": [
   "chest",
   "shoulders"
  ],
  "cue": "As you breathe in, come down slowly until you feel the bar on your middle chest. Tip: Make sure that - as opposed to a regular bench press - you keep the elbows close to the torso at all times in order to maximize triceps involvement."
 },
 "Concentration_Curls": {
  "primary": [
   "biceps"
  ],
  "secondary": [
   "forearms"
  ],
  "cue": "Use your right arm to pick the dumbbell up. Place the back of your right upper arm on the top of your inner right thigh. Rotate the palm of your hand until it is facing forward away from your thigh. Tip: Your arm should be extended and the dumbbell should be above the floor. This will be your starting position."
 },
 "Crunches": {
  "primary": [
   "abdominals"
  ],
  "secondary": [],
  "cue": "Now place your hands lightly on either side of your head keeping your elbows in. Tip: Don't lock your fingers behind your head."
 },
 "Decline_Push-Up": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "Next, lower yourself downward until your chest almost touches the floor as you inhale."
 },
 "Dumbbell_Bench_Press": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "Then, using your thighs to help raise the dumbbells up, lift the dumbbells one at a time so that you can hold them in front of you at shoulder width."
 },
 "Dumbbell_Bicep_Curl": {
  "primary": [
   "biceps"
  ],
  "secondary": [
   "forearms"
  ],
  "cue": "Now, keeping the upper arms stationary, exhale and curl the weights while contracting your biceps. Continue to raise the weights until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps."
 },
 "Dumbbell_Floor_Press": {
  "primary": [
   "triceps"
  ],
  "secondary": [
   "chest",
   "shoulders"
  ],
  "cue": "Lower the weights until your upper arm comes in contact with the floor. You can tuck your elbows to emphasize triceps size and strength, or to focus on your chest angle your arms to the side."
 },
 "Dumbbell_Flyes": {
  "primary": [
   "chest"
  ],
  "secondary": [],
  "cue": "Then using your thighs to help raise the dumbbells, lift the dumbbells one at a time so you can hold them in front of you at shoulder width with the palms of your hands facing each other. Raise the dumbbells up like you're pressing them, but stop and hold just before you lock out. This will be your starting position."
 },
 "Dumbbell_Rear_Lunge": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "calves",
   "glutes",
   "hamstrings"
  ],
  "cue": "Step backward with your right leg around two feet or so from the left foot and lower your upper body down, while keeping the torso upright and maintaining balance. Inhale as you go down. Tip: As in the other exercises, do not allow your knee to go forward beyond your toes as you come down, as this will put undue stress on the knee joint. Make sure that you keep your front shin perpendicular to the ground. Keep the torso upright during the lunge; flexible hip flexors are important. A long lunge emphasizes the Gluteus Maximus; a short lunge emphasizes Quadriceps."
 },
 "Dumbbell_Shoulder_Press": {
  "primary": [
   "shoulders"
  ],
  "secondary": [
   "triceps"
  ],
  "cue": "Now raise the dumbbells to shoulder height one at a time using your thighs to help propel them up into position."
 },
 "Dumbbell_Squat": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "calves",
   "glutes",
   "hamstrings",
   "lower back"
  ],
  "cue": "Position your legs using a shoulder width medium stance with the toes slightly pointed out. Keep your head up at all times as looking down will get you off balance and also maintain a straight back. This will be your starting position. Note: For the purposes of this discussion we will use the medium stance described above which targets overall development; however you can choose any of the three stances discussed in the foot stances section."
 },
 "Face_Pull": {
  "primary": [
   "shoulders"
  ],
  "secondary": [
   "middle back"
  ],
  "cue": "Facing a high pulley with a rope or dual handles attached, pull the weight directly towards your face, separating your hands as you do so. Keep your upper arms parallel to the ground."
 },
 "Floor_Press": {
  "primary": [
   "triceps"
  ],
  "secondary": [
   "chest",
   "shoulders"
  ],
  "cue": "Lower the bar towards the bottom of your chest or upper stomach, squeezing the bar and attempting to pull it apart as you do so. Ensure that you tuck your elbows throughout the movement. Lower the bar until your upper arm contacts the ground and pause, preventing any slamming or bouncing of the weight."
 },
 "Front_Barbell_Squat": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "calves",
   "glutes",
   "hamstrings"
  ],
  "cue": "Lift the bar off the rack by first pushing with your legs and at the same time straightening your torso."
 },
 "Front_Dumbbell_Raise": {
  "primary": [
   "shoulders"
  ],
  "secondary": [],
  "cue": "While maintaining the torso stationary (no swinging), lift the left dumbbell to the front with a slight bend on the elbow and the palms of the hands always facing down. Continue to go up until you arm is slightly above parallel to the floor. Exhale as you execute this portion of the movement and pause for a second at the top. Inhale after the second pause."
 },
 "Goblet_Squat": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "calves",
   "glutes",
   "hamstrings",
   "shoulders"
  ],
  "cue": "Squat down between your legs until your hamstrings are on your calves. Keep your chest and head up and your back straight."
 },
 "Hammer_Curls": {
  "primary": [
   "biceps"
  ],
  "secondary": [],
  "cue": "The palms of the hands should be facing your torso. This will be your starting position."
 },
 "Incline_Dumbbell_Press": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "Then, using your thighs to help push the dumbbells up, lift the dumbbells one at a time so that you can hold them at shoulder width."
 },
 "Incline_Push-Up": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "Position forefoot back from bench or platform with arms and body straight. Arms should be perpendicular to body. Keeping body straight, lower chest to edge of box or platform by bending arms."
 },
 "Inverted_Row": {
  "primary": [
   "middle back"
  ],
  "secondary": [
   "lats"
  ],
  "cue": "Take a wider than shoulder width grip on the bar and position yourself hanging underneath the bar. Your body should be straight with your heels on the ground with your arms fully extended. This will be your starting position."
 },
 "Leg_Extensions": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [],
  "cue": "Using your quadriceps, extend your legs to the maximum as you exhale. Ensure that the rest of the body remains stationary on the seat. Pause a second on the contracted position."
 },
 "Leg_Press": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "calves",
   "glutes",
   "hamstrings"
  ],
  "cue": "Lower the safety bars holding the weighted platform in place and press the platform all the way up until your legs are fully extended in front of you. Tip: Make sure that you do not lock your knees. Your torso and the legs should make a perfect 90-degree angle. This will be your starting position."
 },
 "Lying_Dumbbell_Tricep_Extension": {
  "primary": [
   "triceps"
  ],
  "secondary": [
   "chest",
   "shoulders"
  ],
  "cue": "As you breathe in and you keep the upper arms stationary with the elbows in, slowly lower the weight until the dumbbells are near your ears."
 },
 "Lying_Leg_Curls": {
  "primary": [
   "hamstrings"
  ],
  "secondary": [],
  "cue": "Keeping the torso flat on the bench, ensure your legs are fully stretched and grab the side handles of the machine. Position your toes straight (or you can also use any of the other two stances described on the foot positioning section). This will be your starting position."
 },
 "Machine_Bench_Press": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "Step on the lever provided by the machine since it will help you to bring the handles forward so that you can grab the handles and fully extend the arms."
 },
 "Machine_Preacher_Curls": {
  "primary": [
   "biceps"
  ],
  "secondary": [],
  "cue": "Place the back of your upper arms (your triceps) on the preacher pad provided and grab the handles using an underhand grip (palms facing up). Tip: Make sure that when you place the arms on the pad you keep the elbows in. This will be your starting position."
 },
 "Machine_Shoulder_Military_Press": {
  "primary": [
   "shoulders"
  ],
  "secondary": [
   "triceps"
  ],
  "cue": "Grab the handles to your sides as you keep the elbows bent and in line with your torso. This will be your starting position."
 },
 "One-Arm_Dumbbell_Row": {
  "primary": [
   "middle back"
  ],
  "secondary": [
   "biceps",
   "lats",
   "shoulders"
  ],
  "cue": "Place the right leg on top of the end of the bench, bend your torso forward from the waist until your upper body is parallel to the floor, and place your right hand on the other end of the bench for support."
 },
 "Pallof_Press": {
  "primary": [
   "abdominals"
  ],
  "secondary": [
   "chest",
   "shoulders",
   "triceps"
  ],
  "cue": "With your side to the cable, grab the handle with both hands and step away from the tower. You should be approximately arm's length away from the pulley, with the tension of the weight on the cable."
 },
 "Plank": {
  "primary": [
   "abdominals"
  ],
  "secondary": [],
  "cue": "Keep your body straight at all times, and hold this position as long as possible. To increase difficulty, an arm or leg can be raised."
 },
 "Pullups": {
  "primary": [
   "lats"
  ],
  "secondary": [
   "biceps",
   "middle back"
  ],
  "cue": "As you have both arms extended in front of you holding the bar at the chosen grip width, bring your torso back around 30 degrees or so while creating a curvature on your lower back and sticking your chest out. This is your starting position."
 },
 "Pushups": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "shoulders",
   "triceps"
  ],
  "cue": "Next, lower yourself downward until your chest almost touches the floor as you inhale."
 },
 "Reverse_Flyes": {
  "primary": [
   "shoulders"
  ],
  "secondary": [],
  "cue": "Extend the arms in front of you so that they are perpendicular to the angle of the bench. The legs should be stationary while applying pressure with the ball of your toes. This is the starting position."
 },
 "Romanian_Deadlift": {
  "primary": [
   "hamstrings"
  ],
  "secondary": [
   "calves",
   "glutes",
   "lower back"
  ],
  "cue": "Bend the knees slightly and keep the shins vertical, hips back and back straight. This will be your starting position."
 },
 "Seated_Band_Hamstring_Curl": {
  "primary": [
   "hamstrings"
  ],
  "secondary": [],
  "cue": "Seat yourself on the bench and secure the band behind your ankles, beginning with your legs straight. This will be your starting position."
 },
 "Seated_Cable_Rows": {
  "primary": [
   "middle back"
  ],
  "secondary": [
   "biceps",
   "lats",
   "shoulders"
  ],
  "cue": "Lean over as you keep the natural alignment of your back and grab the V-bar handles."
 },
 "Seated_Leg_Curl": {
  "primary": [
   "hamstrings"
  ],
  "secondary": [],
  "cue": "Place the back of lower leg on top of padded lever (just a few inches under the calves) and secure the lap pad against your thighs, just above the knees. Then grasp the side handles on the machine as you point your toes straight (or you can also use any of the other two stances) and ensure that the legs are fully straight right in front of you. This will be your starting position."
 },
 "Side_Bridge": {
  "primary": [
   "abdominals"
  ],
  "secondary": [
   "shoulders"
  ],
  "cue": "Control both phases of the movement."
 },
 "Side_Lateral_Raise": {
  "primary": [
   "shoulders"
  ],
  "secondary": [],
  "cue": "While maintaining the torso in a stationary position (no swinging), lift the dumbbells to your side with a slight bend on the elbow and the hands slightly tilted forward as if pouring water in a glass. Continue to go up until you arms are parallel to the floor. Exhale as you execute this movement and pause for a second at the top."
 },
 "Split_Squat_with_Dumbbells": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "glutes",
   "hamstrings"
  ],
  "cue": "Hold a dumbbell in each hand, letting them hang at the sides. This will be your starting position."
 },
 "Standing_Barbell_Calf_Raise": {
  "primary": [
   "calves"
  ],
  "secondary": [],
  "cue": "Hold on to the bar using both arms at each side and lift it off the rack by first pushing with your legs and at the same time straightening your torso."
 },
 "Standing_Biceps_Cable_Curl": {
  "primary": [
   "biceps"
  ],
  "secondary": [],
  "cue": "While holding the upper arms stationary, curl the weights while contracting the biceps as you breathe out. Only the forearms should move. Continue the movement until your biceps are fully contracted and the bar is at shoulder level. Hold the contracted position for a second as you squeeze the muscle."
 },
 "Standing_Dumbbell_Calf_Raise": {
  "primary": [
   "calves"
  ],
  "secondary": [],
  "cue": "With the toes pointing either straight (to hit all parts equally), inwards (for emphasis on the outer head) or outwards (for emphasis on the inner head), raise the heels off the floor as you exhale by contracting the calves. Hold the top contraction for a second."
 },
 "Standing_Military_Press": {
  "primary": [
   "shoulders"
  ],
  "secondary": [
   "triceps"
  ],
  "cue": "Slightly bend the knees and place the barbell on your collar bone. Lift the barbell up keeping it lying on your chest. Take a step back and position your feet shoulder width apart from each other."
 },
 "Triceps_Pushdown": {
  "primary": [
   "triceps"
  ],
  "secondary": [],
  "cue": "Standing upright with the torso straight and a very small inclination forward, bring the upper arms close to your body and perpendicular to the floor. The forearms should be pointing up towards the pulley as they hold the bar. This is your starting position."
 },
 "Wide-Grip_Lat_Pulldown": {
  "primary": [
   "lats"
  ],
  "secondary": [
   "biceps",
   "middle back",
   "shoulders"
  ],
  "cue": "Grab the bar with the palms facing forward using the prescribed grip. Note on grips: For a wide grip, your hands need to be spaced out at a distance wider than shoulder width. For a medium grip, your hands need to be spaced out at a distance equal to your shoulder width and for a close grip at a distance smaller than your shoulder width."
 },
 "barbell-rear-lunge": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "glutes"
  ],
  "cue": "Step back with one leg, bend both knees, then return to standing."
 },
 "bird-dog": {
  "primary": [
   "abdominals"
  ],
  "secondary": [
   "glutes",
   "lower back"
  ],
  "cue": "Reach your opposite arm and leg away from each other with your back level."
 },
 "dumbbell-hinge": {
  "primary": [
   "hamstrings"
  ],
  "secondary": [
   "glutes",
   "lower back"
  ],
  "cue": "Slide the weights close to your legs as your hips move back."
 },
 "single-leg-dumbbell-hinge": {
  "primary": [
   "hamstrings"
  ],
  "secondary": [
   "glutes",
   "lower back"
  ],
  "cue": "Keep your hips level as your free leg reaches back."
 },
 "split-squat": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "glutes"
  ],
  "cue": "Keep a staggered stance. Lower the rear knee, then press through the front foot."
 },
 "step-up": {
  "primary": [
   "quadriceps"
  ],
  "secondary": [
   "glutes"
  ],
  "cue": "Place your whole foot on a stable step and drive up through that leg."
 },
 "wall-push-up": {
  "primary": [
   "chest"
  ],
  "secondary": [
   "triceps",
   "shoulders"
  ],
  "cue": "Bend and extend your elbows with your body in one straight line."
 }
};

function movementId(name) {
  const key = String(name).trim().toLowerCase();
  return Object.hasOwn(movementNames, key) ? movementNames[key] : null;
}

class ExerciseDemo extends HTMLElement {
  connectedCallback() {
    if (this.childElementCount) return;
    const name = this.getAttribute('name'), id = movementId(name);
    if (!id) {
      this.mountCustom(name);
      return;
    }
    const frame = document.createElement('div');
    frame.className = 'demo-frame';
    frame.setAttribute('role', 'img');
    frame.setAttribute('aria-label', name + ' start and finish positions');
    frame.style.backgroundImage = 'url("demos/' + id + '.webp")';
    const controls = document.createElement('div');
    controls.className = 'demo-controls';
    const play = document.createElement('button'), next = document.createElement('button');
    play.type = next.type = 'button';
    next.textContent = 'Next position';
    const setPlaying = running => {
      frame.dataset.loop = String(running);
      play.textContent = running ? 'Pause loop' : 'Play loop';
    };
    const position = () => parseFloat(getComputedStyle(frame).backgroundPositionX) > 50 ? 1 : 0;
    play.onclick = () => {
      frame.style.backgroundPositionX = position() * 100 + '%';
      setPlaying(frame.dataset.loop !== 'true');
    };
    next.onclick = () => {
      const target = 1 - position();
      setPlaying(false);
      frame.style.backgroundPositionX = target * 100 + '%';
    };
    setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches && document.body.dataset.hudMotion !== 'off');
    controls.append(play, next);
    this.append(frame, controls);
  }
  disconnectedCallback() {
    if(this.clipURL) {
      URL.revokeObjectURL(this.clipURL);
      this.clipURL=null;
      this.replaceChildren();
    }
  }
  async mountCustom(name) {
    const key=String(name).trim().toLowerCase();
    const stage=document.createElement('div'), label=document.createElement('label');
    const input=document.createElement('input'), status=document.createElement('small');
    input.type='file'; input.accept='video/*';
    label.append('Exercise video on this device',input);
    status.setAttribute('role','status');
    this.replaceChildren(stage,label,status);
    const show=file=>{
      if(this.clipURL)URL.revokeObjectURL(this.clipURL);
      this.clipURL=null;stage.replaceChildren();
      if(!file)return;
      const video=document.createElement('video');this.clipURL=URL.createObjectURL(file);
      video.controls=true;video.muted=true;video.loop=true;video.playsInline=true;
      video.autoplay=!matchMedia('(prefers-reduced-motion: reduce)').matches && document.body.dataset.hudMotion!=='off';
      video.setAttribute('aria-label',name+' demonstration');video.src=this.clipURL;
      stage.append(video);
    };
    async function store(mode,operation){
      const db=await new Promise((resolve,reject)=>{
        const req=chamberDatabase('saiyanNexusExerciseClips14',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('clips');
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      });
      try {
        return await new Promise((resolve,reject)=>{
          const tx=db.transaction('clips',mode),req=operation(tx.objectStore('clips'));
          tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error);
        });
      } finally {db.close()}
    }
    input.disabled=true;
    try {
      const file=await store('readonly',clips=>clips.get(key));
      if(stage.isConnected)show(file);
    }catch{status.textContent='Device video storage is unavailable.'}
    input.disabled=false;
    input.onchange=async()=>{
      const file=input.files[0];if(!file)return;
      const video=document.createElement('video');
      if(file.type&&!video.canPlayType(file.type)){status.textContent='Choose a video format this browser can play.';return}
      input.disabled=true;
      try {
        await store('readwrite',clips=>clips.put(file,key));
        if(stage.isConnected){show(file);status.textContent='Video saved on this device.'}
      }catch{status.textContent='Unable to save this video. Check available device storage.'}
      finally{input.disabled=false}
    };
  }
}
customElements.define('exercise-demo', ExerciseDemo);
