/* 太守寻非遗 · 平台互动中枢脚本（视频关联答题 / 非遗文化竞猜 / 月度与年度排行 / 创作者投稿记录 / 全端商城意向单）
 * 纯本地 localStorage 持久化，预留 window.TAISHOU_RANK_API 云端全站榜单同步挂载点。
 * 纯文化积分与荣誉激励玩法，不涉及任何现金交易、充值或资金兑现。
 */
(function () {
  'use strict';

  var STORE_KEY = 'taishou.culture.v1';
  var MONTH_KEY = '2026-12';
  var YEAR_KEY = '2026';

  var DEFAULT_RANKS = [
    { id: 'visitor', min: 0, name_zh: '初访', desc_zh: '初入数字馆，开启文化寻访' },
    { id: 'seeker', min: 100, name_zh: '寻迹', desc_zh: '循水土与器物线索，初识非遗脉络' },
    { id: 'scholar', min: 300, name_zh: '雅士', desc_zh: '熟知多项代表性名录与工艺要诀' },
    { id: 'curator', min: 600, name_zh: '博古', desc_zh: '通晓名录渊源与地域风土' },
    { id: 'taishou', min: 1000, name_zh: '非遗太守', desc_zh: '文化同好最高荣誉段位' }
  ];

  function getInteract() {
    return window.PLATFORM_INTERACT || null;
  }

  function getMeta() {
    var d = getInteract();
    return (d && d.meta) || {
      initial_points: 100,
      supply_points: 30,
      supply_threshold: 10,
      stake_options: [10, 20, 50],
      streak_bonus_2: 1.5,
      streak_bonus_4: 2,
      rule_zh: '本板块为纯文化积分与荣誉激励玩法，不涉及任何现金交易、充值或资金兑现。'
    };
  }

  function getRanks() {
    var d = getInteract();
    return (d && d.ranks && d.ranks.length) ? d.ranks : DEFAULT_RANKS;
  }

  function defaultState() {
    var m = getMeta();
    return {
      nickname: '文化同好',
      points: m.initial_points || 100,
      monthKey: MONTH_KEY,
      monthPoints: 0,
      yearKey: YEAR_KEY,
      yearPoints: 0,
      correctCount: 0,
      attemptCount: 0,
      streak: 0,
      bestStreak: 0,
      seals: {},
      clearedQuizzes: {},
      watched: {},
      guessDone: {},
      submissions: [],
      wishlist: [],
      lastSupplyDay: ''
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(base).forEach(function (k) {
            if (parsed[k] !== undefined && parsed[k] !== null) base[k] = parsed[k];
          });
        }
      }
    } catch (e) {}
    if (base.monthKey !== MONTH_KEY) { base.monthKey = MONTH_KEY; base.monthPoints = 0; }
    if (base.yearKey !== YEAR_KEY) { base.yearKey = YEAR_KEY; base.yearPoints = 0; }
    if (!Array.isArray(base.submissions)) base.submissions = [];
    if (!Array.isArray(base.wishlist)) base.wishlist = [];
    if (!base.seals || typeof base.seals !== 'object') base.seals = {};
    if (!base.clearedQuizzes || typeof base.clearedQuizzes !== 'object') base.clearedQuizzes = {};
    if (!base.watched || typeof base.watched !== 'object') base.watched = {};
    if (!base.guessDone || typeof base.guessDone !== 'object') base.guessDone = {};
    return base;
  }

  function saveState(st) {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {}
    return st;
  }

  function rankOf(yearPts) {
    var ranks = getRanks();
    var cur = ranks[0];
    for (var i = 0; i < ranks.length; i++) {
      if (yearPts >= ranks[i].min) cur = ranks[i];
    }
    var idx = ranks.indexOf(cur);
    var next = idx + 1 < ranks.length ? ranks[idx + 1] : null;
    return { cur: cur, next: next };
  }

  function addScore(st, delta) {
    st.points = Math.max(0, (st.points || 0) + delta);
    if (delta > 0) {
      st.monthPoints = (st.monthPoints || 0) + delta;
      st.yearPoints = (st.yearPoints || 0) + delta;
    }
    return saveState(st);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }

  function copyText(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { if (onDone) onDone(true); }, function () { if (onDone) onDone(false); });
      return;
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (onDone) onDone(true);
    } catch (e) {
      if (onDone) onDone(false);
    }
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function streakMultiplier(streak) {
    var m = getMeta();
    if (streak >= 4) return m.streak_bonus_4 || 2;
    if (streak >= 2) return m.streak_bonus_2 || 1.5;
    return 1;
  }

  function countSeals(st) {
    return Object.keys(st.seals || {}).filter(function (k) { return !!st.seals[k]; }).length;
  }

  function accuracyText(st) {
    if (!st.attemptCount) return '0%';
    return Math.round(st.correctCount * 100 / st.attemptCount) + '%';
  }

  function creatorScore(st) {
    return (st.submissions || []).length * 40;
  }

  /* 暴露统一状态 API（供 ceo.js 投稿联动与测试脚本调用） */
  window.TaishouCulture = {
    STORE_KEY: STORE_KEY,
    loadState: loadState,
    saveState: saveState,
    rankOf: rankOf,
    streakMultiplier: streakMultiplier,
    recordSubmission: function (item) {
      var st = loadState();
      st.submissions.unshift({
        id: 'sub_' + Date.now(),
        track: item.track || '自主投稿',
        title: item.title || '未命名作品',
        author: item.author || st.nickname || '创作者',
        date: todayStr()
      });
      if (st.submissions.length > 50) st.submissions.length = 50;
      addScore(st, 40);
      syncAllWidgets();
      return st;
    },
    toggleWish: function (id) {
      var st = loadState();
      var idx = st.wishlist.indexOf(id);
      if (idx >= 0) st.wishlist.splice(idx, 1);
      else st.wishlist.push(id);
      saveState(st);
      return st;
    },
    buildShareCard: function (st) {
      var rk = rankOf(st.yearPoints || 0).cur;
      return [
        '【太守寻非遗 · 文化荣誉战绩卡】',
        '雅号：' + st.nickname,
        '段位：' + rk.name_zh + '（累计文化积分 ' + st.points + '）',
        '本月积分：' + st.monthPoints + ' · 年度积分：' + st.yearPoints,
        '答对题数：' + st.correctCount + ' / ' + st.attemptCount + '（正确率 ' + accuracyText(st) + '）',
        '最高竞猜连胜：' + st.bestStreak + ' · 通关印章：' + countSeals(st) + ' 枚',
        '创作者投稿登记：' + st.submissions.length + ' 条',
        '平台：太守寻非遗（longflame.cn/hudong.html）'
      ].join('\n');
    }
  };

  /* ---------- 同步首页 / 全站生态摘要 ---------- */
  function syncEcoWidgets() {
    var st = loadState();
    var rk = rankOf(st.yearPoints || 0).cur;
    var els = document.querySelectorAll('[data-culture-stat]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-culture-stat');
      if (k === 'points') els[i].textContent = String(st.points);
      else if (k === 'rank') els[i].textContent = rk.name_zh;
      else if (k === 'seals') els[i].textContent = String(countSeals(st));
      else if (k === 'month') els[i].textContent = String(st.monthPoints);
      else if (k === 'year') els[i].textContent = String(st.yearPoints);
      else if (k === 'streak') els[i].textContent = String(st.bestStreak);
      else if (k === 'correct') els[i].textContent = String(st.correctCount);
      else if (k === 'subs') els[i].textContent = String(st.submissions.length);
      else if (k === 'nickname') els[i].textContent = st.nickname;
    }
  }

  /* ---------- 渲染单套视频关联答题组件（用于 hudong.html 与单集页 #ep-quiz） ---------- */
  function mountQuiz(container, quizKey, onChange) {
    var data = getInteract();
    if (!container || !data || !data.episode_quizzes || !data.episode_quizzes[quizKey]) return;
    var quiz = data.episode_quizzes[quizKey];
    var qs = quiz.questions || [];
    var idx = 0;
    var sessionCorrect = 0;
    var sessionEarned = 0;
    var answered = false;

    function render() {
      var st = loadState();
      var cleared = !!(st.clearedQuizzes && st.clearedQuizzes[quizKey]);
      if (idx >= qs.length) {
        var passed = sessionCorrect >= (quiz.pass_score || 3);
        var sealHtml = (passed || cleared)
          ? '<div class="hd-seal-unlocked"><span class="hd-seal-stamp">' + esc(quiz.seal_zh) + '</span><b>' + (passed ? '恭喜通关！已点亮本辑电子印章' : '已保留历史通关印章') + '</b></div>'
          : '<div class="hd-seal-locked">答对 ' + (quiz.pass_score || 3) + ' 题即可解锁「' + esc(quiz.seal_zh) + '」电子印章</div>';
        container.innerHTML =
          '<div class="hd-quiz-done">' +
          '<p class="hd-kicker">答题结算 · ' + esc(quiz.title_zh) + '</p>' +
          '<h3 class="hd-done-score">答对 <span class="num">' + sessionCorrect + '</span> / <span class="num">' + qs.length + '</span> 题</h3>' +
          '<p class="hd-done-sub">本轮获得文化积分 <b>+' + sessionEarned + '</b>' + (cleared && sessionEarned === 0 ? '（已首通，重刷巩固不重复计分）' : '') + '</p>' +
          sealHtml +
          '<div class="hd-actions">' +
          '<button type="button" class="btn" data-q-retry="1">再答一次</button>' +
          '<a class="btn ghost" href="' + (container.getAttribute('data-rank-href') || '#rank') + '">查看月度与年度排行 →</a>' +
          '</div></div>';
        var rb = container.querySelector('[data-q-retry]');
        if (rb) rb.addEventListener('click', function () { idx = 0; sessionCorrect = 0; sessionEarned = 0; answered = false; render(); });
        return;
      }

      var q = qs[idx];
      var pct = Math.round((idx) * 100 / Math.max(1, qs.length));
      var opts = (q.options_zh || []).map(function (opt, oi) {
        return '<button type="button" class="hd-opt" data-q-opt="' + oi + '"><span class="num">' + String.fromCharCode(65 + oi) + '</span><span>' + esc(opt) + '</span></button>';
      }).join('');
      container.innerHTML =
        '<div class="hd-quiz-card">' +
        '<div class="hd-quiz-head"><div><p class="hd-kicker">' + esc(quiz.title_zh) + '</p><p class="hd-sub-tip">' + esc(quiz.subtitle_zh) + '</p></div>' +
        '<span class="hd-progress-num num">' + (idx + 1) + ' / ' + qs.length + '</span></div>' +
        '<div class="hd-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
        (cleared ? '<p class="hd-cleared-tag">已获得「' + esc(quiz.seal_zh) + '」印章 · 当前重刷不重复加分</p>' : '') +
        '<h3 class="hd-question">' + esc(q.q_zh) + '</h3>' +
        '<div class="hd-opts">' + opts + '</div>' +
        '<div class="hd-feedback" hidden></div>' +
        '</div>';

      var optBtns = container.querySelectorAll('[data-q-opt]');
      var fb = container.querySelector('.hd-feedback');
      for (var i = 0; i < optBtns.length; i++) {
        optBtns[i].addEventListener('click', function () {
          if (answered) return;
          answered = true;
          var pick = +this.getAttribute('data-q-opt');
          var ok = pick === q.answer;
          var curSt = loadState();
          var alreadyCleared = !!(curSt.clearedQuizzes && curSt.clearedQuizzes[quizKey]);
          curSt.attemptCount = (curSt.attemptCount || 0) + 1;
          if (ok) {
            curSt.correctCount = (curSt.correctCount || 0) + 1;
            sessionCorrect++;
            if (!alreadyCleared) {
              var pts = q.points || 20;
              sessionEarned += pts;
              addScore(curSt, pts);
            } else {
              saveState(curSt);
            }
          } else {
            saveState(curSt);
          }

          if (idx === qs.length - 1) {
            var latest = loadState();
            if (sessionCorrect >= (quiz.pass_score || 3)) {
              latest.clearedQuizzes[quizKey] = true;
              latest.seals[quizKey] = quiz.seal_zh;
              saveState(latest);
            }
          }

          for (var j = 0; j < optBtns.length; j++) {
            optBtns[j].disabled = true;
            if (j === q.answer) optBtns[j].classList.add('is-right');
            else if (j === pick && !ok) optBtns[j].classList.add('is-wrong');
          }
          if (fb) {
            fb.hidden = false;
            fb.className = 'hd-feedback ' + (ok ? 'is-ok' : 'is-no');
            fb.innerHTML =
              '<p class="hd-fb-head"><b>' + (ok ? '回答正确' : '回答有误') + '</b>' + (ok && !alreadyCleared ? ' · 文化积分 +' + (q.points || 20) : '') + '</p>' +
              '<p>' + esc(q.explain_zh) + '</p>' +
              '<p class="hd-fb-src">出处：' + esc(q.source_zh) + '</p>' +
              '<button type="button" class="btn hd-next-btn" data-q-next="1">' + (idx + 1 < qs.length ? '下一题 →' : '查看结算与印章 →') + '</button>';
            var nb = fb.querySelector('[data-q-next]');
            if (nb) nb.addEventListener('click', function () { idx++; answered = false; render(); });
          }
          if (onChange) onChange();
          syncEcoWidgets();
        });
      }
    }

    render();
  }

  /* ---------- 渲染互动中枢页（hudong.html） ---------- */
  var profileRefresh = function () {};
  var boardRefresh = function () {};

  function syncAllWidgets() {
    syncEcoWidgets();
    profileRefresh();
    boardRefresh();
  }

  function initHudongPage() {
    var root = document.getElementById('hudong-app');
    var data = getInteract();
    if (!root || !data) return;

    var meta = getMeta();
    var activeQuiz = '03';
    var params = new URLSearchParams(window.location.search || '');
    var epParam = params.get('ep');
    if (epParam && data.episode_quizzes && data.episode_quizzes[epParam]) activeQuiz = epParam;
    else if (data.episode_quizzes && !data.episode_quizzes[activeQuiz]) activeQuiz = Object.keys(data.episode_quizzes)[0];

    var chIdx = 0;
    var stake = (meta.stake_options && meta.stake_options[0]) || 10;
    var chRevealed = false;
    var chResult = null;
    var activeBoard = 'monthly';

    var nickEditBtn = document.getElementById('hd-edit-nick');
    var supplyBtn = document.getElementById('hd-supply-btn');
    var shareBtn = document.getElementById('hd-share-btn');
    var shareToast = document.getElementById('hd-share-toast');

    profileRefresh = function () {
      var st = loadState();
      var rkInfo = rankOf(st.yearPoints || 0);
      var setTxt = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = val; };
      setTxt('hd-nick', st.nickname);
      setTxt('hd-points', String(st.points));
      setTxt('hd-rank-name', rkInfo.cur.name_zh);
      setTxt('hd-rank-desc', rkInfo.next ? ('距「' + rkInfo.next.name_zh + '」还差 ' + (rkInfo.next.min - st.yearPoints) + ' 年度积分') : '已达最高荣誉段位');
      setTxt('hd-correct', String(st.correctCount));
      setTxt('hd-best-streak', String(st.bestStreak));
      setTxt('hd-seals-count', String(countSeals(st)) + ' / ' + Object.keys(data.episode_quizzes || {}).length);
      var bar = document.getElementById('hd-rank-bar');
      if (bar) {
        var max = rkInfo.next ? rkInfo.next.min : Math.max(1000, st.yearPoints);
        var prevMin = rkInfo.cur.min;
        var pct = rkInfo.next ? Math.min(100, Math.round((st.yearPoints - prevMin) * 100 / Math.max(1, max - prevMin))) : 100;
        bar.style.width = pct + '%';
      }
      var sealsBox = document.getElementById('hd-seals-wall');
      if (sealsBox) {
        var keys = Object.keys(data.episode_quizzes || {});
        sealsBox.innerHTML = keys.map(function (k) {
          var qz = data.episode_quizzes[k];
          var on = !!(st.seals && st.seals[k]);
          return '<div class="hd-seal-item' + (on ? ' is-on' : '') + '"><span class="hd-seal-stamp">' + esc(qz.seal_zh) + '</span><b>' + esc(qz.title_zh) + '</b><small>' + (on ? '已点亮' : '未解锁') + '</small></div>';
        }).join('');
      }
      if (supplyBtn) {
        var canSupply = st.points < (meta.supply_threshold || 10) && st.lastSupplyDay !== todayStr();
        supplyBtn.hidden = st.points >= (meta.supply_threshold || 10);
        supplyBtn.disabled = !canSupply && st.lastSupplyDay === todayStr();
        supplyBtn.textContent = st.lastSupplyDay === todayStr() ? '今日已领取文化补给' : ('领取文化补给 +' + (meta.supply_points || 30) + ' 积分');
      }
    };

    if (nickEditBtn) {
      nickEditBtn.addEventListener('click', function () {
        var st = loadState();
        var next = window.prompt('请输入你的文化雅号（仅保存在本机浏览器）：', st.nickname || '文化同好');
        if (next === null) return;
        next = next.trim().slice(0, 16);
        if (!next) return;
        st.nickname = next;
        saveState(st);
        syncAllWidgets();
      });
    }

    if (supplyBtn) {
      supplyBtn.addEventListener('click', function () {
        var st = loadState();
        if (st.lastSupplyDay === todayStr()) return;
        st.lastSupplyDay = todayStr();
        addScore(st, meta.supply_points || 30);
        syncAllWidgets();
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var txt = window.TaishouCulture.buildShareCard(loadState());
        copyText(txt, function (ok) {
          if (shareToast) {
            shareToast.textContent = ok ? '已复制我的文化荣誉战绩卡，可粘贴分享' : '复制失败，请手动查看下方战绩';
            setTimeout(function () { shareToast.textContent = ''; }, 3600);
          }
        });
      });
    }

    /* A. 视频关联答题 */
    var quizMount = document.getElementById('hd-quiz-mount');
    var quizTabs = document.querySelectorAll('[data-quiz-tab]');
    function switchQuiz(key) {
      activeQuiz = key;
      for (var i = 0; i < quizTabs.length; i++) {
        quizTabs[i].setAttribute('aria-pressed', quizTabs[i].getAttribute('data-quiz-tab') === key ? 'true' : 'false');
      }
      mountQuiz(quizMount, key, function () { profileRefresh(); boardRefresh(); });
    }
    for (var qi = 0; qi < quizTabs.length; qi++) {
      quizTabs[qi].addEventListener('click', function () { switchQuiz(this.getAttribute('data-quiz-tab')); });
    }
    switchQuiz(activeQuiz);

    /* B. 非遗文化竞猜 */
    var guessMount = document.getElementById('hd-guess-mount');
    var challenges = data.challenges || [];
    function renderGuess() {
      if (!guessMount || !challenges.length) return;
      var st = loadState();
      var ch = challenges[chIdx % challenges.length];
      var mult = streakMultiplier(st.streak || 0);
      var stakes = (meta.stake_options || [10, 20, 50]).map(function (v) {
        return '<button type="button" class="hd-stake-btn" data-stake="' + v + '" aria-pressed="' + (stake === v ? 'true' : 'false') + '" ' + (chRevealed ? 'disabled' : '') + '>' + v + ' 分</button>';
      }).join('');
      var opts = (ch.options_zh || []).map(function (opt, oi) {
        var cls = 'hd-opt';
        if (chRevealed) {
          if (oi === ch.answer) cls += ' is-right';
          else if (chResult && chResult.pick === oi && !chResult.ok) cls += ' is-wrong';
        }
        return '<button type="button" class="' + cls + '" data-g-opt="' + oi + '" ' + (chRevealed ? 'disabled' : '') + '><span class="num">' + String.fromCharCode(65 + oi) + '</span><span>' + esc(opt) + '</span></button>';
      }).join('');
      var resHtml = '';
      if (chRevealed && chResult) {
        resHtml = '<div class="hd-feedback ' + (chResult.ok ? 'is-ok' : 'is-no') + '">' +
          '<p class="hd-fb-head"><b>' + (chResult.ok ? '竞猜命中' : '差之毫厘') + '</b> · ' + (chResult.ok ? ('+' + chResult.delta + ' 文化积分（含 ' + chResult.mult + '× 连胜倍率）') : ('-' + chResult.delta + ' 文化积分')) + '</p>' +
          '<p>' + esc(ch.explain_zh) + '</p>' +
          '<div class="hd-actions">' +
          (ch.ref_href ? '<a class="btn ghost" href="' + esc(ch.ref_href) + '">前往相关非遗档案 →</a>' : '') +
          '<button type="button" class="btn" data-g-next="1">下一道竞猜 →</button>' +
          '</div></div>';
      }
      guessMount.innerHTML =
        '<div class="hd-guess-card">' +
        '<div class="hd-guess-top">' +
        '<div class="hd-guess-tags"><span class="hd-badge">' + esc(ch.tag_zh) + '</span><span class="hd-streak-tag">当前连胜 <b class="num">' + (st.streak || 0) + '</b> · 倍率 <b class="num">' + mult + '×</b></span></div>' +
        '<span class="hd-progress-num num">' + ((chIdx % challenges.length) + 1) + ' / ' + challenges.length + '</span>' +
        '</div>' +
        '<p class="hd-clue">' + esc(ch.clue_zh) + '</p>' +
        '<div class="hd-stake-row"><span>选择投入荣誉积分：</span><div class="hd-stakes">' + stakes + '</div><small>可用文化积分：<b class="num">' + st.points + '</b></small></div>' +
        '<div class="hd-opts">' + opts + '</div>' +
        resHtml +
        '</div>';

      var stBtns = guessMount.querySelectorAll('[data-stake]');
      for (var si = 0; si < stBtns.length; si++) {
        stBtns[si].addEventListener('click', function () {
          stake = +this.getAttribute('data-stake');
          renderGuess();
        });
      }
      var gBtns = guessMount.querySelectorAll('[data-g-opt]');
      for (var gi = 0; gi < gBtns.length; gi++) {
        gBtns[gi].addEventListener('click', function () {
          if (chRevealed) return;
          var cur = loadState();
          var useStake = Math.min(stake, cur.points);
          if (useStake <= 0) {
            if (supplyBtn) supplyBtn.hidden = false;
            window.alert('当前可用文化积分不足，请先完成视频关联答题或点击顶部“领取文化补给”。');
            return;
          }
          var pick = +this.getAttribute('data-g-opt');
          var ok = pick === ch.answer;
          cur.attemptCount = (cur.attemptCount || 0) + 1;
          var usedMult = 1;
          var delta = 0;
          if (ok) {
            cur.correctCount = (cur.correctCount || 0) + 1;
            cur.streak = (cur.streak || 0) + 1;
            if (cur.streak > (cur.bestStreak || 0)) cur.bestStreak = cur.streak;
            usedMult = streakMultiplier(cur.streak);
            delta = Math.round(useStake * usedMult);
            addScore(cur, delta);
          } else {
            cur.streak = 0;
            delta = useStake;
            addScore(cur, -delta);
          }
          cur.guessDone[ch.id] = ok;
          saveState(cur);
          chRevealed = true;
          chResult = { pick: pick, ok: ok, delta: delta, mult: usedMult };
          syncAllWidgets();
          renderGuess();
        });
      }
      var nextBtn = guessMount.querySelector('[data-g-next]');
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          chIdx = (chIdx + 1) % challenges.length;
          chRevealed = false;
          chResult = null;
          renderGuess();
        });
      }
    }
    renderGuess();

    /* C. 月度排行 / 年度排行 / 优秀创作者贡献榜 */
    var boardMount = document.getElementById('hd-board-mount');
    var boardTabs = document.querySelectorAll('[data-board-tab]');
    function renderBoard() {
      if (!boardMount) return;
      var st = loadState();
      var rk = rankOf(st.yearPoints || 0).cur;
      var bInfo = (data.boards || []).filter(function (b) { return b.id === activeBoard; })[0] || {
        title_zh: '月度排行', period_zh: '2026 年 12 月', metric_zh: '本月文化积分', desc_zh: ''
      };
      var val = activeBoard === 'monthly' ? st.monthPoints : (activeBoard === 'annual' ? st.yearPoints : creatorScore(st));
      var sub = activeBoard === 'creators'
        ? ('已登记投稿 ' + st.submissions.length + ' 条 · 每条登记记 40 贡献分')
        : ('答对 ' + st.correctCount + ' 题 · 正确率 ' + accuracyText(st) + ' · 通关印 ' + countSeals(st) + ' 枚');
      var cloudReady = !!window.TAISHOU_RANK_API;
      boardMount.innerHTML =
        '<div class="hd-board-panel">' +
        '<div class="hd-board-head"><div><p class="hd-kicker">' + esc(bInfo.period_zh) + '</p><h3>' + esc(bInfo.title_zh) + '</h3></div>' +
        '<span class="hd-cloud-badge">' + (cloudReady ? '云榜已连接' : '本机实测战绩入榜 · 云榜同步接口已预留') + '</span></div>' +
        '<p class="hd-board-desc">' + esc(bInfo.desc_zh) + '</p>' +
        '<div class="hd-rank-table">' +
        '<div class="hd-rank-row is-me"><span class="hd-pos">本机</span><div class="hd-who"><b>' + esc(st.nickname) + '</b><small>' + esc(rk.name_zh) + ' · ' + esc(sub) + '</small></div><strong class="num">' + val + ' <small>' + esc(bInfo.metric_zh) + '</small></strong></div>' +
        '<div class="hd-rank-row is-open"><span class="hd-pos">席位</span><div class="hd-who"><b>全国文化同好榜单席位开放中</b><small>云端全站汇总上线后按实名/授权雅号实时更新，绝不写入虚构榜单用户</small></div><strong class="num">虚位以待</strong></div>' +
        '</div>' +
        '<div class="hd-tier-grid">' +
        getRanks().map(function (r) {
          var on = st.yearPoints >= r.min;
          return '<div class="hd-tier' + (on ? ' is-on' : '') + '"><span class="num">' + r.min + '+</span><b>' + esc(r.name_zh) + '</b><small>' + esc(r.desc_zh) + '</small></div>';
        }).join('') +
        '</div></div>';
    }
    boardRefresh = renderBoard;
    for (var bi = 0; bi < boardTabs.length; bi++) {
      boardTabs[bi].addEventListener('click', function () {
        activeBoard = this.getAttribute('data-board-tab');
        for (var j = 0; j < boardTabs.length; j++) {
          boardTabs[j].setAttribute('aria-pressed', boardTabs[j].getAttribute('data-board-tab') === activeBoard ? 'true' : 'false');
        }
        renderBoard();
      });
    }
    profileRefresh();
    renderBoard();
  }

  /* ---------- 单集页内嵌视频关联答题 ---------- */
  function initEpisodeQuiz() {
    var box = document.getElementById('ep-quiz-mount');
    if (!box) return;
    var epNo = box.getAttribute('data-ep-quiz');
    if (!epNo) return;
    mountQuiz(box, epNo, syncEcoWidgets);
  }

  /* ---------- 创作者空间：我的投稿登记记录 ---------- */
  function initCreatorLog() {
    var box = document.getElementById('cw-my-subs');
    if (!box) return;
    function renderLog() {
      var st = loadState();
      if (!st.submissions.length) {
        box.innerHTML = '<p class="cw-note">尚无本地投稿登记记录。填写上方表单并点击“生成投稿邮件”或“复制投稿信息”，将自动登记并累计 +40 创作者贡献积分。</p>';
        return;
      }
      box.innerHTML = '<ul class="cw-sub-list">' + st.submissions.map(function (s) {
        return '<li><b>' + esc(s.title) + '</b><span>' + esc(s.track) + ' · ' + esc(s.author) + '</span><time class="num">' + esc(s.date) + '</time></li>';
      }).join('') + '</ul>';
    }
    renderLog();
    window.addEventListener('taishou:submission-saved', renderLog);
  }

  /* ---------- 全端非遗商城：品类筛选与意向选品单 ---------- */
  function initMall() {
    var mall = window.MALL_DATA;
    var grid = document.getElementById('mall-grid');
    if (!mall || !grid) return;
    var catBtns = document.querySelectorAll('[data-mall-cat]');
    var wishCountEl = document.getElementById('mall-wish-count');
    var wishListEl = document.getElementById('mall-wish-list');
    var wishBar = document.getElementById('mall-wish-bar');
    var wishMail = document.getElementById('mall-wish-mail');
    var wishCopy = document.getElementById('mall-wish-copy');
    var wishClear = document.getElementById('mall-wish-clear');
    var wishToast = document.getElementById('mall-wish-toast');
    var activeCat = 'all';

    var chName = {};
    (mall.channels || []).forEach(function (c) { chName[c.id] = c.name_zh; });

    function renderWish() {
      var st = loadState();
      var chosen = (mall.items || []).filter(function (it) { return st.wishlist.indexOf(it.id) >= 0; });
      if (wishCountEl) wishCountEl.textContent = String(chosen.length);
      if (wishBar) wishBar.hidden = chosen.length === 0;
      if (wishListEl) {
        wishListEl.innerHTML = chosen.map(function (it) { return '<span class="mall-wish-chip">' + esc(it.name_zh) + '</span>'; }).join('');
      }
      var lines = ['【太守寻非遗 · 全端商城意向选品单】'].concat(
        chosen.map(function (it, i) { return (i + 1) + '. ' + it.name_zh + '（' + it.ich_code + ' · ' + it.origin_zh + '）'; }),
        ['', '请补充：联系人 / 数量或定制方向 / 期望收货或交付时间。']
      );
      var body = lines.join('\n');
      if (wishMail) wishMail.href = 'mailto:hello@longflame.com?subject=' + encodeURIComponent('太守寻非遗商城意向选品单（' + chosen.length + ' 项）') + '&body=' + encodeURIComponent(body);
      return body;
    }

    function renderCards() {
      var st = loadState();
      var items = (mall.items || []).filter(function (it) { return activeCat === 'all' || it.cat === activeCat; });
      grid.innerHTML = items.map(function (it) {
        var wished = st.wishlist.indexOf(it.id) >= 0;
        var chTags = (it.channels || []).slice(0, 3).map(function (c) {
          return '<span>' + esc((chName[c] || c).split('·')[0].trim()) + '</span>';
        }).join('');
        return '<article class="mall-card">' +
          '<div class="mall-fig"><img src="' + esc(it.img) + '" alt="' + esc(it.name_zh) + '" loading="lazy"><span class="mall-code">' + esc(it.ich_code) + '</span></div>' +
          '<div class="mall-body">' +
          '<p class="mall-origin">' + esc(it.origin_zh) + '</p>' +
          '<h3>' + esc(it.name_zh) + '</h3>' +
          '<p class="mall-desc">' + esc(it.desc_zh) + '</p>' +
          '<div class="mall-tags">' + chTags + '</div>' +
          '<p class="mall-status">' + esc(it.status_zh) + '</p>' +
          '<p class="mall-img-note">' + esc(it.img_note_zh) + '</p>' +
          '<div class="mall-card-actions">' +
          '<button type="button" class="btn' + (wished ? ' is-wished' : '') + '" data-wish-toggle="' + esc(it.id) + '">' + (wished ? '已加入意向单' : '加入意向选品单') + '</button>' +
          (it.episode_no ? '<a class="go" href="episodes/' + esc(it.episode_no) + '.html">关联第 ' + esc(it.episode_no) + ' 集 →</a>' : '') +
          '</div></div></article>';
      }).join('');
      var btns = grid.querySelectorAll('[data-wish-toggle]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          window.TaishouCulture.toggleWish(this.getAttribute('data-wish-toggle'));
          renderCards();
          renderWish();
        });
      }
    }

    for (var i = 0; i < catBtns.length; i++) {
      catBtns[i].addEventListener('click', function () {
        activeCat = this.getAttribute('data-mall-cat');
        for (var j = 0; j < catBtns.length; j++) {
          catBtns[j].setAttribute('aria-pressed', catBtns[j].getAttribute('data-mall-cat') === activeCat ? 'true' : 'false');
        }
        renderCards();
      });
    }
    if (wishCopy) {
      wishCopy.addEventListener('click', function () {
        var body = renderWish();
        copyText(body, function (ok) {
          if (wishToast) {
            wishToast.textContent = ok ? '已复制意向选品单，可发送至 hello@longflame.com' : '复制失败，请使用“生成采购邮件”';
            setTimeout(function () { wishToast.textContent = ''; }, 3600);
          }
        });
      });
    }
    if (wishClear) {
      wishClear.addEventListener('click', function () {
        var st = loadState();
        st.wishlist = [];
        saveState(st);
        renderCards();
        renderWish();
      });
    }
    renderCards();
    renderWish();
  }

  function initVideoQuizLoop() {
    var vid = document.querySelector('video[data-ep-video]');
    if (!vid) return;
    var epNo = vid.getAttribute('data-ep-video');
    var box = document.getElementById('ep-video-done');
    vid.addEventListener('ended', function () {
      var st = loadState();
      var first = !st.watched[epNo];
      if (first) {
        st.watched[epNo] = true;
        addScore(st, 10);
      }
      syncEcoWidgets();
      if (box) {
        box.hidden = false;
        box.innerHTML = (first ? '<b>观影完成！已获 +10 文化积分</b>。' : '<b>再次观看完成！</b>') +
          '趁热打铁完成本集考据答题，点亮电子通关印。' +
          '<a href="#ep-quiz">立即去答题 ↓</a>';
      }
      var quizSec = document.getElementById('ep-quiz');
      if (quizSec && quizSec.scrollIntoView) {
        quizSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  function boot() {
    syncEcoWidgets();
    initHudongPage();
    initEpisodeQuiz();
    initVideoQuizLoop();
    initCreatorLog();
    initMall();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
