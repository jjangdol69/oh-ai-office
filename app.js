/* =========================================================
   🐾 나의 AI 비서실 본부
   모든 메모/할 일/체크는 localStorage 에만 저장됩니다.
   노션 링크는 본인 노션 로그인으로만 열립니다.
   ========================================================= */
(function () {
  'use strict';

  var NOTION_AI_ROOM = 'https://www.notion.so/41a0c71adcb781769312db0e97f24786';
  var NOTION_DAILY = 'https://www.notion.so/41d0c71adcb781deb9e9f70d750ed9c9';

  var ROOMS = {
    command: {
      id: 'command',
      glyph: '👑',
      name: '지휘실',
      tab: '지휘실',
      tint: '#c99a5f',
      tintSoft: '#fdeedd',
      cast: [{ name: '제키', emoji: '🐰', role: '총괄 비서 · 일정·실행 조율' }],
      title: '제키',
      role: '일정·실행 조율',
      quote: '“오늘 할 일부터 순서대로 정리해 둘게요.”',
      notion: { label: '💬 AI들의 장', url: NOTION_AI_ROOM },
      seeds: ['오늘 일정 한 번에 훑어보기', 'AI들의 장 새 소식 확인하기']
    },
    invest: {
      id: 'invest',
      glyph: '📈',
      name: 'AI·투자실',
      tab: 'AI·투자실',
      tint: '#8a79c9',
      tintSoft: '#efeafb',
      cast: [{ name: '인스틴트', emoji: '🐶', role: 'AI 산업·투자 후보 탐색' }],
      title: '인스틴트',
      role: 'AI 산업·투자 후보 탐색',
      quote: '“새로 뜬 AI 회사부터 훑어볼게요.”',
      notion: { label: '💬 AI들의 장', url: NOTION_AI_ROOM },
      seeds: ['관심 AI 종목 뉴스 훑어보기', '투자 후보 하나 골라 메모 남기기']
    },
    research: {
      id: 'research',
      glyph: '🔍',
      name: '리서치실',
      tab: '리서치실',
      tint: '#d98b5f',
      tintSoft: '#fdeee4',
      cast: [{ name: '리서치', emoji: '🐣', role: '팩트체크·공시·원문 검증' }],
      title: '리서치',
      role: '팩트체크 · 공시 · 원문 검증',
      quote: '“원문부터 확인하고 알려드릴게요.”',
      notion: { label: '💬 AI들의 장', url: NOTION_AI_ROOM },
      seeds: ['확인이 필요한 사실 하나 적어 두기', '원문 링크 저장해 두기']
    },
    archive: {
      id: 'archive',
      glyph: '🗂️',
      name: '기록실',
      tab: '기록실',
      tint: '#a9784f',
      tintSoft: '#f6ebdd',
      cast: [{ name: '몽키', emoji: '🐻', role: '데일리 요약·기준 관리' }],
      title: '몽키',
      role: '데일리 요약 · 기준 관리',
      quote: '“오늘 있었던 일, 세 줄로 남겨 둘게요.”',
      notion: { label: '📔 데일리 통합 기록', url: NOTION_DAILY },
      seeds: ['오늘 있었던 일 세 줄로 정리하기', '이번 주 기록 돌아보기']
    },
    lounge: {
      id: 'lounge',
      glyph: '☕',
      name: '라운지',
      tab: '라운지',
      tint: '#6f8fa8',
      tintSoft: '#e9f1f6',
      cast: [
        { name: '포크', emoji: '🐱', role: '아이디어 · 실험' },
        { name: '제니', emoji: '🦊', role: '협업 · 휴식' }
      ],
      title: '포크 · 제니',
      role: '아이디어 · 협업 휴식 공간',
      quote: '“여기서 잠깐 쉬면서 아이디어를 굴려 봐요.”',
      notion: { label: '💬 AI들의 장', url: NOTION_AI_ROOM },
      seeds: ['아이디어 하나 메모장에 던져 두기', '비서들과 잡담 한 줄 남기기']
    }
  };

  var STORE = 'ohai:v1:';
  var mapEl = document.getElementById('map');
  var viewMap = document.getElementById('view-map');
  var viewRoom = document.getElementById('view-room');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var motionBtn = document.getElementById('motion-toggle');
  var motionLabel = document.getElementById('motion-label');
  var savedTimer = null;

  /* ---------- storage ---------- */
  function safeGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(STORE + key);
      return raw === null ? fallback : raw;
    } catch (e) { return fallback; }
  }
  function safeSet(key, value) {
    try { window.localStorage.setItem(STORE + key, value); return true; }
    catch (e) { return false; }
  }
  function readTasks(id) {
    var raw = safeGet('tasks:' + id, null);
    if (raw === null) {
      var seeded = ROOMS[id].seeds.map(function (text, i) {
        return { id: 'seed-' + i, text: text, done: false };
      });
      safeSet('tasks:' + id, JSON.stringify(seeded));
      return seeded;
    }
    try {
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(function (t) { return t && typeof t.text === 'string'; }) : [];
    } catch (e) { return []; }
  }
  function writeTasks(id, list) { safeSet('tasks:' + id, JSON.stringify(list)); }
  function readMemo(id) { return safeGet('memo:' + id, ''); }
  function writeMemo(id, text) { safeSet('memo:' + id, text); }

  /* ---------- motion ---------- */
  function applyMotion(on) {
    mapEl.classList.toggle('is-paused', !on);
    motionBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    motionLabel.textContent = on ? '움직임 ON' : '움직임 OFF';
  }
  var motionOn = safeGet('motion', '1') !== '0';
  applyMotion(motionOn);
  motionBtn.addEventListener('click', function () {
    motionOn = !motionOn;
    safeSet('motion', motionOn ? '1' : '0');
    applyMotion(motionOn);
  });

  /* ---------- navigation ---------- */
  function setActiveTab(id) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-view') === (id || 'map');
      t.classList.toggle('is-active', on);
      if (on) { t.setAttribute('aria-current', 'page'); } else { t.removeAttribute('aria-current'); }
    });
  }

  function showMap() {
    viewRoom.hidden = true;
    viewRoom.innerHTML = '';
    viewMap.hidden = false;
    setActiveTab('map');
    document.title = '🐾 나의 AI 비서실 본부';
  }

  function showRoom(id) {
    var room = ROOMS[id];
    if (!room) { showMap(); return; }
    viewMap.hidden = true;
    viewRoom.hidden = false;
    viewRoom.innerHTML = '';
    viewRoom.appendChild(buildRoom(room));
    setActiveTab(id);
    document.title = room.name + ' · 🐾 나의 AI 비서실 본부';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function route() {
    var m = (location.hash || '').match(/^#\/room\/([a-z]+)/);
    if (m && ROOMS[m[1]]) { showRoom(m[1]); } else { showMap(); }
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var v = t.getAttribute('data-view');
      if (v === 'map') { location.hash = '#/map'; }
      else { location.hash = '#/room/' + v; }
      if (location.hash === '#/map' || !location.hash) { showMap(); }
    });
  });

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-room]');
    if (trigger && !viewMap.hidden) {
      e.preventDefault();
      location.hash = '#/room/' + trigger.getAttribute('data-room');
    }
  });

  window.addEventListener('hashchange', route);

  /* ---------- room view ---------- */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function avatarStack(room) {
    var wrap = el('div', 'room-avatar');
    wrap.style.setProperty('--tint', room.tint);
    wrap.textContent = room.cast[0].emoji;
    if (room.cast[1]) {
      var extra = document.createElement('i');
      extra.className = 'pair';
      extra.style.setProperty('--tone', '#c4718f');
      extra.textContent = room.cast[1].emoji;
      wrap.appendChild(extra);
    }
    return wrap;
  }

  function buildRoom(room) {
    var frag = document.createDocumentFragment();

    var top = el('div', 'room-top');
    var back = el('button', 'btn btn-ghost back', '🗺️ 전체 지도로');
    back.type = 'button';
    back.addEventListener('click', function () { location.hash = '#/map'; });
    top.appendChild(back);
    frag.appendChild(top);

    var hero = el('div', 'room-hero');
    hero.style.setProperty('--tint', room.tint);
    hero.style.setProperty('--tint-soft', room.tintSoft);
    hero.style.setProperty('--glyph', room.glyph);
    hero.appendChild(avatarStack(room));

    var copy = el('div', 'room-hero-copy');
    copy.appendChild(el('p', 'eyebrow', room.glyph + ' ' + room.name));
    copy.appendChild(el('h2', null, room.title));
    var roleLine = room.cast.length > 1
      ? room.cast.map(function (c) { return c.name; }).join(' · ') + ' — ' + room.role
      : room.cast[0].name + ' — ' + room.cast[0].role;
    copy.appendChild(el('p', 'room-role', roleLine));
    copy.appendChild(el('p', 'room-quote', room.quote));
    hero.appendChild(copy);

    var notion = el('a', 'btn btn-primary', '↗ 노션 페이지 바로 열기');
    notion.href = room.notion.url;
    notion.target = '_blank';
    notion.rel = 'noopener';
    notion.setAttribute('aria-label', room.notion.label + ' 노션 페이지 새 창에서 열기');
    hero.appendChild(notion);
    frag.appendChild(hero);

    var panels = el('div', 'panels');
    panels.appendChild(buildTasks(room));
    panels.appendChild(buildMemo(room));
    frag.appendChild(panels);

    frag.appendChild(el('p', 'link-note', '노션 링크는 ' + room.notion.label + ' 페이지로 이동하며, 본인의 노션 로그인 상태에서만 열립니다.'));
    frag.appendChild(el('p', 'privacy', '🔒 체크 표시와 메모, 직접 추가한 할 일은 이 브라우저에만 저장돼요. 비서실 웹페이지에는 개인정보가 담기지 않아요.'));

    return frag;
  }

  function buildTasks(room) {
    var panel = el('section', 'panel');
    var head = el('div', 'panel-head');
    head.appendChild(el('h3', null, '✅ 오늘의 체크리스트'));
    var count = el('span', 'count', '');
    head.appendChild(count);
    panel.appendChild(head);
    panel.appendChild(el('p', 'panel-hint', '이 방에서 챙길 일을 적어 두세요. 완료하면 체크만 하면 됩니다.'));

    var form = el('form', 'task-form');
    var input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 120;
    input.placeholder = '할 일을 적어 두세요';
    input.setAttribute('aria-label', '새 할 일');
    var add = el('button', null, '추가');
    add.type = 'submit';
    form.appendChild(input);
    form.appendChild(add);
    panel.appendChild(form);

    var list = el('ul', 'tasks');
    panel.appendChild(list);
    var empty = el('p', 'empty', '아직 할 일이 없어요. 위에 적으면 여기에 쌓여요.');
    panel.appendChild(empty);

    function render() {
      var tasks = readTasks(room.id);
      list.innerHTML = '';
      tasks.forEach(function (t) {
        var li = el('li', 'task' + (t.done ? ' done' : ''));
        var label = el('label');
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !!t.done;
        cb.setAttribute('aria-label', t.text + ' 완료');
        cb.addEventListener('change', function () {
          var now = readTasks(room.id).map(function (x) {
            return x.id === t.id ? { id: x.id, text: x.text, done: cb.checked } : x;
          });
          writeTasks(room.id, now);
          li.classList.toggle('done', cb.checked);
          updateCount();
        });
        label.appendChild(cb);
        label.appendChild(el('span', 'task-text', t.text));
        li.appendChild(label);
        var del = el('button', 'task-del', '✕');
        del.type = 'button';
        del.setAttribute('aria-label', '삭제: ' + t.text);
        del.title = '삭제';
        del.addEventListener('click', function () {
          var now = readTasks(room.id).filter(function (x) { return x.id !== t.id; });
          writeTasks(room.id, now);
          render();
        });
        li.appendChild(del);
        list.appendChild(li);
      });
      empty.hidden = tasks.length > 0;
      updateCount();
    }

    function updateCount() {
      var tasks = readTasks(room.id);
      var done = tasks.filter(function (t) { return t.done; }).length;
      count.textContent = tasks.length ? done + '/' + tasks.length + ' 완료' : '0개';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) { input.focus(); return; }
      var tasks = readTasks(room.id);
      tasks.push({ id: 't' + Date.now() + Math.random().toString(36).slice(2, 6), text: text, done: false });
      writeTasks(room.id, tasks);
      input.value = '';
      render();
      input.focus();
    });

    render();
    return panel;
  }

  function buildMemo(room) {
    var panel = el('section', 'panel');
    var head = el('div', 'panel-head');
    head.appendChild(el('h3', null, '📝 간단 메모장'));
    panel.appendChild(head);
    panel.appendChild(el('p', 'panel-hint', '떠오른 생각을 짧게 남겨 두세요. 입력하는 대로 저장됩니다.'));

    var area = document.createElement('textarea');
    area.className = 'memo';
    area.placeholder = '예) 내일 오전에 확인할 것, 문득 떠오른 아이디어…';
    area.value = readMemo(room.id);
    area.setAttribute('aria-label', room.name + ' 메모');
    panel.appendChild(area);

    var foot = el('div', 'memo-foot');
    var status = el('span', 'memo-status', '이 브라우저에만 저장돼요');
    foot.appendChild(status);
    panel.appendChild(foot);

    var timer = null;
    area.addEventListener('input', function () {
      var value = area.value;
      status.textContent = '저장 중…';
      status.classList.remove('saved');
      clearTimeout(timer);
      timer = setTimeout(function () {
        var ok = writeMemo(room.id, value);
        status.textContent = ok ? '저장됨 ✓' : '저장할 수 없어요 (브라우저 저장 차단)';
        status.classList.toggle('saved', ok);
      }, 260);
    });

    return panel;
  }

  /* ---------- start ---------- */
  route();
})();
