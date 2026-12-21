/* KURON reusable licence gate for independent, clearly labelled simulation apps.
 * Add <script src="kuron-license-widget.js"></script> to your page, then call:
 * KuronLicense.mount({apiBase:'https://YOUR-HTTPS-HOST', project:'portfolio-demo', onVerified:()=>startApp()});
 * Never put a KeyAuth seller key in client code. Browser-side gating is not tamper-proof.
 */
(function (global) {
  'use strict';
  const css = `
    .kl-backdrop{position:fixed;inset:0;z-index:2147483647;background:rgba(4,7,14,.87);display:grid;place-items:center;padding:18px;backdrop-filter:blur(20px);font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;color:#f3f5ff}
    .kl-card{box-sizing:border-box;width:min(440px,100%);padding:30px;border:1px solid rgba(175,190,235,.27);border-radius:24px;background:linear-gradient(145deg,rgba(37,44,64,.97),rgba(13,18,29,.98));box-shadow:0 28px 80px #000b,inset 0 1px #ffffff18}
    .kl-brand{letter-spacing:.22em;font-size:13px;font-weight:850;color:#dce6ff}.kl-overline{font-size:11px;color:#a7b7df;letter-spacing:.16em;margin-top:30px;font-weight:700}.kl-card h2{font-size:29px;letter-spacing:-.05em;margin:10px 0}.kl-card p{font-size:13px;line-height:1.6;color:#c3cbe0}.kl-card label{display:block;font-size:12px;font-weight:700;margin:22px 0 9px}.kl-card input{box-sizing:border-box;width:100%;padding:14px;border-radius:11px;border:1px solid #55627d;background:#0d1421;color:#fff;font:600 13px ui-monospace,monospace}.kl-card input:focus{outline:2px solid #9cb7ff;outline-offset:2px}.kl-card button{width:100%;margin-top:14px;padding:14px;border:1px solid #a9c1ff55;border-radius:11px;background:linear-gradient(125deg,#8196d1,#596fac);color:white;font:750 14px inherit;cursor:pointer}.kl-card button:disabled{opacity:.55;cursor:wait}.kl-status{font-size:12px;margin-top:16px;color:#cad4eb;min-height:18px}.kl-notice{border-top:1px solid #ffffff26;margin-top:22px;padding-top:16px;color:#e6d4a7;font-size:11px;line-height:1.6}
  `;
  function mount(opts) {
    if (!opts || typeof opts.apiBase !== 'string' || !/^https:\/\//.test(opts.apiBase)) throw Error('KURON: HTTPS apiBase required');
    if (typeof opts.project !== 'string' || !/^[a-z0-9_-]{1,48}$/i.test(opts.project)) throw Error('KURON: project ID required');
    const existing = document.getElementById('kuron-license-gate');
    if (existing) return {destroy:()=>existing.remove()};
    const style = document.createElement('style');style.textContent=css;document.head.append(style);
    const root=document.createElement('div');root.id='kuron-license-gate';root.className='kl-backdrop';
    root.innerHTML=`<section class="kl-card" role="dialog" aria-modal="true" aria-labelledby="kl-title"><div class="kl-brand">◇ KURON</div><div class="kl-overline">LICENCE ACCESS</div><h2 id="kl-title">Activate your licence</h2><p>Enter your licence to access this educational simulation project.</p><form id="kl-form"><label for="kl-key">Licence key</label><input id="kl-key" type="text" maxlength="100" placeholder="KURON-XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off" spellcheck="false" required><button id="kl-button" type="submit">Verify licence →</button></form><div id="kl-status" class="kl-status" role="status" aria-live="polite">Waiting for a licence.</div><div class="kl-notice"><b>EDUCATIONAL SIMULATION ONLY</b><br>This demonstration does not alter real balances, purchases or account information.</div></section>`;
    document.body.append(root);
    const form=root.querySelector('#kl-form'), button=root.querySelector('#kl-button'), status=root.querySelector('#kl-status');
    form.addEventListener('submit',async e=>{
      e.preventDefault();const key=root.querySelector('#kl-key').value.trim();if(!key)return;
      button.disabled=true;status.textContent='Checking with the licensing server…';
      try {
        const response=await fetch(opts.apiBase.replace(/\/$/,'')+'/v1/license/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,project:opts.project})});
        const result=await response.json();
        if(!response.ok || result.valid!==true){status.textContent=result.message||'Licence rejected.';return;}
        status.textContent='Licence verified.';
        if(typeof opts.onVerified==='function') await opts.onVerified(result);
        root.remove();style.remove();
      }catch(err){status.textContent='Could not verify. Check your HTTPS server and try again.';}
      finally{button.disabled=false;}
    });
    return {destroy:()=>{root.remove();style.remove();}};
  }
  global.KuronLicense=Object.freeze({mount});
})(window);
