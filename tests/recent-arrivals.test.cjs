'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class Element {
  constructor(tag = 'div', opts = {}) {
    this.tag = tag;
    this.children = [];
    this.listeners = {};
    this.attributes = { ...(opts.attr || {}) };
    this.classes = new Set((opts.cls || '').split(' ').filter(Boolean));
    this.text = opts.text || '';
    this.value = opts.value || '';
    this.parentElement = null;
  }
  createEl(tag, opts = {}) {
    const el = new Element(tag, opts);
    el.parentElement = this;
    this.children.push(el);
    return el;
  }
  createDiv(o = {}) { return this.createEl('div', o); }
  createSpan(o = {}) { return this.createEl('span', o); }
  empty() {
    for (const x of this.children) x.parentElement = null;
    this.children = [];
    this.text = '';
  }
  addClass(c) { this.classes.add(c); }
  toggleClass(c, on) { on ? this.classes.add(c) : this.classes.delete(c); }
  setAttribute(k, v) { this.attributes[k] = v; }
  setText(t) { this.text = t; }
  addEventListener(e, fn) { this.listeners[e] = fn; }
  querySelector(tag) {
    return this.children.find((x) => x.tag === tag) || this.children.map((x) => x.querySelector(tag)).find(Boolean);
  }
  remove() {
    if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((x) => x !== this);
    this.parentElement = null;
  }
}
class TFile { constructor(filePath) { this.path = filePath; this.name = filePath.split('/').pop(); } }
class TFolder { constructor(filePath) { this.path = filePath; } }
let registeredView;
const notices = [];
const opened = [];
const located = [];
const copied = [];
const commands = [];
const leafModes = [];
let focused = null;
function explorerLeaf() {
  return { view: { revealInFolder: (f) => located.push(f.path) } };
}
class Plugin {
  constructor() {
    this.handlers = {};
    this.saved = null;
    this.files = new Map();
    this.app = {
      vault: {
        on: (e, fn) => { this.handlers[e] = fn; },
        getAbstractFileByPath: (p) => this.files.get(p) || null,
      },
      workspace: {
        onLayoutReady: (fn) => { this.ready = fn; },
        getLeavesOfType: () => (this.explorers ? this.explorers() : [explorerLeaf()]),
        revealLeaf() {},
        setActiveLeaf: (leaf) => { focused = leaf; },
        getLeaf: (mode) => {
          leafModes.push(mode);
          const leaf = { async openFile(f) { opened.push(f.path); leaf.file = f; } };
          return leaf;
        },
      },
      commands: { executeCommandById: (id) => { commands.push(id); return false; } },
      plugins: { plugins: {} },
    };
  }
  async loadData() { return { entries: [] }; }
  async saveData(d) { this.saved = d; }
  registerView(id, fn) { registeredView = fn; }
  addRibbonIcon() { return { addClass() {} }; }
  addCommand() {}
  registerEvent() {}
  register() {}
}
class ItemView {
  constructor(leaf) {
    this.app = leaf.app;
    this.contentEl = new Element();
    this.actions = [];
  }
  addAction(...args) { this.actions.push(args); return new Element(); }
}
class Menu {
  constructor() { this.items = []; Menu.last = this; }
  addItem(fn) {
    const item = {
      setTitle(t) { this.title = t; return this; },
      setIcon() { return this; },
      onClick(fnClick) { this.run = fnClick; return this; },
    };
    fn(item);
    this.items.push(item);
  }
  showAtPosition(p) { this.position = p; }
}
const ctx = {
  require: () => ({
    Plugin, ItemView, TFile, TFolder, Menu,
    Notice: class { constructor(t) { notices.push(t); } },
    setIcon: (el, id) => el.setAttribute('data-icon', id),
  }),
  module: { exports: {} },
  window: { setTimeout, clearTimeout },
  Date, console,
  navigator: { clipboard: { writeText: async (p) => copied.push(p) } },
};
ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/plugin.js'), 'utf8'), ctx);
const c = ctx;
const paths = ['文章/阅读.MD', '资料/book.pdf', '图库/a.svg', '媒体/a.mp4', '创作/a.canvas', '工程/a.py', '归档/a.zip', '资料/blob.odd'];
assert.deepEqual(paths.map((p) => c.fileKind(p)), ['md', 'document', 'image', 'media', 'canvas', 'code', 'archive', 'other']);
assert.equal(c.fileKind('folder.with.dot/README'), 'other');
assert.equal(c.displayName('a.MD'), 'a');
assert.equal(c.displayName('a.pdf'), 'a.pdf');
assert.equal(c.filePurpose('03-插件/goldfish-recent-arrivals/source/src/plugin.js'), '开发文件');
assert.equal(c.filePurpose('03-插件/说明.md'), '开发文件');
assert.equal(c.isTechnical('03-插件/说明.md'), true);
assert.equal(c.isTechnical('50-Muse协作文档/会话/a.md'), false);
assert.equal(c.filePurpose('00-系统/配置/plugin-change-guard-backups/p/d/main.js'), '');
assert.equal(c.filePurpose('普通资料/manifest.json'), '');
const rows = paths.map((filePath, i) => ({ path: filePath, at: 100 - i }));
assert.equal(c.selectEntries(rows, 'daily', 'all', '').length, 7);
assert.equal(c.selectEntries(rows, 'technical', 'all', '').length, 1);
assert.equal(c.selectEntries(rows, 'all', 'document', 'BOOK PDF').length, 1);
assert.equal(c.selectEntries(rows, 'all', 'all', '无结果').length, 0);
const now = new Date(2026, 9, 1, 12);
assert.equal(c.dayGroup(new Date(2026, 9, 1, 1).getTime(), now), '今天');
assert.equal(c.dayGroup(new Date(2026, 8, 30, 23).getTime(), now), '昨天');
assert.equal(c.dayGroup(0, now), '更早');

(async () => {
  const plugin = new ctx.module.exports();
  await plugin.onload();
  assert.deepEqual(Object.keys(plugin.handlers), [], 'startup inventory must not be registered before layout ready');
  plugin.ready();
  plugin.handlers.create(new TFolder('folder'));
  assert.equal(plugin.entries.length, 0);
  plugin.handlers.create(new TFile('.obsidian/plugins/x/main.js'));
  assert.equal(plugin.entries.length, 0);
  plugin.handlers.create(new TFile('folder/a.md'));
  plugin.handlers.create(new TFile('folder/a.md'));
  plugin.handlers.create(new TFile('folder/a.png'));
  assert.equal(plugin.entries.length, 2);
  plugin.handlers.rename(new TFolder('moved'), 'folder');
  assert.equal(plugin.entries[0].path, 'moved/a.png');
  for (let i = 0; i < 215; i++) plugin.handlers.create(new TFile(`batch/${i}.bin`));
  assert.equal(plugin.entries.length, 200);
  await plugin.persist();
  assert.equal(plugin.saved.schemaVersion, 1);
  assert.equal(Object.keys(plugin.saved.entries[0]).sort().join(','), 'at,path');
  plugin.entries = rows;
  for (const row of rows) plugin.files.set(row.path, new TFile(row.path));
  const view = registeredView({ app: plugin.app });
  await view.onOpen();
  assert.equal(view.recordScope, 'daily');
  assert.equal(view.actions.length, 0);
  const getAll = (el) => [el, ...el.children.flatMap(getAll)];
  const find = (cls) => getAll(view.contentEl).filter((x) => x.classes.has(cls));
  assert.equal(find('vra-row').length, 7);
  const search = view.contentEl.querySelector('input');
  search.listeners.compositionstart();
  search.value = 'book';
  search.listeners.input({ isComposing: true });
  assert.equal(find('vra-row').length, 7);
  search.listeners.compositionend();
  assert.equal(find('vra-row').length, 1);
  view.render();
  assert.equal(view.contentEl.querySelector('input'), search, 'refresh preserves search element');
  search.value = '';
  search.listeners.input({});
  view.scopeButtons.get('all').listeners.click();
  assert.equal(find('vra-row').length, 8);
  const first = find('vra-open')[0];
  notices.length = 0;
  await first.listeners.click();
  assert.equal(opened[0], paths[0]);
  assert.deepEqual(leafModes, ['tab']);
  assert.equal(located[0], paths[0]);
  assert.equal(focused && focused.file && focused.file.path, paths[0]);
  assert.equal(notices.length, 0);
  const openedBeforeMissing = opened.length;
  const locatedBeforeMissing = located.length;
  await plugin.openEntry('missing.md');
  assert.equal(opened.length, openedBeforeMissing);
  assert.equal(located.length, locatedBeforeMissing);
  plugin.explorers = () => [];
  notices.length = 0;
  commands.length = 0;
  await plugin.openEntry(paths[1]);
  assert.equal(commands[0], 'file-explorer:reveal-active-file');
  assert.equal(notices.at(-1), '左侧文件列表未打开，无法定位。');
  plugin.explorers = null;
  view.leaf = { id: 'arrivals' };
  focused = null;
  view.openEntryMenu({ clientX: 10, clientY: 20 }, rows[0], plugin.files.get(paths[0]));
  await Menu.last.items[0].run();
  assert.equal(copied[0], paths[0]);
  Menu.last.items[1].run();
  assert.equal(find('vra-full-path').length, 1);
  await Menu.last.items[2].run();
  assert.equal(located.at(-1), paths[0]);
  assert.equal(focused && focused.id, 'arrivals');
  plugin.files.delete(paths[0]);
  view.render();
  assert.equal(find('is-missing').length, 1);
  assert.equal(find('vra-missing')[0].text, '文件已移除');
  assert.equal(find('is-missing')[0].children[0].children[0].disabled, true);
  search.value = '无结果';
  search.listeners.input({});
  assert.equal(find('vra-empty').length, 1);
  assert.equal(find('vra-row').length, 0);
  await view.onClose();
  assert.equal(plugin.views.size, 0);
  clearTimeout(plugin.saveTimer);
  console.log('PASS goldfish-recent-arrivals');
})().catch((e) => { console.error(e); process.exitCode = 1; });
