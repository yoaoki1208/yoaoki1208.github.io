/* Internal staffing lock preview. Inclusive calendar dates, not legal eligibility. */
(function(root){
 'use strict';
 function date(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;}
 function validate(a){if(!a.projectId)return '参加案件を選択してください。';if(!date(a.from))return 'ロック開始日を入力してください。';if(a.to&&!date(a.to))return '有効なロック終了日を入力してください。';if(a.to&&a.from>a.to)return 'ロック終了日は開始日以降にしてください。';if(a.status==='released'&&!a.releaseReason?.trim())return '解除した理由を入力してください。';return '';}
 function overlap(a,from,to){if(!date(a.from)||a.to&&!date(a.to)||a.to&&a.from>a.to)return null;return a.from<=to&&(!a.to||a.to>=from);}
 function assess(engineer,projectId,from,to){
  if(!date(from)||!date(to)||from>to)return {state:'invalid',conflicts:[],unknown:[],label:'検討する期間を確認'};
  const active=(engineer.locks||[]).filter(a=>a.status!=='released'&&String(a.projectId)!==String(projectId));
  const conflicts=active.filter(a=>overlap(a,from,to)===true),unknown=active.filter(a=>overlap(a,from,to)===null);
  if(conflicts.length)return {state:'blocked',conflicts,unknown,label:'他案件と重複・選択不可'};
  if(unknown.length||!engineer.placementChecked)return {state:'unknown',conflicts,unknown,label:'配置情報を要確認・選択保留'};
  return {state:'clear',conflicts:[],unknown:[],label:'期間重複なし（資格等は要確認）'};
 }
 function current(engineer,today){
  const active=(engineer.locks||[]).filter(a=>a.status!=='released');
  if(active.some(a=>overlap(a,today,today)===true))return 'ロック中・他案件参加不可';
  if(active.some(a=>overlap(a,today,today)===null)||!engineer.placementChecked)return '配置情報を要確認';
  if(active.some(a=>a.from>today))return '今後のロック予定あり';
  return '有効なロックなし';
 }
 const api={date,validate,overlap,assess,current};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EngineerLocks=api;
})(typeof window==='undefined'?globalThis:window);
