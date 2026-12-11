'use strict';
let folderProject=1,folderId=null,fileFormat='',folderQuery='';
// Initialization never creates files or folders. Imports opt in explicitly.
function ensureStorage(targetDb = db) {
  if (!Array.isArray(targetDb.folders)) targetDb.folders = [];
  if (!Array.isArray(targetDb.files)) targetDb.files = [];
  for (const file of targetDb.files) {
    if (file.folder === undefined) file.folder = null;
    if (!file.state) file.state = 'サンプル登録済み';
  }
}
const projectFolderTemplate = Object.freeze([
  { key: 'drawings', name: '図面' },
  { key: 'procurement', name: '公告・入札資料' },
  { key: 'contracts', name: '契約書' },
  { key: 'other', name: 'その他' }
]);
// Purely local metadata mutation. The caller owns the surrounding save/rollback.
window.ensureProjectFolders = function ensureProjectFolders(projectId, targetDb = db) {
  const project = targetDb.projects.find(p => p.id === Number(projectId));
  if (!project) throw new Error('標準フォルダの作成先案件が見つかりません。');
  ensureStorage(targetDb);
  const previous = project.standardFolderTemplate;
  // An initialized template is not repaired silently: renames, moves and removals stay intact.
  if (previous && previous.version === 1) {
    const folders = targetDb.folders.filter(f => f.project === project.id && Object.values(previous.folders || {}).includes(f.id));
    return { projectId: project.id, created: 0, reused: folders.length, folders: folders.map(f => ({ ...f })) };
  }
  const assigned = {}, result = [];
  let created = 0, reused = 0;
  let nextId = Math.max(0, ...targetDb.folders.map(f => Number(f.id)).filter(Number.isFinite)) + 1;
  for (const item of projectFolderTemplate) {
    let folder = targetDb.folders.find(f => f.project === project.id && f.standardKey === item.key);
    if (!folder) folder = targetDb.folders.find(f => f.project === project.id && f.parent === null && f.name === item.name);
    if (folder) { reused++; }
    else {
      folder = { id: nextId++, project: project.id, parent: null, name: item.name, standardKey: item.key };
      targetDb.folders.push(folder);
      created++;
    }
    assigned[item.key] = folder.id;
    result.push({ ...folder });
  }
  project.standardFolderTemplate = { version: 1, folders: assigned };
  return { projectId: project.id, created, reused, folders: result };
};
function folderDescendants(id){const project=db.folders.find(f=>f.id===id)?.project;const set=new Set([id]);let changed=true;while(changed){changed=false;for(const f of db.folders)if(f.project===project&&set.has(f.parent)&&!set.has(f.id)){set.add(f.id);changed=true;}}return set;}
function canMoveFolder(id,target){const f=db.folders.find(f=>f.id===id),t=db.folders.find(f=>f.id===target);return !!f&&(target===null||!!t&&t.project===f.project)&&!folderDescendants(id).has(target);}
function folderPath(id){let f=db.folders.find(f=>f.id===id);const names=[],seen=new Set();while(f&&!seen.has(f.id)){seen.add(f.id);names.unshift(f.name);f=db.folders.find(x=>x.id===f.parent);}return names.join(' / ')||'案件ルート';}
function fileKind(f){return f.name.endsWith('.xlsx')?'Excel':f.name.endsWith('.docx')?'Word':f.name.endsWith('.xml')?'XML':'PDF';}
files=function(){ensureStorage();if(!db.projects.some(p=>p.id===folderProject))folderProject=db.projects[0]?.id??null;if(folderProject===null){app.innerHTML=head('工事別フォルダ','テスト用の案件フォルダを確認できます。')+'<div class="empty">工事がまだありません。先にテスト工事を登録してください。</div>';return;}if(folderId!==null&&!db.folders.some(f=>f.id===folderId&&f.project===folderProject))folderId=null;const p=db.projects.find(p=>p.id===folderProject),chain=[];let f=db.folders.find(f=>f.id===folderId&&f.project===folderProject);const seen=new Set();while(f&&!seen.has(f.id)){seen.add(f.id);chain.unshift(f);f=db.folders.find(x=>x.id===f.parent&&x.project===folderProject);}const folders=db.folders.filter(f=>f.project===folderProject&&f.parent===folderId);const list=db.files.filter(f=>f.project===folderProject&&f.folder===folderId&&(!fileFormat||fileKind(f)===fileFormat)&&(!folderQuery||f.name.includes(folderQuery)));
app.innerHTML=head('工事別フォルダ','サンプル公告の確認登録時に、案件専用の標準フォルダを作成します。','<button id="new-folder" class="primary">＋ 子フォルダを作成</button>')+`<div class="toolbar"><div class="controls"><select id="folder-project" aria-label="案件フォルダ">${db.projects.map(p=>`<option value="${p.id}" ${p.id===folderProject?'selected':''}>${esc(p.name)}</option>`).join('')}</select><select id="file-format" aria-label="ファイル形式"><option value="">すべての形式</option>${['PDF','Excel','Word','XML'].map(x=>`<option ${x===fileFormat?'selected':''}>${x}</option>`).join('')}</select><input type="search" id="folder-search" aria-label="資料名検索" placeholder="このフォルダ内を検索" value="${esc(folderQuery)}"></div></div><div class="breadcrumbs"><button data-folder="root">${esc(p.name)}</button>${chain.map(f=>`<span> / </span><button data-folder="${f.id}">${esc(f.name)}</button>`).join('')}</div><div class="callout">所属案件：${esc(p.name)}。別案件への移動はできません。実ファイルは保管しません。Google Driveとは連携せず、テスト資料名・フォルダ情報だけをこのブラウザ内に保存します。</div><div class="panel"><div class="tablewrap"><table><thead><tr><th>名前</th><th>形式</th><th>状態 / 登録日</th><th>操作</th></tr></thead><tbody>${folders.map(f=>`<tr><td><button data-folder="${f.id}">▱ ${esc(f.name)}</button></td><td>フォルダ</td><td>${db.files.filter(x=>x.project===folderProject&&x.folder===f.id).length}ファイル</td><td><button data-rename="folder:${f.id}">名前変更</button> <button data-move="folder:${f.id}">移動</button></td></tr>`).join('')}${list.map(f=>`<tr><td><strong>${esc(f.name)}</strong></td><td><span class="badge">${fileKind(f)}</span></td><td>${esc(f.state)}<br><small>${f.date}</small></td><td><button data-document="${f.id}">プレビュー</button> <button data-rename="file:${f.id}">名前変更</button> <button data-move="file:${f.id}">移動</button></td></tr>`).join('')}</tbody></table></div>${!folders.length&&!list.length?'<div class="empty">このフォルダに該当する資料はありません。</div>':''}</div>`;};
function storageDialog(mode,kind,id){let item=kind==='folder'?db.folders.find(f=>f.id===id):db.files.find(f=>f.id===id);const forbidden=kind==='folder'&&item?folderDescendants(id):new Set();showModal(`<h2>${mode==='create'?'子フォルダを作成':mode==='rename'?'名前変更':'移動先を選択'}</h2><p>所属案件：${esc(db.projects.find(p=>p.id===folderProject).name)}</p><form id="storage-form">${mode==='move'?`<p>${esc(item.name)}</p><label>移動先<select name="destination"><option value="root">案件ルート</option>${db.folders.filter(f=>f.project===folderProject&&!forbidden.has(f.id)).map(f=>`<option value="${f.id}">${esc(folderPath(f.id))}</option>`).join('')}</select></label><small>自分自身・配下フォルダ・他案件への移動はできません。</small>`:`<small>実データ入力禁止。テスト用の名称だけを入力してください。</small><label>名前<input name="name" required maxlength="80" value="${mode==='rename'?esc(item.name):''}" placeholder="例：完成図書"></label>`}<p id="storage-error" role="alert"></p><div class="row"><button type="button" data-close>キャンセル</button><button class="primary">${mode==='move'?'移動する':'保存する'}</button></div></form>`);$('#storage-form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target),before=JSON.parse(JSON.stringify(db));if(mode==='move'){const target=data.get('destination')==='root'?null:Number(data.get('destination'));if((kind==='folder'&&!canMoveFolder(id,target))||(target!==null&&!db.folders.some(f=>f.id===target&&f.project===folderProject)))return $('#storage-error').textContent='この移動先には移動できません。';const peers=kind==='folder'?db.folders:db.files;if(peers.some(f=>f.id!==id&&f.project===folderProject&&(kind==='folder'?f.parent:f.folder)===target&&f.name===item.name))return $('#storage-error').textContent='移動先に同じ名前があります。';if(kind==='folder')item.parent=target;else item.folder=target;}else{const name=data.get('name').trim(),parent=mode==='create'?folderId:kind==='folder'?item.parent:item.folder,items=kind==='file'?db.files:db.folders;if(!name||/[\\/]/.test(name)||items.some(f=>f.project===folderProject&&(kind==='file'?f.folder:f.parent)===parent&&f.name===name&&f.id!==id))return $('#storage-error').textContent='空欄・区切り文字・同じ場所の重複名は使えません。';if(mode==='create')db.folders.push({id:Math.max(0,...db.folders.map(f=>f.id))+1,project:folderProject,parent:folderId,name});else item.name=name;}if(save()===false){db=before;item=kind==='folder'?db.folders.find(f=>f.id===id):db.files.find(f=>f.id===id);$('#storage-error').textContent='保存できませんでした。フォルダの変更は取り消しました。';return;}modal.close();render();toast('ブラウザ内のデモを更新しました');};}
const originalBind=bind;bind=function(){originalBind();const on=(id,fn,event='click')=>{const e=$('#'+id);if(e)e.addEventListener(event,fn);};const pf=$('#project-files');if(pf)pf.addEventListener('click',()=>{folderProject=current;folderId=null;fileFormat='';folderQuery='';render();});on('folder-project',e=>{folderProject=Number(e.target.value);folderId=null;fileFormat='';folderQuery='';render();},'change');on('file-format',e=>{fileFormat=e.target.value;render();},'change');on('folder-search',e=>{folderQuery=e.target.value;const pos=e.target.selectionStart;render();$('#folder-search').focus();$('#folder-search').setSelectionRange(pos,pos);},'input');document.querySelectorAll('[data-folder]').forEach(b=>b.onclick=()=>{folderId=b.dataset.folder==='root'?null:Number(b.dataset.folder);fileFormat='';folderQuery='';render();});on('new-folder',()=>storageDialog('create','folder',null));for(const mode of ['rename','move'])document.querySelectorAll('[data-'+mode+']').forEach(b=>b.onclick=()=>{const [kind,id]=b.dataset[mode].split(':');storageDialog(mode,kind,Number(id));});document.querySelectorAll('[data-document]').forEach(b=>b.onclick=()=>{const f=db.files.find(f=>f.id===Number(b.dataset.document));showModal(`<h2>${esc(f.name)}</h2><div class="preview"><small>${fileKind(f)} / ${esc(db.projects.find(p=>p.id===f.project).name)} / ${esc(folderPath(f.folder))}</small><div class="watermark">SAMPLE</div><p>UI確認用テスト文書です。実際の文書・設計図・ファイル実体は含みません。</p><p>${esc(f.state)}</p></div><div class="row"><button data-close>閉じる</button></div>`);});};ensureStorage();

// Local, read-only test knowledge. These are neither stored files nor AI search results.
(() => {
  const catalog = Object.freeze([
    { id: 'TEST-KN-001', type: '道路', title: 'テスト記事001：舗装前の確認項目', tags: ['舗装', '品質管理'], summary: '路面の状態と試験記録を確認する画面のテスト例です。', body: ['施工前の路面状況・材料区分・確認担当を、項目ごとに整理する想定です。', '確認結果と未確認事項を分けて記録し、必要な資料の所在を確認する流れを示します。'], evidence: 'テスト根拠文001：舗装の確認欄に、路面状況・材料区分・確認担当のテスト項目を置く。' },
    { id: 'TEST-KN-002', type: '道路', title: 'テスト記事002：施工段階の写真整理', tags: ['舗装', '施工管理'], summary: '施工段階に合わせて写真の分類を調べるテスト例です。', body: ['着手前・施工中・完了時という分類で、確認したい記録を探す想定です。', 'この画面に実際の写真はなく、検索操作を確認するための説明文だけを表示しています。'], evidence: 'テスト根拠文002：写真分類は着手前・施工中・完了時の3区分とするテスト設定。' },
    { id: 'TEST-KN-003', type: '道路', title: 'テスト記事003：交通規制の確認メモ', tags: ['交通安全', '安全管理'], summary: '交通規制の計画と確認事項を分けて見るテスト例です。', body: ['計画内容・確認先・保留事項を分け、確認漏れがないかを振り返る想定です。', '規制方法や実際の安全基準を定める内容ではありません。実務では適用される基準と承認済み計画を確認してください。'], evidence: 'テスト根拠文003：交通規制のメモは計画内容・確認先・保留事項で構成するテスト設定。' },
    { id: 'TEST-KN-004', type: '河川', title: 'テスト記事004：河川土工の記録整理', tags: ['河川土工', '施工管理'], summary: '施工区分と日々の記録を対応させるテスト例です。', body: ['施工区分・記録日・確認事項を同じ一覧にまとめる想定です。', '施工数量や計算値は含みません。工事と技術タグの組合せでテスト記事を探せます。'], evidence: 'テスト根拠文004：河川土工の記録欄に施工区分・記録日・確認事項を配置する。' },
    { id: 'TEST-KN-005', type: '河川', title: 'テスト記事005：護岸の品質確認メモ', tags: ['護岸', '品質管理'], summary: '材料確認と施工記録を関連付けて見るテスト例です。', body: ['材料の確認状況と施工記録の確認状況を別の項目として整理する想定です。', '本記事に実測値・品質判定・根拠資料のファイルはありません。'], evidence: 'テスト根拠文005：護岸の確認状況は材料確認と施工記録確認に分けるテスト設定。' },
    { id: 'TEST-KN-006', type: '河川', title: 'テスト記事006：水位変化と連絡記録', tags: ['河川土工', '安全管理'], summary: '観測内容と連絡内容を分けて記録するテスト例です。', body: ['観測時点・確認内容・連絡事項を分け、記録の参照先を整理する想定です。', '作業の可否や避難基準を判断する情報ではありません。実際の運用基準を別途確認してください。'], evidence: 'テスト根拠文006：観測時点・確認内容・連絡事項を見分けるためのサンプル項目。' },
    { id: 'TEST-KN-007', type: '農業', title: 'テスト記事007：用排水路の施工記録', tags: ['用排水路', '施工管理'], summary: '水路の区分と施工段階を整理するテスト例です。', body: ['対象区分・施工段階・確認担当を並べ、確認する記録を選ぶ想定です。', '実在する水路の名称・位置・図面は含みません。'], evidence: 'テスト根拠文007：用排水路のテスト記録を対象区分・施工段階・確認担当で整理する。' },
    { id: 'TEST-KN-008', type: '農業', title: 'テスト記事008：水路補修の確認一覧', tags: ['水路補修', '品質管理'], summary: '補修前後の確認項目を比較するテスト例です。', body: ['補修前と補修後の確認項目を同じ分類で整理する想定です。', '補修方法や適合性の判断を示すものではなく、画面操作用のテスト説明です。'], evidence: 'テスト根拠文008：水路補修のテスト一覧に補修前・補修後の確認欄を置く。' },
    { id: 'TEST-KN-009', type: '農業', title: 'テスト記事009：仮設通路の確認メモ', tags: ['仮設通路', '安全管理'], summary: '通路の確認状況と連絡事項を整理するテスト例です。', body: ['確認する項目・確認状況・連絡事項を分けて記録する想定です。', '現場の安全性を保証する内容ではありません。実際の現場では適用される計画や基準を確認してください。'], evidence: 'テスト根拠文009：仮設通路のメモを確認項目・確認状況・連絡事項の順に表示する。' }
  ]);
  // Only seeded demonstration projects have test articles. New entries do not acquire invented evidence.
  const demoProjects = new Map(['道路', '河川', '農業'].map(type => [type, db.projects.find(p => p.origin === 'demo' && p.type === type)?.id ?? null]));
  const state = { query: '', project: '', type: '', tag: '', article: '' };
  const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ja').trim();
  function records() {
    return catalog.map(article => ({ ...article, projectId: demoProjects.get(article.type) }))
      .filter(article => article.projectId !== null && db.projects.some(p => p.id === article.projectId && p.origin === 'demo'));
  }
  function selectArticles(input = state) {
    const terms = normalize(input.query).split(/\s+/).filter(Boolean);
    return records().filter(article => {
      const project = db.projects.find(p => p.id === article.projectId);
      const haystack = normalize([article.id, article.title, article.summary, article.body.join(' '), article.evidence, article.tags.join(' '), article.type, project.name, project.client].join(' '));
      return (!input.project || String(article.projectId) === String(input.project)) && (!input.type || article.type === input.type) && (!input.tag || article.tags.includes(input.tag)) && terms.every(term => haystack.includes(term));
    });
  }
  const option = (value, label, selected) => `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`;
  const scopeNotice = '<div class="kn-notice"><strong>テスト記事だけを対象にした検索デモ</strong><p>実ファイルの検索・AI回答・RAG・Google Drive連携は行いません。根拠文はこの画面専用の固定テスト文です。手入力・新規取込した工事には記事を自動追加しません。</p></div>';
  function articleDetails(article) {
    const project = db.projects.find(p => p.id === article.projectId);
    return `<section class="kn-workspace"><button class="back" id="kn-back">‹ 検索結果に戻る</button>${head(esc(article.title), `${esc(article.id)} · テスト記事`)}${scopeNotice}<article class="kn-article"><div class="kn-meta"><span class="badge">${esc(article.type)}</span><span>${esc(project.name)}</span></div><div class="kn-tags">${article.tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</div><p class="kn-summary">${esc(article.summary)}</p><h2>テスト本文</h2>${article.body.map(text => `<p>${esc(text)}</p>`).join('')}<section class="kn-evidence" aria-label="テスト根拠文"><h2>テスト根拠文</h2><p>${esc(article.evidence)}</p><small>出典識別子：${esc(article.id)}-SOURCE / UI確認用の固定文。実資料・現場記録の引用ではありません。</small></section><p class="kn-footnote">実務の判断・設計・施工の指示には使用できません。</p></article><button id="kn-back-bottom">検索結果に戻る</button></section>`;
  }
  window.renderKnowledge = function renderKnowledge() {
    if (state.project && !db.projects.some(p => String(p.id) === state.project)) state.project = '';
    const article = records().find(item => item.id === state.article);
    if (article) { app.innerHTML = articleDetails(article); return; }
    state.article = '';
    const list = selectArticles(), all = records();
    const tags = [...new Set(catalog.flatMap(item => item.tags))];
    const hasFilters = !!(state.query || state.project || state.type || state.tag);
    app.innerHTML = `<section class="kn-workspace">${head('工事・技術ナレッジ', '工事と技術の両方から、テスト記事と根拠文を調べられます。')}${scopeNotice}<form id="kn-search-form" class="kn-filters" role="search" aria-label="ナレッジ検索"><label class="kn-search-label">キーワード<input id="kn-query" type="search" maxlength="150" placeholder="例：舗装、品質管理、TEST-KN-001" value="${esc(state.query)}"></label><label>工事<select id="kn-project">${option('', 'すべての工事', state.project)}${db.projects.map(p => option(p.id, `${p.name}（${all.filter(item => item.projectId === p.id).length}件）`, state.project)).join('')}</select></label><label>工事区分<select id="kn-type">${option('', 'すべての区分', state.type)}${['道路','河川','農業','その他'].map(type => option(type,type,state.type)).join('')}</select></label><label>技術<select id="kn-tag">${option('', 'すべての技術', state.tag)}${tags.map(tag => option(tag,tag,state.tag)).join('')}</select></label><div class="kn-filter-actions"><button type="submit" class="primary">検索する</button><button type="button" id="kn-clear">条件をクリア</button></div></form><div class="kn-results-head"><h2>検索結果</h2><span role="status" aria-live="polite" id="kn-result-count">${list.length}件 / 全${all.length}テスト記事</span></div>${hasFilters ? `<p class="kn-applied">適用中：${[state.query ? `キーワード「${state.query}」` : '', state.project ? db.projects.find(p => String(p.id) === state.project)?.name : '', state.type, state.tag].filter(Boolean).map(esc).join(' / ')}</p>` : ''}<div class="kn-results">${list.map(item => {
      const project = db.projects.find(p => p.id === item.projectId);
      return `<article class="kn-card"><div class="kn-meta"><span>${esc(item.id)}</span><span class="badge">${esc(item.type)}</span></div><h3><button data-kn-open="${item.id}">${esc(item.title)}</button></h3><p class="kn-project-name">工事：${esc(project.name)}</p><p>${esc(item.summary)}</p><div class="kn-tags">${item.tags.map(tag => `<button data-kn-tag="${esc(tag)}" aria-label="技術「${esc(tag)}」で絞り込む">${esc(tag)}</button>`).join('')}</div><button class="kn-read" data-kn-open="${item.id}" aria-label="${esc(item.title)}の本文とテスト根拠文を開く">本文・テスト根拠文を見る →</button></article>`;
    }).join('') || '<div class="kn-empty"><h3>該当するテスト記事はありません</h3><p>工事・技術・キーワードの組合せを変更してください。手入力・新規取込した工事には記事がありません。</p><button id="kn-empty-clear">条件をクリアして全記事を見る</button></div>'}</div><p class="kn-footnote">テスト記事は読むだけのサンプルです。検索語・絞り込みはこの画面内でのみ保持します。</p></section>`;
  };
  function refresh(focusId) {
    render();
    if (focusId) document.getElementById(focusId)?.focus();
  }
  function clear() {
    Object.assign(state, { query: '', project: '', type: '', tag: '', article: '' });
    refresh('kn-query');
  }
  window.bindKnowledge = function bindKnowledge() {
    if (!document.getElementById('kn-search-form') && !document.getElementById('kn-back')) return;
    const form = document.getElementById('kn-search-form');
    if (form) {
      form.onsubmit = event => { event.preventDefault(); state.query = document.getElementById('kn-query').value.trim(); refresh('kn-query'); };
      const input = document.getElementById('kn-query');
      const updateQuery = event => {
        state.query = input.value;
        if (event?.isComposing) return;
        const position = input.selectionStart;
        refresh('kn-query');
        const replacement = document.getElementById('kn-query');
        if (position !== null) replacement?.setSelectionRange(position, position);
      };
      input.oninput = updateQuery;
      input.oncompositionend = updateQuery;
      input.onsearch = () => { state.query = input.value; refresh('kn-query'); };
      for (const [id, key] of [['kn-project', 'project'], ['kn-type', 'type'], ['kn-tag', 'tag']]) {
        document.getElementById(id).onchange = event => { state[key] = event.target.value; refresh(id); };
      }
      document.getElementById('kn-clear').onclick = clear;
      const empty = document.getElementById('kn-empty-clear');
      if (empty) empty.onclick = clear;
    }
    app.querySelectorAll('[data-kn-open]').forEach(button => {
      button.onclick = () => { state.article = button.dataset.knOpen; refresh('kn-back'); window.scrollTo(0, 0); };
    });
    app.querySelectorAll('[data-kn-tag]').forEach(button => {
      button.onclick = () => { state.tag = button.dataset.knTag; refresh('kn-tag'); };
    });
    for (const id of ['kn-back', 'kn-back-bottom']) {
      const button = document.getElementById(id);
      if (button) button.onclick = () => { state.article = ''; refresh('kn-query'); };
    }
  };
  // Exposes read-only projections for focused checks; does not alter the UI state or persistent data.
  window.knowledgeDemo = Object.freeze({ records, selectArticles });
})();
