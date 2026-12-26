/* eslint-disable no-undef -- 브라우저에서 그대로 부르는 파일 */
// 스토브판(stove.html) 전용. 다른 판은 이 파일을 부르지 않는다.
// 스토브 약관은 동의 없는 수집을 막는다. 이용자가 '보내기'를 고르기 전에는 아무것도 보내지 않게
// 지표 도구(createMetrics)를 감싸고, 첫 화면에서 한 번 묻는다. 게임보다 먼저 불러야 한다.
(() => {
  'use strict';
  const T = {
    ko: ['난이도와 오류를 고치는 데 쓸 익명 플레이 통계를 구글 애널리틱스로 보내도 될까요?', '보내기', '안 보내기', '개인정보 안내'],
    en: ['May we send anonymous play statistics to Google Analytics to fix difficulty and errors?', 'Send', "Don't send", 'Privacy'],
  };
  let make;
  Object.defineProperty(globalThis, 'createMetrics', {
    configurable: true,
    get: () => make,
    set(create) {
      make = config => {
        const box = config.game + '.metrics', mark = config.game + '.stove-asked';
        const answered = () => { try { localStorage.setItem(mark, '1'); } catch { /* 저장이 막힌 브라우저 */ } };
        let asked, key = config.key;
        try {
          const d = JSON.parse(localStorage.getItem(box)) || {}, was = localStorage.getItem(mark);
          asked = was === '1' || (was === null && typeof d.on === 'boolean');   // 설정에서 이미 고른 사람에게는 다시 묻지 않는다
          if (!asked) { d.on = false; localStorage.setItem(box, JSON.stringify(d)); localStorage.setItem(mark, '0'); }
        } catch { key = ''; asked = true; }   // 답을 저장할 수 없으면 묻지도 보내지도 않는다
        const m = create({ ...config, key, edition: 'stove' }), choose = m.choose;
        m.choose = yes => { asked = true; answered(); choose(yes); };
        if (m.ready && !asked) ask(m, config.lang || (() => document.documentElement.lang), () => asked);
        return m;
      };
    },
  });
  function ask(m, lang, done) {
    const el = document.createElement('div'); let shown = '';
    el.id = 'askStats'; el.setAttribute('role', 'group');
    for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'mousedown']) el.addEventListener(type, e => e.stopPropagation());
    const draw = l => {
      const [text, yes, no, info] = T[l]; el.lang = l; el.textContent = text;
      const row = document.createElement('div');
      const add = (label, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', act); row.append(b); };
      add(yes, () => m.choose(true)); add(no, () => m.choose(false)); add(info, () => open('privacy.html', '_blank', 'noopener'));
      el.append(row);
    };
    // 첫 화면에서만 보인다. 답하지 않고 시작하면 '안 보내기'와 같고, 다음에 다시 묻는다.
    const timer = setInterval(tick, 200);
    function tick() {
      if (done()) { clearInterval(timer); el.remove(); return; }
      const l = String(lang()).startsWith('ko') ? 'ko' : 'en';
      if (l !== shown) draw(shown = l);
      el.hidden = !document.querySelector(globalThis.STOVE_TITLE);
      if (!el.isConnected && document.body) document.body.append(el);
    }
    tick();
  }
})();
