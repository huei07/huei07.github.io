// The standalone game and local previews must never send analytics.
(() => {
  const home = document.getElementById('welcome');
  if (!home || location.origin !== 'https://huei07.github.io') return;

  // Count once per visible top-level page load, independent of the optional GA4 tag.
  // A fixed POST body only. No client ID, cookies, query, referrer or retries.
  if (window.top === window && ['/', '/index.html'].includes(location.pathname)) {
    function countView() {
      if (document.visibilityState !== 'visible' || document.prerendering) return;
      document.removeEventListener('visibilitychange', countView);
      document.removeEventListener('prerenderingchange', countView);
      try {
        fetch('https://script.google.com/macros/s/AKfycbzR6Fc0Hucf05eJCuEm0U9zaFJWlMqG3YEMvds5yrsNDyfmIQ68jTK1q5TSmwIKgw4/exec', {
          method: 'POST', body: 'pirka-home-v1', mode: 'no-cors',
          credentials: 'omit', referrerPolicy: 'no-referrer',
          redirect: 'follow', keepalive: true
        }).catch(() => {});
      } catch { /* Counting must not block the page or its controls. */ }
    }
    document.addEventListener('visibilitychange', countView);
    document.addEventListener('prerenderingchange', countView);
    countView();
  }

  const id = 'G-5QGLTG6JMM';
  const key = 'pirka.analytics.v1';
  const disabled = 'ga-disable-' + id;
  let choice = null;
  let started = false;
  try { choice = localStorage.getItem(key); } catch {}

  function gtag() { window.dataLayer.push(arguments); }
  function start() {
    window[disabled] = false;
    if (started) return;
    started = true;
    // Retain campaign attribution without copying arbitrary queries or fragments.
    const page = new URL(location.pathname, location.origin);
    const query = new URLSearchParams(location.search);
    for (const name of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
      const value = query.get(name);
      if (value && /^[a-z0-9_-]{1,64}$/i.test(value)) page.searchParams.set(name, value);
    }
    let source = '';
    try { source = new URL(document.referrer).origin; } catch {}
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', id, {
      page_location: page.href, page_referrer: source, cookie_domain: 'none',
      allow_google_signals: false, allow_ad_personalization_signals: false
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  function apply(value) {
    choice = value;
    if (choice === 'yes') start();
    else {
      window[disabled] = true;
      for (const cookie of ['_ga', '_ga_' + id.slice(2)]) {
        document.cookie = cookie + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      }
    }
    render();
  }
  function choose(value) {
    try { localStorage.setItem(key, value); } catch {}
    apply(value);
    settings.focus({preventScroll: true});
  }
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) apply(e.newValue);
  });

  function record(name) {
    if (choice === 'yes') gtag('event', name, {send_to: id});
  }
  // The 3D loader removes #boot after drawing the first frame. A failed load only hides it.
  const boot = document.getElementById('boot');
  if (boot) {
    const observer = new MutationObserver(() => {
      if (boot.isConnected) return;
      observer.disconnect();
      record('walk_start');
    });
    observer.observe(boot.parentNode, {childList: true});
  }
  function storeClick(e) {
    if (e.button !== (e.type === 'auxclick' ? 1 : 0)) return;
    const link = e.target.closest('a[href]');
    if (!link || link.origin !== 'https://play.google.com' || link.pathname !== '/store/apps/details') return;
    const app = new URLSearchParams(link.search).get('id');
    if (app === 'com.satokichi.pirka.suberu') record('play_suberu');
    if (app === 'com.satokichi.pirka.yukiakari') record('play_yukiakari');
  }
  document.addEventListener('click', storeClick, true);
  document.addEventListener('auxclick', storeClick, true);

  const css = document.createElement('style');
  css.textContent = `
    #welcome{bottom:var(--notice-height,0px)}
    #welcome[hidden]~#analytics-notice,#analytics-notice[hidden]{display:none}
    #analytics-notice{position:fixed;inset:auto 0 0;display:flex;flex-wrap:wrap;align-items:center;
      justify-content:center;gap:6px 16px;padding:8px 14px calc(8px + env(safe-area-inset-bottom));
      background:#111f39;color:#f4f7ff;font-size:12px;line-height:1.5;font-weight:500}
    #analytics-notice a,#welcome footer .analytics-settings{color:#ffdfa0;text-decoration:underline;text-underline-offset:3px}
    #analytics-notice div{display:flex;gap:10px}
    #analytics-notice button{border:1px solid #acc1da;border-radius:24px;padding:6px 16px;min-height:36px;font-weight:700}
    #analytics-notice button:hover{background:#324566}
    @media(max-width:650px){#welcome footer>span{display:none}#welcome footer{gap:3vw}
      #welcome footer a span{display:none}#welcome footer a b{display:inline}}
    @media(max-height:490px) and (orientation:landscape){
      #analytics-notice{flex-wrap:nowrap;font-size:11px}#analytics-notice div{flex:none}
      #analytics-notice button{padding:4px 9px}}
  `;
  document.head.append(css);
  const bar = document.createElement('aside');
  bar.id = 'analytics-notice';
  bar.innerHTML = '<span><span></span> <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer"></a></span><div><button></button><button></button></div>';
  const [deny, allow] = bar.querySelectorAll('button');
  const settings = document.createElement('button');
  settings.className = 'analytics-settings';
  settings.setAttribute('aria-controls', bar.id);
  settings.onclick = () => { display(true); deny.focus(); };
  deny.onclick = () => choose('no');
  allow.onclick = () => choose('yes');
  function size() {
    home.style.setProperty('--notice-height', bar.offsetHeight + 'px');
  }
  function display(open) {
    bar.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
    size();
  }
  function render() {
    const ja = document.documentElement.lang === 'ja';
    const label = ja ? 'アクセス解析' : 'Analytics';
    settings.textContent = label;
    bar.setAttribute('aria-label', label);
    bar.querySelector('span span').textContent = ja
      ? '表示回数はCookieなしで集計します。Google アナリティクスのCookieで訪問者数・散策開始・ストアへの移動も集計していいですか？'
      : 'We count views without cookies. May we also use Google Analytics cookies to measure visitors, 3D starts and store clicks?';
    bar.querySelector('a').textContent = ja ? 'Googleのデータ利用' : 'How Google uses data';
    deny.textContent = ja ? '許可しない' : 'Decline';
    allow.textContent = ja ? '許可する' : 'Allow';
    home.querySelector('footer')?.append(settings);
    display(choice !== 'yes' && choice !== 'no');
  }
  document.body.append(bar);
  new ResizeObserver(size).observe(bar);
  new MutationObserver(render).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  render();
  if (choice === 'yes') start();
})();
