/* Isolated task-preview model. Dates deliberately use a fixed demo day. */
(function (root) {
  'use strict';
  const DEMO_DATE = '2026-11-07';
  const PEOPLE = ['担当A', '担当B', '担当C', '担当D'];
  const TYPES = ['資料確認', '実績確認', '社内承認', '提出対応'];
  const STATUS = {
    overdue: { label: '期限超過', tone: 'danger', order: 0 },
    soon: { label: '期限間近', tone: 'warning', order: 1 },
    waiting: { label: '承認待ち', tone: 'purple', order: 2 },
    working: { label: '進行中', tone: 'info', order: 3 },
    done: { label: '完了', tone: 'success', order: 4 }
  };
  const SORTS = ['priority', 'dueAsc', 'dueDesc', 'project', 'owner'];
  const OPTIONAL_COLUMNS = ['type', 'owner', 'client'];
  const clone = value => JSON.parse(JSON.stringify(value));
  function dateOffset(days) {
    const d = new Date(DEMO_DATE + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function daysLeft(due) { if (typeof due !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(due) || Number.isNaN(Date.parse(due + 'T00:00:00Z'))) return null; return Math.round((Date.parse(due + 'T00:00:00Z') - Date.parse(DEMO_DATE + 'T00:00:00Z')) / 86400000); }
  function projectTaskDue(project,index,seedIndex){
    const valid=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
    if(!valid(project.bidStart)||!valid(project.bidEnd)||project.bidEnd<project.bidStart)return dateOffset([-3,0,2,6][index]+seedIndex%5);
    const shift=(value,n)=>new Date(Date.parse(value+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
    return [shift(project.bidStart,-1),project.bidStart,shift(project.bidEnd,-2)<project.bidStart?project.bidStart:shift(project.bidEnd,-2),project.bidEnd][index];
  }
  function seedTasks(projects) {
    const names = ['入札説明書・添付資料の照合', '同種工事実績と評定点の確認', '施工計画書の社内承認', '参加申請書類の提出'];
    return projects.filter(project => project.origin === 'demo' && Number.isInteger(project.id) && project.id >= 1 && project.id <= 20).flatMap((project, i) => TYPES.map((type, j) => ({
      id: 'p' + project.id + '-t' + j,
      project: project.id,
      title: names[j],
      type,
      owner: PEOPLE[(i + j) % PEOPLE.length],
      due: projectTaskDue(project,j,i),
      time: ['17:00', '12:00', '17:00', '11:00'][j],
      stage: j === 2 ? 'waiting' : 'working',
      completed: i % 4 === 0 && j < 2,
      memo: ['公告・数量総括表の表記、期日、添付漏れを照合します。', 'CORINS実績と評定点の根拠資料を確認します。', '担当確認後、承認者が施工計画書の最終確認を行います。', '提出前に書類と添付資料を二人で確認します。'][j]
    })));
  }
  function taskStatus(task) {
    if (task.completed) return 'done';
    const days = daysLeft(task.due);
    if (days !== null && days < 0) return 'overdue';
    if (days !== null && days <= 2) return 'soon';
    return task.stage === 'waiting' ? 'waiting' : 'working';
  }
  function defaultView(profile = 'all') {
    return { query: '', project: '', owner: PEOPLE.includes(profile) ? profile : '', status: 'open', sort: 'priority', types: [...TYPES], columns: ['type', 'owner'] };
  }
  function normalizeView(input, profile = 'all') {
    const base = defaultView(profile);
    if (!input || typeof input !== 'object') return base;
    return {
      query: typeof input.query === 'string' ? input.query.slice(0, 150) : base.query,
      project: typeof input.project === 'string' && /^\d*$/.test(input.project) ? input.project : '',
      owner: PEOPLE.includes(input.owner) ? input.owner : '',
      status: ['all', 'open', ...Object.keys(STATUS)].includes(input.status) ? input.status : base.status,
      sort: SORTS.includes(input.sort) ? input.sort : base.sort,
      types: Array.isArray(input.types) ? [...new Set(input.types.filter(x => TYPES.includes(x)))] : base.types,
      columns: Array.isArray(input.columns) ? [...new Set(input.columns.filter(x => OPTIONAL_COLUMNS.includes(x)))] : base.columns
    };
  }
  function selectTasks(tasks, projects, view) {
    const projectMap = new Map(projects.map(p => [p.id, p]));
    const q = view.query.trim().toLocaleLowerCase('ja');
    return tasks.filter(task => {
      const p = projectMap.get(task.project);
      if (!p) return false;
      const state = taskStatus(task);
      return (!view.project || String(task.project) === view.project) &&
        (!view.owner || task.owner === view.owner) && view.types.includes(task.type) &&
        (view.status === 'all' || (view.status === 'open' ? state !== 'done' : state === view.status)) &&
        (!q || [p.name, p.client, task.title, task.owner, task.type, 'K-' + String(p.id).padStart(3, '0')].join(' ').toLocaleLowerCase('ja').includes(q));
    }).sort((a, b) => {
      const aDate = daysLeft(a.due) === null ? '' : a.due, bDate = daysLeft(b.due) === null ? '' : b.due;
      const undated = Number(!aDate) - Number(!bDate);
      const due = String(aDate).localeCompare(String(bDate)) || String(a.time || '').localeCompare(String(b.time || ''));
      if (undated && ['dueAsc', 'dueDesc'].includes(view.sort)) return undated;
      const name = projectMap.get(a.project).name.localeCompare(projectMap.get(b.project).name, 'ja');
      const main = view.sort === 'priority' ? STATUS[taskStatus(a)].order - STATUS[taskStatus(b)].order || due
        : view.sort === 'dueDesc' ? -due : view.sort === 'project' ? name || due
        : view.sort === 'owner' ? a.owner.localeCompare(b.owner, 'ja') || due : due;
      return main || a.id.localeCompare(b.id);
    });
  }
  function summary(tasks) {
    const result = { total: tasks.length, open: 0, overdue: 0, soon: 0, waiting: 0, working: 0, done: 0, projects: new Set(tasks.map(t => t.project)).size };
    tasks.forEach(t => { result[taskStatus(t)]++; if (!t.completed) result.open++; });
    return result;
  }
  function restoreCompleted(tasks, stored) {
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return tasks;
    return tasks.map(t => Object.prototype.hasOwnProperty.call(stored, t.id) && typeof stored[t.id] === 'boolean' ? { ...t, completed: stored[t.id] } : t);
  }
  const api = { DEMO_DATE, PEOPLE, TYPES, STATUS, SORTS, OPTIONAL_COLUMNS, clone, dateOffset, daysLeft, projectTaskDue, seedTasks, taskStatus, defaultView, normalizeView, selectTasks, summary, restoreCompleted };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaskPreviewModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
