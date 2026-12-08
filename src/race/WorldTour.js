// APEX: THE OPEN ROAD — a narrative campaign on the original four baked worlds.
// Original stage IDs remain stable so existing player records migrate automatically.
const stage=(id,world,name,description,briefing,ending,mode,laps,goal)=>Object.freeze({id,world,name,description,briefing,ending,mode,laps,goal:Object.freeze(goal)});
export const STAGES=Object.freeze([
 stage('neo_tazader','neo_tazader','01 • Midnight Rush','CHAPTER I / PROVING GROUND','Mara: You want a seat in the Apex League? Follow the city lights. Bring the car home in one piece.','Mara: You made it. The League is watching now.','SPRINT',1,{type:'speed',value:150}),
 stage('chiang_tung','chiang_tung','02 • Mountain Ascent','CHAPTER I / THE CLIMB','Mara: The mountains separate the fast from the fearless. Find your rhythm through the bends.','Mara: Not bad. Our next stop is the coast.','SPRINT',1,{type:'drift',value:30}),
 stage('curitiba','curitiba','03 • Coastal Velocity','CHAPTER II / THE CONTENDER','Rival Kade: Heard you have a fast car. Prove it on the waterfront.','Kade: Maybe you belong in the League after all.','SPRINT',1,{type:'speed',value:175}),
 stage('nantwich','nantwich','04 • Final Run','CHAPTER II / QUALIFIER','Mara: Narrow roads, no room for mistakes. Finish the qualifier and earn your shot at the finals.','Mara: Qualified. Now the real championship begins.','SPRINT',1,{type:'drift',value:40}),
 stage('neo_afterdark','neo_tazader','05 • After Dark','CHAPTER III / THE LEAGUE','Kade: Back where it started. Two passes through the city, no shortcuts.','Mara: One round down. Keep your focus.','ENDURANCE',2,{type:'nearMiss',value:2}),
 stage('mountain_trial','chiang_tung','06 • Edge of Control','CHAPTER III / THE LEAGUE','Mara: This is the technical round. Carry your momentum, control the slide.','Kade: Your line through the mountains was impressive.','DRIFT TRIAL',1,{type:'drift',value:100}),
 stage('coastal_qualifier','curitiba','07 • Horizon Breaker','CHAPTER IV / THE FINAL','Kade: One last sprint before the finale. Let the road decide.','Mara: Final round unlocked. Finish what you started.','SPEED TRIAL',1,{type:'speed',value:190}),
 stage('apex_finale','nantwich','08 • The Apex','CHAPTER IV / THE FINAL','Mara: Every road led here. Two laps, one finish. Become the driver they remember.','Mara: Champion. The open road is yours.','ENDURANCE',2,{type:'drift',value:120})
]);
const STORAGE_KEY='apex.worldTour.v1';
export function readTour(storage){
 try{const raw=JSON.parse(storage?.getItem(STORAGE_KEY)||'{}'),times={};
 for(const s of STAGES){const v=raw?.[s.id];if(Number.isFinite(v)&&v>0)times[s.id]=v;}return times;}catch(_){return {};}
}
export function isUnlocked(index,times){return Number.isInteger(index)&&index>=0&&index<STAGES.length&&STAGES.slice(0,index).every(s=>Number.isFinite(times[s.id])&&times[s.id]>0);}
export function recordResult(times,id,seconds,storage){
 const index=STAGES.findIndex(s=>s.id===id);if(!isUnlocked(index,times)||!Number.isFinite(seconds)||seconds<=0)return times;
 const previous=times[id],next={...times,[id]:Number.isFinite(previous)?Math.min(previous,seconds):seconds};
 try{storage?.setItem(STORAGE_KEY,JSON.stringify(next));}catch(_){}return next;
}
export function goalLabel(goal){if(!goal)return '';return goal.type==='speed'?`Reach ${goal.value} km/h`:goal.type==='drift'?`Drift ${goal.value} m`:`Complete ${goal.value} clean near misses`;}
export function goalProgress(goal,stats={}){if(!goal)return 0;return Math.max(0,Math.min(1,(Number(stats[goal.type])||0)/goal.value));}
export function makeStageEvent(index,baseEvent){
 const s=STAGES[index];if(!s||!baseEvent?.checkpoints?.length)throw new Error('World Tour stage is not available');
 return {...baseEvent,id:'tour_'+s.id,name:s.name,laps:s.laps,tourStage:s.id,briefing:s.briefing,ending:s.ending,goal:s.goal,mode:s.mode,weather:['neo_afterdark','apex_finale'].includes(s.id)?'rain':'clear'};
}
