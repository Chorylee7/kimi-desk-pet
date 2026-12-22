const api = window.petAPI;
const BUILTIN = ['robo', 'cat', 'dog', 'slime', 'bunny', 'alien', 'intj', 'intp', 'entj', 'entp', 'infp', 'infj', 'enfj', 'enfp', 'isfj', 'istj', 'estj', 'esfj', 'estp', 'isfp', 'istp', 'esfp'];
const stage = document.getElementById('stage');
const fx = document.getElementById('fx');
const statusEl = document.getElementById('status');
let statusTimer = null;

const BOARD_W = 252;
const BOARD_H = 288;

const IRON_SVG = '<svg viewBox="0 0 120 90" width="90" height="68"><defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#d93025"/></linearGradient></defs><path d="M30 38 C32 12 70 12 74 38 Z" fill="#5b6470"/><rect x="38" y="10" width="28" height="9" rx="4.5" fill="#39424e"/><path d="M6 46 L112 46 L96 74 L20 74 Z" fill="url(#ig)"/><path d="M20 74 L96 74 L92 82 L22 82 Z" fill="#8f9aa6"/><g fill="#3a2e2a"><circle cx="48" cy="52" r="3.5"/><circle cx="68" cy="52" r="3.5"/></g><path d="M50 62 Q58 67 66 62" fill="none" stroke="#3a2e2a" stroke-width="2.5" stroke-linecap="round"/><g stroke="#ffd8d8" stroke-width="3" stroke-linecap="round" opacity="0.9"><line x1="96" y1="26" x2="96" y2="16"/><line x1="104" y1="30" x2="104" y2="20"/><line x1="112" y1="26" x2="112" y2="16"/></g></svg>';

// phase: 'assemble' 拼装 | 'ironing' 熨烫中 | 'tear' 待撕纸 | 'tearing' 撕纸动画中 | 'live' 已诞生
let phase = 'live';

let settings = null;
let displays = [];
let dragState = null;
let wanderTimer = null;
let wanderTick = null;
let phaseTimer = null;
let ironRaf = null;
let bead = null;        // 拼豆图案缓存 { grid, palette, order, total }
let hintShown = false;

let audioCtx = null;
let ironNoise = null;

// 生动化状态
let lookTimer = null;    // 光标轮询（视线追踪）
let glanceTimer = null;  // 光标静止时的自由张望
let idleActTimer = null; // 待机小动作调度
let sleepTimer = null;   // 打盹检查
let zzzTimer = null;     // 💤 粒子
let lastActive = Date.now();
let sleeping = false;
let lastCursor = { x: 0, y: 0, t: 0 };
let hoverHeartsAt = 0;

const PHRASES = {
  default: ['今天也要开开心心哦', '嘿嘿，被你发现啦', '别点啦，好痒呀～', '~(￣▽￣)~*', '我喜欢你！', '摸头杀！', '一起去喝奶茶吧', '我一直在陪着你呢'],
  robo: ['哔哔——系统运转正常', '电量 100%，随时待命', '检测到摸头请求，已批准', '正在为你加油，进度 99%…', '本机今日心情：晴'],
  cat: ['喵～ 陪我玩会儿嘛', '咕噜咕噜…', '喵？你在看我吗', '今天的小鱼干呢'],
  dog: ['汪汪！出去玩吗', '摇摇尾巴，心情超好', '主人最棒了！', '汪！我盯着呢'],
  slime: ['咕叽咕叽…', '软乎乎的一天', '啵。', '变形——失败，还是圆的'],
  bunny: ['蹦蹦跳跳真可爱', '胡萝卜补给充足', '耳朵竖起来了，在听哦', '蹦～'],
  alien: ['地球人，你好呀', '信号连接良好 👽', '这个星球的奶茶不错', '正在扫描你的桌面…'],
  bead: ['嘎嘎！', '我出生啦 🦆', '拼豆手法不错嘛', '嘎？要不要再拼一只'],
  intj: ['这个方案我三年前就想到了', '按我说的做，效率提升 300%', '别吵，在想下一盘大棋', '计划通。'],
  intp: ['啊，刚才想到一个超有趣的问题', '发呆中…不，是在思考', '这个 bug 很有意思，让我研究一下', '理论上…应该能行'],
  entj: ['跟上我的节奏', '目标已定，全军出击', '效率就是生命', '这一步，将军。'],
  entp: ['哎我有个绝妙的点子！', '你确定吗？我们来辩论一下', '规则就是用来打破的', '这个好玩！让我试试'],
  infp: ['刚才那朵云好像一只猫…', '在梦里给你留了位置', '嘘——我在和月亮说话', '今天也是温柔的一天'],
  infj: ['我看得见你心里的光', '慢慢来，答案会浮出来的', '提灯的人不怕夜路', '你的疲惫，我懂'],
  enfj: ['大家跟我来！', '你比自己想象的更厉害', '篝火已经点好了，来吧', '今天也要一起加油啊'],
  enfp: ['哇这个好玩那个也好玩！', '出发！去哪都行！', '我又有新主意了！！', '跟你在一起最开心了'],
  isfj: ['水喝够了吗？', '累了就靠一会儿吧', '给你温了杯茶', '我一直在，别担心'],
  istj: ['距离整点还有三分钟', '清单已完成 7/10 项', '按规定来，不会错', '一切尽在掌握'],
  estj: ['听我口令——行动！', '执行力就是战斗力', '这件事交给我，放心', '集合！开会！'],
  esfj: ['大家相处得好我就开心', '给你留了小饼干哦', '周末聚会记得来呀', '你笑起来真好看'],
  estp: ['走！去搞点好玩的', '刺激的事情要发生了', '墨镜戴好，出发！', '赢的感觉，懂吗'],
  isfp: ['这束光的颜色真好看…', '慢慢画，不着急', '陪我去看日落吧', '刚刚的灵感，画下来了'],
  istp: ['拆开来就明白了', '工具顺手，天下我有', '嗯，修好了', '话不多，活不差'],
  esfp: ['灯光！音乐！到我登场了', '生活就是要闪闪发光', '来来来，一起嗨', '今天的主角是我哦'],
};

function pickPhrase() {
  const pool = PHRASES[settings.pet] || PHRASES.default;
  return pool[Math.floor(Math.random() * pool.length)];
}

async function init() {
  settings = await api.getSettings();
  try { displays = await api.getDisplays(); } catch (e) { /* ignore */ }
  await render();
  bindDrag();
  bindDrop();
  api.onSettingsChanged((s) => onSettingsChanged(s));
  api.onAgentEvent((p) => handleAgentEvent(p));
  scheduleWander();
  startLookLoop();
  scheduleGlance();
  scheduleIdleAct();
  scheduleSleepCheck();
}

async function onSettingsChanged(s) {
  const prev = settings;
  settings = s;
  // 拼装/熨烫流程中只更新进度，不整页重绘（动画由 dropBeads/startIroning 直接操作 DOM）
  const onlyProgress = s.pet === 'bead' && prev.pet === 'bead' && s.beadProgress !== prev.beadProgress;
  if (onlyProgress && phase !== 'live') return;
  await render();
  scheduleWander();
}

// ---------- 拼豆图案 ----------
async function getBeadPattern() {
  if (bead) return bead;
  const p = await api.getBeadPattern();
  if (!p) return null;
  p.total = 0;
  p.grid.forEach(r => { for (const c of r) if (c !== '.') p.total++; });
  // 确定性打乱顺序：进度（已放置豆子数）可跨会话重建
  const pos = [];
  p.grid.forEach((row, gy) => { [...row].forEach((c, gx) => { if (c !== '.') pos.push(`${gx},${gy}`); }); });
  let seed = 20240817;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = pos.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pos[i], pos[j]] = [pos[j], pos[i]];
  }
  p.order = pos;
  bead = p;
  return p;
}

// ---------- 渲染 ----------
let renderToken = 0;

async function render() {
  const my = ++renderToken;
  clearTimeout(phaseTimer);
  if (ironRaf) { cancelAnimationFrame(ironRaf); ironRaf = null; }
  stopIronSound();
  stage.querySelectorAll('.pet, .board, .assemble, .board-wrap, .hint').forEach(el => el.remove());

  if (settings.pet === 'bead') {
    const p = await getBeadPattern();
    if (!p || my !== renderToken) return;
    const progress = settings.beadProgress || 0;
    if (progress < p.total) {
      phase = 'assemble';
      renderAssemble(p, progress);
      api.resizeWindow(BOARD_W, BOARD_H);
      centerWindow();
      if (!hintShown) { api.showBubble('点我几下，拼出一只小鸭子 🦆'); hintShown = true; }
      return;
    }
    phase = 'live';
    hintShown = false;
    renderLiveDuck(p);
    api.resizeWindow(settings.size || 160, settings.size || 160);
    return;
  }

  phase = 'live';
  hintShown = false;
  api.resizeWindow(settings.size || 160, settings.size || 160);
  const pet = document.createElement('div');
  pet.className = 'pet idle';
  if (settings.pet === 'custom' && settings.customPetUrl) {
    const img = document.createElement('img');
    img.src = settings.customPetUrl;
    img.draggable = false;
    img.alt = 'pet';
    pet.appendChild(img);
  } else {
    const id = BUILTIN.includes(settings.pet) ? settings.pet : 'robo';
    const svgText = await api.getPetSvg(id);
    if (my !== renderToken) return; // 期间又触发了新渲染，丢弃本次
    pet.innerHTML = svgText || '';
    wrapEyesForLook(pet);
  }
  stage.appendChild(pet);
  syncBusy();
}

// 把每个 .eye 的内容包进内层 .look：眨眼动画作用在 .eye（scaleY），
// 视线位移作用在 .look（translate），两层互不干扰
function wrapEyesForLook(pet) {
  pet.querySelectorAll('.eye').forEach((g) => {
    const look = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    look.setAttribute('class', 'look');
    while (g.firstChild) look.appendChild(g.firstChild);
    g.appendChild(look);
  });
}

function renderAssemble(p, progress) {
  const wrap = document.createElement('div');
  wrap.className = 'assemble';
  const boardWrap = document.createElement('div');
  boardWrap.className = 'board-wrap';
  const board = document.createElement('div');
  board.className = 'board';
  board.style.setProperty('--cols', p.grid[0].length);
  board.style.setProperty('--rows', p.grid.length);
  board.style.aspectRatio = `${p.grid[0].length} / ${p.grid.length}`;
  const placed = new Set(p.order.slice(0, progress));
  p.grid.forEach((row, gy) => {
    [...row].forEach((ch, gx) => {
      const cell = document.createElement('div');
      cell.dataset.key = `${gx},${gy}`;
      const isPlaced = ch !== '.' && placed.has(`${gx},${gy}`);
      cell.className = isPlaced ? 'cell bead' : 'cell peg';
      if (isPlaced) cell.style.setProperty('--color', p.palette[ch]);
      board.appendChild(cell);
    });
  });
  boardWrap.appendChild(board);
  wrap.appendChild(boardWrap);
  const hint = document.createElement('div');
  hint.className = 'hint';
  hint.textContent = '点我几下，拼出小鸭子 🦆';
  wrap.appendChild(hint);
  stage.appendChild(wrap);
}

function renderLiveDuck(p) {
  const pet = document.createElement('div');
  pet.className = 'pet idle';
  const duck = document.createElement('div');
  duck.className = 'duck';
  duck.style.setProperty('--cols', p.grid[0].length);
  duck.style.setProperty('--rows', p.grid.length);
  p.grid.forEach((row, gy) => {
    [...row].forEach((ch, gx) => {
      if (ch === '.') return;
      const cell = document.createElement('div');
      cell.className = 'bead';
      cell.style.setProperty('--color', p.palette[ch]);
      cell.style.gridColumn = gx + 1;
      cell.style.gridRow = gy + 1;
      duck.appendChild(cell);
    });
  });
  pet.appendChild(duck);
  stage.appendChild(pet);
  syncBusy();
}

// ---------- 落豆 ----------
function dropBeads() {
  if (phase !== 'assemble' || !bead) return;
  const progress = settings.beadProgress || 0;
  const remaining = bead.order.slice(progress);
  if (remaining.length === 0) return;
  const n = Math.min(remaining.length, 8 + Math.floor(Math.random() * 6));
  const batch = remaining.slice(0, n);
  const board = stage.querySelector('.board');
  batch.forEach((key, i) => {
    const [gx, gy] = key.split(',').map(Number);
    const ch = bead.grid[gy][gx];
    const cell = board && board.querySelector(`[data-key="${key}"]`);
    if (cell) {
      cell.classList.remove('peg');
      cell.classList.add('bead');
      cell.style.setProperty('--color', bead.palette[ch]);
      cell.style.animationDelay = (i * 24) + 'ms';
    }
  });
  const newProgress = progress + batch.length;
  settings.beadProgress = newProgress;
  api.saveSettings({ beadProgress: newProgress });
  if (newProgress >= bead.total) startIroning();
}

// ---------- 音效（Web Audio，无需音频文件） ----------
function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* ignore */ }
  }
  return audioCtx;
}
function startIronSound() {
  const ctx = ensureAudio();
  if (!ctx || ironNoise) return;
  try {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 3800; filter.Q.value = 0.5;
    const gain = ctx.createGain(); gain.gain.value = 0.045;
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start();
    ironNoise = { src, gain };
  } catch (e) { /* ignore */ }
}
function stopIronSound() {
  if (!ironNoise || !audioCtx) return;
  try {
    ironNoise.gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.06);
    const s = ironNoise.src;
    setTimeout(() => { try { s.stop(); } catch (e) { /* ignore */ } }, 250);
  } catch (e) { /* ignore */ }
  ironNoise = null;
}
function playTearSound() {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start();
  } catch (e) { /* ignore */ }
}

// ---------- 熨烫：拿熨斗摁上去，下压 → 左右蹭 → 抬起 ----------
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function lerp(a, b, t) { return a + (b - a) * t; }

function startIroning() {
  phase = 'ironing';
  const board = stage.querySelector('.board');
  const boardWrap = stage.querySelector('.board-wrap');
  const hint = stage.querySelector('.hint');
  if (board) board.classList.add('ironing');
  if (boardWrap) {
    const paper = document.createElement('div');
    paper.className = 'iron-paper';
    const iron = document.createElement('div');
    iron.className = 'iron';
    iron.innerHTML = IRON_SVG;
    boardWrap.appendChild(paper);
    boardWrap.appendChild(iron);
  }
  if (hint) hint.textContent = '熨烫中…把豆子焊起来 🔥';
  api.showBubble('拿熨斗摁一摁，把豆子焊起来 🔥');
  startIronSound();

  const boardW = board.clientWidth;
  const boardH = board.clientHeight;
  const ironW = 90, ironH = 68;
  const centerX = (boardW - ironW) / 2;
  const centerY = (boardH - ironH) / 2;

  // 融化顺序：从图案中心向两侧扩散（配合熨斗左右蹭）
  const grid = bead.grid;
  const centerCol = (grid[0].length - 1) / 2;
  const centerRow = (grid.length - 1) / 2;
  const items = Array.from(board.querySelectorAll('.cell.bead'))
    .map(el => {
      const [gx, gy] = el.dataset.key.split(',').map(Number);
      return { el, d: Math.abs(gx - centerCol) + Math.abs(gy - centerRow) * 0.3 };
    })
    .sort((a, b) => a.d - b.d);

  const ironEl = boardWrap.querySelector('.iron');
  const T1 = 0.45, T2 = 3.0, T3 = 3.4; // 秒
  const t0 = performance.now();
  let idx = 0;

  const step = () => {
    if (phase !== 'ironing') return; // 被中断
    const t = (performance.now() - t0) / 1000;

    if (t < T1) {
      // 阶段一：从上方落下、摁到豆子上
      const p = easeOutCubic(t / T1);
      ironEl.style.top = lerp(-ironH - 30, centerY + 6, p) + 'px';
      ironEl.style.left = centerX + 'px';
      ironEl.style.transform = `scale(${1.2 - 0.2 * p})`;
    } else if (t < T2) {
      // 阶段二：左右来回蹭，豆子随之融化
      const pt = (t - T1) / (T2 - T1);
      const x = centerX + Math.sin(pt * Math.PI * 5) * boardW * 0.16;
      ironEl.style.top = centerY + 'px';
      ironEl.style.left = x + 'px';
      ironEl.style.transform = 'scale(1)';
      const target = Math.floor(pt * items.length);
      while (idx < target && idx < items.length) { items[idx].el.classList.add('melted'); idx++; }
    } else if (t < T3) {
      // 阶段三：抬起、移走
      const p = (t - T2) / (T3 - T2);
      ironEl.style.top = lerp(centerY, -ironH - 30, p) + 'px';
      ironEl.style.left = centerX + 'px';
      ironEl.style.opacity = 1 - p;
    } else {
      stopIronSound();
      phase = 'tear';
      if (hint) hint.textContent = '点我撕下熨烫纸 👌';
      api.showBubble('点我撕下熨烫纸 👌');
      return;
    }
    ironRaf = requestAnimationFrame(step);
  };
  ironRaf = requestAnimationFrame(step);
}

function tearOff() {
  if (phase !== 'tear') return;
  phase = 'tearing';
  playTearSound();
  const paper = stage.querySelector('.iron-paper');
  const iron = stage.querySelector('.iron');
  const hint = stage.querySelector('.hint');
  if (iron) iron.remove();
  if (paper) paper.classList.add('tear');
  if (hint) hint.textContent = '撕下啦！';
  phaseTimer = setTimeout(() => {
    phase = 'live';
    render();
    scheduleWander();
  }, 450);
}

// ---------- 拖拽（区分点击） ----------
function bindDrag() {
  stage.addEventListener('pointerdown', async (e) => {
    if (e.button !== 0) return;
    if (phase !== 'live') return; // 拼装/熨烫流程不拖窗口
    touch();
    const pos = await api.getWindowPosition();
    dragState = {
      sx: e.screenX, sy: e.screenY,
      wx: pos[0], wy: pos[1],
      moved: false,
      lastX: e.screenX,
      area: areaContaining(pos),
    };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
    const pet = stage.querySelector('.pet');
    if (pet) pet.classList.add('dragging');
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragState) return;
    const dx = e.screenX - dragState.sx;
    const dy = e.screenY - dragState.sy;
    if (Math.abs(dx) + Math.abs(dy) > 5) dragState.moved = true;
    if (!dragState.moved) return;
    // 拖拽手感：按水平速度倾斜身体
    const vx = e.screenX - dragState.lastX;
    dragState.lastX = e.screenX;
    const pet = stage.querySelector('.pet');
    if (pet) pet.style.setProperty('--tilt', clamp(vx * 0.7, -14, 14) + 'deg');
    let x = dragState.wx + dx;
    let y = dragState.wy + dy;
    const a = dragState.area;
    const s = settings.size || 160;
    if (a) {
      x = clamp(x, a.x, a.x + a.width - s);
      y = clamp(y, a.y, a.y + a.height - s);
    }
    api.setWindowPosition(x, y);
  });

  const end = () => {
    if (!dragState) return;
    const moved = dragState.moved;
    dragState = null;
    stage.classList.remove('dragging');
    const pet = stage.querySelector('.pet');
    if (pet) {
      pet.classList.remove('dragging');
      pet.style.setProperty('--tilt', '0deg');
      // 松手落地回弹，偶尔扬尘
      if (moved && phase === 'live') {
        playAnim(pet, 'land', 500);
        if (Math.random() < 0.3) spawnParticles(['💨', '✨']);
      }
    }
    if (!moved) onPetClick();
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  // hover：加速浮动 + 冷却 8s 的小爱心
  stage.addEventListener('pointerenter', () => {
    touch();
    const pet = stage.querySelector('.pet');
    if (!pet || phase !== 'live') return;
    pet.classList.add('hovered');
    if (Date.now() - hoverHeartsAt > 8000) {
      hoverHeartsAt = Date.now();
      spawnParticles(['💖']);
    }
  });
  stage.addEventListener('pointerleave', () => {
    const pet = stage.querySelector('.pet');
    if (pet) pet.classList.remove('hovered');
  });

  stage.addEventListener('click', () => {
    if (phase === 'assemble') dropBeads();
    else if (phase === 'tear') tearOff();
  });
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function areaContaining(pos) {
  const found = displays.find(d =>
    pos[0] >= d.x && pos[0] < d.x + d.width && pos[1] >= d.y && pos[1] < d.y + d.height);
  return found || displays[0] || null;
}

// ---------- 拖入自定义图片 ----------
function bindDrop() {
  window.addEventListener('dragover', (e) => { e.preventDefault(); });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    if (phase !== 'live') return;
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    // Electron 32 起 File.path 已被移除，路径只能经 preload 的 webUtils 取
    let src = '';
    try { src = api.getFilePath(f); } catch (err) { /* 取不到路径就忽略这次拖入 */ }
    if (src) api.importFile(src);
  });
}

// ---------- 点击互动 ----------
// 默认：聚焦 Kimi Code 窗口 + 轻微反馈；设置里可切回“互动”或“两者”
function onPetClick() {
  touch();
  const action = settings.clickAction || 'focus';
  // 不管哪种点击行为都通知主进程：点击即“看过结果”，由它清掉「待复核」徽标
  api.petClicked().then((r) => {
    if (r && r.skipped) return;
    if (r && r.focused === false) api.showBubble('没找到 Kimi Code 窗口 🤔');
  }).catch(() => { /* ignore */ });
  if (action === 'play') { react(); return; }
  const pet = stage.querySelector('.pet');
  if (pet && phase === 'live') playAnim(pet, 'happy', 700);
  spawnParticles(['✨', '💖']);
  if (action === 'both') react();
}

function react() {
  const pet = stage.querySelector('.pet');
  if (!pet) return;
  const roll = Math.random();
  playAnim(pet, roll < 0.3 ? 'jump' : roll < 0.5 ? 'spin' : 'happy', roll < 0.3 ? 650 : 900);
  spawnParticles();
  if (Math.random() < 0.75) api.showBubble(pickPhrase());
}

const ANIM_CLASSES = ['idle', 'busy', 'walking', 'jump', 'spin', 'happy', 'shake', 'sad', 'angry', 'dizzy', 'sleepy', 'think', 'love', 'peek', 'stretch', 'hop2', 'land', 'napping'];

function playAnim(pet, cls, ms) {
  pet.classList.remove(...ANIM_CLASSES);
  void pet.offsetWidth; // 强制重排，确保动画重新触发
  pet.classList.add(cls);
  setTimeout(() => {
    pet.classList.remove(cls);
    pet.classList.add(baseClass());
    syncBusy();
  }, ms);
}

const MOODS = {
  happy:  { anim: 'happy',  ms: 900,  emojis: ['💖', '✨', '🎉', '💕'] },
  love:   { anim: 'love',   ms: 1100, emojis: ['💖', '💕', '💗'] },
  sad:    { anim: 'sad',    ms: 1500, emojis: ['💧', '🌧️'] },
  angry:  { anim: 'angry',  ms: 1100, emojis: ['💢', '🔥'] },
  dizzy:  { anim: 'dizzy',  ms: 1600, emojis: ['💫', '⭐'] },
  sleepy: { anim: 'sleepy', ms: 2200, emojis: ['💤', '🌙'] },
  think:  { anim: 'think',  ms: 1800, emojis: ['💭', '❓'] },
};

// agent（MCP/hooks）驱动的事件
function handleAgentEvent(p) {
  if (!p || typeof p !== 'object') return;
  touch();
  if (p.type === 'mood') applyMood(p.mood);
  else if (p.type === 'animate') applyAnimate(p.anim);
  else if (p.type === 'walk') agentWalk(p.x, p.y);
  else if (p.type === 'status') applyStatus(p.state, p.text, p.action);
}

// 任务状态徽标：thinking 思考中 / working 工作中 / waiting 等你确认 / review 待复核 / done 完成 / error 出错 / notice 提醒
const STATUS_LABELS = { thinking: '思考中', working: '工作中', waiting: '等你确认', review: '待复核', done: '完成', error: '出错', notice: '提醒' };
let busyOn = false; // thinking / working 期间宠物本体持续“干活”动画
let busyFxTimer = null; // working 期间的“敲键盘”粒子

function startBusyFx() {
  if (busyFxTimer) return;
  busyFxTimer = setInterval(() => {
    if (busyOn && phase === 'live') spawnParticles(['>', '{', '}', '⌘', ';', '='], 2);
  }, 1500);
}
function stopBusyFx() {
  clearInterval(busyFxTimer);
  busyFxTimer = null;
}

function baseClass() { return busyOn ? 'busy' : 'idle'; }

// 让宠物本体进入/退出 busy 态（与一次性动画、走动互不冲突）
function syncBusy() {
  const pet = stage.querySelector('.pet');
  if (!pet || phase !== 'live' || sleeping) return;
  const oneShot = ['walking', 'jump', 'spin', 'happy', 'shake', 'sad', 'angry', 'dizzy', 'sleepy', 'think', 'love'];
  if (oneShot.some((c) => pet.classList.contains(c))) return;
  pet.classList.toggle('busy', busyOn);
  pet.classList.toggle('idle', !busyOn);
}

function applyStatus(state, text, action) {
  clearTimeout(statusTimer);
  statusEl.className = '';
  busyOn = state === 'thinking' || state === 'working';
  if (busyOn) startBusyFx(); else stopBusyFx();
  if (!state || state === 'idle') {
    statusEl.classList.add('hidden');
    syncBusy();
    return;
  }
  statusEl.classList.add(state, 'pop');
  // working 时显示实时动作（「在改文件…」），否则用静态文案
  const label = (state === 'working' && action) ? `⚙ ${action}…` : (STATUS_LABELS[state] || '');
  statusEl.querySelector('.label').textContent = label;
  const pet = stage.querySelector('.pet');
  if (pet && phase === 'live') {
    if (state === 'done' || state === 'review') {
      playAnim(pet, 'happy', 900);
      if (state === 'review') spawnParticles(['🎉', '✨', '💖']);
    } else if (state === 'error') {
      playAnim(pet, 'sad', 1300);
    } else if (state === 'notice' || state === 'waiting') {
      playAnim(pet, 'jump', 650);
    }
  }
  if (text && (state === 'notice' || state === 'error')) {
    api.showBubble(String(text).slice(0, 60));
  }
  if (state === 'waiting') {
    api.showBubble('需要你点一下确认哦 👆');
  }
  // 待复核：常驻气泡，直到点击宠物清除（主进程在 pet-clicked 里收起）
  if (state === 'review') {
    api.showBubble({ text: '做完了，点我去看结果 👀', sticky: true });
  }
  syncBusy();
  const ttl = { done: 2500, error: 5000, notice: 6000 }[state];
  if (ttl) statusTimer = setTimeout(() => statusEl.classList.add('hidden'), ttl);
}

function applyMood(mood) {
  const pet = stage.querySelector('.pet');
  if (!pet || phase !== 'live') return;
  const cfg = MOODS[mood] || MOODS.happy;
  playAnim(pet, cfg.anim, cfg.ms);
  spawnParticles(cfg.emojis);
}

function applyAnimate(anim) {
  const pet = stage.querySelector('.pet');
  if (!pet || phase !== 'live') return;
  const cls = ANIM_CLASSES.includes(anim) && !['idle', 'walking'].includes(anim) ? anim : 'jump';
  playAnim(pet, cls, 900);
  spawnParticles();
}

function spawnParticles(emojis, count = 6) {
  const pool = emojis && emojis.length ? emojis : ['💖', '✨', '💕', '⭐', '🎀', '💫'];
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'fx-item';
    s.textContent = pool[Math.floor(Math.random() * pool.length)];
    s.style.left = (18 + Math.random() * 64) + '%';
    s.style.fontSize = (16 + Math.random() * 14) + 'px';
    s.style.animationDelay = (Math.random() * 0.15) + 's';
    fx.appendChild(s);
    setTimeout(() => s.remove(), 1300);
  }
}

// ---------- 视线追踪 / 待机小动作 / 打盹 ----------
function touch() {
  lastActive = Date.now();
  if (sleeping) wake();
}

// 视线跟随光标：光标 10 秒不动则交给「自由张望」
function startLookLoop() {
  clearInterval(lookTimer);
  lookTimer = setInterval(async () => {
    const pet = stage.querySelector('.pet');
    if (!pet || phase !== 'live' || sleeping || dragState) return;
    try {
      const c = await api.getCursorPosition();
      if (Math.hypot(c.x - lastCursor.x, c.y - lastCursor.y) > 4) {
        lastCursor = { x: c.x, y: c.y, t: Date.now() };
      }
      if (Date.now() - lastCursor.t > 10000) return;
      const pos = await api.getWindowPosition();
      const s = settings.size || 160;
      const dx = c.x - (pos[0] + s / 2), dy = c.y - (pos[1] + s / 2);
      const len = Math.hypot(dx, dy) || 1;
      pet.style.setProperty('--look-x', (dx / len * 3.5).toFixed(1) + 'px');
      pet.style.setProperty('--look-y', (dy / len * 3.5).toFixed(1) + 'px');
    } catch (e) { /* ignore */ }
  }, 120);
}

// 光标长时间静止：宠物自顾自地张望
function scheduleGlance() {
  clearTimeout(glanceTimer);
  glanceTimer = setTimeout(() => {
    const pet = stage.querySelector('.pet');
    if (pet && phase === 'live' && !sleeping && !dragState && Date.now() - lastCursor.t > 10000) {
      const ang = Math.random() * Math.PI * 2;
      pet.style.setProperty('--look-x', (Math.cos(ang) * 3.5).toFixed(1) + 'px');
      pet.style.setProperty('--look-y', (Math.sin(ang) * 2).toFixed(1) + 'px');
    }
    scheduleGlance();
  }, 4000 + Math.random() * 4000);
}

// 待机小动作：歪头 / 伸懒腰 / 原地小跳
const IDLE_ACTS = ['peek', 'stretch', 'hop2'];
function scheduleIdleAct() {
  clearTimeout(idleActTimer);
  idleActTimer = setTimeout(() => {
    const pet = stage.querySelector('.pet');
    if (pet && phase === 'live' && !busyOn && !sleeping && !dragState && pet.classList.contains('idle')) {
      playAnim(pet, IDLE_ACTS[Math.floor(Math.random() * IDLE_ACTS.length)], 1100);
    }
    scheduleIdleAct();
  }, 6000 + Math.random() * 8000);
}

// 5 分钟无互动 → 打盹；任何互动唤醒
function scheduleSleepCheck() {
  clearInterval(sleepTimer);
  sleepTimer = setInterval(() => {
    if (sleeping || phase !== 'live' || busyOn || dragState) return;
    if (Date.now() - lastActive > 5 * 60 * 1000) doze();
  }, 30000);
}

function doze() {
  sleeping = true;
  const pet = stage.querySelector('.pet');
  if (pet) {
    pet.classList.remove(...ANIM_CLASSES);
    pet.classList.add('napping');
  }
  spawnParticles(['💤']);
  clearInterval(zzzTimer);
  zzzTimer = setInterval(() => { if (sleeping) spawnParticles(['💤']); }, 20000);
}

function wake() {
  if (!sleeping) return;
  sleeping = false;
  clearInterval(zzzTimer);
  const pet = stage.querySelector('.pet');
  if (pet) {
    pet.classList.remove('napping');
    pet.classList.add(baseClass());
    playAnim(pet, 'happy', 700);
  }
}

// ---------- 随机走动 / agent 指定移动 ----------
function scheduleWander() {
  clearTimeout(wanderTimer);
  if (!settings.wander || phase !== 'live' || sleeping) return;
  const min = (settings.wanderIntervalMin || 8) * 1000;
  const max = (settings.wanderIntervalMax || 20) * 1000;
  wanderTimer = setTimeout(walk, min + Math.random() * (max - min));
}

function easeInOut(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }

let walkToken = 0;

// 平滑移动到 (tx, ty)；任何新移动会通过递增 walkToken 取消进行中的移动
async function moveTo(tx, ty) {
  const my = ++walkToken;
  if (wanderTick) { clearInterval(wanderTick); wanderTick = null; }
  clearTimeout(wanderTimer); wanderTimer = null;
  try {
    if (!displays.length) displays = await api.getDisplays();
    const pos = await api.getWindowPosition();
    const s = settings.size || 160;
    const area = areaContaining([tx, ty]) || areaContaining(pos) || displays[0];
    if (area) {
      tx = clamp(tx, area.x, area.x + area.width - s);
      ty = clamp(ty, area.y, area.y + area.height - s);
    }
    const sx = pos[0], sy = pos[1];
    const dist = Math.hypot(tx - sx, ty - sy);
    const dur = Math.min(5200, Math.max(900, dist * 3.2));
    const pet = stage.querySelector('.pet');
    if (pet) {
      pet.classList.remove('idle', 'busy', 'walking');
      pet.style.setProperty('--flip', settings.pet === 'custom' ? 1 : (tx >= sx ? 1 : -1));
      pet.classList.add('walking');
    }
    const t0 = performance.now();
    await new Promise((resolve) => {
      const tick = setInterval(() => {
        if (my !== walkToken) { clearInterval(tick); resolve(); return; }
        const t = Math.min(1, (performance.now() - t0) / dur);
        api.setWindowPosition(
          Math.round(sx + (tx - sx) * easeInOut(t)),
          Math.round(sy + (ty - sy) * easeInOut(t))
        );
        if (t >= 1) { clearInterval(tick); if (wanderTick === tick) wanderTick = null; resolve(); }
      }, 16);
      wanderTick = tick;
    });
    if (my === walkToken && pet) { pet.classList.remove('walking'); pet.style.setProperty('--flip', 1); pet.classList.add(baseClass()); syncBusy(); }
  } catch (e) { /* ignore */ }
  scheduleWander();
}

async function walk() {
  if (!settings.wander || phase !== 'live' || sleeping) return;
  try {
    if (!displays.length) displays = await api.getDisplays();
    const pos = await api.getWindowPosition();
    const area = areaContaining(pos) || displays[0];
    if (!area) return scheduleWander();
    const s = settings.size || 160;
    let tx, ty;
    if (Math.random() < 0.7) {
      // 散步：当前位置附近溜达
      tx = pos[0] + (Math.random() * 2 - 1) * 350;
      ty = pos[1] + (Math.random() * 2 - 1) * 200;
    } else {
      // 偶尔心血来潮走远一点
      tx = area.x + Math.random() * Math.max(1, area.width - s);
      ty = area.y + Math.random() * Math.max(1, area.height - s);
    }
    tx = clamp(tx, area.x, area.x + area.width - s);
    ty = clamp(ty, area.y, area.y + area.height - s);
    await moveTo(tx, ty);
    // 到达后偶尔张望一下四周
    const pet = stage.querySelector('.pet');
    if (pet && phase === 'live' && !busyOn && !sleeping && Math.random() < 0.3) {
      playAnim(pet, 'peek', 1100);
    }
  } catch (e) { /* ignore */ }
}

function agentWalk(x, y) {
  if (phase !== 'live') return;
  moveTo(Number(x) || 0, Number(y) || 0);
}

async function centerWindow() {
  if (!displays.length) displays = await api.getDisplays();
  const a = displays[0];
  if (!a) return;
  api.setWindowPosition(Math.round(a.x + (a.width - BOARD_W) / 2), Math.round(a.y + (a.height - BOARD_H) / 2));
}

init();
