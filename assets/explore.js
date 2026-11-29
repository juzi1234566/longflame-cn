(function () {
  const data = window.EXPLORE_DATA;
  const shell = document.getElementById('explore-shell');
  if (!data || !Array.isArray(data.chapters) || !data.chapters.length || !shell) return;

  const STORE = 'explore.v1';
  const SCROLL = 'explore.scroll';
  const HINT = 'explore.hint';
  const chapters = data.chapters;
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
    const empty = { lit: [], read: [], doubts: [], sound: false, chapter: chapters[0].id };
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!saved || typeof saved !== 'object') return empty;
      return {
        lit: Array.isArray(saved.lit) ? saved.lit : [],
        read: Array.isArray(saved.read) ? saved.read : [],
        doubts: Array.isArray(saved.doubts) ? saved.doubts : [],
        sound: saved.sound === true,
        chapter: typeof saved.chapter === 'string' ? saved.chapter : chapters[0].id
      };
    } catch (error) {
      return empty;
    }
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (error) {}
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
    const index = chapterIndex(item);
    return index === 0 || isComplete(chapters[index - 1]);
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
    chapter.points.forEach((point) => {
      const seal = document.createElement('button');
      seal.type = 'button';
      seal.className = 'explore-seal-slot' + (isLit(chapter, point) ? ' filled' : '');
      seal.textContent = isLit(chapter, point) ? point.glyph : '';
      seal.setAttribute('aria-label', isLit(chapter, point) ? point.name + '印记已获得' : point.name + '印记未获得');
      el.seals.appendChild(seal);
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
    el.mapBg.src = chapter.scene;
    setText(el.mapTitle, '让线索回到它们的出处');
    setText(el.mapLine, '四条线索已连成一张风土图。' + chapter.title + '。');
    setText(el.mapDate, new Date().toLocaleDateString('zh-CN') + ' · ' + chapter.title);
    el.mapCards.innerHTML = '';
    chapter.points.forEach((point) => {
      const card = document.createElement('div');
      card.className = 'explore-map-card';
      card.style.setProperty('--point-x', point.x + '%');
      card.style.setProperty('--point-y', point.y + '%');
      const glyph = document.createElement('i');
      glyph.textContent = point.glyph;
      const name = document.createElement('span');
      name.textContent = point.name;
      card.appendChild(glyph);
      card.appendChild(name);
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
    setText(el.sound, on ? '声音：开' : '声音：关');
  }

  function renderDrawer() {
    const point = chapter.points[current];
    if (!point) return;
    setText(el.drawerTitle, chapter.title);
    el.drawerBody.innerHTML = '';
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

  function renderAll() {
    renderSteps();
    renderSeals();
    renderPoints();
    renderChapters();
    renderMap();
    renderDoubts();
    renderSound();
    renderDrawer();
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

  function downloadMap() {
    if (!isComplete(chapter) || !chapter.scene) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1000;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#332A21';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const image = new Image();
    image.onload = () => {
      const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      ctx.globalAlpha = .35;
      ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      ctx.globalAlpha = 1;
      chapter.points.forEach((point) => {
        const x = canvas.width * point.x / 100;
        const y = canvas.height * point.y / 100;
        ctx.fillStyle = '#F2E9D8';
        ctx.fillRect(x - 80, y - 80, 160, 160);
        ctx.strokeStyle = '#C9BCA3';
        ctx.strokeRect(x - 80, y - 80, 160, 160);
        ctx.fillStyle = '#332A21';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 58px "Songti SC", serif';
        ctx.fillText(point.glyph, x, y - 12);
        ctx.font = '24px "PingFang SC", sans-serif';
        ctx.fillText(point.name, x, y + 44);
      });
      ctx.fillStyle = '#F2E9D8';
      ctx.textAlign = 'left';
      ctx.font = '600 52px "Songti SC", serif';
      ctx.fillText('让线索回到它们的出处', 70, 110);
      ctx.fillStyle = '#C9BCA3';
      ctx.font = '24px "PingFang SC", sans-serif';
      ctx.fillText(new Date().toLocaleDateString('zh-CN') + ' · ' + chapter.title, 70, 155);
      canvas.toBlob((blob) => download('太守寻非遗-风土图.png', blob), 'image/png');
    };
    image.src = new URL(chapter.scene, window.location.href).href;
  }

  function exportDoubts() {
    if (!state.doubts.length) return;
    const text = state.doubts.map((doubt) => [doubt.chapterTitle || doubt.chapter, doubt.question, doubt.source].join(' / ')).join('\n');
    download('太守寻非遗-疑点清单.txt', new Blob([text], { type: 'text/plain;charset=utf-8' }));
  }

  function makeAmbient(context, kind) {
    const length = context.sampleRate * 10;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const channel = buffer.getChannelData(0);
    const fade = Math.floor(context.sampleRate * .5);
    for (let i = 0; i < length; i++) {
      const time = i / context.sampleRate;
      const wave = Math.sin(time * 2.31) * .38 + Math.sin(time * 5.17 + 1.4) * .28 + Math.sin(time * 11.3 + .7) * .16;
      if (kind === 'water') channel[i] = wave * (.7 + .3 * Math.sin(time * 1.7));
      else if (kind === 'wind') channel[i] = wave * (.55 + .45 * Math.sin(time * .31));
      else channel[i] = wave * (.55 + .45 * Math.sin(time * 3.7));
    }
    for (let i = 0; i < fade; i++) {
      const tail = length - fade + i;
      channel[tail] = channel[tail] * (1 - i / fade) + channel[i] * (i / fade);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = kind === 'water' ? 'highpass' : kind === 'wind' ? 'lowpass' : 'bandpass';
    filter.frequency.value = kind === 'water' ? 700 : kind === 'wind' ? 420 : 980;
    filter.Q.value = kind === 'fire' ? .7 : .4;
    const gain = context.createGain();
    gain.gain.value = .028;
    source.connect(filter);
    filter.connect(gain);
    return { source: source, gain: gain };
  }

  function ensureAudio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    ['water', 'wind', 'fire'].forEach((kind) => {
      const track = makeAmbient(context, kind);
      track.gain.connect(master);
      track.source.start();
    });
    return { context: context, master: master };
  }

  function setSound(on) {
    state.sound = on;
    save();
    renderSound();
    if (on && !audio) audio = ensureAudio();
    if (!audio) return;
    const now = audio.context.currentTime;
    audio.context.resume();
    audio.master.gain.cancelScheduledValues(now);
    audio.master.gain.setValueAtTime(audio.master.gain.value, now);
    audio.master.gain.linearRampToValueAtTime(on ? .12 : 0, now + .6);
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
  el.sound.addEventListener('click', () => setSound(!state.sound));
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
  if (!window.AudioContext && !window.webkitAudioContext) {
    el.sound.disabled = true;
    setText(el.sound, '声音不可用');
  }
  if (state.sound) setSound(true);
})();
