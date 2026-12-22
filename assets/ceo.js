/* 太守寻非遗 中文站 CEO 版（评审版 B）：手机菜单、滚动淡入、美食地图、门类馆按地区筛选、站内搜索。
   手写文件。没有 JS 时页面照常可读（菜单用 details，清单和分页都是静态的）。
   不联网、不存任何记录：数据都是生成脚本放在页面或同目录 js 里的，只在本机查。 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var framedFigure = function (o) {
    var ratio = o.ratio || 'r11';
    var open = o.href ? '<a class="ph ' + ratio + '" href="' + esc(o.href) + '">' : '<div class="ph ' + ratio + '">';
    var close = o.href ? '</a>' : '</div>';
    var lazy = o.lazy === false ? '' : ' loading="lazy"';
    var cap = o.caption ? '<figcaption>' + o.caption + '</figcaption>' : '';
    return '<figure' + (o.cls ? ' class="' + esc(o.cls) + '"' : '') + '><div class="framed">' + open
      + '<img src="' + esc(o.src) + '" alt="' + esc(o.alt == null ? '' : o.alt) + '" width="' + o.w + '" height="' + o.h + '"' + lazy + '>'
      + close + '</div>' + cap + '</figure>';
  };
  var cardFigure = function (x, eager) {
    if (!x.t || !x.tj) return '<span>暂无配图</span>';
    var attrs = ' decoding="async"' + (eager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"');
    return '<div class="card-media"><picture><source srcset="' + esc(x.t) + '" type="image/webp"><img src="' + esc(x.tj)
      + '" alt="' + esc(x.n) + '" width="800" height="600"' + attrs + '></picture></div>';
  };
  var ARROW = '<span class="arrow">→</span>';
  var numSpan = function (n) { return '<span class="num">' + esc(n) + '</span>'; };
  var batchOf = function (year, batch) { return (year ? numSpan(year) + ' ' : '') + esc(batch); };
  var sectionTitle = function (title, label, raw, id) {
    var t = raw ? title : esc(title);
    var l = label ? '<p class="section-title-label">' + (raw ? label : esc(label)) + '</p>' : '';
    var a = id ? ' id="' + esc(id) + '"' : '';
    return '<div class="section-title">' + l + '<h2' + a + ' class="section-title-text hv"><span class="section-title-word">' + t + '</span><span class="section-title-seal" aria-hidden="true"></span></h2></div>';
  };

  /* ---------- 滚动淡入 ---------- */
  (function () {
    var els = document.querySelectorAll('.rv');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { for (var i = 0; i < els.length; i++) els[i].classList.add('in'); return; }
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    for (var j = 0; j < els.length; j++) io.observe(els[j]);
  })();

  (function () {
    if (!document.querySelector('.hero')) return;
    var root = document.documentElement;
    var done = function () {
      root.classList.add('hero-ink-done');
      try { sessionStorage.setItem('heroInk', '1'); } catch (e) {}
    };
    var seen = false;
    try { seen = sessionStorage.getItem('heroInk') === '1'; } catch (e) {}
    if (seen || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { done(); return; }
    window.setTimeout(done, 2200);
  })();

  (function () {
    var cards = document.querySelectorAll('.home-hub-reveal');
    if (!cards.length) return;
    for (var i = 0; i < cards.length; i++) cards[i].style.transitionDelay = (i * 80) + 'ms';
    if (!('IntersectionObserver' in window)) { for (var j = 0; j < cards.length; j++) cards[j].classList.add('in'); return; }
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    for (var k = 0; k < cards.length; k++) io.observe(cards[k]);
  })();

  /* ---------- 专题页：滚动时标明当前阅读场景 ---------- */
  (function () {
    var nav = document.querySelector('.topic-jump');
    if (!nav || !('IntersectionObserver' in window)) return;
    var links = nav.querySelectorAll('a[data-topic-target]');
    var scenes = [];
    for (var i = 0; i < links.length; i++) {
      var target = document.getElementById(links[i].getAttribute('data-topic-target'));
      if (target) scenes.push({ node: target, link: links[i] });
    }
    if (!scenes.length) return;
    var activate = function (link) {
      for (var j = 0; j < scenes.length; j++) scenes[j].link.removeAttribute('aria-current');
      link.setAttribute('aria-current', 'location');
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) {
        for (var k = 0; k < scenes.length; k++) if (scenes[k].node === entry.target) activate(scenes[k].link);
      }});
    }, { rootMargin: '-24% 0px -63% 0px', threshold: 0 });
    for (var m = 0; m < scenes.length; m++) io.observe(scenes[m].node);
  })();

  /* ---------- 美食地图互动游戏：山河食旅 ---------- */
  (function () {
    var game = $('food-journey'), stops = window.FOOD_JOURNEY;
    if (!game || !stops || !stops.length) return;
    var mapStops = game.querySelectorAll('[data-journey-stop]'), runes = game.querySelectorAll('[data-journey-rune]');
    var place = $('journey-place'), name = $('journey-name'), tone = $('journey-tone'), stamp = $('journey-stamp');
    var day = $('journey-day'), bag = $('journey-bag'), start = $('journey-start'), status = $('journey-status'), feast = $('journey-feast'), ending = $('journey-ending'), travel = $('journey-travel'), events = $('journey-events');
    var resources = { leaf: $('res-leaf'), spring: $('res-spring'), fire: $('res-fire'), craft: $('res-craft') };
    var key = 'longflame-food-journey-v2', state = { current: 0, done: {}, visits: {}, resources: { leaf: 0, spring: 0, fire: 0, craft: 0 }, ending: false }, pattern = [], input = [], phase = 'idle', timers = [];
    try {
      var saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved && typeof saved.current === 'number' && saved.done && saved.visits && saved.resources) state = saved;
    } catch (e) {}
    var save = function () { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {} };
    var clearTimers = function () { while (timers.length) window.clearTimeout(timers.pop()); };
    var current = function () { return stops[Math.min(state.current, stops.length - 1)]; };
    var setRunes = function (disabled) {
      var s = current();
      for (var i = 0; i < runes.length; i++) { runes[i].querySelector('span').textContent = s.runes[i]; runes[i].disabled = !!disabled; runes[i].classList.remove('pulse', 'good', 'wrong'); }
    };
    var eventMarkup = function (s) {
      if (state.visits[s.id] !== undefined) return '<p class="journey-event-done">已完成走访：' + esc(s.events[state.visits[s.id]][0]) + '</p>';
      return s.events.map(function (item, index) { return '<button type="button" data-journey-event="' + index + '"><b>' + esc(item[0]) + '</b><span>' + esc(item[1]) + '</span><i>收下 ' + item[3] + ' 份' + esc(item[2] === 'leaf' ? '茶芽' : item[2] === 'spring' ? '山泉' : '火候') + '</i></button>'; }).join('');
    };
    var render = function () {
      var s = current(), doneCount = Object.keys(state.done).length;
      place.textContent = '第' + (state.current + 1) + '站 · ' + s.province + s.city;
      name.textContent = s.name; tone.textContent = s.tone; stamp.textContent = s.tag; day.textContent = ('0' + (state.current + 1)).slice(-2);
      for (var i = 0; i < mapStops.length; i++) {
        var button = mapStops[i], id = button.getAttribute('data-journey-stop');
        button.classList.toggle('unlocked', i <= state.current); button.classList.toggle('active', i === state.current); button.classList.toggle('done', !!state.done[id]);
        button.setAttribute('aria-current', i === state.current ? 'step' : 'false');
      }
      for (var keyName in resources) resources[keyName].textContent = state.resources[keyName] || 0;
      bag.innerHTML = stops.filter(function (item) { return state.done[item.id]; }).map(function (item) { return '<li>' + esc(item.city) + '</li>'; }).join('');
      feast.disabled = doneCount !== stops.length; ending.hidden = !state.ending;
      events.innerHTML = eventMarkup(s);
      start.disabled = state.ending || !!state.done[s.id] || state.visits[s.id] === undefined;
      start.textContent = state.ending ? '茶席已成' : (state.done[s.id] ? '本地茶笺已收齐' : '前往识香工坊');
      travel.hidden = !state.done[s.id] || state.current >= stops.length - 1 || state.ending;
      phase = 'idle'; input = []; setRunes(true);
      status.textContent = state.ending ? '四张茶笺已备齐。回到地图继续下一条路线吧。' : (state.done[s.id] ? '这一站的茶笺已收入行囊，准备向下一站启程。' : state.visits[s.id] === undefined ? '先选择一种走访方式，准备这一站的茶事。' : '走访完成。前往工坊，复现这一站的茶事节奏。');
    };
    var pulse = function (index, delay) {
      timers.push(window.setTimeout(function () { var rune = runes[index]; rune.classList.add('pulse'); timers.push(window.setTimeout(function () { rune.classList.remove('pulse'); }, 420)); }, delay));
    };
    var begin = function () {
      if (state.ending || state.done[current().id] || state.visits[current().id] === undefined) return;
      clearTimers(); input = []; phase = 'watch'; setRunes(true);
      pattern = [0, 1, 2].sort(function () { return Math.random() - .5; });
      status.textContent = '灯语正在闪现，请记住它的顺序。';
      for (var i = 0; i < pattern.length; i++) pulse(pattern[i], 430 + i * 820);
      timers.push(window.setTimeout(function () { phase = 'play'; setRunes(false); status.textContent = '轮到你了：按刚才的节奏，依次触碰三枚线索。'; }, 430 + pattern.length * 820));
    };
    var complete = function () {
      var s = current(); state.done[s.id] = true; state.resources.craft += 1;
      save(); render();
      status.textContent = state.current < stops.length - 1 ? '茶笺与技艺印记已收入行囊，现在可以启程前往下一站。' : '四张茶笺齐备，现在可以筹办江南茶席。';
    };
    for (var i = 0; i < runes.length; i++) runes[i].addEventListener('click', function () {
      if (phase !== 'play') return;
      var index = +this.getAttribute('data-journey-rune');
      if (index === pattern[input.length]) {
        input.push(index); this.classList.add('good');
        if (input.length === pattern.length) { phase = 'idle'; timers.push(window.setTimeout(complete, 420)); }
      } else {
        this.classList.add('wrong'); input = []; status.textContent = '灯语散开了，再听一遍它的节奏。';
        phase = 'idle'; timers.push(window.setTimeout(function () { setRunes(true); }, 420));
      }
    });
    for (var j = 0; j < mapStops.length; j++) mapStops[j].addEventListener('click', function () {
      var index = stops.map(function (item) { return item.id; }).indexOf(this.getAttribute('data-journey-stop'));
      if (index >= 0 && index <= state.current) { clearTimers(); state.current = index; save(); render(); }
    });
    events.addEventListener('click', function (event) {
      var target = event.target.closest('[data-journey-event]'); if (!target || state.visits[current().id] !== undefined) return;
      var choice = +target.getAttribute('data-journey-event'), item = current().events[choice];
      state.visits[current().id] = choice; state.resources[item[2]] += item[3]; save(); render();
      status.textContent = '走访已完成。你收下了旅途素材，可以进入识香工坊。';
    });
    start.addEventListener('click', begin);
    travel.addEventListener('click', function () { if (state.done[current().id] && state.current < stops.length - 1) { state.current += 1; save(); render(); } });
    $('journey-reset').addEventListener('click', function () { clearTimers(); state = { current: 0, done: {}, visits: {}, resources: { leaf: 0, spring: 0, fire: 0, craft: 0 }, ending: false }; save(); render(); });
    feast.addEventListener('click', function () { if (!feast.disabled) { state.ending = true; save(); render(); ending.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
    render();
  })();

  /* ---------- 栏目菜单：按 Esc 或点别处收起 ---------- */
  (function () {
    var m = document.querySelector('.nav-drawer');
    if (!m) return;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); }
    });
    document.addEventListener('click', function (e) { if (m.open && !m.contains(e.target)) m.open = false; });
  })();

  /* ---------- 美食地图：全国方位图谱与多维档案交互 ---------- */
  (function () {
    var box = $('tiles'), panel = $('panel');
    if (!box || !panel || !window.FOOD) return;
    var PROVS = window.FOOD.provs;
    var PROV_FOOD = window.PROV_FOOD || [];
    var PROV_ABBR = window.PROV_ABBR || {};
    var MACRO_REGIONS = window.MACRO_REGIONS || [];
    var FOOD_ROUTES = window.FOOD_ROUTES || [];
    var tiles = [].slice.call(document.querySelectorAll('.tile, .tile-x'));
    var grid = [].slice.call(box.querySelectorAll('.tile'));
    var regionAtlas = $('region-atlas');
    var hoverBar = $('map-hover-bar');
    var kpiButtons = [].slice.call(document.querySelectorAll('.atlas-kpi'));
    var viewButtons = [].slice.call(document.querySelectorAll('[data-view]'));
    var seasonButtons = [].slice.call(document.querySelectorAll('[data-season]'));
    var macroButtons = [].slice.call(document.querySelectorAll('[data-macro]'));
    var chips = [].slice.call(document.querySelectorAll('.chip'));
    var search = $('food-q'), clearSearch = $('food-search-clear'), searchStatus = $('food-search-status');
    var region = $('food-region'), category = $('food-category'), seasonSelect = $('food-season'), batch = $('food-batch'), resetFilters = $('food-filter-reset');
    var favoritesToggle = $('favorites-toggle'), favoritesCount = $('favorites-count');
    var detailDialog = $('food-dialog'), detailBody = $('food-dialog-body'), detailClose = $('food-dialog-close');
    var favoritesDialog = $('favorites-dialog'), favoritesBody = $('favorites-dialog-body'), favoritesClose = $('favorites-dialog-close');
    var compareDialog = $('compare-dialog'), compareBody = $('compare-dialog-body'), compareClose = $('compare-dialog-close');
    var compareBar = $('compare-bar'), compareBarItems = $('compare-bar-items'), compareBarOpen = $('compare-bar-open'), compareBarClear = $('compare-bar-clear');
    var todayBox = $('food-today'), randomBox = $('food-random'), randomButton = $('food-random-button');
    var routeSelect = $('route-provinces'), routeCount = $('route-count'), routeButton = $('route-generate'), routeClear = $('route-clear'), routeResult = $('route-result');
    var routeRightActions = $('route-right-actions'), routeFocusMap = $('route-focus-map'), routeCopy = $('route-copy'), routeToast = $('route-toast');
    var routePresetButtons = [].slice.call(document.querySelectorAll('[data-route-preset]'));
    var routeChosen = [], activeRoutePreset = null, routeMarks = {};
    var levelFilter = 'all', flavor = '', season = '', macro = '', query = '', selectedRegion = '', selectedCategory = '', selectedBatch = '';
    var current = null, activeCity = '', viewMode = 'tiles', panelExpanded = false, currentDialogId = null;
    var favoriteKey = 'taishou-food-favorites-v1', favorites = {}, compared = [], byId = {}, byNum = {}, allItems = [], provItemsByProv = {}, provShortByFull = {};
    var FLAVOR_COLORS = { '茶饮': '#5B6E52', '酿造': '#8E5238', '面点小吃': '#B58B4B', '菜肴宴席': '#A8442A', '地方风味': '#6C6255' };

    Object.keys(PROVS).forEach(function (prov) {
      provShortByFull[prov] = PROVS[prov].s || prov;
      (PROVS[prov].items || []).forEach(function (item) {
        item.isProv = 0;
        item.lv = item.lv || '国家级名录';
        byId[String(item.id)] = item;
        allItems.push(item);
        if (item.num) {
          if (!byNum[item.num]) byNum[item.num] = [];
          byNum[item.num].push(item);
        }
      });
    });
    PROV_FOOD.forEach(function (item) {
      item.isProv = 1;
      byId[String(item.id)] = item;
      allItems.push(item);
      if (!provItemsByProv[item.p0]) provItemsByProv[item.p0] = [];
      provItemsByProv[item.p0].push(item);
    });
    var macroMap = {};
    MACRO_REGIONS.forEach(function (mr) {
      mr.provs.forEach(function (p) { macroMap[p] = mr.id; });
    });

    try { favorites = JSON.parse(window.localStorage.getItem(favoriteKey) || '{}') || {}; } catch (e) { favorites = {}; }
    var saveFavorites = function () { try { window.localStorage.setItem(favoriteKey, JSON.stringify(favorites)); } catch (e) {} };
    var isFavorite = function (id) { return !!favorites[String(id)]; };
    var copyText = function (text, done, fail) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fail);
      } else { fail(); }
    };
    var matchesItem = function (x, ignoreMacro) {
      var text = ((x.n || '') + ' ' + (x.r || '') + ' ' + (x.ct || '') + ' ' + (x.f || '') + ' ' + (x.se || '') + ' ' + (x.c || '') + ' ' + (x.lv || '')).toLowerCase();
      if (levelFilter === 'national' && x.isProv) return false;
      if (levelFilter === 'provincial' && !x.isProv) return false;
      if (levelFilter === 'featured' && !x.sp) return false;
      if (flavor && x.f !== flavor) return false;
      if (season && x.se !== season) return false;
      if (!ignoreMacro && macro && macroMap[x.p0] !== macro) return false;
      if (query && text.indexOf(query) < 0) return false;
      if (selectedRegion && x.p0 !== selectedRegion) return false;
      if (selectedCategory && x.c !== selectedCategory) return false;
      if (selectedBatch && x.b !== selectedBatch) return false;
      return true;
    };
    var combinedItemsOf = function (prov, ignoreMacro) {
      var nat = (PROVS[prov] && PROVS[prov].items) ? PROVS[prov].items : [];
      var prv = provItemsByProv[prov] || [];
      return nat.concat(prv).filter(function (x) { return matchesItem(x, ignoreMacro); });
    };
    var filteredCatalog = function () {
      return allItems.filter(function (x) { return matchesItem(x, false); });
    };
    var tileAlpha = function (n) {
      if (!n) return .03;
      return Math.min(Math.max(.03 + .018 * n, .04), .26);
    };
    var updateHoverBar = function (prov) {
      if (!hoverBar) return;
      if (!prov) { hoverBar.innerHTML = '<span>移动鼠标悬停方块速览，或直接点击任意省份。</span>'; return; }
      var short = provShortByFull[prov] || prov;
      var list = combinedItemsOf(prov, true);
      var natN = list.filter(function (x) { return !x.isProv; }).length;
      var prvN = list.filter(function (x) { return x.isProv; }).length;
      var spN = list.filter(function (x) { return !!x.sp; }).length;
      var bits = [];
      if (natN) bits.push('国家级 ' + natN + ' 项');
      if (prvN) bits.push('省级/地方增补 ' + prvN + ' 项');
      if (spN) bits.push('含 ' + spN + ' 项专题');
      hoverBar.innerHTML = '<b>' + esc(prov) + '</b><span class="hv-sep">·</span><span>' + (bits.length ? esc(bits.join(' / ')) : '当前筛选下 0 项') + '</span>' + (list.length ? '<i class="hv-sample">' + esc(list[0].n.replace(/（.*）/, '')) + '</i>' : '');
      void short;
    };
    var paintTiles = function () {
      tiles.forEach(function (t) {
        var prov = t.dataset.prov;
        var list = combinedItemsOf(prov, true);
        var natN = list.filter(function (x) { return !x.isProv; }).length;
        var prvN = list.filter(function (x) { return x.isProv; }).length;
        var totalN = list.length;
        var hasSp = list.some(function (x) { return !!x.sp; });
        var num = t.querySelector('.num');
        if (num) num.textContent = totalN ? totalN : '';
        if (t.classList.contains('tile')) {
          var alpha = tileAlpha(totalN);
          t.dataset.count = natN;
          t.style.setProperty('--a', alpha.toFixed(3));
          t.classList.toggle('empty', !totalN);
          t.classList.toggle('deep', alpha > .16);
          t.classList.toggle('prov-only', natN === 0 && prvN > 0);
          t.classList.toggle('is-featured', hasSp);
          t.classList.toggle('is-dimmed', !!(macro && macroMap[prov] !== macro));
          var stepNo = routeMarks[prov];
          var oldStep = t.querySelector('.tile-step');
          if (stepNo) {
            t.classList.add('in-route');
            if (!oldStep) { oldStep = document.createElement('i'); oldStep.className = 'tile-step'; oldStep.setAttribute('aria-hidden', 'true'); t.appendChild(oldStep); }
            oldStep.textContent = stepNo;
          } else {
            t.classList.remove('in-route');
            if (oldStep) oldStep.parentNode.removeChild(oldStep);
          }
          t.setAttribute('aria-label', t.dataset.short + (totalN ? '，收录 ' + totalN + ' 条' + (prvN ? '（含省级增补）' : '') : '，当前筛选无匹配'));
        }
      });
      if (hoverBar) updateHoverBar(current);
    };
    var paintRegions = function () {
      if (!regionAtlas) return;
      regionAtlas.innerHTML = MACRO_REGIONS.map(function (mr) {
        var rItems = [];
        var pills = mr.provs.map(function (prov) {
          var list = combinedItemsOf(prov, true);
          rItems = rItems.concat(list);
          var short = provShortByFull[prov] || prov;
          var hasSp = list.some(function (x) { return !!x.sp; });
          var active = prov === current ? ' is-current' : '';
          var dim = !list.length ? ' is-zero' : '';
          var spCls = hasSp ? ' has-sp' : '';
          return '<button type="button" class="reg-prov' + active + dim + spCls + '" data-reg-prov="' + esc(prov) + '">' + esc(short) + '<span class="num">' + list.length + '</span></button>';
        }).join('');
        var flvCounts = {};
        rItems.forEach(function (x) { flvCounts[x.f] = (flvCounts[x.f] || 0) + 1; });
        var bar = Object.keys(flvCounts).sort(function (a, b) { return flvCounts[b] - flvCounts[a]; }).map(function (fk) {
          var pct = rItems.length ? Math.round((flvCounts[fk] / rItems.length) * 100) : 0;
          return '<span style="width:' + Math.max(pct, 6) + '%;background:' + (FLAVOR_COLORS[fk] || '#8B5E3C') + '" title="' + esc(fk + ' ' + flvCounts[fk] + ' 项') + '"></span>';
        }).join('');
        var isFocus = macro === mr.id ? ' is-focus' : (macro ? ' is-muted' : '');
        return '<article class="reg-card' + isFocus + '">' +
          '<header><div><h3>' + esc(mr.name) + '</h3><p>' + esc(mr.desc) + '</p></div><b class="num">' + rItems.length + '</b></header>' +
          '<div class="reg-bar" aria-hidden="true">' + (bar || '<span style="width:100%;background:#E5DCC8"></span>') + '</div>' +
          '<div class="reg-provs">' + pills + '</div></article>';
      }).join('');
    };
    var panelCardMarkup = function (x, i) {
      var photo;
      if (x.p) {
        if (x.isProv) {
          photo = '<div class="card-media"><img src="' + esc(x.p) + '" alt="' + esc(x.n) + '" width="480" height="360"' + (i < 2 ? ' loading="eager"' : ' loading="lazy"') + '></div>';
        } else {
          photo = cardFigure(x, i < 2);
        }
      } else if (x.g) {
        photo = framedFigure({ src: x.g[0], alt: x.g[1], w: 240, h: 180, ratio: 'r43' });
      } else {
        photo = '<div class="prov-stamp-card"><span class="prov-stamp-seal">' + esc(PROV_ABBR[x.p0] || '非') + '</span><b>' + esc(x.lv) + '</b><small>' + esc(x.ct || x.r) + '</small></div>';
      }
      var isCompared = compared.indexOf(String(x.id)) >= 0;
      var lvBadge = x.isProv ? '<span class="badge-lvl is-prov">' + esc(x.lv) + '</span>' : '<span class="badge-lvl">国家级 ' + esc(x.num || '') + '</span>';
      var spBadge = x.sp ? '<span class="badge-sp">专题已点亮</span>' : '';
      var srcLink = x.u ? '<a class="src" href="' + esc(x.u) + '" target="_blank" rel="noopener">官方资料 ' + ARROW + '</a>' : (x.sp ? '<a class="src is-sp" href="' + esc(x.sp.href) + '">' + esc(x.sp.label) + ' ' + ARROW + '</a>' : '<span class="src-muted">' + esc(x.sl || '公开名录资料') + '</span>');
      return '<li class="card' + (x.sp ? ' is-featured-card' : '') + '">' + photo +
        '<div class="card-body"><div class="card-meta-tags">' + lvBadge + spBadge + '</div>' +
        '<p class="map-food-type">' + esc(x.f) + ' · ' + esc(x.se || '四季') + '</p>' +
        '<h3>' + esc(x.n) + '</h3>' +
        '<p class="r">' + esc(x.ct || x.r) + '</p>' +
        '<div class="card-actions"><p class="map-card-actions">' +
        '<button type="button" class="food-detail" data-food-id="' + esc(x.id) + '">看档案</button>' +
        '<button type="button" class="food-favorite" data-food-id="' + esc(x.id) + '" aria-pressed="' + (isFavorite(x.id) ? 'true' : 'false') + '">' + (isFavorite(x.id) ? '已收藏' : '收藏') + '</button>' +
        '<button type="button" class="food-compare" data-food-id="' + esc(x.id) + '" aria-pressed="' + (isCompared ? 'true' : 'false') + '">' + (isCompared ? '已选' : '对比') + '</button>' +
        '</p>' + srcLink + '</div></div></li>';
    };
    var paintPanel = function () {
      if (!current) { panel.innerHTML = '<p class="panel-hint">点一个方块，看这个省份的非遗美食。</p>'; return; }
      var rawList = combinedItemsOf(current, true);
      var short = provShortByFull[current] || current;
      var abbr = PROV_ABBR[current] || short.charAt(0);
      var natCount = rawList.filter(function (x) { return !x.isProv; }).length;
      var prvCount = rawList.filter(function (x) { return x.isProv; }).length;
      var group = document.querySelector('.ms-group[data-prov="' + current + '"]');
      var groupHref = group && natCount ? '#' + group.id : (prvCount ? '#prov-list' : '');
      var provUrl = (window.PROV_LINKS && window.PROV_LINKS[current]) ? window.PROV_LINKS[current] : '';
      var provLink = provUrl ? '<a class="panel-prov-link" href="' + esc(provUrl) + '">进入' + esc(short) + '省域非遗档案 ' + ARROW + '</a>' : '';
      var cityCounts = {};
      rawList.forEach(function (x) { var c = x.ct || '省级申报'; cityCounts[c] = (cityCounts[c] || 0) + 1; });
      var cities = Object.keys(cityCounts);
      if (activeCity && !cityCounts[activeCity]) activeCity = '';
      var list = activeCity ? rawList.filter(function (x) { return (x.ct || '省级申报') === activeCity; }) : rawList;
      var subStat = [];
      if (natCount) subStat.push('国家级 ' + numSpan(natCount) + ' 项');
      if (prvCount) subStat.push('省级/地方增补 ' + numSpan(prvCount) + ' 项');
      var head = '<div class="panel-head">' +
        '<div class="panel-head-main"><span class="panel-seal" aria-hidden="true">' + esc(abbr) + '</span>' +
        '<div><p class="panel-eyebrow">省域美食志 · ' + esc(short) + '</p><h2 class="hv">' + esc(current) + '</h2>' +
        '<p class="panel-substat">' + (subStat.length ? subStat.join(' · ') : '当前筛选下 0 项') + '</p></div></div>' +
        '<div class="panel-head-tools">' +
        '<button type="button" class="panel-copy-btn" data-copy-prov="' + esc(short) + '">复制本省链接</button>' +
        (groupHref ? '<a href="' + esc(groupHref) + '">看完整清单 ↓</a>' : '') +
        '</div></div>';
      if (!rawList.length) {
        panel.innerHTML = head + '<p class="panel-empty">当前筛选条件在该省暂无匹配项目，可切换“四季全部”“全部风味”或点击上方总览条恢复全量。</p>' + provLink;
        return;
      }
      var flvMap = {};
      rawList.forEach(function (x) { flvMap[x.f] = (flvMap[x.f] || 0) + 1; });
      var flvKeys = Object.keys(flvMap).sort(function (a, b) { return flvMap[b] - flvMap[a]; });
      var flavorBar = '<div class="panel-flavor-wrap"><div class="panel-flavor-bar" role="group" aria-label="本省风味分布">' +
        flvKeys.map(function (fk) {
          var pct = Math.round((flvMap[fk] / rawList.length) * 100);
          return '<button type="button" data-panel-flavor="' + esc(fk) + '" style="width:' + Math.max(pct, 8) + '%;background:' + (FLAVOR_COLORS[fk] || '#8B5E3C') + '" title="筛看 ' + esc(fk) + '"></button>';
        }).join('') + '</div><p class="panel-flavor-legend">' +
        flvKeys.map(function (fk) { return '<button type="button" data-panel-flavor="' + esc(fk) + '"><i style="background:' + (FLAVOR_COLORS[fk] || '#8B5E3C') + '"></i>' + esc(fk) + ' ' + flvMap[fk] + '</button>'; }).join('') +
        '</p></div>';
      var cityBar = cities.length > 1
        ? '<div class="panel-cities" role="group" aria-label="按市县或申报单位筛选">' +
          '<button type="button" class="city-chip" data-city="" aria-pressed="' + (!activeCity ? 'true' : 'false') + '">全部落点 ' + rawList.length + '</button>' +
          cities.slice(0, 10).map(function (ct) {
            var shortCt = ct.length > 8 ? ct.slice(0, 8) + '…' : ct;
            return '<button type="button" class="city-chip" data-city="' + esc(ct) + '" aria-pressed="' + (activeCity === ct ? 'true' : 'false') + '" title="' + esc(ct) + '">' + esc(shortCt) + ' ' + cityCounts[ct] + '</button>';
          }).join('') + '</div>'
        : '';
      var showLimit = panelExpanded ? list.length : 4;
      var picks = list.slice(0, showLimit);
      var moreHtml = '';
      if (list.length > 4) {
        moreHtml += '<button type="button" class="panel-expand-btn" id="panel-expand-toggle">' + (panelExpanded ? '收起为前 4 项 ↑' : '就地展开全部 ' + list.length + ' 项 ↓') + '</button>';
      }
      if (groupHref && list.length > picks.length) {
        moreHtml += '<a class="panel-more" href="' + esc(groupHref) + '">本省还有 ' + numSpan(list.length - picks.length) + ' 项，查看完整清单 ' + ARROW + '</a>';
      } else if (groupHref) {
        moreHtml += '<a class="panel-more" href="' + esc(groupHref) + '">前往下方完整清单 ' + ARROW + '</a>';
      }
      panel.innerHTML = head + flavorBar + cityBar +
        '<ul class="map-food-cards">' + picks.map(panelCardMarkup).join('') + '</ul>' +
        '<div class="panel-footer-links">' + moreHtml + provLink + '</div>';
    };
    var select = function (prov, fromHash) {
      if (current !== prov) { activeCity = ''; panelExpanded = false; }
      current = prov;
      tiles.forEach(function (t) { t.setAttribute('aria-pressed', t.dataset.prov === prov ? 'true' : 'false'); });
      paintRegions();
      paintPanel();
      updateHoverBar(prov);
      if (!fromHash && prov && window.history && history.replaceState) {
        try { history.replaceState(null, '', '#' + encodeURIComponent(provShortByFull[prov] || prov)); } catch (e) {}
      }
    };
    var paintList = function () {
      var resultTotal = 0;
      [].forEach.call(document.querySelectorAll('.ms-group'), function (g) {
        var n = 0;
        [].forEach.call(g.querySelectorAll('.ms-card'), function (c) {
          var id = c.dataset.foodId;
          var item = byId[String(id)];
          var show = item ? matchesItem(item, false) : true;
          c.hidden = !show; if (show) { n++; resultTotal++; }
        });
        g.hidden = !n;
        var cnt = g.querySelector('.ms-n'); if (cnt) cnt.textContent = n;
      });
      var provSec = $('prov-list');
      if (provSec) {
        var pn = 0;
        [].forEach.call(provSec.querySelectorAll('.ms-prov-card'), function (c) {
          var item = byId[String(c.dataset.foodId)];
          var show = item ? matchesItem(item, false) : true;
          c.hidden = !show; if (show) { pn++; resultTotal++; }
        });
        provSec.hidden = !pn;
        var pCnt = provSec.querySelector('.ms-n'); if (pCnt) pCnt.textContent = pn;
      }
      [].forEach.call(document.querySelectorAll('.ms-index li'), function (li) {
        var a = li.querySelector('a'), href = a && a.getAttribute('href');
        var g = href && document.querySelector(href);
        li.hidden = !!(g && g.hidden);
        var s = li.querySelector('small'), c = g && g.querySelector('.ms-n');
        if (s && c) s.textContent = c.textContent;
      });
      if (searchStatus) {
        var parts = [];
        if (levelFilter === 'national') parts.push('国家级名录');
        if (levelFilter === 'provincial') parts.push('省级/地方增补');
        if (levelFilter === 'featured') parts.push('朱砂点亮专题');
        if (macro) {
          var mObj = MACRO_REGIONS.filter(function (m) { return m.id === macro; })[0];
          if (mObj) parts.push(mObj.name);
        }
        if (query) parts.push('“' + (search ? search.value.trim() : query) + '”');
        if (flavor) parts.push(flavor);
        if (season) parts.push(season);
        if (selectedRegion) parts.push(selectedRegion);
        if (selectedCategory) parts.push(selectedCategory);
        if (selectedBatch) parts.push(selectedBatch);
        searchStatus.hidden = !parts.length;
        searchStatus.textContent = parts.length ? '筛选 “' + parts.join(' · ') + '”：共找到 ' + resultTotal + ' 项' : '';
      }
    };
    var syncFilterControls = function () {
      kpiButtons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.level === levelFilter ? 'true' : 'false'); });
      viewButtons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === viewMode ? 'true' : 'false'); });
      seasonButtons.forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.season || '') === season ? 'true' : 'false'); });
      macroButtons.forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.macro || '') === macro ? 'true' : 'false'); });
      chips.forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.flavor || '') === flavor ? 'true' : 'false'); });
      if (seasonSelect) seasonSelect.value = season;
      if (viewMode === 'regions') {
        box.hidden = true;
        if (regionAtlas) regionAtlas.hidden = false;
      } else {
        box.hidden = false;
        if (regionAtlas) regionAtlas.hidden = true;
      }
    };
    var syncFavoriteButtons = function () {
      [].forEach.call(document.querySelectorAll('.food-favorite[data-food-id]'), function (button) {
        var active = isFavorite(button.dataset.foodId);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
        button.textContent = active ? '已收藏' : '收藏';
      });
      if (favoritesCount) favoritesCount.textContent = Object.keys(favorites).length;
    };
    var syncCompareBar = function () {
      if (!compareBar || !compareBarItems || !compareBarOpen) return;
      if (!compared.length) { compareBar.hidden = true; return; }
      compareBar.hidden = false;
      compareBarItems.innerHTML = compared.map(function (id) {
        var item = byId[id];
        if (!item) return '';
        return '<span class="cb-pill"><b>' + esc(item.n.replace(/（.*）/, '')) + '</b><button type="button" data-cb-remove="' + esc(id) + '" aria-label="移除对比">×</button></span>';
      }).join('') + (compared.length === 1 ? '<em class="cb-hint">再选 1 项即可并排对比</em>' : '');
      compareBarOpen.disabled = compared.length < 2;
    };
    var syncCompareButtons = function () {
      [].forEach.call(document.querySelectorAll('.food-compare[data-food-id]'), function (button) {
        var active = compared.indexOf(String(button.dataset.foodId)) >= 0;
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
        button.textContent = active ? '已选' : '对比';
      });
      syncCompareBar();
    };
    var refresh = function () {
      var anyFilter = !!(query || flavor || season || macro || levelFilter !== 'all' || selectedRegion || selectedCategory || selectedBatch);
      if (resetFilters) resetFilters.hidden = !anyFilter;
      syncFilterControls();
      paintTiles();
      paintRegions();
      paintPanel();
      paintList();
      syncFavoriteButtons();
      syncCompareButtons();
    };
    var toggleFavorite = function (id) {
      id = String(id);
      if (isFavorite(id)) delete favorites[id]; else favorites[id] = 1;
      saveFavorites(); syncFavoriteButtons(); paintPanel();
      if (favoritesDialog && favoritesDialog.open) renderFavorites();
    };
    var imageFor = function (x) {
      if (x.p) return framedFigure({ src: x.p, alt: x.n, w: 480, h: 360, ratio: 'r43', caption: x.pn ? esc(x.pn) : '' });
      if (x.g) return framedFigure({ src: x.g[0], alt: x.g[1], w: 480, h: 360, ratio: 'r43', caption: esc(x.g[2]) });
      return '<div class="food-dialog-seal-card"><span class="prov-stamp-seal">' + esc(PROV_ABBR[x.p0] || '非') + '</span><b>' + esc(x.lv) + '</b><small>' + esc(x.ct || x.r) + '</small></div>';
    };
    var showDetails = function (id) {
      var x = byId[String(id)];
      if (!x || !detailDialog || !detailBody) return;
      currentDialogId = String(id);
      var navList = filteredCatalog();
      var pos = navList.indexOf(x);
      var prevItem = pos > 0 ? navList[pos - 1] : null;
      var nextItem = (pos >= 0 && pos < navList.length - 1) ? navList[pos + 1] : null;
      var badges = '<div class="food-dialog-badges">' +
        '<span class="fd-badge' + (x.isProv ? ' is-prov' : '') + '">' + esc(x.lv) + (x.num ? ' · ' + esc(x.num) : '') + '</span>' +
        '<span class="fd-badge">' + esc(x.f) + '</span>' +
        '<span class="fd-badge">' + esc(x.se || '四季') + '</span>' +
        '<span class="fd-badge">' + esc(provShortByFull[x.p0] || x.p0) + ' · ' + esc(x.ct || x.r) + '</span></div>';
      var spBanner = x.sp
        ? '<div class="food-dialog-featured"><span>朱砂点亮专题</span><a href="' + esc(x.sp.href) + '">' + esc(x.sp.label) + ' ' + ARROW + '</a>' +
          (x.ex ? '<a class="fd-sub-link" href="' + esc(x.ex) + '">体验风土探索 ' + ARROW + '</a>' : '') + '</div>'
        : '';
      var terroirHtml = x.nt
        ? '<div class="food-dialog-terroir">' +
          '<section><h4>水土风物</h4><p>' + esc(x.nt[0]) + '</p></section>' +
          '<section><h4>历史渊源</h4><p>' + esc(x.nt[1]) + '</p></section>' +
          '<section><h4>核心技艺</h4><p>' + esc(x.nt[2]) + '</p></section></div>'
        : (x.w ? '<div class="food-dialog-why"><h4>名录收录依据</h4><p>' + esc(x.w) + '；属 ' + esc(x.c) + '，可按地区与批次对照下方同源谱系。</p></div>' : '');
      var siblings = (!x.isProv && x.num && byNum[x.num] && byNum[x.num].length > 1)
        ? byNum[x.num].filter(function (o) { return o.id !== x.id; })
        : [];
      var genealogyHtml = siblings.length
        ? '<div class="food-dialog-genealogy"><h4>同编号全国谱系（' + esc(x.num) + ' · 共 ' + (siblings.length + 1) + ' 处）</h4><div class="genealogy-chips">' +
          siblings.slice(0, 12).map(function (o) {
            return '<button type="button" class="genealogy-chip" data-dialog-jump="' + esc(o.id) + '">' + esc(provShortByFull[o.p0] || o.p0) + ' · ' + esc(o.ct || o.r) + '</button>';
          }).join('') + '</div></div>'
        : '';
      var srcAct = x.u
        ? '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">查看中国非遗网官方资料 ' + ARROW + '</a>'
        : '<span class="fd-source-tag">出处：' + esc(x.sl || '公开名录资料') + '</span>';
      var isCompared = compared.indexOf(String(x.id)) >= 0;
      var pagerHtml = '<div class="food-dialog-nav">' +
        '<button type="button" data-dialog-jump="' + (prevItem ? esc(prevItem.id) : '') + '"' + (prevItem ? '' : ' disabled') + '>← 上一项</button>' +
        '<span class="num">' + (pos >= 0 ? (pos + 1) + ' / ' + navList.length : '档案阅读') + '</span>' +
        '<button type="button" data-dialog-jump="' + (nextItem ? esc(nextItem.id) : '') + '"' + (nextItem ? '' : ' disabled') + '>下一项 →</button></div>';
      detailBody.innerHTML = sectionTitle(esc(x.n), esc(x.lv) + ' · ' + esc(x.f), true, 'food-dialog-title') +
        badges + spBanner +
        '<div class="food-dialog-grid">' + imageFor(x) +
        '<div><dl class="food-dialog-info">' +
        '<div><dt>所在地区</dt><dd>' + esc(x.p0) + ' · ' + esc(x.r) + '</dd></div>' +
        '<div><dt>名录门类</dt><dd>' + esc(x.c) + '</dd></div>' +
        '<div><dt>入选批次</dt><dd>' + esc(x.b) + (x.y ? ' · ' + esc(x.y) + '年' : '') + '</dd></div>' +
        '<div><dt>项目属性</dt><dd>' + (x.isProv ? esc(x.lv) : (x.e ? '扩展项目' : '新增项目')) + '</dd></div>' +
        '</dl>' +
        '<div class="food-dialog-actions">' +
        '<button type="button" class="food-favorite" data-food-id="' + esc(x.id) + '" aria-pressed="' + (isFavorite(x.id) ? 'true' : 'false') + '">' + (isFavorite(x.id) ? '已收藏' : '收藏') + '</button>' +
        '<button type="button" class="food-compare" data-food-id="' + esc(x.id) + '" aria-pressed="' + (isCompared ? 'true' : 'false') + '">' + (isCompared ? '已选对比' : '加入对比') + '</button>' +
        '<button type="button" id="fd-copy-link">复制档案链接</button>' + srcAct +
        '</div><p class="fd-toast" id="fd-toast" aria-live="polite"></p></div></div>' +
        terroirHtml + genealogyHtml + pagerHtml;
      if (!detailDialog.open) {
        if (typeof detailDialog.showModal === 'function') detailDialog.showModal(); else detailDialog.setAttribute('open', 'open');
      }
      var copyBtn = $('fd-copy-link');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        var url = window.location.href.split('#')[0] + '#item-' + encodeURIComponent(x.id);
        copyText(url, function () { var t = $('fd-toast'); if (t) t.textContent = '已复制本项档案链接，可直接发送分享'; }, function () { var t = $('fd-toast'); if (t) t.textContent = '链接：' + url; });
      });
      syncFavoriteButtons();
      syncCompareButtons();
    };
    var brief = function (x) { return '<h3>' + esc(x.n) + '</h3><p>' + esc(x.p0) + ' · ' + esc(x.f) + ' · ' + esc(x.se || '四季') + '</p>'; };
    var showQuick = function (boxEl, x, lead) {
      if (!boxEl || !x) return;
      boxEl.innerHTML = '<p class="quick-lead">' + esc(lead) + '</p>' + brief(x) + '<button type="button" class="food-detail" data-food-id="' + esc(x.id) + '">展开深度档案 ' + ARROW + '</button>';
    };
    var showCompare = function () {
      if (compared.length < 2 || !compareBody) return;
      var picks = compared.map(function (id) { return byId[id]; }).filter(Boolean);
      var rows = [
        ['名录级别', function (x) { return x.lv + (x.num ? ' · ' + x.num : ''); }],
        ['所在地区', function (x) { return x.p0 + ' · ' + (x.ct || x.r); }],
        ['风味谱系', function (x) { return x.f; }],
        ['时令节律', function (x) { return x.se || '四季'; }],
        ['官方门类', function (x) { return x.c; }],
        ['入选批次', function (x) { return x.b + (x.y ? '（' + x.y + '年）' : ''); }],
        ['水土风物', function (x) { return x.nt ? x.nt[0] : (x.w || '详见官方名录资料'); }],
        ['核心技艺', function (x) { return x.nt ? x.nt[2] : '待补录专题档案'; }]
      ];
      compareBody.innerHTML = sectionTitle('两项美食档案并排对比', '同维度比照', false, 'compare-dialog-title') +
        '<div class="compare-table"><div class="compare-head"><span></span>' + picks.map(function (x) {
          var th = x.p ? '<img class="cmp-thumb" src="' + esc(x.p) + '" alt="" width="120" height="90">' : '<span class="cmp-seal">' + esc(PROV_ABBR[x.p0] || '非') + '</span>';
          return '<div class="cmp-col-head">' + th + '<strong>' + esc(x.n) + '</strong></div>';
        }).join('') + '</div>' +
        rows.map(function (row) {
          return '<div><b>' + row[0] + '</b>' + picks.map(function (x) { return '<span>' + esc(row[1](x)) + '</span>'; }).join('') + '</div>';
        }).join('') + '</div>';
      if (typeof compareDialog.showModal === 'function') compareDialog.showModal(); else compareDialog.setAttribute('open', 'open');
    };
    var toggleCompare = function (id) {
      id = String(id); var pos = compared.indexOf(id);
      if (pos >= 0) { compared.splice(pos, 1); syncCompareButtons(); paintPanel(); return; }
      if (compared.length >= 2) { compared.shift(); }
      compared.push(id); syncCompareButtons(); paintPanel();
      if (compared.length === 2) showCompare();
    };
    var renderFavorites = function () {
      if (!favoritesBody) return;
      var picks = allItems.filter(function (x) { return isFavorite(x.id); });
      favoritesBody.innerHTML = sectionTitle('我的收藏', '浏览器本地保存', false, 'favorites-dialog-title') +
        (picks.length ? '<ul class="favorites-list">' + picks.map(function (x) { return '<li><div><h3>' + esc(x.n) + '</h3><p>' + esc(x.lv) + ' · ' + esc(x.p0) + ' · ' + esc(x.f) + '</p></div><div><button type="button" class="food-detail" data-food-id="' + esc(x.id) + '">档案</button><button type="button" class="food-favorite" data-food-id="' + esc(x.id) + '" aria-pressed="true">已收藏</button></div></li>'; }).join('') + '</ul>' : '<p class="favorites-empty">还没有收藏。看到感兴趣的项目，点“收藏”就会保存在这台设备上。</p>');
      syncFavoriteButtons();
    };
    var syncRouteUI = function () {
      if (routeSelect) [].forEach.call(routeSelect.querySelectorAll('[data-route-prov]'), function (x) {
        x.setAttribute('aria-pressed', routeChosen.indexOf(x.dataset.routeProv) >= 0 ? 'true' : 'false');
      });
      if (routeCount) routeCount.textContent = routeChosen.length;
      routePresetButtons.forEach(function (b) { b.setAttribute('aria-pressed', activeRoutePreset && activeRoutePreset.id === b.dataset.routePreset ? 'true' : 'false'); });
    };
    var buildRouteOutput = function (presetObj) {
      var chosen = routeChosen.slice();
      if (chosen.length < 2 || chosen.length > 4) {
        if (routeResult) routeResult.innerHTML = '<p>请选择 2—4 个地区。</p>';
        if (routeRightActions) routeRightActions.hidden = true;
        routeMarks = {}; paintTiles(); return;
      }
      routeMarks = {};
      chosen.forEach(function (p, i) { routeMarks[p] = i + 1; });
      paintTiles();
      var names = chosen.map(function (p) { return provShortByFull[p] || p; });
      var picks = [];
      if (presetObj && presetObj.picks && presetObj.picks.length) {
        picks = presetObj.picks.map(function (id) { return byId[String(id)]; }).filter(Boolean);
      } else {
        picks = chosen.map(function (p) {
          var pool = combinedItemsOf(p, true);
          return pool.filter(function (x) { return !!x.nt; })[0] || pool[0];
        }).filter(Boolean);
      }
      var title = presetObj ? presetObj.title + ' · ' + names.join(' → ') : names.join(' → ') + ' 漫游线';
      var desc = presetObj ? '<p class="route-desc">' + esc(presetObj.desc) + '</p>' : '';
      routeResult.innerHTML = '<p class="route-title">' + esc(title) + '</p>' + desc +
        '<ol class="route-stops">' + picks.map(function (x, i) {
          var thumb = x.p ? '<img src="' + esc(x.p) + '" alt="" width="64" height="48">' : '<span class="rs-seal">' + esc(PROV_ABBR[x.p0] || '非') + '</span>';
          return '<li><span class="rs-no num">0' + (i + 1) + '</span>' + thumb + '<div><button type="button" class="food-detail" data-food-id="' + esc(x.id) + '">' + esc(x.n) + '</button><small>' + esc(provShortByFull[x.p0] || x.p0) + ' · ' + esc(x.ct || x.r) + '</small></div></li>';
        }).join('') + '</ol>';
      if (routeRightActions) routeRightActions.hidden = false;
      routeResult.dataset.copyText = '【太守寻非遗 · ' + title + '】\n' + picks.map(function (x, i) { return (i + 1) + '. ' + (provShortByFull[x.p0] || x.p0) + '｜' + x.n + '（' + x.lv + '）'; }).join('\n');
    };

    tiles.forEach(function (t) {
      t.addEventListener('click', function () { select(t.dataset.prov); });
      t.addEventListener('mouseenter', function () { updateHoverBar(t.dataset.prov); });
      t.addEventListener('focus', function () { updateHoverBar(t.dataset.prov); });
      t.addEventListener('mouseleave', function () { updateHoverBar(current); });
    });
    kpiButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        levelFilter = b.dataset.level || 'all';
        if (levelFilter === 'provincial' && current && !(provItemsByProv[current] && provItemsByProv[current].length)) select('黑龙江省');
        if (levelFilter === 'featured' && current && !combinedItemsOf(current, true).some(function (x) { return !!x.sp; })) select('黑龙江省');
        refresh();
      });
    });
    viewButtons.forEach(function (b) {
      b.addEventListener('click', function () { viewMode = b.dataset.view || 'tiles'; syncFilterControls(); });
    });
    seasonButtons.forEach(function (b) {
      b.addEventListener('click', function () { season = b.dataset.season || ''; refresh(); });
    });
    macroButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        macro = b.dataset.macro || '';
        if (macro) {
          var mr = MACRO_REGIONS.filter(function (m) { return m.id === macro; })[0];
          if (mr && mr.provs.indexOf(current) < 0) { current = mr.provs[0]; activeCity = ''; panelExpanded = false; }
        }
        refresh();
      });
    });
    chips.forEach(function (c) {
      c.addEventListener('click', function () { flavor = c.dataset.flavor || ''; refresh(); });
    });
    if (search) {
      var updateSearch = function () { query = search.value.trim().toLowerCase(); if (clearSearch) clearSearch.hidden = !query; refresh(); };
      search.addEventListener('input', updateSearch);
      if (search.form) search.form.addEventListener('submit', function (e) { e.preventDefault(); updateSearch(); });
      if (clearSearch) clearSearch.addEventListener('click', function () { search.value = ''; updateSearch(); search.focus(); });
    }
    [region, category, seasonSelect, batch].forEach(function (filter) {
      if (filter) filter.addEventListener('change', function () {
        selectedRegion = region ? region.value : '';
        selectedCategory = category ? category.value : '';
        season = seasonSelect ? seasonSelect.value : '';
        selectedBatch = batch ? batch.value : '';
        refresh();
      });
    });
    if (resetFilters) resetFilters.addEventListener('click', function () {
      levelFilter = 'all'; flavor = ''; season = ''; macro = ''; query = ''; selectedRegion = ''; selectedCategory = ''; selectedBatch = ''; activeCity = '';
      if (search) search.value = ''; if (region) region.value = ''; if (category) category.value = ''; if (seasonSelect) seasonSelect.value = ''; if (batch) batch.value = '';
      if (clearSearch) clearSearch.hidden = true;
      refresh();
    });
    if (favoritesToggle) favoritesToggle.addEventListener('click', function () { renderFavorites(); if (favoritesDialog && typeof favoritesDialog.showModal === 'function') favoritesDialog.showModal(); else if (favoritesDialog) favoritesDialog.setAttribute('open', 'open'); });
    if (detailClose) detailClose.addEventListener('click', function () { detailDialog.close ? detailDialog.close() : detailDialog.removeAttribute('open'); });
    if (favoritesClose) favoritesClose.addEventListener('click', function () { favoritesDialog.close ? favoritesDialog.close() : favoritesDialog.removeAttribute('open'); });
    if (compareClose) compareClose.addEventListener('click', function () { compareDialog.close ? compareDialog.close() : compareDialog.removeAttribute('open'); });
    if (compareBarOpen) compareBarOpen.addEventListener('click', showCompare);
    if (compareBarClear) compareBarClear.addEventListener('click', function () { compared = []; syncCompareButtons(); paintPanel(); });
    if (randomButton) randomButton.addEventListener('click', function () { showQuick(randomBox, allItems[Math.floor(Math.random() * allItems.length)], '一口打开陌生的风土。'); });
    if (todayBox && allItems.length) {
      var now = new Date(), day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
      var rich = allItems.filter(function (x) { return !!x.nt; });
      var pool = rich.length ? rich : allItems;
      showQuick(todayBox, pool[Math.abs(day) % pool.length], '每天一项深度风土档案，今日由此出发。');
    }
    if (routeSelect) [].forEach.call(routeSelect.querySelectorAll('[data-route-prov]'), function (button) {
      button.addEventListener('click', function () {
        activeRoutePreset = null;
        var prov = button.dataset.routeProv, at = routeChosen.indexOf(prov);
        if (at >= 0) routeChosen.splice(at, 1); else if (routeChosen.length < 4) routeChosen.push(prov); else { if (routeResult) routeResult.innerHTML = '<p>最多选择 4 个地区。</p>'; return; }
        syncRouteUI();
      });
    });
    routePresetButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        var rt = FOOD_ROUTES.filter(function (o) { return o.id === b.dataset.routePreset; })[0];
        if (!rt) return;
        activeRoutePreset = rt;
        routeChosen = rt.provs.slice();
        syncRouteUI();
        buildRouteOutput(rt);
      });
    });
    if (routeButton) routeButton.addEventListener('click', function () { buildRouteOutput(activeRoutePreset); });
    if (routeClear) routeClear.addEventListener('click', function () {
      activeRoutePreset = null; routeChosen = []; routeMarks = {};
      syncRouteUI(); paintTiles();
      if (routeResult) routeResult.innerHTML = '<p>先点击上方主题路线，或在左侧点选 2—4 个地区。</p>';
      if (routeRightActions) routeRightActions.hidden = true;
    });
    if (routeFocusMap) routeFocusMap.addEventListener('click', function () {
      viewMode = 'tiles'; syncFilterControls();
      if (routeChosen.length) select(routeChosen[0]);
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    if (routeCopy) routeCopy.addEventListener('click', function () {
      var txt = (routeResult && routeResult.dataset.copyText) || '';
      if (!txt) return;
      copyText(txt, function () { if (routeToast) { routeToast.textContent = '已复制路线文案'; setTimeout(function () { routeToast.textContent = ''; }, 3000); } }, function () { if (routeToast) routeToast.textContent = '请选中文字手动复制'; });
    });
    [].forEach.call(document.querySelectorAll('[data-story-flavor]'), function (button) {
      button.addEventListener('click', function () {
        flavor = button.dataset.storyFlavor; refresh(); box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var regBtn = target.closest('[data-reg-prov]');
      if (regBtn) { select(regBtn.dataset.regProv); panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
      var cityBtn = target.closest('[data-city]');
      if (cityBtn) { activeCity = cityBtn.dataset.city || ''; panelExpanded = false; paintPanel(); return; }
      var flvBtn = target.closest('[data-panel-flavor]');
      if (flvBtn) { flavor = (flavor === flvBtn.dataset.panelFlavor) ? '' : flvBtn.dataset.panelFlavor; refresh(); return; }
      if (target.closest('#panel-expand-toggle')) { panelExpanded = !panelExpanded; paintPanel(); return; }
      var copyProvBtn = target.closest('[data-copy-prov]');
      if (copyProvBtn) {
        var u = window.location.href.split('#')[0] + '#' + encodeURIComponent(copyProvBtn.dataset.copyProv);
        copyText(u, function () { copyProvBtn.textContent = '已复制链接'; setTimeout(function () { copyProvBtn.textContent = '复制本省链接'; }, 2400); }, function () { copyProvBtn.textContent = '请复制地址栏'; });
        return;
      }
      var jumpBtn = target.closest('[data-dialog-jump]');
      if (jumpBtn && jumpBtn.dataset.dialogJump) { showDetails(jumpBtn.dataset.dialogJump); return; }
      var cbRemove = target.closest('[data-cb-remove]');
      if (cbRemove) { toggleCompare(cbRemove.dataset.cbRemove); return; }
      var foodBtn = target.closest('[data-food-id]');
      if (!foodBtn) return;
      if (foodBtn.classList.contains('food-detail')) { showDetails(foodBtn.dataset.foodId); }
      if (foodBtn.classList.contains('food-favorite')) { toggleFavorite(foodBtn.dataset.foodId); }
      if (foodBtn.classList.contains('food-compare')) { toggleCompare(foodBtn.dataset.foodId); }
    });
    box.addEventListener('keydown', function (e) {
      var d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      var t = e.target.closest && e.target.closest('.tile');
      if (!d || !t) return;
      var r = +t.dataset.r, c = +t.dataset.c, best = null, bestScore = 1e9;
      grid.forEach(function (o) {
        var dr = +o.dataset.r - r, dc = +o.dataset.c - c;
        var along = d[0] ? dr * d[0] : dc * d[1], across = Math.abs(d[0] ? dc : dr);
        if (along <= 0) return;
        var score = along + across * 2.5;
        if (score < bestScore) { bestScore = score; best = o; }
      });
      if (best) { e.preventDefault(); best.focus(); }
    });
    var fromHash = function () {
      var h = '';
      try { h = decodeURIComponent(window.location.hash.replace(/^#/, '')); } catch (e) { return; }
      if (!h) return;
      if (h.indexOf('item-') === 0) {
        var id = h.slice(5);
        if (byId[id]) { select(byId[id].p0, true); showDetails(id); }
        return;
      }
      for (var k in PROVS) if (k === h || PROVS[k].s === h) { select(k, true); return; }
    };
    window.addEventListener('hashchange', fromHash);
    fromHash();
    if (!current && panel.dataset.default && PROVS[panel.dataset.default]) select(panel.dataset.default, true);
    refresh();
  })();

  /* ---------- 门类馆：按地区、关键词、排序浏览项目档案库 ---------- */
  (function () {
    var sel = $('arch-prov'), list = $('arch-list'), query = $('arch-q'), sort = $('arch-sort');
    if (!sel || !list) return;
    var hall = sel.dataset.hall, pager = $('arch-pager'), result = $('arch-result'), range = $('arch-range');
    var original = list.innerHTML, loading = false;
    var load = function (done) {
      if (window.YJ && window.YJ[hall]) return done();
      if (loading) return; loading = true;
      var s = document.createElement('script');
      s.src = 'd' + hall + '.js';
      s.onload = function () { loading = false; done(); };
      s.onerror = function () { loading = false; result.hidden = false; result.textContent = '数据没有载入，请刷新后再试。'; };
      document.head.appendChild(s);
    };
    var card = function (p, entries) {
      var places = [], seen = {};
      entries.forEach(function (e) { if (!seen[e[2]]) { seen[e[2]] = true; places.push(e[2]); } });
      var placeText = places.slice(0, 3).join(' · ') + (places.length > 3 ? ' 等 ' + places.length + ' 地' : '');
      var subHtml = entries.map(function (e) {
        return '<li>' + (e[0] !== p.t ? '<b>' + esc(e[0]) + '</b>' : '') + '<span class="r">' + esc(e[1]) + '</span><span class="m">' + batchOf(e[3], e[4]) + ' · ' + (e[5] ? '扩展项目' : '新增项目') + '</span>' +
          '<a class="src" href="' + esc(e[6]) + '" target="_blank" rel="noopener" aria-label="' + esc(e[0] + '（' + e[1] + '）在中国非物质文化遗产网的页面') + '">官方页 ' + ARROW + '</a></li>';
      }).join('');
      var fig = p.g
        ? framedFigure({ src: '../' + p.g[0], alt: p.t + ' ' + p.g[1], w: 480, h: 480, cls: 'pj-fig' })
        : '<div class="pj-empty" aria-hidden="true"><span>' + esc(p.n) + '</span></div>';
      return '<li class="pj"><article class="pj-card">' + fig + '<div class="pj-b"><div class="pj-top"><span class="pj-num">' + esc(p.n) + '</span><span class="pj-count">' + numSpan(entries.length) + ' 项子项目</span></div><h3>' + esc(p.t) + '</h3><p class="pj-places">' + esc(placeText) + '</p><details class="pj-detail"><summary>展开档案明细<span>' + numSpan(entries.length) + ' 条</span></summary><ul class="pj-subs">' + subHtml + '</ul></details></div></article></li>';
    };
    var reset = function () {
      list.innerHTML = original; result.hidden = true; result.innerHTML = '';
      if (pager) pager.hidden = false; if (range) range.hidden = false;
    };
    var render = function () {
      var prov = sel.value, q = (query ? query.value : '').trim().toLowerCase(), order = sort ? sort.value : '';
      if (!prov && !q && !order) {
        reset();
        return;
      }
      if (!window.YJ || !window.YJ[hall]) return;
      var subs = 0;
      var rows = window.YJ[hall].filter(function (p) {
        var text = (p.t + ' ' + p.e.map(function (e) { return e[0] + ' ' + e[1] + ' ' + e[2]; }).join(' ')).toLowerCase();
        return (!prov || p.e.some(function (e) { return e[2] === prov; })) && (!q || text.indexOf(q) !== -1);
      });
      if (order === 'entries') rows.sort(function (a, b) { return b.e.length - a.e.length || a.t.localeCompare(b.t, 'zh-Hans-CN'); });
      if (order === 'name') rows.sort(function (a, b) { return a.t.localeCompare(b.t, 'zh-Hans-CN'); });
      var html = rows.map(function (p) {
        var es = prov ? p.e.filter(function (e) { return e[2] === prov; }) : p.e;
        subs += es.length;
        return card(p, es);
      }).join('');
      list.innerHTML = html || '<li class="arch-empty">未找到匹配的项目，请换一个关键词或地区。</li>';
      result.hidden = false;
      result.innerHTML = (prov ? esc(prov) + ' · ' : '') + '找到 ' + numSpan(rows.length) + ' 项、' + numSpan(subs) + ' 子项目<button type="button" id="arch-clear">清除筛选</button>';
      $('arch-clear').addEventListener('click', function () { sel.value = ''; if (query) query.value = ''; if (sort) sort.value = ''; reset(); if (query) query.focus(); });
      if (pager) pager.hidden = true; if (range) range.hidden = true;
    };
    var requestRender = function () { load(render); };
    sel.addEventListener('change', requestRender);
    if (sort) sort.addEventListener('change', requestRender);
    if (query) query.addEventListener('input', requestRender);
    var quickBtns = [].slice.call(document.querySelectorAll('[data-hall-prov]'));
    var syncQuick = function () {
      quickBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.hallProv === sel.value ? 'true' : 'false'); });
    };
    quickBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        sel.value = (sel.value === b.dataset.hallProv) ? '' : b.dataset.hallProv;
        syncQuick();
        requestRender();
      });
    });
    sel.addEventListener('change', syncQuick);
    if (sel.value || (query && query.value) || (sort && sort.value)) requestRender();
  })();

  /* ---------- 通用明细全部展开 / 收起 ---------- */
  (function () {
    [].forEach.call(document.querySelectorAll('[data-expand-scope]'), function (btn) {
      var expanded = false;
      btn.addEventListener('click', function () {
        var scope = document.querySelector(btn.dataset.expandScope);
        if (!scope) return;
        expanded = !expanded;
        [].forEach.call(scope.querySelectorAll('details.pj-detail'), function (d) {
          if (!d.closest('li') || !d.closest('li').hidden) d.open = expanded;
        });
        btn.textContent = expanded ? '收起全部明细' : '全部展开明细';
      });
    });
  })();

  /* ---------- 全站统一搜索中枢（6 大分组 + 分类过滤） ---------- */
  (function () {
    var input = $('q'), out = $('search-out'), tabs = $('search-tabs');
    if (!input || !out || !window.CN_SEARCH) return;
    var DATA = window.CN_SEARCH, GROUPS = ['节目', '传承人', '省域档案', '非遗美食', '门类馆', '名录项目'], MAX = 60, activeGroup = '';
    var q0 = '';
    window.location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i < 0 || kv.slice(0, i) !== 'q') return;
      try { q0 = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); } catch (e) {}
    });
    var norm = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); };
    var mark = function (text, q) {
      var t = String(text || ''), i = q ? t.toLowerCase().indexOf(q) : -1;
      if (i < 0) return esc(t);
      return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length));
    };
    var run = function () {
      var raw = input.value.trim(), q = norm(raw);
      if (!q) { out.innerHTML = ''; if (tabs) tabs.hidden = true; return; }
      var hits = DATA.filter(function (x) { return norm(x.t).indexOf(q) >= 0 || norm(x.s).indexOf(q) >= 0 || norm(x.m).indexOf(q) >= 0 || norm(x.no).indexOf(q) >= 0; });
      if (!hits.length) {
        if (tabs) tabs.hidden = true;
        out.innerHTML = '<p class="empty">没有找到“' + esc(raw) + '”，可以试试点击上方热门检索词，或前往<a href="meishi.html">美食地图</a>与<a href="province.html">省域非遗</a>浏览。</p>';
        return;
      }
      var counts = {};
      GROUPS.forEach(function (g) { counts[g] = hits.filter(function (x) { return x.k === g; }).length; });
      if (activeGroup && !counts[activeGroup]) activeGroup = '';
      if (tabs) {
        tabs.hidden = false;
        tabs.innerHTML = '<button type="button" class="search-tab" data-sg="" aria-pressed="' + (!activeGroup ? 'true' : 'false') + '">全部 <span class="num">' + hits.length + '</span></button>' +
          GROUPS.filter(function (g) { return counts[g] > 0; }).map(function (g) {
            return '<button type="button" class="search-tab" data-sg="' + esc(g) + '" aria-pressed="' + (activeGroup === g ? 'true' : 'false') + '">' + esc(g) + ' <span class="num">' + counts[g] + '</span></button>';
          }).join('');
      }
      var low = raw.toLowerCase();
      var showGroups = activeGroup ? [activeGroup] : GROUPS;
      out.innerHTML = showGroups.map(function (g) {
        var list = hits.filter(function (x) { return x.k === g; });
        if (!list.length) return '';
        return sectionTitle(esc(g) + '<small class="num">' + list.length + ' 条</small>', '', true) +
          list.slice(0, MAX).map(function (x) {
            return '<a class="rrow" href="' + esc(x.h) + '"><span class="num">' + esc(x.no) + '</span><span class="t">' + mark(x.t, low) + '</span><span class="m">' + mark(x.m, low) + '</span></a>';
          }).join('') + (list.length > MAX ? '<p class="more-n">只列出前 ' + MAX + ' 条，再多打几个字可以缩小范围。</p>' : '');
      }).join('');
    };
    if (tabs) tabs.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-sg]');
      if (!b) return;
      activeGroup = b.dataset.sg || '';
      run();
    });
    [].forEach.call(document.querySelectorAll('[data-hot-q]'), function (b) {
      b.addEventListener('click', function () {
        input.value = b.dataset.hotQ || '';
        activeGroup = '';
        run();
        input.focus();
      });
    });
    if (q0) input.value = q0;
    input.addEventListener('input', function () { activeGroup = ''; run(); });
    if (input.form) input.form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
  })();

  (function () {
    var btn = document.querySelector('[data-random-hall]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var links = [].slice.call(document.querySelectorAll('.yj-card'));
      if (!links.length) return;
      window.location.href = links[Math.floor(Math.random() * links.length)].getAttribute('href');
    });
  })();

  /* ---------- 十大雅集：雅集拾笺 ---------- */
  (function () {
    var root = $('yaji-draw'), data = window.YAJI_DRAW_CARDS;
    if (!root || !data || !data.length) return;
    var box = $('yaji-draw-cards'), result = $('yaji-draw-result'), refresh = $('yaji-draw-refresh'), count = $('yaji-draw-count'), seals = $('yaji-quest-seals'), questCopy = $('yaji-quest-copy');
    var store = 'longflame-yaji-collection-v2', seen = [], round = 0, route = [], target = null, opened = false;
    try { seen = JSON.parse(window.localStorage.getItem(store) || window.localStorage.getItem('longflame-yaji-collection-v1') || '[]'); } catch (e) { seen = []; }
    if (!Array.isArray(seen)) seen = [];
    var save = function () { try { window.localStorage.setItem(store, JSON.stringify(seen)); } catch (e) {} };
    var paintCount = function () { if (count) count.textContent = seen.length; };
    var shuffle = function (arr) {
      var copy = arr.slice();
      for (var i = copy.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp; }
      return copy;
    };
    var cardFace = function (item, index) {
      return '<button type="button" class="yaji-draw-card" data-yaji-card="' + esc(item.id) + '" aria-label="翻开第 ' + (index + 1) + ' 张雅集笺">'
        + '<span class="yaji-draw-card-inner"><span class="yaji-draw-card-back"><i>雅</i><b>拾笺</b><em>' + (index + 1) + '</em></span>'
        + '<span class="yaji-draw-card-front"><img src="' + esc(item.cover) + '" alt="" width="800" height="600"><i>' + esc(item.cat) + '</i><b>' + esc(item.name) + '</b></span></span></button>';
    };
    var paintQuest = function () {
      if (seals) [].forEach.call(seals.querySelectorAll('li'), function (el, i) { var item = route[i]; el.className = item ? 'is-got' : (i === round ? 'is-now' : ''); el.textContent = item ? item.seal : (i + 1); });
      if (questCopy) questCopy.textContent = round >= 3 ? '三方印齐，卷轴已展开。' : '第 ' + (round + 1) + ' 枚印记，正等待你辨认。';
    };
    var beginRound = function () {
      if (round >= 3) { finish(); return; }
      var pool = data.filter(function (x) { return route.indexOf(x) < 0; });
      target = shuffle(pool.length ? pool : data)[0];
      var others = shuffle(data.filter(function (x) { return x.id !== target.id; })).slice(0, 2);
      var choices = shuffle([target].concat(others)); opened = false;
      box.innerHTML = choices.map(cardFace).join('');
      result.innerHTML = '<p class="label">寻印提示 · 第 ' + (round + 1) + ' 枚</p><h3 class="hv">' + esc(target.cue) + '</h3><p>翻开一张笺，看看它是否与此刻的线索相合。</p>';
      [].forEach.call(box.querySelectorAll('[data-yaji-card]'), function (button) { button.addEventListener('click', function () { reveal(button.dataset.yajiCard, button); }); });
    };
    var reveal = function (id, button) {
      if (opened) return;
      var item = data.filter(function (x) { return String(x.id) === String(id); })[0];
      if (!item) return;
      opened = true; button.classList.add('is-open');
      [].forEach.call(box.querySelectorAll('[data-yaji-card]'), function (x) { if (x !== button) x.classList.add('is-rest'); x.disabled = true; });
      if (item.id !== target.id) {
        result.innerHTML = '<p class="label">印纹未合</p><h3 class="hv">' + esc(item.name) + '</h3><p class="yaji-draw-kind">' + esc(item.cat) + '</p><p>这张笺通向另一间馆。提示仍在眼前，换一组笺，再循着它寻找。</p><div class="yaji-draw-actions"><button type="button" data-yaji-try>循线再寻</button><a href="' + esc(item.href) + '">先去看看</a></div>';
        result.querySelector('[data-yaji-try]').addEventListener('click', beginRound); return;
      }
      var fresh = seen.indexOf(item.id) < 0;
      if (fresh) { seen.push(item.id); save(); paintCount(); }
      route.push(item); round += 1; paintQuest();
      result.innerHTML = '<p class="label">印纹相合 · 得「' + esc(item.seal) + '」印</p><h3 class="hv">' + esc(item.name) + '</h3><p class="yaji-draw-kind">' + esc(item.cat) + ' · ' + numSpan(item.count) + ' 项 / ' + numSpan(item.subitems) + ' 子项</p><p>从“' + esc((item.examples || []).join('、')) + '”等项目，进入这间门类馆的档案脉络。</p><div class="yaji-draw-actions"><button type="button" data-yaji-next>' + (round >= 3 ? '展开雅集卷' : '寻下一枚印') + '</button><a href="' + esc(item.href) + '">走入此馆</a></div>';
      result.querySelector('[data-yaji-next]').addEventListener('click', beginRound);
    };
    var finish = function () {
      box.innerHTML = '<div class="yaji-scroll-unfold"><p class="label">巡游完成</p><h3 class="hv">三印成卷</h3><ol>' + route.map(function (item) { return '<li><i>' + esc(item.seal) + '</i><span>' + esc(item.name) + '</span></li>'; }).join('') + '</ol></div>';
      result.innerHTML = '<p class="label">本次雅集卷</p><h3 class="hv">三门手艺，三种抵达</h3><p>印记已收入本次巡游。你可以把它们当作阅读路线，也可以重启，再走向另一组门类。</p><div class="yaji-draw-actions"><button type="button" data-yaji-again>再巡一卷</button><a href="yaji.html#c-' + esc(route[0].id) + '">回看第一馆</a></div>';
      result.querySelector('[data-yaji-again]').addEventListener('click', reset);
    };
    var reset = function () { round = 0; route = []; target = null; paintQuest(); beginRound(); };
    if (refresh) refresh.addEventListener('click', reset);
    paintCount(); reset();
  })();

  /* ---------- 首页：34 省满格迷你美食地图 ---------- */
  (function () {
    var box = $('home-food');
    if (!box || !window.HOME_FOOD) return;
    var data = window.HOME_FOOD;
    var shot = box.querySelector('.food-shot');
    var name = $('home-food-name'), num = $('home-food-num'), link = $('home-food-link'), lv = $('home-food-lv');
    var btns = [].slice.call(document.querySelectorAll('.mini-tiles button[data-prov]'));
    var show = function (prov) {
      var d = data[prov];
      if (!d) return;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-prov') === prov)); });
      shot.innerHTML = d.photo
        ? '<img id="home-food-img" src="' + esc(d.photo) + '" alt="' + esc(d.s + ' · ' + d.name) + '" width="480" height="480">'
        : '<div class="food-empty-seal"><span>' + esc(d.abbr || d.s.charAt(0)) + '</span><small>' + esc(d.lv || '非遗名录') + '</small></div>';
      if (lv) lv.textContent = d.lv || '名录档案';
      name.textContent = d.s + ' · ' + d.name;
      var total = (d.n || 0) + (d.pn || 0);
      num.textContent = '编号 ' + (d.num || '—') + ' · 合计 ' + total + ' 项' + (d.n === 0 && d.pn > 0 ? '（省级/地方增补）' : '');
      link.href = 'meishi.html#' + encodeURIComponent(d.h || d.s);
      link.innerHTML = '在美食地图打开' + esc(d.s) + ' ' + ARROW;
    };
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-prov')); }); });
    show('浙江省');
  })();

  /* ---------- 首页：《太守行纪》双集展台切换 ---------- */
  (function () {
    var stage = $('home-ep-stage'), eps = window.HOME_EPS;
    if (!stage || !eps || !eps.length) return;
    var tabs = [].slice.call(stage.querySelectorAll('[data-home-ep]'));
    var fig = $('home-ep-fig'), imgEl = $('home-ep-img'), stEl = $('home-ep-status'), hallEl = $('home-ep-hall');
    var titleEl = $('home-ep-title'), subEl = $('home-ep-sub'), introEl = $('home-ep-intro'), sigsEl = $('home-ep-sigs'), linkEl = $('home-ep-link');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = +b.getAttribute('data-home-ep'), e = eps[idx];
        if (!e) return;
        tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (fig) fig.href = e.href;
        if (imgEl) { imgEl.src = e.img; imgEl.alt = e.alt; }
        if (stEl) stEl.textContent = e.status;
        if (hallEl) { hallEl.textContent = e.hall + ' · ' + e.cat; hallEl.href = e.hallHref; }
        if (titleEl) titleEl.textContent = e.title;
        if (subEl) subEl.textContent = e.season + ' · 第 ' + e.no + ' 集 · ' + e.region + ' · ' + e.list;
        if (introEl) introEl.textContent = e.intro;
        if (sigsEl) sigsEl.innerHTML = (e.signals || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
        if (linkEl) linkEl.href = e.href;
      });
    });
  })();

  /* ---------- 省域总览：地理区带 × 搜索 × 排序 ---------- */
  (function () {
    var tools = $('prov-hub-tools'), grid = $('province-grid');
    if (!tools || !grid) return;
    var macroBtns = [].slice.call(tools.querySelectorAll('[data-ph-macro]'));
    var qInput = $('prov-hub-q'), sortSel = $('prov-hub-sort'), status = $('prov-hub-status');
    var items = [].slice.call(grid.querySelectorAll('li[data-macro]'));
    var curMacro = '';
    var apply = function () {
      var q = (qInput ? qInput.value : '').trim().toLowerCase();
      var sortBy = sortSel ? sortSel.value : 'geo';
      var ordered = items.slice().sort(function (a, b) {
        if (sortBy === 'count') return (+b.dataset.count - +a.dataset.count) || (+a.dataset.idx - +b.dataset.idx);
        return (+a.dataset.idx - +b.dataset.idx);
      });
      var shown = 0;
      ordered.forEach(function (el) {
        var ok = (!curMacro || el.dataset.macro === curMacro) && (!q || (el.dataset.name || '').toLowerCase().indexOf(q) >= 0);
        el.hidden = !ok;
        if (ok) shown++;
        grid.appendChild(el);
      });
      macroBtns.forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.phMacro || '') === curMacro ? 'true' : 'false'); });
      if (status) status.textContent = '当前显示 ' + shown + ' / 34 个省级行政区' + (sortBy === 'count' ? '（按国家级项目数降序）' : '');
    };
    macroBtns.forEach(function (b) {
      b.addEventListener('click', function () { curMacro = b.dataset.phMacro || ''; apply(); });
    });
    if (qInput) qInput.addEventListener('input', apply);
    if (sortSel) sortSel.addEventListener('change', apply);
  })();

  /* ---------- 非遗好物：四方向交互切换与提纲复制 ---------- */
  (function () {
    var modes = window.HAOWU_MODES, panel = $('hw-detail');
    if (!modes || !panel) return;
    var cards = [].slice.call(document.querySelectorAll('[data-hw-idx]'));
    var tEl = $('hw-d-title'), dEl = $('hw-d-desc'), aEl = $('hw-d-aud'), fEl = $('hw-d-flow'), cEl = $('hw-d-check');
    var mailEl = $('hw-d-mail'), copyBtn = $('hw-d-copy'), toastEl = $('hw-d-toast');
    var cur = modes[0];
    var renderMode = function (idx) {
      var m = modes[idx];
      if (!m) return;
      cur = m;
      cards.forEach(function (c) {
        var on = +c.dataset.hwIdx === idx;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (tEl) tEl.textContent = m.title;
      if (dEl) dEl.textContent = m.desc;
      if (aEl) aEl.textContent = m.audience;
      if (fEl) fEl.textContent = m.flow;
      if (cEl) cEl.textContent = m.check;
      if (mailEl) mailEl.href = 'mailto:hello@longflame.com?subject=' + encodeURIComponent('非遗好物合作 - ' + m.title);
    };
    cards.forEach(function (c) {
      c.addEventListener('click', function () { renderMode(+c.dataset.hwIdx); });
    });
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var txt = '【太守寻非遗 · ' + cur.title + '合作提纲】\n适用对象：' + cur.audience + '\n合作流程：' + cur.flow + '\n核验要求：' + cur.check + '\n联系邮箱：hello@longflame.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          if (toastEl) { toastEl.textContent = '已复制本方向合作提纲'; setTimeout(function () { toastEl.textContent = ''; }, 3000); }
        }, function () {
          if (toastEl) toastEl.textContent = '请通过“生成本方向合作邮件”联系';
        });
      }
    });
  })();

  /* ---------- 美食地图：返回大地图按钮滚动显隐 ---------- */
  (function () {
    var backBtn = document.querySelector('.map-back'), mapBand = $('food-map');
    if (!backBtn || !mapBand) return;
    var check = function () {
      var rect = mapBand.getBoundingClientRect();
      backBtn.classList.toggle('is-visible', rect.bottom < window.innerHeight * 0.65);
    };
    window.addEventListener('scroll', check, { passive: true });
    check();
  })();

  /* ---------- 关于页 / 通用一键复制文本 ---------- */
  (function () {
    [].forEach.call(document.querySelectorAll('[data-copy-text]'), function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.dataset.copyText || '';
        var toast = $('about-copy-toast');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(function () {
            if (toast) { toast.textContent = '已复制：' + val; setTimeout(function () { toast.textContent = ''; }, 3000); }
          }, function () { if (toast) toast.textContent = val; });
        }
      });
    });
  })();

  /* ---------- 创作者空间：投稿邮件草稿实时预览与一键复制 ---------- */
  (function () {
    var forms = document.querySelectorAll('form[data-cw-form]');
    if (!forms.length) return;
    var val = function (f, name) {
      var el = f.querySelector('[name="' + name + '"]');
      if (!el) return '';
      if (el.type === 'radio') {
        var checked = f.querySelector('[name="' + name + '"]:checked');
        return checked ? checked.value : '';
      }
      return (el.value || '').trim();
    };
    var buildText = function (f) {
      var kind = f.dataset.cwForm === 'call' ? '主题征集投稿' : '自主投稿';
      var lines = ['【太守寻非遗 · ' + kind + '】'];
      if (f.dataset.cwForm === 'call') {
        lines.push('期数 / 主题：' + (val(f, 'issue') || '未填'));
        lines.push('作品名称：' + (val(f, 'title') || '未填'));
      } else {
        lines.push('关联非遗项目：' + (val(f, 'project') || '未填'));
        lines.push('内容属性：' + (val(f, 'attr') || '未选'));
        lines.push('创作者署名：' + (val(f, 'author') || '未填'));
      }
      lines.push('作品链接或说明：' + (val(f, 'link') || '未填'));
      lines.push('联系方式：' + (val(f, 'contact') || '未填'));
      var auth = f.querySelector('[name="auth"]');
      var mark = f.querySelector('[name="mark"]');
      lines.push('授权与史实确认：' + (auth && auth.checked ? '已确认' : '待勾选'));
      if (mark) lines.push('生成内容标注确认：' + (mark.checked ? '已确认' : '待勾选'));
      return { subject: '太守寻非遗 ' + kind + ' - ' + (val(f, 'title') || val(f, 'project') || '作品投递'), body: lines.join('\n') };
    };
    var toast = function (f, msg) {
      var el = f.querySelector('.cw-toast');
      if (!el) return;
      el.textContent = msg;
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.textContent = ''; }, 3600);
    };
    forms.forEach(function (f) {
      var mailBtn = f.querySelector('[data-cw-mail]');
      var copyBtn = f.querySelector('[data-cw-copy]');
      var preview = f.querySelector('.cw-preview-text');
      var syncPreview = function () { if (preview) preview.textContent = buildText(f).body; };
      f.addEventListener('submit', function (e) { e.preventDefault(); });
      f.addEventListener('input', syncPreview);
      f.addEventListener('change', syncPreview);
      syncPreview();
      if (mailBtn) mailBtn.addEventListener('click', function () {
        var info = buildText(f);
        if (window.TaishouCulture && window.TaishouCulture.recordSubmission) {
          window.TaishouCulture.recordSubmission({
            track: f.dataset.cwForm === 'call' ? (val(f, 'issue') || '主题征集') : (val(f, 'attr') || '自主投稿'),
            title: val(f, 'title') || val(f, 'project') || '未命名作品',
            author: val(f, 'author') || '创作者'
          });
          window.dispatchEvent(new CustomEvent('taishou:submission-saved'));
        }
        var href = 'mailto:hello@longflame.com?subject=' + encodeURIComponent(info.subject) + '&body=' + encodeURIComponent(info.body);
        window.location.href = href;
        toast(f, '已记录投稿并唤起邮件草稿（+40 创作者贡献积分）');
      });
      if (copyBtn) copyBtn.addEventListener('click', function () {
        var info = buildText(f);
        if (window.TaishouCulture && window.TaishouCulture.recordSubmission) {
          window.TaishouCulture.recordSubmission({
            track: f.dataset.cwForm === 'call' ? (val(f, 'issue') || '主题征集') : (val(f, 'attr') || '自主投稿'),
            title: val(f, 'title') || val(f, 'project') || '未命名作品',
            author: val(f, 'author') || '创作者'
          });
          window.dispatchEvent(new CustomEvent('taishou:submission-saved'));
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(info.body).then(function () { toast(f, '已复制投稿信息并累计 +40 贡献积分，可直接发邮件'); }, function () { toast(f, '请手动选中复制或使用“生成投稿邮件”'); });
        } else {
          toast(f, '已准备好草稿并累计 +40 贡献积分，请使用“生成投稿邮件”');
        }
      });
    });
  })();
})();
