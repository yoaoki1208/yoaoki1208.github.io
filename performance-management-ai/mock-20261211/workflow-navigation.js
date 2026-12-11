/* Ordered workflow and engineer master preview. Fictional data, memory only. */
(() => {
 'use strict';
 const flow=[['cases/list','案件・公告確認'],['engineer-master','技術者配置・台帳'],['proposal','AI技術提案'],['bidding','応札・開札'],['construction','契約・施工'],['work-records','工事実績']];
 const support=[['cases/tasks','工事タスク'],['files','工事別フォルダ'],['knowledge','ナレッジ']];
 const custom=new Set(['engineer-master','bidding','construction','work-records']);
 let engineers=[{id:'ENG-001',name:'技術者 A',employee:'E-001',department:'工事部 A',qualification:'1級土木施工管理技士（架空例）',expires:'',experience:'道路工事／現場代理人（架空例）',assignment:'配置予定は未確認',from:'',to:'',evidence:'資格証・CORINS原本は未登録',verified:'未確認',revision:1,history:[]},{id:'ENG-002',name:'技術者 B',employee:'E-002',department:'工事部 B',qualification:'資格は未登録',expires:'',experience:'河川工事の従事実績（要照合）',assignment:'配置予定は未確認',from:'',to:'',evidence:'未登録',verified:'未確認',revision:1,history:[]}];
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
 function engineerPage(){
  mount('技術者配置・台帳','登録した資格・従事実績・配置予定を、案件ごとの検討に使います。');
  const list=engineers.filter(x=>[x.id,x.name,x.employee,x.department,x.qualification].join(' ').includes(search));
  host.insertAdjacentHTML('beforeend',`<section class="wf-box"><div class="wf-box-head"><div><h2>技術者マスター</h2><p>ログインするスタッフとは別の台帳です。</p></div><button class="primary" data-engineer-new>＋ 技術者を登録</button></div><div class="flow-content"><div class="flow-note">架空情報のみで確認してください。登録・編集は画面内だけに保持し、再読込で消えます。正式なDB保存・資格判定・自動配置は未接続です。</div><label class="pe-field">技術者を検索<input id="engineer-search" type="search" value="${e(search)}" placeholder="氏名・社員番号・部署・資格"></label><div class="table-scroll"><table><thead><tr><th>技術者 / 社員番号</th><th>資格・確認状態</th><th>実績・配置予定</th><th>操作</th></tr></thead><tbody>${list.map(x=>`<tr><td><b>${e(x.name)}</b><br><small>${e(x.id)} / ${e(x.employee||'未設定')}<br>${e(x.department)}</small></td><td>${e(x.qualification||'未登録')}<br><span class="badge ${x.verified==='確認済み'?'green':'amber'}">${e(x.verified)}</span>${x.expires?'<br>有効期限 '+e(x.expires):''}</td><td>${e(x.experience||'未登録')}<br><small>${e(x.assignment||'未確認')}</small></td><td><button data-engineer-edit="${x.id}" aria-label="${e(x.name)}を編集">詳細・編集</button></td></tr>`).join('')||'<tr><td colspan="4">該当する技術者はいません。</td></tr>'}</tbody></table></div></div></section><section class="wf-box"><div class="wf-box-head"><h2>案件に対する配置検討</h2><span class="badge amber">AI未接続</span></div><div class="flow-content"><label class="pe-field">検討する案件<select id="placement-project">${db.projects.map(p=>`<option value="${p.id}" ${p.id===current?'selected':''}>${e(p.name)}</option>`).join('')}</select></label><ol class="flow-checklist"><li>公告の資格・同種工事・専任条件を確認</li><li>台帳の資格証と従事実績を原本で照合</li><li>現在の配置と予定期間の重複を確認</li><li>配置案を担当者が判断し、技術提案へ引き継ぐ</li></ol><p>氏名だけで実績や表彰を紐づけません。配置可能と自動確定しません。</p><button data-flow-route="proposal">この案件の技術提案へ →</button></div></section>`);
  host.querySelector('#engineer-search').oninput=ev=>{const pos=ev.target.selectionStart;search=ev.target.value;engineerPage();const input=host.querySelector('#engineer-search');input.focus();try{input.setSelectionRange(pos,pos);}catch{}};
  host.querySelector('#placement-project').onchange=ev=>current=Number(ev.target.value);
 }
 function editor(id){
  editing=engineers.find(x=>x.id===id)||null;
  const v=editing||{name:'',employee:'',department:'',qualification:'',expires:'',experience:'',assignment:'',from:'',to:'',evidence:'',verified:'未確認'};
  const field=(key,label,type='text')=>`<label>${label}<input name="${key}" type="${type}" value="${e(v[key])}" maxlength="150" ${key==='name'?'required':''}></label>`;
  showModal(`<div class="flow-master"><h2>${editing?'技術者の詳細・編集':'技術者マスター登録'}</h2><div class="flow-note">このモックでは架空情報を使用。画面内登録のみです。</div><form id="engineer-form"><fieldset><legend>基本情報</legend><div class="flow-grid">${field('name','氏名（必須）')}${field('employee','社員番号')}${field('department','所属・部署')}</div></fieldset><fieldset><legend>資格・根拠</legend>${field('qualification','保有資格・登録番号（架空）')}${field('expires','資格の有効期限','date')}<label>根拠資料の参照箇所<textarea name="evidence" rows="2" maxlength="1000">${e(v.evidence)}</textarea></label><label>確認状態<select name="verified"><option ${v.verified==='未確認'?'selected':''}>未確認</option><option ${v.verified==='確認済み'?'selected':''}>確認済み</option></select></label><p>「確認済み」は画面例です。実際の証明・配置承認とは別です。</p></fieldset><fieldset><legend>従事実績・配置予定</legend><label>工事実績・担当役職<textarea name="experience" rows="3" maxlength="2000">${e(v.experience)}</textarea></label><label>現在の配置・配置予定<textarea name="assignment" rows="2" maxlength="1000">${e(v.assignment)}</textarea></label><div class="flow-grid">${field('from','配置開始予定','date')}${field('to','配置終了予定','date')}</div></fieldset><p id="engineer-error" class="flow-error" role="alert"></p><div class="row"><button type="button" data-close>キャンセル</button><button class="primary">${editing?'変更を画面内に反映':'画面内に登録する'}</button></div></form>${editing?`<details><summary>変更履歴（${editing.history.length}件）</summary>${editing.history.slice().reverse().map(h=>`<div class="flow-history">${e(h.at)} / ${e(h.by)} / v${h.version}<p>${e(h.changes)}</p></div>`).join('')||'<p>初期サンプル。編集履歴はまだありません。</p>'}</details>`:''}</div>`);
  modal.querySelector('#engineer-form').onsubmit=ev=>{
   ev.preventDefault();const v=Object.fromEntries(new FormData(ev.target));Object.keys(v).forEach(k=>v[k]=v[k].trim());
   let error='';if(!v.name)error='氏名を入力してください。';else if(v.employee&&engineers.some(x=>x.employee===v.employee&&x.id!==editing?.id))error='この社員番号は登録済みです。';else if(v.from&&v.to&&v.from>v.to)error='配置終了日は開始日以降にしてください。';else if(v.verified==='確認済み'&&!v.evidence)error='確認した根拠資料の参照箇所を入力してください。';
   if(error){modal.querySelector('#engineer-error').textContent=error;return;}
   const at=new Date().toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});
   if(editing){const before={...editing};const changed=Object.keys(v).filter(k=>v[k]!==before[k]);if(!changed.length){modal.close();return;}editing.revision++;editing.history.push({at,by:'検証ユーザー',version:editing.revision,changes:changed.map(k=>`${k}: ${before[k]||'未設定'} → ${v[k]||'未設定'}`).join(' / '),before:before.history?Object.fromEntries(Object.keys(v).map(k=>[k,before[k]])):before});Object.assign(editing,v);}
   else{engineers.push({...v,id:'ENG-'+String(historyCounter++).padStart(3,'0'),revision:1,history:[{at,by:'検証ユーザー',version:1,changes:'新規登録（画面内）'}]});}
   modal.close();engineerPage();toast('技術者マスターを画面内に反映しました。正式保存は未接続です。');
  };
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
  if(custom.has(page)&&window.canOpenProposal?.()){if(page==='engineer-master')engineerPage();else stagePage();nav();return;}
  previousRender();nav();
 };
 const previousShow=showPage;showPage=function(r){if(custom.has(r)){navigate(r);return;}return previousShow(r);};
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.id==='mobile-menu'){ev.preventDefault();ev.stopImmediatePropagation();menu();return;}
  if(b.hasAttribute('data-flow-route')){ev.preventDefault();ev.stopImmediatePropagation();if(modal.open)modal.close();navigate(b.dataset.flowRoute);return;}
  if(b.hasAttribute('data-engineer-new')||b.hasAttribute('data-engineer-edit')){editor(b.dataset.engineerEdit);return;}
  if(b.hasAttribute('data-flow-manual')){modal.close();startManualEntry();return;}
  if(b.hasAttribute('data-flow-detail')){showPage('case-detail/'+b.dataset.flowDetail);document.querySelector(`[data-wftab="${b.dataset.flowTab}"]`)?.click();}
 },true);
 window.addEventListener('hashchange',()=>{if(custom.has(path())){page=path();render();}});
 window.addEventListener('popstate',()=>{if(custom.has(path())){page=path();render();}});
 if(custom.has(path()))page=path();render();
})();
