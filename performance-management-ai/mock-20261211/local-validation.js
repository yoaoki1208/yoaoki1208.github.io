/* Loopback-only persistence adapter. The supplied UI remains the reference. */
(() => {
  'use strict';
  let local = { projects: [], files: [], folders: [] };
  let intake = null;
  let activeFolder = '';
  const labels = { name: '工事件名', client: '発注機関', type: '工種', bidStart: '入札開始日', bidEnd: '入札締切日', date: '開札日' };
  const sizeLabel = n => (n / 1024).toFixed(1) + ' KB';
  const localProject = id => local.projects.find(p => p.id === Number(id));
  const localTime = value => new Date(value).toLocaleString('ja-JP', {timeZone:'Asia/Tokyo',hour12:false}) + ' JST';
  const errorText = e => e.message || '操作を完了できませんでした。';

  async function request(path,value){return window.STATIC_MOCK_API(path,value);}

  async function refresh() {
    local = await request('/api/state');
    db.projects = [...db.projects.filter(p => p.origin !== 'local-validation'), ...local.projects];
    db.files = [...db.files.filter(f => !f.blobId), ...local.files];
    const ids = new Set(local.projects.map(p => p.id));
    db.folders = [...db.folders.filter(f => !ids.has(f.project)), ...local.folders];
  }

  function start(target = null) {
    intake = { stage: 'select', files: [], values: { name: '', client: '', type: '', bidStart: '', bidEnd: '', date: '' }, target,
      error: '', key: crypto.randomUUID(), busy: false };
    if (target) Object.assign(intake.values, localProject(target));
    page = 'import'; importKind = '入札資料';
    if (modal.open) modal.close();
    render(); window.scrollTo(0, 0);
  }
  window.startLocalIntake = start;

  function field(k) {
    const value = intake.values[k] || '';
    return `<label class="pe-field"><span>${labels[k]} ${['name', 'client', 'type'].includes(k) ? '<small>必須</small>' : '<small>不明なら空欄</small>'}</span>${k === 'type'
      ? `<select name="${k}" required ${intake.target ? 'disabled' : ''}><option value="">選択してください</option>${PROJECT_TYPES.map(t => `<option ${t === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`
      : `<input name="${k}" type="${k.startsWith('bid') || k === 'date' ? 'date' : 'text'}" value="${esc(value)}" maxlength="100" ${intake.target ? 'disabled' : ''} ${['name', 'client'].includes(k) ? 'required' : ''}>`}</label>`;
  }

  function renderLocalIntake() {
    if (!intake) start();
    const s = intake;
    app.innerHTML = `<div class="pe-workspace"><div class="pe-heading"><div><span class="pe-eyebrow">PROJECT INTAKE</span><h1>入札資料を、使える案件情報に</h1><p>資料一式 → 項目の確認 → 登録内容の確認 → 案件スレッド</p></div><button id="lv-back">案件一覧へ戻る</button></div><div class="pe-safety"><b>Vercel検証 · 架空資料専用</b><span>PC内の一時保管領域に原本を保存します。AI/OCR・ウイルス検査・暗号化は未接続です。ログインと案件権限を適用します。</span></div><ol class="pe-steps">${[['select', '資料一式'], ['review', '確認・修正'], ['confirm', '登録内容の確認'], ['done', '完了']].map(([id, title], i) => `<li class="${id === s.stage ? 'current' : ''}"><span>${i + 1}</span>${title}</li>`).join('')}</ol><p class="pe-error" role="alert" id="lv-error">${esc(s.error)}</p><div id="lv-body"></div></div>`;
    const body = document.querySelector('#lv-body');
    if (s.stage === 'select') {
      body.innerHTML = `<div class="pe-select-layout"><section class="pe-card"><div class="pe-section-head"><div><h2>1案件分の資料をまとめる</h2><p>PDF・Word・Excel・画像・XML・CAD・テキスト・ZIPを一括登録</p></div><span class="pe-badge">${s.files.length}資料</span></div><label class="pe-field">登録先<select id="lv-target"><option value="">新規案件として登録</option>${local.projects.map(p => `<option value="${p.id}" ${p.id === Number(s.target) ? 'selected' : ''}>${esc(p.name)} に資料を追加</option>`).join('')}</select></label><div class="pe-drop" id="lv-drop"><span>▤</span><h3>公告・説明書・数量表・図面</h3><p>複数ファイルを選択、またはここへドロップ</p><label class="lv-file-button">資料を選択<input id="lv-files" aria-label="資料を選択" type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.tif,.tiff,.xml,.dwg,.dxf,.csv,.txt,.zip"></label><p>1資料2MBまで。ZIPは原本を保持し、展開後4MB・100件以内。</p></div><div class="pe-doc-list">${s.files.map((f, i) => `<label><span class="pe-file-icon">${esc(f.name.split('.').pop().toUpperCase())}</span><span><strong>${esc(f.name)}</strong><small>${sizeLabel(f.size)} · 未送信</small></span><button data-lv-remove="${i}" aria-label="${esc(f.name)}を選択解除">解除</button></label>`).join('')}</div><div class="pe-actions"><button class="primary" id="lv-review" ${s.files.length ? '' : 'disabled'}>項目の確認へ →</button></div></section><aside class="pe-card pe-help"><h2>原本と判断を残す</h2><b>01 資料一式</b><p>選択だけでは保存しません。確認後、原本とSHA-256を専用DBに保存します。ZIP内の相対パス・暗号化・入れ子は拒否します。</p><b>02 案件スレッド</b><p>資料・確認事項・担当者メモを同じ案件IDで管理します。標準10フォルダを作成します。</p><div class="pe-callout">AI・OCRは接続未設定です。抽出済みとして架空の値を埋めず、原資料を確認して手入力します。</div></aside></div>`;
      const add = incoming => {
        s.error = '';
        for (const f of incoming) {
          if (f.size > 2 * 1024 * 1024 || !f.size) { s.error = '空のファイル・2MB超のファイルは選択できません。'; continue; }
          if (!s.files.some(x => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified)) s.files.push(f);
        }
        if (s.files.length > 100) { s.files = s.files.slice(0, 100); s.error = '100資料以内で選択してください。'; }
        render();
      };
      document.querySelector('#lv-files').onchange = e => add(e.target.files);
      const drop = document.querySelector('#lv-drop');
      drop.ondragover = e => { e.preventDefault(); drop.classList.add('lv-drag'); };
      drop.ondragleave = () => drop.classList.remove('lv-drag');
      drop.ondrop = e => { e.preventDefault(); add(e.dataTransfer.files); };
      document.querySelector('#lv-target').onchange = e => { s.target = e.target.value ? Number(e.target.value) : null; if (s.target) Object.assign(s.values, localProject(s.target)); };
      document.querySelectorAll('[data-lv-remove]').forEach(b => b.onclick = () => { s.files.splice(Number(b.dataset.lvRemove), 1); render(); });
      document.querySelector('#lv-review').onclick = () => { s.stage = 'review'; s.error = ''; render(); };
    }
    if (s.stage === 'review') {
      body.innerHTML = `<div class="pe-review-note"><strong>AI/OCR：接続未設定</strong><span>原資料を確認して手入力します。日付のみの情報に時刻を付けません。</span></div><form id="lv-review-form"><div class="pe-review-layout"><section class="pe-card"><h2>登録する原本</h2>${s.files.map(f => `<p>${esc(f.name)} <small>${sizeLabel(f.size)}</small></p>`).join('')}<p>原本は変更しません。ZIPの場合は登録時に安全性と展開容量を確認します。</p><div class="pe-callout">日付・参加資格・評価基準の自動抽出は未実装です。今回入力する日付は仮日付として扱い、重要条件は要確認のまま残します。</div></section><section class="pe-card"><h2>案件データ</h2>${s.target ? '<p>既存案件への資料追加です。既存の確定値は変更しません。</p>' : ''}<div class="pe-fields">${Object.keys(labels).map(field).join('')}</div></section></div><div class="pe-review-footer"><label class="pe-ack"><input type="checkbox" required><span>資料と入力項目を照合しました。不明な日付は空欄とし、要確認の項目は後から確認します。</span></label><div class="pe-actions"><button type="button" id="lv-select">資料の選択に戻る</button><button class="primary">登録内容を確認する →</button></div></div></form>`;
      document.querySelector('#lv-select').onclick = () => { s.stage = 'select'; render(); };
      document.querySelector('#lv-review-form').onsubmit = e => {
        e.preventDefault();
        Object.assign(s.values, Object.fromEntries(new FormData(e.target)));
        if ((s.values.bidStart && s.values.bidEnd && s.values.bidStart > s.values.bidEnd) || (s.values.date && s.values.bidEnd && s.values.date < s.values.bidEnd)) {
          document.querySelector('#lv-error').textContent = '入札開始日・締切日・開札日の順序を確認してください。'; return;
        }
        s.stage = 'confirm'; render(); window.scrollTo(0, 0);
      };
    }
    if (s.stage === 'confirm') {
      body.innerHTML = `<section class="pe-card pe-confirm"><span class="pe-badge amber">確認待ち · 未登録</span><h2>${s.target ? '資料の追加内容' : '新規案件の登録内容'}を確認</h2><dl class="lv-facts">${Object.keys(labels).map(k => `<div><dt>${labels[k]}</dt><dd>${esc(s.values[k] || '未確定')}${k.startsWith('bid') || k === 'date' ? ' <small>仮日付・時刻未確定</small>' : ''}</dd></div>`).join('')}</dl><p>${s.files.map(f => esc(f.name)).join(' / ')}</p><div class="pe-callout"><b>保存先：検証用の専用DB</b><br>原本・案件情報・スレッドを保存します。外部AI・Driveへは送信しません。Vercelのサーバー経由で専用DBに保存します。標準10フォルダを生成します。<br>仮日付は正式な期限の確定を意味しません。</div><form id="lv-confirm-form"><label class="pe-ack"><input type="checkbox" required><span>架空の検証資料と登録内容を確認し、専用DBに保存します。</span></label><div class="pe-actions"><button type="button" id="lv-edit">修正に戻る</button><button class="primary" ${s.busy ? 'disabled' : ''}>${s.busy ? '保存中…' : '確認して登録'}</button></div></form></section>`;
      document.querySelector('#lv-edit').onclick = () => { s.stage = 'review'; render(); };
      document.querySelector('#lv-confirm-form').onsubmit = async e => {
        e.preventDefault(); if (s.busy) return; s.busy = true; s.error = ''; render();
        try {
          const files = [];
          for (const f of s.files) {
            const content = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.onerror = () => reject(new Error('ファイルを読み直してください。')); reader.readAsDataURL(f); });
            files.push({ name: f.name, content });
          }
          const result = await request('/api/import', { values: s.values, target: s.target, files, confirmed: true }, s.key);
          await refresh(); s.savedId = result.id; s.reused = result.reused; s.stage = 'done'; s.files = []; render();
        } catch (err) { s.error = errorText(err); } finally { s.busy = false; render(); }
      };
    }
    if (s.stage === 'done') {
      const docs = local.files.filter(f => f.project === s.savedId);
      body.innerHTML = `<section class="pe-card pe-success"><span class="pe-success-icon">✓</span><span class="pe-badge">専用DBに保存済み</span><h2>${s.reused ? '登録済みの案件を確認しました' : s.target ? '案件スレッドに資料を追加しました' : '案件スレッドを作成しました'}</h2><p>${esc(localProject(s.savedId).name)} / 原本 ${docs.length}件 / 標準10フォルダ</p><p>AI/OCR：接続未設定。資料と日付は確認が必要です。<br>同じ保存先で再起動すると読み戻せます。ログイン・2段階認証・権限を確認して読み戻します。</p><div class="pe-actions"><button class="primary" id="lv-open">案件スレッドを開く →</button><button id="lv-another">続けて登録</button></div></section>`;
      document.querySelector('#lv-open').onclick = () => { current = s.savedId; page = 'detail'; returnPage = 'projects'; render(); };
      document.querySelector('#lv-another').onclick = () => start();
    }
    document.querySelector('#lv-back').onclick = () => { page = 'projects'; render(); };
  }

  const previousImports = imports;
  imports = function () { if (importKind === 'CORINS') return previousImports(); renderLocalIntake(); };
  const previousDetail = detail;
  detail = function () {
    const p = localProject(current);
    if (!p) return previousDetail();
    const docs = local.files.filter(f => f.project === p.id);
    const folders = local.folders.filter(f => f.project === p.id);
    app.innerHTML = `<div class="pe-workspace"><div class="wf-breadcrumb"><button id="lv-detail-back">‹ 一覧へ戻る</button><span>案件 / K-${p.id}</span><small>Vercel検証</small></div><div class="wf-hero"><div><div class="wf-labels"><span class="pe-badge amber">要確認</span><span class="pe-badge">外部送信なし</span></div><h1>${esc(p.name)}</h1><p>${esc(p.client)} / ${esc(p.type)}</p></div><button class="primary" id="lv-add">資料一式を追加</button></div><div class="pe-safety"><b>AI/OCR：接続未設定</b><span>ログイン・役割と案件権限を適用。自動抽出・マルウェア検査は未接続。架空資料の操作検証用です。</span></div><div class="lv-detail-grid"><section class="pe-card"><h2>案件スレッド</h2><p>資料・確認事項・担当者メモを同じ案件IDで保持します。</p><div class="lv-thread">${p.history.slice().reverse().map(h => `<article><strong>${esc(h.kind)}</strong><small>${esc(localTime(h.date))} / ${esc(h.source)}</small><p>${esc(h.text)}</p></article>`).join('')}</div><form id="lv-note-form"><label class="pe-field">確認メモ<textarea aria-label="確認メモ" name="text" rows="3" maxlength="4000" required></textarea></label><p id="lv-note-error" class="pe-error" role="alert"></p><button class="primary">メモを保存</button></form></section><section class="pe-card"><h2>資料一式 · ${docs.length}件</h2><label class="pe-field">標準フォルダ<select id="lv-folder"><option value="">すべて</option>${folders.map(f => `<option value="${f.id}" ${String(f.id) === activeFolder ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label><div class="lv-documents">${docs.filter(f => !activeFolder || String(f.folder) === activeFolder).map(f => `<article><strong>${esc(f.name)}</strong><small>${sizeLabel(f.size)} / 原本保存済・未承認${f.parentArchive ? ' / ZIPから展開' : ''}</small><details><summary>原本ハッシュ</summary><code>${f.sha256}</code></details><a href="/api/documents/${f.blobId}" download>原本をダウンロード</a></article>`).join('') || '<p>このフォルダには資料がありません。</p>'}</div><p>資料は「01入札・公告」に仮置き。自動分類・版承認は未実装です。</p><h3>工程・重要条件</h3><dl class="lv-facts">${['bidStart', 'bidEnd', 'date'].map(k => `<div><dt>${labels[k]}</dt><dd>${esc(p[k] || '未確定')} <small>時刻未確定・要確認</small></dd></div>`).join('')}</dl><p>参加資格・評価基準・技術者条件：未確認</p></section></div></div>`;
    document.querySelector('#lv-detail-back').onclick = () => { page = 'projects'; render(); };
    document.querySelector('#lv-add').onclick = () => start(p.id);
    document.querySelector('#lv-folder').onchange = e => { activeFolder = e.target.value; render(); };
    document.querySelector('#lv-note-form').onsubmit = async e => {
      e.preventDefault(); const value = e.target.elements.text.value; const button = e.target.querySelector('button'); button.disabled = true;
      try { await request(`/api/projects/${p.id}/notes`, { text: value }); await refresh(); render(); }
      catch (err) { document.querySelector('#lv-note-error').textContent = errorText(err); button.disabled = false; }
    };
  };

  function coverage() {
    showModal(`<h2>アカウント・権限と実装状況</h2><p>現在は、このPCの利用者1名を想定したVercel検証です。ログイン・権限制御が実装済みという表示はしません。</p><table class="lv-coverage"><thead><tr><th>機能</th><th>状態</th></tr></thead><tbody>${[['複数資料・ZIP原本登録', 'Vercel検証対象'], ['案件スレッド・原本ハッシュ・10フォルダ', 'Vercel検証対象'], ['アカウント・所属組織・招待・退職時無効化', '未実装'], ['管理者・入契・設計・現場の役割', '未実装'], ['案件・フォルダ・文書ごとの閲覧権限', '未実装'], ['ログイン・2FA・セッション管理', '未実装'], ['AI/OCR・抽出値の根拠・確定レビュー', '未接続'], ['現行施工版承認・図面差分', '画面例のみ'], ['保存時暗号化・マルウェア検査・バックアップ', '未実装']].map(([name, state]) => `<tr><td>${name}</td><td>${state}</td></tr>`).join('')}</tbody></table><p>実資料の検証に進む前に、保存先・保管期間と上記の不足を確認します。</p><button data-close>閉じる</button>`);
  }

  // Capture before the reference demo's handlers: real local intake uses no fixed OCR values.
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('[data-pe-choice],[data-pw-new]')) {
      e.preventDefault(); e.stopImmediatePropagation();
      showModal(`<div class="pe-dialog"><span class="pe-eyebrow">NEW PROJECT</span><h2>案件の登録方法を選ぶ</h2><p class="pe-muted">資料から始めて、同じ案件スレッドにまとめます。</p><div class="pe-choices"><button id="lv-manual-demo"><span class="pe-choice-icon">Aa</span><strong>手入力で登録（画面例）</strong><span>既存UIの手入力を確認。保存はこの画面のメモリ内だけ。</span><b>画面例を確認 →</b></button><button id="lv-from-docs"><span class="pe-choice-icon">▤</span><strong>資料一式から</strong><span>複数資料・ZIPを登録し、案件スレッドを専用DBに保存。</span><b>Vercel検証を始める →</b></button></div><div class="pe-safety"><b>架空資料専用</b><span>AI/OCRは接続未設定。原文照合後の手入力で検証します。</span></div><button data-close>閉じる</button></div>`);
      modal.querySelector('#lv-from-docs').onclick = () => start();
      modal.querySelector('#lv-manual-demo').onclick = () => { modal.close(); startManualEntry(); };
      return;
    }
    if (b.matches('#mobile-import,#bid-upload,[data-pe-intake],[data-pe-add]')) {
      e.preventDefault(); e.stopImmediatePropagation(); start(localProject(current) && (b.id === 'bid-upload' || b.hasAttribute('data-pe-add')) ? current : null);
    }
    if (b.id === 'lv-coverage') { e.preventDefault(); e.stopImmediatePropagation(); if(window.openAdminPanel)window.openAdminPanel();else coverage(); }
    // The reference reset applies only to transient fictional fixtures. Local records are retained.
    if (b.matches('#tk-reset-all,#confirm-reset')) setTimeout(() => { refresh().then(() => render()).catch(err => toast(errorText(err))); }, 0);
  }, true);

  const previousRender = render;
  render = function () {
    previousRender();
    const notice = document.querySelector('.demo-notice');
    if (notice) notice.textContent = 'Vercel検証・架空資料専用｜原本と案件スレッドは専用DBに保存。外部AI・Driveへの送信なし。認証・権限・暗号化・ウイルス検査は未実装。既存20工事は表示サンプルです。';
    const nav = document.querySelector('.nav');
    if (nav && !document.querySelector('#lv-coverage')) nav.insertAdjacentHTML('beforeend', '<button id="lv-coverage">⚙ アカウント・実装状況</button>');
    const mobileMenu = document.querySelector('#mobile-menu');
    if (mobileMenu && !mobileMenu.dataset.lvBound) {
      mobileMenu.dataset.lvBound = 'true';
      const old = mobileMenu.onclick;
      mobileMenu.onclick = () => { if (old) old(); if (!modal.querySelector('#lv-coverage')) modal.insertAdjacentHTML('beforeend', '<button id="lv-coverage">アカウント・実装状況</button>'); };
    }
  };
  const previousShowPage = showPage;
  showPage = function (name) { if (name === 'import') return start(); return previousShowPage(name); };
  refresh().then(() => { const match = location.hash.match(/^#case-detail\/(\d+)$/); if (match) { current = Number(match[1]); page = 'detail'; } render(); }).catch(err => toast(errorText(err)));
})();
