/* Agency question shown before the results (MOCKUP, branch agency-gate).
 * One tap on an agency opens the results. "Other" asks for a name (optional).
 * Only the agency and the date are recorded, never any screening answers.
 *
 * ENDPOINT: where the choice is sent. Empty = nothing is sent (mockup).
 */
(function () {
  var ENDPOINT = '';
  var AGENCIES = ['Ontario Child Welfare Agency', 'Other Child Welfare Agency', 'Youth Justice', 'Mental Health', 'School'];
  var LAST_KEY = 'yst_last_agency';   // pre-highlights the last choice on this device

  // Only ask when there are results to show.
  var hasResults = ['factor1_score', 'factor2_score'].some(function (k) {
    return localStorage.getItem(k) !== null;
  });
  if (!hasResults) return;

  function record(agency) {
    try { localStorage.setItem(LAST_KEY, agency); } catch (e) {}
    if (!ENDPOINT) return;
    var body = JSON.stringify({ agency: agency, date: new Date().toISOString().slice(0, 10) });
    if (!(navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' })))) {
      fetch(ENDPOINT, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }).catch(function () {});
    }
  }

  var css = document.createElement('style');
  css.textContent = [
    '.ag-back{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;',
    '  background:rgba(247,243,239,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}',
    '.ag-card{width:min(420px,100%);background:#fff;border:1px solid var(--border,#E5DED6);border-radius:24px;',
    '  box-shadow:0 22px 60px rgba(30,24,20,.14);padding:24px 20px 18px}',
    '.ag-card h2{margin:0 0 4px;font-size:20px;line-height:1.25;font-weight:700;color:var(--ink,#171717)}',
    '.ag-card .ag-sub{margin:0 0 16px;font-size:14px;color:var(--muted,#68605D)}',
    '.ag-list{display:grid;gap:8px}',
    '.ag-opt{appearance:none;display:flex;align-items:center;justify-content:space-between;width:100%;min-height:50px;',
    '  padding:12px 16px;border-radius:14px;border:1px solid var(--border-strong,#D3C8BE);background:#fff;',
    '  color:var(--ink-soft,#34302F);font:600 16px "IBM Plex Sans",system-ui,sans-serif;text-align:left;cursor:pointer;',
    '  transition:border-color .15s,box-shadow .15s,background .15s}',
    '.ag-opt:hover{border-color:var(--york-red,#E31837);box-shadow:0 8px 22px rgba(30,24,20,.06)}',
    '.ag-opt::after{content:"\\203A";font-size:22px;line-height:1;color:var(--muted-2,#8E8581)}',
    '.ag-opt.last{border-color:var(--york-red,#E31837);background:var(--york-red-soft,#FFF0F3)}',
    '.ag-opt .ag-tag{margin-left:auto;margin-right:10px;font-size:12px;font-weight:600;color:var(--york-red-dark,#A70F1D)}',
    '.ag-other{display:none;gap:8px;margin-top:2px}',
    '.ag-other.on{display:flex}',
    '.ag-other input{flex:1;min-width:0;min-height:48px;padding:0 14px;border-radius:14px;border:1px solid var(--border-strong,#D3C8BE);',
    '  font:400 16px "IBM Plex Sans",system-ui,sans-serif}',
    '.ag-other button{min-height:48px;padding:0 16px;border:0;border-radius:14px;color:#fff;font:700 15px "IBM Plex Sans",system-ui,sans-serif;',
    '  background:linear-gradient(135deg,var(--york-red,#E31837),var(--york-red-dark,#A70F1D));cursor:pointer}',
    '.ag-note{margin:14px 2px 0;font-size:12.5px;line-height:1.45;color:var(--muted-2,#8E8581)}',
    '@media print{.ag-back{display:none}}'
  ].join('\n');
  document.head.appendChild(css);

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function open() {
    var last = null;
    try { last = localStorage.getItem(LAST_KEY); } catch (e) {}
    var main = document.querySelector('main');
    if (main) main.setAttribute('inert', '');

    var back = document.createElement('div');
    back.className = 'ag-back';
    back.innerHTML =
      '<div class="ag-card" role="dialog" aria-modal="true" aria-labelledby="ag-title">' +
      '<h2 id="ag-title">Which agency are you with?</h2>' +
      '<p class="ag-sub">One tap, then your results open.</p>' +
      '<div class="ag-list">' +
      AGENCIES.map(function (a) {
        return '<button type="button" class="ag-opt' + (a === last ? ' last' : '') + '" data-agency="' + esc(a) + '">' +
          esc(a) + (a === last ? '<span class="ag-tag">Last time</span>' : '') + '</button>';
      }).join('') +
      '<button type="button" class="ag-opt" data-other>Other</button>' +
      '<form class="ag-other"><input type="text" maxlength="80" placeholder="Agency name (optional)" aria-label="Agency name" />' +
      '<button type="submit">Continue</button></form>' +
      '</div>' +
      '<p class="ag-note">We record only your agency and the date, to see who uses the YST. ' +
      'Your screening answers never leave this device.' +
      (ENDPOINT ? '' : '<br><strong>Mockup:</strong> nothing is sent anywhere yet.') + '</p>' +
      '</div>';

    function done(agency) {
      record(agency);
      back.remove();
      if (main) main.removeAttribute('inert');
    }

    back.querySelectorAll('[data-agency]').forEach(function (b) {
      b.addEventListener('click', function () { done(b.getAttribute('data-agency')); });
    });
    var form = back.querySelector('.ag-other');
    back.querySelector('[data-other]').addEventListener('click', function () {
      form.classList.add('on');
      form.querySelector('input').focus();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.querySelector('input').value.trim();
      done(name ? 'Other: ' + name : 'Other');
    });

    document.body.appendChild(back);
    var first = back.querySelector('.ag-opt.last') || back.querySelector('.ag-opt');
    first.focus({ preventScroll: true });
  }

  if (document.readyState !== 'loading') open();
  else document.addEventListener('DOMContentLoaded', open);
})();
