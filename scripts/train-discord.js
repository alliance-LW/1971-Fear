const fs=require('fs');
const roster=JSON.parse(fs.readFileSync('data/train-7-day.json'));
const now=new Date(Date.now()-7200000);
const minute=now.getUTCHours()*60+now.getUTCMinutes();
const test=process.env.TRAIN_TEST==='true';
const statePath='data/train-notice-state.json';
const state=fs.existsSync(statePath)?JSON.parse(fs.readFileSync(statePath)): {};
const mapping=JSON.parse(process.env.TRAIN_DISCORD_USER_MAP || '{}');
const lookup=name=>{const key=Object.keys(mapping).find(k=>k.trim().toLowerCase()===name.trim().toLowerCase());const id=key&&mapping[key];return typeof id==='string'&&/^\d{17,20}$/.test(id)?id:null;};
async function send(content,users=[]){const url=process.env.TRAIN_DISCORD_WEBHOOK_URL;if(!url)throw Error('Missing webhook secret');const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content,allowed_mentions:{parse:[],users:[...new Set(users.filter(Boolean))]}})});if(!res.ok)throw Error('Discord HTTP '+res.status);}
async function main(){
if(test){
for(const train of [1,2]){
const date=new Date(now);if(train===1)date.setUTCDate(date.getUTCDate()+1);
const day=date.toISOString().slice(0,10);
const row=roster.days.find(x=>x.date===day)||roster.days[0];
const a=train===1?row:row?.train2;
if(!a?.conductor?.primary||!a?.vip?.primary)throw Error('Missing test assignment for train '+train);
const slot=x=>x.primary+(x.rank?' — Rank #'+x.rank:'');
await send('🚂 **TEST ONLY — TRAIN '+train+' — 30 MINUTE REMINDER**\nSample roster date: '+row.date+' | Departure: '+(train===1?'00:00':'15:00')+' server time\nConductor: '+slot(a.conductor)+'\nVIP: '+slot(a.vip)+'\nTEST ONLY — No player action required.\nhttps://1971fear.com/train-7-day.html');
}return;}

for(const [train,departure] of [[1,0],[2,900]])for(const lead of [60,30,5,0]){
const target=(departure-lead+1440)%1440;
const elapsed=(minute-target+1440)%1440;
if(elapsed>=5)continue;
const date=new Date(now);if(minute>=target&&target>departure)date.setUTCDate(date.getUTCDate()+1);
const day=date.toISOString().slice(0,10);const row=roster.days.find(x=>x.date===day);const a=train===1?row:row?.train2;if(!a?.conductor?.primary||!a?.vip?.primary)continue;
const key=[day,train,lead].join(':');if(state[key])continue;
const slot=s=>s.primary+(s.rank?' — Rank #'+s.rank:'')+(lookup(s.primary)?' <@'+lookup(s.primary)+'>':'');
await send('🚂 **TRAIN '+train+' — '+(lead?lead+' MINUTE REMINDER':'DEPARTURE NOW')+'**\nServer date: '+day+' | Departure: '+(train===1?'00:00':'15:00')+'\nConductor: '+slot(a.conductor)+'\nVIP: '+slot(a.vip)+'\n'+(lead<=30?'Be online now and remain until the train reaches Gold.':'Prepare for departure.')+'\nhttps://1971fear.com/train-7-day.html',[lookup(a.conductor.primary),lookup(a.vip.primary)]);
state[key]=true;fs.writeFileSync(statePath,JSON.stringify(state,null,2)+'\n');
}}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
