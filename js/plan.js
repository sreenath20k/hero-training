// ============================================================
// plan.js: YOUR TRAINING PROGRAM AS DATA
// Edit this file to change exercises, sets, reps, rest or the split.
// No UI code lives here, so changing the plan never breaks your logs.
// ============================================================
// Exercise   id: [name, [equipment ids], {muscle: set credit}, kg increment, form cue]
// Slot       [[exercise ids (first one your gym has is used)], sets, low reps, high reps, rest seconds, unit]
//            unit: omitted = reps, 'leg' = reps per leg, 's' = seconds, 'side' = seconds per side
// Never rename an exercise id you have already logged; add a new id instead.
export const EQ={bb:'Barbell & plates',rack:'Squat rack / stands',bench:'Adjustable bench',db:'Dumbbells',ez:'EZ curl bar',cable:'Cable / pulley station',lat:'Lat pulldown',pull:'Pull-up bar',dip:'Dip bars',legm:'Leg curl / extension machine'};
export const EQ_DEF={bb:true,rack:true,bench:true,db:true,ez:true,cable:true,lat:true,pull:true,dip:true,legm:false};
export const MUS={chest:['Chest',10,16],back:['Back (lats, mid)',12,18],shoulders:['Shoulders',8,14],rear:['Rear delts',6,10],traps:['Traps',3,8],biceps:['Biceps',8,12],triceps:['Triceps',8,12],quads:['Quads',10,16],hams:['Hamstrings',8,12],glutes:['Glutes',8,14],calves:['Calves',6,10],abs:['Core',6,12]};
// id: [name, equipment, muscles, kg increment, cue]
export const X={
bench:['Barbell bench press',['bb','bench'],{chest:1,triceps:.5,shoulders:.5},2.5,'Pinch shoulder blades, feet planted, touch lower chest, press up and slightly back.'],
dbbench:['Dumbbell bench press',['db','bench'],{chest:1,triceps:.5,shoulders:.5},2.5,'Elbows about 45° from your body, deep stretch at the bottom.'],
pushup:['Push-up (weighted if easy)',[],{chest:1,triceps:.5},0,'Body in one line, chest to the floor, full lockout.'],
incdb:['Incline dumbbell press',['db','bench'],{chest:1,shoulders:.5,triceps:.5},2.5,'Bench at 30°. Lower to upper chest, don\'t flare elbows.'],
incbb:['Incline barbell press',['bb','bench'],{chest:1,shoulders:.5,triceps:.5},2.5,'Bench at 30°. Bar touches just under the collarbone.'],
dbohp:['Seated dumbbell shoulder press',['db','bench'],{shoulders:1,triceps:.5},2.5,'Bench upright, ribs down, press to just short of touching.'],
ohp:['Standing barbell overhead press',['bb'],{shoulders:1,triceps:.5},2.5,'Squeeze glutes, bar over mid-foot, head through at the top.'],
cfly:['Cable fly (low to high)',['cable'],{chest:1},2.5,'Slight elbow bend, hands meet at chin height, feel the stretch.'],
dbfly:['Dumbbell fly',['db','bench'],{chest:1},2.5,'Lower slowly until you feel a stretch, don\'t go heavy.'],
lat:['Dumbbell lateral raise',['db'],{shoulders:1},1,'Lead with the elbows, stop at shoulder height, 2 s down.'],
clat:['Cable lateral raise',['cable'],{shoulders:1},2.5,'Cable behind you, raise out to the side, constant tension.'],
ohte:['Overhead dumbbell triceps extension',['db'],{triceps:1},2.5,'Elbows pointing up, lower behind the head for a deep stretch.'],
cohte:['Cable overhead triceps extension',['cable'],{triceps:1},2.5,'Face away from the stack, elbows by your ears.'],
pushd:['Rope / bar pushdown',['cable'],{triceps:1},2.5,'Elbows pinned to your sides, full lockout every rep.'],
dips:['Dips',['dip'],{triceps:1,chest:.5},2.5,'Stay fairly upright for triceps, shoulders down.'],
bdip:['Bench dips',['bench'],{triceps:1},0,'Hands on the bench edge, elbows straight back.'],
cgbench:['Close-grip bench press',['bb','bench'],{triceps:1,chest:.5},2.5,'Hands shoulder-width, elbows tucked.'],
skull:['EZ-bar skull crusher',['ez','bench'],{triceps:1},2.5,'Lower the bar behind your head, not to your forehead.'],
dbskull:['Dumbbell skull crusher',['db','bench'],{triceps:1},2.5,'Palms facing each other, elbows still.'],
pullup:['Pull-up',['pull'],{back:1,biceps:.5},2.5,'Dead hang start, chest to the bar, no swinging. Add weight once you hit the top of the range.'],
latpd:['Lat pulldown',['lat'],{back:1,biceps:.5},2.5,'Pull to upper chest, elbows down to your pockets.'],
negpull:['Negative pull-up (5 s down)',['pull'],{back:1,biceps:.5},0,'Jump to the top, lower for 5 seconds.'],
bbrow:['Barbell row',['bb'],{back:1,rear:.5,biceps:.5},2.5,'Hinge to about 45°, pull to the belly button, no jerking.'],
dbrow:['One-arm dumbbell row',['db','bench'],{back:1,biceps:.5},2.5,'Knee and hand on the bench, pull the elbow to your hip.'],
csrow:['Chest-supported dumbbell row',['db','bench'],{back:1,rear:.5},2.5,'Lie face down on a 30° bench, squeeze shoulder blades at the top.'],
cabrow:['Seated cable row',['cable'],{back:1,biceps:.5},2.5,'Tall chest, pull to the stomach, let the shoulders stretch forward.'],
facepull:['Face pull',['cable'],{rear:1,traps:.5},2.5,'Rope at face height, pull apart toward the ears, thumbs back.'],
rdfly:['Bent-over rear-delt fly',['db'],{rear:1},1,'Light weight, arms out wide, pinkies up.'],
shrug:['Dumbbell shrug',['db'],{traps:1},2.5,'Straight up, pause 1 s at the top, no rolling.'],
bbshrug:['Barbell shrug',['bb'],{traps:1},5,'Straight up, pause 1 s at the top.'],
bbcurl:['Barbell curl',['bb'],{biceps:1},2.5,'Elbows still, no hip swing, 2 s down.'],
ezcurl:['EZ-bar curl',['ez'],{biceps:1},2.5,'Elbows still, full stretch at the bottom.'],
dbcurl:['Dumbbell curl',['db'],{biceps:1},1,'Twist the palm up as you lift.'],
hammer:['Hammer curl',['db'],{biceps:1},1,'Thumbs up, trains the brachialis and forearms.'],
inccurl:['Incline dumbbell curl',['db','bench'],{biceps:1},1,'Bench at 45°, arms hang straight down, big stretch.'],
squat:['Barbell back squat',['bb','rack'],{quads:1,glutes:.5},5,'Brace hard, knees track over toes, hips below knees if mobility allows.'],
goblet:['Goblet squat',['db'],{quads:1,glutes:.5},2.5,'Hold the dumbbell at your chest, sit down between your heels.'],
fsquat:['Barbell front squat',['bb','rack'],{quads:1,glutes:.5},5,'Elbows high, torso upright.'],
bss:['Bulgarian split squat',['db','bench'],{quads:1,glutes:1},2.5,'Rear foot on the bench, front foot far enough that the heel stays down. Your leg-press replacement.'],
rdl:['Romanian deadlift',['bb'],{hams:1,glutes:1},5,'Soft knees, push the hips back, bar slides down the thighs, flat back.'],
dbrdl:['Dumbbell Romanian deadlift',['db'],{hams:1,glutes:1},2.5,'Hips back, dumbbells close to the legs, flat back.'],
legext:['Leg extension',['legm'],{quads:1},2.5,'Pause 1 s at the top.'],
hegob:['Heel-elevated goblet squat',['db'],{quads:1},2.5,'Heels on a plate, knees travel forward, upright torso, slow down.'],
calf:['Single-leg dumbbell calf raise',['db'],{calves:1},2.5,'Stand on a step, full stretch at the bottom, 1 s pause at the top.'],
bbcalf:['Standing barbell calf raise',['bb','rack'],{calves:1},5,'Toes on a plate, full range.'],
scalf:['Seated calf raise (dumbbells on knees)',['db','bench'],{calves:1},2.5,'Toes on a plate, slow, full range.'],
hkr:['Hanging knee raise',['pull'],{abs:1},0,'Curl the pelvis up, don\'t swing. Move to straight legs when easy.'],
llr:['Lying leg raise',[],{abs:1},0,'Lower back pressed down.'],
plank:['Plank',[],{abs:1},0,'Squeeze glutes and abs, straight line.'],
splank:['Side plank',[],{abs:1},0,'Hips high, stacked feet.'],
dl:['Conventional deadlift',['bb'],{hams:1,glutes:1,back:.5},5,'Bar over mid-foot, brace, push the floor away, lock out with glutes.'],
dbdl:['Dumbbell deadlift',['db'],{hams:1,glutes:1},2.5,'Dumbbells beside the feet, flat back, stand tall.'],
hipthrust:['Barbell hip thrust',['bb','bench'],{glutes:1,hams:.5},5,'Upper back on the bench, chin tucked, 1 s squeeze at the top. Use a pad.'],
dbthrust:['Dumbbell hip thrust',['db','bench'],{glutes:1,hams:.5},2.5,'Heavy dumbbell on the hips, pause at the top.'],
legcurl:['Lying leg curl',['legm'],{hams:1},2.5,'Hips pressed down, slow lowering.'],
slrdl:['Single-leg dumbbell RDL',['db'],{hams:1,glutes:.5},2.5,'Hinge on one leg, back leg in line with the torso.'],
sliderc:['Towel leg curl (on a smooth floor)',[],{hams:1},0,'Hips up, slide heels in and out slowly.'],
revlunge:['Dumbbell reverse lunge',['db'],{quads:1,glutes:1},2.5,'Step back, front shin vertical, drive through the front heel.'],
crunch:['Cable crunch',['cable'],{abs:1},2.5,'Kneel, crunch ribs toward the hips, don\'t sit back.'],
wcrunch:['Weighted crunch',['db'],{abs:1},1,'Plate or dumbbell on the chest, slow.'],
};
// slot: [alternatives, sets, low, high, rest seconds, unit]
export const DAYS={
1:{t:'Push',f:'Chest, shoulders, triceps',sl:[[['bench','dbbench','pushup'],4,5,8,150],[['incdb','incbb','pushup'],3,8,12,120],[['dbohp','ohp'],3,8,12,120],[['cfly','dbfly'],3,12,15,75],[['lat','clat'],4,12,20,60],[['ohte','cohte'],3,10,15,75],[['pushd','dips','bdip'],3,10,15,60]]},
2:{t:'Pull',f:'Back, rear delts, biceps',sl:[[['pullup','latpd','negpull'],4,6,10,150],[['bbrow','dbrow','cabrow'],4,6,10,120],[['cabrow','csrow','dbrow'],3,10,12,90],[['facepull','rdfly'],3,15,20,60],[['shrug','bbshrug'],3,10,15,60],[['bbcurl','ezcurl','dbcurl'],3,8,12,75],[['hammer'],3,10,12,60]]},
3:{t:'Legs A',f:'Quads first, then hamstrings, calves, core',sl:[[['squat','goblet'],4,5,8,180],[['bss'],3,8,12,90,'leg'],[['rdl','dbrdl'],3,8,10,120],[['legext','hegob'],3,12,15,75],[['calf','bbcalf'],4,10,15,60,'leg'],[['hkr','llr'],3,10,15,60],[['plank'],3,30,60,45,'s']]},
4:{t:'Upper',f:'Shoulders, back, chest, arms',sl:[[['ohp','dbohp'],4,5,8,150],[['csrow','dbrow','cabrow'],3,8,12,90],[['incbb','incdb'],3,6,10,120],[['latpd','pullup','negpull'],3,8,12,90],[['rdfly','facepull'],3,15,20,60],[['inccurl','dbcurl'],3,10,12,60],[['skull','dbskull','cgbench'],3,10,12,75]]},
5:{t:'Legs B',f:'Hamstrings & glutes first, then quads, calves, core',sl:[[['dl','dbdl'],3,4,6,180],[['fsquat','goblet'],3,8,10,120],[['hipthrust','dbthrust'],3,8,12,90],[['legcurl','slrdl','sliderc'],3,10,12,75],[['revlunge'],2,10,12,75,'leg'],[['scalf'],3,15,20,45],[['crunch','wcrunch'],3,12,15,45],[['splank'],2,30,45,30,'side']]},
};
export const RUN=[['Run 2 min / walk 1 min × 8 (24 min)','Rest, or a 30 min brisk walk'],['Run 3 min / walk 1 min × 6 (24 min)','Rest, or a 30 min brisk walk'],['Run 5 min / walk 1 min × 4 (24 min)','15 min easy continuous run'],['20 min easy, no walking','Rest, or a 30 min brisk walk'],['25 min easy','10 min easy, then 6 × (30 s quick / 90 s walk), 5 min easy'],['20 min easy (lighter week)','Rest'],['30 min easy (about 5 km)','10 min easy, then 6 × (1 min quick / 2 min easy), 5 min easy'],['5 km easy, your first continuous 5K','20 min easy'],['35–45 min easy long run','10 min easy, then 6–8 × (1 min quick / 2 min easy), or rest']];
export const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
