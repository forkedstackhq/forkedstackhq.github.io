(() => {
  if (location.protocol === 'file:') return;
  const id = 'G-GHN5KE9BVT';
  const key = 'forkedstack-analytics';
  const lifetime = 180 * 86400;
  const pref = () => document.cookie.split('; ').find(x => x.startsWith(key + '='))?.split('=')[1];
  const ui = document.createElement('div');
  ui.innerHTML = `
    <style>
      #fs-settings {color:inherit;background:none;border:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:44px;padding:0}
      #fs-consent {position:fixed;bottom:18px;right:18px;box-sizing:border-box;width:min(380px, calc(100% - 36px));z-index:1000;background:var(--consent-bg, rgba(17,22,34,0.94));backdrop-filter:blur(16px) saturate(140%);-webkit-backdrop-filter:blur(16px) saturate(140%);color:var(--consent-ink, #f8fafc);padding:16px;border:1px solid var(--consent-line, rgba(255,255,255,0.14));border-radius:24px;box-shadow:0 18px 40px -16px rgba(0,0,0,0.55);font:13.5px/1.55 "Plus Jakarta Sans",system-ui,sans-serif;max-height:80vh;overflow:auto;opacity:1;transform:translateY(0) scale(1);transition:opacity 180ms cubic-bezier(0.23,1,0.32,1),transform 180ms cubic-bezier(0.23,1,0.32,1)}
      @starting-style {#fs-consent {opacity:0;transform:translateY(12px) scale(0.98)}}
      #fs-consent[data-closing="true"] {opacity:0;transform:translateY(10px) scale(0.98);pointer-events:none}
      #fs-consent strong {display:block;font:700 14.5px/1.3 "Space Grotesk",system-ui,sans-serif;letter-spacing:-0.02em;margin-bottom:5px}
      #fs-consent p {margin:0;color:var(--consent-ink-2, #aeb6c4)}
      #fs-consent a {color:inherit;padding:14px 0;font-weight:600;text-underline-offset:3px}
      #fs-consent .fs-actions {display:flex;gap:8px;margin-top:14px}
      #fs-consent button {flex:1;min-height:44px;background:var(--consent-key, #1a202d);color:inherit;border:1px solid var(--consent-line, rgba(255,255,255,0.14));border-radius:8px;padding:7px 12px;font:600 12.5px system-ui,sans-serif;cursor:pointer;transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 150ms ease,color 150ms ease}
      #fs-consent button:active {transform:scale(0.97)}
      @media (min-width:821px) {.site-footer #fs-consent {left:18px;right:auto}}
      @media (hover:hover) and (pointer:fine) {#fs-consent button:hover {border-color:currentColor}}
      @media (prefers-reduced-transparency:reduce) {#fs-consent {background:var(--consent-solid, #111622);backdrop-filter:none;-webkit-backdrop-filter:none}}
      @media (prefers-reduced-motion:reduce) {#fs-consent,#fs-consent button {transition:none;transform:none}}
      @media print {#fs-consent,#fs-settings{display:none}}
    </style>
    <button type="button" id="fs-settings">Analytics settings</button>
    <section hidden id="fs-consent" aria-label="Analytics cookies">
      <strong>Allow analytics cookies?</strong>
      <p>Google Analytics measures visits without cookies. Allow cookies to help distinguish sessions and measure reel plays and outbound clicks. <a href="/privacy.html" target="_blank" rel="noopener">Privacy</a></p>
      <div class="fs-actions"><button type="button" id="fs-no">Decline</button><button type="button" id="fs-yes">Allow</button></div>
    </section>`;
  (document.querySelector('.site-footer-links') || document.querySelector('.site-footer') || document.body).append(ui);
  const panel = ui.querySelector('#fs-consent');
  const settings = ui.querySelector('#fs-settings');
  let closeTimer;
  settings.onclick = () => {
    clearTimeout(closeTimer);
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
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) document.head.append(script); // previews must not count as visits
  const track = (name, data = {}) => {
    if (active && pref() === 'yes') gtag('event', name, data);
  };
  document.addEventListener('fs:track', event => track(event.detail.name, event.detail.data));
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.pathname.endsWith('/ForkedStack-Voice-Kit.zip')) track('kit_download_click');
    else if (link.hostname === 'ig.me' || link.hasAttribute('data-studio-cta')) track('contact_click');
    else if (link.pathname.endsWith('/START-HERE.html')) track('guide_open');
    else if (['github.com','huggingface.co','docs.n8n.io'].includes(link.hostname)) track('tool_click', {tool_path:link.pathname});
  });
  const seen = new Set();
  for (const ev of ['playing', 'volumechange', 'ended']) {
    document.addEventListener(ev, event => {
      const media = event.target;
      if (!active || !(media instanceof HTMLMediaElement) || media.muted) return;
      if (ev === 'volumechange' && media.paused) return;
      const kind = ev === 'ended' ? 'complete' : 'play';
      const ep = media.dataset.episode;
      const tag = kind + ':' + (ep || 'sample');
      if (seen.has(tag)) return;
      seen.add(tag);
      const prefix = media.tagName === 'VIDEO' ? 'episode_' : 'sample_';
      track(prefix + kind, ep ? {episode: ep} : {});
    }, true);
  }
  function choose(value) {
    document.cookie = key + '=' + value + '; Path=/; Max-Age=' + lifetime + '; SameSite=Lax; Secure';
    panel.dataset.closing = 'true';
    closeTimer = setTimeout(() => { panel.hidden = true; delete panel.dataset.closing; }, 170);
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
