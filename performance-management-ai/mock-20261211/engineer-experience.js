/* Confirmed identity and participation records are the source of engineer experience. */
(function(root){
 const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 function project(records,engineerId){const rows=new Map();for(const r of records){if(r.engineerId!==engineerId||!r.identityConfirmed)continue;let status='要確認';if(r.state==='planned')status='参加予定';if(r.state==='active')status='工事参加中';if(r.state==='cancelled')status='参加取消';if(r.state==='completed'&&r.completionConfirmed&&valid(r.from)&&valid(r.to)&&r.from<=r.to&&r.role&&r.evidence)status='工事実績';const row={...r,status};const key=r.id;if(!key)continue;const old=rows.get(key);if(!old||(Number(r.revision)||0)>(Number(old.revision)||0))rows.set(key,row);}return [...rows.values()];}
 const api={project,valid};if(typeof module!=='undefined')module.exports=api;else root.EngineerExperience=api;
})(typeof window!=='undefined'?window:globalThis);
