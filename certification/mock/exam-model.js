export const durationMinutes=lv=>lv==='A2'?105:80;
export function readingParts(mock){const rows=[['Reading · Main passage',mock.lt,mock.lq]];if(Array.isArray(mock.lq2))rows.push(['Reading · Additional passage',mock.lt2,mock.lq2]);rows.push(['Reading · Signs and notices',mock.ln,mock.lnq]);if(Array.isArray(mock.leq))rows.push(['Reading · Message',mock.le,mock.leq]);return rows}
export function listeningParts(mock){return mock.hoer_tracks.map(x=>[x.t,x.f,x.s,x.q])}
export function answerKey(mock){const parts=readingParts(mock),audio=listeningParts(mock),keys={};for(let i=0;i<parts.length;i++)for(let j=0;j<parts[i][2].length;j++)keys['r-'+i+'-'+j]=parts[i][2][j][2];for(let i=0;i<audio.length;i++)for(let j=0;j<audio[i][3].length;j++)keys['h-'+i+'-'+j]=audio[i][3][j][2];return keys}
export function countAnswers(answers){return Object.values(answers||{}).filter(x=>Number.isInteger(x)).length}
export function grade(mock,answers){let readCorrect=0,listenCorrect=0,readTotal=0,listenTotal=0;for(const [k,v] of Object.entries(answerKey(mock))){if(k.startsWith('r-')){readTotal++;if(answers[k]===v)readCorrect++}else{listenTotal++;if(answers[k]===v)listenCorrect++}}return {readCorrect,listenCorrect,readTotal,listenTotal,readingPoints:25*readCorrect/readTotal,listeningPoints:25*listenCorrect/listenTotal}}
export function secondsRemaining(session,now=Date.now()){return Math.max(0,Math.ceil((session.deadline-now)/1000))}
export function overall(grade,w,s){if(w===null||s===null)return null;let written=grade.readingPoints+grade.listeningPoints+w,oral=s,total=written+oral;return {total,written,oral,meetsPracticeThreshold:total>=60} }
// Strictly validate persisted exam state; retain original identifiers and schema version.
export function validateAttempt(raw,mock,id,practice=false){
 if(!raw||raw.version!==1||raw.id!==id||!['running','submitted','expired'].includes(raw.status)||!Number.isFinite(raw.startedAt)||raw.startedAt<0||(!practice&&(!Number.isFinite(raw.deadline)||raw.deadline!==raw.startedAt+durationMinutes(mock.lvl)*60000))||!raw.answers||typeof raw.answers!=='object'||Array.isArray(raw.answers)||!Array.isArray(raw.writing)||raw.writing.length!==2||raw.writing.some(x=>typeof x!=='string'||x.length>12000))return null;
 const practiceStart=practice&&Number.isFinite(raw.practiceClockStartedAt)&&raw.practiceClockStartedAt>=raw.startedAt&&raw.deadline===raw.practiceClockStartedAt+durationMinutes(mock.lvl)*60000?raw.practiceClockStartedAt:null;
 const options={};readingParts(mock).forEach((p,i)=>p[2].forEach((q,j)=>options[`r-${i}-${j}`]=q[1].length));listeningParts(mock).forEach((p,i)=>p[3].forEach((q,j)=>options[`h-${i}-${j}`]=q[1].length));
 const answers=Object.fromEntries(Object.entries(raw.answers).filter(([k,v])=>Object.hasOwn(options,k)&&Number.isInteger(v)&&v>=0&&v<options[k]));
 const score=x=>Number.isInteger(x)&&x>=0&&x<=25?x:null;
 const flags=Array.isArray(raw.flags)?[...new Set(raw.flags.filter(k=>Object.hasOwn(options,k)))]:[];
 return {version:1,id,audioMode:!practice&&raw.audioMode==='bundled'?'bundled':null,status:raw.status,startedAt:raw.startedAt,deadline:practice&&practiceStart===null?null:raw.deadline,practiceClockStartedAt:practiceStart,endedAt:Number.isFinite(raw.endedAt)?raw.endedAt:null,answers,writing:raw.writing.slice(),selfScores:{writing:score(raw.selfScores?.writing),speaking:score(raw.selfScores?.speaking)},activeSection:Number.isInteger(raw.activeSection)?Math.max(0,Math.min(3,raw.activeSection)):0,flags};
}
