/* ══════════════════════════════════════════════════════════════════
   ROZŠÍŘENÍ 4 — načíst PO tsc.js:
   <script src="rozsireni.js?v=1"></script>   (hned za řádek s tsc.js)
   Smazáním řádku v index.html se vše vrátí.

   1) Volné úkoly pro celou crew — tlačítko PŘEVZÍT
   2) „Kopírovat pro Discord“ u Heistů a Omluvenek
   3) Wiki frakce — editovatelné stránky s formátováním
   ══════════════════════════════════════════════════════════════════ */

/* ───────── společné: zápis s kontrolou verze + kopírování + styl ───────── */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function copy(o){return o==null?o:JSON.parse(JSON.stringify(o));}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}

function copyText(txt,msg){
  txt=String(txt||'');if(!txt)return;
  function ok(){toast(msg||'Zkopírováno ✓','success');}
  function fb(){
    var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';
    document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){toast('Kopírování se nepovedlo','error');}t.remove();
  }
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
}

/* Atomická změna pole v databázi: když mezitím někdo zapsal, zkusí to znovu.
   fn(pole) vrací upravené pole, nebo false = nic neměnit. */
async function casMut(key,fn){
  for(var n=0;n<8;n++){
    var r=await sb.from(TABLE).select('value,updated_at').eq('key',key).maybeSingle();
    if(r.error)throw r.error;
    var cur=(r.data&&Array.isArray(r.data.value))?copy(r.data.value):[];
    var res=fn(cur);
    if(res===false)return {aborted:true,val:cur};
    var now=new Date().toISOString(),w;
    if(!r.data){
      w=await sb.from(TABLE).insert({key:key,value:res,updated_at:now});
      if(w.error){if(String(w.error.code)==='23505')continue;throw w.error;}
    }else{
      w=await sb.from(TABLE).update({value:res,updated_at:now}).eq('key',key).eq('updated_at',r.data.updated_at).select('key');
      if(w.error)throw w.error;
      if(!w.data||!w.data.length){await sleep(40+Math.random()*80);continue;}
    }
    DB.cache[key]=res;DB.lastWrite[key]=Date.now();
    return {aborted:false,val:res};
  }
  throw new Error('Konflikt zápisu');
}
window.rxCas=casMut;window.rxCopy=copyText;

if(!$('rxCss')){
  var st=document.createElement('style');st.id='rxCss';
  st.textContent=
  /* volné úkoly */
  '.ot-wrap{margin:1rem 1.2rem 0}'+
  '.ot-head{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;margin-bottom:.5rem}'+
  '.ot-head .t{font-size:.78rem;font-weight:600;letter-spacing:.2em;color:var(--acc)}'+
  '.ot-head .c{font-size:.8rem;color:var(--text)}'+
  '.ot-sub{margin:.9rem 0 .3rem;font-size:.7rem;letter-spacing:.16em;color:var(--muted)}'+
  '.ot-card.ot-free{border-left-color:var(--green)!important}'+
  '.ot-card.ot-claimed{border-left-color:var(--acc)!important}'+
  '.ot-card.ot-done{opacity:.7}'+
  '.ot-who{margin:.3rem 0 .5rem;font-size:.88rem;color:var(--textb)}'+
  '.ot-who b{color:var(--acc)}.ot-who.free{color:var(--green)}.ot-who.mine b{color:var(--green)}'+
  '.ot-card .btn-acc.ot-take{padding:.5rem 1.2rem}'+
  '@media(max-width:700px){.ot-wrap{margin:.8rem .7rem 0}}'+
  /* kopírování */
  '.cp-row{margin-top:.5rem}'+
  /* wiki */
  '.wk-wrap{max-width:1000px;margin:0 auto;padding:0 0 2.5rem}'+
  '.wk-bar{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin:1.1rem 1.2rem .8rem}'+
  '.wk-bar .wh-search{flex:1;min-width:180px;margin:0}'+
  '.wk-bar select{min-width:150px}'+
  '.wk-body{margin:0 1.2rem}'+
  '.wk-cat{margin:1.1rem 0 .4rem;font-size:.72rem;font-weight:600;letter-spacing:.2em;color:var(--acc)}'+
  '.wk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:.7rem}'+
  '.wk-card{display:block;width:100%;text-align:left;padding:1rem 1.1rem;background:var(--card);border:1px solid var(--border);border-left:3px solid var(--acc-dim);color:var(--textb);cursor:pointer;transition:border-color .2s,background .2s}'+
  '.wk-card:hover{border-color:var(--acc);background:var(--surf)}'+
  '.wk-card b{display:block;font-size:1.1rem;font-weight:600;line-height:1.25}'+
  '.wk-card .s{display:block;margin-top:.35rem;font-size:.85rem;line-height:1.45;color:var(--text)}'+
  '.wk-card small{display:block;margin-top:.45rem;font-size:.7rem;letter-spacing:.06em;color:var(--muted)}'+
  '.wk-card.pin{border-left-color:var(--acc)}'+
  '.wk-page{padding:1.4rem 1.5rem;background:var(--card);border:1px solid var(--border);border-left:3px solid var(--acc)}'+
  '.wk-ph{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start;flex-wrap:wrap;margin-bottom:1rem;padding-bottom:.8rem;border-bottom:1px solid var(--border)}'+
  '.wk-t{font-family:"Cormorant Garamond",Georgia,serif!important;font-size:2rem;font-weight:600;line-height:1.15;color:var(--acc)}'+
  '.wk-meta{margin-top:.3rem;font-size:.75rem;letter-spacing:.06em;color:var(--muted)}'+
  '.wk-act{display:flex;gap:.4rem;flex-wrap:wrap}'+
  '.wk-tag{display:inline-block;padding:.05rem .5rem;margin-right:.4rem;font-size:.64rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;border:1px solid var(--acc-dim);color:var(--acc)}'+
  '.wk-content{font-size:1.02rem;line-height:1.7;color:var(--textb);word-break:break-word}'+
  '.wk-content h2,.wk-ed h2{font-family:"Cormorant Garamond",Georgia,serif!important;font-size:1.6rem;font-weight:600;color:var(--acc);margin:1.1rem 0 .4rem}'+
  '.wk-content h3,.wk-ed h3{font-size:1.15rem;font-weight:700;color:var(--textb);margin:.9rem 0 .3rem;letter-spacing:.04em}'+
  '.wk-content ul,.wk-content ol,.wk-ed ul,.wk-ed ol{margin:.4rem 0 .4rem 1.5rem}'+
  '.wk-content blockquote,.wk-ed blockquote{margin:.7rem 0;padding:.5rem 1rem;border-left:3px solid var(--acc);background:color-mix(in srgb,var(--acc) 6%,transparent);color:var(--text)}'+
  '.wk-content pre,.wk-ed pre{margin:.7rem 0;padding:.7rem .9rem;background:var(--surf);border:1px solid var(--border);font-family:ui-monospace,Menlo,Consolas,monospace!important;font-size:.88rem;white-space:pre-wrap;overflow-x:auto}'+
  '.wk-content code,.wk-ed code{font-family:ui-monospace,Menlo,Consolas,monospace!important;font-size:.9em;padding:.05rem .3rem;background:var(--surf)}'+
  '.wk-content a,.wk-ed a{color:var(--acc);text-decoration:underline}'+
  '.wk-content img,.wk-ed img{max-width:100%;height:auto;border:1px solid var(--border);margin:.5rem 0;cursor:zoom-in}'+
  '.wk-content hr,.wk-ed hr{border:0;height:1px;background:var(--border);margin:1rem 0}'+
  'html body .esc-tools .wk-sw{min-width:1.5rem;width:1.5rem;height:1.5rem;padding:0!important}'+
  '.wk-perm{margin-top:1.4rem}'+
  '.wk-perm .pick-list{max-height:none}'+
  '@media(max-width:700px){.wk-bar,.wk-body{margin-left:.7rem;margin-right:.7rem}.wk-t{font-size:1.6rem}.wk-page{padding:1rem}}';
  document.head.appendChild(st);
}
})();


/* ═══════════════════════════════════════════════════════
   1) VOLNÉ ÚKOLY PRO CREW — PŘEVZÍT
   ═══════════════════════════════════════════════════════ */
(function(){
'use strict';
var OT='opentasks';
function $(id){return document.getElementById(id);}
function ots(){var a=DB.get(OT);return Array.isArray(a)?a:[];}
function me(){return getMember();}

if(!SECTIONS.some(function(x){return x.key==='opentask';}))SECTIONS.push({key:'opentask',label:'Volné úkoly (převzetí)'});
LOG_ICONS.opentask='🤝';LOG_LABELS.opentask='VOLNÝ ÚKOL';

/* ── kontejnery v záložkách Úkoly ── */
function inject(){
  var mt=$('mt-tasks'),at=$('at-tasks');
  if(mt&&!$('otRootM')){
    var ph=mt.querySelector('.ph');
    if(ph)ph.insertAdjacentHTML('afterend','<div id="otRootM" class="ot-wrap"></div>');
  }
  if(at&&!$('otRootA')){
    var pa=at.querySelector('.ph');
    if(pa)pa.insertAdjacentHTML('afterend','<div id="otRootA" class="ot-wrap"></div>');
  }
}

/* ── karta úkolu ── */
function card(t,adm){
  var m=me(),mine=!!(t.claimedById&&m&&t.claimedById===m.id);
  var st=t.done?'done':(t.claimedById?'claimed':'free');
  var who,btn='';
  if(st==='free'){
    who='<div class="ot-who free">🟢 VOLNÝ — zatím ho nikdo nemá</div>';
    btn='<button class="btn-acc small ot-take" data-ot="claim" data-id="'+esc(t.id)+'">🤝 PŘEVZÍT</button>';
  }else if(st==='claimed'){
    who='<div class="ot-who'+(mine?' mine':'')+'">🛠 Pracuje na tom: <b>'+esc(t.claimedBy||'?')+(mine?' (ty)':'')+'</b> · od '+esc(t.claimedAt||'')+'</div>';
    if(mine)btn='<button class="btn-done" data-ot="done" data-id="'+esc(t.id)+'">✓ HOTOVO</button><button class="btn-micro" data-ot="release" data-id="'+esc(t.id)+'">UVOLNIT</button>';
    else if(adm)btn='<button class="btn-micro" data-ot="release" data-id="'+esc(t.id)+'" title="Uvolnit pro ostatní">UVOLNIT</button>';
  }else{
    who='<div class="ot-who">✅ Hotovo: <b>'+esc(t.doneBy||t.claimedBy||'?')+'</b> · '+esc(t.doneAt||'')+'</div>';
  }
  if(adm)btn+='<button class="btn-micro del" data-ot="del" data-id="'+esc(t.id)+'" title="Smazat">✕</button>';
  var pr=esc(t.priority||'normal');
  return '<div class="task-card '+pr+(t.done?' archived':'')+' ot-card ot-'+st+'">'+
    '<div class="task-top"><span class="task-name">'+esc(t.title)+'</span><span class="pchip '+pr+'">'+(PRIO[t.priority]||'NORMAL')+'</span></div>'+
    (t.desc?'<div class="task-desc">'+esc(t.desc)+'</div>':'')+who+
    '<div class="task-meta"><span class="task-date">Zadal '+esc(t.by||'vedení')+' · '+esc(t.date||'')+'</span><div class="task-resolve">'+btn+'</div></div></div>';
}
function listHtml(adm){
  var L=ots();
  var free=L.filter(function(t){return !t.done&&!t.claimedById;});
  var prog=L.filter(function(t){return !t.done&&t.claimedById;});
  var done=L.filter(function(t){return t.done;}).slice(-8).reverse();
  function sec(title,arr,empty){
    return '<div class="ot-sub">'+title+' ('+arr.length+')</div>'+(arr.length?arr.map(function(t){return card(t,adm);}).join(''):(empty?'<div class="empty-s">// '+empty+'</div>':''));
  }
  return sec('🟢 VOLNÉ — KDO PRVNÍ, TEN MLETE',free.slice().reverse(),'Žádný volný úkol')+
    sec('🛠 ROZPRACOVANÉ',prog.slice().reverse(),'Nikdo na ničem zrovna nepracuje')+
    (done.length?sec('✅ NEDÁVNO HOTOVÉ',done,''):'');
}

/* ── formulář pro vedení (postaví se jednou) ── */
function buildAdmin(){
  var root=$('otRootA');if(!root||root.dataset.built)return;
  root.dataset.built='1';
  root.innerHTML=
   '<div class="form-panel" style="margin:0 0 1rem"><div class="fp-title">// NOVÝ VOLNÝ ÚKOL PRO CELOU CREW</div><div class="form-grid">'+
     '<div class="field-group fg-full"><label class="fl">NÁZEV *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="ot-title" maxlength="80" placeholder="např. Doplnit sklad munice"/></div></div>'+
     '<div class="field-group fg-full"><label class="fl">BRIEFING</label><textarea id="ot-desc" class="adm-ta" maxlength="600"></textarea></div>'+
     '<div class="field-group"><label class="fl">PRIORITA</label><div class="iw"><span class="ip">&gt;_</span><select id="ot-prio"><option value="low">LOW</option><option value="normal" selected>NORMAL</option><option value="high">HIGH</option><option value="urgent">URGENT</option></select></div></div>'+
   '</div><div class="rx-hint" style="margin:0 0 .6rem">Úkol nemá konkrétního člena. Kdokoli ho vezme tlačítkem PŘEVZÍT, ostatní vidí, kdo na něm pracuje, a nikdo ho neudělá dvakrát.</div>'+
   '<div class="fp-ftr"><button class="btn-acc small" id="otCreate">📣 ZVEŘEJNIT PRO CREW</button>'+
   '<label class="ping-chk"><input type="checkbox" id="ot-ping"/><span>🔔 Označit Member</span></label><span id="otSt" class="smsg"></span></div></div>'+
   '<div id="otListA"></div>';
  $('otCreate').onclick=create;
}
async function create(){
  var m=me(),st=$('otSt');
  if(!m||!isAdmin()){toast('Volné úkoly zadává jen vedení','error');return;}
  var title=$('ot-title').value.trim(),desc=$('ot-desc').value.trim(),prio=$('ot-prio').value;
  if(!title){st.style.color='var(--red)';st.textContent='// ZADEJ NÁZEV';return;}
  var rec={id:uid(),title:title,desc:desc,priority:prio,date:nowStr(),ts:Date.now(),by:m.displayName,byId:m.id};
  try{
    await window.rxCas(OT,function(a){a.push(rec);return a.length>300?a.slice(-300):a;});
  }catch(e){console.error(e);toast('Uložení se nepovedlo, zkus to znovu','error');return;}
  var pr={low:['LOW',C_GREY],normal:['NORMAL',C_GREEN],high:['HIGH',C_ORANGE],urgent:['URGENT',C_RED]}[prio]||['NORMAL',C_GREEN];
  addLog('opentask',m.displayName+' zadal volný úkol "'+title+'".',{
    extraPing:pingBox('ot-ping'),
    embed:rich(pr[1],'🤝 NOVÝ VOLNÝ ÚKOL','**'+title+'**'+(desc?'\n'+desc:'')+'\n\nKdo ho chce, ať ho **převezme na webu** (záložka Úkoly).',[['⚡ Priorita',pr[0]]],{by:m.displayName})});
  $('ot-title').value='';$('ot-desc').value='';
  st.style.color='';st.textContent='// ZVEŘEJNĚNO';setTimeout(function(){st.textContent='';},2000);
  toast('Volný úkol zveřejněn ✓','success');paint(true);
}

/* ── akce: převzít / hotovo / uvolnit / smazat ── */
async function act(kind,id){
  var m=me();if(!m)return;
  var info={};
  try{
    await window.rxCas(OT,function(a){
      var t=a.filter(function(x){return x.id===id;})[0];
      if(!t){info.err='gone';return false;}
      if(kind==='del'){
        if(!isAdmin()){info.err='perm';return false;}
        info.t=JSON.parse(JSON.stringify(t));
        return a.filter(function(x){return x.id!==id;});
      }
      if(t.done){info.err='done';return false;}
      if(kind==='claim'){
        if(t.claimedById&&t.claimedById!==m.id){info.err='taken';info.by=t.claimedBy;return false;}
        t.claimedById=m.id;t.claimedBy=m.displayName;t.claimedAt=nowStr();
      }else if(kind==='done'){
        if(t.claimedById!==m.id&&!isAdmin()){info.err='perm';return false;}
        t.done=true;t.doneBy=m.displayName;t.doneAt=nowStr();
        if(!t.claimedById){t.claimedById=m.id;t.claimedBy=m.displayName;}
      }else if(kind==='release'){
        if(t.claimedById!==m.id&&!isAdmin()){info.err='perm';return false;}
        info.prev=t.claimedBy;delete t.claimedById;delete t.claimedBy;delete t.claimedAt;
      }
      info.t=JSON.parse(JSON.stringify(t));
      return a;
    });
  }catch(e){console.error(e);toast('Uložení se nepovedlo, zkus to znovu','error');paint(true);return;}
  if(info.err){
    var msg={gone:'Úkol už neexistuje',done:'Úkol už je hotový',perm:'Na tohle nemáš oprávnění',taken:'⛔ Tenhle úkol už převzal '+(info.by||'někdo jiný')}[info.err]||'Nepovedlo se';
    toast(msg,'error',4500);paint(true);return;
  }
  var t=info.t,by=m.displayName;
  if(kind==='claim'){
    addLog('opentask',by+' převzal volný úkol "'+t.title+'".',{embed:rich(C_BLUE,'🛠 ÚKOL PŘEVZAT','**'+t.title+'**',[['🧑 Pracuje na tom',by]],{by:by})});
    toast('Úkol je tvůj ✓','success');
  }else if(kind==='done'){
    addLog('opentask',by+' dokončil volný úkol "'+t.title+'".',{embed:rich(C_GREEN,'✅ ÚKOL HOTOV','**'+t.title+'**',[['🧑 Splnil',by]],{by:by})});
    toast('Úkol označen jako hotový ✓','success');
  }else if(kind==='release'){
    addLog('opentask',by+' uvolnil úkol "'+t.title+'"'+(info.prev&&info.prev!==by?' (měl ho '+info.prev+')':'')+'.',{embed:rich(C_ORANGE,'↩ ÚKOL JE ZASE VOLNÝ','**'+t.title+'**',[['🧑 Uvolnil',by]],{by:by})});
    toast('Úkol je zase volný','info');
  }else if(kind==='del'){
    addLog('opentask',by+' smazal volný úkol "'+t.title+'".',{noDiscord:true});
    toast('Úkol smazán','info');
  }
  paint(true);
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-ot]');if(!b||b.disabled)return;
  var kind=b.getAttribute('data-ot'),id=b.getAttribute('data-id');
  if(kind==='del'){
    var t=ots().filter(function(x){return x.id===id;})[0];
    if(typeof window.tscDialog==='function'){
      window.tscDialog({title:'⚠ SMAZAT ÚKOL?',text:esc(t?t.title:''),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},function(){act('del',id);});
    }else if(window.confirm('Smazat úkol?'))act('del',id);
    return;
  }
  b.disabled=true;act(kind,id);
});

/* ── vykreslení ── */
function paint(force){
  if(!me())return;
  inject();
  var mt=$('mt-tasks'),at=$('at-tasks'),mr=$('otRootM'),ar=$('otRootA');
  if(mr&&mt&&mt.classList.contains('active')){
    var h='<div class="ot-head"><span class="t">🤝 VOLNÉ ÚKOLY PRO CREW</span><span class="c">Převezmi úkol tlačítkem — ostatní uvidí, že na něm pracuješ.</span></div>'+listHtml(false);
    if(force||mr.dataset.h!==h){mr.dataset.h=h;mr.innerHTML=h;}
  }
  if(ar&&at&&at.classList.contains('active')&&isAdmin()){
    buildAdmin();
    var box=$('otListA');
    if(box){
      var h2='<div class="ot-head"><span class="t">🤝 VOLNÉ ÚKOLY — PŘEHLED</span></div>'+listHtml(true);
      if(force||box.dataset.h!==h2){box.dataset.h=h2;box.innerHTML=h2;}
    }
  }
}
var _rmt=window.renderMemberTasks;
if(typeof _rmt==='function')window.renderMemberTasks=function(){var r=_rmt.apply(this,arguments);try{paint(false);}catch(e){console.error(e);}return r;};
var _rat=window.renderAdminTasks;
if(typeof _rat==='function')window.renderAdminTasks=function(){var r=_rat.apply(this,arguments);try{paint(false);}catch(e){console.error(e);}return r;};
setInterval(function(){if(!document.hidden)try{paint(false);}catch(e){console.error('opentasks',e);}},1500);
})();


/* ═══════════════════════════════════════════════════════
   2) KOPÍROVAT PRO DISCORD — Heisty a Omluvenky
   ═══════════════════════════════════════════════════════ */
(function(){
'use strict';
var LIM=1990;
function cut(s,n){s=String(s||'');return s.length>n?s.slice(0,Math.max(0,n-1))+'…':s;}
function dcz(d){var p=String(d||'').split('-');return p.length===3?(+p[2])+'. '+(+p[1])+'. '+p[0]:(d||'—');}

function heistText(h){
  var crew=(typeof heistCrewText==='function')?heistCrewText(h):'';
  var L=['**💎 HEIST — '+h.target+'**',
    (h.escaped?'✅ **Ujeli**':'❌ **Neujeli**')+' · 👥 Lidí: **'+h.people+'**'];
  if(crew)L.push('🧑‍🤝‍🧑 Parta: '+crew);
  L.push('🧑 Vedl: '+h.memberName,'💰 Loot: '+h.loot,'📅 '+h.date,'','📝 **Průběh:**');
  var head=L.join('\n')+'\n';
  return head+cut(h.desc,LIM-head.length);
}
function excuseText(e){
  var when=(e.dateTo&&e.dateTo!==e.date)?dcz(e.date)+' – '+dcz(e.dateTo):dcz(e.date);
  var t='Dobrý den,\n\noznamuji, že se dne **'+when+'** nemohu zúčastnit **'+e.event+'**.\n\n'+
    'Důvod: **'+e.reason+'**\n\n'+
    'Předpokládaná délka nepřítomnosti: **'+(e.length||'neuvedena')+'**\n\n'+
    (e.note?'Poznámka: '+e.note+'\n\n':'')+
    'S pozdravem,\n**'+e.memberName+'**';
  return cut(t,LIM);
}

/* heist: tlačítko přímo v kartě */
var _hc=window.heistCard;
if(typeof _hc==='function')window.heistCard=function(h){
  var s=_hc.apply(this,arguments);
  if(!h||!h.id||typeof s!=='string')return s;
  var btn='<div class="cp-row"><button type="button" class="btn-micro" data-cph="'+esc(h.id)+'">📋 KOPÍROVAT PRO DISCORD</button></div>';
  return s.replace(/<\/div>$/,function(){return btn+'</div>';});
};

/* omluvenky: tlačítko se doplní po vykreslení */
function paintEx(hostId,list){
  var cards=document.querySelectorAll('#'+hostId+' .excuse-card');
  var rev=list.slice().reverse();
  Array.prototype.forEach.call(cards,function(c,i){
    var e=rev[i];if(!e||c.querySelector('.cp-row'))return;
    c.insertAdjacentHTML('beforeend','<div class="cp-row"><button type="button" class="btn-micro" data-cpx="'+esc(e.id)+'">📋 KOPÍROVAT PRO DISCORD</button></div>');
  });
}
var _ra=window.renderAdminExcuses;
if(typeof _ra==='function')window.renderAdminExcuses=function(){
  var r=_ra.apply(this,arguments);paintEx('allExcuses',DB.get('excuses')||[]);return r;
};
var _rm=window.renderMyExcuses;
if(typeof _rm==='function')window.renderMyExcuses=function(){
  var r=_rm.apply(this,arguments),m=getMember();
  if(m)paintEx('myExcuses',(DB.get('excuses')||[]).filter(function(e){return e.memberId===m.id;}));
  return r;
};

document.addEventListener('click',function(ev){
  var h=ev.target.closest&&ev.target.closest('[data-cph]');
  if(h){
    var x=(DB.get('heists')||[]).filter(function(y){return y.id===h.getAttribute('data-cph');})[0];
    if(x)window.rxCopy(heistText(x),'Heist zkopírován — vlož ho na Discord ✓');
    return;
  }
  var c=ev.target.closest&&ev.target.closest('[data-cpx]');
  if(c){
    var e=(DB.get('excuses')||[]).filter(function(y){return y.id===c.getAttribute('data-cpx');})[0];
    if(e)window.rxCopy(excuseText(e),'Omluvenka zkopírována — vlož ji na Discord ✓');
  }
});
})();


/* ═══════════════════════════════════════════════════════
   3) WIKI FRAKCE
   ═══════════════════════════════════════════════════════ */
(function(){
'use strict';
var KEY='wiki',CFG='wikiCfg',MAXP=150,MAXH=40000;
function $(id){return document.getElementById(id);}
function pages(){var a=DB.get(KEY);return Array.isArray(a)?a:[];}
function wcfg(){var c=DB.get(CFG)||{};return {ids:Array.isArray(c.ids)?c.ids:[]};}
function canEdit(){var m=getMember();return !!m&&(isAdmin()||wcfg().ids.indexOf(m.id)!==-1);}
function sid(s){return s==='a'?'A':'M';}

if(!SECTIONS.some(function(x){return x.key==='wiki';}))SECTIONS.push({key:'wiki',label:'Wiki frakce'});
LOG_ICONS.wiki='📚';LOG_LABELS.wiki='WIKI';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.wiki='A';

/* ── sanitizace (whitelist) — HTML se ukládá i zobrazuje jen přes ni ── */
var OKT={B:1,STRONG:1,I:1,EM:1,U:1,S:1,STRIKE:1,BR:1,P:1,DIV:1,SPAN:1,FONT:1,UL:1,OL:1,LI:1,H2:1,H3:1,BLOCKQUOTE:1,A:1,IMG:1,HR:1,CODE:1,PRE:1};
var VOID={BR:1,HR:1,IMG:1};
var COL=/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i;
var OKC={'color':COL,'background-color':COL,'text-align':/^(left|right|center|justify)$/,
  'font-weight':/^(normal|bold|\d{3})$/,'font-style':/^(normal|italic)$/,
  'text-decoration':/^(none|underline|line-through)( (underline|line-through))?$/,
  'text-decoration-line':/^(none|underline|line-through)( (underline|line-through))?$/};
var URLRX=/^https?:\/\/[^\s"'<>]+$/i;
function clean(src,dst){
  Array.prototype.forEach.call(src.childNodes,function(n){
    if(n.nodeType===3){dst.appendChild(document.createTextNode(n.nodeValue));return;}
    if(n.nodeType!==1)return;
    var t=n.tagName;
    if(/^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE|EMBED|FORM|INPUT|BUTTON|SVG)$/.test(t))return;
    if(!OKT[t]){clean(n,dst);return;}
    var e=document.createElement(t==='FONT'?'span':(t==='STRIKE'?'s':t.toLowerCase())),css=[];
    if(t==='FONT'){var c=n.getAttribute('color');if(c&&COL.test(c))css.push('color:'+c);}
    if(t==='A'){
      var hr=n.getAttribute('href')||'';
      if(!URLRX.test(hr)){clean(n,dst);return;}
      e.setAttribute('href',hr);e.setAttribute('target','_blank');e.setAttribute('rel','noopener noreferrer');
    }
    if(t==='IMG'){
      var sr=n.getAttribute('src')||'';if(!URLRX.test(sr))return;
      e.setAttribute('src',sr);e.setAttribute('alt',(n.getAttribute('alt')||'').slice(0,100));e.setAttribute('loading','lazy');
      dst.appendChild(e);return;
    }
    for(var i=0;i<n.style.length;i++){
      var p=n.style[i],v=(n.style.getPropertyValue(p)||'').trim();
      if(OKC[p]&&OKC[p].test(v))css.push(p+':'+v);
    }
    if(css.length)e.setAttribute('style',css.join(';'));
    if(!VOID[t])clean(n,e);
    dst.appendChild(e);
  });
}
function sanitize(html){
  var d=new DOMParser().parseFromString('<body>'+String(html||'')+'</body>','text/html'),o=document.createElement('div');
  clean(d.body,o);return o.innerHTML;
}
function plainOf(html){var d=document.createElement('div');d.innerHTML=sanitize(html);return (d.textContent||'').replace(/\s+/g,' ').trim();}

/* ── záložka v menu + obsah ── */
(function inject(){
  var mn=document.querySelector('#memberScreen .sb-nav'),mm=document.querySelector('#memberScreen .main');
  if(mn&&mm&&!$('mt-wiki')){
    var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('wiki',this)");
    b.innerHTML='<span class="ni">📚</span><span class="nl">WIKI</span>';
    var af=mn.querySelector('.nb[onclick*="\'rules\'"]')||mn.querySelector('.nb[onclick*="\'calendar\'"]');
    if(af)af.insertAdjacentElement('afterend',b);else mn.appendChild(b);
    mm.insertAdjacentHTML('beforeend','<div id="mt-wiki" class="mt"><div class="ph"><div class="pt">📚 // WIKI FRAKCE</div></div><div id="wkRootM" class="wk-wrap"></div></div>');
  }
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(an&&am&&!$('at-wiki')){
    var c=document.createElement('button');c.className='nb';c.setAttribute('onclick',"aTab('wiki',this)");
    c.innerHTML='<span class="ni">📚</span><span class="nl">WIKI</span>';
    var ac=an.querySelector('.nb[onclick*="\'rules\'"]')||an.querySelector('.nb[onclick*="\'calendar\'"]');
    if(ac)ac.insertAdjacentElement('afterend',c);else an.appendChild(c);
    am.insertAdjacentHTML('beforeend','<div id="at-wiki" class="at"><div class="ph"><div class="pt">📚 // WIKI FRAKCE</div></div><div id="wkRootA" class="wk-wrap"></div></div>');
  }
})();

/* ── stav (zvlášť pro členskou a admin část) ── */
var S={m:{view:null,edit:null,q:'',cat:'all'},a:{view:null,edit:null,q:'',cat:'all'}};

/* ── výběr v editoru ── */
var saved=null,savedEd=null;
document.addEventListener('selectionchange',function(){
  var sel=getSelection();if(!sel||!sel.rangeCount)return;
  var n=sel.anchorNode,el=n&&(n.nodeType===1?n:n.parentElement);
  el=el&&el.closest&&el.closest('.wk-ed');
  if(el){saved=sel.getRangeAt(0).cloneRange();savedEd=el;}
});
function restore(ed){
  ed.focus();
  if(saved&&savedEd===ed){var s=getSelection();s.removeAllRanges();s.addRange(saved);}
}
function exec(ed,c,v){
  restore(ed);
  try{document.execCommand('styleWithCSS',false,true);}catch(e){}
  document.execCommand(c,false,v==null?null:v);
}

/* ── sestavení základu (jednou) ── */
function build(sc){
  var root=$('wkRoot'+sid(sc));if(!root||root.dataset.built)return;
  root.dataset.built='1';var X=sid(sc);
  root.innerHTML=
   '<div class="wk-bar" id="wkBar'+X+'"><input type="search" class="wh-search" id="wkQ'+X+'" placeholder="🔍 Hledat ve wiki…" autocomplete="off" aria-label="Hledat ve wiki"/>'+
   '<select class="st-range" id="wkC'+X+'" aria-label="Kategorie"></select>'+
   '<button type="button" class="btn-acc small" data-wk="new" id="wkNew'+X+'">➕ NOVÁ STRÁNKA</button></div>'+
   '<div class="wk-body" id="wkBody'+X+'"></div>';
  $('wkQ'+X).addEventListener('input',function(){S[sc].q=this.value;paint(sc,true);});
  $('wkC'+X).addEventListener('change',function(){S[sc].cat=this.value;paint(sc,true);});
  root.addEventListener('click',function(e){
    var b=e.target.closest('[data-wk]');
    if(b){onAct(sc,b.getAttribute('data-wk'),b.getAttribute('data-id'));return;}
    var im=e.target.closest('.wk-content img');
    if(im&&typeof boostZoom==='function'){e.preventDefault();boostZoom(im.src);}
  });
  /* panel oprávnění */
  root.addEventListener('change',function(e){
    var t=e.target;if(!t.getAttribute||t.getAttribute('data-wperm')===null)return;
    var m=getMember();if(!m||!isAdmin()){toast('Oprávnění smí měnit jen admin','error');return;}
    var ids=wcfg().ids.slice(),id=t.getAttribute('data-wperm'),i=ids.indexOf(id);
    if(t.checked&&i===-1)ids.push(id);else if(!t.checked&&i!==-1)ids.splice(i,1);
    DB.set(CFG,{ids:ids});
    var mm=(DB.get('members')||[]).filter(function(x){return x.id===id;})[0];
    addLog('wiki',m.displayName+(t.checked?' povolil ':' odebral ')+'členu '+(mm?mm.displayName:'?')+' úpravy wiki.',{noDiscord:true});
    toast('Oprávnění uložena','success');paint(sc,true);
  });
}

function onAct(sc,a,id){
  var st=S[sc];
  if(a==='open'){st.view=id;paint(sc,true);var r=$('wkRoot'+sid(sc));if(r)r.scrollIntoView({block:'start'});}
  else if(a==='back'){st.view=null;st.edit=null;paint(sc,true);}
  else if(a==='new'){if(!canEdit())return;st.edit={id:null,rev:0};paint(sc,true);}
  else if(a==='edit'){
    if(!canEdit())return;
    var p=pages().filter(function(x){return x.id===id;})[0];if(!p)return;
    st.edit={id:id,rev:p.rev||0};paint(sc,true);
  }
  else if(a==='cancel'){st.edit=null;paint(sc,true);}
  else if(a==='save')save(sc);
  else if(a==='del')del(sc,id);
  else if(a==='seed')seed(sc);
  else if(a==='copy'){
    var q=pages().filter(function(x){return x.id===id;})[0];if(!q)return;
    var d=document.createElement('div');d.innerHTML=sanitize(q.html);
    window.rxCopy(q.title+'\n\n'+(d.innerText||d.textContent||''),'Text stránky zkopírován ✓');
  }
}

/* ── editor ── */
var SW=['#ffffff','#e0d5b0','#e0b52a','#e67e22','#e74c3c','#2ecc71','#4a90d9','#e056fd'];
function editorHtml(sc,p){
  var X=sid(sc),cats={};
  pages().forEach(function(x){if(x.cat)cats[x.cat]=1;});
  var dl='<datalist id="wkCats'+X+'">'+Object.keys(cats).map(function(c){return '<option value="'+esc(c)+'"></option>';}).join('')+'</datalist>';
  return '<div class="form-panel" style="margin:0 0 1rem"><div class="fp-title">// '+(p?'UPRAVIT STRÁNKU':'NOVÁ STRÁNKA')+'</div><div class="form-grid">'+
    '<div class="field-group"><label class="fl">NÁZEV *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="wkT'+X+'" maxlength="80" placeholder="např. Pravidla heistů"/></div></div>'+
    '<div class="field-group"><label class="fl">KATEGORIE</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="wkK'+X+'" list="wkCats'+X+'" maxlength="30" placeholder="např. Postupy, Role, Kódy…" autocomplete="off"/>'+dl+'</div></div>'+
    '<div class="field-group fg-full"><label class="fl">OBSAH</label>'+
      '<div class="esc-tools" data-tb="'+X+'">'+
        '<select class="esc-sel" data-bl="1"><option value="">Styl…</option><option value="h2">Nadpis</option><option value="h3">Podnadpis</option><option value="p">Odstavec</option><option value="blockquote">Citace</option><option value="pre">Kód / blok</option></select>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb" data-c="bold" title="Tučné"><b>B</b></button>'+
        '<button type="button" class="esc-tb" data-c="italic" title="Kurzíva"><i>I</i></button>'+
        '<button type="button" class="esc-tb" data-c="underline" title="Podtržené"><u>U</u></button>'+
        '<button type="button" class="esc-tb" data-c="strikeThrough" title="Přeškrtnuté"><s>S</s></button>'+
        '<span class="esc-sep"></span>'+
        SW.map(function(c){return '<button type="button" class="esc-tb wk-sw" data-fc="'+c+'" style="background:'+c+'" title="Barva písma '+c+'"></button>';}).join('')+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb" data-c="justifyLeft" title="Vlevo"><svg viewBox="0 0 16 16"><path d="M2 3h12M2 6.5h8M2 10h12M2 13.5h8"/></svg></button>'+
        '<button type="button" class="esc-tb" data-c="justifyCenter" title="Na střed"><svg viewBox="0 0 16 16"><path d="M2 3h12M4 6.5h8M2 10h12M4 13.5h8"/></svg></button>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb" data-c="insertUnorderedList" title="Odrážky"><svg viewBox="0 0 16 16"><path d="M6 3.5h8M6 8h8M6 12.5h8"/><circle cx="2.7" cy="3.5" r="1"/><circle cx="2.7" cy="8" r="1"/><circle cx="2.7" cy="12.5" r="1"/></svg></button>'+
        '<button type="button" class="esc-tb" data-c="insertOrderedList" title="Číslování">1.</button>'+
        '<button type="button" class="esc-tb" data-c="insertHorizontalRule" title="Oddělovač">―</button>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb" data-ln="1" title="Odkaz">🔗</button>'+
        '<button type="button" class="esc-tb" data-im="1" title="Vložit obrázek z odkazu">🖼</button>'+
        '<button type="button" class="esc-tb" data-c="removeFormat" title="Smazat formátování">🧹</button>'+
      '</div>'+
      '<div id="wkE'+X+'" class="esc-ed wk-ed" contenteditable="true" data-ph="Napiš postup, pravidla, kódy… Můžeš vkládat nadpisy, seznamy, odkazy i obrázky."></div></div>'+
    '</div><div class="fp-ftr"><button type="button" class="btn-acc small" data-wk="save">💾 ULOŽIT STRÁNKU</button>'+
    '<button type="button" class="btn-ghost small" data-wk="cancel">ZRUŠIT</button>'+
    '<label class="ping-chk"><input type="checkbox" id="wkP'+X+'"/><span>📌 Připnout nahoru</span></label>'+
    '<label class="ping-chk"><input type="checkbox" id="wkN'+X+'"/><span>📤 Oznámit na Discordu</span></label>'+
    '<span id="wkS'+X+'" class="smsg"></span></div></div>';
}
function bindEditor(sc,p){
  var X=sid(sc),ed=$('wkE'+X),tb=document.querySelector('[data-tb="'+X+'"]');
  if(p){
    $('wkT'+X).value=p.title||'';$('wkK'+X).value=p.cat||'';$('wkP'+X).checked=!!p.pin;
    ed.innerHTML=sanitize(p.html||'');
  }
  tb.addEventListener('mousedown',function(e){if(e.target.closest('.esc-tb'))e.preventDefault();});
  tb.addEventListener('click',function(e){
    var b=e.target.closest('.esc-tb');if(!b)return;
    if(b.hasAttribute('data-c'))exec(ed,b.getAttribute('data-c'));
    else if(b.hasAttribute('data-fc'))exec(ed,'foreColor',b.getAttribute('data-fc'));
    else if(b.hasAttribute('data-ln'))askUrl(ed,'🔗 ODKAZ','Adresa odkazu (začíná https://)',function(u){
      restore(ed);
      var sel=getSelection();
      if(sel&&sel.isCollapsed)document.execCommand('insertHTML',false,'<a href="'+esc(u)+'">'+esc(u)+'</a>');
      else exec(ed,'createLink',u);
    });
    else if(b.hasAttribute('data-im'))askUrl(ed,'🖼 OBRÁZEK','Odkaz na obrázek (Fivemanage / Discord, https://…)',function(u){
      restore(ed);document.execCommand('insertImage',false,u);
    });
  });
  tb.addEventListener('change',function(e){
    var s=e.target;if(!s.hasAttribute||!s.hasAttribute('data-bl')||!s.value)return;
    exec(ed,'formatBlock',s.value);s.selectedIndex=0;
  });
  ed.addEventListener('paste',function(e){
    e.preventDefault();
    var cd=e.clipboardData||window.clipboardData,h=cd.getData('text/html'),t=cd.getData('text/plain');
    document.execCommand('insertHTML',false,h?sanitize(h):esc(t));
  });
}
function askUrl(ed,title,label,cb){
  function go(v){
    v=String(v||'').trim();
    if(!URLRX.test(v)){toast('Odkaz musí začínat https://','error');return;}
    cb(v);
  }
  if(typeof window.tscDialog==='function')
    window.tscDialog({title:title,text:esc(label),input:true,value:'https://',ok:'VLOŽIT',cancel:'ZRUŠIT'},go);
  else go(window.prompt(label,'https://'));
}

/* ── ukládání ── */
async function save(sc){
  var m=getMember(),X=sid(sc),st=S[sc],msg=$('wkS'+X);
  function err(t){msg.style.color='var(--red)';msg.textContent=t;}
  if(!m||!canEdit()){toast('Wiki smí upravovat jen určení členové','error');return;}
  var title=$('wkT'+X).value.trim(),cat=$('wkK'+X).value.trim().replace(/\s+/g,' '),pin=$('wkP'+X).checked;
  var html=sanitize($('wkE'+X).innerHTML),plain=plainOf(html);
  if(!title){err('// ZADEJ NÁZEV');return;}
  if(!plain&&html.indexOf('<img')===-1){err('// STRÁNKA JE PRÁZDNÁ');return;}
  if(html.length>MAXH){err('// STRÁNKA JE PŘÍLIŠ DLOUHÁ');return;}
  var id=st.edit&&st.edit.id,rev=st.edit?st.edit.rev:0,nid=id||uid(),info={isNew:!id};
  try{
    await window.rxCas(KEY,function(a){
      var p=id?a.filter(function(x){return x.id===id;})[0]:null;
      if(id&&!p){info.gone=true;return false;}
      if(p&&(p.rev||0)!==rev){info.conflict=p.editedBy||p.byName||'někdo jiný';return false;}
      if(!p){
        if(a.length>=MAXP){info.full=true;return false;}
        p={id:nid,by:m.id,byName:m.displayName,date:nowStr(),ts:Date.now(),rev:0};a.push(p);
      }else{p.edited=nowStr();p.editedBy=m.displayName;}
      p.title=title;p.cat=cat;p.html=html;p.pin=pin;p.rev=(p.rev||0)+1;
      return a;
    });
  }catch(e){console.error(e);err('// ULOŽENÍ SE NEPOVEDLO — ZKUS TO ZNOVU');return;}
  if(info.gone){err('// STRÁNKA MEZITÍM BYLA SMAZÁNA');return;}
  if(info.full){err('// DOSAŽEN LIMIT '+MAXP+' STRÁNEK');return;}
  if(info.conflict){err('// STRÁNKU MEZITÍM UPRAVIL '+String(info.conflict).toUpperCase()+' — ZKOPÍRUJ SI TEXT A OTEVŘI JI ZNOVU');return;}
  var notify=$('wkN'+X).checked;
  addLog('wiki',m.displayName+(info.isNew?' vytvořil':' upravil')+' wiki stránku "'+title+'".',notify?{
    embed:rich(C_BLUE,'📚 WIKI — '+(info.isNew?'NOVÁ STRÁNKA':'STRÁNKA UPRAVENA'),'**'+title+'**'+(plain?'\n'+clip(plain,300):''),[['📂 Kategorie',cat||'—'],['🧑 Autor',m.displayName]],{by:m.displayName})
  }:{noDiscord:true});
  toast(info.isNew?'Stránka vytvořena ✓':'Stránka uložena ✓','success');
  st.edit=null;st.view=nid;paint(sc,true);
}
function del(sc,id){
  var m=getMember(),p=pages().filter(function(x){return x.id===id;})[0];
  if(!m||!p||!canEdit())return;
  function go(){
    window.rxCas(KEY,function(a){return a.filter(function(x){return x.id!==id;});}).then(function(){
      addLog('wiki',m.displayName+' smazal wiki stránku "'+p.title+'".',{noDiscord:true});
      toast('Stránka smazána','info');S[sc].view=null;paint('m',true);paint('a',true);
    }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
  }
  if(typeof window.tscDialog==='function')
    window.tscDialog({title:'⚠ SMAZAT STRÁNKU?',text:esc(p.title)+'<div class="tsc-sub">Tuto akci nelze vrátit.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Smazat stránku?'))go();
}

/* ── ukázkové stránky (jen když je wiki prázdná) ── */
function seed(sc){
  var m=getMember();if(!m||!canEdit())return;
  var now=nowStr(),base=Date.now();
  var S0=[
    ['Jak psát heist report','Postupy','<h2>Kdo píše report</h2><p>Report píše ten, kdo akci <b>vedl</b>. Odešle ho hned po akci.</p><h3>Co do něj patří</h3><ul><li>Co se vykrádalo a kde</li><li>Kdo se účastnil</li><li>Loot a jeho rozdělení</li><li>Jak akce probíhala, co se povedlo a co ne</li></ul><blockquote>Tohle je ukázková stránka — přepiš ji podle toho, jak to funguje u vás.</blockquote>'],
    ['Role v akci','Role','<h2>Role v akci</h2><p>Sem popiš, kdo dělá co: řidič, hacker, krytí, vedoucí akce…</p><ul><li><b>Vedoucí</b> — velí, píše report</li><li><b>Řidič</b> — zajišťuje únik</li><li><b>Krytí</b> — hlídá okolí</li></ul>'],
    ['Kódy a vysílačka','Kódy','<h2>Kódy a vysílačka</h2><p>Sem patří domluvená slova a postupy při komunikaci. Aktuální frekvence najdeš v záložce Vysílačka.</p><pre>Příklad: „Zelená“ = vše v pořádku</pre>']
  ];
  window.rxCas(KEY,function(a){
    if(a.length)return false;
    S0.forEach(function(x,i){a.push({id:uid(),title:x[0],cat:x[1],html:x[2],by:m.id,byName:m.displayName,date:now,ts:base+i,rev:1,pin:false});});
    return a;
  }).then(function(r){
    if(!r.aborted){addLog('wiki',m.displayName+' vložil ukázkové wiki stránky.',{noDiscord:true});toast('Ukázkové stránky vloženy ✓','success');}
    paint('m',true);paint('a',true);
  }).catch(function(e){console.error(e);toast('Vložení se nepovedlo','error');});
}

/* ── seznam, detail, oprávnění ── */
function listHtml(sc){
  var st=S[sc],L=pages(),q=normS(st.q.trim());
  var vis=L.filter(function(p){
    if(st.cat!=='all'&&(p.cat||'Ostatní')!==st.cat)return false;
    return !q||normS(p.title+' '+(p.cat||'')+' '+plainOf(p.html)).indexOf(q)!==-1;
  });
  var h='';
  if(!L.length){
    h='<div class="empty-s">// Wiki je zatím prázdná'+(canEdit()?' — vytvoř první stránku nebo vlož ukázkové.':'')+'</div>'+
      (canEdit()?'<div class="fp-ftr" style="justify-content:center"><button type="button" class="btn-ghost small" data-wk="seed">✨ VLOŽIT UKÁZKOVÉ STRÁNKY</button></div>':'');
  }else if(!vis.length){
    h='<div class="empty-s">// Nic nenalezeno</div>';
  }else{
    var groups={};
    vis.forEach(function(p){var c=p.cat||'Ostatní';(groups[c]=groups[c]||[]).push(p);});
    Object.keys(groups).sort(function(a,b){return a==='Ostatní'?1:(b==='Ostatní'?-1:a.localeCompare(b,'cs'));}).forEach(function(c){
      var arr=groups[c].sort(function(a,b){return (b.pin?1:0)-(a.pin?1:0)||String(a.title).localeCompare(String(b.title),'cs');});
      h+='<div class="wk-cat">'+esc(c.toUpperCase())+' ('+arr.length+')</div><div class="wk-grid">'+arr.map(function(p){
        var sn=plainOf(p.html);
        return '<button type="button" class="wk-card'+(p.pin?' pin':'')+'" data-wk="open" data-id="'+esc(p.id)+'"><b>'+(p.pin?'📌 ':'')+esc(p.title)+'</b>'+
          (sn?'<span class="s">'+esc(sn.slice(0,120))+(sn.length>120?'…':'')+'</span>':'')+
          '<small>'+esc(p.editedBy?'upravil '+p.editedBy+' · '+(p.edited||''):(p.byName||'')+' · '+(p.date||''))+'</small></button>';
      }).join('')+'</div>';
    });
  }
  if(isAdmin()){
    var ids=wcfg().ids,ms=(DB.get('members')||[]).filter(function(x){return !x.hidden&&!x.adminAccess;})
      .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
    h+='<div class="form-panel wk-perm" style="margin-left:0;margin-right:0"><div class="fp-title">// KDO SMÍ UPRAVOVAT WIKI</div>'+
      '<div class="rx-hint" style="margin:0 0 .5rem">Admini upravují vždy. Zaškrtni další členy, kteří smí stránky vytvářet a upravovat. Číst můžou všichni.</div>'+
      '<div class="pick-list">'+(ms.length?ms.map(function(x){
        return '<label class="pick-item"><input type="checkbox" data-wperm="'+esc(x.id)+'"'+(ids.indexOf(x.id)!==-1?' checked':'')+'/><span>'+esc(x.displayName)+' <em>('+esc(x.position)+')</em></span></label>';
      }).join(''):'<span class="pick-item off">Žádní další členové</span>')+'</div></div>';
  }
  return h;
}
function pageHtml(sc,p){
  var ce=canEdit();
  return '<div class="fp-ftr" style="margin-bottom:.8rem"><button type="button" class="btn-ghost small" data-wk="back">← ZPĚT NA SEZNAM</button></div>'+
    '<div class="wk-page"><div class="wk-ph"><div><div class="wk-t">'+(p.pin?'📌 ':'')+esc(p.title)+'</div>'+
    '<div class="wk-meta">'+(p.cat?'<span class="wk-tag">'+esc(p.cat)+'</span>':'')+esc(p.byName||'')+' · '+esc(p.date||'')+(p.editedBy?' · upravil '+esc(p.editedBy)+' ('+esc(p.edited||'')+')':'')+'</div></div>'+
    '<div class="wk-act"><button type="button" class="btn-micro" data-wk="copy" data-id="'+esc(p.id)+'">📋 KOPÍROVAT TEXT</button>'+
    (ce?'<button type="button" class="btn-micro" data-wk="edit" data-id="'+esc(p.id)+'">✎ UPRAVIT</button><button type="button" class="btn-micro del" data-wk="del" data-id="'+esc(p.id)+'">✕ SMAZAT</button>':'')+'</div></div>'+
    '<div class="wk-content">'+sanitize(p.html)+'</div></div>';
}

/* ── vykreslení ── */
function paint(sc,force){
  var root=$('wkRoot'+sid(sc)),X=sid(sc);
  if(!root||!getMember())return;
  build(sc);
  var st=S[sc],body=$('wkBody'+X),bar=$('wkBar'+X);
  if(!body)return;
  /* při psaní se nic nepřekresluje */
  if(st.edit){
    var key='edit:'+(st.edit.id||'new');
    if(body.dataset.mode===key&&!force)return;
    if(body.dataset.mode===key&&force&&$('wkE'+X))return;
    var p=st.edit.id?pages().filter(function(x){return x.id===st.edit.id;})[0]:null;
    if(st.edit.id&&!p){st.edit=null;paint(sc,true);return;}
    body.innerHTML=editorHtml(sc,p);body.dataset.mode=key;body.dataset.h='';
    bar.style.display='none';bindEditor(sc,p);return;
  }
  body.dataset.mode='view';bar.style.display='';
  /* kategorie v rozbalovátku */
  var sel=$('wkC'+X),cats={};
  pages().forEach(function(p){cats[p.cat||'Ostatní']=1;});
  var opts='<option value="all">Všechny kategorie</option>'+Object.keys(cats).sort(function(a,b){return a.localeCompare(b,'cs');}).map(function(c){
    return '<option value="'+esc(c)+'"'+(st.cat===c?' selected':'')+'>'+esc(c)+'</option>';}).join('');
  if(st.cat!=='all'&&!cats[st.cat]){st.cat='all';}
  if(sel&&document.activeElement!==sel&&sel.dataset.h!==opts){sel.dataset.h=opts;sel.innerHTML=opts;sel.value=st.cat;}
  $('wkNew'+X).style.display=canEdit()?'':'none';
  var h;
  if(st.view){
    var pg=pages().filter(function(x){return x.id===st.view;})[0];
    if(!pg){st.view=null;h=listHtml(sc);}else{h=pageHtml(sc,pg);bar.style.display='none';}
  }else h=listHtml(sc);
  if(force||body.dataset.h!==h){
    var a=document.activeElement;
    if(!force&&a&&body.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
    body.dataset.h=h;body.innerHTML=h;
  }
}

/* ── napojení do webu ── */
if(typeof M_RENDER!=='undefined')M_RENDER.wiki=function(){paint('m',false);};
if(typeof A_RENDER!=='undefined')A_RENDER.wiki=function(){paint('a',false);};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='wiki')paint('m',true);return r;};
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='wiki')paint('a',true);return r;};
setInterval(function(){
  if(document.hidden||!getMember())return;
  try{
    if($('mt-wiki')&&$('mt-wiki').classList.contains('active'))paint('m',false);
    if($('at-wiki')&&$('at-wiki').classList.contains('active'))paint('a',false);
  }catch(e){console.error('wiki',e);}
},1500);
})();

/* ═══════════════════════════════════════════════════════
   4) WIKI — GENERÁTOR TEXTU (návody, jak co zapisovat)
   ═══════════════════════════════════════════════════════ */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
var KEY='wiki',CFG='wikiCfg',CAT='Návody';

/* ── šablony: name, icon, where, fields[[pole, jak vyplnit, příklad]], rules[], example ── */
var T=[
{k:'report',n:'Hlášení',i:'📄',where:'Člen → Hlášení',
 f:[['Text hlášení','Napiš věcně, co chceš vedení sdělit: co se stalo, kdy, kdo byl u toho. Můžeš vložit hotovou šablonu z rozbalovátka nad polem.','Dnes ve 20:15 jsme na Vinewoodu narazili na cizí gang, bez střelby.'],
    ['Označení lidí','Volitelně vyber lidi, kteří dostanou ping na Discordu.','Vedení']],
 r:['Piš konkrétně, ne „něco se stalo“.','Uveď čas, místo a jména.','Neposílej stejné hlášení dvakrát.'],
 x:'Hlášení od {jmeno}\nKdy: dnes 20:15\nKde: Vinewood\nCo se stalo: potkali jsme cizí gang, nikdo nestřílel, odjeli jsme.\nCo navrhuji: příště hlídat z dálky.'},
{k:'heist',n:'Heist report',i:'💎',where:'Člen → Heisty',
 f:[['Cíl','Vyber kategorii (Banka, Obchod…). U „Jiné“ je upřesnění povinné.','Banka — Fleeca Vinewood'],
    ['Parta','Vyber VŠECHNY, kdo jeli. Počet lidí se spočítá sám.','{jmeno}, Karel, Petr'],
    ['Loot','Nepíše se ručně. Klikni na „🧮 ROZDĚLIT LOOT“, zadej částku a rozdělení se doplní samo. Bez něj nejde report odeslat.','$120 000 — rozdělení …'],
    ['Ujeli?','Ano / Ne.','Ano'],
    ['Popis průběhu','Chronologicky: příjezd, vniknutí, průběh, útěk, co se pokazilo.','Přijeli jsme v 21:00, hacker otevřel trezor za 3 min, policie dorazila při odjezdu.']],
 r:['Report píše ten, kdo akci vedl.','Odešli ho hned po akci.','Do popisu patří i to, co se nepovedlo.'],
 x:'Cíl: Banka — Fleeca Vinewood\nParta: {jmeno}, Karel, Petr\nLoot: přes kalkulačku (🧮)\nUjeli: Ano\nPrůběh: příjezd 21:00, vniknutí zadním vchodem, hacker 3 min, odjezd při příjezdu policie, útěk přes Sandy Shores.'},
{k:'excuse',n:'Omluvenka',i:'📝',where:'Člen → Omluvenky',
 f:[['Datum OD','První den nepřítomnosti.','24. 12. 2026'],
    ['Datum DO','Poslední den. Délka se doplní sama.','27. 12. 2026'],
    ['Akce / důvod nepřítomnosti','Na co se omlouváš.','Vánoční svátky, schůzka'],
    ['Důvod','Stručně a pravdivě.','Rodina, nebudu u PC'],
    ['Poznámka','Volitelné.','Ozvu se po návratu']],
 r:['Posílej předem, ne zpětně.','Schválená omluvenka na 4+ dnů v týdnu = dovolená, ten týden neplatíš příspěvek.','Omluvený člen nedostává varování o neaktivitě.'],
 x:'Od: 24. 12. – Do: 27. 12.\nAkce: nepřítomnost (svátky)\nDůvod: rodinná dovolená\nDélka: 4 dny (doplní se samo)\nPoznámka: po návratu se ozvu.'},
{k:'income',n:'Příjem do kasy ($)',i:'💰',where:'Člen → Finance → $ Dolary → Nahlásit příjem',
 f:[['Částka','Celé číslo v dolarech, kolik jsi vydělal pro frakci.','15000'],
    ['Zdroj','Vyber chip (droga ze skladu, Zakázka, Loupež, Jiné).','Zakázka'],
    ['Poznámka','Volitelné: komu, za co.','Zakázka pro Karla']],
 r:['Vedení příjem potvrdí, teprve pak se počítá do kasy.','Není to týdenní příspěvek.','Stav vidíš v „Mé nahlášené příjmy“.'],
 x:'Částka: $15 000\nZdroj: Zakázka\nPoznámka: zakázka, odevzdáno {jmeno}'},
{k:'fee',n:'Týdenní příspěvek',i:'💵',where:'Člen → Finance → Příspěvek',
 f:[['Platba na bankovní účet','Pošli peníze na účet frakce (číslo je v kartě nahoře).','—'],
    ['Poznámka k platbě','Napiš PŘESNĚ: Přezdívka - WXX (číslo týdne). Kopíruj tlačítkem.','{jmeno} - W49'],
    ['Potvrzení','Po platbě klikni na „Zaplatil jsem“.','—']],
 r:['Splatnost je vždy v den nastavený vedením.','Při dovolené se neplatí.','Neplatiče vedení připomíná na Discordu.'],
 x:'1) Pošli příspěvek na účet frakce\n2) Do poznámky: {jmeno} - W49\n3) Klikni „Zaplatil jsem“.'},
{k:'peso',n:'Vklad / výběr pesos',i:'₱',where:'Člen → Finance → ₱ Pesos',
 f:[['Vklad / Výběr','Přepínač nahoře.','Výběr'],
    ['Částka','Počet pesos.','5000'],
    ['Kategorie','Prodej, Zakázka, Nákup, Výplata, Převod, Jiné.','Nákup'],
    ['Důvod','Povinný u výběru (min. 3 znaky).','Nákup surovin na výrobu']],
 r:['U výběru bez důvodu se zápis neuloží.','Smazat zápis smí autor nebo vedení.'],
 x:'Typ: Výběr\nČástka: 5 000 ₱\nKategorie: Nákup\nDůvod: nákup surovin na výrobu'},
{k:'req',n:'Žádost o peníze',i:'🙏',where:'Člen → Žádost o peníze',
 f:[['Částka','Kolik $ potřebuješ.','8000'],
    ['Důvod','Na co peníze potřebuješ — vedení podle toho rozhoduje.','Oprava auta po heistu']],
 r:['Vedení schválí nebo zamítne, výsledek se ti ukáže jako upozornění.','Piš konkrétně a bez přehánění.'],
 x:'Částka: $8 000\nDůvod: oprava boosting auta po heistu, faktura k dispozici.'},
{k:'boost',n:'Boosting vozidlo',i:'🚗',where:'Člen → Boosting → + Přidat',
 f:[['Název auta','Přesný název modelu.','Elegy Retro'],
    ['Tier','D, C, B, A, A+, S, S+.','A'],
    ['Max rychlost / Handling','Čísla z tabulky.','140 MP/H'],
    ['Cena','Hodnota v $.','45000'],
    ['Lokace','Kde jsi auto našel. Když auto už existuje, přidá se jen nová lokace.','Vinewood Hills'],
    ['Backup','Zaškrtni, pokud je potřeba.','Ne'],
    ['Potřebné itemy','Vyber ze skladu nebo napiš vlastní + počet.','2× Lockpick'],
    ['Fotky','Až 3 odkazy (Fivemanage/Discord).','https://…']],
 r:['Duplicitní auto se stejným tierem nezakládej.','Upravit nebo smazat smí autor a vedení.'],
 x:'Auto: Elegy Retro (Tier A)\nRychlost: 140 MP/H, cena $45 000\nLokace: Vinewood Hills\nBackup: Ne\nItemy: 2× Lockpick'},
{k:'wh',n:'Sklad — vzít / vložit',i:'📦',where:'Člen → Sklad',
 f:[['Položka','Vyhledej a vyber.','Náboje krátké'],
    ['Množství','Kolik kusů.','5'],
    ['Jméno','Kdo si bere / vkládá (výchozí jsi ty).','{jmeno}']],
 r:['⚠ Ve skladu musí vždy zůstat minimálně 1 kus každé položky — poslední kus nikdy nebrat!','Nová položka: tlačítko „Nová položka“, foto jde doplnit později.','Docházející položky svítí žlutě, došlé červeně.'],
 x:'Akce: Vzít\nPoložka: Náboje krátké\nMnožství: 5\nJméno: {jmeno}'},
{k:'xtc',n:'Prodej extáze',i:'🧪',where:'Člen → Prodej extáze',
 f:[['Počet sáčků','Kolik sáčků jsi dostal k prodeji.','10'],
    ['Cena pro skupinu','Výchozí cena za sáček (mění jen oprávnění).','$900'],
    ['Celkem získáno','Kolik jsi za prodej celkem dostal.','$12000']],
 r:['Skupině jde sáčky × cena, zbytek je tvůj.','Je-li zbytek záporný, vyděláváš míň než cena skupině.'],
 x:'Sáčků: 10 × $900 = skupina $9 000\nZískáno celkem: $12 000\nPro sebe: $3 000'},
{k:'drug',n:'Prodej drog',i:'💊',where:'Člen → Prodej drog',
 f:[['Droga','Vyber ze skladu nebo napiš vlastní.','Tráva'],
    ['Množství','Kusy nebo gramy.','50'],
    ['Celkem získáno ($)','Povinné — kolik jsi dostal celkem.','$5000'],
    ['Poznámka','Komu, kde (volitelné).','Sandy Shores']],
 r:['Podíl frakce se ti odečte automaticky podle nastavení Mastermindu.'],
 x:'Droga: Tráva\nMnožství: 50\nCelkem získáno: $5 000\nPoznámka: Sandy Shores'},
{k:'vyroba',n:'Výroba extáze (várka)',i:'🧪',where:'Člen → Výroba',
 f:[['Tabulka nákladů','Kontrola cen za kus a počtu kusů na JEDNU várku.','—'],
    ['Várek / Tabletek','1 várka = 250 tablet, počet tablet se dopočítá.','250'],
    ['Poznámka','Volitelné.','Dopolední várka']],
 r:['Po zápisu uvidíš cenu za tabletu, za sáček (5 tbl) a zisk.'],
 x:'Várek: 1 (250 tablet)\nSáčků: 50\nPoznámka: dopolední várka'},
{k:'board',n:'Oznámení / OOC',i:'📣',where:'Admin → Oznámení / člen s právem → OOC',
 f:[['Nadpis','Krátký a jasný.','Změna vysílaček'],
    ['Obsah','Označení hráče pomocí @jméno.','@Karel nová frekvence je v Radiu'],
    ['Typ','INFO, VAROVÁNÍ, URGENTNÍ, POTVRDIT (člen musí přečtení potvrdit).','POTVRDIT']],
 r:['Přílohy jako odkazy na fotky (max 6).','Ping na roli Member jen když je opravdu potřeba.'],
 x:'Nadpis: Změna vysílaček\nTyp: POTVRDIT\nObsah: Od dneška se frekvence mění ve 15:00 a 17:00.'},
{k:'esc',n:'Úniková cesta (vedení)',i:'🛣',where:'Člen → Únikovky (zapisuje vedení)',
 f:[['Název','Co za útěk.','Fleeca Vinewood — trasa A'],
    ['Lokace / Typ','Oblast a typ útěku (Auto, Motorka, Pěšky…).','Vinewood, Auto'],
    ['Popis','Kudy jet, kde zabočit, kde se schovat. Dá se formátovat.','Z banky doleva, tunel pod mostem, garáž.'],
    ['Fotky','Odkazy na fotky trasy.','https://…']],
 r:['Piš krok za krokem.','Fotky pomůžou víc než dlouhý text.'],
 x:'Název: Fleeca Vinewood — trasa A\nTyp: Auto\n1. Z banky doleva\n2. Tunel pod mostem\n3. Garáž za čerpací stanicí.'}
];

function me(){return getMember();}
function nameOf(){var m=me();return m?(m.displayName||'Jméno'):'Jméno';}
function canEdit(){var m=me();if(!m)return false;var c=DB.get(CFG)||{},ids=Array.isArray(c.ids)?c.ids:[];return isAdmin()||ids.indexOf(m.id)!==-1;}
function fill(s){return String(s).replace(/\{jmeno\}/g,nameOf());}

function genText(t){
  var L=[t.i+' '+t.n.toUpperCase(),'Kde: '+t.where,'','JAK VYPLNIT:'];
  t.f.forEach(function(f,i){L.push((i+1)+'. '+f[0]+' — '+fill(f[1])+(f[2]&&f[2]!=='—'?' (např. '+fill(f[2])+')':''));});
  L.push('','PRAVIDLA:');t.r.forEach(function(r){L.push('• '+r);});
  L.push('','PŘÍKLAD:',fill(t.x));
  return L.join('\n');
}
function genHtml(t){
  function e(s){return esc(fill(s)).replace(/<br>/g,' ');}
  return '<h2>'+e(t.i+' '+t.n)+'</h2><p><b>Kde:</b> '+e(t.where)+'</p>'+
    '<h3>Jak vyplnit</h3><ol>'+t.f.map(function(f){return '<li><b>'+e(f[0])+'</b> — '+e(f[1])+(f[2]&&f[2]!=='—'?' <i>(např. '+e(f[2])+')</i>':'')+'</li>';}).join('')+'</ol>'+
    '<h3>Pravidla</h3><ul>'+t.r.map(function(r){return '<li>'+e(r)+'</li>';}).join('')+'</ul>'+
    '<h3>Příklad</h3><pre>'+esc(fill(t.x)).replace(/<br>/g,'\n')+'</pre>';
}

function open(){
  var old=$('wkGenOv');if(old){old.remove();return;}
  var cur=0;
  var ov=document.createElement('div');ov.id='wkGenOv';ov.className='modal-ov';
  ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  ov.innerHTML='<div class="modal-box" style="max-width:680px;width:94vw;max-height:92vh;display:flex;flex-direction:column">'+
    '<div class="modal-title">🧾 GENERÁTOR TEXTU</div>'+
    '<div class="field-group"><label class="fl">CO CHCEŠ ZAPISOVAT?</label><div class="iw"><span class="ip">&gt;_</span><select id="wkGenSel">'+
      T.map(function(t,i){return '<option value="'+i+'">'+t.i+' '+esc(t.n)+'</option>';}).join('')+'</select></div></div>'+
    '<div id="wkGenOut" style="margin-top:.8rem;overflow-y:auto;white-space:pre-wrap;padding:.8rem 1rem;background:var(--surf);border:1px solid var(--border);color:var(--textb);font-size:.95rem;line-height:1.6"></div>'+
    '<div class="modal-ftr"><button class="btn-acc small" id="wkGenCp">📋 KOPÍROVAT</button>'+
    (canEdit()?'<button class="btn-ghost small" id="wkGenSv">💾 ULOŽIT DO WIKI</button>':'')+
    '<button class="btn-ghost small" id="wkGenX">ZAVŘÍT</button></div></div>';
  document.body.appendChild(ov);
  function show(){cur=+$('wkGenSel').value||0;$('wkGenOut').textContent=genText(T[cur]);}
  function close(){document.removeEventListener('keydown',key,true);ov.remove();}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
  document.addEventListener('keydown',key,true);
  $('wkGenSel').onchange=show;show();
  $('wkGenX').onclick=close;
  ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
  $('wkGenCp').onclick=function(){window.rxCopy(genText(T[cur]),'Návod zkopírován ✓');};
  var sv=$('wkGenSv');
  if(sv)sv.onclick=async function(){
    var m=me();if(!m||!canEdit())return;
    var t=T[cur],title='Jak zapsat: '+t.n,html=genHtml(t),info={};
    try{
      await window.rxCas(KEY,function(a){
        var p=a.filter(function(x){return x.title===title;})[0];
        if(p){p.html=html;p.cat=CAT;p.edited=nowStr();p.editedBy=m.displayName;p.rev=(p.rev||0)+1;info.upd=true;}
        else{a.push({id:uid(),title:title,cat:CAT,html:html,by:m.id,byName:m.displayName,date:nowStr(),ts:Date.now(),rev:1,pin:false});}
        return a;
      });
    }catch(e){console.error(e);toast('Uložení se nepovedlo','error');return;}
    addLog('wiki',m.displayName+(info.upd?' aktualizoval':' vytvořil')+' wiki návod "'+title+'".',{noDiscord:true});
    toast(info.upd?'Wiki stránka aktualizována ✓':'Uloženo do wiki ✓','success');
  };
}

/* tlačítko do lišty wiki (člen i admin) */
setInterval(function(){
  if(document.hidden||!me())return;
  ['wkBarM','wkBarA'].forEach(function(id){
    var bar=$(id);if(!bar||bar.querySelector('[data-wkgen]'))return;
    var b=document.createElement('button');b.type='button';b.className='btn-ghost small';b.setAttribute('data-wkgen','1');
    b.textContent='🧾 GENERÁTOR TEXTU';b.onclick=open;bar.appendChild(b);
  });
},1200);
window.wkGenOpen=open;
})();