(() => {
  if (location.protocol === 'file:') return;
  const id = 'G-GHN5KE9BVT';
  const key = 'forkedstack-analytics';
  const lifetime = 180 * 86400;
  const pref = () => document.cookie.split('; ').find(x => x.startsWith(key + '='))?.split('=')[1];
  const ui = document.createElement('div');
  ui.innerHTML = `
    <style>
      #fs-settings {color:inherit;background:none;border:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:6px 0}
      #fs-consent {position:fixed;bottom:16px;right:16px;box-sizing:border-box;width:min(400px, calc(100% - 32px));z-index:1000;background:rgba(16,22,32,0.88);backdrop-filter:blur(18px) saturate(165%);-webkit-backdrop-filter:blur(18px) saturate(165%);color:#f8fafc;padding:18px 20px;border:1px solid rgba(192,216,255,0.18);border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.08),0 20px 48px -12px rgba(0,0,0,0.75);font:14.5px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;max-height:80vh;overflow:auto;opacity:1;transform:translateY(0) scale(1);transition:opacity 180ms cubic-bezier(0.23,1,0.32,1),transform 180ms cubic-bezier(0.23,1,0.32,1)}
      @starting-style {#fs-consent {opacity:0;transform:translateY(12px) scale(0.98)}}
      #fs-consent[data-closing="true"] {opacity:0;transform:translateY(10px) scale(0.98);pointer-events:none}
      #fs-consent strong {display:block;font:700 15.5px/1.3 "Space Grotesk",system-ui,sans-serif;letter-spacing:-0.02em;margin-bottom:4px}
      #fs-consent p {margin:0;color:#cbd5e1}
      #fs-consent a {color:#34d399;font-weight:600;text-underline-offset:3px}
      #fs-consent .fs-actions {display:flex;gap:10px;margin-top:14px}
      #fs-consent button {flex:1;min-height:40px;background:#34d399;color:#041017;border:none;border-radius:10px;padding:9px 12px;font:700 13.5px system-ui,sans-serif;cursor:pointer;transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 140ms ease}
      #fs-consent button:active {transform:scale(0.97)}
      @media (hover:hover) and (pointer:fine) {#fs-consent button:hover {background:#6ee7b7}}
      @media (prefers-reduced-transparency:reduce) {#fs-consent {background:#111620;backdrop-filter:none;-webkit-backdrop-filter:none}}
      @media (prefers-reduced-motion:reduce) {#fs-consent,#fs-consent button {transition:none;transform:none}}
      @media print {#fs-consent,#fs-settings{display:none}}
    </style>
    <button type="button" id="fs-settings">Privacy &amp; analytics settings</button>
    <section hidden id="fs-consent" aria-label="Analytics cookies">
      <strong>Allow analytics cookies?</strong>
      <p>Google Analytics measures visits and traffic sources without analytics cookies. Allow cookies to help us distinguish sessions and measure plays and clicks. <a href="/privacy.html" target="_blank" rel="noopener">Privacy details</a></p>
      <div class="fs-actions"><button type="button" id="fs-no">Decline</button><button type="button" id="fs-yes">Allow</button></div>
    </section>`;
  (document.querySelector('.site-footer-links') || document.querySelector('.site-footer') || document.body).append(ui);
  const panel = ui.querySelector('#fs-consent');
  const settings = ui.querySelector('#fs-settings');
  settings.onclick = () => {
    delete panel.dataset.closing;
    panel.hidden = false;
    ui.querySelector('#fs-no').focus();
  };
  let active = pref() === 'yes';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
  if (active) gtag('consent', 'update', {analytics_storage:'granted'});
  gtag('js', new Date());
  gtag('config', id, {allow_google_signals:false, allow_ad_personalization_signals:false,
    cookie_domain:location.hostname, cookie_expires:lifetime, cookie_update:false});
  const script = document.createElement('script');
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  script.async = true;
  document.head.append(script);
  const track = (name, data = {}) => {
    if (active && pref() === 'yes') gtag('event', name, data);
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.pathname.endsWith('/ForkedStack-Voice-Kit.zip')) track('kit_download_click');
    else if (link.hostname === 'ig.me') track('contact_click');
    else if (link.pathname.endsWith('/START-HERE.html')) track('guide_open');
    else if (['github.com','huggingface.co','docs.n8n.io'].includes(link.hostname)) track('tool_click', {tool_path:link.pathname});
  });
  const seen = new Set();
  for (const ev of ['playing', 'ended']) {
    document.addEventListener(ev, event => {
      const media = event.target;
      if (!(media instanceof HTMLMediaElement)) return;
      const ep = media.dataset.episode;
      const tag = ev + ':' + (ep || 'sample');
      if (seen.has(tag)) return;
      seen.add(tag);
      const prefix = media.tagName === 'VIDEO' ? 'episode_' : 'sample_';
      track(prefix + (ev === 'playing' ? 'play' : 'complete'), ep ? {episode: ep} : {});
    }, true);
  }
  function choose(value) {
    document.cookie = key + '=' + value + '; Path=/; Max-Age=' + lifetime + '; SameSite=Lax; Secure';
    panel.dataset.closing = 'true';
    setTimeout(() => { panel.hidden = true; delete panel.dataset.closing; }, 170);
    active = value === 'yes';
    gtag('consent', 'update', {analytics_storage:active ? 'granted' : 'denied'});
    if (!active) {
      for (const name of ['_ga','_ga_' + id.slice(2)]) {
        document.cookie = name + '=; Path=/; Max-Age=0';
        document.cookie = name + '=; Path=/; Domain=' + location.hostname + '; Max-Age=0';
      }
    }
  }
  ui.querySelector('#fs-yes').onclick = () => choose('yes');
  ui.querySelector('#fs-no').onclick = () => choose('no');
  if (!active && pref() !== 'no') panel.hidden = false;
  addEventListener('pageshow', event => {
    if (event.persisted && active !== (pref() === 'yes')) location.reload();
  });
})();
