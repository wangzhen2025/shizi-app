// 用最小 DOM 桩在 Node 里真实执行 index.html 的脚本，验证逻辑是否正确
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'web', 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('找不到 script'); process.exit(1); }
const code = m[1];

function El(tag) {
  const e = {
    tagName: tag, className: '', textContent: '', innerHTML: '',
    style: {}, children: [], attrs: {}, disabled: false, onclick: null,
    appendChild(c) { this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    getElementsByTagName(t) { return this.children.filter(c => c.tagName === t); },
  };
  return e;
}

const ids = ['stat','glyph','py','wd','st','idx','barI','btnPrev','btnNext','btnSay','btnKnow',
  'numBig','numCn','numDots','numGrid','btnNumSay','qText','qBody','qTip','btnMode','btnAgain'];
const store = {};
ids.forEach(i => store[i] = El('div'));

const pages = [El('section'), El('section'), El('section')];
pages[0].id = 'p-zi'; pages[1].id = 'p-shu'; pages[2].id = 'p-lian';
const navBtns = [El('button'), El('button'), El('button')];
navBtns[0].attrs['data-page'] = 'p-zi';
navBtns[1].attrs['data-page'] = 'p-shu';
navBtns[2].attrs['data-page'] = 'p-lian';

const ls = {};
global.localStorage = {
  getItem: k => (k in ls ? ls[k] : null),
  setItem: (k, v) => { ls[k] = v; },
};
global.document = {
  getElementById: id => store[id] || null,
  createElement: t => El(t),
  querySelectorAll: sel => sel === '.page' ? pages : (sel === 'nav button' ? navBtns : []),
};
global.window = { scrollTo() {} };

const results = [];
function ok(name, cond, extra) {
  results.push({ name, pass: !!cond, extra });
}

try {
  eval(code);
  ok('脚本执行无异常', true);

  // ---- 认字页初始渲染 ----
  ok('首字显示「人」', store.glyph.textContent === '人', store.glyph.textContent);
  ok('拼音显示 rén', store.py.textContent === 'rén', store.py.textContent);
  ok('进度显示 1/100', /第 1 \/ 100 个/.test(store.idx.textContent), store.idx.textContent);
  ok('上一个按钮初始禁用', store.btnPrev.disabled === true);
  ok('下一个按钮初始可用', store.btnNext.disabled === false);

  // ---- 点「下一个」翻页 ----
  store.btnNext.onclick.call(store.btnNext);
  ok('翻页后显示第 2 个字「口」', store.glyph.textContent === '口', store.glyph.textContent);
  store.btnPrev.onclick.call(store.btnPrev);
  ok('翻回第 1 个字「人」', store.glyph.textContent === '人', store.glyph.textContent);

  // ---- 点「学会了」记录进度 ----
  store.btnKnow.onclick.call(store.btnKnow);
  ok('学会后统计为 1 字', /已认 1 字/.test(store.stat.textContent), store.stat.textContent);
  ok('进度写入 localStorage', ls['sz_known_v1'] === '{"人":1}', ls['sz_known_v1']);

  // ---- 认数：数字网格 ----
  const cells = store.numGrid.children.filter(c => c.tagName === 'button');
  ok('数字网格共 101 个格子(0~100)', cells.length === 101, '实际 ' + cells.length);
  ok('默认显示 10', store.numBig.textContent === '10', store.numBig.textContent);
  ok('10 的中文读法为「十」', store.numCn.textContent === '十', store.numCn.textContent);
  ok('10 生成 10 个圆点', store.numDots.children.length === 10, '实际 ' + store.numDots.children.length);

  // ---- 点数字格子切换 ----
  const cell100 = cells.find(c => c.getAttribute('data-n') === '100');
  cell100.onclick.call(cell100);
  ok('点 100 后显示 100', store.numBig.textContent === '100', store.numBig.textContent);
  ok('100 的中文读法为「一百」', store.numCn.textContent === '一百', store.numCn.textContent);
  const cell21 = cells.find(c => c.getAttribute('data-n') === '21');
  cell21.onclick.call(cell21);
  ok('21 的中文读法为「二十一」', store.numCn.textContent === '二十一', store.numCn.textContent);
  const cell7 = cells.find(c => c.getAttribute('data-n') === '7');
  cell7.onclick.call(cell7);
  ok('7 的中文读法为「七」', store.numCn.textContent === '七', store.numCn.textContent);
  const cell15 = cells.find(c => c.getAttribute('data-n') === '15');
  cell15.onclick.call(cell15);
  ok('15 的中文读法为「十五」', store.numCn.textContent === '十五', store.numCn.textContent);
  const cell0 = cells.find(c => c.getAttribute('data-n') === '0');
  cell0.onclick.call(cell0);
  ok('0 的中文读法为「零」', store.numCn.textContent === '零', store.numCn.textContent);

  // ---- 练习页出题 ----
  const navLian = navBtns[2];
  navLian.onclick.call(navLian);
  ok('切到练习页后自动出题', store.qBody.children.length > 0, '子节点 ' + store.qBody.children.length);
  ok('数一数题型标题正确', /数一数/.test(store.qText.textContent), store.qText.textContent);

  // 连续出 30 题，检查不崩、选项恒为 4 个
  let allOk = true, sample = [];
  for (let i = 0; i < 30; i++) {
    store.btnAgain.onclick.call(store.btnAgain);
    const wrap = store.qBody.children[store.qBody.children.length - 1];
    if (!wrap || wrap.className !== 'opts' || wrap.children.length !== 4) { allOk = false; break; }
    sample.push(wrap.children.map(b => b.textContent).join('/'));
  }
  ok('连续 30 题均正常生成 4 个选项', allOk);
  ok('选项示例', true, sample.slice(0, 5).join('  |  '));

  // ---- 比大小题型 ----
  store.btnMode.onclick.call(store.btnMode);
  ok('切换到比大小题型', /比较大/.test(store.qText.textContent), store.qText.textContent);
  let cmpOk = true;
  for (let i = 0; i < 30; i++) {
    store.btnAgain.onclick.call(store.btnAgain);
    const wrap = store.qBody.children[store.qBody.children.length - 1];
    if (!wrap || wrap.className !== 'cmp' || wrap.children.length !== 2) { cmpOk = false; break; }
    const a = Number(wrap.children[0].textContent), b = Number(wrap.children[1].textContent);
    if (!(a >= 1 && a <= 100 && b >= 1 && b <= 100) || a === b) { cmpOk = false; break; }
  }
  ok('连续 30 道比大小题数值合法且不相等', cmpOk);

  // ---- 数据完整性 ----
  const ziCount = (html.match(/^    \["/gm) || []).length;
  ok('汉字条目数为 100', ziCount === 100, '实际 ' + ziCount);

} catch (e) {
  ok('脚本执行', false, e.message + '\n' + e.stack);
}

let pass = 0, fail = 0;
console.log('================ 测试结果 ================');
results.forEach(r => {
  if (r.pass) { pass++; console.log('  PASS  ' + r.name + (r.extra ? '  -> ' + r.extra : '')); }
  else { fail++; console.log('  FAIL  ' + r.name + (r.extra ? '  -> ' + r.extra : '')); }
});
console.log('==========================================');
console.log(`通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
