/* ══════════════════════════════════════════════════════════════════
   FINANCE 5 — nový vzhled záložky Finance (člen)
   Načíst ÚPLNĚ POSLEDNÍ:  <script src="finance5.js?v=2"></script>   (za finance4.js)
   Smazáním řádku v index.html se vše vrátí.

   • Přehled  = celkový zůstatek, můj přínos, stav příspěvku, moje účty (karty), poslední pohyby
   • Příspěvek = bankovní účet frakce, týdenní příspěvek, nepovinné příspěvky
   • Dolary   = jen vklad / výběr na účet (žádné statistiky navíc)
   ══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function arr(a){return Array.isArray(a)?a:[];}
function F(){return window.fin4||null;}

var tab='over',mode='in',sel='',lastSig='';
var cat={in:'Prodej',out:'Nákup'};
var draft={a:'',n:''};
var CATS={
  in:[['Prodej','🛒'],['Zakázka','📦'],['Příjem','💰'],['Převod','🔁'],['Jiné','✨']],
  out:[['Nákup','🧾'],['Výplata','💼'],['Zakázka','📦'],['Převod','🔁'],['Jiné','✨']]
};
var RL={owner:'Majitel',manager:'Správce',member:'Člen'};
var ICO='<svg viewBox="0 0 24 24"><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.65a3.5 3.5 0 0 1 0 6.7"/></svg>';
var ICO_T='<svg viewBox="0 0 24 24"><path d="M3 10l9-6 9 6M5 10v9M9.5 10v9M14.5 10v9M19 10v9M3 21h18"/></svg>';

/* ───────── styl ───────── */
if(!$('fin5Css')){
  var st=document.createElement('style');st.id='fin5Css';
  st.textContent=
  /* skrýt starou finanční stránku, ukázat novou */
  '#mt-finance>#fin2Root{display:none!important}'+
  '#mt-finance>#fin4Root#fin4Root#fin4Root#fin4Root#fin4Root{display:none!important}'+
  '#mt-finance>#fin5Root#fin5Root#fin5Root{display:block!important}'+

  '.f5{max-width:780px;margin:0 auto;padding:0 0 3rem}'+
  '.f5-tabs{display:flex;gap:1.6rem;margin:1.2rem 1.4rem 0;border-bottom:1px solid var(--border)}'+
  '.f5-tabs button{position:relative;padding:.7rem .1rem;border:0;background:transparent;color:var(--text);font-size:.95rem;font-weight:600;letter-spacing:.04em;cursor:pointer;transition:color .15s}'+
  '.f5-tabs button:hover{color:var(--textb)}'+
  '.f5-tabs button.on{color:var(--acc)}'+
  '.f5-tabs button.on::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:var(--acc)}'+
  '.f5-body{margin:1.2rem 1.4rem 0;display:flex;flex-direction:column;gap:1.3rem}'+

  /* hlavní číslo */
  '.f5-hero{padding:0 0 1.2rem;border-bottom:1px solid var(--border)}'+
  '.f5-hero .k{font-size:.8rem;color:var(--text)}'+
  'html body .f5-big{display:block;margin:.1rem 0 .3rem;font-family:"Cormorant Garamond",Georgia,serif!important;font-size:3.6rem;font-weight:700;line-height:1.05;color:var(--acc)}'+
  '.f5-big.neg{color:var(--red)}'+
  '.f5-sub{font-size:.82rem;color:var(--muted);line-height:1.5}'+
  '.f5-minis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1rem 1.5rem;margin-top:1.1rem}'+
  '.f5-minis div span{display:block;font-size:.75rem;color:var(--text)}'+
  '.f5-minis div b{display:block;margin-top:.1rem;font-size:1.25rem;font-weight:600;color:var(--textb)}'+

  /* stav příspěvku */
  '.f5-status{display:flex;align-items:center;gap:1rem;padding:.9rem 1.1rem;border:1px solid var(--border);border-left:4px solid var(--acc);background:var(--card)}'+
  '.f5-status.ok{border-left-color:var(--green)}.f5-status.due{border-left-color:var(--red)}'+
  '.f5-status .t{flex:1;min-width:0}'+
  '.f5-status b{display:block;font-size:1.05rem;color:var(--textb)}'+
  '.f5-status span{font-size:.85rem;color:var(--text)}'+

  /* tlačítka */
  '.f5-btn{padding:.7rem 1.3rem;border:1px solid var(--acc);background:var(--acc);color:#080808;font-size:.9rem;font-weight:700;letter-spacing:.04em;cursor:pointer;transition:filter .15s,transform .1s;white-space:nowrap}'+
  '.f5-btn:hover{filter:brightness(1.1)}.f5-btn:active{transform:scale(.97)}'+
  '.f5-btn:disabled{opacity:.45;cursor:not-allowed}'+
  '.f5-btn.ghost{background:transparent;color:var(--textb);border-color:var(--brite)}'+
  '.f5-btn.ghost:hover{border-color:var(--acc);color:var(--acc);filter:none}'+
  '.f5-btn.wide{width:100%;padding:.9rem;font-size:.95rem}'+
  '.f5-row{display:flex;gap:.6rem;flex-wrap:wrap}.f5-row .f5-btn{flex:1;min-width:140px}'+

  /* nadpis sekce */
  '.f5-h{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;margin:0 0 -.4rem}'+
  '.f5-h h3{font-size:1.1rem;font-weight:600;color:var(--textb);letter-spacing:.02em}'+
  '.f5-h small{font-size:.8rem;color:var(--muted)}'+

  /* pohyby */
  '.f5-tx{display:flex;align-items:center;gap:.8rem;padding:.65rem 0;border-bottom:1px solid var(--border)}'+
  '.f5-tx i{flex:none;width:2rem;height:2rem;display:flex;align-items:center;justify-content:center;border-radius:50%;font-style:normal;font-weight:700;background:color-mix(in srgb,var(--green) 16%,transparent);color:var(--green)}'+
  '.f5-tx.out i{background:color-mix(in srgb,var(--red) 16%,transparent);color:var(--red)}'+
  '.f5-tx .m{flex:1;min-width:0;font-size:.95rem;color:var(--textb)}'+
  '.f5-tx .m small{display:block;font-size:.78rem;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.f5-tx .a{font-weight:700;white-space:nowrap;color:var(--green)}.f5-tx.out .a{color:var(--red)}'+

  /* formulář */
  '.f5-form{display:flex;flex-direction:column;gap:.9rem}'+
  '.f5-seg{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--border)}'+
  '.f5-seg button{padding:.8rem;border:0;background:transparent;color:var(--text);font-size:.95rem;font-weight:700;cursor:pointer;transition:background .15s,color .15s}'+
  '.f5-seg button+button{border-left:1px solid var(--border)}'+
  '.f5-seg button.in.on{background:color-mix(in srgb,var(--green) 18%,transparent);color:var(--green)}'+
  '.f5-seg button.out.on{background:color-mix(in srgb,var(--red) 18%,transparent);color:var(--red)}'+
  '.f5-lbl{display:block;margin-bottom:.35rem;font-size:.8rem;color:var(--text)}'+
  '.f5-chips{display:flex;flex-wrap:wrap;gap:.4rem}'+
  '.f5-chip{padding:.5rem .95rem;border:1px solid var(--border);background:transparent;color:var(--text);font-size:.88rem;cursor:pointer;transition:all .15s}'+
  '.f5-chip:hover{border-color:var(--acc-dim);color:var(--acc)}'+
  '.f5-chip.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 14%,transparent);color:var(--acc);font-weight:700}'+
  '.f5-bal{display:flex;justify-content:space-between;align-items:baseline;padding:.2rem 0;font-size:.9rem;color:var(--text)}'+
  '.f5-bal b{font-size:1.2rem;color:var(--textb)}'+
  '.f5-amt{display:flex;align-items:baseline;gap:.6rem;padding:.2rem 0;border-bottom:2px solid var(--brite)}'+
  '.f5-amt:focus-within{border-bottom-color:var(--acc)}'+
  '.f5-amt span{font-size:1.4rem;color:var(--acc);font-weight:700}'+
  '.f5-amt input{flex:1;min-width:0;border:0;background:transparent;color:var(--textb);font-size:2.4rem;font-weight:600;outline:0;padding:.1rem 0}'+
  '.f5-note{width:100%;box-sizing:border-box;padding:.75rem .9rem;border:1px solid var(--border);background:var(--surf);color:var(--textb);font-size:.95rem;outline:0}'+
  '.f5-note:focus{border-color:var(--acc)}'+
  '.f5-msg{min-height:1.1em;font-size:.85rem;color:var(--red)}.f5-msg.ok{color:var(--green)}'+

  /* příspěvek */
  '.f5-fee{display:flex;align-items:center;gap:.9rem;flex-wrap:wrap;padding:1rem 1.1rem;border:1px solid var(--border);background:var(--card)}'+
  '.f5-fee .m{flex:1;min-width:160px;font-weight:600;color:var(--textb)}'+
  '.f5-fee .m small{display:block;margin-top:.15rem;font-weight:400;font-size:.8rem;color:var(--muted)}'+
  '.f5-fee .a{font-size:1.2rem;font-weight:700;color:var(--acc)}'+
  '.f5-done{font-size:.88rem;font-weight:700;color:var(--green)}'+
  '.f5-weeks{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:.5rem}'+
  '.f5-wk{padding:.7rem .4rem;text-align:center;border:1px solid var(--border);background:var(--card)}'+
  '.f5-wk.ok{border-color:var(--gdim)}.f5-wk.bad{border-color:var(--red-dim)}'+
  '.f5-wk b{display:block;font-size:1.2rem}.f5-wk.ok b{color:var(--green)}.f5-wk.bad b{color:var(--red)}'+
  '.f5-wk small{font-size:.75rem;color:var(--text)}'+
  '.f5-empty{padding:1.2rem 0;font-size:.9rem;color:var(--muted)}'+
  '#f5Bank .bank-card{margin:0}'+
  '@media(max-width:700px){.f5-tabs{margin:1rem .8rem 0;gap:1.1rem}.f5-body{margin:1rem .8rem 0}.f5-big{font-size:2.8rem}.f5-amt input{font-size:2rem}.f5-status{flex-wrap:wrap}}';
  document.head.appendChild(st);
}

/* ───────── data ───────── */
function logs(){return F()?arr(F().logs()):[];}
function kasa(){
  var al=arr(DB.get('acctlog')),outD=0;
  al.forEach(function(x){if(x.cur==='D'&&x.type==='out')outD+=num(x.amount);});
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var inc=arr(DB.get('incomes')).filter(function(i){return i.status==='confirmed';});
  var pay=arr(fin.payments).reduce(function(s,x){return s+num(x.amount);},0);
  var incS=inc.reduce(function(s,x){return s+num(x.amount);},0);
  var exp=arr(fin.expenses).reduce(function(s,x){return s+num(x.amount);},0);
  return {D:r2(pay+incS-exp-outD),pay:pay,inc:incS,exp:exp,outD:outD};
}
function accTotal(){
  var A=arr(DB.get('fin4_acc')),L=logs(),t=0;
  A.forEach(function(a){var b=num(a.open);L.forEach(function(x){if(x.accId===a.id)b+=(x.type==='out'?-1:1)*num(x.amount);});t+=b;});
  return r2(t);
}
function myAccs(){return F()?F().accs():[];}
function outAccs(){var m=getMember();return myAccs().filter(function(a){return F().canW(a,m);});}
function listFor(md){return md==='out'?outAccs():myAccs();}
function paid(fin,mid,k){return arr(fin.payments).some(function(p){return p.memberId===mid&&p.weekKey===k&&(p.expenseId==='weekly'||!p.expenseId);});}
function weeks(n){var o=[],seen={};for(var i=0;o.length<n&&i<n*2;i++){var d=new Date();d.setDate(d.getDate()-7*i);var k=getWeekKey(d);if(!seen[k]){seen[k]=1;o.push(k);}}return o;}
function fmtA(n){return F()?F().fmt(n):money(n);}

function txRow(x,accName){
  var out=x.type==='out';
  return '<div class="f5-tx'+(out?' out':'')+'"><i>'+(out?'↑':'↓')+'</i><div class="m">'+esc(accName||'Účet')+' · '+esc(x.memberName||'?')+
    '<small>'+esc([x.date,x.note].filter(Boolean).join(' · '))+'</small></div><span class="a">'+(out?'−':'+')+fmtA(x.amount)+'</span></div>';
}

/* ───────── záložky ───────── */
function vOver(m){
  var K=kasa(),L=logs(),accs=myAccs(),fin=DB.get('finance')||{payments:[],expenses:[]},fs=DB.get('finsettings')||{weeklyFee:0};
  var fee=Number(fs.weeklyFee)||0,wk=getWeekKey();
  var vac=window.onVacation&&window.onVacation(m.id,wk);
  var ok=m.hidden||fee<=0||vac||paid(fin,m.id,wk);
  var mineInc=arr(DB.get('incomes')).filter(function(i){return i.memberId===m.id&&i.status==='confirmed';}).reduce(function(s,i){return s+num(i.amount);},0);
  var mineDep=L.filter(function(x){return x.type==='in'&&x.memberId===m.id;}).reduce(function(s,x){return s+num(x.amount);},0);

  var h='<div class="f5-hero"><div class="k">Celkový zůstatek frakce (kasa v dolarech)</div>'+
    '<span class="f5-big'+(K.D<0?' neg':'')+'">'+money(K.D)+'</span>'+
    '<div class="f5-sub">příspěvky '+money(r2(K.pay))+' + příjmy '+money(r2(K.inc))+' − výdaje '+money(r2(K.exp))+' − výběry '+money(r2(K.outD))+'</div>'+
    '<div class="f5-minis"><div><span>Můj přínos do kasy</span><b>'+money(mineInc)+'</b></div>'+
    '<div><span>Vloženo mnou na účty</span><b>'+fmtA(mineDep)+'</b></div>'+
    '<div><span>Na účtech celkem</span><b>'+fmtA(accTotal())+'</b></div></div></div>';

  h+='<div class="f5-status '+(ok?'ok':'due')+'"><div class="t"><b>'+
    (vac?'Máš dovolenou, tento týden neplatíš':(m.hidden||fee<=0)?'Příspěvek se tě netýká':ok?'Tento týden máš zaplaceno':'Zbývá zaplatit '+money(fee))+'</b><span>'+
    (ok?'Nic dalšího dělat nemusíš.':'Pošli platbu na účet frakce a potvrď ji v záložce Příspěvek.')+'</span></div>'+
    (ok?'':'<button type="button" class="f5-btn" data-a="tab" data-v="fee">Zaplatit</button>')+'</div>';

  h+='<div class="f5-row"><button type="button" class="f5-btn" data-a="go" data-v="in">Vložit na účet</button>'+
     '<button type="button" class="f5-btn ghost" data-a="go" data-v="out">Vybrat z účtu</button></div>';

  /* ── Moje účty: karty ve stylu bankovních účtů ── */
  h+='<div class="f4-head" style="margin:0"><h3>Moje účty</h3><span class="f4-cnt">'+accs.length+'</span></div>';
  if(accs.length){
    var tot=0;
    h+='<div class="f4-grid" style="margin:0">'+accs.map(function(a){
      var b=F().bal(a,L);tot+=b;
      var rk=(a.roles||{})[m.id],role=rk?RL[rk]:(isAdmin()?'Vedení':'');
      return '<button type="button" class="f4-card" data-a="acc" data-id="'+esc(a.id)+'">'+
        '<div class="f4-top"><span class="f4-ic">'+ICO+'</span><span class="f4-nm"><b>'+esc(a.name)+'</b><small>'+esc(a.kind||'Sdílený')+(role?' · '+esc(role):'')+'</small></span></div>'+
        '<span class="f4-amt'+(b<0?' neg':'')+'">'+fmtA(b)+'</span><span class="f4-no">'+esc(a.number||'')+'</span></button>';
    }).join('')+
    '<div class="f4-card total"><div class="f4-top"><span class="f4-ic">'+ICO_T+'</span><span class="f4-nm"><b>Celková částka</b><small>Součet všech účtů ('+accs.length+')</small></span></div>'+
      '<span class="f4-amt'+(tot<0?' neg':'')+'">'+fmtA(r2(tot))+'</span><span class="f4-no">CELKEM</span></div></div>';
  }else h+='<div class="f5-empty">K žádnému účtu zatím nemáš přístup. Požádej vedení.</div>';

  var byId={};accs.forEach(function(a){byId[a.id]=a;});
  var recent=L.filter(function(x){return byId[x.accId];}).sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,8);
  h+='<div class="f5-h"><h3>Poslední pohyby</h3></div>'+
    (recent.length?'<div>'+recent.map(function(x){return txRow(x,byId[x.accId].name);}).join('')+'</div>':'<div class="f5-empty">Zatím žádné pohyby.</div>');
  return h;
}

function vFee(m){
  var fin=DB.get('finance')||{payments:[],expenses:[]},fs=DB.get('finsettings')||{weeklyFee:0};
  var fee=Number(fs.weeklyFee)||0,cur=getWeekKey(),h='<div id="f5Bank"></div>';
  if(fee>0&&!m.hidden){
    var ok=paid(fin,m.id,cur),D=['neděle','pondělí','úterý','středa','čtvrtek','pátek','sobota'][parseInt(fs.feeDay)||0];
    h+='<div class="f5-h"><h3>Týdenní příspěvek</h3></div>'+
      '<div class="f5-fee"><span class="m">Povinný příspěvek, '+esc(cur)+'<small>splatnost: '+D+'</small></span><span class="a">'+money(fee)+'</span>'+
      (ok?'<span class="f5-done">✓ Zaplaceno</span>':'<button type="button" class="f5-btn" data-a="pay">Zaplatil jsem</button>')+'</div>'+
      '<div class="f5-h"><h3>Posledních 6 týdnů</h3></div><div class="f5-weeks">'+weeks(6).map(function(k){
        var v=window.onVacation&&window.onVacation(m.id,k),p=paid(fin,m.id,k);
        return '<div class="f5-wk '+(v||p?'ok':'bad')+'"><b>'+(v?'🌴':p?'✓':'✗')+'</b><small>'+esc(k.split('-')[1])+(k===cur?' (tento)':'')+'</small></div>';}).join('')+'</div>';
  }else h+='<div class="f5-empty">Týdenní příspěvek se tě netýká.</div>';
  var opt=arr(fin.expenses).filter(function(e){return e.optional===true||e.optional===1;});
  if(opt.length)h+='<div class="f5-h"><h3>Nepovinné příspěvky</h3></div>'+opt.map(function(e){
    var p=arr(fin.payments).some(function(x){return x.memberId===m.id&&x.expenseId===e.id;});
    return '<div class="f5-fee"><span class="m">'+esc(e.name)+(e.note?'<small>'+esc(e.note)+'</small>':'')+'</span><span class="a">'+money(e.amount)+'</span>'+
      (p?'<span class="f5-done">✓ Zaplaceno</span>':'<button type="button" class="f5-btn ghost" data-a="opt" data-id="'+esc(e.id)+'">Zaplatil jsem</button>')+'</div>';}).join('');
  return h;
}

function vUsd(m){
  var list=listFor(mode),out=mode==='out';
  var seg='<div class="f5-seg"><button type="button" class="in'+(!out?' on':'')+'" data-a="mode" data-v="in">↓ Vklad</button>'+
          '<button type="button" class="out'+(out?' on':'')+'" data-a="mode" data-v="out">↑ Výběr</button></div>';
  if(!list.length){
    return seg+'<div class="f5-empty">'+(out?'Nemáš účet, ze kterého můžeš vybírat. Požádej vedení o roli Majitel nebo Správce.':'K žádnému účtu zatím nemáš přístup. Požádej vedení.')+'</div>';
  }
  if(!list.some(function(a){return a.id===sel;}))sel=list[0].id;
  var L=logs(),a=list.filter(function(x){return x.id===sel;})[0],b=F().bal(a,L);
  var byId={};list.forEach(function(x){byId[x.id]=x;});
  var hist=L.filter(function(x){return x.type===mode&&byId[x.accId];}).sort(function(x,y){return (y.ts||0)-(x.ts||0);}).slice(0,15);
  return seg+
    '<div class="f5-form">'+
      '<div><span class="f5-lbl">'+(out?'Z kterého účtu':'Na který účet')+'</span><div class="f5-chips">'+list.map(function(x){
        return '<button type="button" class="f5-chip'+(x.id===sel?' on':'')+'" data-a="sel" data-id="'+esc(x.id)+'">'+esc(x.name)+'</button>';}).join('')+'</div></div>'+
      '<div class="f5-bal"><span>Zůstatek účtu</span><b>'+fmtA(b)+'</b></div>'+
      '<div class="f5-amt"><span>$</span><input type="number" id="f5a" min="0" step="any" placeholder="0" inputmode="decimal"/></div>'+
      '<div><span class="f5-lbl">Kategorie</span><div class="f5-chips">'+CATS[mode].map(function(c){
        return '<button type="button" class="f5-chip'+(cat[mode]===c[0]?' on':'')+'" data-a="cat" data-v="'+c[0]+'">'+c[1]+' '+c[0]+'</button>';}).join('')+'</div></div>'+
      '<input type="text" id="f5n" class="f5-note" maxlength="120" placeholder="'+(out?'Důvod výběru (povinné), např. nákup surovin':'Poznámka (nepovinné)')+'"/>'+
      '<button type="button" class="f5-btn wide" data-a="submit">'+(out?'Zapsat výběr':'Zapsat vklad')+'</button>'+
      '<div id="f5St" class="f5-msg"></div>'+
    '</div>'+
    '<div class="f5-h"><h3>'+(out?'Poslední výběry':'Poslední vklady')+'</h3></div>'+
    (hist.length?'<div>'+hist.map(function(x){return txRow(x,byId[x.accId].name);}).join('')+'</div>':'<div class="f5-empty">Zatím nic nezapsáno.</div>');
}

/* ───────── zápis vkladu / výběru ───────── */
async function submit(){
  var m=getMember(),f=F();if(!m||!f)return;
  var st=$('f5St'),btn=document.querySelector('#f5Body [data-a="submit"]');
  function err(t){if(st){st.className='f5-msg';st.textContent=t;}}
  var a=listFor(mode).filter(function(x){return x.id===sel;})[0];
  if(!a){err('Vyber účet.');return;}
  var amt=num($('f5a').value),note=$('f5n').value.trim();
  if(!amt){err('Zadej částku.');return;}
  if(mode==='out'){
    if(!f.canW(a,m)){err('Z tohoto účtu nemůžeš vybírat.');return;}
    if(note.length<3){err('U výběru je povinný důvod.');$('f5n').focus();return;}
  }
  if(btn)btn.disabled=true;
  var res=await f.move(a,mode,amt,cat[mode]+(note?' — '+note:''));
  if(res&&res.err){if(btn)btn.disabled=false;err(String(res.err).replace(/^\/\/\s*/,''));return;}
  draft={a:'',n:''};
  render(true);
}

/* ───────── vykreslení ───────── */
function build(){
  var host=$('mt-finance');if(!host||$('fin5Root'))return;
  var d=document.createElement('div');d.id='fin5Root';d.className='f5';
  d.innerHTML='<div class="f5-tabs">'+[['over','Přehled'],['fee','Příspěvek'],['usd','Dolary']].map(function(t){
    return '<button type="button" data-a="tab" data-v="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div><div id="f5Body" class="f5-body"></div>';
  var ph=host.querySelector('.ph');
  if(ph)ph.after(d);else host.insertBefore(d,host.firstChild);
  d.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');if(!b||b.disabled)return;
    var a=b.getAttribute('data-a'),v=b.getAttribute('data-v'),id=b.getAttribute('data-id');
    if(a==='submit'){submit();return;}
    if(a==='tab')tab=v;
    else if(a==='go'){tab='usd';mode=v;}
      else if(a==='acc'){
      if(F()&&typeof F().open==='function'){F().open(id);return;}
      tab='usd';mode='in';sel=id;
    }
    else if(a==='mode')mode=v;
    else if(a==='sel')sel=id;
    else if(a==='cat')cat[mode]=v;
    else if(a==='pay'){if(typeof memberPayWeekly==='function')memberPayWeekly();}
    else if(a==='opt'){if(typeof memberPayOptional==='function')memberPayOptional(id);}
    render(true);
  });
  d.addEventListener('input',function(e){
    if(e.target.id==='f5a')draft.a=e.target.value;
    else if(e.target.id==='f5n')draft.n=e.target.value;
  });
}
function render(force){
  var m=getMember(),host=$('mt-finance');if(!m||!host||!F())return;
  build();
  var body=$('f5Body');if(!body)return;
  var a=document.activeElement;
  if(!force&&a&&body.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;
  var bank=$('bankCardM');
  var sig=[tab,mode,sel,cat.in,cat.out,
    JSON.stringify(DB.cache.fin4_acc||''),JSON.stringify(DB.cache.fin4_log||''),JSON.stringify(DB.cache.finance||''),
    JSON.stringify(DB.cache.finsettings||''),JSON.stringify(DB.cache.incomes||''),JSON.stringify(DB.cache.acctlog||''),
    tab==='fee'&&bank?bank.innerHTML:''].join('|');
  if(!force&&sig===lastSig)return;
  lastSig=sig;
  var ea=$('f5a'),en=$('f5n');if(ea)draft.a=ea.value;if(en)draft.n=en.value;
  body.innerHTML=tab==='fee'?vFee(m):tab==='usd'?vUsd(m):vOver(m);
  document.querySelectorAll('#fin5Root .f5-tabs button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===tab);});
  if($('f5a'))$('f5a').value=draft.a;
  if($('f5n'))$('f5n').value=draft.n;
  if(tab==='fee'&&bank){
    var slot=$('f5Bank');
    if(slot)slot.innerHTML='<div class="bank-card">'+bank.innerHTML+'</div>';
  }
}

var _prev=window.renderMyFinance;
window.renderMyFinance=function(){
  var r=typeof _prev==='function'?_prev.apply(this,arguments):undefined;
  try{render(false);}catch(e){console.error('fin5',e);}
  return r;
};
setInterval(function(){
  if(document.hidden||!getMember())return;
  var t=$('mt-finance');if(!t||!t.classList.contains('active'))return;
  try{render(false);}catch(e){console.error('fin5',e);}
},1200);
})();