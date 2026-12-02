/* ══════════════════════════════════════════════════════════════════
   TREZOR — soukromé údaje k herním účtům (Birdy, Instapic, …)
   Načíst PO tsc.js:  <script src="trezor.js?v=1"></script>
   Smazáním řádku v index.html se vše vrátí.

   Jak to funguje:
   • Údaje se šifrují v prohlížeči člena (AES-GCM, klíč z hesla přes PBKDF2).
   • Heslo trezoru nikam neodchází a nikde se neukládá.
   • V databázi je jen šifrovaný text (klíč vault_<id člena>) — admin ani
     nikdo jiný ho bez hesla nepřečte. Nic se nezapisuje do logu ani na Discord.
   • Zapomenuté heslo nejde obnovit (jde jen trezor smazat a založit nový).
   ══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var P='vault_',IDLE=5*60*1000,ITER=250000;
function $(id){return document.getElementById(id);}

/* ── pomocné funkce ── */
function b64(buf){var a=new Uint8Array(buf),s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);}
function unb64(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
async function derive(pass,salt){
  var km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:ITER,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function enc(key,obj){
  var iv=crypto.getRandomValues(new Uint8Array(12));
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,new TextEncoder().encode(JSON.stringify(obj)));
  return {iv:b64(iv),ct:b64(ct)};
}
async function dec(key,rec){
  var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(rec.iv)},key,unb64(rec.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
function copyTxt(txt,msg){
  txt=String(txt||'');if(!txt)return;
  function ok(){toast(msg||'Zkopírováno ✓','success');}
  function fb(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}t.remove();}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
}

/* ── stav (jen v paměti) ── */
var S={key:null,items:[],owner:null,edit:null,shown:{},timer:null,busy:false};
function me(){return getMember();}
function rec(){var m=me();return m?DB.cache[P+m.id]||null:null;}
function lock(silent){
  S.key=null;S.items=[];S.owner=null;S.edit=null;S.shown={};clearTimeout(S.timer);
  if(!silent)toast('Trezor zamčen 🔒','info');
  render();
}
function touch(){
  if(!S.key)return;
  clearTimeout(S.timer);S.timer=setTimeout(function(){lock();},IDLE);
}
async function save(){
  var m=me(),r=rec();if(!m||!S.key||!r)return;
  var e=await enc(S.key,{items:S.items});
  DB.set(P+m.id,{v:1,salt:r.salt,iv:e.iv,ct:e.ct,ts:Date.now()});
}

/* ── styl ── */
if(!$('vaultCss')){
  var st=document.createElement('style');st.id='vaultCss';
  st.textContent=
   '.vt-wrap{max-width:760px;margin:0 auto;padding:0 0 2.5rem}.vt-body{margin:0 1.2rem;display:flex;flex-direction:column;gap:1rem}'+
   '.vt-warn{padding:.8rem 1rem;border-left:4px solid orange;background:color-mix(in srgb,orange 8%,var(--card));font-size:.9rem;line-height:1.5;color:var(--textb)}'+
   '.vt-card{padding:1.2rem;background:var(--card);border:1px solid var(--border)}'+
   '.vt-in{width:100%;box-sizing:border-box;margin:.35rem 0;padding:.75rem 1rem;background:var(--surf);border:1px solid var(--border);color:var(--textb);font-size:.95rem;outline:0}'+
   '.vt-in:focus{border-color:var(--acc)}'+
   '.vt-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.5rem}'+
   '.vt-item{padding:.9rem 1rem;background:var(--card);border:1px solid var(--border);border-left:3px solid var(--acc);margin-bottom:.5rem}'+
   '.vt-svc{font-weight:700;font-size:1.05rem;color:var(--acc)}'+
   '.vt-f{display:flex;gap:.5rem;align-items:center;margin-top:.35rem;flex-wrap:wrap}'+
   '.vt-f span{min-width:70px;font-size:.7rem;letter-spacing:.14em;color:var(--muted)}'+
   '.vt-f code{flex:1;min-width:0;padding:.2rem .6rem;background:var(--surf);border:1px dashed var(--brite);color:var(--textb);word-break:break-all;font-family:ui-monospace,Menlo,Consolas,monospace!important}'+
   '.vt-note{margin-top:.4rem;font-size:.85rem;color:var(--text)}'+
   '.vt-msg{min-height:1em;font-size:.82rem;color:var(--red)}'+
   '@media(max-width:700px){.vt-body{margin:0 .7rem}}';
  document.head.appendChild(st);
}

/* ── záložka v menu ── */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(!nav||!main||$('mt-vault'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('vault',this)");
  b.innerHTML='<span class="ni">🔐</span><span class="nl">TREZOR</span>';
  var af=nav.querySelector('.nb[onclick*="\'contacts\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
  main.insertAdjacentHTML('beforeend','<div id="mt-vault" class="mt"><div class="ph"><div class="pt">🔐 // SOUKROMÝ TREZOR</div></div><div id="vaultRoot" class="vt-wrap"></div></div>');
  if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.vault='D';
})();

/* ── vykreslení ── */
function render(){
  var root=$('vaultRoot');if(!root||!me())return;
  var h,r=rec();
  if(!r){
    h='<div class="vt-body"><div class="vt-warn">🔐 Tady si uložíš přihlašovací údaje k herním účtům (Birdy, Instapic…). '+
      '<b>Údaje se šifrují u tebe v prohlížeči a nikdo je neuvidí — ani vedení, ani admin.</b><br>'+
      '⚠ Heslo trezoru <b>nejde obnovit</b>. Když ho zapomeneš, přijdeš o všechno uložené.</div>'+
      '<div class="vt-card"><div class="f3-h" style="margin:0 0 .4rem">VYTVOŘIT TREZOR</div>'+
      '<input type="password" id="vtP1" class="vt-in" placeholder="Heslo trezoru (min. 8 znaků)" autocomplete="new-password"/>'+
      '<input type="password" id="vtP2" class="vt-in" placeholder="Heslo znovu" autocomplete="new-password"/>'+
      '<div id="vtMsg" class="vt-msg"></div>'+
      '<div class="vt-row"><button type="button" class="btn-acc" data-vt="create">🔐 VYTVOŘIT TREZOR</button></div></div></div>';
  }else if(!S.key||S.owner!==me().id){
    h='<div class="vt-body"><div class="vt-card"><div class="f3-h" style="margin:0 0 .4rem">🔒 TREZOR JE ZAMČENÝ</div>'+
      '<input type="password" id="vtP1" class="vt-in" placeholder="Heslo trezoru" autocomplete="current-password"/>'+
      '<div id="vtMsg" class="vt-msg"></div>'+
      '<div class="vt-row"><button type="button" class="btn-acc" data-vt="unlock">🔓 ODEMKNOUT</button>'+
      '<button type="button" class="btn-micro del" data-vt="wipe">Zapomenuté heslo — smazat trezor</button></div></div></div>';
  }else{
    var e=S.edit?S.items.filter(function(x){return x.id===S.edit;})[0]:null;
    var svcs=['Birdy','Instapic','Jiné'],isOther=e&&svcs.indexOf(e.svc)===-1,cur=e?(isOther?'Jiné':e.svc):'Birdy';
    h='<div class="vt-body"><div class="vt-warn">🔓 Trezor je odemčený. Po 5 minutách nečinnosti se sám zamkne.</div>'+
      '<div class="vt-card"><div class="f3-h" style="margin:0 0 .4rem">'+(e?'UPRAVIT ÚČET':'PŘIDAT ÚČET')+'</div>'+
      '<select id="vtSvc" class="vt-in">'+svcs.map(function(s){return '<option'+(s===cur?' selected':'')+'>'+s+'</option>';}).join('')+'</select>'+
      '<input type="text" id="vtOther" class="vt-in" maxlength="30" placeholder="Název služby" style="display:'+(cur==='Jiné'?'block':'none')+'" value="'+esc(isOther?e.svc:'')+'"/>'+
      '<input type="text" id="vtUser" class="vt-in" maxlength="80" placeholder="Přihlašovací jméno / e-mail / telefon" autocomplete="off" value="'+esc(e?e.user:'')+'"/>'+
      '<input type="text" id="vtPass" class="vt-in" maxlength="120" placeholder="Heslo" autocomplete="off" value="'+esc(e?e.pass:'')+'"/>'+
      '<input type="text" id="vtNote" class="vt-in" maxlength="200" placeholder="Poznámka (nepovinné)" autocomplete="off" value="'+esc(e?e.note:'')+'"/>'+
      '<div id="vtMsg" class="vt-msg"></div>'+
      '<div class="vt-row"><button type="button" class="btn-acc" data-vt="add">'+(e?'💾 ULOŽIT ZMĚNY':'+ PŘIDAT')+'</button>'+
      (e?'<button type="button" class="btn-ghost small" data-vt="cancel">ZRUŠIT</button>':'')+'</div></div>'+
      '<div class="f3-h">ULOŽENÉ ÚČTY ('+S.items.length+')</div>'+
      (S.items.length?S.items.map(function(x){
        var sh=!!S.shown[x.id],id=esc(x.id);
        return '<div class="vt-item"><div class="vt-svc">'+esc(x.svc)+'</div>'+
          '<div class="vt-f"><span>LOGIN</span><code>'+esc(x.user)+'</code><button type="button" class="btn-micro" data-vt="cu" data-id="'+id+'">📋</button></div>'+
          '<div class="vt-f"><span>HESLO</span><code>'+(sh?esc(x.pass):'••••••••')+'</code>'+
            '<button type="button" class="btn-micro" data-vt="sh" data-id="'+id+'">'+(sh?'🙈':'👁')+'</button>'+
            '<button type="button" class="btn-micro" data-vt="cp" data-id="'+id+'">📋</button></div>'+
          (x.note?'<div class="vt-note">'+esc(x.note)+'</div>':'')+
          '<div class="vt-row"><button type="button" class="btn-micro" data-vt="ed" data-id="'+id+'">✎ UPRAVIT</button>'+
          '<button type="button" class="btn-micro del" data-vt="del" data-id="'+id+'">✕ SMAZAT</button></div></div>';
      }).join(''):'<div class="f3-empty">Zatím nic neuloženo</div>')+
      '<div class="vt-row"><button type="button" class="btn-ghost small" data-vt="lock">🔒 ZAMKNOUT</button>'+
      '<button type="button" class="btn-ghost small" data-vt="chpw">🔑 ZMĚNIT HESLO TREZORU</button></div></div>';
  }
  if(root.dataset.h===h&&root.contains(document.activeElement))return;
  root.dataset.h=h;root.innerHTML=h;
  var sel=$('vtSvc');if(sel)sel.onchange=function(){$('vtOther').style.display=sel.value==='Jiné'?'block':'none';};
}
function msg(t,ok){var m=$('vtMsg');if(m){m.style.color=ok?'var(--green)':'var(--red)';m.textContent=t;}}

/* ── akce ── */
async function create(){
  var m=me(),p1=$('vtP1').value,p2=$('vtP2').value;
  if(p1.length<8)return msg('// HESLO MUSÍ MÍT ALESPOŇ 8 ZNAKŮ');
  if(p1!==p2)return msg('// HESLA SE NESHODUJÍ');
  if(S.busy)return;S.busy=true;msg('// VYTVÁŘÍM…',true);
  try{
    var salt=crypto.getRandomValues(new Uint8Array(16)),key=await derive(p1,salt),e=await enc(key,{items:[]});
    DB.set(P+m.id,{v:1,salt:b64(salt),iv:e.iv,ct:e.ct,ts:Date.now()});
    S.key=key;S.items=[];S.owner=m.id;touch();toast('Trezor vytvořen 🔐','success');
  }catch(x){console.error(x);toast('Vytvoření se nepovedlo','error');}
  S.busy=false;render();
}
async function unlock(){
  var m=me(),r=rec(),pw=$('vtP1').value;if(!r||S.busy)return;
  S.busy=true;msg('// ODEMYKÁM…',true);
  try{
    var key=await derive(pw,unb64(r.salt)),d=await dec(key,r);
    S.key=key;S.items=Array.isArray(d.items)?d.items:[];S.owner=m.id;touch();
  }catch(x){S.busy=false;return msg('// ŠPATNÉ HESLO');}
  S.busy=false;render();
}
async function add(){
  var svc=$('vtSvc').value,user=$('vtUser').value.trim(),pass=$('vtPass').value,note=$('vtNote').value.trim();
  if(svc==='Jiné')svc=$('vtOther').value.trim();
  if(!svc)return msg('// ZADEJ NÁZEV SLUŽBY');
  if(!user||!pass)return msg('// VYPLŇ LOGIN I HESLO');
  var it=S.edit?S.items.filter(function(x){return x.id===S.edit;})[0]:null;
  if(it){it.svc=svc;it.user=user;it.pass=pass;it.note=note;}
  else S.items.push({id:uid(),svc:svc,user:user,pass:pass,note:note});
  S.edit=null;touch();
  try{await save();toast('Uloženo 🔐','success');}catch(x){console.error(x);toast('Uložení se nepovedlo','error');}
  render();
}
function chpw(){
  if(typeof window.tscDialog!=='function'){toast('Chybí dialog','error');return;}
  window.tscDialog({title:'🔑 NOVÉ HESLO TREZORU',text:'Zadej nové heslo (min. 8 znaků). Starým se už trezor neodemkne.',input:true,ok:'ZMĚNIT',cancel:'ZRUŠIT'},async function(v){
    v=String(v||'');if(v.length<8){toast('Heslo musí mít alespoň 8 znaků','error');return;}
    var m=me();try{
      var salt=crypto.getRandomValues(new Uint8Array(16)),key=await derive(v,salt),e=await enc(key,{items:S.items});
      DB.set(P+m.id,{v:1,salt:b64(salt),iv:e.iv,ct:e.ct,ts:Date.now()});
      S.key=key;touch();toast('Heslo trezoru změněno ✓','success');
    }catch(x){console.error(x);toast('Změna se nepovedla','error');}
  });
}
function wipe(){
  var m=me();
  function go(){DB.set(P+m.id,null);lock(true);toast('Trezor smazán','info');}
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT TREZOR?',text:'Všechny uložené údaje se nenávratně smažou. Pak si můžeš založit nový trezor.',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(confirm('Smazat trezor?'))go();
}

document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('#vaultRoot [data-vt]');if(!b)return;
  var a=b.getAttribute('data-vt'),id=b.getAttribute('data-id'),it=id?S.items.filter(function(x){return x.id===id;})[0]:null;
  touch();
  if(a==='create')create();else if(a==='unlock')unlock();else if(a==='add')add();
  else if(a==='lock')lock();else if(a==='chpw')chpw();else if(a==='wipe')wipe();
  else if(a==='cancel'){S.edit=null;render();}
  else if(a==='sh'){S.shown[id]=!S.shown[id];render();}
  else if(a==='cu'&&it)copyTxt(it.user,'Login zkopírován ✓');
  else if(a==='cp'&&it)copyTxt(it.pass,'Heslo zkopírováno ✓');
  else if(a==='ed'&&it){S.edit=id;render();}
  else if(a==='del'&&it){
    var go=function(){S.items=S.items.filter(function(x){return x.id!==id;});save().then(function(){toast('Smazáno','info');render();});};
    if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ÚČET?',text:esc(it.svc+' — '+it.user),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);else go();
  }
});
document.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&e.target&&e.target.id&&/^vtP[12]$/.test(e.target.id)){
    var b=document.querySelector('#vaultRoot [data-vt="create"],#vaultRoot [data-vt="unlock"]');if(b)b.click();
  }
  touch();
},true);
['pointerdown','touchstart'].forEach(function(ev){document.addEventListener(ev,touch,{passive:true});});

/* ── zamykání: odhlášení, panic, přepnutí člena, skrytá karta ── */
setInterval(function(){
  if(S.key&&(!currentMemberId||S.owner!==currentMemberId))lock(true);
},1000);
document.addEventListener('visibilitychange',function(){
  if(document.hidden&&S.key){clearTimeout(S.timer);S.timer=setTimeout(function(){lock();},60000);}else touch();
});

/* ── napojení na záložky ── */
if(typeof M_RENDER!=='undefined')M_RENDER.vault=function(){if(!S.key||!document.activeElement||!$('vaultRoot').contains(document.activeElement))render();};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='vault')render();else if(S.key)lock(true);return r;};
})();
