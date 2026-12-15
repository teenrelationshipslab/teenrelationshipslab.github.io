/* "Add to home screen" for the YST.
 * Landing page: a button (#add-home) shown on phones only. It goes to
 * screener/?addhome, so the shortcut points at the screener, unless the browser
 * already offers its own install prompt (then the steps open right there).
 * Screener page: shows the steps when opened with ?addhome.
 *
 * The steps are written for the browser in use (see guide()). Chrome on Android
 * often holds back its install prompt until the page has been used for a while,
 * so a one-tap button is added to the steps if the prompt turns up later.
 */
(function () {
  var ua = navigator.userAgent;
  var isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isIOS = isIPad || /iPhone|iPod/.test(ua);
  var isPhone = isIOS || /Android|Mobi/.test(ua);
  var installed = window.matchMedia('(display-mode: minimal-ui), (display-mode: standalone)').matches ||
                  navigator.standalone === true;
  var root = document.currentScript.src.replace(/add-home\.js.*$/, '');
  var deferred = null;   // the browser's own install prompt, once offered
  var onPrompt = null;   // set while the steps are open

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (onPrompt) onPrompt();
  });

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function svg(inner) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  }
  function dots(pts) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + pts.map(function (p) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.1"/>';
    }).join('') + '</svg>';
  }
  var ICON = {
    dotsH: dots([[5, 12], [12, 12], [19, 12]]),
    dotsV: dots([[12, 5], [12, 12], [12, 19]]),
    lines: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    share: svg('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 11H5.5v10h13V11H17"/>'),
    plus: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    copy: svg('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M4 15V6a2 2 0 0 1 2-2h9"/>'),
    open: svg('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>')
  };
  var APP = '<img src="' + root + 'icons/icon-192.png" alt="">';

  // A step: picture of the button, what to do, and what to do if it looks different.
  function step(pic, text, hint) { return { pic: pic, text: text, hint: hint }; }

  // Steps for this browser, and where on the screen the first button is.
  function guide() {
    var add = step(ICON.plus, 'Tap <b>Add to Home Screen</b>', 'Can’t see it? Scroll down the list, or tap <b>View More</b>.');
    var confirm = step(ICON.check, 'Tap <b>Add</b>', 'It’s in the top corner.');
    var find = step(APP, 'Done! Look for this picture on your home screen');

    if (isIOS) {
      var inSafari = /Version\/\d+.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|GSA|DuckDuckGo|FBA[NV]|Instagram/.test(ua);
      if (inSafari) {
        var version = +(ua.match(/Version\/(\d+)/) || [])[1];
        if (isIPad) {
          return { at: 'top right', steps: [step(ICON.share, 'Tap the <b>Share</b> button', 'It’s at the top right of the screen.'), add, confirm, find] };
        }
        if (version >= 26) {
          return { at: 'bottom right', steps: [
            step(ICON.dotsH, 'Tap the <b>three dots</b>', 'At the bottom right of the screen. No dots? Skip to step 2.'),
            step(ICON.share, 'Tap <b>Share</b>'), add, confirm, find] };
        }
        return { at: 'bottom middle', steps: [step(ICON.share, 'Tap the <b>Share</b> button', 'It’s at the bottom of the screen, in the middle.'), add, confirm, find] };
      }
      if (/CriOS/.test(ua)) {
        return { at: 'top right', steps: [step(ICON.share, 'Tap the <b>Share</b> button', 'It’s beside the web address.'), add, confirm, find] };
      }
      return { move: 'Safari' };
    }

    if (/; wv\)|FBA[NV]|Instagram/.test(ua)) return { move: 'Chrome' };
    var findA = step(APP, 'Done! Look for this picture on your home screen', 'Not there? Swipe up to see all your apps.');
    if (/SamsungBrowser/.test(ua)) {
      return { at: 'bottom right', steps: [
        step(ICON.lines, 'Tap the <b>three lines</b>', 'At the bottom right of the screen.'),
        step(ICON.plus, 'Tap <b>Add to</b>, then <b>Home screen</b>', 'It may say <b>Add page to</b>.'),
        step(ICON.check, 'Tap <b>Add</b> or <b>Install</b>'), findA] };
    }
    return { at: 'top right', steps: [
      step(ICON.dotsV, 'Tap the <b>three dots</b>', 'At the top right of the screen. On some phones, they’re at the bottom.'),
      step(ICON.plus, 'Tap <b>Add to Home screen</b>', 'It may say <b>Install app</b> or <b>Install and create shortcut</b>. Scroll down the list to find it.'),
      step(ICON.check, 'Tap <b>Install</b> or <b>Add</b>', 'If asked to choose, pick <b>Install</b>.'), findA] };
  }

  var CSS =
    '.ah-back{position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:1000;display:flex;justify-content:center;align-items:flex-end;' +
    'padding:64px 10px 10px;box-sizing:border-box}' +
    '.ah-back.at-bottom{align-items:flex-start;padding:10px 10px 64px}' +
    '.ah-sheet{box-sizing:border-box;background:#fff;color:#121212;width:min(460px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;' +
    'border-radius:20px;padding:18px 16px 16px;font:400 17px/1.35 "IBM Plex Sans",system-ui,sans-serif;text-align:left}' +
    '.ah-sheet h2{font:700 21px/1.25 "IBM Plex Sans",system-ui,sans-serif;letter-spacing:0;margin:0 0 12px;outline:0}' +
    '.ah-sheet p{margin:0 0 12px;font-size:16px;color:#34302F}' +
    '.ah-sheet ol{list-style:none;margin:0 0 14px;padding:0}' +
    '.ah-sheet li{display:grid;grid-template-columns:24px 48px 1fr;gap:10px;align-items:center;padding:9px 0;border-top:1px solid #E9E3DE}' +
    '.ah-num{font-weight:700;font-size:20px;color:#1A8083;text-align:center}' +
    '.ah-pic{width:48px;height:48px;border-radius:13px;background:#EDEBE8;display:grid;place-items:center;overflow:hidden}' +
    '.ah-pic svg{width:28px;height:28px}.ah-pic img{width:48px;height:48px;display:block}' +
    '.ah-hint{display:block;margin-top:2px;font-size:14px;color:#5C5754}' +
    '.ah-sheet button{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:50px;border-radius:14px;' +
    'border:1px solid #BDB6B0;background:#fff;color:#121212;font:600 16px "IBM Plex Sans",system-ui,sans-serif;cursor:pointer}' +
    '.ah-sheet button svg{width:20px;height:20px}' +
    '.ah-sheet .ah-main{border:0;background:#1A8083;color:#fff;font-size:18px;min-height:56px;margin:0 0 14px}' +
    '.ah-arrow{position:absolute;display:flex;align-items:center;gap:8px;color:#fff;font:700 17px "IBM Plex Sans",system-ui,sans-serif;pointer-events:none}' +
    '.ah-arrow svg{width:38px;height:38px;animation:ah-bob 1s ease-in-out infinite alternate}' +
    '.ah-arrow.top{top:12px}.ah-arrow.bottom{bottom:12px}.ah-arrow.right{right:8px}.ah-arrow.middle{left:50%;transform:translateX(-19px)}' +
    '@keyframes ah-bob{from{transform:translateY(-4px)}to{transform:translateY(5px)}}' +
    '@media (prefers-reduced-motion:reduce){.ah-arrow svg{animation:none}}@media print{.ah-back{display:none}}';

  function list(steps) {
    return '<ol>' + steps.map(function (s, i) {
      return '<li><span class="ah-num">' + (i + 1) + '</span><span class="ah-pic">' + s.pic + '</span><span>' + s.text +
        (s.hint ? '<span class="ah-hint">' + s.hint + '</span>' : '') + '</span></li>';
    }).join('') + '</ol>';
  }

  function showHowTo() {
    if (document.querySelector('.ah-back')) return;
    var css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);

    var back = document.createElement('div');
    back.className = 'ah-back';
    back.innerHTML = '<div class="ah-sheet" role="dialog" aria-modal="true" aria-labelledby="ah-title"></div>';
    var sheet = back.firstChild;
    // Keep the page still: scrolling would hide the browser's own buttons.
    var overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    function close() {
      onPrompt = null;
      back.remove();
      document.documentElement.style.overflow = overflow;
    }

    function render(title, body, at, closeText) {
      back.className = 'ah-back' + (/bottom/.test(at || '') ? ' at-bottom' : '');
      sheet.innerHTML = '<h2 id="ah-title" tabindex="-1">' + title + '</h2>' + body +
        '<button type="button" class="ah-close">' + (closeText || 'Close') + '</button>';
      sheet.querySelector('.ah-close').addEventListener('click', close);
      var old = back.querySelector('.ah-arrow');
      if (old) old.remove();
      if (at) {
        var arrow = document.createElement('div');
        arrow.className = 'ah-arrow ' + at;
        arrow.setAttribute('aria-hidden', 'true');
        arrow.innerHTML = (/right/.test(at) ? 'Start here' : '') +
          svg(/top/.test(at) ? '<path d="M12 21V4M5 11l7-7 7 7"/>' : '<path d="M12 3v17M5 13l7 7 7-7"/>');
        back.appendChild(arrow);
      }
      sheet.querySelector('h2').focus({ preventScroll: true });
    }

    function showSteps() {
      var g = guide();
      if (g.move) return showMove(g.move);
      render('Add the YST to your home screen', list(g.steps), g.at);
    }

    // Opened inside another app (or a browser that can't add shortcuts).
    function showMove(browser) {
      var link = root + 'screener/?addhome';
      render('First, open this page in ' + browser, list([
        step(ICON.copy, 'Tap <b>Copy link</b> below'),
        step(ICON.open, 'Open the <b>' + browser + '</b> app'),
        step(ICON.check, 'Paste the link at the top or bottom, where the web address goes', 'Press and hold there, then tap <b>Paste and Go</b>. The next steps will show by themselves.')
      ]) + '<button type="button" class="ah-main">' + ICON.copy + 'Copy link</button>');
      var b = sheet.querySelector('.ah-main');
      b.addEventListener('click', function () {
        function ok() { b.innerHTML = ICON.check + 'Link copied. Now open ' + browser; }
        function no() { window.prompt('Copy this link:', link); }
        if (navigator.clipboard) navigator.clipboard.writeText(link).then(ok, no);
        else no();
      });
    }

    // The browser can do it for us: one button, then its own Install box.
    function showOneTap() {
      render('Add the YST to your home screen', list([
        step(ICON.plus, 'Tap the big button below'),
        step(ICON.check, 'A box will pop up. Tap <b>Install</b> or <b>Add</b>', 'This only adds a shortcut to this website.')
      ]) + '<button type="button" class="ah-main">Add to home screen</button>');
      sheet.querySelector('.ah-main').addEventListener('click', function () {
        var p = deferred;
        deferred = null;
        if (!p) return showSteps();
        p.prompt();
        p.userChoice.then(function (c) {
          if (c.outcome === 'accepted') showDone();
          else showSteps();
        });
      });
    }

    function showDone() {
      onPrompt = null;
      render('Done!', list([
        step(APP, 'Look for this picture on your home screen', 'It can take a few seconds. Not there? Swipe up to see all your apps.')
      ]).replace('<span class="ah-num">1</span>', '<span></span>'), '', 'OK');
    }

    document.body.appendChild(back);
    onPrompt = showOneTap;
    window.addEventListener('appinstalled', function () { if (back.isConnected) showDone(); });
    if (deferred) showOneTap();
    else showSteps();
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
      if (deferred) showHowTo();
      else location.href = 'screener/?addhome';
    });
  });

  window.addEventListener('appinstalled', function () {
    var btn = document.getElementById('add-home');
    if (btn) btn.hidden = true;
  });
})();
