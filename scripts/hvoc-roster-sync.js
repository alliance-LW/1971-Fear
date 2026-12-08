async function main(){
  const farm=process.env.FARMOPS_API_KEY, key=process.env.REGISTRATION_API_KEY;
  if(!farm||!key)throw Error('Missing required API secret');
  const res=await fetch('https://www.lastwar.farm/api/v1/alliance/members',{headers:{Authorization:'Bearer '+farm,Accept:'application/json'},signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error('FarmOps HTTP '+res.status);
  const body=await res.json(), rows=body.data??body;
  if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.status!=='string'||(r.status==='ACTIVE'&&(typeof r.name!=='string'||!r.name.trim()))))throw Error('Invalid FarmOps roster');
  const excluded=new Set(['sadaji','lord dark helmet']);
  const names=rows.filter(r=>r.status==='ACTIVE'&&!excluded.has(r.name.replace(/\s+/g,' ').trim().toLowerCase())).map(r=>r.name.trim());
  const members=[...new Map(names.map(n=>[n.toLowerCase(),n])).values()];
  if(members.length<20||members.length>200)throw Error('Unexpected active roster size');
  const sync=await fetch('https://hvoc-registration.coldirondavid.workers.dev/api/sync-roster',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({members}),signal:AbortSignal.timeout(30000)});
  if(!sync.ok)throw Error('Roster synchronization HTTP '+sync.status);
  const result=await sync.json();
  if(result.success!==true||result.activeCommanders!==members.length)throw Error('Unexpected synchronization response');
  console.log('Roster synchronized: '+result.previousActive+' previous, '+result.activeCommanders+' active commanders');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
