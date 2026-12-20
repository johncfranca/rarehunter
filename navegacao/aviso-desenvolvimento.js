(function () {
  'use strict';
  const main = document.querySelector('main');
  if (!main) return;

  const pageTitle = (document.title || 'Esta área').replace(/^RARE HUNTERS?\s*[—-]\s*/i, '').replace(/^RARE HUNTER TCG\s*[—-]\s*/i, '').trim();
  const title = pageTitle || 'Esta área';
  main.innerHTML = `
    <section class="rh-development-wrap" aria-labelledby="rh-development-title">
      <div class="rh-development-card">
        <div class="rh-development-emblem" aria-hidden="true"><i class="fa-solid fa-hourglass-half"></i></div>
        <p class="rh-development-kicker">RARE HUNTER TCG</p>
        <h1 id="rh-development-title">${title}</h1>
        <p class="rh-development-copy">Este espaço faz parte do Rare Hunter TCG e está sendo preparado para receber novas funcionalidades.</p>
        <div class="rh-development-status">
          <div class="rh-development-status-title"><i class="fa-solid fa-hammer"></i><span>Área em desenvolvimento</span></div>
          <p>Estamos trabalhando para liberar esta experiência em breve. Enquanto isso, você pode continuar explorando as áreas que já estão disponíveis.</p>
        </div>
        <a class="rh-development-back" href="freeduel.html"><i class="fa-solid fa-arrow-left"></i><span>Ir para Free Duel</span></a>
      </div>
    </section>`;
  const style = document.createElement('style');
  style.textContent = `
    main:has(.rh-development-wrap){display:flex;align-items:center;justify-content:center;width:100%;max-width:100%!important;padding:clamp(18px,4vw,44px)!important;min-height:calc(100dvh - 24px)}
    .rh-development-wrap{width:100%;max-width:900px;margin:auto}
    .rh-development-card{position:relative;overflow:hidden;text-align:center;padding:clamp(30px,6vw,64px) clamp(20px,5vw,54px);border:1px solid rgba(212,175,55,.25);border-radius:30px;background:radial-gradient(circle at 50% 0%,rgba(20,184,166,.09),transparent 34%),linear-gradient(145deg,#101a2a 0%,#090e19 72%);box-shadow:0 24px 70px rgba(0,0,0,.48)}
    .rh-development-emblem{display:grid;place-items:center;width:112px;height:112px;margin:0 auto 34px;border:1px solid rgba(34,211,238,.42);border-radius:50%;background:rgba(34,211,238,.09);color:#67e8f9;font-size:38px;box-shadow:0 0 34px rgba(34,211,238,.08)}
    .rh-development-kicker{margin:0 0 14px;color:#67e8f9;font-size:13px;font-weight:800;letter-spacing:.28em}
    .rh-development-card h1{margin:0 0 22px;color:#f5d061;font-family:Cinzel,Georgia,serif;font-size:clamp(25px,5vw,38px);font-weight:800;line-height:1.2}
    .rh-development-copy{max-width:650px;margin:0 auto 48px;color:#cbd5e1;font-size:clamp(16px,2.4vw,21px);line-height:1.8}
    .rh-development-status{max-width:650px;margin:0 auto 48px;padding:28px 24px;border:1px solid rgba(148,163,184,.22);border-radius:24px;background:rgba(2,8,23,.55)}
    .rh-development-status-title{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:14px;color:#f5d061;font-size:clamp(17px,2.8vw,22px);font-weight:800}
    .rh-development-status-title i{font-size:24px}
    .rh-development-status p{margin:0;color:#8793a8;font-size:16px;line-height:1.65}
    .rh-development-back{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:58px;padding:0 28px;border:1px solid rgba(148,163,184,.42);border-radius:18px;background:rgba(30,41,59,.48);color:#e2e8f0;text-decoration:none;font-size:17px;font-weight:700;transition:.2s}
    .rh-development-back:hover{border-color:#f5d061;color:#f5d061;transform:translateY(-2px)}
    @media(max-width:640px){main:has(.rh-development-wrap){min-height:auto;padding:24px 14px 120px!important}.rh-development-card{border-radius:26px}.rh-development-emblem{width:96px;height:96px;margin-bottom:30px}.rh-development-copy{margin-bottom:34px}.rh-development-status{padding:23px 17px;margin-bottom:34px}.rh-development-status p{font-size:14px}}
  `;
  document.head.appendChild(style);
})();