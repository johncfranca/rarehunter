(async()=> {
  const OWNER_USER_ID='9ff25bba-6e8d-44f4-9207-6ca80cdb7317';
  const items=[
    {section:"Principal",links:[["home.html","Home","fa-house"],["news.html","News","fa-newspaper"]]},
    {section:"Modos de Duelo",links:[["campanha.html","Modo Campanha","fa-map-location-dot"],["freeduel.html","Free Duel","fa-gamepad"],["torneios.html","Torneios","fa-trophy"],["rankings.html","Rankings","fa-ranking-star"]]},
    {section:"Cartas & Coleção",links:[["decks.html","Decks","fa-layer-group"],["catalogo.html","Catálogo","fa-book-open"],["banlist.html","Banlist","fa-ban"],["loja.html","Loja","fa-store"]]},
    {section:"Comunidade & Conta",links:[["perfil.html","Perfil","fa-id-card"],["clan.html","Clan","fa-shield-halved"],["recrutamento.html","Recrutamento","fa-user-plus"],["doacoes.html","Apoio Rare Hunter","fa-gem"],["configuracoes.html","Configurações","fa-gear"],["configuracoes-jogador.html","Configurações","fa-gear"]]}
  ];
  const nav=document.querySelector("#sidebar nav");
  if(!nav||nav.dataset.rhMenuStandardized==="1"||nav.dataset.rhMenuLoading==="1")return;
  nav.dataset.rhMenuLoading="1";
  let owner=false;
  try{const {data,error}=await window.RH_SUPABASE.auth.getUser();owner=!error&&data?.user?.id===OWNER_USER_ID;}catch(e){console.warn("[RH menu] Falha ao validar Modo História.",e);}
  const current=location.pathname.split("/").pop().split("?")[0]||"home.html";
  nav.innerHTML=items.map(group=>{
    const links=group.links.filter(([href])=>href!=="historia.html"||owner).filter(([href])=>href==="configuracoes.html"||href==="configuracoes-jogador.html"?href===current:true);
    if(!links.length)return "";
    return '<div class="pt-2 pb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">'+group.section+'</div>'+links.map(([href,label,ico])=>'<a href="'+href+'" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium border transition '+(current===href?'bg-obsidian-800 text-gold-400 border-gold-500/30':'text-slate-300 hover:bg-obsidian-800/70 hover:text-gold-400 border-transparent')+'"><i class="fa-solid '+ico+' w-4 text-center '+(current===href?'':'text-slate-400')+'"></i><span>'+label+'</span></a>').join("");
  }).join("");
  nav.dataset.rhMenuStandardized="1";delete nav.dataset.rhMenuLoading;
})();