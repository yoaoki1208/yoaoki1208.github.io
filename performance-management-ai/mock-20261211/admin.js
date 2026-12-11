/* Staff and access management, sharing the approved reference UI tokens. */
(() => {
  'use strict';
  let auth = {user: window.LOCAL_USER, roles: {}, setupNeeded: false};
  let staff = [], projects = [], records = [], section = 'staff';
  let filters = {query:'', role:'', department:'', state:'all'};
  let edit = null, message = '';
  let secondFactor = false;
  let enrollment = null;
  function renderSecondFactor(){
    mount();document.title='2段階認証 | 入札・工事実績AI';
    const enrolling=!!auth.user;
    app.innerHTML=`<div class="am-auth"><section class="pe-card"><div class="am-auth-mark">AI</div><h1>${enrolling?'2段階認証を設定':'認証コードを確認'}</h1><p>${enrolling?'案件資料を開く前に、認証アプリを登録してください。':'認証アプリに表示される6桁コードを入力してください。'}</p>${enrolling&&!enrollment?'<form id="mfa-enroll"><label class="pe-field">現在のパスワード<input name="password" type="password" required autocomplete="current-password"></label><p>Google AuthenticatorやMicrosoft Authenticatorなどの認証アプリを使います。</p><button class="primary">認証アプリの登録を始める</button></form>':''}${enrollment?`<div class="mfa-qr"><img src="${esc(enrollment.qr)}" alt="認証アプリ登録用QRコード" width="220" height="220"></div><details><summary>同じスマホでは手動入力</summary><p>認証アプリに次のキーを登録してください。</p><code class="mfa-secret">${esc(new URL(enrollment.totpURI).searchParams.get('secret'))}</code></details><h2>復旧コード</h2><p>端末を紛失したときに使います。各コードは1回限りです。安全な場所に保管してください。</p><pre class="mfa-backups">${enrollment.backupCodes.map(esc).join('\n')}</pre>`:''}${!enrolling||enrollment?`<form id="mfa-verify"><label class="pe-field">認証コード<input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="100" required></label>${enrolling?'<label class="mfa-check"><input type="checkbox" required>復旧コードを安全な場所に保管しました</label>':'<label class="mfa-check"><input name="recovery" type="checkbox">復旧コードを使う</label>'}<button class="primary">${enrolling?'コードを確認して設定完了':'認証してログイン'}</button></form>`:''}<p class="pe-error" id="mfa-error" role="alert"></p><button id="mfa-back">${enrolling?'ログアウト':'ログイン画面へ戻る'}</button></section></div>`;
    document.querySelector('#mfa-enroll')?.addEventListener('submit',async e=>{
      e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
      try{enrollment=await api('/api/auth/mfa/enroll',{password:e.target.elements.password.value});e.target.elements.password.value='';render();}
      catch(err){document.querySelector('#mfa-error').textContent=err.message;b.disabled=false;}
    });
    document.querySelector('#mfa-verify')?.addEventListener('submit',async e=>{
      e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
      try{await api('/api/auth/mfa/verify',{code:e.target.elements.code.value.trim(),recovery:!!e.target.elements.recovery?.checked});enrollment=null;secondFactor=false;location.reload();}
      catch(err){document.querySelector('#mfa-error').textContent=err.message;b.disabled=false;}
    });
    document.querySelector('#mfa-back').onclick=async()=>{if(enrolling)await api('/api/auth/logout',{});secondFactor=false;enrollment=null;location.reload();};
  }
  const can = ability => !!auth.user && auth.user.roles.some(r => auth.roles[r]?.abilities.includes(ability));
  const stamp = value => new Date(value * 1000).toLocaleString('ja-JP', {timeZone:'Asia/Tokyo',hour12:false});
  const roleName = id => auth.roles[id]?.label || id;
  function mount() {
    let host=document.querySelector('#am-host');
    if(!host){host=document.createElement('section');host.id='am-host';document.querySelector('main').append(host);}
    host.hidden=false;host.append(document.querySelector('#feature-app'));
    document.querySelectorAll('.page[data-page]').forEach(p=>p.hidden=true);
    document.querySelector('#project-workbench-bar')?.setAttribute('hidden','');
    document.body.classList.toggle('am-auth-mode',!auth.user);
  }
  const actionNames = {'staff.manage':'スタッフ・権限管理','project.create':'案件作成','project.write':'資料登録・メモ追記','document.download':'原本取得'};
  function accountNavigation() {
    const header=document.querySelector('.mobile-header');
    let shortcut=document.querySelector('#am-mobile-account');
    if(header&&!shortcut){shortcut=document.createElement('button');shortcut.id='am-mobile-account';header.append(shortcut);}
    if(shortcut){shortcut.hidden=!auth.user;shortcut.textContent=can('staff.manage')?'管理者画面・権限':'自分のアカウント・権限';shortcut.onclick=()=>can('staff.manage')?window.openAdminPanel():openAccount();}
    const menu=document.querySelector('#mobile-menu');
    if(menu&&auth.user)menu.onclick=()=>{
      showModal(`<h2>メニュー</h2><p>${esc(auth.user.name)} · ${auth.user.roles.map(roleName).map(esc).join(' / ')}</p><div class="mobile-menu-items">${can('project.create')?'<button data-am-manual>＋ 手入力登録</button>':''}${can('staff.manage')?'<button data-am-go="admin">管理者画面（スタッフ・権限設定）</button>':''}<button data-am-go="account">自分のアカウント・権限を確認</button><button data-am-go="cases">案件一覧・カレンダー</button><button data-am-go="files">工事別フォルダ</button><button data-am-go="knowledge">ナレッジ</button></div>`);
      modal.querySelector('[data-am-manual]')?.addEventListener('click',()=>{modal.close();startManualEntry();});
      modal.querySelectorAll('[data-am-go]').forEach(b=>b.onclick=()=>{modal.close();showPage(b.dataset.amGo);});
    };
  }
  async function openAccount(){
    try{auth=await api('/api/auth');page='account';location.hash='account';render();}
    catch(err){toast(err.message);}
  }
  function renderAccount(){
    mount();document.title='自分のアカウント・権限 | 入札・工事実績AI';
    const u=auth.user;
    app.innerHTML=`<div class="am-workspace"><div class="am-heading"><div><h1>自分のアカウント・権限</h1><p>ログイン中の利用者に設定された権限です。</p></div><button id="am-account-back">案件へ戻る</button></div><section class="pe-card"><h2>${esc(u.name)}</h2><p>${esc(u.email)} / ${esc(u.department||'部署未設定')}</p><h3>役割</h3><p>${u.roles.map(roleName).map(esc).join(' / ')}</p><h3>できる操作</h3><ul>${Object.entries(actionNames).map(([k,label])=>`<li>${label}：${can(k)&&(k!=='document.download'||u.downloadAllowed)?'許可':'不可'}</li>`).join('')}</ul><h3>閲覧できる案件</h3><p>${u.roles.includes('admin')||u.allProjects?'全案件':u.projectIds.length+'案件（指定案件のみ）'}</p><h3>資料の閲覧範囲</h3><p>${u.roles.includes('admin')?'全10カテゴリ':u.folderCategories.map(n=>String(n).padStart(2,'0')).join(' / ')||'許可なし'}</p><p class="am-limit">役割と案件・資料の範囲の両方を満たす場合にアクセスできます。権限変更は管理者が行います。</p>${can('staff.manage')?'<button id="am-own-admin" class="primary">管理者画面でスタッフ・権限を設定</button>':''}<button id="am-logout">ログアウト</button></section></div>`;
    document.querySelector('#am-account-back').onclick=()=>showPage('cases');
    document.querySelector('#am-own-admin')?.addEventListener('click',()=>window.openAdminPanel());bindLogout();
  }
  async function api(path,data){return window.STATIC_MOCK_API(path,data);}

  function gate() {
    if(secondFactor)return renderSecondFactor();
    mount();document.title='ログイン | 入札・工事実績AI';
    document.querySelector('#project-workbench-bar')?.setAttribute('hidden','');
    app.innerHTML = `<div class="am-auth"><section class="pe-card"><div class="am-auth-mark">AI</div><p class="pe-muted">工事実績管理・入札支援</p><h1>${auth.setupNeeded?'最初の管理者を登録':'ログイン'}</h1><p>${auth.setupNeeded?'管理者登録キーを使って最初の管理者を登録します。続けて2段階認証を設定します。':'登録済みのスタッフアカウントでログインしてください。'}</p><form id="am-auth-form">${auth.setupNeeded?'<label class="pe-field">管理者登録キー<input name="setupKey" type="password" required autocomplete="off"></label><label class="pe-field">管理者氏名<input name="name" required maxlength="100" autocomplete="name"></label>':''}<label class="pe-field">メールアドレス<input name="email" type="email" required maxlength="100" autocomplete="username"></label><label class="pe-field">パスワード<input name="password" type="password" required ${auth.setupNeeded?'minlength="12"':''} maxlength="128" autocomplete="${auth.setupNeeded?'new-password':'current-password'}"></label>${auth.setupNeeded?'<p class="pe-muted">12文字以上。平文では保存しません。次に認証アプリを登録します。</p>':''}<p class="pe-error" id="am-auth-error" role="alert"></p><button class="primary">${auth.setupNeeded?'管理者を登録して開始':'ログイン'}</button></form><p class="am-limit">Vercel構築用の検証環境です。2段階認証完了後に、許可された案件を開けます。</p></section></div>`;
    document.querySelector('#am-auth-form').onsubmit = async e => {
      e.preventDefault(); const b=e.target.querySelector('button'); b.disabled=true;
      try { const result=await api('/api/auth/'+(auth.setupNeeded?'setup':'login'),Object.fromEntries(new FormData(e.target)));e.target.elements.password.value='';if(result.twoFactorRedirect){secondFactor=true;render();return;} location.hash='#admin'; location.reload(); }
      catch(err){document.querySelector('#am-auth-error').textContent=err.message;b.disabled=false;}
    };
  }
  async function loadAdmin() {
    const result=await api('/api/admin/staff'); staff=result.staff;projects=result.projects;
    if(section==='audit') records=(await api('/api/admin/audit')).records;
  }
  window.openAdminPanel = async () => {
    if(!auth.user)return gate();
    page='admin';location.hash='admin';
    if(can('staff.manage')){
      try {await loadAdmin();message='';}catch(err){message=err.message;}
    }
    render();
  };
  function accountHeader() {
    return `<div class="am-heading"><div><p class="pe-muted">組織・アカウント管理</p><h1>管理者画面</h1><p>スタッフ・役割・案件へのアクセスを一元管理します。</p></div><div class="am-current"><strong>${esc(auth.user.name)}</strong><small>${auth.user.roles.map(roleName).map(esc).join(' / ')}</small><button id="am-logout">ログアウト</button></div></div>`;
  }
  function bindLogout() {
    document.querySelector('#am-logout')?.addEventListener('click',async()=>{toast('架空ユーザーの公開モックです。ログイン・ログアウトは未接続です。');});
  }
  function filtered() {
    const q=filters.query.trim().toLocaleLowerCase();
    return staff.filter(s=>(!q||[s.name,s.email,s.employeeNo,s.department].join(' ').toLocaleLowerCase().includes(q))&&(!filters.role||s.roles.includes(filters.role))&&(!filters.department||s.department===filters.department)&&(filters.state==='all'||s.active===(filters.state==='active')));
  }
  function renderStaff() {
    const list=filtered(),departments=[...new Set(staff.map(s=>s.department).filter(Boolean))].sort();
    return `<section class="pe-card"><div class="pe-section-head"><div><h2>スタッフ一覧 <small>${list.length} / ${staff.length}名</small></h2><p>社員番号・氏名・メール・部署で検索できます。30名を超えても登録できます。</p></div><button class="primary" id="am-new">＋ スタッフ登録</button></div><form class="am-filters" id="am-filter"><label>検索<input name="query" type="search" maxlength="100" placeholder="氏名・社員番号・メール" value="${esc(filters.query)}"></label><label>部署<select name="department"><option value="">すべての部署</option>${departments.map(d=>`<option ${d===filters.department?'selected':''}>${esc(d)}</option>`).join('')}</select></label><label>役割<select name="role"><option value="">すべての役割</option>${Object.keys(auth.roles).map(r=>`<option value="${r}" ${filters.role===r?'selected':''}>${roleName(r)}</option>`).join('')}</select></label><label>利用状態<select name="state">${[['all','すべて'],['active','利用中'],['inactive','利用停止']].map(([v,l])=>`<option value="${v}" ${filters.state===v?'selected':''}>${l}</option>`).join('')}</select></label><button>絞り込み</button><button type="button" id="am-clear">クリア</button></form><div class="am-table-scroll" role="region" aria-label="スタッフ一覧" tabindex="0"><table class="am-table"><thead><tr><th>スタッフ / メール</th><th>社員番号・部署</th><th>役割</th><th>案件の範囲</th><th>状態</th><th>操作</th></tr></thead><tbody>${list.map(s=>`<tr><td><strong>${esc(s.name)}</strong><small>${esc(s.email)}</small></td><td>${esc(s.employeeNo||'未設定')}<small>${esc(s.department||'部署未設定')}</small></td><td>${s.roles.map(r=>`<span class="am-role">${roleName(r)}</span>`).join('')}</td><td>${s.roles.includes('admin')||s.allProjects?'全案件':s.projectIds.length+'案件'}<small>${s.downloadAllowed?'原本取得可（役割も適用）':'原本取得不可'}</small></td><td><span class="pe-badge ${s.active?'':'amber'}">${s.active?'利用中':'利用停止'}</span></td><td><button data-am-edit="${s.id}" aria-label="${esc(s.name)}を編集">編集・権限</button></td></tr>`).join('')||'<tr><td colspan="6">該当するスタッフはいません。</td></tr>'}</tbody></table></div></section>`;
  }
  function renderRoles() {
    return `<section class="pe-card"><h2>役割と操作権限</h2><p>定義書の6役割に「閲覧のみ」を追加しています。複数役割の操作権限を合算し、案件範囲・フォルダ範囲・原本取得可否をさらに適用します。</p><div class="am-table-scroll"><table class="am-table"><thead><tr><th>役割</th>${Object.values(actionNames).map(a=>`<th>${a}</th>`).join('')}</tr></thead><tbody>${Object.entries(auth.roles).map(([r,v])=>`<tr><th>${v.label}</th>${Object.keys(actionNames).map(a=>`<td>${v.abilities.includes(a)?'許可':'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="am-limit">GO/NO-GO決裁・配置承認・図面の現行版承認は、本体機能が未実装のため操作権限として有効化していません。2段階認証は必須です。企業SSO、複数組織の運用は未接続です。</p></section>`;
  }
  function renderAudit() {
    const names=Object.fromEntries(staff.map(s=>[s.id,s.name]));
    const actions={'staff.created':'スタッフ登録','staff.updated':'登録情報・権限変更','session.login':'ログイン'};
    return `<section class="pe-card"><h2>アカウントの監査履歴</h2><p>最新200件。パスワード・セッショントークンは記録しません。</p><div class="am-table-scroll"><table class="am-table"><thead><tr><th>日時（日本時間）</th><th>操作</th><th>実行者</th><th>対象</th><th>権限の記録</th></tr></thead><tbody>${records.map(r=>`<tr><td>${stamp(r.at)}</td><td>${esc(actions[r.action]||r.action)}</td><td>${esc(names[r.actor]||'初回設定')}</td><td>${esc(names[r.subject]||r.subject)}</td><td><details><summary>確認</summary><pre>${esc(JSON.stringify(JSON.parse(r.detail),null,2))}</pre></details></td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function renderAdmin() {
    mount();document.title='スタッフ・権限管理 | 入札・工事実績AI';
    const notice=document.querySelector('.demo-notice');if(notice)notice.textContent='ローカル検証｜スタッフ認証・役割と案件の権限を適用。2段階認証を必須化。企業SSO・マルウェア検査は未接続。';
    const nav=document.querySelector('#lv-coverage');if(nav)nav.textContent=can('staff.manage')?'⚙ 管理者画面':'⚙ マイアカウント';
    document.querySelector('#project-workbench-bar')?.setAttribute('hidden','');
    if(!can('staff.manage')){
      app.innerHTML=`<div class="am-workspace"><h1>マイアカウント</h1><section class="pe-card"><h2>${esc(auth.user.name)}</h2><p>${esc(auth.user.email)} / ${auth.user.roles.map(roleName).join('・')}</p><p>スタッフ管理は管理者のみ利用できます。</p><button id="am-logout">ログアウト</button></section></div>`;bindLogout();return;
    }
    app.innerHTML=`<div class="am-workspace">${accountHeader()}<div class="am-stats"><div><span>登録スタッフ</span><strong>${staff.length}<small>名</small></strong></div><div><span>利用中</span><strong>${staff.filter(s=>s.active).length}<small>名</small></strong></div><div><span>利用停止</span><strong>${staff.filter(s=>!s.active).length}<small>名</small></strong></div><div><span>有効な管理者</span><strong>${staff.filter(s=>s.active&&s.roles.includes('admin')).length}<small>名</small></strong></div></div><div class="am-tabs" role="tablist" aria-label="管理者メニュー">${[['staff','スタッフ'],['roles','役割・権限'],['audit','監査履歴']].map(([id,label])=>`<button role="tab" aria-selected="${section===id}" data-am-tab="${id}">${label}</button>`).join('')}</div><p role="status" class="am-message">${esc(message)}</p>${({staff:renderStaff,roles:renderRoles,audit:renderAudit}[section])()}</div>`;
    bindLogout();
    document.querySelectorAll('[data-am-tab]').forEach(b=>b.onclick=async()=>{section=b.dataset.amTab;try{await loadAdmin();}catch(err){message=err.message;}render();});
    document.querySelector('#am-filter')?.addEventListener('submit',e=>{e.preventDefault();filters=Object.fromEntries(new FormData(e.target));render();});
    document.querySelector('#am-clear')?.addEventListener('click',()=>{filters={query:'',role:'',department:'',state:'all'};render();});
    document.querySelector('#am-new')?.addEventListener('click',()=>staffForm());
    document.querySelectorAll('[data-am-edit]').forEach(b=>b.onclick=()=>staffForm(staff.find(s=>s.id===b.dataset.amEdit)));
  }
  function staffForm(s=null) {
    edit=s?JSON.parse(JSON.stringify(s)):{name:'',email:'',department:'',employeeNo:'',roles:['viewer'],active:true,allProjects:false,projectIds:[],folderCategories:[1,2,3,4,5,6,7,8,9,10],downloadAllowed:true};
    showModal(`<form id="am-staff-form" class="am-staff-form"><h2>${s?'スタッフ情報・権限の編集':'スタッフ登録'}</h2><p>役割を選び、閲覧できる案件と資料の範囲を設定します。</p><div class="pe-fields">${[['name','氏名'],['employeeNo','社員番号'],['email','メールアドレス'],['department','部署']].map(([k,l])=>`<label class="pe-field">${l}${['name','email'].includes(k)?'（必須）':''}<input name="${k}" value="${esc(edit[k])}" type="${k==='email'?'email':'text'}" maxlength="100" ${['name','email'].includes(k)?'required':''}></label>`).join('')}</div><fieldset><legend>役割（複数選択可）</legend><div class="am-options">${Object.keys(auth.roles).map(r=>`<label><input type="checkbox" name="roles" value="${r}" ${edit.roles.includes(r)?'checked':''}>${roleName(r)}</label>`).join('')}</div></fieldset><fieldset><legend>閲覧できる案件</legend><label><input type="checkbox" name="allProjects" ${edit.allProjects?'checked':''}>全案件（管理者は常に全案件）</label><div class="am-projects">${projects.map(p=>`<label><input name="projectIds" type="checkbox" value="${p.id}" ${edit.projectIds.includes(p.id)?'checked':''}>${esc(p.name)}</label>`).join('')||'<p>登録されたローカル案件がありません。新規案件は作成者にアクセス権を付与します。</p>'}</div></fieldset><fieldset><legend>閲覧できる資料カテゴリ</legend><div class="am-options">${['入札・公告','設計図書・図面','積算・数量','契約','施工計画・工程','施工記録・品質','設計変更・協議','完成・引渡','工事実績・評定','保証・修補'].map((name,i)=>`<label><input type="checkbox" name="folderCategories" value="${i+1}" ${edit.folderCategories.includes(i+1)?'checked':''}>${String(i+1).padStart(2,'0')} ${name}</label>`).join('')}</div><label><input type="checkbox" name="downloadAllowed" ${edit.downloadAllowed?'checked':''}>役割で許可された原本ダウンロードを有効にする</label></fieldset><div class="pe-fields"><label class="pe-field">利用状態<select name="active"><option value="true" ${edit.active?'selected':''}>利用中</option><option value="false" ${edit.active?'':'selected'}>利用停止</option></select></label><label class="pe-field">${s?'パスワード再設定（空欄で変更なし）':'初期パスワード（必須）'}<input name="password" type="password" ${s?'':'required'} minlength="12" maxlength="128" autocomplete="new-password"></label></div><p class="pe-muted">12文字以上。パスワードを変更すると既存セッションを無効化します。利用停止は次の操作から反映されます。案内メールは送信しません。</p><div class="am-review" id="am-review" hidden></div><p class="pe-error" id="am-staff-error" role="alert"></p><div class="pe-actions"><button type="button" data-close>キャンセル</button><button type="button" id="am-preview">設定内容を確認</button><button class="primary" id="am-save" disabled>確認して保存</button></div></form>`);
    const form=document.querySelector('#am-staff-form');
    const values=()=>{const d=new FormData(form);return {...edit,...Object.fromEntries(['name','email','department','employeeNo','password'].map(k=>[k,d.get(k)])),roles:d.getAll('roles'),projectIds:d.getAll('projectIds').map(Number),folderCategories:d.getAll('folderCategories').map(Number),allProjects:d.has('allProjects'),downloadAllowed:d.has('downloadAllowed'),active:d.get('active')==='true'};};
    form.addEventListener('input',()=>{document.querySelector('#am-save').disabled=true;document.querySelector('#am-review').hidden=true;});
    document.querySelector('#am-preview').onclick=()=>{
      if(!form.reportValidity())return;const v=values();if(!v.roles.length){document.querySelector('#am-staff-error').textContent='役割を1つ以上選択してください。';return;}
      const review=document.querySelector('#am-review');review.hidden=false;review.textContent=`${v.name} / ${v.roles.map(roleName).join('・')} / ${v.roles.includes('admin')||v.allProjects?'全案件':v.projectIds.length+'案件'} / ${v.active?'利用中':'利用停止'}。この内容を保存します。`;
      document.querySelector('#am-save').disabled=false;
    };
    form.onsubmit=async e=>{e.preventDefault();const b=document.querySelector('#am-save');if(b.disabled)return;b.disabled=true;
      try{await api('/api/admin/staff',values());form.elements.password.value='';modal.close();if(edit.id===auth.user.id){location.reload();return;}await loadAdmin();message='スタッフ情報と権限を保存しました。';render();}
      catch(err){document.querySelector('#am-staff-error').textContent=err.message;b.disabled=false;}
    };
  }
  window.canOpenProposal=()=>Boolean(auth.user&&!auth.mfaRequired);
  const oldRender=render;
  render=function(){
    accountNavigation();
    if(!auth.user)return gate();
    if(auth.mfaRequired)return renderSecondFactor();
    if(page==='admin')return renderAdmin();
    if(page==='account')return renderAccount();
    document.body.classList.remove('am-auth-mode');
    const host=document.querySelector('#am-host');if(host)host.hidden=true;
    oldRender();
    accountNavigation();
    const notice=document.querySelector('.demo-notice');if(notice)notice.textContent=`公開モック｜架空データ専用・実情報は入力しないでください。入力は画面内のみで再読込で消えます。AI・認証・正式保存は未接続。`;
    const nav=document.querySelector('#lv-coverage');if(nav)nav.textContent=can('staff.manage')?'⚙ 管理者画面':'⚙ マイアカウント';
    document.querySelectorAll('[data-pe-choice],[data-pw-new],#mobile-import').forEach(b=>b.hidden=!can('project.create'));
    if(!can('project.write'))document.querySelectorAll('#lv-add,#lv-note-form').forEach(b=>b.hidden=true);
    if(!can('document.download')||!auth.user.downloadAllowed)document.querySelectorAll('a[href^="/api/documents/"]').forEach(a=>a.hidden=true);
  };
  const oldPage=showPage;showPage=function(name){if(name==='admin')return window.openAdminPanel();if(name==='account')return openAccount();return oldPage(name);};
  window.addEventListener('hashchange',()=>{if(location.hash==='#admin'&&page!=='admin')window.openAdminPanel();if(location.hash==='#account'&&page!=='account')openAccount();});
  api('/api/auth').then(async result=>{auth=result;if(auth.user&&location.hash==='#admin'){page='admin';if(can('staff.manage'))await loadAdmin();}if(auth.user&&location.hash==='#account')page='account';render();}).catch(err=>{message=err.message;render();});
  render();
})();
