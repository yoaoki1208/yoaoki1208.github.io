/* Ordered workflow and engineer master preview. Fictional data, memory only. */
(() => {
 'use strict';
 const flow=[['cases/list','案件・公告確認'],['engineer-master','技術者配置・台帳'],['proposal','AI技術提案'],['bidding','応札・開札'],['construction','契約・施工'],['work-records','工事実績']];
 const support=[['cases/tasks','工事タスク'],['files','工事別フォルダ'],['knowledge','ナレッジ']];
 const custom=new Set(['engineer-master','bidding','construction','work-records']);
 let engineers=[{id:'ENG-001',name:'技術者 A',employee:'E-001',department:'工事部 A',qualification:'1級土木施工管理技士（架空例）',expires:'',experience:'道路工事／現場代理人（架空例）',assignment:'配置予定は未確認',from:'',to:'',evidence:'資格証・CORINS原本は未登録',verified:'未確認',revision:1,history:[]},{id:'ENG-002',name:'技術者 B',employee:'E-002',department:'工事部 B',qualification:'資格は未登録',expires:'',experience:'河川工事の従事実績（要照合）',assignment:'配置予定は未確認',from:'',to:'',evidence:'未登録',verified:'未確認',revision:1,history:[]}];
 engineers[0].qualifications=[{name:'1級土木施工管理技士（架空例）',number:'DEMO-Q001',expiryKind:'unknown',expires:'',evidence:'資格証の照合待ち',verified:'未確認',photos:[]},{name:'資格例 B',number:'DEMO-Q002',expiryKind:'date',expires:'2027-06-30',evidence:'講習修了証の照合待ち',verified:'未確認',photos:[]}];
 engineers[1].qualifications=[];
 engineers[0].locks=[{projectId:'4',from:'2026-12-01',to:'2027-01-31',status:'active',reason:'応札予定・配置確保（架空例）',releaseReason:''}];engineers[0].placementChecked=true;
 engineers[1].locks=[{projectId:'2',from:'2027-02-01',to:'2027-03-31',status:'active',reason:'施工配置予定（架空例）',releaseReason:''}];engineers[1].placementChecked=true;
 // Structured fictional knowledge and project participation records, not name matching.
 let participation=[
 {id:'KN-DEMO-001',projectId:'HIST-001',projectName:'過去の道路改良工事（架空）',engineerId:'ENG-001',identityConfirmed:true,role:'現場代理人',from:'2025-04-01',to:'2025-12-20',state:'completed',completionConfirmed:true,evidence:'ナレッジ／完成記録 DEMO-001（架空・本人照合済みの例）',source:'ナレッジ',revision:1,history:[]},
 {id:'PA-DEMO-001',projectId:'4',projectName:'',engineerId:'ENG-001',identityConfirmed:true,role:'監理技術者（架空例）',from:'2026-12-01',to:'2027-01-31',state:'active',completionConfirmed:false,evidence:'配置記録 DEMO-002（架空）',source:'案件の参加記録',revision:1,history:[]},
 {id:'PA-DEMO-002',projectId:'2',projectName:'',engineerId:'ENG-002',identityConfirmed:true,role:'担当技術者（架空例）',from:'2027-02-01',to:'2027-03-31',state:'planned',completionConfirmed:false,evidence:'配置予定 DEMO-003（架空）',source:'案件の参加記録',revision:1,history:[]}
 ];
 function experienceHTML(person){const rows=window.EngineerExperience.project(participation,person.id);return `<div class="experience-auto"><h3>自動反映：参加状況・工事実績</h3><p class="muted">本人照合済みのナレッジ・参加記録と連動。完了登録前は実績に含めません。</p>${rows.map(r=>`<div class="engineer-qual"><strong>${e(r.projectName||projectName(r.projectId))}</strong> <span class="badge ${r.status==='工事実績'?'green':'amber'}">${e(r.status)}</span><p>${e(r.role)} / ${e(r.from||'未設定')} ～ ${e(r.to||'終了未定')}</p><small>出典：${e(r.source)} / ${e(r.evidence)} / ${e(r.id)} v${r.revision}</small></div>`).join('')||'<p>本人照合済みの参加記録はありません。</p>'}<button type="button" data-flow-route="knowledge">ナレッジ・参加記録を確認 →</button></div>`;}
 function participationPanel(){return `<section class="wf-box participation-panel"><div class="wf-box-head"><div><h2>技術者の参加記録・実績連動</h2><p>ナレッジと案件の記録を、技術者台帳へ自動反映します。</p></div><button class="primary" data-participation-new>＋ 参加記録を登録</button></div><div class="flow-content"><div class="flow-note">架空の操作例・画面内のみ。参加予定 → 工事参加中 → 完了確認後に工事実績。AIによる原本抽出・正式DB連携は未接続です。</div>${participation.map(r=>{const person=engineers.find(x=>x.id===r.engineerId);const projected=window.EngineerExperience.project([r],r.engineerId)[0];return `<div class="flow-item"><div><strong>${e(r.projectName||projectName(r.projectId))}</strong><p>${e(person?.name||'未紐づけ')} / ${e(r.role)} <span class="badge">${e(projected?.status||'本人照合待ち')}</span></p><small>${e(r.from)} ～ ${e(r.to||'終了未定')} / ${e(r.source)} / ${e(r.id)} v${r.revision}</small></div><button data-participation-edit="${e(r.id)}">参加・完了記録を編集</button></div>`;}).join('')}</div></section>`;}
 function participationEditor(id){const original=participation.find(r=>r.id===id);const r=original||{engineerId:engineers[0]?.id,projectId:String(current),role:'',from:'',to:'',state:'planned',evidence:'',identityConfirmed:false,completionConfirmed:false};
 showModal(`<div class="flow-master"><h2>参加・完了記録</h2><p>架空情報のみ。本人を照合し、工事完了時は実際の従事期間と根拠を記録してください。</p><form id="participation-form"><label>技術者<select name="engineerId">${engineers.map(x=>`<option value="${x.id}" ${x.id===r.engineerId?'selected':''}>${e(x.name)} / ${e(x.employee)}</option>`).join('')}</select></label>${original?`<p>対象工事：${e(r.projectName||projectName(r.projectId))}</p>`:`<label>案件<select name="projectId">${db.projects.map(x=>`<option value="${x.id}" ${String(x.id)===r.projectId?'selected':''}>${e(x.name)}</option>`).join('')}</select></label>`}<label>担当役職<input name="role" required maxlength="100" value="${e(r.role)}"></label><div class="flow-grid"><label>従事開始日<input type="date" name="from" required value="${e(r.from)}"></label><label>従事終了日・予定日<input type="date" name="to" value="${e(r.to)}"></label></div><label>参加状態<select name="state">${[['planned','参加予定'],['active','工事参加中'],['completed','工事完了'],['cancelled','参加取消']].map(([v,t])=>`<option value="${v}" ${v===r.state?'selected':''}>${t}</option>`).join('')}</select></label><label>根拠資料の参照箇所<input name="evidence" required maxlength="300" value="${e(r.evidence)}"></label><label class="lock-check"><input type="checkbox" name="identityConfirmed" ${r.identityConfirmed?'checked':''}>技術者ID・本人の対応を照合済み</label><label class="lock-check"><input type="checkbox" name="completionConfirmed" ${r.completionConfirmed?'checked':''}>工事完了と実際の従事終了日を確認済み</label><p class="flow-error" id="participation-error" role="alert"></p><button type="button" data-close>キャンセル</button><button class="primary">記録して台帳へ自動反映</button></form></div>`);
 modal.querySelector('#participation-form').onsubmit=ev=>{ev.preventDefault();const data=new FormData(ev.target),next={...r,engineerId:data.get('engineerId'),projectId:original?r.projectId:data.get('projectId'),role:data.get('role').trim(),from:data.get('from'),to:data.get('to'),state:data.get('state'),evidence:data.get('evidence').trim(),identityConfirmed:data.has('identityConfirmed'),completionConfirmed:data.has('completionConfirmed')};const X=window.EngineerExperience;let error='';if(!X.valid(next.from)||(next.to&&(!X.valid(next.to)||next.to<next.from)))error='従事期間を確認してください。';if(next.state==='completed'&&(!next.to||!next.identityConfirmed||!next.completionConfirmed||!next.evidence))error='実績への反映には本人照合・実際の終了日・完了確認・根拠が必要です。';if(next.state==='completed'&&next.to>todayJst())error='実際の従事終了日は今日以前にしてください。';if(participation.some(x=>x.id!==original?.id&&x.projectId===next.projectId&&x.engineerId===next.engineerId&&x.role===next.role&&x.from===next.from))error='同じ案件・技術者・役職・開始日の参加記録が既にあります。既存記録を編集してください。';if(error){modal.querySelector('#participation-error').textContent=error;return;}const at=new Date().toISOString();next.revision=(r.revision||0)+1;next.history=[...(r.history||[]),{at,before:original?{...original,history:undefined}:null}];if(original)Object.assign(original,next);else participation.push({...next,id:'PA-'+Date.now(),source:'案件の参加記録'});modal.close();render();toast('参加記録を反映しました。技術者台帳も自動更新されます。');};
 }
 let search='',editing=null,historyCounter=3;
 const host=document.createElement('section');host.className='page flow-page';host.dataset.page='workflow-extra';host.hidden=true;document.querySelector('main .wrap').append(host);
 const e=s=>esc(s);
 const path=()=>location.hash.slice(1);
 const activeRoute=()=>page==='engineer-master'?'engineer-master':page==='proposal'?'proposal':custom.has(page)?page:page==='detail'||page==='calendar'||page==='projects'?'cases/list':page==='tasks'?'cases/tasks':page;
 function nav(){
  const n=document.querySelector('aside .nav');if(!n)return;
  if(!n.dataset.flowBuilt){
   n.dataset.flowBuilt='true';n.innerHTML='<div class="flow-menu-label">業務の流れ</div>'+flow.map(([r,t],i)=>`<button data-flow-route="${r}"><span class="flow-index">${String(i+1).padStart(2,'0')}</span><span class="txt">${t}</span></button>`).join('')+'<div class="flow-menu-label">共通ツール</div>'+support.map(([r,t])=>`<button data-flow-route="${r}"><span>·</span><span class="txt">${t}</span></button>`).join('')+'<div class="flow-menu-label">設定・管理</div><button data-flow-route="admin"><span>⚙</span><span class="txt">スタッフ・権限管理</span></button>';
   // Move the old separate folder button out of the sidebar; the new common-tool link replaces it.
   document.querySelectorAll('aside .nav').forEach((el,i)=>{if(i>0)el.hidden=true;});
  }
  n.querySelectorAll('[data-flow-route]').forEach(b=>b.classList.toggle('active',b.dataset.flowRoute===activeRoute()));
  const foot=document.querySelector('aside .foot');if(foot&&!document.querySelector('#mock-changelog'))foot.insertAdjacentHTML('beforeend','<p><a id="mock-changelog" href="https://github.com/yoaoki1208/yoaoki1208.github.io/blob/main/performance-management-ai/mock-20261211/CHANGELOG.md" target="_blank" rel="noopener" style="color:inherit">GitHubの更新履歴 ↗</a></p>');
  document.querySelector('aside .brand b').textContent='入札・工事実績AI';
  // Older adapters may append shortcuts. Keep only the ordered links here.
  n.querySelectorAll('#lv-coverage,#proposal-open').forEach(b=>b.remove());
  document.querySelectorAll('.flow-context-path').forEach(el=>el.remove());
  if(page==='detail'){
   const bar=document.createElement('div');bar.className='flow-path flow-context-path';bar.setAttribute('aria-label','同じ案件での業務の流れ');
   bar.innerHTML=flow.map(([r,t],i)=>`<button data-flow-route="${r}">${i+1} ${t}</button>`).join('');app.prepend(bar);
  }
 }
 function navigate(r){
  if(custom.has(r)){page=r;history.pushState(null,'','#'+r);render();}
  else if(r==='proposal'){window.selectProposalProject?.(current);page='proposal';history.pushState(null,'','#proposal');render();}
  else showPage(r);
  window.scrollTo(0,0);
 }
 function mount(title,sub){
  document.querySelectorAll('.page[data-page]').forEach(el=>el.hidden=true);host.hidden=false;
  const am=document.querySelector('#am-host');if(am)am.hidden=true;
  document.querySelector('#project-workbench-bar')?.setAttribute('hidden','');
  document.title=title+' | 入札・工事実績AI';
  host.innerHTML=`<div class="wf-hero"><div><span class="pe-eyebrow">業務の流れ / 検証用モック</span><h1>${title}</h1><p>${sub}</p></div></div><div class="flow-path">${flow.map(([r,t],i)=>`<button class="${r===page?'active':''}" data-flow-route="${r}">${i+1} ${t}</button>`).join('')}</div>`;
 }
 const L=window.EngineerLocks;
 const todayJst=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(new Date());
 let targetFrom='2026-12-14',targetTo='2027-01-31',chosenEngineer='';
 const projectName=id=>db.projects.find(p=>String(p.id)===String(id))?.name||'案件 '+id;
 const qualificationList=x=>x.qualifications||[];
 const showQuals=x=>qualificationList(x).map(q=>`<div class="engineer-qual"><b>${e(q.name)}</b><small>${e(q.number||'番号未登録')} · ${q.expiryKind==='none'?'期限なし':q.expiryKind==='date'?e(q.expires)+(q.expires<todayJst()?'（期限経過）':''):'期限未確認'}</small><small>${e(q.verified||'未確認')} / 写真 ${(q.photos||[]).length}枚</small></div>`).join('')||'<span class="muted">資格未登録</span>';
 const showLocks=x=>(x.locks||[]).map(a=>`<div class="engineer-lock ${a.status==='released'?'released':''}"><button class="text-btn" data-flow-detail="${e(a.projectId)}" data-flow-tab="overview">${e(projectName(a.projectId))}</button><small>${e(a.from||'開始未確認')} ～ ${e(a.to||'終了未定')}</small><small>${e(a.reason||'参加・配置予定')} · ${a.status==='released'?'解除済み':'ロック有効'}</small>${a.releaseReason?'<small>解除理由：'+e(a.releaseReason)+'</small>':''}</div>`).join('')||'<small>参加案件・期間は未登録</small>';
 function engineerPage(){
  mount('技術者配置・台帳','参加案件とロック期間を確認し、案件ごとの配置を検討します。');
  const list=engineers.filter(x=>[x.id,x.name,x.employee,x.department,...qualificationList(x).map(q=>q.name),...(x.locks||[]).map(a=>projectName(a.projectId))].join(' ').includes(search));
  host.insertAdjacentHTML('beforeend',`<section class="wf-box"><div class="wf-box-head"><div><h2>技術者マスター</h2><p>資格・参加案件・ロック期間を一人ずつ管理します。</p></div><button class="primary" data-engineer-new>＋ 技術者を登録</button></div><div class="flow-content"><div class="flow-note">公開モック・架空情報専用。登録・写真は画面内のみで、再読込で消えます。正式保存・AI・原本照合は未接続です。</div><label class="pe-field">技術者を検索<input id="engineer-search" type="search" value="${e(search)}" placeholder="氏名・社員番号・資格・参加案件"></label><div class="table-scroll"><table class="engineer-table"><thead><tr><th>技術者 / 社員番号</th><th>保有資格（複数）</th><th>参加案件・ロック期間</th><th>現在のロック状態</th><th>操作</th></tr></thead><tbody>${list.map(x=>`<tr><td data-label="技術者"><b>${e(x.name)}</b><br><small>${e(x.id)} / ${e(x.employee||'未設定')}<br>${e(x.department)}</small></td><td data-label="保有資格">${showQuals(x)}</td><td data-label="参加案件・期間">${showLocks(x)}<small>工事実績 ${window.EngineerExperience.project(participation,x.id).filter(r=>r.status==='工事実績').length}件 / 工事参加中 ${window.EngineerExperience.project(participation,x.id).filter(r=>r.status==='工事参加中').length}件</small></td><td data-label="現在の状態"><span class="badge ${L.current(x,todayJst()).includes('ロック中')?'red':'amber'}">${e(L.current(x,todayJst()))}</span><small class="lock-asof">${todayJst()} 時点</small></td><td data-label="操作"><div class="engineer-actions"><button data-engineer-edit="${x.id}" aria-label="${e(x.name)}を編集">詳細・編集</button><button data-engineer-lock="${x.id}" aria-label="${e(x.name)}の参加案件とロックを編集">参加案件・ロック</button></div></td></tr>`).join('')||'<tr><td colspan="5">該当する技術者はいません。</td></tr>'}</tbody></table></div></div></section><section class="wf-box"><div class="wf-box-head"><h2>検討先の案件・期間と照合</h2><span class="badge">社内のロック管理（試作）</span></div><div class="flow-content"><label class="pe-field">検討する案件<select id="placement-project">${db.projects.map(p=>`<option value="${p.id}" ${p.id===current?'selected':''}>${e(p.name)}</option>`).join('')}</select></label><div class="flow-grid"><label class="pe-field">検討する期間・開始<input id="target-from" type="date" value="${targetFrom}"></label><label class="pe-field">検討する期間・終了<input id="target-to" type="date" value="${targetTo}"></label></div><p class="muted">検討期間は画面例です。案件の入札期間・専任期間を原資料で確認して入力してください。両端の日付を含めて重複を確認します。</p><div id="lock-candidates"></div><p id="lock-choice" role="status"></p><div class="flow-note">別案件のロック期間と重複すると選択不可。同じ案件のロックは重複対象から除外します。終了未定のロックは解除されるまで有効。重複がなくても資格・専任条件などは別途確認し、自動で配置承認しません。</div><button data-flow-route="proposal">この案件の技術提案へ →</button></div></section>`);
  host.querySelector('#engineer-search').oninput=ev=>{search=ev.target.value;engineerPage();const input=host.querySelector('#engineer-search');input.focus();};
  const refreshCandidates=()=>{chosenEngineer='';candidates();};
  host.querySelector('#placement-project').onchange=ev=>{current=Number(ev.target.value);refreshCandidates();};
  host.querySelector('#target-from').onchange=ev=>{targetFrom=ev.target.value;refreshCandidates();};host.querySelector('#target-to').onchange=ev=>{targetTo=ev.target.value;refreshCandidates();};candidates();
 }
 function candidates(){
  host.querySelector('#lock-candidates').innerHTML=engineers.map(x=>{const a=L.assess(x,current,targetFrom,targetTo);return `<div class="flow-item"><div><strong>${e(x.name)}</strong><span class="badge ${a.state==='blocked'?'red':a.state==='clear'?'green':'amber'}">${a.label}</span>${a.conflicts.map(l=>`<small>重複：${e(projectName(l.projectId))} / ${e(l.from)} ～ ${e(l.to||'終了未定')}</small>`).join('')}</div><button data-placement-pick="${x.id}" ${a.state!=='clear'?'disabled':''}>検討候補に選択</button></div>`;}).join('');
  host.querySelector('#lock-choice').textContent=chosenEngineer?'検討候補：'+engineers.find(x=>x.id===chosenEngineer)?.name+'（未承認・画面内のみ）':'';
 }
 function lockEditor(id){
  const person=engineers.find(x=>x.id===id);let rows=JSON.parse(JSON.stringify(person.locks||[]));
  showModal(`<div class="flow-master"><h2>${e(person.name)}：参加案件・ロック</h2><p>他案件への参加を制限する社内管理上の期間です。</p><form id="lock-form"><div id="lock-rows"></div><button type="button" id="add-lock">＋ 参加案件を追加</button><label class="lock-check"><input type="checkbox" id="placement-checked" ${person.placementChecked?'checked':''}>参加案件と期間の登録状況を確認した（画面例）</label><p class="flow-note">終了日が不明なら空欄にし、無期限のロックとして扱います。解除には理由が必要です。以前の有効ロックは削除せず「解除済み」に変更してください。</p><p id="lock-error" role="alert" class="flow-error"></p><div class="row"><button type="button" data-close>キャンセル</button><button class="primary">ロックを画面内に反映</button></div></form></div>`);
  const draw=()=>{modal.querySelector('#lock-rows').innerHTML=rows.map((a,i)=>`<fieldset data-lock-row="${i}"><legend>参加案件 ${i+1}</legend><label>参加案件<select data-key="projectId"><option value="">選択してください</option>${db.projects.map(p=>`<option value="${p.id}" ${String(p.id)===String(a.projectId)?'selected':''}>${e(p.name)}</option>`).join('')}</select></label><div class="flow-grid"><label>ロック開始日<input type="date" data-key="from" value="${e(a.from)}" required></label><label>ロック終了日（不明なら空欄）<input type="date" data-key="to" value="${e(a.to)}"></label></div><label>理由・段階<input data-key="reason" value="${e(a.reason)}" maxlength="150" placeholder="例：応札予定、配置中"></label><label>状態<select data-key="status"><option value="active" ${a.status!=='released'?'selected':''}>有効</option><option value="released" ${a.status==='released'?'selected':''}>解除済み</option></select></label><label>解除理由<input data-key="releaseReason" value="${e(a.releaseReason)}" maxlength="200"></label>${a.fresh?`<button type="button" data-remove-lock="${i}">追加行を取り消す</button>`:''}</fieldset>`).join('')||'<p>参加案件はまだ登録されていません。</p>';};
  const collect=()=>modal.querySelectorAll('[data-lock-row]').forEach(el=>el.querySelectorAll('[data-key]').forEach(input=>rows[Number(el.dataset.lockRow)][input.dataset.key]=input.value.trim()));
  modal.querySelector('#add-lock').onclick=()=>{collect();rows.push({projectId:'',from:'',to:'',status:'active',reason:'',releaseReason:'',fresh:true});draw();};
  modal.querySelector('#lock-rows').onclick=ev=>{const b=ev.target.closest('[data-remove-lock]');if(b){collect();rows.splice(Number(b.dataset.removeLock),1);draw();}};
  modal.querySelector('#lock-form').onsubmit=ev=>{ev.preventDefault();collect();const error=rows.map(L.validate).find(Boolean);if(error){modal.querySelector('#lock-error').textContent=error;return;}const before=JSON.parse(JSON.stringify({locks:person.locks||[],placementChecked:person.placementChecked}));person.locks=rows.map(({fresh,...a})=>a);person.placementChecked=modal.querySelector('#placement-checked').checked;person.revision++;person.history.push({at:new Date().toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}),by:'検証ユーザー',version:person.revision,changes:'参加案件・ロック期間と確認状態を変更',before,after:JSON.parse(JSON.stringify({locks:person.locks,placementChecked:person.placementChecked}))});modal.close();chosenEngineer='';engineerPage();toast('ロックを画面内に反映しました。正式保存は未接続です。');};draw();
 }
 function editor(id){
  editing=engineers.find(x=>x.id===id)||null;const person=editing;
  const v=person||{name:'',employee:'',department:'',experience:'',assignment:''};
  let quals=JSON.parse(JSON.stringify(person?.qualifications||[])),busy=false;
  if(!quals.length)quals.push({name:'',number:'',expiryKind:'unknown',expires:'',evidence:'',verified:'未確認',photos:[]});
  const field=(key,label)=>`<label>${label}<input name="${key}" value="${e(v[key])}" maxlength="150" ${key==='name'?'required':''}></label>`;
  showModal(`<div class="flow-master"><h2>${person?'技術者の詳細・編集':'技術者マスター登録'}</h2><div class="flow-note">公開モック・架空情報専用。資格・写真はこの画面内のみ。写真は外部へ送信せず、再読込で消えます。</div><form id="engineer-form"><fieldset><legend>基本情報</legend><div class="flow-grid">${field('name','氏名（必須）')}${field('employee','社員番号')}${field('department','所属・部署')}</div></fieldset><fieldset><legend>保有資格（複数登録）</legend><div id="qualification-rows"></div><button type="button" id="add-qualification">＋ 資格を追加</button><p class="muted">資格ごとに登録番号・期限・根拠・写真を管理します。期限経過の表示は原本の有効性判定とは別です。</p></fieldset><fieldset><legend>従事実績・配置の補足</legend>${person?experienceHTML(person):'<p>登録後、ナレッジ・参加記録から実績を反映します。</p>'}<label>工事実績の補足メモ（自動実績とは別）<textarea name="experience" rows="3" maxlength="2000">${e(v.experience)}</textarea></label><label>配置の補足メモ<textarea name="assignment" rows="2" maxlength="1000">${e(v.assignment)}</textarea></label><p>参加案件とロック期間は、一覧の「参加案件・ロック」から登録します。</p></fieldset><p id="engineer-error" class="flow-error" role="alert"></p><div class="row"><button type="button" data-close>キャンセル</button><button class="primary" id="save-engineer">${person?'変更を画面内に反映':'画面内に登録する'}</button></div></form>${person?`<details><summary>変更履歴（${person.history.length}件）</summary>${person.history.slice().reverse().map(h=>`<div class="flow-history">${e(h.at)} / ${e(h.by)} / v${h.version}<p>${e(h.changes)}</p></div>`).join('')||'<p>初期サンプル。編集履歴はまだありません。</p>'}</details>`:''}</div>`);
  const form=modal.querySelector('#engineer-form'),rowsHost=form.querySelector('#qualification-rows');
  function collect(){rowsHost.querySelectorAll('[data-qual-row]').forEach(el=>{const q=quals[Number(el.dataset.qualRow)];el.querySelectorAll('[data-qkey]').forEach(input=>q[input.dataset.qkey]=input.value.trim());if(q.expiryKind!=='date')q.expires='';});}
  function draw(){rowsHost.innerHTML=quals.map((q,i)=>`<section class="qualification-row" data-qual-row="${i}"><div class="qualification-head"><h3>資格 ${i+1}</h3><button type="button" data-remove-qualification="${i}" ${busy?'disabled':''}>この資格を削除</button></div><label>資格名<input data-qkey="name" value="${e(q.name)}" maxlength="120" required></label><label>登録番号<input data-qkey="number" value="${e(q.number)}" maxlength="100"></label><div class="flow-grid"><label>有効期限の区分<select data-qkey="expiryKind"><option value="unknown" ${q.expiryKind==='unknown'?'selected':''}>未確認</option><option value="date" ${q.expiryKind==='date'?'selected':''}>日付あり</option><option value="none" ${q.expiryKind==='none'?'selected':''}>期限なし</option></select></label><label>有効期限<input data-qkey="expires" type="date" value="${e(q.expires)}" ${q.expiryKind==='date'?'required':'disabled'}></label></div><label>根拠資料の参照箇所<textarea data-qkey="evidence" rows="2" maxlength="1000">${e(q.evidence)}</textarea></label><label>確認状態<select data-qkey="verified"><option ${q.verified==='未確認'?'selected':''}>未確認</option><option ${q.verified==='確認済み'?'selected':''}>確認済み</option></select></label><label>資格証などの写真（複数選択可）<input data-photo-upload="${i}" type="file" multiple accept="image/jpeg,image/png,image/webp" ${busy?'disabled':''}></label><small>JPEG・PNG・WebP／1枚2MB、資格ごと5枚・技術者全体12枚まで。写真の真正性は自動判定しません。</small><div class="qualification-photos">${(q.photos||[]).map((photo,j)=>`<figure><img src="${photo.data}" alt="資格${i+1}の添付写真${j+1}"><figcaption>${e(photo.name)}</figcaption><button type="button" data-remove-photo="${i}:${j}" ${busy?'disabled':''}>写真を解除</button></figure>`).join('')}</div></section>`).join('');}
  form.querySelector('#add-qualification').onclick=()=>{collect();if(quals.length>=20){form.querySelector('#engineer-error').textContent='資格は20件以内で登録してください。';return;}quals.push({name:'',number:'',expiryKind:'unknown',expires:'',evidence:'',verified:'未確認',photos:[]});draw();};
  rowsHost.addEventListener('click',ev=>{const remove=ev.target.closest('[data-remove-qualification]'),photo=ev.target.closest('[data-remove-photo]');if(!remove&&!photo)return;collect();if(remove)quals.splice(Number(remove.dataset.removeQualification),1);if(photo){const [i,j]=photo.dataset.removePhoto.split(':').map(Number);quals[i].photos.splice(j,1);}draw();});
  rowsHost.addEventListener('change',async ev=>{
   if(ev.target.dataset.qkey==='expiryKind'){collect();draw();return;}
   if(!ev.target.matches('[data-photo-upload]'))return;
   collect();const i=Number(ev.target.dataset.photoUpload),files=Array.from(ev.target.files);if(!files.length)return;
   const q=quals[i];busy=true;form.querySelector('#save-engineer').disabled=true;form.querySelector('#add-qualification').disabled=true;draw();form.querySelector('#engineer-error').textContent='写真を読み込み中…';
   try{
    const all=quals.reduce((sum,x)=>sum+(x.photos||[]).length,0);if(q.photos.length+files.length>5||all+files.length>12)throw Error('写真は資格ごと5枚・技術者全体12枚以内にしてください。');
    const photos=[];
    for(const file of files){
     if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>2*1024*1024)throw Error('JPEG・PNG・WebPの2MB以内の写真を選択してください。');
     const bitmap=await createImageBitmap(file);const pixels=bitmap.width*bitmap.height;bitmap.close();if(pixels>16000000)throw Error('写真は1600万画素以内にしてください。');
     const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('写真を読み込めませんでした。'));reader.readAsDataURL(file);});
     photos.push({name:file.name,type:file.type,size:file.size,data});
    }
    q.photos.push(...photos);form.querySelector('#engineer-error').textContent='写真を画面内に追加しました。まだ技術者情報には反映していません。';
   }catch(err){form.querySelector('#engineer-error').textContent=err.message||'写真を読み込めませんでした。';}
   finally{busy=false;if(form.isConnected&&modal.open){form.querySelector('#save-engineer').disabled=false;form.querySelector('#add-qualification').disabled=false;draw();}}
  });
  form.onsubmit=ev=>{
   ev.preventDefault();if(busy)return;collect();const values=Object.fromEntries(new FormData(form));Object.keys(values).forEach(k=>values[k]=values[k].trim());
   let error='';if(!values.name)error='氏名を入力してください。';else if(values.employee&&engineers.some(x=>x.employee===values.employee&&x.id!==person?.id))error='この社員番号は登録済みです。';
   for(const q of quals){if(!q.name)error='資格名を入力するか、空の資格行を削除してください。';else if(q.expiryKind==='date'&&!L.date(q.expires))error='資格の有効期限を入力してください。';else if(q.verified==='確認済み'&&!q.evidence&&!q.photos.length)error='確認済みの資格には根拠資料または写真を追加してください。';}
   if(error){form.querySelector('#engineer-error').textContent=error;return;}
   values.qualifications=JSON.parse(JSON.stringify(quals));const at=new Date().toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});
   if(person){const before=JSON.parse(JSON.stringify({...person,history:undefined}));const labels={name:'氏名',employee:'社員番号',department:'所属',experience:'従事実績',assignment:'配置補足',qualifications:'保有資格・期限・根拠・写真'};const changed=Object.keys(values).filter(k=>JSON.stringify(values[k])!==JSON.stringify(person[k]));if(!changed.length){modal.close();return;}person.revision++;person.history.push({at,by:'検証ユーザー',version:person.revision,changes:changed.map(k=>labels[k]||k).join('、')+'を変更',before});Object.assign(person,values);}
   else{engineers.push({...values,id:'ENG-'+String(historyCounter++).padStart(3,'0'),locks:[],placementChecked:false,revision:1,history:[{at,by:'検証ユーザー',version:1,changes:'新規登録（画面内）'}]});}
   modal.close();engineerPage();toast('技術者情報を画面内に反映しました。再読込で消えます。');
  };draw();
 }
 function stagePage(){
  const config={bidding:{title:'応札・開札',sub:'参加準備から提出確認、開札後の結果登録へ。',checks:['参加資格通知・提出期限を原文で確認','入札書・内訳書・技術資料を二人で照合','電子入札システムで提出・受理を確認','開札結果・価格・技術評価点を記録'],tab:'schedule',next:'construction',nextText:'契約・施工へ'},construction:{title:'契約・施工',sub:'落札後の契約と施工、完成までの根拠を同じ案件に。',checks:['落札決定と契約締結を別々に確認','契約・着工資料と配置技術者を確認','技術提案の実施状況・変更の証跡を残す','完成検査と工事成績を確認'],tab:'documents',next:'work-records',nextText:'工事実績へ'},'work-records':{title:'工事実績',sub:'工事成績と従事実績を、次の案件・提案の根拠に。',checks:['完成資料・CORINS・成績評定を照合','配置技術者と担当役職・従事期間を確認','技術提案の実施結果と入札結果を比較','確認済みの実績を次の提案へ再利用'],tab:'knowledge',next:'cases/list',nextText:'次の案件を確認'}}[page];
  mount(config.title,config.sub);
  host.insertAdjacentHTML('beforeend',`<div class="flow-grid"><section class="wf-box"><div class="wf-box-head"><h2>この段階で行うこと</h2></div><div class="flow-content"><ol class="flow-checklist">${config.checks.map(c=>`<li>${c}</li>`).join('')}</ol><div class="flow-note">業務の導線確認です。案件の状態を自動で進めたり、提出・契約・承認を実行したりしません。</div><button data-flow-route="${config.next}">${config.nextText} →</button></div></section><section class="wf-box"><div class="wf-box-head"><h2>案件から操作</h2><span class="badge">段階は案件ごとに確認</span></div><div class="flow-content"><label class="pe-field">案件を検索<input id="flow-case-search" placeholder="案件名・発注者"></label><div id="flow-case-list"></div></div></section></div>`);
  const list=term=>{host.querySelector('#flow-case-list').innerHTML=db.projects.filter(p=>[p.name,p.client].join(' ').includes(term)).map(p=>`<div class="flow-item"><div><strong>${e(p.name)}</strong><small>${e(p.client)} / ${e(p.procurementStatus||'未設定')}</small></div><button data-flow-detail="${p.id}" data-flow-tab="${config.tab}">詳細を開く</button></div>`).join('')||'<p>該当する案件はありません。</p>';};list('');host.querySelector('#flow-case-search').oninput=ev=>list(ev.target.value);
 }
 function menu(){
  showModal(`<h2>メニュー</h2><div class="flow-mobile-sections"><h3>業務の流れ</h3>${flow.map(([r,t],i)=>`<button data-flow-route="${r}">${i+1}. ${t}</button>`).join('')}<h3>共通ツール</h3>${support.map(([r,t])=>`<button data-flow-route="${r}">${t}</button>`).join('')}<h3>登録・設定</h3><button data-flow-manual>＋ 手入力登録</button><button data-flow-route="admin">スタッフ・権限管理</button><button data-flow-route="account">自分のアカウント・権限</button></div>`);
 }
 const previousRender=render;render=function(){
  if(custom.has(page)&&window.canOpenProposal?.()){if(page==='engineer-master')engineerPage();else stagePage();if(page==='construction'||page==='work-records')host.insertAdjacentHTML('beforeend',participationPanel());nav();return;}
  previousRender();nav();if(page==='knowledge'){document.querySelectorAll('.participation-panel').forEach(el=>el.remove());app.insertAdjacentHTML('beforeend',participationPanel());}
 };
 const previousShow=showPage;showPage=function(r){if(custom.has(r)){navigate(r);return;}return previousShow(r);};
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-participation-new')||b.hasAttribute('data-participation-edit')){participationEditor(b.dataset.participationEdit);return;}
  if(b.id==='mobile-menu'){ev.preventDefault();ev.stopImmediatePropagation();menu();return;}
  if(b.hasAttribute('data-flow-route')){ev.preventDefault();ev.stopImmediatePropagation();if(modal.open)modal.close();navigate(b.dataset.flowRoute);return;}
  if(b.hasAttribute('data-engineer-lock')){lockEditor(b.dataset.engineerLock);return;}
  if(b.hasAttribute('data-placement-pick')){const person=engineers.find(x=>x.id===b.dataset.placementPick);if(L.assess(person,current,targetFrom,targetTo).state!=='clear'){toast('期間が重複、または配置情報が未確認です。');return;}chosenEngineer=person.id;candidates();return;}
  if(b.hasAttribute('data-engineer-new')||b.hasAttribute('data-engineer-edit')){editor(b.dataset.engineerEdit);return;}
  if(b.hasAttribute('data-flow-manual')){modal.close();startManualEntry();return;}
  if(b.hasAttribute('data-flow-detail')){showPage('case-detail/'+b.dataset.flowDetail);document.querySelector(`[data-wftab="${b.dataset.flowTab}"]`)?.click();}
 },true);
 window.addEventListener('hashchange',()=>{if(custom.has(path())){page=path();render();}});
 window.addEventListener('popstate',()=>{if(custom.has(path())){page=path();render();}});
 if(custom.has(path()))page=path();render();
})();
