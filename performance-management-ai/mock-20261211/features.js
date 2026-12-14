'use strict';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='construction-project-entry-20261107-v1', BASE='2026-11-07';
function seed(){const fixtures=[["2026-11-01","2026-11-07","応札"],["2026-11-03","2026-11-08","参加資格通知"],["2026-11-02","2026-11-10","参加申請"],["2026-11-05","2026-11-14","公告確認"],["2026-11-01","2026-11-09","取り止め"],["2026-11-09","2026-11-18","公告確認"],["2026-11-10","2026-11-20","公告確認"],["2026-10-27","2026-11-04","不落"],["2026-10-29","2026-11-06","応札"],["2026-11-01","2026-11-12","取り止め"],["2026-11-07","2026-11-07","応札"],["2026-11-06","2026-11-09","参加申請"],["2026-11-04","2026-11-15","参加資格通知"],["2026-11-02","2026-11-08","応札"],["2026-10-25","2026-11-02","取り止め"],["2026-11-12","2026-11-25","公告確認"],["2026-10-28","2026-11-05","落札"],["2026-11-01","2026-11-11","参加申請"],["2026-11-05","2026-11-07","参加資格通知"],["2026-11-06","2026-11-13","応札"]];return {projects:Array.from({length:20},(_,i)=>({id:i+1,name:`テスト工事${String(i+1).padStart(3,'0')}`,client:i%2?'テスト発注機関A':'テスト発注機関B',type:['道路','河川','農業'][i%3],origin:'demo',procurementStatus:fixtures[i][2],bidStart:fixtures[i][0],bidEnd:fixtures[i][1],status:i%3?'準備中':'要確認',date:new Date(Date.parse(fixtures[i][1]+'T12:00:00Z')+172800000).toISOString().slice(0,10),time:'',kind:['開札','提出期限','結果確認'][i%3],history:[{kind:'工事メモ',text:'入札説明書の確認待ち。匿名化したUI確認用テストデータです。',date:'2026-10-20',source:'テストメモ001'}],corins:null})),folders:[{id:1,project:1,parent:null,name:'テストフォルダ001'},{id:2,project:1,parent:null,name:'テストフォルダ002'},{id:3,project:1,parent:null,name:'テストフォルダ003'},{id:4,project:1,parent:1,name:'テストフォルダ004'}],files:[{id:1,project:1,name:'テスト資料001.pdf',type:'契約書',date:'2026-10-20',folder:3},{id:2,project:1,name:'テスト資料002.pdf',type:'設計図',date:'2026-10-21',folder:4},{id:3,project:2,name:'テスト資料003.pdf',type:'入札資料',date:'2026-10-22',folder:null},{id:4,project:1,name:'テスト資料004.xlsx',type:'入札資料',date:BASE,folder:null},{id:5,project:1,name:'テスト資料005.docx',type:'入札資料',date:BASE,folder:null}]};}
let db;try{db=JSON.parse(window.referenceMemoryStore.getItem(key))||seed();if(!Array.isArray(db.projects)||!Array.isArray(db.files))db=seed();}catch{db=seed();}
if(window.LOCAL_INITIAL_STATE){for(const kind of ['projects','files','folders'])db[kind].push(...window.LOCAL_INITIAL_STATE[kind]);}
// Dated fictional schedule examples; real customer information is never included.
for(const [id,name,type,start,end,opening,status] of [
 [21,'予定サンプルA・道路改良','道路','2026-12-10','2026-12-16','2026-12-18','参加申請'],
 [22,'予定サンプルB・河川整備','河川','2026-12-14','2026-12-25','2027-01-08','公告確認'],
 [23,'予定サンプルC・農業用水路','農業','2027-02-01','2027-02-19','2027-02-26','公告確認'],
 [24,'予定サンプルD・道路舗装','道路','2027-05-10','2027-05-28','2027-06-04','公告確認'],
 [25,'予定サンプルE・河川護岸','河川','2027-10-01','2027-10-22','2027-10-29','公告確認']]){
 if(!db.projects.some(p=>p.id===id))db.projects.push({id,name,client:'サンプル発注機関（架空）',type,origin:'demo',procurementStatus:status,bidStart:start,bidEnd:end,date:opening,time:'',status:'資料確認中',kind:'開札',history:[{kind:'工事メモ',text:'長期カレンダーを確認するための架空予定です。実際の案件ではありません。',date:'2026-12-14',source:'UI検証用サンプル'}],corins:null});
}
let dayMode='timeline',returnPage='projects',importTarget='new';
let page='calendar',view='month',selected=BASE,query='',filter='',current=1,step=0,importKind='入札資料',draft=null,fileProject='all',fileType='';
function save(){try{window.referenceMemoryStore.setItem(key,JSON.stringify(db));return true;}catch{toast('ブラウザ保存が使えません。保存されていません。');return false;}}
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').style.display='none',3500);}
function iso(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function dateObj(s){return new Date(s+'T12:00:00');}
function matching(){return db.projects.filter(p=>(!query||[p.name,p.client,p.type].join(' ').includes(query))&&(!filter||p.status===filter));}
function head(title,sub,action=''){return `<div class="topline"><div><h1>${title}</h1><p class="muted">${sub}</p></div>${action}</div>`;}
function status(p){return `<span class="badge">${esc(p.status)}</span>`;}
function event(p){return `<button class="event ${p.kind==='提出期限'?'deadline':p.kind==='結果確認'?'result':''}" data-open="${p.id}" title="${esc(p.name)}">${p.time||'時刻未定'} ${esc(p.name)}</button>`;}
function table(list){return list.length?`<div class="tablewrap"><table><thead><tr><th>時刻 / 日付</th><th>工事件名</th><th>予定</th><th>発注者</th><th>状態</th><th></th></tr></thead><tbody>${list.map(p=>`<tr><td>${p.time||'時刻未定'}<br><small>${p.date}</small></td><td><strong>${esc(p.name)}</strong><br><small>${esc(p.type)}</small></td><td>${p.kind}</td><td>${esc(p.client)}</td><td>${status(p)}</td><td><button data-open="${p.id}">詳細</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">該当する予定はありません。日付や絞り込みを変更してください。</div>';}
function render(){if(window.syncIntegration)window.syncIntegration();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));if(page==='calendar')calendar();if(page==='projects')projects();if(page==='detail')detail();if(page==='import')imports();if(page==='files')files();if(page==='manual')manualEntry();if(page==='knowledge'&&window.renderKnowledge)window.renderKnowledge();bind();if(page==='knowledge'&&window.bindKnowledge)window.bindKnowledge();const timeline=$('.timeline');if(timeline){const first=timeline.querySelector('.time-row:has(.event)');if(first)timeline.scrollTop=Math.max(0,first.offsetTop-timeline.offsetTop-65);}}
function filters(){return `<div class="controls"><input id="search" type="search" aria-label="案件検索" placeholder="工事名・発注者で検索" value="${esc(query)}"><select id="filter" aria-label="状態で絞り込み"><option value="">すべての状態</option>${['準備中','要確認'].map(s=>`<option ${filter===s?'selected':''}>${s}</option>`).join('')}</select></div>`;}
function calendar(){const d=dateObj(selected),list=matching();app.innerHTML=head('入札カレンダー','予定と準備状況を、案件ごとに確認できます。','<div class="controls"><button class="primary" data-manual-start>＋ 手入力で新規登録</button><button id="go-import">資料を取り込む</button></div>')+`<div class="toolbar">${filters()}<div class="tabs">${['month','week','day'].map((v,i)=>`<button data-view="${v}" class="${view===v?'active':''}">${['月','週','日'][i]}</button>`).join('')}</div></div><div class="toolbar"><div class="controls"><strong class="month-title">${d.getFullYear()}年 ${d.getMonth()+1}月${view==='day'?` ${d.getDate()}日`:''}</strong><button id="prev" aria-label="前の期間">‹</button><button id="next" aria-label="次の期間">›</button><button id="today">今日</button><button id="demo-day">20件のデモ日</button><input id="jump" type="date" aria-label="日付へ移動" value="${selected}"></div><small>${view==='day'?list.filter(p=>p.date===selected).length:list.filter(p=>p.date.slice(0,7)===selected.slice(0,7)).length}件の予定 · テストデータ</small></div><div id="calbody"></div>`;
if(view==='day'){const dayList=list.filter(p=>p.date===selected);$('#calbody').innerHTML=`<div class="panel"><div class="topline"><h2>${selected} の予定 · ${dayList.length}件</h2><div class="tabs"><button data-daymode="timeline" class="${dayMode==='timeline'?'active':''}">時間帯</button><button data-daymode="list" class="${dayMode==='list'?'active':''}">一覧</button></div></div>${dayMode==='list'?table(dayList):`<div class="unscheduled"><small>時刻未定 · ${dayList.filter(p=>!p.time).length}件</small><div class="time-events">${dayList.filter(p=>!p.time).map(event).join('')||'<small>予定なし</small>'}</div></div><div class="timeline">${Array.from({length:24},(_,h)=>{const hour=String(h).padStart(2,'0');const ev=dayList.filter(p=>p.time&&p.time.startsWith(hour+':'));return `<div class="time-row"><span class="hour">${hour}:00</span><div class="time-events">${ev.map(event).join('')}</div></div>`;}).join('')}</div>`}</div>`;}else{const start=new Date(d);if(view==='month')start.setDate(1);start.setDate(start.getDate()-((start.getDay()+6)%7));const count=view==='month'?Math.ceil((((new Date(d.getFullYear(),d.getMonth(),1).getDay()+6)%7)+new Date(d.getFullYear(),d.getMonth()+1,0).getDate())/7)*7:7;$('#calbody').innerHTML=`<div class="calendar"><div class="weekdays">${['月','火','水','木','金','土','日'].map(x=>`<div>${x}</div>`).join('')}</div><div class="grid">${Array.from({length:count},(_,i)=>{const day=new Date(start);day.setDate(start.getDate()+i);const ds=iso(day),events=list.filter(p=>p.date===ds);return `<div class="day ${view==='week'?'week-column':''} ${ds===selected?'selected':''} ${day.getMonth()!==d.getMonth()?'off':''}"><button class="date-button" data-day="${ds}">${day.getDate()}${events.length?` · ${events.length}件`:''}</button>${events.slice(0,view==='month'?2:5).map(event).join('')}${events.length>(view==='month'?2:5)?`<button class="more" data-day="${ds}">＋ ${events.length-(view==='month'?2:5)}件を表示</button>`:''}</div>`;}).join('')}</div></div><div class="legend"><span><b></b>開札</span><span><b class="orange"></b>提出期限</span><span><b class="blue"></b>結果確認</span><span>日付を選ぶと全件表示</span></div>`;}}
function projects(){app.innerHTML=head('工事実績・競合','入札結果と、契約後に届く情報を一つの履歴に。','<button class="primary" data-manual-start>＋ 手入力で新規登録</button>')+`<div class="toolbar">${filters()}<small>${matching().length}件</small></div><div class="panel">${table(matching())}</div>`;}
function detail(){const p=db.projects.find(x=>x.id===current);if(!p){page='projects';projects();return;}if(p.origin!=='demo'){newProjectDetail(p);return;}app.innerHTML=projectStatusPanel(p)+`<button class="back" id="back">‹ ${returnPage==='calendar'?'カレンダー':returnPage==='tasks'?'タスク':'一覧'}へ戻る</button>`+head(esc(p.name),`${esc(p.client)} / ${esc(p.type)} / ${p.date}`,status(p))+projectFactsPanel(p)+`<div class="two"><div><section class="panel"><div class="split-label"><h2>競合企業・評価</h2><small>UI確認用テストデータ</small></div><div class="tablewrap"><table><thead><tr><th>企業</th><th>技術評価点</th><th>表彰</th><th>参加</th></tr></thead><tbody><tr><td>テスト会社A</td><td>72 / 100</td><td>テスト表彰001</td><td>確認済み</td></tr><tr><td>テスト会社B</td><td>未公表</td><td>未確認</td><td>確認済み</td></tr></tbody></table></div><p><small>出典：テスト結果一覧001。評価基準はサンプル共通基準。</small></p></section><section class="panel"><div class="split-label"><h2>後日評価・追記履歴</h2><button id="add-note">＋ 追記する</button></div>${p.history.slice().reverse().map(h=>`<div class="history"><small>${esc(h.date)} · ${esc(h.kind)}</small><p>${esc(h.text)}</p><small>出典：${esc(h.source)} / 登録者：担当A</small></div>`).join('')}</section><section class="panel"><h2>工事参加メンバー</h2><p>担当A · テスト会社A · 監理技術者</p><small>従事期間：2026-11-01〜2027-03-31 / 本人照合：サンプル上の確認済み</small></section></div><div><section class="panel"><h2>参加候補の参考表示</h2><span class="badge">未検証のサンプル</span><ul class="result-list"><li><strong>テスト会社A</strong><br><small>テスト実績001〜003を参照</small></li><li><strong>テスト会社B</strong><br><small>テスト実績004〜005を参照</small></li></ul><div class="callout">参加を予測した実結果ではありません。情報の不足・古さや未公表案件があり、確率・精度は算出していません。</div><button id="evidence">サンプル根拠を確認</button></section><section class="panel"><h2>CORINS 基本情報</h2>${p.corins?`<p>登録番号：${esc(p.corins.number)}</p><p>${esc(p.corins.period)}</p><span class="badge">サンプル確認登録済み</span>`:'<p class="muted">まだ登録されていません</p>'}<div class="row"><button id="corins">サンプルを取り込む</button></div></section><section class="panel"><h2>入札資料</h2><p>資料追加 → AI OCR抽出案 → 確認・修正 → この案件へ登録</p><span class="badge">AI OCRはデモ・実解析なし</span><p><button class="primary" id="bid-upload">入札資料を追加</button></p></section><section class="panel"><h2>工事フォルダ</h2><p>${db.files.filter(f=>f.project===current).length}件のサンプル資料</p><button id="project-files">資料を開く</button></section></div></div>`;}
function imports(){app.innerHTML=head('資料取り込み','サンプル資料で、確認してから登録する流れを試せます。')+`<div class="panel"><div class="steps"><span class="${step===0?'current':''}">01 資料を選択</span><span class="${step===1?'current':''}">02 抽出案を確認・修正</span><span class="${step===2?'current':''}">03 登録完了</span></div><div class="callout">本物の資料は選択できません。AI OCRはデモ・実解析なし。固定テストデータのサンプル解析です。公告・入札資料の確認登録時だけ、工事別の標準フォルダ名を自動生成します。実ファイルは保管しません。AI・OCR・CORINSサービスとの接続や外部送信はありません。</div><div id="import-body"></div></div>`;
if(step===0)$('#import-body').innerHTML=`<label>登録先案件<select id="import-target"><option value="new">新規案件として登録</option>${db.projects.map(p=>`<option value="${p.id}" ${String(importTarget)===String(p.id)?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><label>資料の種類<select id="import-kind"><option ${importKind==='入札資料'?'selected':''}>入札資料</option><option ${importKind==='CORINS'?'selected':''}>CORINS</option></select></label><div class="drop"><h2>${importKind==='CORINS'?'テスト資料008.xml':'テスト資料007.pdf'}</h2><p class="muted">匿名化したUI確認用テストデータです。実データ入力は禁止です。</p><button class="primary" id="sample">このサンプルで解析を試す</button></div>`;
if(step===1)$('#import-body').innerHTML=`<span class="badge">確認前・未登録</span><h2>AI OCR 抽出プレビュー</h2><p>登録先：${importTarget==='new'?'新規案件':esc(db.projects.find(p=>p.id===Number(importTarget)).name)}</p><p class="muted">実データ入力禁止。テスト項目だけを修正し、内容を確認して登録してください。</p><div class="callout"><strong>元資料：${importKind==='CORINS'?'テスト資料008.xml':'テスト資料007.pdf'} / 1ページ</strong><br>各入力値はこの原文に対応する抽出案です。発注者・日付は要確認（デモ）。<br>工事名：${esc(draft.name)} / 発注者：${esc(draft.client)}<br>${importKind==='CORINS'?'登録番号：TEST-CORINS-001 / 工期：2026-11-01〜2027-03-31':'開札日：'+selected+' / 道路'}</div><form id="import-form"><div class="formgrid"><label>工事件名<input required name="name" maxlength="100" value="${esc(draft.name)}"></label><label>発注者<input required name="client" maxlength="100" value="${esc(draft.client)}"></label>${importKind==='CORINS'?`<label>登録先工事<select name="target">${db.projects.map(p=>`<option value="${p.id}" ${p.id===current?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><label>サンプル登録番号<input required name="number" value="TEST-CORINS-001"></label><label>工期<input required name="period" value="2026-11-01〜2027-03-31"></label>`:`<label>開札日<input type="date" required name="date" value="${selected}"></label><label>入札可能開始日<input type="date" name="bidStart" value="2026-10-20" required></label><label>入札締切日<input type="date" name="bidEnd" value="2026-10-25" required></label><label>工種<select name="type"><option>道路</option><option>河川</option><option>農業</option><option>その他</option></select></label><label>案件ステータス<select name="procurementStatus">${PROCUREMENT_STATUSES.map(x=>`<option>${x}</option>`).join('')}</select></label>`}</div><p id="import-error" class="entry-error" role="alert"></p><label class="row"><input type="checkbox" required style="width:auto">サンプル原文と照合し、登録内容を確認しました</label><div class="row"><button type="button" id="cancel-import">キャンセル</button><button class="primary">確認して登録</button></div></form>`;
if(step===2)$('#import-body').innerHTML=`<div class="drop"><h2>サンプルを登録しました</h2><p>このブラウザ内だけに保存しました。本体への登録はありません。公告・入札資料では標準フォルダの名前だけを自動生成します。新規工事にはタスクを自動生成しません。</p><div class="controls" style="justify-content:center"><button class="primary" id="registered">登録した工事を開く</button><button id="another">続けて取り込む</button></div></div>`;}
function files(){const list=db.files.filter(f=>(fileProject==='all'||f.project===Number(fileProject))&&(!fileType||f.type===fileType));app.innerHTML=head('工事別フォルダ','契約書・設計図・入札資料を、工事にひも付けて確認。')+`<div class="toolbar"><div class="controls"><select id="file-project" aria-label="工事で絞り込み"><option value="all">すべての工事</option>${db.projects.map(p=>`<option value="${p.id}" ${String(p.id)===String(fileProject)?'selected':''}>${esc(p.name)}</option>`).join('')}</select><select id="file-type" aria-label="資料種別"><option value="">すべての種別</option>${['契約書','設計図','入札資料','CORINS'].map(t=>`<option ${fileType===t?'selected':''}>${t}</option>`).join('')}</select></div><small>${list.length}件</small></div><div class="panel">${list.length?`<div class="tablewrap"><table><thead><tr><th>資料名</th><th>工事</th><th>種別</th><th>登録日</th><th></th></tr></thead><tbody>${list.map(f=>`<tr><td>▱ ${esc(f.name)}</td><td>${esc(db.projects.find(p=>p.id===f.project)?.name)}</td><td><span class="badge">${f.type}</span></td><td>${f.date}</td><td><button data-preview="${f.id}">プレビュー</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">この条件のサンプル資料はありません。</div>'}</div><div class="callout">実ファイルは保管していません。プレビューはUI確認用テスト文書です。実運用のファイル権限・暗号化は未実装です。</div>`;}
function showModal(html){modal.innerHTML=html;modal.showModal();modal.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>modal.close());}
function openProject(id){returnPage=page==='calendar'?'calendar':'projects';current=Number(id);page='detail';render();window.scrollTo(0,0);}
function bind(){bindManualEntry();document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openProject(b.dataset.open));document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render();});document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{selected=b.dataset.day;view='day';render();});const on=(id,fn,event='click')=>{const e=$('#'+id);if(e)e.addEventListener(event,fn);};on('go-import',()=>{page='import';step=0;importTarget='new';render();});on('search',e=>{query=e.target.value;const pos=e.target.selectionStart;render();$('#search').focus();$('#search').setSelectionRange(pos,pos);},'input');on('filter',e=>{filter=e.target.value;render();},'change');on('jump',e=>{if(e.target.value){selected=e.target.value;render();}},'change');for(const [id,dir]of [['prev',-1],['next',1]])on(id,()=>{let d=dateObj(selected);if(view==='month'){d.setDate(1);d.setMonth(d.getMonth()+dir);}else d.setDate(d.getDate()+dir*(view==='week'?7:1));selected=iso(d);render();});on('today',()=>{selected=iso(new Date());render();});on('demo-day',()=>{selected=BASE;render();});document.querySelectorAll('[data-daymode]').forEach(b=>b.onclick=()=>{dayMode=b.dataset.daymode;render();});on('back',()=>{page=returnPage;render();});on('project-files',()=>{page='files';fileProject=current;fileType='';render();});on('corins',()=>{page='import';importKind='CORINS';importTarget=current;step=0;render();});on('bid-upload',()=>{page='import';importKind='入札資料';importTarget=current;step=0;render();});on('import-target',e=>{importTarget=e.target.value;if(importTarget!=='new')current=Number(importTarget);},'change');on('import-kind',e=>{importKind=e.target.value;render();},'change');on('sample',()=>{draft={name:importKind==='CORINS'||importTarget!=='new'?db.projects.find(p=>p.id===current).name:'テスト工事021',client:importKind==='CORINS'||importTarget!=='new'?db.projects.find(p=>p.id===current).client:'テスト発注機関A'};step=1;render();});on('cancel-import',()=>{step=0;draft=null;render();});on('another',()=>{step=0;render();});on('registered',()=>openProject(current));on('import-form',handleImportSubmission,'submit');on('add-note',()=>{showModal(`<h2>後日情報を追記</h2><p class="muted">実データ入力禁止。テスト用の内容だけを入力してください。</p><form id="note-form"><label>情報の種類<select name="kind"><option>競合企業の評価点</option><option>契約後の詳細評価</option><option>後日の表彰</option><option>参加メンバー</option><option>工事メモ</option></select></label><label>公表日・記録日<input required type="date" name="date" value="${BASE}"></label><label>内容<textarea required maxlength="1000" name="text"></textarea></label><label>出典<input required name="source" maxlength="100" placeholder="例：テスト資料009"></label><p id="note-error" class="entry-error" role="alert"></p><div class="row"><button type="button" data-close>キャンセル</button><button class="primary">追記を保存</button></div></form>`);$('#note-form').onsubmit=e=>{e.preventDefault();const p=db.projects.find(p=>p.id===current),note=Object.fromEntries(new FormData(e.target));if(!String(note.text||'').trim()||!String(note.source||'').trim()){return $('#note-error').textContent='内容と出典は空白だけでは保存できません。';}p.history.push(note);if(!save()){p.history.pop();$('#note-error').textContent='保存できませんでした。追記は登録していません。';return;}modal.close();render();toast('追記をブラウザ内に保存しました');};});on('evidence',()=>showModal('<h2>サンプル根拠</h2><p>テスト会社A：テスト工事004・テスト工事005・テスト工事006の参加記録3件。</p><p>テスト会社B：テスト工事007・テスト工事008の参加記録2件。</p><div class="callout">表示内容は固定テストデータです。対象案件に応じた予測計算、実在企業の評価、精度検証は行っていません。</div><div class="row"><button data-close>閉じる</button></div>'));on('file-project',e=>{fileProject=e.target.value;render();},'change');on('file-type',e=>{fileType=e.target.value;render();},'change');document.querySelectorAll('[data-preview]').forEach(b=>b.onclick=()=>{const f=db.files.find(x=>x.id===Number(b.dataset.preview));showModal(`<h2>${esc(f.name)}</h2><div class="preview"><small>${esc(f.type)} / 文書見本</small><div class="watermark">SAMPLE</div><p>工事：${esc(db.projects.find(p=>p.id===f.project)?.name)}</p><p>UI確認用テスト資料です。実際の契約条項や設計図は含まれていません。</p></div><div class="row"><button data-close>閉じる</button></div>`);});}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{page=b.dataset.page;if(page==='import')step=0;render();});$('#reset').onclick=()=>{showModal('<h2>デモデータをリセット</h2><p>このモックで登録したサンプル・追記を削除し、初期状態に戻します。既存プロジェクトのデータには影響しません。</p><div class="row"><button data-close>キャンセル</button><button class="primary" id="confirm-reset">リセットする</button></div>');$('#confirm-reset').onclick=()=>{db=seed();save();page='calendar';view='month';selected=BASE;query='';filter='';step=0;current=1;importTarget='new';fileProject='all';fileType='';modal.close();render();toast('初期データに戻しました');};};

// Candidate-only storage namespace. Never read or migrate earlier project/task/view keys.
const PROCUREMENT_STATUSES = ['公告確認','参加申請','参加資格通知','応札','取り止め','落札','不落'];
const PROJECT_TYPES = ['道路','河川','農業','その他'];
const manualState = { stage: 'edit', values: {}, errors: {}, originPage: 'projects', submitting: false, registeredId: null };
function blankManualProject() { return { name:'', client:'', type:'', date:'', bidStart:'', bidEnd:'', procurementStatus:'' }; }
function validProjectDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > '2100-12-31') return false;
  const d = new Date(value+'T00:00:00Z');
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0,10) === value;
}
function projectPeriodDays(start, end) { return validProjectDate(start) && validProjectDate(end) && start <= end ? Math.round((Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000)+1 : null; }
function validateManualProject(input) {
  const value = Object.fromEntries(Object.keys(blankManualProject()).map(k => [k, String(input[k] ?? '').trim()]));
  const errors = {};
  for (const [field,label] of [['name','工事件名'],['client','発注機関']]) {
    if (!value[field] || !value[field].replace(/[\s\u200B-\u200D\uFEFF]/g,'')) errors[field] = label+'を入力してください。空白だけでは登録できません。';
    else if (value[field].length > 100) errors[field] = label+'は100文字以内で入力してください。';
    else if (/[\u0000-\u001F\u007F]/.test(value[field])) errors[field] = label+'に制御文字は使用できません。';
  }
  for (const [field,label] of [['date','開札日'],['bidStart','入札可能開始日'],['bidEnd','入札締切日']]) if (!validProjectDate(value[field])) errors[field] = label+'を1900年〜2100年の有効な日付で入力してください。';
  if (!errors.bidStart && !errors.bidEnd && value.bidStart > value.bidEnd) errors.bidEnd = '入札締切日は入札可能開始日以降にしてください。';
  if (!errors.date && !errors.bidEnd && value.date < value.bidEnd) errors.date = '開札日は入札締切日以降にしてください。';
  if (!PROJECT_TYPES.includes(value.type)) errors.type = '工種を選択してください。';
  if (!PROCUREMENT_STATUSES.includes(value.procurementStatus)) errors.procurementStatus = '現在の案件ステータスを選択してください。';
  return { value, errors, valid: Object.keys(errors).length === 0 };
}
function startManualEntry() {
  if (page === 'manual' && manualState.stage !== 'done') return;
  if (manualState.stage !== 'done' && Object.values(manualState.values).some(Boolean)) { page='manual';render();window.scrollTo(0,0);return; }
  manualState.originPage = ['calendar','projects','tasks'].includes(page) ? page : 'projects';
  Object.assign(manualState, { stage:'edit', values:blankManualProject(), errors:{}, submitting:false, registeredId:null });
  page='manual'; render(); window.scrollTo(0,0); document.querySelector('#manual-name')?.focus({preventScroll:true});
}
window.startManualEntry = startManualEntry;
window.resetManualDraft = ()=>Object.assign(manualState,{stage:'edit',values:blankManualProject(),errors:{},submitting:false,registeredId:null,originPage:'projects'});
function manualField(field, label, type='text') {
  const error=manualState.errors[field], value=manualState.values[field] || '';
  return `<label for="manual-${field}">${label} <span class="entry-required">必須</span><input id="manual-${field}" name="${field}" type="${type}" value="${esc(value)}" ${type==='text'?'maxlength="100" autocomplete="off"':'min="1900-01-01" max="2100-12-31"'} required aria-invalid="${!!error}" aria-describedby="manual-${field}-error"><span class="entry-error" id="manual-${field}-error">${esc(error||'')}</span></label>`;
}
function manualSelect(field,label,options) {
  const error=manualState.errors[field];
  return `<label for="manual-${field}">${label} <span class="entry-required">必須</span><select id="manual-${field}" name="${field}" required aria-invalid="${!!error}" aria-describedby="manual-${field}-error"><option value="">選択してください</option>${options.map(x=>`<option value="${esc(x)}" ${manualState.values[field]===x?'selected':''}>${esc(x)}</option>`).join('')}</select><span class="entry-error" id="manual-${field}-error">${esc(error||'')}</span></label>`;
}
function projectFactsPanel(p) {
  const days=projectPeriodDays(p.bidStart,p.bidEnd);
  return `<section class="panel entry-facts"><h2>登録した工事情報</h2><dl><div><dt>発注機関 / 工種</dt><dd>${esc(p.client)} / ${esc(p.type)}</dd></div><div><dt>開札日</dt><dd>${esc(p.date)}（日付のみ）</dd></div><div><dt>入札可能期間</dt><dd>${days===null?'未設定':esc(p.bidStart)+' 〜 '+esc(p.bidEnd)+' / '+days+'日間'}</dd></div><div><dt>登録方法</dt><dd>${p.origin==='manual'?'手入力のテスト登録':p.origin==='sample-import'?'サンプル公告取込':'初期デモ'}</dd></div></dl><p class="muted">期間は開始日・締切日を両方含む暦日数です。営業日・祝日・受付時刻は判定しません。</p>${p.origin!=='demo'?'<div class="callout">この新規工事のタスクは0件です。実務タスク・評価・担当者を自動生成していません。競合評価・参加候補・参加メンバーは未登録です。</div>':''}</section>`;
}
function projectStatusPanel(p) {
  return `<section class="project-current-status" aria-label="現在の案件ステータス"><span>現在の案件ステータス</span><strong>${esc(p.procurementStatus||'公告確認')}</strong><small>案件進行の表示です。タスクの期限・完了状態とは別です。</small></section>`;
}
function manualEntry() {
  if (!Object.keys(manualState.values).length) manualState.values=blankManualProject();
  const s=manualState, v=s.values, days=projectPeriodDays(v.bidStart,v.bidEnd);
  app.innerHTML=head('手入力で工事を新規登録','資料やサンプル解析を使わず、空欄から登録を試せます。')+`<div class="manual-workspace"><div class="callout"><strong>架空のテスト入力だけにしてください。実データ入力は禁止です。</strong><br>保存はこのブラウザ内のみ。本体への登録・外部送信・Google Drive連携はありません。自由文は自動匿名化されません。実名・顧客情報を入力しないでください。<br>新規工事にタスクは自動生成しません。既存80タスクは初期20工事の固定デモです。</div><ol class="entry-steps" aria-label="登録手順"><li class="${s.stage==='edit'?'current':''}">1 入力</li><li class="${s.stage==='confirm'?'current':''}">2 確認</li><li class="${s.stage==='done'?'current':''}">3 登録完了</li></ol><section class="panel" id="manual-body"></section></div>`;
  const body=$('#manual-body');
  if(s.stage==='edit') body.innerHTML=`<h2>テスト用の工事情報</h2><p class="muted">すべて必須です。日付は時刻なしで扱います。入札期間は開始・締切の両端を含む暦日です。</p><form id="manual-form" novalidate><div class="formgrid">${manualField('name','工事件名')}${manualField('client','発注機関')}${manualSelect('type','工種',PROJECT_TYPES)}${manualSelect('procurementStatus','現在の案件ステータス',PROCUREMENT_STATUSES)}${manualField('bidStart','入札可能開始日','date')}${manualField('bidEnd','入札締切日','date')}${manualField('date','開札日','date')}</div><p class="entry-error" id="manual-error" role="alert">${Object.keys(s.errors).length?'入力内容を確認してください。まだ登録されていません。':''}</p><div class="row entry-actions"><button type="button" id="manual-cancel">キャンセルして戻る</button><button type="submit" class="primary">登録内容を確認する</button></div></form>`;
  else if(s.stage==='confirm') body.innerHTML=`<span class="badge">確認前・未登録</span><h2>登録内容の確認</h2><dl class="entry-review">${[['工事件名',v.name],['発注機関',v.client],['工種',v.type],['現在の案件ステータス',v.procurementStatus],['開札日',v.date],['入札可能期間',v.bidStart+' 〜 '+v.bidEnd+'（'+days+'日間）']].map(([k,x])=>`<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl><form id="manual-confirm-form"><label class="entry-check"><input id="manual-ack" type="checkbox" required><span>架空のテスト入力であることと、このブラウザ内だけに保存され、本体には登録されないことを確認しました。</span></label><p id="manual-save-error" class="entry-error" role="alert"></p><div class="row entry-actions"><button type="button" id="manual-cancel">キャンセル</button><button type="button" id="manual-edit">入力に戻る</button><button type="submit" class="primary" id="manual-register">この内容でテスト登録</button></div></form>`;
  else body.innerHTML=`<div class="entry-success" role="status"><span class="badge">このブラウザに保存済み</span><h2>テスト工事を登録しました</h2><p>${esc(v.name)}</p><p>本体への登録・外部送信はありません。添付資料0件・タスク0件です。ブラウザデータの削除や別端末への切り替えでは引き継がれません。</p></div><div class="row entry-actions"><button class="primary" id="manual-open">登録した工事を開く</button><button id="manual-list">工事一覧で確認</button><button id="manual-another">続けて手入力する</button></div>`;
}
function readManualForm(form) { return Object.fromEntries(new FormData(form)); }
function cancelManualEntry() {
  Object.assign(manualState,{stage:'edit',values:blankManualProject(),errors:{},submitting:false,registeredId:null});
  page=manualState.originPage; render(); window.scrollTo(0,0);
}
function commitManualProject(acknowledged) {
  if (manualState.stage!=='confirm'||manualState.submitting) return {ok:false,reason:'inactive'};
  if (!acknowledged) return {ok:false,reason:'ack',message:'架空のテスト入力と保存先の確認にチェックしてください。'};
  const result=validateManualProject(manualState.values);
  if(!result.valid) return {ok:false,reason:'validation',message:'入力内容に不備があります。入力画面へ戻って修正してください。'};
  manualState.submitting=true;
  const button=$('#manual-register'); if(button){button.disabled=true;button.textContent='保存中…';}
  const id=Math.max(0,...db.projects.map(p=>p.id))+1;
  const project={id,...result.value,time:'',status:'準備中',kind:'開札',origin:'manual',corins:null,history:[{kind:'手入力テスト登録',text:'架空のテスト入力を確認して、このブラウザ内に登録しました。実データ・添付資料・自動タスクはありません。',date:iso(new Date()),source:'手入力（テスト）'}]};
  const next={...db,projects:[...db.projects,project]};
  try { window.referenceMemoryStore.setItem(key,JSON.stringify(next)); }
  catch {
    manualState.submitting=false;
    if(button){button.disabled=false;button.textContent='この内容でテスト登録';}
    return {ok:false,reason:'storage',message:'ブラウザに保存できなかったため、登録していません。入力はこの画面内に残っています。保存を許可して再試行するか、入力に戻ってください。再読込すると未登録の入力は失われます。'};
  }
  db=next; current=id; manualState.registeredId=id; manualState.stage='done'; manualState.submitting=false;
  return {ok:true,id};
}
function bindManualEntry() {
  document.querySelectorAll('[data-manual-start]').forEach(b=>b.onclick=startManualEntry);
  if(page!=='manual')return;
  const on=(id,fn,event='click')=>{const element=document.getElementById(id);if(element)element.addEventListener(event,fn);};
  on('manual-form',e=>{e.preventDefault();const result=validateManualProject(readManualForm(e.target));manualState.values=result.value;manualState.errors=result.errors;if(result.valid)manualState.stage='confirm';render();document.getElementById(result.valid?'manual-ack':'manual-'+Object.keys(result.errors)[0])?.focus();},'submit');
  on('manual-form',e=>{if(e.target.name)manualState.values[e.target.name]=e.target.value;},'input');
  on('manual-form',e=>{if(e.target.name)manualState.values[e.target.name]=e.target.value;},'change');
  on('manual-cancel',cancelManualEntry);
  on('manual-edit',()=>{manualState.stage='edit';render();$('#manual-name')?.focus();});
  on('manual-confirm-form',e=>{e.preventDefault();const result=commitManualProject(!!$('#manual-ack')?.checked);if(result.ok){render();window.scrollTo(0,0);}else if(result.message){$('#manual-save-error').textContent=result.message;}},'submit');
  on('manual-open',()=>{returnPage='projects';current=manualState.registeredId;page='detail';render();window.scrollTo(0,0);});
  on('manual-list',()=>{window.clearProjectWorkbenchFilters?.();query=manualState.values.name;filter='';page='projects';render();window.scrollTo(0,0);});
  on('manual-another',()=>{manualState.stage='done';startManualEntry();});
}
window.addEventListener('beforeunload',e=>{if(page==='manual'&&manualState.stage!=='done'&&Object.values(manualState.values).some(Boolean)){e.preventDefault();e.returnValue='';}});

let importSubmitting=false;
function handleImportSubmission(e) {
  e.preventDefault();
  if(importSubmitting || step!==1) return;
  const f=new FormData(e.target), error=$('#import-error');
  const fail=message=>{if(error)error.textContent=message;};
  const name=String(f.get('name')||'').trim(),client=String(f.get('client')||'').trim();
  if(!name||!client||name.length>100||client.length>100)return fail('工事件名と発注機関を、空白だけではなく100文字以内で入力してください。');
  if(importKind!=='CORINS'){
    const check=validateManualProject({name,client,date:f.get('date'),bidStart:f.get('bidStart'),bidEnd:f.get('bidEnd'),type:f.get('type'),procurementStatus:f.get('procurementStatus')});
    if(!check.valid)return fail(Object.values(check.errors).join(' '));
  }
  importSubmitting=true;
  const button=e.target.querySelector('button.primary');if(button)button.disabled=true;
  const next=JSON.parse(JSON.stringify(db));let projectId;
  try {
    if(importKind==='CORINS'){
      projectId=Number(f.get('target'));const p=next.projects.find(x=>x.id===projectId);
      if(!p)throw new Error('target');
      const number=String(f.get('number')||'').trim(),period=String(f.get('period')||'').trim();
      if(!number||!period)throw new Error('empty');
      p.corins={number,period};p.name=name;p.client=client;
      p.history.push({kind:'CORINS',text:'サンプル基本情報を確認登録',date:BASE,source:'テスト資料008.xml'});
    } else {
      const fields={name,client,date:f.get('date'),time:'',type:f.get('type'),bidStart:f.get('bidStart'),bidEnd:f.get('bidEnd'),procurementStatus:f.get('procurementStatus')};
      if(importTarget!=='new'){
        projectId=Number(importTarget);const p=next.projects.find(x=>x.id===projectId);if(!p)throw new Error('target');
        Object.assign(p,fields);p.history.push({kind:'入札資料確認登録',text:'公告・入札資料の固定サンプル抽出案を人が確認。実解析なし。',date:BASE,source:'テスト資料007.pdf / 1ページ'});
      }else{
        projectId=Math.max(0,...next.projects.map(p=>p.id))+1;
        next.projects.push({id:projectId,...fields,status:'準備中',kind:'開札',origin:'sample-import',corins:null,history:[{kind:'取込',text:'公告・入札資料の固定サンプル抽出案を確認登録。実解析なし。',date:BASE,source:'テスト資料007.pdf'}]});
      }
      if(window.ensureProjectFolders)window.ensureProjectFolders(projectId,next);
    }
    next.files.push({id:Math.max(0,...next.files.map(x=>x.id))+1,project:projectId,name:importKind==='CORINS'?'テスト資料008.xml':'テスト資料007.pdf',type:importKind,date:BASE,state:'確認登録済み',folder:null});
    window.referenceMemoryStore.setItem(key,JSON.stringify(next));
  }catch{
    importSubmitting=false;if(button)button.disabled=false;
    return fail('登録できませんでした。入力や登録先を確認し、ブラウザ保存を許可して再試行してください。工事・資料・フォルダは追加していません。');
  }
  db=next;current=projectId;step=2;importSubmitting=false;render();window.scrollTo(0,0);
}

function newProjectDetail(p) {
  app.innerHTML=projectStatusPanel(p)+`<button class="back" id="back">‹ ${returnPage==='calendar'?'カレンダー':returnPage==='tasks'?'タスク':'一覧'}へ戻る</button>`+head(esc(p.name),'登録済みのテスト入力だけを表示しています。')+projectFactsPanel(p)+`<div class="two"><div><section class="panel"><h2>登録履歴</h2>${p.history.slice().reverse().map(h=>`<div class="history"><small>${esc(h.date)} · ${esc(h.kind)}</small><p>${esc(h.text)}</p><small>出典：${esc(h.source)}</small></div>`).join('')}<div class="row"><button id="add-note">テスト情報を追記</button></div></section><section class="panel"><h2>タスク</h2><strong>0件（未作成）</strong><p>新規工事から実務タスク・期限・担当者を自動生成していません。</p></section><section class="panel"><h2>評価・参加情報</h2><p>競合企業の評価・参加候補・参加メンバーは未登録です。</p></section></div><div><section class="panel"><h2>工事フォルダ</h2><p>${db.files.filter(f=>f.project===p.id).length}件のテスト資料名 / ${(db.folders||[]).filter(f=>f.project===p.id).length}フォルダ</p><button id="project-files">資料を開く</button></section><section class="panel"><h2>公告・入札資料</h2><p>サンプル確認登録を行うと標準フォルダ名を生成します。実資料のアップロード・解析・保管は行いません。</p><button id="bid-upload">公告サンプルを追加</button></section><section class="panel"><h2>CORINS 基本情報</h2>${p.corins?`<p>登録番号：${esc(p.corins.number)}</p><p>${esc(p.corins.period)}</p><span class="badge">サンプル確認登録済み</span>`:'<p class="muted">未登録</p>'}<div class="row"><button id="corins">CORINSサンプルを取り込む</button></div></section></div></div>`;
}

render();
