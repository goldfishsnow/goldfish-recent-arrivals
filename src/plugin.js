'use strict';

const { Plugin, ItemView, TFile, TFolder, Notice, Menu, setIcon } = require('obsidian');

const PLUGIN_ID = 'goldfish-recent-arrivals';
const VIEW_TYPE = 'goldfish-recent-arrivals-view';
const MANUAL_PATH = '03-插件/goldfish-recent-arrivals/说明书.md';
const MAX_ENTRIES = 200;

function normalizeEntries(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.filter((entry) => {
    if (!entry || typeof entry.path !== 'string' || !entry.path ||
        !Number.isFinite(entry.at) || seen.has(entry.path)) return false;
    seen.add(entry.path);
    return true;
  }).sort((a, b) => b.at - a.at).slice(0, MAX_ENTRIES);
}

class RecentArrivalsView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.filter = 'all';
    this.recordScope = 'daily';
    this.query = '';
    this.expanded = new Set();
  }

  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return '最近入库'; }
  getIcon() { return 'history'; }

  async onOpen() {
    this.plugin.views.add(this);
    this.render();
    await gfAttachGoldfishMainPage(this, PLUGIN_ID);
  }

  async onClose() {
    this.plugin.views.delete(this);
  }

  render() {
    try {
      if (this.listEl && this.listEl.parentElement) { this.renderList(); return; }
      const root = this.contentEl;
      root.empty();
      root.addClass('vra-view');
      const head = root.createDiv({ cls: 'vra-heading' });
      head.createEl('h2', { text: '最近入库' });
      head.createEl('p', { text: '先看新内容，也可查看全部文件记录。' });
      const scopes = root.createDiv({ cls: 'vra-scopes', attr: { 'aria-label': '记录范围' } });
      this.scopeButtons = new Map();
      for (const [id, label] of [['daily', '日常内容'], ['all', '全部记录'], ['technical', '技术与维护']]) {
        const button = scopes.createEl('button', { text: label });
        button.type = 'button';
        this.scopeButtons.set(id, button);
        button.addEventListener('click', () => { this.recordScope = id; this.renderList(); });
      }
      const searchLabel = root.createEl('label', { cls: 'vra-search' });
      searchLabel.createSpan({ cls: 'vra-search-label', text: '搜索记录' });
      const search = searchLabel.createEl('input', { type: 'search', placeholder: '搜索文件名或路径', value: this.query });
      search.setAttribute('aria-label', '搜索文件名或路径');
      let composing = false;
      const searchNow = () => { this.query = search.value; this.renderList(); };
      search.addEventListener('compositionstart', () => { composing = true; });
      search.addEventListener('compositionend', () => { composing = false; searchNow(); });
      search.addEventListener('input', (event) => { if (!composing && !event.isComposing) searchNow(); });
      const filters = root.createDiv({ cls: 'vra-filters', attr: { 'aria-label': '文件类型' } });
      this.filterButtons = new Map();
      for (const [id, label] of [['all', '全部类型'], ...Object.entries(KINDS).map(([id, value]) => [id, value.label])]) {
        const button = filters.createEl('button', { text: label });
        button.type = 'button';
        this.filterButtons.set(id, { button, label });
        button.addEventListener('click', () => { this.filter = id; this.renderList(); });
      }
      this.summaryEl = root.createDiv({ cls: 'vra-summary' });
      this.summaryEl.setAttribute('aria-live', 'polite');
      this.listEl = root.createDiv({ cls: 'vra-list' });
      this.renderList();
    } catch (error) { this.renderFailure(error); }
  }

  renderFailure(error) {
    console.error('[goldfish-recent-arrivals] render failed', error);
    this.listEl = null;
    this.contentEl.empty();
    this.contentEl.createDiv({ text: '列表暂时无法显示。请重新打开面板。' });
  }

  renderList() {
    try {
      const all = this.plugin.entries;
      const scoped = selectEntries(all, this.recordScope, 'all', this.query);
      const entries = scoped.filter((entry) => this.filter === 'all' || fileKind(entry.path) === this.filter);
      for (const [id, button] of this.scopeButtons) {
        button.toggleClass('is-active', this.recordScope === id);
        button.setAttribute('aria-pressed', String(this.recordScope === id));
      }
      for (const [id, { button, label }] of this.filterButtons) {
        const count = id === 'all' ? scoped.length : scoped.filter((entry) => fileKind(entry.path) === id).length;
        button.setText(`${label} ${count}`);
        button.toggleClass('is-active', this.filter === id);
        button.setAttribute('aria-pressed', String(this.filter === id));
      }
      this.summaryEl.empty();
      this.summaryEl.createSpan({ text: `显示 ${entries.length} 条 · 最多保留 200 条` });
      const hidden = all.filter((entry) => isTechnical(entry.path)).length;
      if (this.recordScope === 'daily' && hidden) {
        const reveal = this.summaryEl.createEl('button', { cls: 'vra-reveal', text: `已收起技术与维护记录 ${hidden} 条 · 查看` });
        reveal.type = 'button';
        reveal.addEventListener('click', () => { this.recordScope = 'technical'; this.filter = 'all'; this.query = ''; this.contentEl.querySelector('input').value = ''; this.renderList(); });
      }
      const list = this.listEl;
      list.empty();
      if (!entries.length) {
        list.createDiv({ cls: 'vra-empty', text: !all.length ? '启用后新增的文件会显示在这里。' : '当前范围、类型或搜索没有匹配记录。可切换到全部记录或清除筛选。' });
        return;
      }
      const now = new Date();
      let group = '';
      for (const entry of entries) {
        const nextGroup = dayGroup(entry.at, now);
        if (group !== nextGroup) { list.createEl('h3', { cls: 'vra-day', text: nextGroup }); group = nextGroup; }
        const file = this.app.vault.getAbstractFileByPath(entry.path);
        const exists = file instanceof TFile;
        const kind = fileKind(entry.path);
        const purpose = filePurpose(entry.path);
        const row = list.createDiv({ cls: `vra-row vra-type-${kind}${exists ? '' : ' is-missing'}` });
        const main = row.createDiv({ cls: 'vra-row-main' });
        const open = main.createEl('button', { cls: 'vra-open' });
        open.type = 'button';
        open.disabled = !exists;
        open.setAttribute('aria-label', `${exists ? '打开' : '文件已移除'}：${entry.path}`);
        const icon = open.createSpan({ cls: 'vra-kind-icon', attr: { 'aria-hidden': 'true' } });
        setIcon(icon, KINDS[kind].icon);
        open.createSpan({ cls: 'vra-title', text: displayName(entry.path) });
        open.createSpan({ cls: 'vra-kind', text: kindLabel(entry.path) });
        if (exists) open.addEventListener('click', () => this.plugin.openEntry(entry.path));
        const time = main.createEl('time', { cls: 'vra-time', text: new Date(entry.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) });
        time.setAttribute('datetime', new Date(entry.at).toISOString());
        time.setAttribute('title', new Date(entry.at).toLocaleString());
        const menu = main.createEl('button', { cls: 'vra-menu', attr: { 'aria-label': `更多操作：${entry.path}` } });
        menu.type = 'button';
        setIcon(menu, 'more-horizontal');
        menu.addEventListener('click', (event) => this.openEntryMenu(event, entry, file));
        row.addEventListener('contextmenu', (event) => { event.preventDefault(); this.openEntryMenu(event, entry, file); });
        const meta = row.createDiv({ cls: 'vra-row-meta' });
        const dir = directoryName(entry.path);
        meta.createSpan({ cls: 'vra-path', text: compactDirectory(dir), attr: { title: dir } });
        if (purpose) meta.createSpan({ cls: 'vra-purpose', text: purpose });
        if (!exists) meta.createSpan({ cls: 'vra-missing', text: '文件已移除' });
        if (this.expanded.has(entry.path)) row.createDiv({ cls: 'vra-full-path', text: entry.path });
      }
    } catch (error) { this.renderFailure(error); }
  }

  openEntryMenu(event, entry, file) {
    const menu = new Menu();
    menu.addItem((item) => item.setTitle('复制完整路径').setIcon('copy').onClick(() => void this.copyPath(entry.path)));
    menu.addItem((item) => item.setTitle(this.expanded.has(entry.path) ? '收起完整路径' : '展开完整路径').setIcon('folder').onClick(() => {
      if (this.expanded.has(entry.path)) this.expanded.delete(entry.path); else this.expanded.add(entry.path);
      this.renderList();
    }));
    if (file instanceof TFile) {
      menu.addItem((item) => item.setTitle('在文件列表中定位').setIcon('folder-search').onClick(() => (
        revealFileInExplorer(this.app, file, this.leaf, { allowActiveFileCommand: false })
      )));
    }
    menu.showAtPosition({ x: event.clientX, y: event.clientY });
  }

  async copyPath(path) {
    try { await navigator.clipboard.writeText(path); new Notice('完整路径已复制。'); }
    catch { new Notice('复制失败，请展开完整路径后手动复制。'); }
  }
}

const KINDS = {
  md: { label: '笔记', icon: 'file-text' },
  document: { label: '文档', icon: 'book-open' },
  image: { label: '图片', icon: 'image' },
  media: { label: '音视频', icon: 'play' },
  canvas: { label: '画布', icon: 'layout-dashboard' },
  code: { label: '代码／配置', icon: 'file-code' },
  archive: { label: '压缩包', icon: 'archive' },
  other: { label: '其他格式', icon: 'file' },
};

function extension(path) {
  const name = path.split('/').pop() || '';
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

function fileKind(path) {
  const ext = extension(path);
  if (ext === 'md') return 'md';
  if (ext === 'canvas') return 'canvas';
  if (['pdf', 'epub', 'doc', 'docx', 'txt', 'rtf', 'odt', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', 'tsv'].includes(ext)) return 'document';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'heic', 'bmp', 'tif', 'tiff'].includes(ext)) return 'image';
  if (['mp3', 'wav', 'm4a', 'flac', 'ogg', 'aac', 'mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'].includes(ext)) return 'media';
  if (['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'css', 'scss', 'html', 'json', 'yaml', 'yml', 'toml', 'ini', 'xml', 'py', 'sh', 'sql'].includes(ext)) return 'code';
  if (['zip', '7z', 'rar', 'tar', 'gz', 'bz2', 'xz'].includes(ext)) return 'archive';
  return 'other';
}

function kindLabel(path) {
  if (fileKind(path) === 'code' && ['json', 'yaml', 'yml', 'toml', 'ini', 'xml'].includes(extension(path))) return '配置';
  return fileKind(path) === 'code' ? '代码' : KINDS[fileKind(path)].label;
}

function filePurpose(path) {
  if (String(path || '').startsWith('03-插件/')) return '开发文件';
  return '';
}

function isTechnical(path) { return fileKind(path) === 'code' || !!filePurpose(path); }
function selectEntries(entries, scope, kind, query) {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((entry) => (scope === 'all' || isTechnical(entry.path) === (scope === 'technical')) &&
    (kind === 'all' || fileKind(entry.path) === kind) && terms.every((term) => entry.path.toLocaleLowerCase().includes(term)));
}
function displayName(path) {
  const name = path.split('/').pop() || path;
  return extension(path) === 'md' ? name.slice(0, -3) : name;
}
function directoryName(path) { const slash = path.lastIndexOf('/'); return slash < 0 ? '知识库根目录' : path.slice(0, slash); }
function compactDirectory(dir) { const parts = dir.split('/'); return parts.length > 3 ? `${parts[0]} / … / ${parts.slice(-2).join(' / ')}` : parts.join(' / '); }
function dayGroup(at, now) {
  const date = new Date(at);
  const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1);
  const key = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  return key(date) === key(now) ? '今天' : key(date) === key(yesterday) ? '昨天' : '更早';
}

const FILE_EXPLORER_TYPE = 'file-explorer';
const REVEAL_RETRY_MS = [0, 80, 180, 350, 550];

function sleep(ms) {
  return new Promise((resolve) => { window.setTimeout(resolve, ms); });
}

function focusLeaf(app, leaf) {
  try {
    app.workspace.setActiveLeaf(leaf, { focus: true });
  } catch {
    try { app.workspace.setActiveLeaf(leaf, false, true); } catch { /* opened file stays available */ }
  }
}

function tryRevealInExplorer(app, file) {
  const explorer = app.workspace.getLeavesOfType(FILE_EXPLORER_TYPE)[0];
  if (!explorer) return false;
  try { app.workspace.revealLeaf(explorer); } catch { return false; }
  const reveal = explorer.view && explorer.view.revealInFolder;
  if (typeof reveal !== 'function') return false;
  try { reveal.call(explorer.view, file); return true; } catch { return false; }
}

async function revealFileInExplorer(app, file, editorLeaf, options) {
  const allowCommand = !options || options.allowActiveFileCommand !== false;
  let revealed = false;
  for (const delay of REVEAL_RETRY_MS) {
    if (delay > 0) await sleep(delay);
    if (tryRevealInExplorer(app, file)) { revealed = true; break; }
    if (!app.workspace.getLeavesOfType(FILE_EXPLORER_TYPE)[0]) break;
  }
  if (!revealed && allowCommand && typeof app.commands?.executeCommandById === 'function') {
    revealed = app.commands.executeCommandById('file-explorer:reveal-active-file') === true;
  }
  if (!revealed) {
    const open = !!app.workspace.getLeavesOfType(FILE_EXPLORER_TYPE)[0];
    new Notice(open ? '文件定位失败，请复制路径查找。' : '左侧文件列表未打开，无法定位。');
  }
  const keep = editorLeaf ?? (typeof app.workspace.getMostRecentLeaf === 'function' ? app.workspace.getMostRecentLeaf() : null);
  if (keep) { await sleep(16); focusLeaf(app, keep); }
  return revealed;
}

class RecentArrivalsPlugin extends Plugin {
  async onload() {
    const saved = await this.loadData();
    this.entries = normalizeEntries(saved && saved.entries);
    this.views = new Set();
    this.saveTimer = null;
    this.saveChain = Promise.resolve();

    this.registerView(VIEW_TYPE, (leaf) => new RecentArrivalsView(leaf, this));
    const ribbon = this.addRibbonIcon('history', '最近入库', () => void this.activate());
    ribbon.addClass('vra-ribbon');
    this.addCommand({ id: 'open-recent-arrivals', name: '打开最近入库', callback: () => void this.activate() });

    this.app.workspace.onLayoutReady(() => {
      this.registerEvent(this.app.vault.on('create', (file) => this.onCreated(file)));
      this.registerEvent(this.app.vault.on('rename', (file, oldPath) => this.onRenamed(file, oldPath)));
      this.registerEvent(this.app.vault.on('delete', () => this.refreshViews()));
    });
    this.register(() => {
      if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
      if (this.saveTimer !== null) void this.persist();
      this.views.clear();
    });
  }

  onCreated(file) {
    if (!(file instanceof TFile) || !file.path || file.path.startsWith('.obsidian/')) return;
    this.entries = [{ path: file.path, at: Date.now() }, ...this.entries.filter((entry) => entry.path !== file.path)].slice(0, MAX_ENTRIES);
    this.scheduleSave();
    this.refreshViews();
  }

  onRenamed(file, oldPath) {
    if (!(file instanceof TFile) && !(file instanceof TFolder)) return;
    let changed = false;
    this.entries = this.entries.map((entry) => {
      if (entry.path === oldPath || (file instanceof TFolder && entry.path.startsWith(`${oldPath}/`))) {
        changed = true;
        return { ...entry, path: file.path + entry.path.slice(oldPath.length) };
      }
      return entry;
    });
    if (changed) { this.entries = normalizeEntries(this.entries); this.scheduleSave(); this.refreshViews(); }
  }

  scheduleSave() {
    if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => { this.saveTimer = null; void this.persist(); }, 600);
  }

  persist() {
    const snapshot = { schemaVersion: 1, entries: this.entries.slice(0, MAX_ENTRIES) };
    this.saveChain = this.saveChain.then(() => this.saveData(snapshot)).catch((error) => {
      console.error('[goldfish-recent-arrivals] save failed', error);
      new Notice('最近入库记录保存失败，请检查磁盘与同步状态。');
    });
    return this.saveChain;
  }

  refreshViews() {
    for (const view of this.views) view.render();
  }

  async activate() {
    try {
      let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
      if (!leaf) {
        leaf = this.app.workspace.getLeaf('tab');
        await leaf.setViewState({ type: VIEW_TYPE, active: true });
      }
      this.app.workspace.revealLeaf(leaf);
    } catch (error) {
      console.error('[goldfish-recent-arrivals] open view failed', error);
      new Notice('无法打开最近入库面板。');
    }
  }

  async openEntry(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) { this.refreshViews(); return; }
    let leaf;
    try {
      leaf = this.app.workspace.getLeaf('tab');
      await leaf.openFile(file);
    } catch (error) {
      console.error('[goldfish-recent-arrivals] open file failed', error);
      new Notice(`Obsidian 无法打开此格式：${file.name}`);
      if (this.app.showInFolder) this.app.showInFolder(file.path);
      return;
    }
    await revealFileInExplorer(this.app, file, leaf);
  }
}

async function gfLoadGoldfishMainPage(app) {
  const { Notice, TFile } = require('obsidian');
  const rel = '03-插件/runtime/goldfish-main-page-actions.js';
  const file = app && app.vault && app.vault.getAbstractFileByPath(rel);
  if (!file) {
    new Notice('主页面动作不可用：未找到共享运行模块。');
    return null;
  }
  const slot = globalThis.__gfMainPageSlot;
  if (slot && slot.inflight) return slot.inflight;
  const inflight = (async () => {
    try {
      const code = await app.vault.read(file);
      let hash = 2166136261;
      for (let i = 0; i < code.length; i++) {
        hash ^= code.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      const stamp = code.length + ':' + (hash >>> 0).toString(16);
      const current = globalThis.__gfMainPageSlot;
      if (current && current.stamp === stamp && current.api && typeof current.api.attach === 'function') return current.api;
      const loaded = new Function('Notice', 'TFile', code)(Notice, TFile);
      if (!loaded || typeof loaded.attach !== 'function') {
        new Notice('主页面动作不可用：共享运行模块无效。');
        return null;
      }
      globalThis.__gfMainPageSlot = { stamp, api: loaded };
      return loaded;
    } catch (err) {
      new Notice('主页面动作不可用：共享运行模块无效。');
      return null;
    }
  })();
  globalThis.__gfMainPageSlot = { stamp: slot && slot.stamp, api: slot && slot.api, inflight };
  try { return await inflight; }
  finally {
    const current = globalThis.__gfMainPageSlot;
    if (current && current.inflight === inflight) current.inflight = null;
  }
}

async function gfAttachGoldfishMainPage(view, pluginId) {
  const api = await gfLoadGoldfishMainPage(view.app);
  if (api) await api.attach(view, pluginId);
}

module.exports = RecentArrivalsPlugin;
