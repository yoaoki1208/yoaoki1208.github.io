/* UI-only preview. No server, authentication, real data, or network access. */
(function () {
  'use strict';
  const M = window.TaskPreviewModel;
  const STORE = 'construction-project-entry-20261107-v1-tasks';
  const PRESETS = 'construction-project-entry-20261107-v1-views';
  const host = document.querySelector('[data-page="deadlines"]');
  host.id = 'task-workspace';
  let profile = 'all', overviewOpen = false, active = false;
  const sessions = new Map();
  let saveWarning = '';
  function read(key) { try { return JSON.parse(window.referenceMemoryStore.getItem(key)); } catch { return null; } }
  const rawPresets = read(PRESETS);
  let presets = rawPresets && typeof rawPresets === 'object' && !Array.isArray(rawPresets) ? rawPresets : {};
  let view = M.normalizeView(presets[profile], profile);
  let completion = read(STORE);
  function write(key, value) {
    try { window.referenceMemoryStore.setItem(key, JSON.stringify(value)); saveWarning = ''; return true; }
    catch { saveWarning = 'ブラウザ保存が使えません。変更はこの画面を閉じるまで有効です。'; return false; }
  }
  function tasks() { return M.restoreCompleted(M.seedTasks(db.projects), completion); }
  function profileName(value = profile) { return value === 'all' ? '個人ビュー' : value + 'の担当ビュー'; }
  function savedView() { return M.normalizeView(presets[profile], profile); }
  function changed() { return JSON.stringify(view) !== JSON.stringify(savedView()); }
  function stateBadge(t) { const s = M.STATUS[M.taskStatus(t)]; return `<span class="tk-status tk-${s.tone}"><span aria-hidden="true">${t.completed ? '✓' : M.taskStatus(t) === 'overdue' ? '!' : '●'}</span>${s.label}</span>`; }
  function dueText(t) {
    const left = M.daysLeft(t.due);
    if (left === null) return '<span class="tk-date">未設定</span><small class="tk-relative">期日を確認</small>';
    const relation = t.completed ? '完了済み' : left < 0 ? Math.abs(left) + '日超過' : left === 0 ? '基準日が期日' : 'あと' + left + '日';
    return `<span class="tk-date">${t.due.slice(5).replace('-', '/')}<small>${t.time}</small></span><small class="tk-relative">${relation}</small>`;
  }
  function ownerChip(name) { return `<span class="tk-person"><span aria-hidden="true" class="tk-avatar tk-person-${M.PEOPLE.indexOf(name)}">${esc(name.slice(-1))}</span>${esc(name)}</span>`; }
  function option(value, label, selected) { return `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(label)}</option>`; }
  function projectCode(p) { return 'K-' + String(p.id).padStart(3, '0'); }
  function saveView(next = view) {
    view = M.normalizeView(next, profile);
    const nextPresets = { ...presets, [profile]: M.clone(view) };
    sessions.set(profile, M.clone(view));
    const persisted = write(PRESETS, nextPresets);
    if (persisted) presets = nextPresets;
    renderTasks();
    toast(persisted ? profileName() + 'をこのブラウザに保存しました' : saveWarning);
  }
  function setCompletion(id, value) {
    if (!tasks().some(t => t.id === id)) return;
    if (!completion || typeof completion !== 'object' || Array.isArray(completion)) completion = {};
    completion[id] = value;
    const persisted = write(STORE, completion);
    renderTasks();
    toast(persisted ? value ? 'デモタスクを完了にしました。完了タブで確認できます。' : 'デモタスクを未完了に戻しました。' : saveWarning);
  }
  function projectProgressBadge(p) {
    const progress = PROCUREMENT_STATUSES.includes(p.procurementStatus) ? p.procurementStatus : '未設定';
    return `<span class="tk-project-progress ${progress === '取り止め' ? 'is-cancelled' : ''}">案件進行：${esc(progress)}</span>`;
  }
  function row(t, p) {
    return `<tr class="${t.completed ? 'tk-row-done' : ''}"><td class="tk-project-cell"><button data-tk-project-detail="${p.id}" class="tk-link"><span>${esc(p.name)}</span></button><small>${projectCode(p)}</small>${projectProgressBadge(p)}</td><td class="tk-title-cell"><button data-tk-detail="${t.id}" class="tk-title-link">${esc(t.title)}</button></td>${view.columns.includes('type') ? `<td><span class="tk-type">${esc(t.type)}</span></td>` : ''}<td class="tk-due-cell">${dueText(t)}</td>${view.columns.includes('owner') ? `<td>${ownerChip(t.owner)}</td>` : ''}${view.columns.includes('client') ? `<td class="tk-client">${esc(p.client)}</td>` : ''}<td>${stateBadge(t)}</td><td><button class="tk-action" data-tk-toggle="${t.id}" aria-label="${esc(p.name + '：' + t.title)}を${t.completed ? '未完了に戻す' : '完了にする'}">${t.completed ? '戻す' : '完了にする'}</button></td></tr>`;
  }
  function card(t, p) {
    return `<article class="tk-card ${t.completed ? 'tk-row-done' : ''}"><div class="tk-card-top">${stateBadge(t)}${view.columns.includes('type') ? `<span class="tk-type">${esc(t.type)}</span>` : ''}</div><button class="tk-title-link" data-tk-detail="${t.id}">${esc(t.title)}</button><button class="tk-card-project tk-link" data-tk-project-detail="${p.id}">${esc(p.name)}</button>${projectProgressBadge(p)}<div class="tk-card-meta"><div class="tk-card-due"><span class="tk-mini-label">期日</span>${dueText(t)}</div>${view.columns.includes('owner') ? ownerChip(t.owner) : ''}</div>${view.columns.includes('client') ? `<div class="tk-mini-label">発注者：${esc(p.client)}</div>` : ''}<div class="tk-card-footer"><span>${projectCode(p)}</span><button class="tk-action" data-tk-toggle="${t.id}" aria-label="${esc(p.name + '：' + t.title)}を${t.completed ? '未完了に戻す' : '完了にする'}">${t.completed ? '未完了に戻す' : '✓ 完了にする'}</button></div></article>`;
  }
  function renderTasks() {
    const all = tasks(), allSummary = M.summary(all);
    const list = M.selectTasks(all, db.projects, view);
    const scope = M.summary(M.selectTasks(all, db.projects, { ...view, status: 'all' }));
    const projectMap = new Map(db.projects.map(p => [p.id, p]));
    const projectGroups = db.projects.map(p => ({ p, s: M.summary(all.filter(t => t.project === p.id)) }));
    const statuses = [['open', '未完了'], ['all', 'すべて'], ['overdue', '期限超過'], ['soon', '期限間近'], ['waiting', '承認待ち'], ['working', '進行中'], ['done', '完了']];
    const currentStatus = statuses.find(([id]) => id === view.status)[1];
    const filtersApplied = !!view.query || !!view.project || !!view.owner || view.types.length !== M.TYPES.length;
    host.innerHTML = `
      <div class="tk-heading"><div><p class="tk-eyebrow">WORK MANAGEMENT <span>UI PREVIEW</span></p><h1>工事・タスク期限一覧</h1><p class="tk-lead">工事ごとの「次にやること」を、ひとつの画面で。</p></div><div class="tk-demo-date"><span>デモ基準日</span><strong>2026.11.07 <small>土</small></strong><small>期日の色・残日数はこの日を基準に表示</small></div></div>
      <div class="tk-viewbar"><div><label for="tk-profile">表示ビュー</label><select id="tk-profile">${option('all', '個人ビュー（全担当）', profile)}${M.PEOPLE.map(p => option(p, p + 'の担当ビュー', profile)).join('')}</select><span class="tk-save-state ${changed() ? 'is-dirty' : ''}">${changed() ? '未保存の変更' : Object.prototype.hasOwnProperty.call(presets, profile) ? 'ブラウザに保存済み' : '標準設定'}</span></div><div class="tk-view-actions"><button class="tk-button" id="tk-settings"><span aria-hidden="true">☷</span> 表示設定</button><button class="tk-button tk-primary" id="tk-save">このビューを保存</button></div><p>テスト用担当者の表示例です。設定はこのブラウザ内のみ。ログイン・本人識別・端末間同期はありません。</p></div>
      ${saveWarning ? `<div class="tk-storage-warning" role="alert">${esc(saveWarning)}</div>` : ''}
      <div class="tk-summary-heading"><span>${filtersApplied ? '絞り込み条件内' : '全' + db.projects.length + '工事'}の集計 <small>状態指定を除く</small></span><span>${scope.total} タスク</span></div>
      <div class="tk-metrics">${[['overdue','期限超過',scope.overdue,'danger','基準日より前の未完了'],['soon','期限間近',scope.soon,'warning','基準日から2日以内'],['open','未完了',scope.open,'info','対応中・承認待ちを含む'],['done','完了',scope.done,'success','対応済みタスク']].map(([state,label,count,tone,hint]) => `<button class="tk-metric ${view.status === state ? 'is-selected' : ''}" data-tk-status="${state}" aria-pressed="${view.status === state}"><span class="tk-metric-label"><i class="tk-dot tk-${tone}"></i>${label}<span aria-hidden="true">↗</span></span><strong>${count}<small>件</small></strong><span class="tk-metric-hint">${hint}</span></button>`).join('')}</div>
      <details class="tk-overview" ${overviewOpen ? 'open' : ''}><summary><span><strong>全${db.projects.length}工事を見渡す</strong><small>${allSummary.total}タスク · ${projectGroups.filter(g => g.s.overdue).length}工事に期限超過</small></span><span class="tk-overview-hint">工事別の状況 <span aria-hidden="true">⌄</span></span></summary><div class="tk-overview-body"><p>全工事の状況です。工事を選ぶと、その工事の全タスクを表示します。</p><div class="tk-project-grid">${projectGroups.map(({p,s}) => `<button class="tk-project-tile ${String(p.id) === view.project ? 'is-selected' : ''}" data-tk-project="${p.id}" aria-label="${esc(p.name)}、完了${s.done}/${s.total}件、期限超過${s.overdue}件"><span class="tk-project-number">${projectCode(p)}${s.overdue ? `<b>超過 ${s.overdue}</b>` : s.soon ? `<b class="near">間近 ${s.soon}</b>` : '<b class="clear">超過なし</b>'}</span><strong>${esc(p.name)}</strong><span class="tk-progress-track"><i style="width:${s.total ? s.done / s.total * 100 : 0}%"></i></span><small>完了 ${s.done} / ${s.total}件</small></button>`).join('') || '<p>工事がまだありません。</p>'}</div></div></details>
      <section class="tk-list-panel" aria-label="工事タスク一覧"><div class="tk-list-heading"><div><h2>タスク一覧</h2><span id="tk-result-count" role="status" aria-live="polite">${list.length}件 / ${new Set(list.map(t => t.project)).size}工事</span></div><label class="tk-sort-label" for="tk-sort">並び順<select id="tk-sort">${[['priority','優先度順'],['dueAsc','期日が近い順'],['dueDesc','期日が遠い順'],['project','工事名順'],['owner','担当者順']].map(([v,l]) => option(v,l,view.sort)).join('')}</select></label></div>
      <div class="tk-filters"><label class="tk-search"><span aria-hidden="true">⌕</span><input id="tk-search" type="search" maxlength="150" placeholder="工事名・タスク・発注者を検索" aria-label="工事名・タスク・発注者を検索" value="${esc(view.query)}"></label><label class="tk-filter-field"><span>担当者</span><select id="tk-owner">${option('', 'すべての担当者', view.owner)}${M.PEOPLE.map(p => option(p,p,view.owner)).join('')}</select></label><label class="tk-filter-field tk-project-filter"><span>工事</span><select id="tk-project">${option('', 'すべての工事（' + db.projects.length + '）', view.project)}${db.projects.map(p => option(String(p.id), p.name, view.project)).join('')}</select></label><button class="tk-text-button" id="tk-clear">絞り込み解除</button></div>
      <div class="tk-tabs" role="group" aria-label="タスクの状態で絞り込み">${statuses.map(([id,label]) => `<button data-tk-status="${id}" class="${view.status === id ? 'is-active' : ''}" aria-pressed="${view.status === id}">${label}<span>${id === 'all' ? scope.total : scope[id]}</span></button>`).join('')}</div>
      ${view.types.length !== M.TYPES.length ? `<div class="tk-active-filter">種別：${view.types.map(esc).join('・') || '選択なし'}<button id="tk-types-reset">全種別に戻す</button></div>` : ''}
      ${list.length ? `<div class="tk-table-scroll" tabindex="0" role="region" aria-label="工事タスク表。横方向にもスクロールできます"><table class="tk-table"><caption class="tk-sr-only">${currentStatus}のタスク、${list.length}件。デモ基準日${M.DEMO_DATE}。</caption><thead><tr><th scope="col">工事名</th><th scope="col">タスク</th>${view.columns.includes('type') ? '<th scope="col">種別</th>' : ''}<th scope="col">期日</th>${view.columns.includes('owner') ? '<th scope="col">担当</th>' : ''}${view.columns.includes('client') ? '<th scope="col">発注者</th>' : ''}<th scope="col">状態</th><th scope="col">操作</th></tr></thead><tbody>${list.map(t => row(t, projectMap.get(t.project))).join('')}</tbody></table></div><div class="tk-mobile-cards">${list.map(t => card(t, projectMap.get(t.project))).join('')}</div>` : `<div class="tk-empty"><span aria-hidden="true">✓</span><h3>${view.status === 'done' ? 'この条件の完了タスクはありません' : view.status === 'open' && !filtersApplied ? '未完了のタスクはありません' : '該当するタスクはありません'}</h3><p>${all.length ? '検索語・担当者・工事・状態・タスク種別を変更してください。' : 'このプレビューに表示できる工事データがありません。'}</p><button class="tk-button" id="tk-empty-reset">${all.length ? '全タスクを表示' : 'プレビューを初期状態に戻す'}</button></div>`}
      <div class="tk-list-foot"><span>${currentStatus} ${list.length}件を表示 · ${view.sort === 'priority' ? '期限超過 → 期限間近 → 承認待ち → 進行中 → 完了' : '指定した並び順を適用'}</span><span>固定デモ・手入力テスト</span></div></section>
      <p class="tk-bottom-note">初期25工事の100タスクだけを固定デモ生成しています。手入力・サンプル取込で追加した工事はタスク0件です。実務タスクの作成・通知は行いません。<br>期限間近＝基準日を含む2日後まで。完了済みは期日が過ぎても超過扱いにしません。<button id="tk-reset-tasks">タスクのデモ状態をリセット</button></p>`;
    host.querySelector('.tk-overview').addEventListener('toggle', e => { overviewOpen = e.target.open; });
    const navCount = document.querySelector('.nav [data-page-link="deadlines"] .count');
    if (navCount) { navCount.textContent = allSummary.overdue; navCount.setAttribute('aria-label', '期限超過 ' + allSummary.overdue + '件'); }
    syncActive();
    window.syncProjectWorkbench?.();
  }
  function syncActive() {
    document.body.classList.toggle('task-preview-active', active);
    if (active) {
      document.title = '工事・タスク期限一覧 | 入札・工事実績AI';
      document.querySelectorAll('.nav [data-page-link]').forEach(b => b.classList.toggle('active', b.dataset.pageLink === 'deadlines'));
      mobileNavigation.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.mobilePage === 'deadlines'));
    }
  }
  function taskDetail(id) {
    const task = tasks().find(t => t.id === id), p = task && db.projects.find(p => p.id === task.project);
    if (!task || !p) return;
    showModal(`<div class="tk-detail-dialog"><p class="tk-eyebrow">TASK DETAIL · ${projectCode(p)}</p><h2>${esc(task.title)}</h2><p>${esc(p.name)}</p><div class="tk-detail-status">${stateBadge(task)}<span class="tk-type">${esc(task.type)}</span></div><dl><div><dt>期日</dt><dd>${esc(task.due || '未設定')} ${esc(task.time || '')}</dd></div><div><dt>担当</dt><dd>${esc(task.owner)}（テスト）</dd></div><div><dt>作業段階</dt><dd>${task.completed ? '対応完了' : task.stage === 'waiting' ? '承認待ち' : '進行中'}</dd></div></dl><p>${esc(task.memo)}</p><div class="tk-dialog-note">デモ基準日：${M.DEMO_DATE}。完了状態はこのブラウザだけに保存されます。</div><div class="row"><button data-close>閉じる</button><button class="primary" id="tk-dialog-complete">${task.completed ? '未完了に戻す' : '完了にする'}</button></div></div>`);
    document.querySelector('#tk-dialog-complete').onclick = () => { modal.close(); setCompletion(id, !task.completed); };
  }
  function settings() {
    let draftView = M.clone(view);
    const draw = () => {
      showModal(`<form id="tk-settings-form" class="tk-settings-dialog"><p class="tk-eyebrow">VIEW SETTINGS</p><h2>${esc(profileName())}の表示設定</h2><p>表示項目とタスク種別を選べます。現在の検索・絞り込み・並び順もこのビューに保存します。</p><fieldset><legend>必須項目</legend><div class="tk-required-columns"><span>✓ 工事名</span><span>✓ タスク</span><span>✓ 期日</span><span>✓ 状態</span></div><small>取り違えを防ぐため、必須項目は非表示にできません。</small></fieldset><fieldset><legend>追加で表示する項目</legend><div class="tk-check-grid">${[['type','タスク種別'],['owner','担当者'],['client','発注者']].map(([id,label]) => `<label><input type="checkbox" name="columns" value="${id}" ${draftView.columns.includes(id) ? 'checked' : ''}>${label}</label>`).join('')}</div></fieldset><fieldset><legend>一覧に表示するタスク種別</legend><div class="tk-check-grid">${M.TYPES.map(type => `<label><input type="checkbox" name="types" value="${type}" ${draftView.types.includes(type) ? 'checked' : ''}>${type}</label>`).join('')}</div><small>すべて外すと一覧は0件になります。</small></fieldset><div class="tk-dialog-note">保存先：この端末のブラウザ内。担当者ビューは表示プリセットで、認証・閲覧権限・他端末との同期ではありません。</div><p id="tk-settings-note" role="status"></p><button type="button" class="tk-text-button" id="tk-settings-reset">このビューを標準設定に戻す</button><div class="row tk-dialog-actions"><button type="button" data-close>キャンセル</button><button class="primary" type="submit">設定を保存して適用</button></div></form>`);
      document.querySelector('#tk-settings-reset').onclick = () => {
        draftView = M.defaultView(profile);
        modal.close(); draw();
        document.querySelector('#tk-settings-note').textContent = '標準設定を準備しました。保存するまで反映されません。';
      };
      document.querySelector('#tk-settings-form').onsubmit = e => {
        e.preventDefault();
        const f = new FormData(e.target);
        draftView.columns = f.getAll('columns'); draftView.types = f.getAll('types');
        modal.close(); saveView(draftView);
      };
    };
    draw();
  }
  function resetTaskState() {
    showModal('<h2>タスクのデモ状態をリセット</h2><p>この追加プレビューで変更したタスクの完了状態だけを初期状態に戻します。表示設定・既存アプリの保存データは変更しません。</p><div class="row"><button data-close>キャンセル</button><button class="primary" id="tk-confirm-reset">リセットする</button></div>');
    document.querySelector('#tk-confirm-reset').onclick = () => { completion = {}; const persisted = write(STORE, completion); modal.close(); renderTasks(); toast(persisted ? 'タスクの完了状態を初期化しました' : saveWarning); };
  }
  host.addEventListener('input', e => {
    if (e.target.id !== 'tk-search') return;
    view.query = e.target.value;
    const position = e.target.selectionStart;
    renderTasks();
    const input = document.querySelector('#tk-search'); input.focus();
    if (position !== null) input.setSelectionRange(position, position);
  });
  host.addEventListener('change', e => {
    const map = { 'tk-owner': 'owner', 'tk-project': 'project', 'tk-sort': 'sort' };
    if (map[e.target.id]) { view[map[e.target.id]] = e.target.value; renderTasks(); document.getElementById(e.target.id)?.focus(); }
    if (e.target.id === 'tk-profile') {
      sessions.set(profile, M.clone(view)); profile = e.target.value;
      view = sessions.has(profile) ? M.clone(sessions.get(profile)) : M.normalizeView(presets[profile], profile);
      renderTasks(); document.querySelector('#tk-profile').focus();
    }
  });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tkStatus) { view.status = b.dataset.tkStatus; renderTasks(); host.querySelector('.tk-tabs [data-tk-status="' + view.status + '"]')?.focus({preventScroll:true}); }
    else if (b.dataset.tkProject) { view = { ...M.defaultView(), columns: view.columns, project: b.dataset.tkProject, status: 'all' }; renderTasks(); document.querySelector('.tk-list-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (b.dataset.tkProjectDetail) { current = Number(b.dataset.tkProjectDetail); returnPage = 'tasks'; page = 'detail'; render(); window.scrollTo(0,0); }
    else if (b.dataset.tkDetail) taskDetail(b.dataset.tkDetail);
    else if (b.dataset.tkToggle) { const t = tasks().find(t => t.id === b.dataset.tkToggle); if(t) setCompletion(t.id, !t.completed); }
    else if (b.id === 'tk-settings') settings();
    else if (b.id === 'tk-save') saveView();
    else if (b.id === 'tk-types-reset') { view.types = [...M.TYPES]; renderTasks(); }
    else if (b.id === 'tk-clear' || b.id === 'tk-empty-reset') {
      if (b.id === 'tk-empty-reset' && !db.projects.length) { document.querySelector('#reset').click(); return; }
      view = { ...M.defaultView(), columns: view.columns, status: b.id === 'tk-empty-reset' ? 'all' : view.status }; renderTasks();
    } else if (b.id === 'tk-reset-tasks') resetTaskState();
  });
  const taskNav = document.querySelector('.nav [data-page-link="deadlines"]');
  taskNav.querySelector('.txt').textContent = '工事タスク'; taskNav.setAttribute('aria-label', '工事・タスク期限一覧');
  const taskMobile = document.createElement('button'); taskMobile.dataset.mobilePage = 'deadlines'; taskMobile.innerHTML = '☑<span>タスク</span>'; taskMobile.onclick = () => { showPage('deadlines'); window.scrollTo(0,0); };
  mobileNavigation.insertBefore(taskMobile, document.querySelector('#mobile-menu'));
  const previousMenu = document.querySelector('#mobile-menu').onclick;
  document.querySelector('#mobile-menu').onclick = () => { previousMenu(); const button = modal.querySelector('[data-route="deadlines"]'); if(button) button.textContent = '工事・タスク期限一覧'; };
  const previousShowPage = showPage, previousRender = render;
  showPage = function (name) {
    active = name === 'deadlines'; syncActive();
    if (active) { page = 'tasks'; legacyShowPage('deadlines'); history.replaceState(null, '', '#deadlines'); renderTasks(); }
    else {
      if (!['cases','case-detail','records','import','files'].includes(name)) page = name;
      previousShowPage(name); syncActive();
      if (!['cases','case-detail','records','import','files'].includes(name)) history.replaceState(null, '', '#' + name);
      mobileNavigation.querySelectorAll('[data-mobile-page]').forEach(b => b.classList.toggle('active', b.dataset.mobilePage === name));
    }
  };
  render = function () {
    active = page === 'tasks';
    if (active) { legacyShowPage('deadlines'); history.replaceState(null, '', '#deadlines'); renderTasks(); }
    else { previousRender(); syncActive(); }
  };
  const resetButton = document.querySelector('#reset');
  resetButton.onclick = () => {
    showModal('<h2>隔離プレビューをリセット</h2><p>このプレビューの工事データ・完了状態・表示プリセットを初期状態に戻します。既存アプリの保存データは変更しません。</p><div class="row"><button data-close>キャンセル</button><button class="primary" id="tk-reset-all">プレビューをリセットする</button></div>');
    document.querySelector('#tk-reset-all').onclick = () => {
      db = seed(); ensureStorage(); window.resetManualDraft?.(); const okProjects = write(key, db); completion = {}; presets = {}; sessions.clear(); profile = 'all'; view = M.defaultView();
      const okTasks = write(STORE, completion), okViews = write(PRESETS, presets);
      page = 'tasks'; query = ''; filter = ''; step = 0; current = 1; folderProject = 1; folderId = null; folderQuery = ''; fileFormat = ''; importTarget = 'new';
      modal.close(); showPage('deadlines'); toast(okProjects && okTasks && okViews ? '隔離プレビューを初期状態に戻しました' : '画面を初期化しましたが、ブラウザ保存が使えません');
    };
  };
  const notice = document.querySelector('.demo-notice');
  notice.childNodes[0].textContent = '架空のUI確認用テスト専用｜実データ入力禁止・自由文の自動匿名化なし。保存はこのブラウザ内のみ。本体登録・外部連携・送信なし。 ';
  const originalSearch = globalSearch.onchange;
  globalSearch.onchange = () => { if (active) { view.query = globalSearch.value; renderTasks(); } else originalSearch(); };
  showPage((window.taskPreviewEntryHash || '').slice(1) || 'deadlines');
})();
