(function(){
'use strict';
var CUR='SAD',ACC='fin4_acc',LOG='fin4_log';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function fmt(n){return Number(r2(n)).toLocaleString('en-US')+' '+CUR;}
function arr(a){return Array.isArray(a)?a:[];}
function accs(){return arr(DB.get(ACC));}
function logs(){return arr(DB.get(LOG));}
function me(){return getMember();}

if(!SECTIONS.some(function(x){return x.key==='acct4';}))SECTIONS.push({key:'acct4',label:'Účty — vklady a výběry'});
LOG_ICONS.acct4='🏦';LOG_LABELS.acct4='ÚČET';

/* ── role a oprávnění ── */
var RL={owner:'Majitel',manager:'Správce',member:'Člen'};
function roleKey(a,m){return (a.roles||{})[m.id]||'';}
function visible(a,m){return isAdmin()||!!roleKey(a,m);}
function roleText(a,m){var k=roleKey(a,m);return k?RL[k]:(isAdmin()?'Vedení':'');}
function canWithdraw(a,m){var k=roleKey(a,m);return isAdmin()||k==='owner'||k==='manager';}
function balOf(a,L){
  var b=num(a.open);
  arr(L).forEach(function(x){if(x.accId===a.id)b+=(x.type==='out'?-1:1)*num(x.amount);});
  return r2(b);
}
function myAccs(){var m=me();return m?accs().filter(function(a){return visible(a,m);}):[];}

/* ── styl ── */
if(!$('fin4Css')){
  var st=document.createElement('style');st.id='fin4Css';
  st.textContent=
  '#mt-finance>#fin4Root#fin4Root#fin4Root#fin4Root{display:block!important}'+
  '.f4{padding:0 0 1.5rem}'+
  '.f4-head{display:flex;align-items:center;gap:.7rem;margin:1.2rem 1.4rem .9rem}'+
  '.f4-head h3{font-size:1.15rem;font-weight:700;color:var(--textb);letter-spacing:.02em}'+
  '.f4-cnt{min-width:1.9rem;height:1.9rem;padding:0 .5rem;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:var(--surf);border:1px solid var(--border);font-size:.8rem;color:var(--text)}'+
  '.f4-head .f4-new{margin-left:auto}'+
  '.f4-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin:0 1.4rem}'+
  '.f4-card{position:relative;overflow:hidden;text-align:left;cursor:pointer;padding:1.4rem 1.5rem 1.2rem;border-radius:26px;border:1px solid rgba(255,255,255,.06);color:var(--textb);'+
    'background:radial-gradient(360px 200px at 100% 0,rgba(46,160,110,.22),transparent 70%),linear-gradient(160deg,#121a16,#0e0f0e);'+
    'transition:transform .2s,border-color .2s,box-shadow .2s}'+
  '.f4-card:hover{transform:translateY(-3px);border-color:rgba(70,200,140,.4);box-shadow:0 16px 36px -18px rgba(46,160,110,.5)}'+
  '.f4-top{display:flex;align-items:center;gap:.9rem}'+
  '.f4-ic{flex:none;width:3rem;height:3rem;border-radius:14px;display:flex;align-items:center;justify-content:center;background:rgba(46,160,110,.16);color:#4fd18b}'+
  '.f4-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'+
  '.f4-nm{min-width:0}.f4-nm b{display:block;font-size:1.05rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
  '.f4-nm small{display:block;margin-top:.15rem;font-size:.82rem;color:#8b94a7}'+
  'html body .f4-amt{display:block;margin:1.6rem 0 .3rem;font-family:"Jost",system-ui,sans-serif!important;font-size:2.4rem;font-weight:400;line-height:1.05;color:#f2f4f8;letter-spacing:.01em}'+
  '.f4-amt.neg{color:var(--red)}'+
  '.f4-no{font:.8rem ui-monospace,Menlo,Consolas,monospace!important;letter-spacing:.12em;color:#6b7385}'+
  '.f4-card.total{cursor:default;border-color:color-mix(in srgb,var(--acc) 45%,transparent);'+
    'background:radial-gradient(360px 200px at 100% 0,color-mix(in srgb,var(--acc) 30%,transparent),transparent 70%),linear-gradient(160deg,#1b1810,#0e0d0a)}'+
  '.f4-card.total:hover{transform:none;box-shadow:none}'+
  '.f4-card.total .f4-ic{background:color-mix(in srgb,var(--acc) 18%,transparent);color:var(--acc)}'+
  '.f4-card.total .f4-amt{color:var(--acc)}'+
  '.f4-empty{margin:0 1.4rem;padding:2rem;text-align:center;font-size:.9rem;color:var(--muted);border:1px dashed var(--border);border-radius:20px}'+
  '.f4-mb{width:520px;max-width:94vw;max-height:92vh;overflow-y:auto}'+
  '.f4-big{margin:.2rem 0 .8rem}.f4-big .f4-amt{margin:.3rem 0}'+
  '.f4-seg{display:grid;grid-template-columns:1fr 1fr;gap:.4rem;margin:.6rem 0}'+
  '.f4-seg button{padding:.7rem;border-radius:12px;border:1px solid var(--border);background:var(--surf);color:var(--text);font-weight:700;cursor:pointer}'+
  '.f4-seg button.in.on{background:color-mix(in srgb,var(--green) 20%,var(--surf));border-color:var(--green);color:var(--green)}'+
  '.f4-seg button.out.on{background:color-mix(in srgb,var(--red) 20%,var(--surf));border-color:var(--red);color:var(--red)}'+
  '.f4-seg button:disabled{opacity:.35;cursor:not-allowed}'+
  '.f4-tx{display:flex;align-items:center;gap:.7rem;padding:.5rem .7rem;border-bottom:1px solid var(--border);font-size:.88rem;color:var(--textb)}'+
  '.f4-tx .m{flex:1;min-width:0}.f4-tx small{display:block;color:var(--muted);font-size:.72rem}'+
  '.f4-tx .a{font-weight:700;color:var(--green);white-space:nowrap}.f4-tx.out .a{color:var(--red)}'+
  '.f4-roles{display:grid;grid-template-columns:1fr 130px;gap:.3rem .6rem;align-items:center;max-height:220px;overflow-y:auto;margin-top:.4rem}'+
  '.f4-roles select{background:var(--surf);border:1px solid var(--border);color:var(--textb);padding:.35rem;color-scheme:dark}'+
  '@media(max-width:700px){.f4-grid{grid-template-columns:1fr;margin:0 .7rem}.f4-head{margin:1rem .7rem .8rem}.f4-empty{margin:0 .7rem}.f4-amt{font-size:2rem}}';
  document.head.appendChild(st);
}

/* ── vykreslení karet ── */
var ICO='<svg viewBox="0 0 24 24"><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.65a3.5 3.5 0 0 1 0 6.7"/></svg>';
var ICO_T='<svg viewBox="0 0 24 24"><path d="M3 10l9-6 9 6M5 10v9M9.5 10v9M14.5 10v9M19 10v9M3 21h18"/></svg>';

function mount(hostId,rootId,afterSel){
  var host=$(hostId);if(!host)return null;
  var r=$(rootId);
  if(!r){
    r=document.createElement('div');r.id=rootId;r.className='f4';
    var ph=host.querySelector(afterSel||'.ph');
    if(ph)ph.after(r);else host.insertBefore(r,host.firstChild);
    r.addEventListener('click',onClick);
  }
  return r;
}
function html(){
  var m=me(),L=logs(),list=myAccs();
  var h='<div class="f4-head"><h3>Moje účty</h3><span class="f4-cnt">'+list.length+'</span>'+
    (isAdmin()?'<button type="button" class="btn-acc small f4-new" data-f4="new">+ NOVÝ ÚČET</button>':'')+'</div>';
  if(!list.length)return h+'<div class="f4-empty">'+(isAdmin()?'Zatím žádný účet — založ první tlačítkem „NOVÝ ÚČET“.':'Zatím k žádnému účtu nemáš přístup. Požádej vedení.')+'</div>';
  var total=0;
  h+='<div class="f4-grid">'+list.map(function(a){
    var b=balOf(a,L);total+=b;
    return '<button type="button" class="f4-card" data-f4="open" data-id="'+esc(a.id)+'">'+
      '<div class="f4-top"><span class="f4-ic">'+ICO+'</span><span class="f4-nm"><b>'+esc(a.name)+'</b><small>'+esc(a.kind||'Sdílený')+' · '+esc(roleText(a,m))+'</small></span></div>'+
      '<span class="f4-amt'+(b<0?' neg':'')+'">'+fmt(b)+'</span><span class="f4-no">'+esc(a.number||'')+'</span></button>';
  }).join('')+
  '<div class="f4-card total"><div class="f4-top"><span class="f4-ic">'+ICO_T+'</span><span class="f4-nm"><b>Celková částka</b><small>Součet všech účtů ('+list.length+')</small></span></div>'+
    '<span class="f4-amt'+(total<0?' neg':'')+'">'+fmt(total)+'</span><span class="f4-no">CELKEM</span></div></div>';
  return h;
}
var lastSig={};
function paint(hostId,rootId,after){
  var r=mount(hostId,rootId,after);if(!r||!me())return;
  var sig=JSON.stringify([DB.cache[ACC],DB.cache[LOG],me().id,isAdmin()]);
  if(lastSig[rootId]===sig&&r.firstChild)return;
  lastSig[rootId]=sig;r.innerHTML=html();
}
function paintAll(){
  paint('mt-finance','fin4Root','.ph');
  var at=$('at-finance');if(at&&at.classList.contains('active'))paint('at-finance','fin4RootA','.ph');
}
setInterval(function(){if(!document.hidden&&me())try{paintAll();}catch(e){console.error('fin4',e);}},800);
['renderMyFinance','renderAdminFinance'].forEach(function(n){
  var o=window[n];if(typeof o!=='function')return;
  window[n]=function(){var r=o.apply(this,arguments);try{lastSig={};paintAll();}catch(e){}return r;};
});

/* ── okna ── */
function ov(inner){
  var o=document.createElement('div');o.className='modal-ov f4-ov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
  o.innerHTML='<div class="modal-box f4-mb">'+inner+'</div>';document.body.appendChild(o);
  function close(){document.removeEventListener('keydown',key,true);o.remove();}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
  document.addEventListener('keydown',key,true);
  o.addEventListener('mousedown',function(e){if(e.target===o)close();});
  return {el:o,close:close,q:function(s){return o.querySelector(s);}};
}
function onClick(e){
  var b=e.target.closest('[data-f4]');if(!b)return;
  var a=b.getAttribute('data-f4'),id=b.getAttribute('data-id');
  if(a==='open')openAcc(id);else if(a==='new')openEdit(null);
}

/* detail účtu: vklad / výběr + historie */
function openAcc(id){
  var m=me(),a=accs().filter(function(x){return x.id===id;})[0];if(!m||!a||!visible(a,m))return;
  var mode='in',wd=canWithdraw(a,m);
  var o=ov('<div class="modal-title">'+esc(a.name)+'</div><div id="f4d"></div>');
  var body=o.q('#f4d');
  function draw(){
    var L=logs(),b=balOf(a,L);
    var hist=L.filter(function(x){return x.accId===id;}).sort(function(x,y){return (y.ts||0)-(x.ts||0);}).slice(0,25);
    body.innerHTML=
      '<div class="f4-nm" style="margin-bottom:.4rem"><small>'+esc(a.kind||'Sdílený')+' · '+esc(roleText(a,m))+' · <span class="f4-no">'+esc(a.number||'')+'</span></small></div>'+
      '<div class="f4-big"><span class="f4-amt'+(b<0?' neg':'')+'">'+fmt(b)+'</span></div>'+
      '<div class="f4-seg"><button type="button" class="in'+(mode==='in'?' on':'')+'" data-m="in">↓ Vklad</button>'+
      '<button type="button" class="out'+(mode==='out'?' on':'')+'" data-m="out"'+(wd?'':' disabled title="Výběr smí jen majitel nebo správce"')+'>↑ Výběr</button></div>'+
      '<div class="field-group"><label class="fl">ČÁSTKA ('+CUR+')</label><div class="iw"><span class="ip">#</span><input type="number" id="f4a" min="1" step="any" placeholder="0"/></div></div>'+
      '<div class="field-group" style="margin-top:.6rem"><label class="fl">'+(mode==='out'?'DŮVOD VÝBĚRU * (povinné)':'POZNÁMKA')+'</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="f4n" maxlength="120"/></div></div>'+
      '<div id="f4e" class="smsg" style="color:var(--red);min-height:1em;margin-top:.4rem"></div>'+
      '<div class="modal-ftr"><button type="button" class="btn-acc small" id="f4go">'+(mode==='out'?'ZAPSAT VÝBĚR':'ZAPSAT VKLAD')+'</button>'+
      (isAdmin()?'<button type="button" class="btn-ghost small" id="f4ed">✎ UPRAVIT ÚČET</button>':'')+
      '<button type="button" class="btn-ghost small" id="f4x">ZAVŘÍT</button></div>'+
      '<div class="fl" style="margin:1rem 0 .3rem">HISTORIE</div>'+
      (hist.length?hist.map(function(x){var out=x.type==='out';
        return '<div class="f4-tx'+(out?' out':'')+'"><span class="m">'+esc(x.memberName||'?')+(x.note?' — '+esc(x.note):'')+'<small>'+esc(x.date||'')+'</small></span><span class="a">'+(out?'−':'+')+fmt(x.amount)+'</span></div>';}).join(''):'<div class="f4-empty" style="margin:0">Zatím žádné pohyby</div>');
    body.querySelector('.f4-seg').onclick=function(ev){var t=ev.target.closest('[data-m]');if(!t||t.disabled)return;mode=t.getAttribute('data-m');draw();};
    $('f4x').onclick=o.close;
    var ed=$('f4ed');if(ed)ed.onclick=function(){o.close();openEdit(id);};
    $('f4go').onclick=go;
    $('f4a').focus();
  }
  async function go(){
    var err=$('f4e'),amt=num($('f4a').value),note=$('f4n').value.trim();
    if(!amt){err.textContent='// ZADEJ ČÁSTKU';return;}
    if(mode==='out'){
      if(!canWithdraw(a,m)){err.textContent='// NEMÁŠ OPRÁVNĚNÍ K VÝBĚRU';return;}
      if(note.length<3){err.textContent='// U VÝBĚRU JE POVINNÝ DŮVOD';return;}
    }
    $('f4go').disabled=true;
    var res=await move(a,mode,amt,note);
    if(res.err){$('f4go').disabled=false;err.textContent=res.err;return;}
    draw();
  }
  draw();
}
/* atomický zápis pohybu (kontrola zůstatku uvnitř zápisu) */
async function move(a,type,amt,note){
  var m=me(),err='',after=0;
  try{
    await window.rxCas(LOG,function(L){
      var acc=accs().filter(function(x){return x.id===a.id;})[0];
      if(!acc){err='// ÚČET UŽ NEEXISTUJE';return false;}
      var bal=balOf(acc,L);
      if(type==='out'&&amt>bal){err='// NA ÚČTU JE JEN '+fmt(bal);return false;}
      L.push({id:uid(),accId:acc.id,type:type,amount:amt,note:note,memberId:m.id,memberName:m.displayName,date:nowStr(),ts:Date.now()});
      after=r2(bal+(type==='out'?-amt:amt));
      return L.length>5000?L.slice(-5000):L;
    });
  }catch(e){console.error(e);return {err:'// ULOŽENÍ SE NEPOVEDLO, ZKUS TO ZNOVU'};}
  if(err)return {err:err};
  var out=type==='out';
  addLog('acct4',m.displayName+(out?' vybral z účtu ':' vložil na účet ')+a.name+' '+fmt(amt)+(note?' ('+note+')':'')+'. Zůstatek: '+fmt(after)+'.',{
    embed:rich(out?C_ORANGE:C_GREEN,out?'↑ VÝBĚR Z ÚČTU':'↓ VKLAD NA ÚČET',note||null,
      [['🏦 Účet',a.name],['👤 Člen',m.displayName],['💰 Částka',fmt(amt)],['📊 Zůstatek účtu',fmt(after)]],{by:m.displayName})});
  toast((out?'Výběr':'Vklad')+' zapsán ✓','success');
  lastSig={};paintAll();
  return {ok:true};
}

/* založení / úprava účtu (jen admin) */
function openEdit(id){
  if(!isAdmin()){toast('Účty smí spravovat jen vedení','error');return;}
  var a=id?accs().filter(function(x){return x.id===id;})[0]:null;if(id&&!a)return;
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden;}).sort(function(p,q){return String(p.displayName).localeCompare(String(q.displayName),'cs');});
  var roles=(a&&a.roles)||{};
  var o=ov('<div class="modal-title">'+(a?'✎ UPRAVIT ÚČET':'➕ NOVÝ ÚČET')+'</div>'+
    '<div class="field-group"><label class="fl">NÁZEV ÚČTU *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="f4En" maxlength="40" value="'+esc(a?a.name:'')+'"/></div></div>'+
    '<div class="form-grid" style="margin-top:.6rem"><div class="field-group"><label class="fl">TYP</label><div class="iw"><span class="ip">&gt;_</span><select id="f4Ek"><option'+((a&&a.kind==='Osobní')?'':' selected')+'>Sdílený</option><option'+((a&&a.kind==='Osobní')?' selected':'')+'>Osobní</option></select></div></div>'+
    (a?'<div class="field-group"><label class="fl">ČÍSLO ÚČTU</label><div class="iw"><span class="ip">#</span><input type="text" id="f4Enum" maxlength="20" value="'+esc(a.number||'')+'"/></div></div>'
      :'<div class="field-group"><label class="fl">POČÁTEČNÍ ZŮSTATEK ('+CUR+')</label><div class="iw"><span class="ip">#</span><input type="number" id="f4Eo" min="0" step="any" value="0"/></div></div>')+'</div>'+
    '<div class="fl" style="margin:.8rem 0 .2rem">KDO MÁ PŘÍSTUP</div>'+
    '<div class="f4-roles">'+ms.map(function(x){var k=roles[x.id]||'';
      return '<span>'+esc(x.displayName)+'</span><select data-r="'+esc(x.id)+'"><option value="">— nemá přístup —</option>'+
      ['owner','manager','member'].map(function(r){return '<option value="'+r+'"'+(k===r?' selected':'')+'>'+RL[r]+'</option>';}).join('')+'</select>';}).join('')+'</div>'+
    '<div id="f4Ee" class="smsg" style="color:var(--red);min-height:1em;margin-top:.4rem"></div>'+
    '<div class="modal-ftr"><button type="button" class="btn-acc small" id="f4Es">ULOŽIT</button>'+
    (a?'<button type="button" class="btn-danger small" id="f4Ed">🗑 SMAZAT</button>':'')+
    '<button type="button" class="btn-ghost small" id="f4Ex">ZRUŠIT</button></div>');
  o.q('#f4Ex').onclick=o.close;
  o.q('#f4Es').onclick=async function(){
    var err=o.q('#f4Ee'),name=o.q('#f4En').value.trim().replace(/\s+/g,' ');
    if(!name){err.textContent='// ZADEJ NÁZEV';return;}
    var rl={};o.el.querySelectorAll('select[data-r]').forEach(function(s){if(s.value)rl[s.getAttribute('data-r')]=s.value;});
    var kind=o.q('#f4Ek').value,me0=me();
    try{
      await window.rxCas(ACC,function(A){
        if(a){var t=A.filter(function(x){return x.id===a.id;})[0];if(!t)return false;
          t.name=name;t.kind=kind;t.roles=rl;t.number=(o.q('#f4Enum').value||'').trim()||t.number;}
        else{
          if(A.some(function(x){return String(x.name).toLowerCase()===name.toLowerCase();}))return false;
          var no='';for(var i=0;i<9;i++)no+=Math.floor(Math.random()*10);
          A.push({id:uid(),name:name,kind:kind,roles:rl,number:no,open:num(o.q('#f4Eo').value),created:nowStr(),by:me0.displayName});
        }
        return A;
      });
    }catch(e){console.error(e);err.textContent='// ULOŽENÍ SE NEPOVEDLO';return;}
    addLog('acct4',me0.displayName+(a?' upravil':' založil')+' účet "'+name+'".',{noDiscord:true});
    toast('Účet uložen ✓','success');o.close();lastSig={};paintAll();
  };
  var d=o.q('#f4Ed');
  if(d)d.onclick=function(){
    function go(){
      o.close();
      Promise.all([window.rxCas(ACC,function(A){return A.filter(function(x){return x.id!==a.id;});}),
                   window.rxCas(LOG,function(L){return L.filter(function(x){return x.accId!==a.id;});})]).then(function(){
        addLog('acct4',me().displayName+' smazal účet "'+a.name+'".',{noDiscord:true});
        toast('Účet smazán','info');lastSig={};paintAll();
      }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
    }
    if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ÚČET?',text:esc(a.name)+'<div class="tsc-sub">Smaže se i celá historie pohybů. Tuto akci nelze vrátit.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
    else if(window.confirm('Smazat účet?'))go();
  };
  o.q('#f4En').focus();
}

window.fin4={accs:myAccs,bal:balOf,logs:logs,canW:canWithdraw,move:move,fmt:fmt,CUR:CUR,open:openAcc};

})();

/* ===== FINANCE 4: výběr v záložce $ Dolary jen z vybraného účtu ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
var sel='',cat='Nákup',draft={a:'',n:''};
var CATS=[['Nákup','🧾'],['Výplata','💼'],['Zakázka','📦'],['Převod','🔁'],['Jiné','✨']];

if(!$('f4wCss')){
  var st=document.createElement('style');st.id='f4wCss';
  st.textContent='#f3dBox{display:none!important}'+
    '#f4wBox{display:flex;flex-direction:column;gap:1rem}'+
    '.f4w-bal{display:flex;justify-content:space-between;align-items:baseline;gap:.6rem;flex-wrap:wrap;margin-bottom:.3rem;font-size:.85rem;color:var(--text)}'+
    '.f4w-bal b{font-size:1.15rem;color:var(--textb)}';
  document.head.appendChild(st);
}

function wAccs(){
  var m=getMember();if(!m||!window.fin4)return [];
  return window.fin4.accs().filter(function(a){return window.fin4.canW(a,m);});
}
function html(list){
  var F=window.fin4,L=F.logs();
  if(!list.length)return '<div class="f3-h">$ VÝBĚR Z ÚČTU</div><div class="f3-card"><div class="f3-empty">Nemáš přístup k žádnému účtu, ze kterého bys mohl vybírat. Požádej vedení o roli Majitel nebo Správce.</div></div>';
  if(!list.some(function(a){return a.id===sel;}))sel=list[0].id;
  var a=list.filter(function(x){return x.id===sel;})[0],b=F.bal(a,L);
  var hist=L.filter(function(x){return x.type==='out'&&list.some(function(y){return y.id===x.accId;});})
    .sort(function(x,y){return (y.ts||0)-(x.ts||0);}).slice(0,20);
  return '<div class="f3-h">$ VÝBĚR Z ÚČTU</div>'+
    '<div class="f3-card"><div class="fl" style="margin-bottom:.4rem">Z KTERÉHO ÚČTU</div>'+
    '<div class="f3-chips">'+list.map(function(x){return '<button type="button" class="f3-chip'+(x.id===sel?' on':'')+'" data-w="'+esc(x.id)+'">🏦 '+esc(x.name)+'</button>';}).join('')+'</div>'+
    '<div class="f4w-bal"><span>Zůstatek účtu</span><b>'+F.fmt(b)+'</b></div>'+
    '<div class="f3-amt"><span>$</span><input type="number" id="f4w-a" min="0" step="any" placeholder="0" inputmode="decimal"/></div>'+
    '<div class="f3-chips">'+CATS.map(function(c){return '<button type="button" class="f3-chip'+(cat===c[0]?' on':'')+'" data-wc="'+c[0]+'">'+c[1]+' '+c[0]+'</button>';}).join('')+'</div>'+
    '<input type="text" id="f4w-n" class="f3-note" maxlength="120" placeholder="DŮVOD VÝBĚRU * (povinné) — např. nákup surovin"/>'+
    '<button type="button" class="f3-btn wide" id="f4w-go">Zapsat výběr z účtu</button>'+
    '<div class="f3-foot"><span id="f4w-st" class="smsg"></span></div></div>'+
    '<div class="f3-h">MOJE VÝBĚRY Z ÚČTŮ</div>'+
    (hist.length?hist.map(function(x){
      var ac=list.filter(function(y){return y.id===x.accId;})[0];
      return '<div class="f3-tx out"><span class="f3-ic">↑</span><span class="m">'+esc(ac?ac.name:'?')+' · '+esc(x.memberName||'?')+'<small>'+esc([x.date,x.note].filter(Boolean).join(' · '))+'</small></span><span class="a">−'+F.fmt(x.amount)+'</span></div>';
    }).join(''):'<div class="f3-empty">Zatím žádné výběry</div>');
}
function paint(){
  var body=$('f2Body');if(!body||!getMember()||!window.fin4)return;
  var b=document.querySelector('#fin2Root .f3-seg button.on');
  var tab=b?b.getAttribute('data-t'):'';
  var ex=$('f4wBox');
  if(tab!=='usd'){if(ex)ex.remove();return;}
  var a=document.activeElement;
  if(ex&&ex.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;
  var list=wAccs(),h=html(list)+'|'+sel+'|'+cat;
  if(ex&&ex.dataset.h===h&&ex.parentNode===body)return;
  if(ex)ex.remove();
  ex=document.createElement('div');ex.id='f4wBox';ex.dataset.h=h;
  ex.innerHTML=html(list);
  var card=body.querySelector('.f3-card');
  if(card)card.after(ex);else body.appendChild(ex);
  var A=$('f4w-a'),N=$('f4w-n');
  if(A){A.value=draft.a;A.oninput=function(){draft.a=this.value;};}
  if(N){N.value=draft.n;N.oninput=function(){draft.n=this.value;};}
  var go=$('f4w-go');if(go)go.onclick=submit;
}
document.addEventListener('click',function(e){
  var w=e.target.closest&&e.target.closest('#f4wBox [data-w]');
  if(w){sel=w.getAttribute('data-w');var ex=$('f4wBox');if(ex)ex.dataset.h='';paint();return;}
  var c=e.target.closest&&e.target.closest('#f4wBox [data-wc]');
  if(c){cat=c.getAttribute('data-wc');var ex2=$('f4wBox');if(ex2)ex2.dataset.h='';paint();}
});
async function submit(){
  var m=getMember(),st=$('f4w-st'),F=window.fin4;if(!m||!F)return;
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var a=wAccs().filter(function(x){return x.id===sel;})[0];
  if(!a){err('// VYBER ÚČET');return;}
  var amt=num($('f4w-a').value),note=$('f4w-n').value.trim();
  if(!amt){err('// ZADEJ ČÁSTKU');return;}
  if(note.length<3){err('// U VÝBĚRU JE POVINNÝ DŮVOD');$('f4w-n').focus();return;}
  $('f4w-go').disabled=true;
  var r=await F.move(a,'out',amt,cat+' — '+note);
  if(r.err){var g=$('f4w-go');if(g)g.disabled=false;err(r.err);return;}
  draft={a:'',n:''};
  var ex=$('f4wBox');if(ex)ex.remove();
  paint();
}
setInterval(function(){if(!document.hidden)try{paint();}catch(e){console.error('f4w',e);}},700);
})();

/* ===== FINANCE 4: vklad na vybraný účet + celkový zůstatek podle účtů ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function arr(a){return Array.isArray(a)?a:[];}
var sel='',cat='Prodej',draft={a:'',n:''};
var CATS=[['Prodej','🛒'],['Zakázka','📦'],['Příjem','💰'],['Převod','🔁'],['Jiné','✨']];

if(!$('f4dCss')){
  var st=document.createElement('style');st.id='f4dCss';
  st.textContent='#f4dBox{display:flex;flex-direction:column;gap:1rem}';
  document.head.appendChild(st);
}

/* součet všech účtů frakce (ne jen těch, které člen vidí) */
function totals(){
  var A=arr(DB.get('fin4_acc')),L=arr(DB.get('fin4_log')),t=0;
  A.forEach(function(a){
    var b=num(a.open);
    L.forEach(function(x){if(x.accId===a.id)b+=(x.type==='out'?-1:1)*num(x.amount);});
    t+=b;
  });
  return {t:Math.round(t*100)/100,n:A.length};
}
function setTxt(el,v){if(el&&el.textContent!==v)el.textContent=v;}

function patchTotal(){
  var F=window.fin4;if(!F)return;
  var box=$('f3Total');if(!box)return;
  var col=box.querySelectorAll('.col')[1];if(!col)return;
  var T=totals();
  setTxt(col.querySelector('small'),'$ ÚČTY FRAKCE ('+F.CUR+')');
  var big=col.querySelector('.f3-big');
  if(big){setTxt(big,F.fmt(T.t));big.classList.toggle('neg',T.t<0);}
  setTxt(col.querySelector('.sub'),'součet všech účtů ('+T.n+')');
}
function patchHero(body){
  var F=window.fin4,m=getMember();if(!F||!m)return;
  var hero=body.querySelector('.f3-hero:not(#f3Total)');if(!hero)return;
  var mine=arr(DB.get('fin4_log')).filter(function(x){return x.type==='in'&&x.memberId===m.id;})
    .reduce(function(s,x){return s+num(x.amount);},0);
  setTxt(hero.querySelector('small'),'MŮJ PŘÍSPĚVEK NA ÚČTY');
  setTxt(hero.querySelector('.f3-big'),F.fmt(mine));
}

function html(list){
  var F=window.fin4,L=F.logs();
  if(!list.length)return '<div class="f3-h">$ VKLAD NA ÚČET</div><div class="f3-card"><div class="f3-empty">Nemáš přístup k žádnému účtu. Požádej vedení o přidělení role.</div></div>';
  if(!list.some(function(a){return a.id===sel;}))sel=list[0].id;
  var a=list.filter(function(x){return x.id===sel;})[0],b=F.bal(a,L);
  var hist=L.filter(function(x){return x.type==='in'&&list.some(function(y){return y.id===x.accId;});})
    .sort(function(x,y){return (y.ts||0)-(x.ts||0);}).slice(0,20);
  return '<div class="f3-h">$ VKLAD NA ÚČET</div>'+
    '<div class="f3-card"><div class="fl" style="margin-bottom:.4rem">NA KTERÝ ÚČET</div>'+
    '<div class="f3-chips">'+list.map(function(x){return '<button type="button" class="f3-chip'+(x.id===sel?' on':'')+'" data-d="'+esc(x.id)+'">🏦 '+esc(x.name)+'</button>';}).join('')+'</div>'+
    '<div class="f4w-bal"><span>Zůstatek účtu</span><b>'+F.fmt(b)+'</b></div>'+
    '<div class="f3-amt"><span>$</span><input type="number" id="f4d-a" min="0" step="any" placeholder="0" inputmode="decimal"/></div>'+
    '<div class="f3-chips">'+CATS.map(function(c){return '<button type="button" class="f3-chip'+(cat===c[0]?' on':'')+'" data-dc="'+c[0]+'">'+c[1]+' '+c[0]+'</button>';}).join('')+'</div>'+
    '<input type="text" id="f4d-n" class="f3-note" maxlength="120" placeholder="Poznámka (nepovinné)"/>'+
    '<button type="button" class="f3-btn wide" id="f4d-go">Zapsat vklad na účet</button>'+
    '<div class="f3-foot"><span id="f4d-st" class="smsg"></span></div></div>'+
    '<div class="f3-h">MOJE VKLADY NA ÚČTY</div>'+
    (hist.length?hist.map(function(x){
      var ac=list.filter(function(y){return y.id===x.accId;})[0];
      return '<div class="f3-tx"><span class="f3-ic">↓</span><span class="m">'+esc(ac?ac.name:'?')+' · '+esc(x.memberName||'?')+'<small>'+esc([x.date,x.note].filter(Boolean).join(' · '))+'</small></span><span class="a">+'+F.fmt(x.amount)+'</span></div>';
    }).join(''):'<div class="f3-empty">Zatím žádné vklady</div>');
}

function paint(){
  if(!getMember()||!window.fin4)return;
  patchTotal();
  var body=$('f2Body');if(!body)return;
  var b=document.querySelector('#fin2Root .f3-seg button.on');
  var tab=b?b.getAttribute('data-t'):'';
  var ex=$('f4dBox');
  if(tab!=='usd'){if(ex)ex.remove();return;}
  patchHero(body);
  /* starý panel „Nahlásit příjem do kasy“ pryč */
  var old=$('f2-ua');if(old){var oc=old.closest('.f3-card');if(oc)oc.style.display='none';}
  var a=document.activeElement;
  if(ex&&ex.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;
  var list=window.fin4.accs(),h=html(list)+'|'+sel+'|'+cat;
  if(!(ex&&ex.dataset.h===h&&ex.parentNode===body)){
    if(ex)ex.remove();
    ex=document.createElement('div');ex.id='f4dBox';ex.dataset.h=h;ex.innerHTML=html(list);
    var card=body.querySelector('.f3-card');
    if(card)card.after(ex);else body.appendChild(ex);
    var A=$('f4d-a'),N=$('f4d-n');
    if(A){A.value=draft.a;A.oninput=function(){draft.a=this.value;};}
    if(N){N.value=draft.n;N.oninput=function(){draft.n=this.value;};}
    var go=$('f4d-go');if(go)go.onclick=submit;
  }
  /* pořadí: nejdřív vklad, pak výběr */
  var w=$('f4wBox');
  if(w&&ex&&ex.nextElementSibling!==w)w.before(ex);
}

document.addEventListener('click',function(e){
  var d=e.target.closest&&e.target.closest('#f4dBox [data-d]');
  if(d){sel=d.getAttribute('data-d');var x=$('f4dBox');if(x)x.dataset.h='';paint();return;}
  var c=e.target.closest&&e.target.closest('#f4dBox [data-dc]');
  if(c){cat=c.getAttribute('data-dc');var y=$('f4dBox');if(y)y.dataset.h='';paint();}
});

async function submit(){
  var m=getMember(),st=$('f4d-st'),F=window.fin4;if(!m||!F)return;
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var a=F.accs().filter(function(x){return x.id===sel;})[0];
  if(!a){err('// VYBER ÚČET');return;}
  var amt=num($('f4d-a').value),note=$('f4d-n').value.trim();
  if(!amt){err('// ZADEJ ČÁSTKU');return;}
  $('f4d-go').disabled=true;
  var r=await F.move(a,'in',amt,cat+(note?' — '+note:''));
  if(r.err){var g=$('f4d-go');if(g)g.disabled=false;err(r.err);return;}
  draft={a:'',n:''};
  var ex=$('f4dBox');if(ex)ex.remove();
  paint();
}
setInterval(function(){if(!document.hidden)try{paint();}catch(e){console.error('f4d',e);}},700);
})();