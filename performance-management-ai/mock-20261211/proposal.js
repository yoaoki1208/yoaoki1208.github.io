/* Proposal workspace prototype: no external AI requests, no implicit persistence. */
(() => {
  'use strict';
  const empty = () => ({project:'',evaluation:'',conditions:'',source:'',draft:'',checks:''});
  let value=empty(), revisions=[], message='';
  const fields=[['evaluation','評価項目・配点・字数制限','例：品質確保／10点／800字以内'],['conditions','今回の現場条件・制約','施工条件、工程、周辺環境。未確認の条件は未確認と記入'],['source','根拠資料・参照箇所','資料名／ページ・節／引用文。今回の案件で使える実績かも確認'],['draft','技術提案の下書き','具体策 → 実施方法 → 期待効果 → 裏付け。AI接続前は手入力で整理できます'],['checks','担当者が確認する事項','数値の根拠、適用条件、実施可能性、字数・様式の適合']];
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function read(){document.querySelectorAll('[data-proposal-field]').forEach(e=>{if(e.dataset.proposalField!=='project')value[e.dataset.proposalField]=e.value;});}
  const projectDrafts=new Map();
  window.selectProposalProject=id=>{const key=String(id);if(value.project===key)return;if(value.project)projectDrafts.set(value.project,{value:{...value},revisions:[...revisions]});const saved=projectDrafts.get(key);value=saved?{...saved.value}:{...empty(),project:key};revisions=saved?[...saved.revisions]:[];message='';};
  function draw(){
    const projects=typeof db==='object'?db.projects:[];
    app.innerHTML=`<section class="proposal-workspace"><div class="proposal-heading"><div><span class="proposal-eyebrow">BID PROPOSAL WORKSPACE</span><h1>AI技術提案</h1><p>今回の評価基準と現場条件から、根拠のある提案へ。</p></div><button id="proposal-back">案件一覧へ</button></div><div class="proposal-status"><b>作成画面の試作 · AI未接続</b><span>入力は画面内だけに保持されます。再読込・画面を離れる前に、版ファイルを書き出してください。</span></div><div class="proposal-columns"><section class="proposal-card"><h2>1. 提案の条件と根拠</h2><label>対象案件<select data-proposal-field="project"><option value="">案件を選択</option>${projects.map(p=>`<option value="${escape(p.id)}" ${String(p.id)===value.project?'selected':''}>${escape(p.name)}</option>`).join('')}</select></label>${fields.slice(0,3).map(([key,label,placeholder])=>`<label>${label}<textarea data-proposal-field="${key}" rows="4" maxlength="12000" placeholder="${placeholder}">${escape(value[key])}</textarea></label>`).join('')}<button class="primary" disabled title="AI接続と根拠資料の利用設定が必要です">AIで下書きを作成（接続準備中）</button><p class="proposal-muted">外部AIへの送信はありません。原本の自動読取・根拠照合は未実装です。</p></section><section class="proposal-card"><h2>2. 提案を編集・確認</h2><span class="badge amber">未確認の下書き</span>${fields.slice(3).map(([key,label,placeholder])=>`<label>${label}<textarea data-proposal-field="${key}" rows="${key==='draft'?12:4}" maxlength="24000" placeholder="${placeholder}">${escape(value[key])}</textarea></label>`).join('')}<p class="proposal-muted" id="proposal-count">本文 ${value.draft.length}文字</p><div class="proposal-actions"><button class="primary" id="proposal-export">現在の案を版ファイルに保存</button><label class="proposal-restore">以前の版を読み込む<input id="proposal-import" type="file" accept=".json,application/json"></label></div><p role="status" id="proposal-message">${escape(message)}</p><h3>この画面での版履歴</h3><p class="proposal-muted">旧版の読み込みも新しい履歴として残します。正式な提出・承認は行いません。</p><div>${revisions.length?revisions.map((r,i)=>`<div class="proposal-revision"><span>v${i+1} · ${escape(new Date(r.at).toLocaleString('ja-JP'))} · ${escape(r.action)}</span><button data-proposal-restore="${i}">この案を復元</button></div>`).join(''):'まだ版を保存していません。'}</div></section></div></section>`;
    document.querySelector('[data-proposal-field="project"]').onchange=ev=>{read();window.selectProposalProject(ev.target.value);draw();};
    document.querySelector('#proposal-back').onclick=()=>{read();page='projects';render();};
    document.querySelectorAll('[data-proposal-field]').forEach(e=>e.addEventListener('input',()=>{read();document.querySelector('#proposal-count').textContent=`本文 ${value.draft.length}文字`;}));
    document.querySelector('#proposal-export').onclick=()=>{
      read();if(!value.project){message='対象案件を選択してください。';draw();return;}
      revisions.push({at:new Date().toISOString(),action:'書き出し',value:{...value}});
      const payload={format:'construction-proposal-v1',savedAt:new Date().toISOString(),value,revisions};
      const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download=`技術提案_案件${value.project}_v${revisions.length}_${Date.now()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      message='版ファイルの書き出しを開始しました。保存先でファイルを確認してください。';draw();
    };
    document.querySelector('#proposal-import').onchange=async e=>{
      const f=e.target.files[0];if(!f)return;
      try{
        if(f.size>2*1024*1024)throw Error('2MB以内の版ファイルを指定してください。');
        const data=JSON.parse(await f.text());
        const valid=v=>v&&Object.keys(empty()).every(k=>typeof v[k]==='string'&&v[k].length<=24000);
        if(data.format!=='construction-proposal-v1'||!valid(data.value))throw Error('対応する技術提案の版ファイルではありません。');
        if(!projects.some(p=>String(p.id)===data.value.project))throw Error('現在参照できる案件の版ファイルを指定してください。');
        read();revisions.push({at:new Date().toISOString(),action:'読込前の案を保持',value:{...value}});
        if(Array.isArray(data.revisions)){for(const r of data.revisions.slice(-100)){if(valid(r.value)&&typeof r.at==='string'&&!Number.isNaN(Date.parse(r.at)))revisions.push({at:r.at,action:'読込ファイル内の履歴',value:{...r.value}});}}
        value={...data.value};revisions.push({at:new Date().toISOString(),action:'旧版ファイルを読込',value:{...value}});
        message='以前の案を読み込みました。書き出すと新しい版になります。';
      }catch(err){message=err.message||'読み込めませんでした。';}draw();
    };
    document.querySelectorAll('[data-proposal-restore]').forEach(b=>b.onclick=()=>{read();const target={...revisions[Number(b.dataset.proposalRestore)].value};revisions.push({at:new Date().toISOString(),action:'復元前の案を保持',value:{...value}});value=target;revisions.push({at:new Date().toISOString(),action:'以前の案から復元',value:{...value}});message='以前の案を復元しました。必要なら新しい版ファイルに保存してください。';draw();});
  }
  function open(){page='proposal';location.hash='proposal';render();}
  const before=render;
  render=function(){before();if(!window.canOpenProposal?.())return;if(page==='proposal'){draw();document.title='AI技術提案 | 入札・工事実績AI';}const nav=document.querySelector('.nav');if(nav&&!document.querySelector('#proposal-open'))nav.insertAdjacentHTML('beforeend','<button id="proposal-open"><span>✎</span><span class="txt">AI技術提案</span></button>');if(page==='detail'&&!document.querySelector('#proposal-case-open'))app.insertAdjacentHTML('afterbegin','<div class="proposal-case-link"><button id="proposal-case-open">この案件の技術提案を作成 →</button></div>');};
  document.addEventListener('click',e=>{if(e.target.closest('#proposal-open,#proposal-mobile-open,#proposal-case-open')){e.preventDefault();e.stopImmediatePropagation();if(e.target.closest('#proposal-case-open'))value.project=String(current);open();}},true);
  window.addEventListener('hashchange',()=>{if(location.hash==='#proposal'){page='proposal';render();}});
  window.addEventListener('beforeunload',e=>{if(Object.values(value).some(Boolean)){e.preventDefault();e.returnValue='';}});
  if(location.hash==='#proposal')page='proposal';render();
})();
