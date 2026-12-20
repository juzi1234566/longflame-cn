(function () {
  const data = window.EXPLORE_DATA;
  const shell = document.getElementById('explore-shell');
  if (!data || !Array.isArray(data.chapters) || !data.chapters.length || !shell) return;

  const STORE = 'explore.v1';
  const SCROLL = 'explore.scroll';
  const HINT = 'explore.hint';
  const chapters = data.chapters;
  const POSITION_LABELS = ['01 · 水的来处', '02 · 稻的一生', '03 · 石的用处', '04 · 纸上的记'];
  const RELATION = '这一环的用途：水是引水的起点，稻是水养出来的作物，石是把水留住的工程，卷是记下这一切的纸';
  const AUDIO = { water: 'assets/audio/water.wav', wind: 'assets/audio/field.wav', fire: 'assets/audio/fire.wav' };
  const QR_PATH = 'assets/explore/qr-ch01.png';
  const ASSET_V = window.EXPLORE_ASSET_V ? '?v=' + window.EXPLORE_ASSET_V : '';
  const el = {
    stage: document.getElementById('explore-stage'),
    scene: document.getElementById('explore-scene'),
    points: document.getElementById('explore-points'),
    hint: document.getElementById('explore-hint'),
    label: document.getElementById('explore-chapter-label'),
    steps: document.getElementById('explore-steps'),
    seals: document.getElementById('explore-seals'),
    sound: document.getElementById('explore-sound'),
    doubtsOpen: document.getElementById('explore-doubts-open'),
    doubtCount: document.getElementById('explore-doubt-count'),
    chapters: document.getElementById('explore-chapters'),
    map: document.getElementById('explore-map'),
    mapBg: document.getElementById('explore-map-bg'),
    mapCards: document.getElementById('explore-map-cards'),
    mapTitle: document.getElementById('explore-map-title'),
    mapLine: document.getElementById('explore-map-line'),
    mapLinks: document.getElementById('explore-map-links'),
    mapLink: document.getElementById('explore-map-link'),
    mapDate: document.getElementById('explore-map-date'),
    mapSave: document.getElementById('explore-map-save'),
    mapTopic: document.getElementById('explore-map-topic'),
    restart: document.getElementById('explore-restart'),
    drawer: document.getElementById('explore-drawer'),
    drawerTitle: document.getElementById('explore-drawer-title'),
    drawerClose: document.getElementById('explore-drawer-close'),
    prev: document.getElementById('explore-prev'),
    next: document.getElementById('explore-next'),
    index: document.getElementById('explore-index'),
    drawerBody: document.getElementById('explore-drawer-body'),
    doubtAdd: document.getElementById('explore-doubt-add'),
    drawerTopic: document.getElementById('explore-drawer-topic'),
    doubts: document.getElementById('explore-doubts'),
    doubtsClose: document.getElementById('explore-doubts-close'),
    doubtsBody: document.getElementById('explore-doubts-body'),
    doubtsExport: document.getElementById('explore-doubts-export')
  };

  const state = load();
  let chapter = getChapter(state.chapter) || chapters.find((item) => item.points && item.points.length) || chapters[0];
  state.chapter = chapter.id;
  let current = 0;
  let beam = { x: 50, y: 52 };
  let dragging = false;
  let audio = null;
  let hintTimer = null;

  function load() {
    const empty = { lit: [], read: [], doubts: [], sound: false, chapter: chapters[0].id, completed: {} };
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!saved || typeof saved !== 'object') return empty;
      return {
        lit: Array.isArray(saved.lit) ? saved.lit : [],
        read: Array.isArray(saved.read) ? saved.read : [],
        doubts: Array.isArray(saved.doubts) ? saved.doubts : [],
        sound: saved.sound === true,
        chapter: typeof saved.chapter === 'string' ? saved.chapter : chapters[0].id,
        completed: saved.completed && typeof saved.completed === 'object' ? saved.completed : {}
      };
    } catch (error) {
      return empty;
    }
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (error) {}
  }

  function assetUrl(path) {
    return path + ASSET_V;
  }

  function positionParts(index) {
    const custom = Array.isArray(chapter.positions) ? chapter.positions[index] : '';
    const fallback = String(index + 1).padStart(2, '0') + ' · ' + (chapter.points[index] && chapter.points[index].name ? chapter.points[index].name : '碎片');
    const label = custom || fallback;
    const parts = label.split(' · ');
    return { number: parts[0], label: parts[1] || label, full: label };
  }

  function formatDate(value) {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) date.setTime(Date.now());
    return date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日';
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  function wrapText(context, text, maxWidth) {
    const lines = [];
    let line = '';
    String(text || '').split('').forEach((character) => {
      const test = line + character;
      if (line && context.measureText(test).width > maxWidth) {
        lines.push(line);
        line = character;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function drawCover(context, image, x, y, width, height) {
    if (!image) {
      context.fillStyle = '#C9BCA3';
      context.fillRect(x, y, width, height);
      return;
    }
    const scale = Math.max(width / image.width, height / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    context.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
  }

  function getChapter(id) {
    return chapters.find((item) => item.id === id);
  }

  function pointKey(item, point) {
    return item.id + ':' + point.id;
  }

  function isLit(item, point) {
    return state.lit.indexOf(pointKey(item, point)) !== -1;
  }

  function isRead(item, point) {
    return state.read.indexOf(pointKey(item, point)) !== -1;
  }

  function isComplete(item) {
    return !!item.points && item.points.length > 0 && item.points.every((point) => isLit(item, point));
  }

  function allComplete() {
    return chapters.every((item) => isComplete(item));
  }

  function chapterIndex(item) {
    return chapters.indexOf(item);
  }

  function isUnlocked(item) {
    return !!item && Array.isArray(item.points) && item.points.length > 0;
  }

  function isMobile() {
    return window.matchMedia('(max-width: 768px)').matches;
  }

  function beamRadius() {
    return isMobile() ? 160 : 220;
  }

  function download(name, blob) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function setText(node, value) {
    if (node) node.textContent = value;
  }

  function renderSteps() {
    el.steps.innerHTML = '';
    chapters.slice(0, 4).forEach((item) => {
      const step = document.createElement('span');
      step.className = 'explore-step' + (isComplete(item) ? ' done' : '');
      el.steps.appendChild(step);
    });
    setText(el.label, '第 ' + (chapterIndex(chapter) + 1) + ' / ' + chapters.length + ' 章');
  }

  function renderSeals() {
    el.seals.innerHTML = '';
    chapter.points.forEach((point, index) => {
      const wrap = document.createElement('span');
      wrap.className = 'explore-seal';
      const seal = document.createElement('button');
      seal.type = 'button';
      seal.className = 'explore-seal-slot' + (isLit(chapter, point) ? ' filled' : '');
      seal.textContent = isLit(chapter, point) ? point.glyph : '';
      seal.setAttribute('aria-label', isLit(chapter, point) ? point.name + '印记已获得' : point.name + '印记未获得');
      const label = document.createElement('small');
      label.className = 'explore-seal-label';
      label.textContent = positionParts(index).full;
      wrap.appendChild(seal);
      wrap.appendChild(label);
      el.seals.appendChild(wrap);
    });
    if (isComplete(chapter)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'explore-seal-download';
      button.textContent = '下载印谱';
      button.addEventListener('click', downloadSeals);
      el.seals.appendChild(button);
    }
  }

  function renderPoints() {
    el.points.innerHTML = '';
    chapter.points.forEach((point, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'explore-point' + (isLit(chapter, point) ? ' found' : '');
      button.style.setProperty('--point-x', point.x + '%');
      button.style.setProperty('--point-y', point.y + '%');
      button.setAttribute('aria-label', '查看' + point.name);
      button.dataset.index = String(index);
      button.textContent = point.glyph;
      button.addEventListener('click', () => {
        if (isMobile()) return;
        if (!button.classList.contains('in-range')) return;
        openPoint(index);
      });
      el.points.appendChild(button);
    });
    updateRange();
  }

  function renderChapters() {
    el.chapters.innerHTML = '';
    chapters.forEach((item, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'explore-chapter-card' + (item.id === chapter.id ? ' current' : '');
      const unlocked = isUnlocked(item) && item.points && item.points.length;
      const title = document.createElement('b');
      title.textContent = item.title;
      const status = document.createElement('span');
      status.textContent = item.id === chapter.id ? '正在探索' : (unlocked ? (isComplete(item) ? '已完成' : '可进入') : '待解锁');
      card.appendChild(title);
      card.appendChild(status);
      card.disabled = !unlocked;
      if (unlocked) card.addEventListener('click', () => selectChapter(item.id));
      el.chapters.appendChild(card);
    });
    if (allComplete()) {
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'explore-chapter-card current';
      link.textContent = '进入《风土志》长卷 →';
      link.addEventListener('click', () => { window.location.href = 'fengtuzhi.html'; });
      el.chapters.appendChild(link);
    }
  }

  function renderMap() {
    if (!chapter.scene) {
      el.map.classList.remove('open');
      el.map.setAttribute('aria-hidden', 'true');
      return;
    }
    el.scene.src = chapter.scene;
    el.scene.alt = chapter.title + ' 场景';
    el.mapBg.src = chapter.scene;
    setText(el.mapTitle, '让线索回到它们的出处');
    setText(el.mapLine, '四条线索已连成一张风土图。' + chapter.title + '。');
    setText(el.mapDate, formatDate(state.completed[chapter.id]) + ' · ' + chapter.title);
    el.mapCards.innerHTML = '';
    if (el.mapLink) el.mapLink.setAttribute('points', chapter.points.map((point) => point.x + ',' + point.y).join(' '));
    if (el.mapLink) el.mapLink.classList.toggle('solid', chapter.points.every((point) => !!point.image));
    chapter.points.forEach((point, index) => {
      const card = document.createElement('div');
      card.className = 'explore-map-card' + (point.image ? ' has-image' : ' no-image');
      card.style.setProperty('--point-x', point.x + '%');
      card.style.setProperty('--point-y', point.y + '%');
      if (point.image) {
        const image = document.createElement('img');
        image.src = assetUrl(point.image);
        image.alt = point.name + '缩略图';
        card.appendChild(image);
      } else {
        const empty = document.createElement('span');
        empty.className = 'explore-map-card-empty';
        empty.textContent = '未获得';
        card.appendChild(empty);
      }
      const body = document.createElement('div');
      body.className = 'explore-map-card-body';
      const number = document.createElement('span');
      number.className = 'explore-map-card-num';
      number.textContent = positionParts(index).number;
      const name = document.createElement('span');
      name.className = 'explore-map-card-name';
      name.textContent = positionParts(index).label;
      const status = document.createElement('span');
      status.className = 'explore-map-card-state';
      status.textContent = point.image ? '已获得' : '未获得';
      body.appendChild(number);
      body.appendChild(name);
      body.appendChild(status);
      card.appendChild(body);
      el.mapCards.appendChild(card);
    });
    const topic = chapter.topic || (chapterIndex(chapter) === 0 ? 'episodes/01.html' : '');
    if (topic) {
      el.mapTopic.href = topic;
      el.mapTopic.hidden = false;
    } else {
      el.mapTopic.hidden = true;
    }
    if (isComplete(chapter)) {
      el.map.classList.add('open');
      el.map.setAttribute('aria-hidden', 'false');
    } else {
      el.map.classList.remove('open');
      el.map.setAttribute('aria-hidden', 'true');
    }
  }

  function renderDoubts() {
    setText(el.doubtCount, String(state.doubts.length));
    el.doubtsBody.innerHTML = '';
    if (!state.doubts.length) {
      const empty = document.createElement('p');
      empty.className = 'explore-empty';
      empty.textContent = '还没有记下的疑点。打开微光，把还没查实的地方留在这里。';
      el.doubtsBody.appendChild(empty);
    }
    state.doubts.forEach((doubt) => {
      const item = document.createElement('div');
      item.className = 'explore-doubt-item';
      const title = document.createElement('b');
      title.textContent = doubt.chapterTitle || doubt.chapter;
      const text = document.createElement('p');
      text.textContent = doubt.question;
      const source = document.createElement('small');
      source.textContent = '来源：' + doubt.source;
      item.appendChild(title);
      item.appendChild(text);
      item.appendChild(source);
      el.doubtsBody.appendChild(item);
    });
    el.doubtsExport.disabled = state.doubts.length === 0;
  }

  function renderSound() {
    const on = state.sound;
    el.sound.setAttribute('aria-pressed', on ? 'true' : 'false');
    setText(el.sound, on && (!audio || !audio.started) ? '声音：开 · 点击启用' : (on ? '声音：开' : '声音：关'));
  }

  function renderDrawer() {
    const point = chapter.points[current];
    if (!point) return;
    setText(el.drawerTitle, chapter.title);
    el.drawerBody.innerHTML = '';
    const relation = document.createElement('p');
    relation.className = 'explore-relation';
    relation.textContent = chapter.relation || RELATION;
    el.drawerBody.appendChild(relation);
    const fragment = document.createElement('div');
    fragment.className = 'explore-fragment';
    const fragmentLabel = document.createElement('p');
    fragmentLabel.className = 'label';
    fragmentLabel.textContent = '线索片段';
    const fragmentText = document.createElement('p');
    fragmentText.textContent = point.fragment;
    fragment.appendChild(fragmentLabel);
    fragment.appendChild(fragmentText);
    const question = document.createElement('div');
    question.className = 'explore-question';
    question.textContent = point.question;
    const source = document.createElement('p');
    source.className = 'explore-source';
    source.textContent = '来源：' + point.source;
    el.drawerBody.appendChild(fragment);
    el.drawerBody.appendChild(question);
    el.drawerBody.appendChild(source);
    setText(el.index, current + 1 + ' / ' + chapter.points.length);
    el.prev.disabled = current === 0;
    el.next.disabled = current === chapter.points.length - 1;
    const noted = state.doubts.some((doubt) => doubt.key === pointKey(chapter, point));
    el.doubtAdd.classList.toggle('added', noted);
    setText(el.doubtAdd, noted ? '已记下这个疑点' : '记下这个疑点');
    const topic = chapter.topic || (chapterIndex(chapter) === 0 ? 'episodes/01.html' : '');
    if (topic) {
      el.drawerTopic.href = topic;
      el.drawerTopic.hidden = false;
    } else {
      el.drawerTopic.hidden = true;
    }
  }

  function missingImageIds() {
    return chapter.points.filter((point) => !point.image).map((point) => point.id);
  }

  function logMissingImages() {
    console.log('[explore] 缺图：' + missingImageIds().join(', '));
  }

  function renderDebug() {
    const previous = document.getElementById('explore-debug');
    if (previous) previous.remove();
    if (new URLSearchParams(window.location.search).get('debug') !== '1') return;
    const panel = document.createElement('section');
    panel.id = 'explore-debug';
    panel.className = 'explore-debug';
    const heading = document.createElement('h3');
    heading.textContent = '检查表 · ' + chapter.title;
    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['线索', '图', '疑点', '来源'].forEach((text) => {
      const th = document.createElement('th');
      th.textContent = text;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    const tbody = document.createElement('tbody');
    chapter.points.forEach((point, index) => {
      const row = document.createElement('tr');
      const name = document.createElement('td');
      name.textContent = positionParts(index).full;
      row.appendChild(name);
      [[!!point.image, point.image ? '✓' : '缺'], [!!point.question, point.question ? '✓' : '缺'], [!!point.source, point.source ? '✓' : '缺']].forEach((item) => {
        const cell = document.createElement('td');
        cell.className = item[0] ? 'ok' : 'missing';
        cell.textContent = item[1];
        row.appendChild(cell);
      });
      tbody.appendChild(row);
    });
    table.appendChild(thead);
    table.appendChild(tbody);
    panel.appendChild(heading);
    panel.appendChild(table);
    shell.appendChild(panel);
  }

  function renderAll() {
    renderSteps();
    renderSeals();
    renderPoints();
    renderChapters();
    renderMap();
    renderDoubts();
    renderSound();
    renderDrawer();
    renderDebug();
  }

  function openDrawer() {
    el.drawer.classList.add('open');
    el.drawer.setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    el.drawer.classList.remove('open');
    el.drawer.setAttribute('aria-hidden', 'true');
  }

  function openDoubts() {
    closeDrawer();
    renderDoubts();
    el.doubts.classList.add('open');
    el.doubts.setAttribute('aria-hidden', 'false');
  }

  function closeDoubts() {
    el.doubts.classList.remove('open');
    el.doubts.setAttribute('aria-hidden', 'true');
  }

  function updateBeam(clientX, clientY) {
    const rect = el.stage.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, (clientX - rect.left) / rect.width * 100));
    const y = Math.max(0, Math.min(100, (clientY - rect.top) / rect.height * 100));
    beam = { x: x, y: y };
    el.stage.style.setProperty('--x', x + '%');
    el.stage.style.setProperty('--y', y + '%');
    updateRange();
  }

  function updateRange() {
    const rect = el.stage.getBoundingClientRect();
    const radius = beamRadius();
    const cx = rect.left + rect.width * beam.x / 100;
    const cy = rect.top + rect.height * beam.y / 100;
    Array.from(el.points.children).forEach((button, index) => {
      const point = chapter.points[index];
      if (!point) return;
      const px = rect.left + rect.width * point.x / 100;
      const py = rect.top + rect.height * point.y / 100;
      const inRange = Math.hypot(px - cx, py - cy) < radius;
      button.classList.toggle('in-range', inRange);
    });
  }

  function openPoint(index) {
    const point = chapter.points[index];
    if (!point) return;
    current = index;
    if (!isLit(chapter, point)) state.lit.push(pointKey(chapter, point));
    if (!isRead(chapter, point)) state.read.push(pointKey(chapter, point));
    if (isComplete(chapter) && !state.completed[chapter.id]) state.completed[chapter.id] = new Date().toISOString();
    save();
    renderSteps();
    renderSeals();
    renderPoints();
    renderChapters();
    renderDrawer();
    openDrawer();
    if (isComplete(chapter)) {
      closeDrawer();
      renderMap();
    }
  }

  function nearestPoint() {
    const rect = el.stage.getBoundingClientRect();
    const cx = rect.left + rect.width * beam.x / 100;
    const cy = rect.top + rect.height * beam.y / 100;
    let nearest = -1;
    let distance = beamRadius();
    chapter.points.forEach((point, index) => {
      const px = rect.left + rect.width * point.x / 100;
      const py = rect.top + rect.height * point.y / 100;
      const value = Math.hypot(px - cx, py - cy);
      if (value < distance) {
        distance = value;
        nearest = index;
      }
    });
    return nearest;
  }

  function addDoubt() {
    const point = chapter.points[current];
    if (!point) return;
    const key = pointKey(chapter, point);
    if (state.doubts.some((doubt) => doubt.key === key)) return;
    state.doubts.push({ key: key, chapter: chapter.id, chapterTitle: chapter.title, id: point.id, question: point.question, source: point.source });
    save();
    renderDoubts();
    renderDrawer();
  }

  function selectChapter(id) {
    const next = getChapter(id);
    if (!next || !next.points || !next.points.length || !isUnlocked(next)) return;
    chapter = next;
    state.chapter = chapter.id;
    current = 0;
    save();
    closeDrawer();
    closeDoubts();
    renderAll();
    el.stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function restartChapter() {
    state.lit = state.lit.filter((key) => key.indexOf(chapter.id + ':') !== 0);
    state.read = state.read.filter((key) => key.indexOf(chapter.id + ':') !== 0);
    state.doubts = state.doubts.filter((doubt) => doubt.chapter !== chapter.id);
    delete state.completed[chapter.id];
    current = 0;
    save();
    closeDrawer();
    closeDoubts();
    renderAll();
    el.stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function downloadSeals() {
    if (!isComplete(chapter)) return;
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 120;
    const ctx = canvas.getContext('2d');
    chapter.points.forEach((point, index) => {
      const x = index * 120;
      ctx.fillStyle = '#A8442A';
      ctx.fillRect(x + 10, 10, 100, 100);
      ctx.fillStyle = '#F2E9D8';
      ctx.font = '600 48px "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(point.glyph, x + 60, 62);
    });
    canvas.toBlob((blob) => download('太守寻非遗-印记.png', blob), 'image/png');
  }

  async function downloadMap() {
    if (!isComplete(chapter) || !chapter.scene) return;
    const sources = [chapter.scene].concat(chapter.points.map((point) => point.image)).concat([QR_PATH]);
    const images = await Promise.all(sources.map((path) => loadImage(path ? assetUrl(path) : '')));
    const background = images[0];
    const thumbnails = images.slice(1, 1 + chapter.points.length);
    const qr = images[images.length - 1];
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#332A21';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = .24;
    drawCover(ctx, background, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(51,42,33,.86)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#C9BCA3';
    ctx.font = '22px "PingFang SC", sans-serif';
    ctx.fillText(chapter.title + ' · 风土图记录', 70, 80);
    ctx.fillStyle = '#F2E9D8';
    ctx.font = '600 52px "Songti SC", serif';
    ctx.fillText(chapter.title, 70, 148);
    ctx.fillStyle = '#C9BCA3';
    ctx.font = '22px "PingFang SC", sans-serif';
    ctx.fillText('完成日期：' + formatDate(state.completed[chapter.id]), 70, 190);

    chapter.points.forEach((point, index) => {
      const x = 70 + index * 370;
      const y = 240;
      ctx.fillStyle = '#F2E9D8';
      ctx.fillRect(x, y, 340, 168);
      if (point.image) {
        drawCover(ctx, thumbnails[index], x + 1, y + 1, 338, 118);
      } else {
        ctx.fillStyle = '#C9BCA3';
        ctx.fillRect(x + 1, y + 1, 338, 118);
        ctx.fillStyle = '#332A21';
        ctx.font = '20px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('未获得', x + 170, y + 68);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = '#9B9488';
      ctx.font = '18px "PingFang SC", sans-serif';
      ctx.fillText(positionParts(index).full, x + 12, y + 152);
    });

    ctx.fillStyle = '#F2E9D8';
    ctx.font = '600 34px "Songti SC", serif';
    ctx.fillText('四条疑点与真实出处', 70, 510);
    chapter.points.forEach((point, index) => {
      const y = 572 + index * 146;
      ctx.fillStyle = '#A8442A';
      ctx.font = '600 24px "Songti SC", serif';
      ctx.fillText(positionParts(index).number, 70, y);
      ctx.fillStyle = '#F2E9D8';
      ctx.font = '22px "PingFang SC", sans-serif';
      const lines = wrapText(ctx, point.question, 900);
      lines.slice(0, 2).forEach((line, lineIndex) => ctx.fillText(line, 130, y + lineIndex * 30));
      ctx.fillStyle = '#C9BCA3';
      ctx.font = '17px "PingFang SC", sans-serif';
      ctx.fillText('来源：' + point.source, 130, y + 74);
    });

    ctx.fillStyle = 'rgba(242,233,216,.94)';
    ctx.fillRect(1080, 590, 450, 540);
    if (qr) {
      ctx.drawImage(qr, 1195, 655, 220, 220);
    } else {
      ctx.fillStyle = '#C9BCA3';
      ctx.fillRect(1195, 655, 220, 220);
    }
    ctx.fillStyle = '#332A21';
    ctx.textAlign = 'center';
    ctx.font = '600 28px "Songti SC", serif';
    ctx.fillText('longflame.cn', 1305, 940);
    ctx.font = '18px "PingFang SC", sans-serif';
    ctx.fillText('本章二维码', 1305, 978);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#C9BCA3';
    ctx.font = '17px "PingFang SC", sans-serif';
    ctx.fillText('底图为 AI 生成的示意图，线索与出处为真实资料。', 70, 1224);
    canvas.toBlob((blob) => download('太守寻非遗-' + chapter.id + '-风土图记录.png', blob), 'image/png');
  }

  function exportDoubts() {
    if (!state.doubts.length) return;
    const text = state.doubts.map((doubt) => [doubt.chapterTitle || doubt.chapter, doubt.question, doubt.source].join(' / ')).join('\n');
    download('太守寻非遗-疑点清单.txt', new Blob([text], { type: 'text/plain;charset=utf-8' }));
  }

  function ensureAudio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const tracks = Object.keys(AUDIO).map((kind) => {
      const media = new Audio(assetUrl(AUDIO[kind]));
      media.loop = true;
      media.preload = 'auto';
      media.addEventListener('error', () => console.error('[explore] 音源加载失败：' + AUDIO[kind]));
      const source = context.createMediaElementSource(media);
      source.connect(master);
      return { kind: kind, media: media, source: source };
    });
    return { context: context, master: master, tracks: tracks, started: false };
  }

  function rampSound(on) {
    if (!audio) return;
    const now = audio.context.currentTime;
    audio.master.gain.cancelScheduledValues(now);
    audio.master.gain.setValueAtTime(audio.master.gain.value, now);
    audio.master.gain.linearRampToValueAtTime(on ? .12 : 0, now + (on ? .6 : .4));
  }

  async function startAudio() {
    if (!audio) audio = ensureAudio();
    if (!audio) return;
    try {
      await audio.context.resume();
      await Promise.all(audio.tracks.map((track) => track.media.play()));
      audio.started = true;
      rampSound(true);
      renderSound();
    } catch (error) {
      console.error('[explore] 声音启动失败', error);
    }
  }

  function setSound(on) {
    state.sound = on;
    save();
    renderSound();
    if (on) {
      startAudio();
    } else if (audio && audio.started) {
      rampSound(false);
    }
  }

  function saveScroll() {
    try { sessionStorage.setItem(SCROLL, String(window.scrollY)); } catch (error) {}
  }

  function restoreScroll() {
    let y = 0;
    try { y = Number(sessionStorage.getItem(SCROLL) || 0); } catch (error) {}
    if (y > 0) requestAnimationFrame(() => window.scrollTo(0, y));
  }

  el.stage.addEventListener('pointermove', (event) => {
    if (isMobile() && !dragging) return;
    updateBeam(event.clientX, event.clientY);
  });
  el.stage.addEventListener('pointerdown', (event) => {
    updateBeam(event.clientX, event.clientY);
    if (el.drawer.classList.contains('open') && event.target === el.stage) closeDrawer();
    if (isMobile()) {
      dragging = true;
      el.stage.setPointerCapture(event.pointerId);
    }
  });
  el.stage.addEventListener('pointerup', (event) => {
    if (!isMobile() || !dragging) return;
    dragging = false;
    updateBeam(event.clientX, event.clientY);
    const index = nearestPoint();
    if (index >= 0) openPoint(index);
  });
  el.stage.addEventListener('pointercancel', () => { dragging = false; });
  window.addEventListener('resize', updateRange);
  el.drawerClose.addEventListener('click', closeDrawer);
  el.prev.addEventListener('click', () => { if (current > 0) { current -= 1; renderDrawer(); } });
  el.next.addEventListener('click', () => { if (current < chapter.points.length - 1) { current += 1; renderDrawer(); } });
  el.doubtAdd.addEventListener('click', addDoubt);
  el.drawerTopic.addEventListener('click', () => closeDrawer());
  el.doubtsOpen.addEventListener('click', openDoubts);
  el.doubtsClose.addEventListener('click', closeDoubts);
  el.doubtsExport.addEventListener('click', exportDoubts);
  el.sound.addEventListener('click', () => { if (state.sound && (!audio || !audio.started)) setSound(true); else setSound(!state.sound); });
  el.mapSave.addEventListener('click', downloadMap);
  el.restart.addEventListener('click', restartChapter);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (el.doubts.classList.contains('open')) closeDoubts();
    else if (el.drawer.classList.contains('open')) closeDrawer();
  });
  window.addEventListener('pagehide', saveScroll);

  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  try {
    if (sessionStorage.getItem(HINT) === '1') el.hint.classList.add('hide');
    else {
      sessionStorage.setItem(HINT, '1');
      hintTimer = setTimeout(() => el.hint.classList.add('hide'), 3000);
    }
  } catch (error) {
    hintTimer = setTimeout(() => el.hint.classList.add('hide'), 3000);
  }

  renderAll();
  restoreScroll();
  logMissingImages();
  if (!window.AudioContext && !window.webkitAudioContext) {
    el.sound.disabled = true;
    setText(el.sound, '声音不可用');
  }
})();
