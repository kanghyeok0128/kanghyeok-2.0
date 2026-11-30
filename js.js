(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ===== 설정 : 실제 매장 정보로 바꾸세요 ===== */
  const HOURS = { weekday: [11, 22], weekend: [11, 23], closedDay: 1 }; // 시 단위, closedDay: 0=일 … 6=토, null이면 연중무휴
  const SLOTS = ['11:30', '12:30', '13:30', '17:30', '18:30', '19:30', '20:30'];
  const ADDRESS = '레스토랑 주소 문구';
  const DISHES = [
    { n: '메뉴 이름 1', d: '메뉴 상세 설명 1', p: '00,000원', t: ['태그 1', '태그 2'] },
    { n: '메뉴 이름 2', d: '메뉴 상세 설명 2', p: '00,000원', t: ['태그 1'] },
    { n: '메뉴 이름 3', d: '메뉴 상세 설명 3', p: '00,000원', t: ['태그 1', '태그 3'] },
    { n: '메뉴 이름 4', d: '메뉴 상세 설명 4', p: '00,000원', t: ['태그 2'] },
    { n: '메뉴 이름 5', d: '메뉴 상세 설명 5', p: '00,000원', t: ['태그 1'] },
    { n: '메뉴 이름 6', d: '메뉴 상세 설명 6', p: '00,000원', t: ['태그 3'] }
  ];
  const GALLERY = ['갤러리 이미지 1', '갤러리 이미지 2', '갤러리 이미지 3', '갤러리 이미지 4'];

  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
  };
  const today = () => new Date().toDateString();

  /* ---------- 토스트 ---------- */
  const toastEl = $('#toast'); let tt;
  const toast = m => { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('show'), 2600); };

  /* ---------- 영업 상태 · 오늘 요일 강조 ---------- */
  (function status() {
    const now = new Date(), day = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
    const wk = day === 0 || day === 6, [s, e] = wk ? HOURS.weekend : HOURS.weekday;
    const open = day !== HOURS.closedDay && h >= s && h < e;
    const el = $('#openNow'); el.textContent = open ? '지금 영업 중' : '영업 종료'; el.classList.toggle('open', open);
    const rows = $$('.hours tr'); const r = day === HOURS.closedDay ? rows[2] : rows[wk ? 1 : 0];
    r && r.classList.add('today');
  })();

  /* ---------- 모달 ---------- */
  const modal = $('#modal'), body = $('#modal-body'), overlay = $('#overlay'), drawer = $('#drawer');
  let lastFocus = null, lb = 0;
  const lbHtml = () => `<div class="lb-wrap"><div class="ph big" style="font-size:18px">${GALLERY[lb]}</div>
    <button class="lb-nav l" data-lb="-1" aria-label="이전">‹</button><button class="lb-nav r" data-lb="1" aria-label="다음">›</button></div>`;
  const fld = (id, label, type = 'text', ph = '') => `<label>${label}<input id="${id}" type="${type}" placeholder="${ph}" autocomplete="off"><small data-err="${id}"></small></label>`;

  let res = { date: '', time: '', guests: 2 };
  const reserveHtml = () => {
    const d = new Date(), min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return `<h3>예약하기</h3><p>예약 안내 문구</p>
    <form class="form" data-form="reserve" novalidate>
      <div class="two"><label>날짜<input id="r-date" type="date" min="${min}" value="${res.date}"><small data-err="r-date"></small></label>
      <label>인원<div class="step"><button type="button" data-step="-1">−</button><b id="r-g">${res.guests}</b><button type="button" data-step="1">+</button></div></label></div>
      <label>시간<div class="slots" id="slots"></div><small data-err="r-time"></small></label>
      <div class="two">${fld('r-name', '이름')}${fld('r-tel', '연락처', 'tel', '010-0000-0000')}</div>
      <label>요청사항 (선택)<input id="r-note" placeholder="요청사항 입력"></label>
      <button class="btn" type="submit">예약 확인</button></form>`;
  };
  function drawSlots() {
    const box = $('#slots'); if (!box) return;
    const dv = $('#r-date').value, isToday = dv && new Date(dv).toDateString() === new Date().toDateString(), n = new Date();
    box.innerHTML = '';
    SLOTS.forEach(t => {
      const [h, m] = t.split(':').map(Number), past = isToday && (h + m / 60 <= n.getHours() + n.getMinutes() / 60);
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.disabled = past;
      if (res.time === t && !past) b.classList.add('on');
      b.onclick = () => { res.time = t; $$('button', box).forEach(x => x.classList.toggle('on', x === b)); };
      box.append(b);
    });
  }

  const content = {
    welcome: () => `<p class="meta">이벤트 안내</p><h3>이벤트 팝업 제목</h3><p>이벤트 설명 1</p>
      <button class="btn" data-open="reserve">예약하기</button>
      <div style="display:flex;justify-content:space-between;margin-top:22px;font-size:12px;color:var(--muted)"><label><input type="checkbox" id="today"> 오늘 하루 보지 않기</label><button data-action="close">닫기</button></div>`,
    story: () => `<p class="meta">브랜드 스토리</p><h3>스토리 제목</h3><p>스토리 상세 설명 1</p><p>스토리 상세 설명 2</p><p>스토리 상세 설명 3</p>`,
    reserve: reserveHtml,
    gallery: () => lbHtml()
  };

  function open(key, opts = {}) {
    const html = opts.html || (content[key] && content[key]()); if (!html) return;
    lastFocus = document.activeElement; closeDrawer(true);
    body.innerHTML = html; modal.classList.toggle('wide', !!opts.wide);
    overlay.hidden = false; requestAnimationFrame(() => overlay.classList.add('show'));
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
    if (key === 'reserve') { drawSlots(); $('#r-date').addEventListener('change', drawSlots); }
  }
  function close() {
    if ($('#today', body)?.checked) store.set('eventHide', today());
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); closeDrawer(true);
    overlay.classList.remove('show'); setTimeout(() => { if (!overlay.classList.contains('show')) overlay.hidden = true; }, 300);
    document.body.classList.remove('lock'); lastFocus && lastFocus.focus && lastFocus.focus();
  }
  function closeDrawer(silent) { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); if (!silent) { overlay.classList.remove('show'); setTimeout(() => overlay.hidden = true, 300); document.body.classList.remove('lock'); } }
  function openDrawer() { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); overlay.hidden = false; requestAnimationFrame(() => overlay.classList.add('show')); document.body.classList.add('lock'); }

  /* ---------- 폼 검증 ---------- */
  const err = (id, msg) => { const el = $('#' + id), s = $(`[data-err="${id}"]`); el && el.classList.toggle('err', !!msg); s && (s.textContent = msg || ''); return !msg; };
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
    if (f.dataset.form === 'news') {
      const ok = /^\S+@\S+\.\S+$/.test($('#n-mail').value);
      if (!ok) return toast('이메일 형식을 확인해 주세요.');
      f.reset(); return toast('구독이 완료되었습니다.');
    }
    if (f.dataset.form === 'reserve') {
      res.date = $('#r-date').value;
      const ok = [err('r-date', res.date ? '' : '날짜를 선택해 주세요.'),
        err('r-time', res.time ? '' : '시간을 선택해 주세요.'),
        err('r-name', $('#r-name').value.trim() ? '' : '이름을 입력해 주세요.'),
        err('r-tel', /^[0-9\-\s]{9,13}$/.test($('#r-tel').value) ? '' : '연락처를 확인해 주세요.')].every(Boolean);
      if (!ok) return;
      const rows = [['날짜', res.date], ['시간', res.time], ['인원', res.guests + '명'], ['예약자', $('#r-name').value.trim()], ['연락처', $('#r-tel').value]];
      body.innerHTML = `<h3>예약이 접수되었습니다</h3><p>예약 완료 안내 문구</p><div class="sum">${rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div><button class="btn" data-action="close">확인</button>`;
      res = { date: '', time: '', guests: 2 };
    }
  });

  /* ---------- 클릭 이벤트 위임 ---------- */
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); open(o.dataset.open); return; }
    const st = e.target.closest('[data-step]');
    if (st) { res.guests = Math.min(12, Math.max(1, res.guests + +st.dataset.step)); $('#r-g').textContent = res.guests; return; }
    const lbn = e.target.closest('[data-lb]');
    if (lbn) { lb = (lb + +lbn.dataset.lb + GALLERY.length) % GALLERY.length; body.innerHTML = lbHtml(); return; }
    const g = e.target.closest('[data-img]'); if (g) { lb = +g.dataset.img; open('gallery', { wide: true }); return; }
    const fav = e.target.closest('.fav');
    if (fav) { e.stopPropagation(); fav.classList.toggle('on'); fav.textContent = fav.classList.contains('on') ? '♥' : '♡'; updateFav(); return; }
    const dish = e.target.closest('[data-dish]');
    if (dish) { const d = DISHES[+dish.dataset.dish]; open('', { html: `<div class="ph big" style="margin-bottom:20px">${d.n} 이미지</div><div class="tags">${d.t.map(t => `<span>${t}</span>`).join('')}</div><h3>${d.n}</h3><span class="price">${d.p}</span><p>${d.d}</p><button class="btn" data-open="reserve">예약하고 맛보기</button>` }); return; }
    const a = e.target.closest('[data-action]'); if (!a) return;
    if (a.dataset.action === 'close') close();
    if (a.dataset.action === 'menu') openDrawer();
    if (a.dataset.action === 'copy') { try { navigator.clipboard.writeText(ADDRESS).then(() => toast('주소가 복사되었습니다.'), () => toast('복사하지 못했습니다.')); } catch { toast('복사하지 못했습니다.'); } }
  });
  overlay.addEventListener('click', close);
  drawer.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
    if (modal.classList.contains('open') && $('.lb-wrap', body)) {
      if (e.key === 'ArrowRight') $('[data-lb="1"]', body).click();
      if (e.key === 'ArrowLeft') $('[data-lb="-1"]', body).click();
    }
  });

  /* ---------- 메뉴 탭 · 찜 ---------- */
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
    $$('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    $$('.m-grid article').forEach(a => a.hidden = b.dataset.tab !== 'all' && a.dataset.type !== b.dataset.tab);
  }));
  function updateFav() {
    const n = $$('.fav.on').length;
    $('#favNote').textContent = n ? `찜한 메뉴 ${n}개 · 예약할 때 참고하세요.` : '';
  }

  /* ---------- 후기 자동 전환 ---------- */
  const revs = $$('.rev'), dots = $$('.dots button'); let ri = 0, rt;
  const showRev = n => {
    ri = (n + revs.length) % revs.length;
    revs.forEach((r, i) => r.classList.toggle('on', i === ri)); dots.forEach((d, i) => d.classList.toggle('on', i === ri));
  };
  const startRev = () => { clearInterval(rt); rt = setInterval(() => showRev(ri + 1), 5500); };
  dots.forEach((d, i) => d.addEventListener('click', () => { showRev(i); startRev(); })); startRev();

  /* ---------- 스크롤 효과 ---------- */
  const header = $('#header'), prog = $('.progress'), topBtn = $('#topBtn');
  const links = $$('nav a'), secs = links.map(a => $(a.getAttribute('href')));
  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    header.classList.toggle('small', y > 60); prog.style.width = (h > 0 ? y / h * 100 : 0) + '%'; topBtn.classList.toggle('show', y > 600);
    let c = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) c = i; });
    links.forEach((a, i) => a.classList.toggle('cur', i === c));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  topBtn.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  $$('.sec-h,.m-grid article,.g-grid .ph').forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- 첫 방문 이벤트 팝업 ---------- */
  if (store.get('eventHide') !== today()) setTimeout(() => open('welcome'), 1500);
})();
