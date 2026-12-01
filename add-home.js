/* "Add to home screen" for the YST.
 * Landing page: a button (#add-home) shown on phones only.
 *   - Android/Chrome: uses the browser's own install prompt (manifest start_url = screener/).
 *   - Anywhere that can't prompt (iPhone, Firefox, ...): goes to screener/?addhome
 *     and shows how to add it there, so the shortcut points at the screener.
 * Screener page: shows that how-to card when opened with ?addhome.
 */
(function () {
  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isPhone = isIOS || /Android|Mobi/.test(ua);
  var installed = window.matchMedia('(display-mode: minimal-ui), (display-mode: standalone)').matches ||
                  navigator.standalone === true;
  var deferred = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
  });

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  var SHARE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-3px">' +
    '<path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function showHowTo() {
    var steps = isIOS
      ? '<li>Tap the <strong>Share</strong> button ' + SHARE_ICON + ' in Safari.</li>' +
        '<li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>'
      : '<li>Open your browser’s <strong>menu</strong> (⋮).</li>' +
        '<li>Tap <strong>Add to Home screen</strong> (or <strong>Install app</strong>).</li>';
    var css = document.createElement('style');
    css.textContent =
      '.ah-back{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:1000;display:flex;align-items:flex-end;justify-content:center}' +
      '.ah-sheet{background:#fff;color:#121212;width:min(480px,100%);border-radius:20px 20px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));' +
      'box-shadow:0 -10px 30px rgba(0,0,0,.15);font:400 16px/1.5 "IBM Plex Sans",system-ui,sans-serif}' +
      '.ah-sheet h2{font:600 19px/1.3 "IBM Plex Sans",system-ui,sans-serif;margin:0 0 6px}' +
      '.ah-sheet p{margin:0 0 10px;color:#6A6662;font-size:14px}' +
      '.ah-sheet ol{margin:0 0 16px;padding-left:22px} .ah-sheet li{margin:6px 0}' +
      '.ah-sheet button{width:100%;height:44px;border:0;border-radius:14px;background:#1A8083;color:#fff;font:600 15px "IBM Plex Sans",system-ui,sans-serif}';
    document.head.appendChild(css);
    var back = document.createElement('div');
    back.className = 'ah-back';
    back.innerHTML =
      '<div class="ah-sheet" role="dialog" aria-modal="true" aria-labelledby="ah-title">' +
      '<h2 id="ah-title">Add the YST to your home screen</h2>' +
      '<p>One tap will open the screener from then on.</p>' +
      '<ol>' + steps + '</ol>' +
      '<button type="button">Got it</button></div>';
    function close() { back.remove(); }
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('button').addEventListener('click', close);
    document.body.appendChild(back);
    back.querySelector('button').focus();
  }

  ready(function () {
    // Screener page opened from the button: clean the URL (so the shortcut is
    // the plain screener address), then show the steps.
    if (/[?&]addhome\b/.test(location.search)) {
      history.replaceState(null, '', location.pathname + location.hash);
      if (!installed) showHowTo();
      return;
    }

    var btn = document.getElementById('add-home');
    if (!btn || !isPhone || installed) return;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function (c) {
          if (c.outcome === 'accepted') btn.hidden = true;
        });
        deferred = null;
      } else {
        location.href = 'screener/?addhome';
      }
    });
  });

  window.addEventListener('appinstalled', function () {
    var btn = document.getElementById('add-home');
    if (btn) btn.hidden = true;
  });
})();
