/* KURON standalone educational demo gate.
   Load before your standalone main.js; call KuronLicense.mount({apiBase, project, onVerified}).
   Requires the OAuth-enabled API and Discord -> API licence-binding sync.
*/
(function (global) {
  'use strict';
  const styleText = `
    .kuron-gate{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:16px;background:rgba(6,9,16,.91);backdrop-filter:blur(22px);font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;color:#f2f5ff}
    .kuron-panel{box-sizing:border-box;width:min(460px,100%);padding:30px;border:1px solid #a4b6e744;border-radius:24px;background:linear-gradient(145deg,#28324de8,#0c111cef);box-shadow:0 28px 80px #000b,inset 0 1px #ffffff21}
    .kuron-brand{font-weight:850;letter-spacing:.19em;color:#cdd9fb;font-size:13px}.kuron-kicker{margin-top:26px;color:#a7b8e6;font-size:11px;letter-spacing:.17em}.kuron-panel h2{font-size:28px;margin:9px 0;letter-spacing:-.04em}.kuron-panel p{font-size:13px;line-height:1.6;color:#c1cbdf}
    .kuron-panel label{display:block;margin:18px 0 8px;font-size:12px;font-weight:750}.kuron-panel input{box-sizing:border-box;width:100%;padding:13px;border:1px solid #687897;border-radius:11px;background:#0d1524;color:white;font:600 13px ui-monospace,monospace}
    .kuron-panel input:focus,.kuron-panel button:focus-visible{outline:2px solid #b2c8ff;outline-offset:2px}.kuron-panel button{width:100%;margin-top:12px;padding:13px;border:1px solid #a5baf955;border-radius:11px;background:linear-gradient(120deg,#8197d3,#576dab);color:white;font-size:13px;font-weight:750;cursor:pointer}.kuron-panel button:disabled{opacity:.55;cursor:wait}.kuron-status{min-height:18px;margin-top:14px;font-size:12px;color:#d0daf2;line-height:1.5}.kuron-disclaimer{margin-top:23px;padding-top:16px;border-top:1px solid #ffffff22;font-size:11px;line-height:1.6;color:#f0dcaa}
  `;
  function mount(options) {
    if (!options || !/^https:\/\//.test(options.apiBase || '')) throw Error('KURON requires an HTTPS apiBase');
    if (!/^[a-z0-9_-]{1,48}$/i.test(options.project || '')) throw Error('KURON requires a project ID');
    if (document.getElementById('kuron-license-gate')) return;
    const api = options.apiBase.replace(/\/$/, '');
    const style = document.createElement('style'); style.textContent = styleText; document.head.append(style);
    const root = document.createElement('div'); root.className='kuron-gate'; root.id='kuron-license-gate';
    root.innerHTML = `<section class="kuron-panel" role="dialog" aria-modal="true" aria-labelledby="kuron-title"><div class="kuron-brand">◇ KURON</div><div class="kuron-kicker">VERIFIED LICENCE ACCESS</div><h2 id="kuron-title">Unlock your simulator</h2><p>Sign in with the Roblox account you verified through Discord, then enter your KURON licence.</p><button id="kuron-login" type="button">Verify Roblox account ↗</button><form id="kuron-form"><label for="kuron-key">Licence key</label><input id="kuron-key" placeholder="KURON-XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off" spellcheck="false" maxlength="100" required><button id="kuron-submit" type="submit">Verify licence →</button></form><div id="kuron-status" class="kuron-status" role="status" aria-live="polite">Roblox sign-in required.</div><div class="kuron-disclaimer"><strong>EDUCATIONAL SIMULATION ONLY</strong><br>This demonstration does not alter real account balances, purchases, or identities.</div></section>`;
    document.body.append(root);
    const status = root.querySelector('#kuron-status');
    const login = root.querySelector('#kuron-login');
    const submit = root.querySelector('#kuron-submit');
    let ticket = '';
    const fragment = new URLSearchParams(location.hash.slice(1));
    if (fragment.has('kuron_ticket')) {
      ticket = fragment.get('kuron_ticket') || '';
      fragment.delete('kuron_ticket');
      history.replaceState(null, '', location.pathname + location.search + (fragment.toString() ? '#' + fragment.toString() : ''));
      status.textContent = 'Roblox sign-in complete. Enter your licence to check its account binding.';
    }
    login.addEventListener('click', () => { location.assign(api + '/oauth/browser/start'); });
    root.querySelector('#kuron-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!ticket) { status.textContent='Sign in with Roblox first.'; return; }
      const key = root.querySelector('#kuron-key').value.trim();
      if (!key) return;
      submit.disabled = true; status.textContent = 'Checking your verified account and licence…';
      try {
        const response = await fetch(api + '/v1/license/verify', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({key, ticket, project:options.project})});
        const data = await response.json();
        if (!response.ok || data.valid !== true) { status.textContent = data.message || 'Verification unsuccessful. Sign in again to retry.'; ticket=''; return; }
        if (typeof options.onVerified === 'function') await options.onVerified(data);
        root.remove(); style.remove();
      } catch { status.textContent='Verification unavailable. Check the API and retry.'; ticket=''; }
      finally { submit.disabled = false; }
    });
  }
  global.KuronLicense = Object.freeze({mount});
})(window);
