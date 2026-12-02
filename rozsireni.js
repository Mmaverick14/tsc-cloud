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
     '<div class="field-group fg-full"><label class="fl">BRIEFING</label><textarea id="ot-desc" class="adm-ta" style="min-height:140px" maxlength="3000"></textarea></div>'+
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