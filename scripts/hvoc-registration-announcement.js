const token=process.env.HVOC_REGISTRATION_BOT_TOKEN;
if(!token)throw Error('Missing bot token');
const base='https://discord.com/api/v10', channel='/channels/1579936933415624774';
const marker='HVOC PLAYER REGISTRATION';
const content='**'+marker+'**\nRegister your Last War commander name to receive personalized train reminders.\n\n1. Type /register in this channel and select the HVOC Registration command.\n2. Type part of your commander name, then select the correct result.\n3. Submit and wait for Leadership approval.\n4. Use /profile to check your registration status.\n\nApproved conductors and VIPs can receive mentions at 60, 30 and 5 minutes before departure and at departure. Enable Discord notifications for this channel to receive alerts.\nIf your commander name changes, contact Leadership. Do not register another player.\nTrain schedule: https://1971fear.com/train-7-day.html';
async function api(path,method='GET',body){
 const res=await fetch(base+path,{method,headers:{Authorization:'Bot '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error(method+' '+path+' HTTP '+res.status);
 return res.status===204?null:res.json();
}
async function main(){
 const bot=await api('/users/@me');
 const pins=await api(channel+'/pins');
 const recent=await api(channel+'/messages?limit=100');
 const existing=[...pins,...recent].find(m=>m.author?.id===bot.id&&m.content?.startsWith('**'+marker+'**'));
 const payload={content,allowed_mentions:{parse:[]}};
 const msg=existing?await api(channel+'/messages/'+existing.id,'PATCH',payload):await api(channel+'/messages','POST',payload);
 console.log('Announcement message ID: '+msg.id);
 if(!msg.pinned)await api(channel+'/pins/'+msg.id,'PUT');
 console.log('Announcement pinned successfully');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
