(() => {
  if (location.protocol === 'file:') return;
  const id = 'G-GHN5KE9BVT';
  const key = 'forkedstack-analytics';
  const lifetime = 180 * 86400;
  const pref = () => document.cookie.split('; ').find(x => x.startsWith(key + '='))?.split('=')[1];
  const ui = document.createElement('div');
  ui.innerHTML = `
    <style>
      #fs-settings {color:inherit;background:none;border:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:10px 0}
      #fs-consent {position:fixed;bottom:12px;right:12px;box-sizing:border-box;width:min(410px, 100% - 24px);z-index:1000;background:#10181b;color:white;padding:18px;border:1px solid #57746a;border-radius:16px;box-shadow:0 12px 36px #0008;font:15px/1.45 system-ui;max-height:80vh;overflow:auto}
      #fs-consent a {color:#58edbd;text-underline-offset:3px}
      #fs-consent div {display:flex;gap:12px;margin-top:12px}
      #fs-consent button {flex:1;min-height:40px;background:#cef6e7;color:#091715;border:none;border-radius:8px;padding:10px;font:600 14px system-ui;cursor:pointer}
      @media print {#fs-consent,#fs-settings{display:none}}
    </style>
    <button type="button" id="fs-settings">Privacy &amp; analytics settings</button>
    <section hidden id="fs-consent" aria-label="Analytics cookies">
      <strong>Allow analytics cookies?</strong><br>
      Google Analytics measures visits and traffic sources without analytics cookies. Allow cookies to help us distinguish sessions and measure plays and clicks.
      <a href="/privacy.html" target="_blank" rel="noopener">Privacy details</a>
      <div><button type="button" id="fs-no">Decline</button><button type="button" id="fs-yes">Allow</button></div>
    </section>`;
  (document.querySelector('.site-footer-links') || document.querySelector('.site-footer') || document.body).append(ui);
  const panel = ui.querySelector('#fs-consent');
  const settings = ui.querySelector('#fs-settings');
  settings.onclick = () => {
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
    panel.hidden = true;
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
