
/* ████████ vylepseni2.js ████████ */
/* ══ VYLEPŠENÍ 2 — načíst PŘED tsc.js ══
   1) úspora procesoru: časovače se nepouštějí, když je karta skrytá, a rychlé se zpomalí na 2 s
   2) blok „Dnes“ na Oznámeních
   3) světlý/tmavý režim
   4) připomínka zálohy pro Mastermind                                                        */

/* 1) ÚSPORA VÝKONU — musí běžet dřív než tsc.js */
(function(){
  var _si=window.setInterval;
  window.setInterval=function(fn,ms){
    var rest=[].slice.call(arguments,2);
    if(typeof fn==='function'&&ms<5000){
      if(ms>1000&&ms<2000)ms=2000;          // 800–1500 ms smyčky → 2 s (1000 ms hodiny zůstanou)
      var f=fn;
      fn=function(){if(document.hidden)return;return f.apply(this,arguments);};
    }
    return _si.apply(window,[fn,ms].concat(rest));
  };
})();

/* 3) SVĚTLÝ REŽIM — aplikuje se hned, ať neprobliká */
(function(){
  var K='tsc_mode';
  function get(){try{return localStorage.getItem(K)==='light'?'light':'dark';}catch(e){return 'dark';}}
  function apply(m){
    if(m==='light')document.documentElement.setAttribute('data-mode','light');
    else document.documentElement.removeAttribute('data-mode');
    var tc=document.querySelector('meta[name=theme-color]');if(tc)tc.content=m==='light'?'#f4f1e8':'#080808';
  }
  apply(get());
  function toggle(){
    var n=get()==='light'?'dark':'light';
    try{localStorage.setItem(K,n);}catch(e){}
    apply(n);
  }
  setInterval(function(){
    document.querySelectorAll('.sb-tools').forEach(function(w){
      if(w.querySelector('.tb.mode'))return;
      var b=document.createElement('button');b.className='tb mode';b.title='Světlý / tmavý režim';
      b.setAttribute('aria-label','Světlý nebo tmavý režim');b.textContent='🌓';b.onclick=toggle;w.appendChild(b);
    });
  },2000);
})();

/* 2) BLOK „DNES“ */
(function(){
  function $(id){return document.getElementById(id);}
  function build(){
    if(typeof getMember!=='function')return null;
    var m=getMember();if(!m)return null;
    var it=[];
    var tasks=((DB.get('tasks')||{})[m.id]||[]).filter(function(t){return !t.done;});
    it.push({i:'📋',t:tasks.length?tasks.length+' otevřených úkolů':'Žádné úkoly',s:tasks.length?tasks[0].title:'Máš splněno',c:tasks.length?'warn':'ok',go:'tasks'});

    var fs=DB.get('finsettings')||{weeklyFee:0},fin=DB.get('finance')||{payments:[]},wk=getWeekKey(),fee=Number(fs.weeklyFee)||0;
    if(fee>0&&!m.hidden){
      var vac=window.onVacation&&window.onVacation(m.id,wk);
      var paid=(fin.payments||[]).some(function(p){return p.memberId===m.id&&p.weekKey===wk&&(p.expenseId==='weekly'||!p.expenseId);});
      if(vac)it.push({i:'🌴',t:'Dovolená',s:'Příspěvek tento týden neplatíš',c:'ok',go:'finance'});
      else it.push({i:paid?'✅':'⏰',t:paid?'Příspěvek zaplacen':'Zbývá zaplatit '+money(fee),s:paid?'Tento týden hotovo':'Klikni a zaplať',c:paid?'ok':'warn',go:'finance'});
    }

    var now=Date.now(),next=(DB.get('events')||[]).map(function(e){return {e:e,d:evStart(e)};})
      .filter(function(x){return x.d&&x.d.getTime()>now-2*3600000;}).sort(function(a,b){return a.d-b.d;})[0];
    if(next){
      var mine=(next.e.rsvp||{})[m.id];
      it.push({i:'📅',t:next.e.title,s:fmtEv(next.d)+' · '+untilStr(next.d)+(mine?'':' · bez odpovědi'),c:mine?'':'warn',go:'calendar'});
    }else it.push({i:'📅',t:'Žádná akce',s:'Kalendář je prázdný',c:'',go:'calendar'});

    var conf=DB.get('boardConfirmed')||{};
    var need=(DB.get('board')||[]).filter(function(p){return p.type==='confirm'&&!(conf[p.id]&&conf[p.id].indexOf(m.id)!==-1);});
    if(need.length)it.push({i:'✓',t:need.length+' k potvrzení',s:need[0].title,c:'warn',go:'board'});

    return '<h3>// DNES PRO TEBE</h3><div class="today-list">'+it.map(function(x){
      return '<button type="button" class="today-it '+x.c+'" data-go="'+x.go+'"><span class="i">'+x.i+'</span><span><b>'+esc(x.t)+'</b><small>'+esc(x.s)+'</small></span></button>';
    }).join('')+'</div>';
  }
  function paint(){
    var tab=$('mt-board');if(!tab||!tab.classList.contains('active'))return;
    var h;try{h=build();}catch(e){return;}
    if(h===null)return;
    var box=$('todayBox');
    if(!box){box=document.createElement('div');box.id='todayBox';box.className='dnes-box';
      var anchor=$('dashM');if(!anchor)return;anchor.before(box);
      box.addEventListener('click',function(e){var b=e.target.closest('[data-go]');if(b&&typeof goNav==='function')goNav('m',b.getAttribute('data-go'));});}
    if(box.dataset.h!==h){box.dataset.h=h;box.innerHTML=h;}
  }
  setInterval(paint,2000);
})();

/* 4) PŘIPOMÍNKA ZÁLOHY (Mastermind, max. 1× za 7 dní) */
(function(){
  var K='tsc_backup_nag';
  setInterval(function(){
    if(typeof getMember!=='function'||typeof toast!=='function')return;
    var m=getMember();if(!m||m.position!=='Mastermind')return;
    var last=0;try{last=+localStorage.getItem(K)||0;}catch(e){}
    if(Date.now()-last<7*864e5)return;
    try{localStorage.setItem(K,String(Date.now()));}catch(e){}
    toast('💾 Tip: stáhni si zálohu dat (Administrace → Nastavení → Záloha)','info',8000);
  },20000);
})();

;

/* ████████ tsc.js ████████ */
/* ===== app.js ===== */
var SUPABASE_URL='https://cufbeahjechwpyvldztr.supabase.co';
var SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN1ZmJlYWhqZWNod3B5dmxkenRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2NjYwNjAsImV4cCI6MjEwNzI0MjA2MH0.CdFElIVzjhz6SRF__vypI8v9m3jghjtciWx62YkYCn4';
var TABLE='frakce_kv';
var sb=null;
var rtChannel=null;
var refreshTimer=null;

var tscToken=null;
var DB={
  cache:{},pending:{},defaults:{},lastWrite:{},timer:null,
  get:function(k){var v=this.cache[k];return v===undefined?null:JSON.parse(JSON.stringify(v));},
  set:function(k,v){
    var c=JSON.parse(JSON.stringify(v));
    this.cache[k]=c;this.pending[k]=c;delete this.defaults[k];
    this.lastWrite[k]=Date.now();this.schedule(300);
  },
  setDefault:function(k,v){
    if(this.cache[k]!==undefined)return;
    var c=JSON.parse(JSON.stringify(v));
    this.cache[k]=c;this.defaults[k]=c;this.schedule(300);
  },
  schedule:function(ms){var self=this;clearTimeout(this.timer);this.timer=setTimeout(function(){self.flush();},ms);},
  flush:async function(){
    clearTimeout(this.timer);
    var p=this.pending,d=this.defaults;this.pending={};this.defaults={};
    var now=new Date().toISOString();
    var rows=Object.keys(p).map(function(k){return {key:k,value:p[k],updated_at:now};});
    var drows=Object.keys(d).map(function(k){return {key:k,value:d[k],updated_at:now};});
    if(!sb||(!rows.length&&!drows.length))return;
    try{
      if(rows.length){var r=await sb.from(TABLE).upsert(rows,{onConflict:'key'});if(r.error)throw r.error;}
      if(drows.length){var r2=await sb.from(TABLE).upsert(drows,{onConflict:'key',ignoreDuplicates:true});if(r2.error)throw r2.error;}
    }catch(e){
      console.error('DB flush',e);
      var self=this;
      Object.keys(p).forEach(function(k){if(!(k in self.pending))self.pending[k]=p[k];});
      Object.keys(d).forEach(function(k){if(!(k in self.defaults)&&!(k in self.pending))self.defaults[k]=d[k];});
      this.schedule(5000);
      toast('Chyba ukládání do databáze — zkouším znovu','error',4000);
    }
  },
  flushSync:function(){
    clearTimeout(this.timer);
    var now=new Date().toISOString(),rows=[];
    var p=this.pending,d=this.defaults;
    Object.keys(p).forEach(function(k){rows.push({key:k,value:p[k],updated_at:now});});
    if(!rows.length||!tscToken)return false;
    try{
      fetch(SUPABASE_URL+'/rest/v1/'+TABLE+'?on_conflict=key',{method:'POST',keepalive:true,
        headers:{'Content-Type':'application/json','apikey':SUPABASE_ANON_KEY,'Authorization':'Bearer '+tscToken,'Prefer':'resolution=merge-duplicates,return=minimal'},
        body:JSON.stringify(rows)}).catch(function(){});
      this.pending={};return true;
    }catch(e){return false;}
  },
  hasPending:function(){return Object.keys(this.pending).length>0;},
  load:async function(){
    var r=await sb.from(TABLE).select('key,value');
    if(r.error)throw r.error;
    var c={};(r.data||[]).forEach(function(row){c[row.key]=row.value;});
    this.cache=c;this.pending={};this.defaults={};
  }
};

var POSITIONS=['Mastermind','Overseer','Counselor',"Devil's Advocate",'Advisor','Captain','Enforcer','Associate'];
// Mastermind, Overseer a Counselor mají admin přístup automaticky
var ADMIN_POS=['Mastermind','Overseer','Counselor'];
// převod starých názvů pozic (už uložených u členů) na nové
var OLD_POS_MAP={'Boss':'Mastermind','Right hand':'Overseer','Consul':'Advisor',"Devil's Advocate":"Devil's Advocate",'Chief of Arms':'Captain','Intelligence Chief':'Enforcer','Keeper of secrets':'Enforcer','Member':'Associate'};
function migratePositions(){
  var members=DB.get('members');if(!members)return;
  var ch=false;
  members.forEach(function(m){
    if(OLD_POS_MAP[m.position]&&OLD_POS_MAP[m.position]!==m.position){m.position=OLD_POS_MAP[m.position];ch=true;}
    if(m.promo&&OLD_POS_MAP[m.promo.to]&&OLD_POS_MAP[m.promo.to]!==m.promo.to){m.promo.to=OLD_POS_MAP[m.promo.to];ch=true;}
    if(ADMIN_POS.indexOf(m.position)!==-1&&!m.adminAccess){m.adminAccess=true;ch=true;}
  });
  if(ch)DB.set('members',members);
}
// po změně pozice srovná admin přístup (Mastermind/Overseer = vždy admin; při degradaci z nich se admin odebere)
function syncAdminForPos(m,oldPos){
  if(ADMIN_POS.indexOf(m.position)!==-1)m.adminAccess=true;
  else if(oldPos&&ADMIN_POS.indexOf(oldPos)!==-1)m.adminAccess=false;
}
var VEDENI_POS=['Mastermind','Overseer','Counselor',"Devil's Advocate",'Advisor'];
var CAT={weapons:'ZBRANĚ',ammo:'MUNICE',drugs:'DROGY',equipment:'VYBAVENÍ',vehicles:'VOZIDLA',other:'OSTATNÍ'};
var BASE_CAT_KEYS=Object.keys(CAT);
function customCats(){return DB.get('whcats')||[];}
function syncCats(){
  var list=customCats();
  Object.keys(CAT).forEach(function(k){if(BASE_CAT_KEYS.indexOf(k)===-1)delete CAT[k];});
  list.forEach(function(c){CAT[c.key]=String(c.name).toUpperCase();});
  function has(k){return k==='all'||CAT[k]!==undefined;}
  if(!has(mWhCat))mWhCat='all';
  if(!has(aWhCat))aWhCat='all';
  if(typeof logCat!=='undefined'&&!has(logCat))logCat='all';
  // tlačítka filtrů
  [['#mt-warehouse .wh-filters','mWhFilter',function(){return mWhCat;},false,''],
   ['#at-warehouse .wh-filters','aWhFilter',function(){return aWhCat;},true,''],
   ['#logFilters','logFilter',function(){return typeof logCat!=='undefined'?logCat:'all';},false,'SKLAD: ']
  ].forEach(function(f){
    var host=document.querySelector(f[0]);if(!host)return;
    host.querySelectorAll('.wf-custom,.wf-add').forEach(function(n){n.remove();});
    list.forEach(function(c){
      var b=document.createElement('button');b.className='wf wf-custom'+(f[2]()===c.key?' active':'');
      b.appendChild(document.createTextNode(f[4]+CAT[c.key]));
      b.onclick=function(){window[f[1]](c.key,b);};
      if(f[3]){
        var x=document.createElement('span');x.className='wf-del';x.textContent=' ✕';x.title='Smazat kategorii';
        x.onclick=function(e){e.stopPropagation();delWhCat(c.key);};b.appendChild(x);
      }
      host.appendChild(b);
    });
    if(f[3]){
      var add=document.createElement('button');add.className='wf wf-add';add.textContent='+ KATEGORIE';
      add.onclick=addWhCat;host.appendChild(add);
    }
  });

  var sel=document.getElementById('wi-cat');
  if(sel){
    var cur=sel.value;
    sel.querySelectorAll('option.opt-custom').forEach(function(o){o.remove();});
    list.forEach(function(c){var o=document.createElement('option');o.className='opt-custom';o.value=c.key;o.textContent=c.name;sel.appendChild(o);});
    if(cur&&CAT[cur]!==undefined)sel.value=cur;
  }
}
function addWhCat(){
  var v=prompt('Název nové kategorie skladu:','');
  if(v===null)return;
  v=v.trim().replace(/\s+/g,' ');
  if(!v){toast('Název nesmí být prázdný','error');return;}
  if(v.length>24){toast('Název je příliš dlouhý (max. 24 znaků)','error');return;}
  var up=v.toUpperCase();
  if(Object.keys(CAT).some(function(k){return CAT[k]===up;})){toast('Taková kategorie už existuje','error');return;}
  var list=customCats().slice();var key='c_'+uid();
  list.push({key:key,name:v});DB.set('whcats',list);
  addLog('wh',rosterWho()+' vytvořil novou kategorii skladu: '+v,{plain:true,icon:'🗂'});
  toast('Kategorie "'+v+'" vytvořena','success');
  renderAdminWarehouse();renderMemberWarehouse();
}
function delWhCat(key){
  var list=customCats(),c=list.find(function(x){return x.key===key;});if(!c)return;
  var used=(DB.get('warehouse')||[]).filter(function(i){return i.cat===key;}).length;
  if(used){toast('Kategorie "'+c.name+'" obsahuje '+used+' položek — nejdřív je přesuň jinam','error',4000);return;}
  if(!confirm('Smazat kategorii "'+c.name+'"?'))return;
  DB.set('whcats',list.filter(function(x){return x.key!==key;}));
  addLog('wh',rosterWho()+' smazal kategorii skladu: '+c.name,{plain:true,icon:'🗂'});
  toast('Kategorie smazána','info');renderAdminWarehouse();renderMemberWarehouse();
}
var PRIO={low:'LOW',normal:'NORMAL',high:'HIGH',urgent:'URGENT'};
var CLOTH_CAT={masks:'Masky & Vousy',jackets:'Bundy & Trička',pants:'Kalhoty & Boty',acc:'Doplňky',sets:'Sety'};

var currentMemberId=null;
var pendingLoginId=null;

function getMember(id){var members=DB.get('members')||[];return members.find(function(m){return m.id===(id||currentMemberId);})||null;}
function isAdmin(){var m=getMember();return m&&m.adminAccess;}
function isBossPos(m){return !!m&&m.position==='Mastermind';}
// Mastermind smí spravovat jen Mastermind; ostatní (i Overseer) ne
function canManage(target){
  if(!target)return false;
  if(target.position!=='Mastermind')return true;
  var me=getMember();return !!me&&me.position==='Mastermind';
}
var RADIO_GEN_POS=['Mastermind','Overseer','Counselor',"Devil's Advocate",'Advisor','Captain'];
function canRegenRadios(){var m=getMember();return !!m&&RADIO_GEN_POS.indexOf(m.position)!==-1;}
function isVedeni(pos){return VEDENI_POS.indexOf(pos)!==-1;}
function getWeekKey(d){d=d||new Date();var yr=d.getFullYear();var start=new Date(yr,0,1);var wk=Math.ceil(((d-start)/86400000+start.getDay()+1)/7);return yr+'-W'+wk;}

// ── TOAST ────────────────────────────────────
function toast(msg,type,dur){
  type=type||'info';dur=dur||3000;
  var c=document.getElementById('toastContainer');
  var d=document.createElement('div');d.className='toast '+type;d.textContent=msg;c.appendChild(d);
  setTimeout(function(){d.style.animation='toastOut .3s ease forwards';setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},300);},dur);
}

// ── UTILS ────────────────────────────────────
function uid(){return Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);}
function esc(s){if(s===null||s===undefined||s===''||s===false)return '';return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/\n/g,'<br>');}
function nowStr(){return new Date().toLocaleString('cs-CZ',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});}
function nowFull(){return new Date().toLocaleString('cs-CZ',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});}
function setText(id,v){var e=document.getElementById(id);if(e)e.textContent=v;}
function setHtml(id,v){var e=document.getElementById(id);if(e)e.innerHTML=v;}
// Fotka: plná URL (Fivemanage apod.) se použije přímo, jinak se bere jako soubor ve složce images/
function imgSrc(v){
  v=String(v||'').trim();
  if(!v)return '';
  return /^https?:\/\//i.test(v)?v:'images/'+v;
}

// ── LOG ──────────────────────────────────────
// Každá sekce (typ logu) může mít vlastní Discord webhook a jde ji vypnout (Admin → Nastavení).
var SECTIONS=[
  {key:'sys',label:'Systém / přihlášení'},
  {key:'board',label:'Nástěnka'},
  {key:'task',label:'Úkoly'},
  {key:'msg',label:'Zprávy (ping při „všichni členové“)'},
  {key:'wh',label:'Sklad (vkládání, správa)'},
  {key:'ev',label:'Sklad (výdej)'},
  {key:'boost',label:'Boosting'},
  {key:'heist',label:'Heisty (reporty o provedených pracích)'},
  {key:'cloth',label:'Oblečení'},
  {key:'fin',label:'Finance a příjmy'},
  {key:'excuse',label:'Omluvenky'},
  {key:'excuse_dec',label:'Omluvenky — rozhodnutí (jen vedení, bez webhooku se neposílá)'},
  {key:'report',label:'Hlášení'},
  {key:'radio',label:'Vysílačka'},
  {key:'member_adm',label:'Správa členů (registrace, jména, pozice) — jen vlastní webhook, bez něj se neposílá'},
  {key:'roster',label:'Crew List (strike, povýšení)'},
  {key:'panic',label:'Panic'}
];
function sectionLabel(k){var s=SECTIONS.find(function(x){return x.key===k;});return s?s.label:k;}

var CAT_PINGS=[
  {key:'weapons',label:'Sklad — Zbraně'},{key:'ammo',label:'Sklad — Munice'},{key:'drugs',label:'Sklad — Drogy'},
  {key:'equipment',label:'Sklad — Vybavení'},{key:'vehicles',label:'Sklad — Vozidla'},{key:'other',label:'Sklad — Ostatní'}
];
function absImg(v){var s=imgSrc(v);if(!s)return '';try{return new URL(s,location.href).href;}catch(e){return '';}}

function pingTag(v){
  v=String(v||'').trim();if(!v)return '';
  if(/^@?(everyone|here)$/i.test(v))return '@'+v.replace('@','').toLowerCase();
  var m=v.match(/\d{5,}/);return m?'<@&'+m[0]+'>':'';
}

function whoName(jmeno,m){return String(jmeno).toLowerCase()===String(m.displayName).toLowerCase()?jmeno:jmeno+' ('+m.displayName+')';}
var LOG_ICONS={sys:'🔑',board:'📌',task:'✅',msg:'💬',wh:'📦',ev:'📤',boost:'🚗',heist:'💎',cloth:'👕',fin:'💰',excuse:'📝',excuse_dec:'📝',report:'📄',radio:'📻',member:'👤',roster:'🪪',panic:'🚨'};
// ── GRAFICKÉ ZÁPISY (embed) ──
function money(n){return '$'+Number(n||0).toLocaleString('cs-CZ');}
function clip(s,n){s=String(s==null?'':s);return s.length>n?s.slice(0,n-1)+'…':s;}

function rich(color,title,desc,fields,o){
  o=o||{};
  var e={title:title,color:color,footer:{text:(o.by?o.by+' • ':'')+nowStr()}};
  if(desc)e.description=clip(desc,3500);
  var fl=(fields||[]).filter(function(f){return f&&f[1]!==undefined&&f[1]!==null&&String(f[1]).trim()!=='';});
  if(fl.length)e.fields=fl.map(function(f){return {name:f[0],value:clip(f[1],1000),inline:f[2]!==false};});
  var img=o.img?absImg(o.img):'';
  if(img){if(o.big)e.image={url:img};else e.thumbnail={url:img};}
  return e;
}
var LOG_COLORS={sys:0x95a5a6,board:0x3498db,task:0x2ecc71,msg:0x1abc9c,wh:0xe67e22,ev:0xe67e22,boost:0xe67e22,heist:0x27ae60,cloth:0xe91e63,fin:0xf1c40f,excuse:0xf1c40f,excuse_dec:0xf1c40f,report:0x9b59b6,radio:0x1abc9c,member:0x3498db,roster:0x3498db,panic:0xe74c3c,cal:0x3498db};
function memTag(m){return '**'+m.displayName+'**'+(m.discordId?' (<@'+m.discordId+'>)':'');}
var C_BLUE=0x3498db,C_ORANGE=0xe67e22,C_RED=0xe74c3c,C_GREEN=0x2ecc71,C_PURPLE=0x9b59b6,C_PINK=0xe91e63,C_YELLOW=0xf1c40f,C_TEAL=0x1abc9c,C_GREY=0x95a5a6;
function addLog(type,text,opts){
  var m=getMember();var actor=m?m.displayName:'Systém';
  var log=DB.get('syslog')||[];
  log.unshift({time:nowFull(),type:type,actor:actor,text:text,cat:(opts&&opts.pingCat)||''});
  if(log.length>500)log=log.slice(0,500);
  DB.set('syslog',log);
  if(opts&&opts.noDiscord)return;
  if(opts&&(opts.embedTitle||opts.embed)){sendToDiscord(opts.hook||type,opts.discordText||text,opts);return;}

  var o=opts||{};
  var ic=o.icon||LOG_ICONS[type]||'';
  var clean=String(text).replace(/Člen "([^"]+)"/g,'$1');
  var lab=(typeof LOG_LABELS!=='undefined'&&LOG_LABELS[type])||String(type).toUpperCase();
  var em={author:{name:(ic?ic+' ':'')+lab+(o.pingCat?' · '+(CAT[o.pingCat]||o.pingCat):'')},description:clean,color:LOG_COLORS[type]||C_GREY,footer:{text:nowStr()}};
  var th=o.img?absImg(o.img):'';if(th)em.thumbnail={url:th};
  var o2={};Object.keys(o).forEach(function(k){o2[k]=o[k];});o2.embed=em;
  sendToDiscord(o.hook?o.hook:type,(ic?ic+' ':'')+clean,o2);
}
function sendToDiscord(type,msg,opts){
  opts=opts||{};
  // logy správy členů mají vlastní sekci a nikdy nespadnou do hlavního webhooku
  if(type==='member'){type='member_adm';opts.private=true;}
  var s=DB.get('settings')||{};
  var secs=s.sections||{};
  var sec=secs[type]||{};
  if(sec.on===false)return;
  var csec=opts.pingCat?(secs['cat_'+opts.pingCat]||{}):{};
  if(csec.on===false)return;
  var url=(csec.url||'').trim()||(sec.url||'').trim()||s.webhook;
  if(opts.private)url=(sec.url||'').trim();
  if(!url)return;
  var ping='';
  if(!opts.noPing){
    var cp=opts.pingCat?((secs['cat_'+opts.pingCat]||{}).ping||''):'';
    ping=pingTag(cp||sec.ping);
  }
  if(opts.extraPing)ping=(ping?ping+' ':'')+opts.extraPing;
  var text='`'+nowStr()+'` '+msg;
  var body={username:s.webhookName||'Frakce LOG',allowed_mentions:{parse:['roles','everyone','users']}};
  var img=opts.img?absImg(opts.img):'';
  if(opts.embed){
    if(ping)body.content=ping;
    body.embeds=[opts.embed].concat(opts.extraEmbeds||[]);
  }else if(opts.embedTitle){
    if(ping)body.content=ping;
    var em={title:opts.embedTitle,description:msg,color:0xc49a14,footer:{text:nowStr()}};
    if(img)em.image={url:img};
    body.embeds=[em];
  }else if(img){
    if(ping)body.content=ping;
    body.embeds=[{description:text,color:0xc49a14,image:{url:img}}];
  }else{
    body.content=(ping?ping+' ':'')+text;
  }
  fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(function(){});
}

// ── INIT ─────────────────────────────────────
function initData(){
  DB.setDefault('members',[]);
  DB.setDefault('tasks',{});
  DB.setDefault('messages',{});
  DB.setDefault('reports',[]);
  DB.setDefault('warehouse',defaultWarehouse());
  DB.setDefault('boosting',[]);
  DB.setDefault('heists',[]);
  DB.setDefault('heistTargets',['Banka','Klenotnictví','Obchod','Bobcat']);
  DB.setDefault('clothing',[]);
  DB.setDefault('board',[]);
  DB.setDefault('boardConfirmed',{});
  DB.setDefault('excuses',[]);
  DB.setDefault('syslog',[]);
  DB.setDefault('finance',{payments:[],expenses:[{id:uid(),name:'Týdenní příspěvek',amount:5000,type:'weekly',note:'Povinný příspěvek'}]});
  DB.setDefault('finsettings',{weeklyFee:5000,feeDay:0});
  DB.setDefault('panicList',[]);
  DB.setDefault('settings',{webhook:'',webhookName:'Frakce LOG',sections:{}});
  DB.setDefault('radios',{primary:'',secondary:'',action:'',vedeni:''});
  DB.setDefault('contacts',{});
  DB.setDefault('incomes',[]);

  (function(){
    var oldCfg=DB.get('radioauto'),nw=DB.get('radioauto2');
    if(nw===null){
      if(oldCfg){nw=JSON.parse(JSON.stringify(oldCfg));delete nw.hold;nw.lastSlot=radioSlot(null,nw);nw.lastAt=Date.now();DB.set('radioauto2',nw);}
      else DB.setDefault('radioauto2',{on:true,salt:uid()+uid(),lastSlot:''});
    }
    if(oldCfg&&oldCfg.on!==false){oldCfg.on=false;DB.set('radioauto',oldCfg);} 
  })();
}

function defaultWarehouse(){
  return [
    {id:uid(),name:'Náboje dlouhe',cat:'ammo',qty:0,min:1,note:'Dlouhé náboje',img:'nabojdlouhy.png'},
    {id:uid(),name:'Náboje krátké',cat:'ammo',qty:0,min:1,note:'Pistolové náboje',img:'nabojpistol.png'},
    {id:uid(),name:'Baterka',cat:'equipment',qty:0,min:1,note:'Taktická svítilna',img:'baterka.png'},
    {id:uid(),name:'Tlumič',cat:'weapons',qty:0,min:1,note:'Pro pistoli i SMG',img:'tlumic.png'},
    {id:uid(),name:'Zaměřovač',cat:'weapons',qty:0,min:1,note:'Optický zaměřovač',img:'zamerovac.png'},
    {id:uid(),name:'Velký zásobník',cat:'weapons',qty:0,min:1,note:'Extended mag',img:'velkyzasobnik.png'},
    {id:uid(),name:'Žlutá Tráva',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'zlutatrava.png'},
    {id:uid(),name:'Červena Tráva',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'cervenatrava.png'},
    {id:uid(),name:'Modrá Tráva',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'modratrava.png'},
    {id:uid(),name:'Fialová Tráva',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'fialovatrava.png'},
    {id:uid(),name:'Extáze',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'extaze.png'},
    {id:uid(),name:'Sáček s Extází',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'balicekextaze.png'},
    {id:uid(),name:'Metamfetamin',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'metak.png'},
    {id:uid(),name:'Sáček s Metamfetaminem',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'sacekmetak.png'},
    {id:uid(),name:'Modrý Kanabis',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'modrykanabis.png'},
    {id:uid(),name:'Žlutý Kanabis',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'zlutykanabis.png'},
    {id:uid(),name:'Červený Kanabis',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'cervenykanabis.png'},
    {id:uid(),name:'Fialový Kanabis',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'fialovykanabis.png'},
    {id:uid(),name:'Joy',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'joy.png'},
    {id:uid(),name:'Prášky na bolest',cat:'drugs',qty:0,min:1,note:'Speciální item',img:'praskynabolest.png'},
    {id:uid(),name:'Prazdný sáček',cat:'other',qty:0,min:1,note:'Speciální item',img:'prazdnysacek.png'}
  ];
}

// ── CLOCK ────────────────────────────────────
function startClock(){
  function tick(){var s=new Date().toLocaleString('cs-CZ',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});setText('mClock',s);}
  tick();setInterval(tick,1000);setInterval(radioTick,20000);
}

// ── SCREENS ──────────────────────────────────
function showScreen(id){
  ['selectScreen','memberScreen','adminScreen'].forEach(function(s){
    var e=document.getElementById(s);e.classList.remove('active');e.classList.add('hidden');
  });
  var t=document.getElementById(id);t.classList.remove('hidden');t.classList.add('active');
  applyMenuCfg();
}

async function goBack(){
  currentMemberId=null;pendingLoginId=null;
  stopRealtime();
  document.getElementById('panicBtn').classList.add('hidden');
  try{await DB.flush();}catch(e){}
  try{await sb.auth.signOut();}catch(e){}
  DB.cache={};
  document.getElementById('loginPass').value='';
  setText('loginErr','');
  showScreen('selectScreen');showLoginBox();
}

function goBackToMember(){

  var m=getMember();
  if(m){
    showScreen('memberScreen');
    mTab('board',document.querySelector('#memberScreen .nb'));
  } else {
    goBack();
  }
}

// ── PANIC: zapnutí / vypnutí ──
function panicOn(){var c=DB.get('panicCfg');return !c||c.on!==false;}
function applyPanicCfg(){document.body.classList.toggle('panic-off',!panicOn());}
function setPanicEnabled(on){
  var m=getMember();
  if(!m||ADMIN_POS.indexOf(m.position)===-1){
    toast('PANIC smí zapnout/vypnout jen Mastermind, Overseer a Counselor','error');
    var cb=document.getElementById('panicEnabled');if(cb)cb.checked=panicOn();
    return;
  }
  DB.set('panicCfg',{on:!!on,by:m.displayName,date:nowStr()});
  addLog('panic',m.displayName+(on?' ZAPNUL':' VYPNUL')+' funkci PANIC.',{noDiscord:true});
  applyPanicCfg();renderPanicList();
  toast('PANIC '+(on?'zapnut':'vypnut'),on?'success':'info');
}

// ── PANIC ────────────────────────────────────
function triggerPanic(){
  if(!panicOn()){toast('PANIC je momentálně vypnutý','error');return;}
  var m=getMember();if(!m)return;
  if(!confirm('Aktivovat PANIC? Váš přístup bude zablokován.'))return;
  var members=DB.get('members')||[];
  var mem=members.find(function(x){return x.id===currentMemberId;});
  if(mem){mem.panic=true;DB.set('members',members);}
  var pList=DB.get('panicList')||[];
  if(pList.indexOf(currentMemberId)===-1)pList.push(currentMemberId);
  DB.set('panicList',pList);
  var pf=genNewRadios();
  addLog('radio','Frekvence změněny kvůli PANICu ('+m.displayName+') — Primární: '+pf.primary+', Sekundární: '+pf.secondary+', Akce: '+pf.action+'.',{noDiscord:true});
  addLog('panic',m.displayName+' aktivoval PANIC. Proběhla změna frekvence — zjisti informaci, co se děje.',{embed:{
    title:'🚨 PANIC aktivován',
    description:'**'+m.displayName+'** aktivoval PANIC — zjisti informaci, co se děje.',
    color:0xc0392b,
    fields:[
      {name:'🎖️ Pozice',value:String(m.position||'—'),inline:true},
      {name:'🔒 Přístup',value:'Zablokován do odemčení Vedením',inline:true},
      {name:'📻 Vysílačka',value:'Frekvence byly změněny — nové najdeš ve Vysílačce.',inline:false}
    ],
    footer:{text:'Panic'},timestamp:new Date().toISOString()
  }});
  currentMemberId=null;
  stopRealtime();
  document.getElementById('panicBtn').classList.add('hidden');
  document.getElementById('panicOverlay').classList.remove('hidden');
  DB.flush().then(function(){return sb.auth.signOut();}).then(function(){DB.cache={};});
}

function showLoginBox(){
  var b=document.getElementById('loginBox');if(b)b.style.visibility='visible';
  var btn=document.getElementById('loginBtn');if(btn)btn.disabled=false;
}

async function doLogin(){
  var email=document.getElementById('loginEmail').value.trim();
  var pass=document.getElementById('loginPass').value;
  var btn=document.getElementById('loginBtn');
  if(!email||!pass){setText('loginErr','// ZADEJTE E-MAIL A HESLO');return;}
  setText('loginErr','');btn.disabled=true;
  try{
    var r=await sb.auth.signInWithPassword({email:email,password:pass});
    if(r.error){
      var em=String(r.error.message||'');
      var msg='// '+em.toUpperCase();
      if(/invalid login/i.test(em))msg='// NESPRÁVNÝ E-MAIL NEBO HESLO (nebo účet neexistuje v TOMTO projektu)';
      else if(/not confirmed/i.test(em))msg='// E-MAIL NENÍ POTVRZEN — v Supabase u účtu zvol Confirm user nebo ho vytvoř s Auto Confirm';
      else if(/invalid api key|apikey/i.test(em))msg='// ŠPATNÝ SUPABASE_ANON_KEY V app.js';
      setText('loginErr',msg);console.error('Login error',r.error);btn.disabled=false;return;
    }
    var ok=await enterPortal(r.data.session,true);
    if(!ok)btn.disabled=false;
  }catch(e){
    console.error(e);setText('loginErr','// CHYBA: '+(e.message||e)+' (zkontroluj SUPABASE_URL a klíč v app.js)');btn.disabled=false;
  }
}

async function enterPortal(session,isFreshLogin){
  var user=session.user;
  async function reject(msg){
    try{await sb.auth.signOut();}catch(e){}
    DB.cache={};currentMemberId=null;setText('loginErr',msg);return false;
  }
  if(!(user.app_metadata&&user.app_metadata.frakce))return reject('// ÚČET NENÍ ČLENEM FRAKCE');
  try{await DB.load();}catch(e){console.error(e);return reject('// CHYBA NAČÍTÁNÍ DAT: '+(e.message||e));}
  migratePositions();
  initData();
  var members=DB.get('members')||[];
  var m=members.find(function(x){return x.authId===user.id;});
  if(!m){

    m=members.find(function(x){return x.email&&x.email.toLowerCase()===(user.email||'').toLowerCase();});
    if(m){m.authId=user.id;DB.set('members',members);}
  }
  if(!m&&members.length===0){

    m={id:uid(),authId:user.id,email:user.email,displayName:(user.email||'Mastermind').split('@')[0],position:'Mastermind',adminAccess:true,note:'',panic:false};
    members.push(m);DB.set('members',members);
  }
  if(!m)return reject('// ÚČET NENÍ PROPOJEN S ČLENEM — KONTAKTUJ VEDENÍ');
  if(m.panic){
    await reject('');
    document.getElementById('panicOverlay').classList.remove('hidden');
    return false;
  }
  currentMemberId=m.id;
  applyPanicCfg();
  if(isFreshLogin&&!m.hidden)addLog('sys','Člen "'+m.displayName+'" se přihlásil.');
  document.getElementById('panicBtn').classList.remove('hidden');
  var adminBtn=document.getElementById('adminNavBtn');
  if(adminBtn)adminBtn.classList.toggle('hidden',!m.adminAccess);
  showScreen('memberScreen');
  mTab('board',document.querySelector('#memberScreen .nb'));
  startRealtime();
  setTimeout(radioTick,1500);
  return true;
}

// ── REALTIME (změny od ostatních členů se propíšou hned)
function startRealtime(){
  startPresence();
  setTimeout(function(){injectUX();notifSync();},700);
  if(rtChannel||!sb)return;
  rtChannel=sb.channel('frakce-kv').on('postgres_changes',{event:'*',schema:'public',table:TABLE},function(p){
    var row=p.new;if(!row||!row.key)return;
    if(Date.now()-(DB.lastWrite[row.key]||0)<2000)return; // vlastní zápis
    if(/^(seen|notif)_/.test(row.key)){if(row.value!==undefined)DB.cache[row.key]=row.value;renderDash();if(row.key==='notif_'+currentMemberId)notifRender();return;} // online stav — jen přepočítat přehled
    if(row.value===undefined){
      sb.from(TABLE).select('value').eq('key',row.key).maybeSingle().then(function(r){
        if(r.data){DB.cache[row.key]=r.data.value;scheduleRefresh();}
      });
      return;
    }
    DB.cache[row.key]=row.value;scheduleRefresh();
  }).subscribe();
}
function stopRealtime(){
  stopPresence();
  if(rtChannel&&sb){try{sb.removeChannel(rtChannel);}catch(e){}}
  rtChannel=null;
}
function scheduleRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(refreshView,400);}

var M_RENDER={
  board:function(){renderBoard();},tasks:function(){renderMemberTasks();},messages:function(){renderMemberMessages();},
  warehouse:function(){renderMemberWarehouse();},boosting:function(){renderMemberBoosting();},clothing:function(){renderClothing();},
  finance:function(){renderMyFinance();renderMyIncomes();},excuse:function(){renderMyExcuses();},
  report:function(){renderSentReports();},heist:function(){renderMyHeists();},radio:function(){renderMyRadio();},contacts:function(){renderContacts();},
  roster:function(){renderRoster(false);},calendar:function(){renderCalendar('m');}
};
var A_RENDER={
  members:function(){renderMemberGrid();},tasks:function(){renderAdminTasks();},messages:function(){renderAdminMessages();},board:function(){renderAdminBoard();},warehouse:function(){renderAdminWarehouse();},
  boosting:function(){renderAdminBoosting();},heists:function(){renderAdminHeists();},
  clothing:function(){renderAdminClothing();},finance:function(){renderAdminFinance();},excuses:function(){renderAdminExcuses();},
  reports:function(){renderAdminReports();},incomes:function(){renderAdminIncomes();},log:function(){renderLog();},
  roster:function(){renderRoster(true);},calendar:function(){renderCalendar('a');},stats:function(){renderStats();}
};
function forceLogout(panic){
  currentMemberId=null;stopRealtime();DB.cache={};
  document.getElementById('panicBtn').classList.add('hidden');
  try{sb.auth.signOut();}catch(e){}
  if(panic)document.getElementById('panicOverlay').classList.remove('hidden');
  else{showScreen('selectScreen');showLoginBox();setText('loginErr','// ÚČET BYL ODEBRÁN');}
}
function refreshView(){
  if(!currentMemberId)return;
  var m=getMember();
  if(!m||m.panic){forceLogout(!!(m&&m.panic));return;}
  var adminBtn=document.getElementById('adminNavBtn');
  if(adminBtn)adminBtn.classList.toggle('hidden',!m.adminAccess);
  applyMenuCfg();
  applyPanicCfg();
  notifSync();
  var ae=document.activeElement;
  if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return;
  var adminOpen=document.getElementById('adminScreen').classList.contains('active');
  if(adminOpen){
    if(!m.adminAccess){goBackToMember();return;}
    var ael=document.querySelector('.at.active');
    if(ael&&A_RENDER[ael.id.slice(3)])A_RENDER[ael.id.slice(3)]();
  }else if(document.getElementById('memberScreen').classList.contains('active')){
    var mel=document.querySelector('.mt.active');
    if(mel&&M_RENDER[mel.id.slice(3)])M_RENDER[mel.id.slice(3)]();
    updateBadges();
  }
}


async function adminApi(body){
  var s=(await sb.auth.getSession()).data.session;
  if(!s)throw new Error('Nejsi přihlášen');
  var r=await fetch('/api/admin-users',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+s.access_token},body:JSON.stringify(body)});
  var j={};try{j=await r.json();}catch(e){}
  if(!r.ok)throw new Error(j.error||('HTTP '+r.status));
  return j;
}

function goToAdmin(){
  var m=getMember();
  if(!m||!m.adminAccess)return;
  if(!m.hidden)addLog('sys','Člen "'+m.displayName+'" vstoupil do Administrace.');
  showScreen('adminScreen');
  aTab('board',document.querySelector('#adminScreen .nb'));
}

var PRESENCE_MS=5*60*1000,presenceTimer=null;
function scrollNavTo(btn){
  try{if(window.matchMedia('(max-width:700px)').matches){var sb=btn.closest('.sidebar');
    if(sb){sb.scrollTo({left:btn.offsetLeft-(sb.clientWidth-btn.offsetWidth)/2,behavior:'smooth'});}}}catch(e){}
}
function pingPresence(){var m=getMember();if(!m||m.hidden)return;DB.set('seen_'+m.id,Date.now());}
function startPresence(){pingPresence();clearInterval(presenceTimer);presenceTimer=setInterval(function(){pingPresence();notifSync();},120000);}
function stopPresence(){clearInterval(presenceTimer);presenceTimer=null;}
function onlineMembers(){
  var now=Date.now();
  return (DB.get('members')||[]).filter(function(x){
    if(x.hidden)return false;if(x.id===currentMemberId)return true;
    var t=DB.cache['seen_'+x.id];return typeof t==='number'&&now-t<PRESENCE_MS;
  });
}
function goNav(scope,key){
  var root=scope==='a'?'#adminScreen':'#memberScreen';
  var b=document.querySelector(root+' .nb[onclick*="\''+key+'\'"]');
  (scope==='a'?aTab:mTab)(key,b);
}
function dashCard(icon,label,val,sub,cls,go){
  return '<div class="dc '+(cls||'')+'"'+(go?' onclick="'+go+'"':'')+'>'+
    '<div class="dc-top"><span class="dc-ic">'+icon+'</span><span class="dc-lb">'+label+'</span></div>'+
    '<div class="dc-val">'+val+'</div>'+(sub?'<div class="dc-sub">'+sub+'</div>':'')+'</div>';
}
function renderDash(){
  var m=getMember();if(!m)return;
  var members=(DB.get('members')||[]).filter(function(x){return !x.hidden;});
  var on=onlineMembers();
  var onLine='<div class="dash-online"><span class="dot"></span>ONLINE: '+(on.length?on.map(function(x){return esc(x.displayName);}).join(', '):'—')+'</div>';
  var el=document.getElementById('dashM');
  if(el){
    var tasks=DB.get('tasks')||{},msgs=DB.get('messages')||{};
    var openT=(tasks[m.id]||[]).filter(function(t){return !t.done;}).length;
    var nMsg=(msgs[m.id]||[]).length;
    var conf=DB.get('boardConfirmed')||{};
    var toConf=(DB.get('board')||[]).filter(function(p){return p.type==='confirm'&&!((conf[p.id]||[]).indexOf(m.id)!==-1);}).length;
    el.innerHTML=
      dashCard('📋','ÚKOLY',openT,openT?'otevřené':'vše hotovo',openT?'':'ok',"goNav('m','tasks')")+
      dashCard('💬','ZPRÁVY',nMsg,nMsg?'ve schránce':'žádné nové',nMsg?'':'ok',"goNav('m','messages')")+
      dashCard('✓','K POTVRZENÍ',toConf,toConf?'čeká na přečtení':'nic nečeká',toConf?'warn':'ok')+
      dashCard('🟢','ONLINE',on.length+'<small>/'+members.length+'</small>','členů v posledních 5 min','')+
      onLine;
  }
  var ea=document.getElementById('dashA');
  if(ea){
    var tAll=DB.get('tasks')||{},open=0;
    Object.keys(tAll).forEach(function(k){open+=(tAll[k]||[]).filter(function(t){return !t.done;}).length;});
    var low=(DB.get('warehouse')||[]).filter(function(i){return i.qty===0||(i.min>0&&i.qty<=i.min);}).length;
    ea.innerHTML=
      dashCard('👥','ČLENOVÉ',members.length,'v crew',"","goNav('a','members')")+
      dashCard('🟢','ONLINE',on.length+'<small>/'+members.length+'</small>','členů v posledních 5 min','')+
      dashCard('📋','OTEVŘENÉ ÚKOLY',open,'napříč členy',open?'':'ok',"goNav('a','tasks')")+
      dashCard('📦','NÍZKÁ ZÁSOBA',low,low?'položek dochází':'sklad v pořádku',low?'warn':'ok',"goNav('a','warehouse')")+
      onLine;
  }
}

// ════════════════════════════════
//  ÚPRAVA MENU (pořadí + názvy) — edituje jen Mastermind
// ════════════════════════════════

var MENU_GROUPS={calendar:'A',stats:'E',board:'A',tasks:'A',messages:'A',warehouse:'B',boosting:'B',heist:'B',heists:'B',clothing:'B',finance:'C',excuse:'D',excuses:'D',report:'D',reports:'D',radio:'D',settings:'E',incomes:'E',log:'E',members:'E',roster:'E',contacts:'E',admin:'E'};
var MENU_NAVS={admin:'#adminScreen .sb-nav',member:'#memberScreen .sb-nav'};
function menuKey(btn){
  if(btn.id==='adminNavBtn')return 'admin';
  var m=/\(\s*'([^']+)'/.exec(btn.getAttribute('onclick')||'');
  return m?m[1]:null;
}
function menuItems(nav){
  var out=[];
  document.querySelectorAll(MENU_NAVS[nav]+' > .nb').forEach(function(b){
    var k=menuKey(b);if(!k)return;
    var nl=b.querySelector('.nl');
    if(nl&&b.dataset.defName===undefined)b.dataset.defName=nl.textContent;
    var ni=b.querySelector('.ni');
    out.push({key:k,btn:b,def:b.dataset.defName||'',icon:ni?ni.textContent:''});
  });
  return out;
}
function applyMenuCfg(){
  var cfg=DB.get('menu_cfg')||{};
  Object.keys(MENU_NAVS).forEach(function(nav){
    var items=menuItems(nav);if(!items.length)return;
    var c=cfg[nav]||{},order=c.order||[],names=c.names||{};
    var nv=document.querySelector(MENU_NAVS[nav]);
    var rank=function(k){var i=order.indexOf(k);return i===-1?1000+items.findIndex(function(x){return x.key===k;}):i;};
    items.slice().sort(function(x,y){return rank(x.key)-rank(y.key);}).forEach(function(it){nv.appendChild(it.btn);});
    items.forEach(function(it){
      var nl=it.btn.querySelector('.nl');
      if(nl)nl.textContent=(names[it.key]||'').trim()||it.def;
    });
    var prev=null;
    Array.prototype.forEach.call(nv.querySelectorAll(':scope > .nb'),function(b){
      var g=MENU_GROUPS[menuKey(b)]||'Z';
      b.classList.toggle('grp-start',prev!==null&&g!==prev);
      prev=g;
    });
  });
  var me=getMember();
  var eb=document.getElementById('menuEditBtn');
  if(eb)eb.classList.toggle('hidden',!isBossPos(me));
}

var mnuDraft=null,mnuNav='admin';
function mnuBuild(nav){
  var c=(DB.get('menu_cfg')||{})[nav]||{},order=c.order||[],names=c.names||{};
  var items=menuItems(nav).map(function(it){return {key:it.key,def:it.def,icon:it.icon,name:names[it.key]||''};});
  var rank=function(k){var i=order.indexOf(k);return i===-1?1000+items.findIndex(function(x){return x.key===k;}):i;};
  items.sort(function(x,y){return rank(x.key)-rank(y.key);});
  return items;
}
function openMenuEditor(){
  if(!isBossPos(getMember())){toast('Menu může upravovat jen Mastermind','error');return;}
  mnuDraft={admin:mnuBuild('admin'),member:mnuBuild('member')};
  mnuNav='admin';
  var ov=document.createElement('div');ov.className='modal-ov';ov.id='menuEditor';
  ov.innerHTML='<div class="modal-box menu-ed"><div class="modal-title">// UPRAVIT MENU</div>'+
    '<div class="menu-ed-tabs"><button class="wf active" id="mnuTabAdmin" onclick="mnuSwitch(\'admin\')">VEDENÍ</button><button class="wf" id="mnuTabMember" onclick="mnuSwitch(\'member\')">ČLENOVÉ</button></div>'+
    '<div id="mnuList" class="menu-ed-list"></div>'+
    '<div class="menu-ed-hint">Prázdný název = výchozí. Změna platí pro všechny.</div>'+
    '<div class="modal-ftr"><button class="btn-acc small" onclick="mnuSave()">ULOŽIT</button><button class="btn-ghost small" onclick="mnuReset()">VÝCHOZÍ</button><button class="btn-ghost small" onclick="mnuClose()">ZAVŘÍT</button></div></div>';
  document.body.appendChild(ov);
  mnuRender();
}
function mnuClose(){var e=document.getElementById('menuEditor');if(e)e.remove();mnuDraft=null;}
function mnuSwitch(nav){
  mnuNav=nav;
  document.getElementById('mnuTabAdmin').classList.toggle('active',nav==='admin');
  document.getElementById('mnuTabMember').classList.toggle('active',nav==='member');
  mnuRender();
}
function mnuRender(){
  var l=document.getElementById('mnuList');if(!l||!mnuDraft)return;
  l.innerHTML=mnuDraft[mnuNav].map(function(it,i){
    return '<div class="menu-ed-row"><span class="menu-ed-ic">'+esc(it.icon)+'</span>'+
      '<input type="text" maxlength="24" value="'+esc(it.name)+'" placeholder="'+esc(it.def)+'" oninput="mnuDraft[mnuNav]['+i+'].name=this.value"/>'+
      '<button class="menu-ed-mv" onclick="mnuMove('+i+',-1)" '+(i===0?'disabled':'')+'>▲</button>'+
      '<button class="menu-ed-mv" onclick="mnuMove('+i+',1)" '+(i===mnuDraft[mnuNav].length-1?'disabled':'')+'>▼</button></div>';
  }).join('');
}
function mnuMove(i,d){
  var a=mnuDraft[mnuNav],j=i+d;if(j<0||j>=a.length)return;
  var t=a[i];a[i]=a[j];a[j]=t;mnuRender();
}
function mnuReset(){
  mnuDraft[mnuNav]=menuItems(mnuNav).map(function(it){return {key:it.key,def:it.def,icon:it.icon,name:''};});
  mnuRender();
}
function mnuSave(){
  if(!isBossPos(getMember())){toast('Menu může upravovat jen Mastermind','error');return;}
  var cfg={};
  Object.keys(mnuDraft).forEach(function(nav){
    var names={};
    mnuDraft[nav].forEach(function(it){var n=(it.name||'').trim();if(n&&n!==it.def)names[it.key]=n;});
    cfg[nav]={order:mnuDraft[nav].map(function(it){return it.key;}),names:names};
  });
  DB.set('menu_cfg',cfg);
  applyMenuCfg();
  addLog('sys','Mastermind "'+getMember().displayName+'" upravil pořadí/názvy menu.');
  toast('Menu uloženo','success');
  mnuClose();
}

// ════════════════════════════════
//  ADMIN TABS
// ════════════════════════════════
function aTab(tab,btn){
  document.querySelectorAll('.at').forEach(function(t){t.classList.remove('active');});
  document.querySelectorAll('#adminScreen .nb').forEach(function(b){b.classList.remove('active');});
  var el=document.getElementById('at-'+tab);if(el)el.classList.add('active');
  if(btn){btn.classList.add('active');scrollNavTo(btn);}
  renderPickers();
  if(tab==='members')    renderMemberGrid();
  if(tab==='roster')     renderRoster(true);
  if(tab==='board')      renderAdminBoard();
  if(tab==='calendar')   renderCalendar('a');
  if(tab==='stats')      renderStats();
  if(tab==='tasks')      {populateTaskTarget();renderAdminTasks();}
  if(tab==='messages')   {populateMsgTarget();renderAdminMessages();}
  if(tab==='warehouse')  renderAdminWarehouse();
  if(tab==='boosting')   renderAdminBoosting();
  if(tab==='heists')     renderAdminHeists();
  if(tab==='clothing')   renderAdminClothing();
  if(tab==='finance')    renderAdminFinance();
  if(tab==='excuses')    renderAdminExcuses();
  if(tab==='reports')    renderAdminReports();
  if(tab==='radio')      renderAdminRadio();
  if(tab==='settings')   renderSettings();
  if(tab==='log')        renderLog();
  if(tab==='incomes')    renderAdminIncomes();
}

// ════════════════════════════════
//  MEMBER TABS
// ════════════════════════════════
function mTab(tab,btn){
  document.querySelectorAll('.mt').forEach(function(t){t.classList.remove('active');});
  document.querySelectorAll('#memberScreen .nb').forEach(function(b){b.classList.remove('active');});
  var el=document.getElementById('mt-'+tab);if(el)el.classList.add('active');
  if(btn){btn.classList.add('active');scrollNavTo(btn);}
  var m=getMember();
  if(m){setText('sbName',m.displayName);setText('sbPos',m.position);}
  renderPickers();
  if(tab==='board')     renderBoard();
  if(tab==='calendar')  renderCalendar('m');
  if(tab==='tasks')     renderMemberTasks();
  if(tab==='messages')  renderMemberMessages();
  if(tab==='warehouse'){renderMemberWarehouse();populateDepositSelect();}
  if(tab==='boosting')  renderMemberBoosting();
  if(tab==='heist')     renderMyHeists();
  if(tab==='clothing')  renderClothing();
  if(tab==='finance')   {renderMyFinance();populateIncSource();}
  if(tab==='excuse')    renderMyExcuses();
  if(tab==='report')    renderSentReports();
  if(tab==='radio')     renderMyRadio();
  if(tab==='contacts')  renderContacts();
  if(tab==='roster')    renderRoster(false);
  if(tab==='incomes')   {renderMyIncomes();}
  updateBadges();
}

function seenKey(m){return 'seen_'+m.id;}
function loadSeen(m){try{return JSON.parse(localStorage.getItem(seenKey(m))||'null');}catch(e){return null;}}
function saveSeen(m,s){try{localStorage.setItem(seenKey(m),JSON.stringify(s));}catch(e){}}
function currentIds(m){
  var tasks=DB.get('tasks')||{},msgs=DB.get('messages')||{};
  return {
    board:(DB.get('board')||[]).map(function(p){return p.id;}),
    tasks:(tasks[m.id]||[]).filter(function(t){return !t.done;}).map(function(t){return t.id;}),
    messages:(msgs[m.id]||[]).map(function(x){return x.id;}),
    ooc:(DB.get('ooc')||[]).filter(function(p){return p.authorId!==m.id;}).map(function(p){return p.id;})
  };
}
function updateNewDots(){
  var m=getMember();if(!m||m.hidden)return;
  var cur=currentIds(m);var s=loadSeen(m);
  if(!s){s=cur;saveSeen(m,s);} // první spuštění: nic se nepovažuje za nové
  var active=document.querySelector('#memberScreen .mt.active');
  var activeTab=active?active.id.slice(3):'';
  if(cur[activeTab]){s[activeTab]=cur[activeTab];saveSeen(m,s);} // otevřená záložka = viděno
  var conf=DB.get('boardConfirmed')||{};
  var needConfirm=(DB.get('board')||[]).some(function(p){return p.type==='confirm'&&!(conf[p.id]&&conf[p.id].indexOf(m.id)!==-1);});
  var flags={
    board:cur.board.some(function(id){return (s.board||[]).indexOf(id)===-1;})||(needConfirm&&activeTab!=='board'),
    tasks:cur.tasks.some(function(id){return (s.tasks||[]).indexOf(id)===-1;}),
    messages:cur.messages.some(function(id){return (s.messages||[]).indexOf(id)===-1;}),
    ooc:cur.ooc.some(function(id){return (s.ooc||[]).indexOf(id)===-1;})
  };
  Object.keys(flags).forEach(function(t){
    var btn=document.querySelector('#memberScreen .nb[onclick*="mTab(\''+t+'\'"]');
    if(btn)btn.classList.toggle('has-new',!!flags[t]);
  });
}

function updateBadges(){
  var m=getMember();if(!m)return;
  updateNewDots();
  var tasks=DB.get('tasks')||{};
  var myTasks=(tasks[m.id]||[]).filter(function(t){return !t.done;});
  var tb=document.getElementById('taskBadge');
  if(tb){if(myTasks.length){tb.textContent=myTasks.length;tb.classList.add('visible');}else tb.classList.remove('visible');}
  var msgs=DB.get('messages')||{};
  var myMsgs=msgs[m.id]||[];
  var mb=document.getElementById('msgBadge');
  if(mb){if(myMsgs.length){mb.textContent=myMsgs.length;mb.classList.add('visible');}else mb.classList.remove('visible');}
  var fs=DB.get('finsettings')||{weeklyFee:0};
  if(fs.weeklyFee>0&&!m.hidden){
    var wk=getWeekKey();
    var payments=((DB.get('finance')||{}).payments||[]);
    var paid=payments.some(function(p){return p.memberId===m.id&&p.weekKey===wk;});
    var fb=document.getElementById('financeBadge');
    if(fb){if(!paid){fb.textContent='!';fb.classList.add('visible');}else fb.classList.remove('visible');}
  }
}

function renderBoard(){
  renderDash();
  var posts=DB.get('board')||[];
  var confirmed=DB.get('boardConfirmed')||{};
  var m=getMember();
  var el=document.getElementById('boardPosts');
  if(!posts.length){el.innerHTML='<div class="empty-s">// Nástěnka je prázdná</div>';return;}
  el.innerHTML=posts.slice().reverse().map(function(p){
    var myConf=confirmed[p.id]&&confirmed[p.id].indexOf(m.id)!==-1;
    var confCount=(confirmed[p.id]||[]).length;
    var needsConfirm=(p.type==='confirm');
    return '<div class="board-post '+p.type+'">'+
      '<div class="bp-header"><div class="bp-title">'+esc(p.title)+'</div>'+
      '<span class="bp-type '+p.type+'">'+{info:'INFO',warning:'VAROVÁNÍ',urgent:'URGENTNÍ',confirm:'POTVRDIT'}[p.type]+'</span></div>'+
      '<div class="bp-body">'+esc(mentionView(p.body))+'</div>'+
      '<div class="bp-footer"><span class="bp-date">'+p.date+' — '+esc(p.author)+'</span>'+
      '<div class="bp-reactions">'+
        (needsConfirm?'<span class="bp-confirm-count">✓ '+confCount+'</span>'+
          '<button class="bp-confirm-btn'+(myConf?' done':'')+'" onclick="confirmPost(\''+p.id+'\')"'+(myConf?' disabled':'')+'>'+
          (myConf?'✓ Přečteno':'✓ Potvrdit přečtení')+'</button>':'')+
      '</div></div></div>';
  }).join('');
}

function confirmPost(postId){
  var m=getMember();if(!m)return;
  var confirmed=DB.get('boardConfirmed')||{};
  if(!confirmed[postId])confirmed[postId]=[];
  if(confirmed[postId].indexOf(m.id)===-1){
    confirmed[postId].push(m.id);
    DB.set('boardConfirmed',confirmed);
    addLog('board','Člen "'+m.displayName+'" potvrdil přečtení příspěvku.');
    renderBoard();toast('Přečtení potvrzeno ✓','success');
  }
}

function switchTaskTab(which,btn){
  document.querySelectorAll('.ttab').forEach(function(b){b.classList.remove('active');});btn.classList.add('active');
  document.getElementById('mTaskActive').classList.toggle('hidden',which!=='active');
  document.getElementById('mTaskArchive').classList.toggle('hidden',which!=='archive');
}
function renderMemberTasks(){
  var m=getMember();
  var tasks=DB.get('tasks')||{};
  var all=tasks[m.id]||[];
  var active=all.filter(function(t){return !t.done;});
  var archived=all.filter(function(t){return t.done;});
  var elA=document.getElementById('mTaskActive');
  var elAr=document.getElementById('mTaskArchive');
  elA.innerHTML=active.length?active.map(function(t,i){
    return '<div class="task-card '+t.priority+'">'+
      '<div class="task-top"><span class="task-name">'+esc(t.title)+'</span><span class="pchip '+t.priority+'">'+PRIO[t.priority]+'</span></div>'+
      '<div class="task-desc">'+esc(t.desc)+'</div>'+
      '<div class="task-meta"><span class="task-date">'+t.date+'</span>'+
      '<div class="task-resolve"><select id="tres-'+i+'"><option value="splneno">Splněno</option><option value="casti">Částečně</option><option value="nesplneno">Nesplněno</option></select>'+
      '<button class="btn-done" onclick="completeTask('+i+')">ARCHIVOVAT</button></div></div></div>';
  }).join(''):'<div class="empty-s">// Žádné aktivní úkoly</div>';
  elAr.innerHTML=archived.length?archived.map(function(t){
    return '<div class="task-card archived">'+
      '<div class="task-top"><span class="task-name">'+esc(t.title)+'</span><span class="pchip '+t.priority+'">'+PRIO[t.priority]+'</span></div>'+
      '<div class="task-desc">'+esc(t.desc)+'</div>'+
      '<div class="task-meta"><span class="task-date">Zadáno: '+t.date+(t.resolvedDate?' | Vyřešeno: '+t.resolvedDate:'')+'</span>'+
      (t.resolution?'<span class="arch-result '+t.resolution+'">'+{splneno:'✓ SPLNĚNO',casti:'~ ČÁSTEČNĚ',nesplneno:'✗ NESPLNĚNO'}[t.resolution]+'</span>':'')+
      '</div></div>';
  }).join(''):'<div class="empty-s">// Archiv je prázdný</div>';
}
function completeTask(idx){
  var m=getMember();var tasks=DB.get('tasks')||{};var all=tasks[m.id]||[];
  var active=all.filter(function(t){return !t.done;});var t=active[idx];if(!t)return;
  var sel=document.getElementById('tres-'+idx);var res=sel?sel.value:'splneno';
  var ri=all.indexOf(t);all[ri].done=true;all[ri].resolution=res;all[ri].resolvedDate=nowStr();
  DB.set('tasks',tasks);
  addLog('task','Člen "'+m.displayName+'" archivoval úkol "'+t.title+'" — '+res+'.');
  toast('Úkol archivován','success');renderMemberTasks();updateBadges();
}

function renderMemberMessages(){
  var m=getMember();var msgs=DB.get('messages')||{};var myMsgs=msgs[m.id]||[];
  var el=document.getElementById('mMsgList');
  if(!myMsgs.length){el.innerHTML='<div class="empty-s">// Žádné zprávy</div>';return;}
  el.innerHTML=myMsgs.slice().reverse().map(function(msg){
    return '<div class="msg-card"><div class="msg-subject">'+esc(msg.subject)+'</div><div class="msg-body">'+esc(msg.body)+'</div><div class="msg-from">// OD: VEDENÍ'+(msg.from?' — '+esc(msg.from):'')+' — '+msg.date+'</div></div>';
  }).join('');
}

var mWhCat='all';
function mWhFilter(cat,btn){
  mWhCat=cat;document.querySelectorAll('#mt-warehouse .wf').forEach(function(b){b.classList.remove('active');});btn.classList.add('active');renderMemberWarehouse();
}
var mWhQ='',mWhSort='default',aWhQ='',aWhSort='default';
function whView(items,cat,q,sort){
  var out=items.filter(function(i){return cat==='all'||i.cat===cat;});
  q=(q||'').trim().toLowerCase();
  if(q)out=out.filter(function(i){return (i.name||'').toLowerCase().indexOf(q)!==-1||(i.note||'').toLowerCase().indexOf(q)!==-1;});
  var low=function(i){return i.qty===0?0:(i.min>0&&i.qty<=i.min?1:2);};
  if(sort==='name')out.sort(function(x,y){return x.name.localeCompare(y.name,'cs');});
  else if(sort==='qtyAsc')out.sort(function(x,y){return x.qty-y.qty;});
  else if(sort==='qtyDesc')out.sort(function(x,y){return y.qty-x.qty;});
  else if(sort==='low')out.sort(function(x,y){return low(x)-low(y)||x.qty-y.qty;});
  return out;
}
function whSearch(scope,v){if(scope==='m'){mWhQ=v;renderMemberWarehouse();}else{aWhQ=v;renderAdminWarehouse();}}
function whSort(scope,v){if(scope==='m'){mWhSort=v;renderMemberWarehouse();}else{aWhSort=v;renderAdminWarehouse();}}
// ── Sklad: výběr jména ze seznamu členů (výchozí = přihlášený člen) ──
function whNameOpts(){
  var cur=currentMemberId;
  return (DB.get('members')||[]).filter(function(m){return !m.hidden||m.id===cur;})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');})
    .map(function(m){return '<option value="'+esc(m.displayName)+'"'+(m.id===cur?' selected':'')+'>'+esc(m.displayName)+'</option>';}).join('');
}
function whFillDepName(){
  var s=document.getElementById('depName');if(!s||s.tagName!=='SELECT')return;
  var keep=s.value;s.innerHTML=whNameOpts();
  if(keep&&Array.prototype.some.call(s.options,function(o){return o.value===keep;}))s.value=keep;
}
function whResetName(el){
  if(!el)return;
  if(el.tagName==='SELECT'){var m=getMember();if(m)el.value=m.displayName;}
  else el.value='';
}
function renderMemberWarehouse(){
  syncCats();
  whFillDepName();
  var items=DB.get('warehouse')||[];
  var filtered=whView(items,mWhCat,mWhQ,mWhSort);
  var el=document.getElementById('mWhGrid');
  if(!filtered.length){el.innerHTML='<div class="empty-s" style="grid-column:1/-1">// Žádné položky</div>';return;}
  el.innerHTML=filtered.map(function(item){
    var qc=item.qty===0?'empty':(item.min>0&&item.qty<=item.min?'low':'');
    var imgH=item.img?'<div class="wh-img"><img src="'+esc(imgSrc(item.img))+'" onerror="this.parentElement.innerHTML=\'<span class=wh-icon>?</span>\'"/></div>':'<div class="wh-img"><span class="wh-icon">?</span></div>';
    return '<div class="wh-item'+(item.qty===0?' wh-empty':(item.min>0&&item.qty<=item.min?' wh-low':''))+'">'+imgH+
      '<div class="wh-cat">'+(CAT[item.cat]||item.cat)+'</div>'+
      '<div class="wh-name">'+esc(item.name)+'</div>'+
      (item.note?'<div class="wh-note-text">'+esc(item.note)+'</div>':'')+
      '<div class="wh-qty-row"><span class="wh-qty '+qc+'">'+item.qty+'</span><span class="wh-unit"> KS</span></div>'+
            (item.min>0&&item.qty>0&&item.qty<=item.min?'<div class="wh-alert">NÍZKÁ ZÁSOBA</div>':'')+
      '<div class="wh-pickup"><select class="wh-ev-input" id="pn-'+item.id+'">'+whNameOpts()+'</select>'+
      '<div class="wh-pickup-row"><input class="wh-ev-input small" type="number" value="1" min="1" max="'+item.qty+'" id="pa-'+item.id+'"/>'+
      '<button class="btn-pickup'+(item.qty===0?' btn-pickup-disabled':'')+'" onclick="pickupItem(\''+item.id+'\')"'+(item.qty===0?' disabled':'')+'>⬇ VYZVEDL</button>'+
      '</div><label class="ping-chk small"><input type="checkbox" id="pk-'+item.id+'"/><span>🔔 Označit Member</span></label></div></div>';
  }).join('');
}

// Upozornění do Discordu při poklesu pod limit (jen při přechodu dolů, ne při každém výdeji)
function stockAlert(item,before){
  if(!item||item.qty>=before)return;
  if(item.cat==='drugs')return; // drogy se do Discordu nehlásí
  var min=item.keep===false?0:Math.max(1,item.min||0);
  if(item.qty===0&&before>0){
    addLog('wh','Došla zásoba: '+item.name+' (0 ks) — je potřeba doplnit.',{img:item.img,pingCat:item.cat,plain:true,icon:'🚨'});
  }else if(min>0&&item.qty<=min&&before>min){
    addLog('wh','Nízká zásoba: '+item.name+' ('+item.qty+' ks, limit '+min+') — je potřeba doplnit.',{img:item.img,pingCat:item.cat,plain:true,icon:'⚠️'});
  }
}
function setItemMin(id){
  var items=DB.get('warehouse')||[];var item=items.find(function(i){return i.id===id;});if(!item)return;
  var v=prompt('Limit nízké zásoby pro "'+item.name+'" (0 = bez upozornění):',item.min||0);
  if(v===null)return;
  item.min=Math.max(1,parseInt(v)||1);DB.set('warehouse',items);
  toast('Limit nastaven na '+item.min,'success');renderAdminWarehouse();renderMemberWarehouse();
}
function pickupItem(itemId){
  var m=getMember();
  var nameEl=document.getElementById('pn-'+itemId);var amtEl=document.getElementById('pa-'+itemId);
  var jmeno=nameEl?nameEl.value.trim():'';var amt=parseInt(amtEl?amtEl.value:1)||1;
  if(!jmeno){nameEl.style.borderColor='var(--red)';nameEl.placeholder='Zadejte jméno!';setTimeout(function(){nameEl.style.borderColor='';nameEl.placeholder='Vaše jméno...';},2000);return;}
  var items=DB.get('warehouse')||[];var item=items.find(function(i){return i.id===itemId;});
  if(!item)return;
  if(amt>item.qty){amtEl.style.borderColor='var(--red)';setTimeout(function(){amtEl.style.borderColor='';},2000);toast('Nedostatek zásoby!','error');return;}
  var before=item.qty;item.qty=Math.max(0,item.qty-amt);DB.set('warehouse',items);
  addLog('ev',whoName(jmeno,m)+' vyzvedl '+amt+'× '+item.name+' ('+before+' → '+item.qty+')',{img:item.img,pingCat:item.cat,plain:true,icon:'📤',extraPing:pingBox('pk-'+itemId)});
  stockAlert(item,before);
  whResetName(nameEl);amtEl.value='1';toast(amt+'x '+item.name+' vydáno ✓','success');renderMemberWarehouse();
}

function populateDepositSelect(){
  whFillDepName();
  var items=DB.get('warehouse')||[];
  var sel=document.getElementById('depItem');
  if(!sel)return;
  sel.innerHTML=items.map(function(i){return '<option value="'+i.id+'">'+esc(i.name)+'</option>';}).join('');
}

function depositItem(){
  var m=getMember();
  var nameEl=document.getElementById('depName');
  var itemSel=document.getElementById('depItem');
  var amtEl=document.getElementById('depAmt');
  var st=document.getElementById('depStatus');
  var jmeno=nameEl?nameEl.value.trim():'';
  var itemId=itemSel?itemSel.value:'';
  var amt=parseInt(amtEl?amtEl.value:1)||1;
  if(!jmeno){nameEl.style.borderColor='var(--red)';nameEl.placeholder='Zadejte jméno!';setTimeout(function(){nameEl.style.borderColor='';nameEl.placeholder='Jméno...';},2000);return;}
  if(!itemId){st.textContent='// VYBERTE ITEM';return;}
  var items=DB.get('warehouse')||[];
  var item=items.find(function(i){return i.id===itemId;});
  if(!item){st.textContent='// ITEM NENALEZEN';return;}
  var before=item.qty;
  item.qty=item.qty+amt;
  DB.set('warehouse',items);
  addLog('wh',whoName(jmeno,m)+' vložil '+amt+'× '+item.name+' ('+before+' → '+item.qty+')',{img:item.img,pingCat:item.cat,plain:true,icon:'📥',extraPing:pingBox('ping-dep')});
  whResetName(nameEl);amtEl.value='1';
  st.textContent='// ✓ VLOŽENO DO SKLADU';
  setTimeout(function(){st.textContent='';},3000);
  toast(amt+'x '+item.name+' vloženo do skladu ✓','success');
  renderMemberWarehouse();
}

var CLOTH_CATS=[
  {key:'masks',  label:'Masky & Vousy'},
  {key:'chains', label:'Šály & Řetízky'},
  {key:'jackets',label:'Bundy & Trička'},
  {key:'under',  label:'Podtrička & Sukně'},
  {key:'vests',  label:'Vesty & Doplňky'},
  {key:'bags',   label:'Batohy & Padáky'},
  {key:'hands',  label:'Ruce & Rukavice'},
  {key:'pants',  label:'Kalhoty'},
  {key:'shoes',  label:'Boty'},
  {key:'decals', label:'Nášivky & Doplňky'}
];

function clothCodeHtml(s){
  if(!s.code)return '';
  return '<div class="cs-code" title="Klikni pro zkopírování" onclick="clothCopyCode(\''+s.id+'\')">'+
    '<div class="cs-code-l">🔑 KÓD OUTFITU <span>KLIKNI = KOPÍROVAT</span></div>'+
    '<div class="cs-code-v">'+esc(s.code)+'</div></div>';
}
function clothCopyCode(id){
  var s=(DB.get('clothing')||[]).find(function(x){return x.id===id;});
  if(!s||!s.code)return;
  var txt=s.code;
  function ok(){toast('Kód outfitu zkopírován ✓','success');}
  function fb(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}t.remove();}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
}
function editClothCode(id){
  var arr=DB.get('clothing')||[],s=arr.find(function(x){return x.id===id;});if(!s)return;
  var v=prompt('Kód outfitu pro set "'+s.name+'" (prázdné = smazat kód):',s.code||'');
  if(v===null)return;
  s.code=v.trim();DB.set('clothing',arr);
  toast(s.code?'Kód uložen':'Kód smazán','success');
  renderAdminClothing();renderClothing();
}

function renderClothing(){
  var sets=DB.get('clothing')||[];
  var el=document.getElementById('clothSets');
  if(!el)return;
  if(!sets.length){
    el.innerHTML='<div class="empty-s" style="margin:2rem">// Vedení zatím nepřidalo žádné sety oblečení</div>';
    return;
  }
  var cols=sets.map(function(s){
    var src=s.imgIsUrl?s.img:imgSrc(s.img);
    var imgH=s.img
    ? '<div class="cs-img-wrap"><img src="'+esc(src)+'" class="cs-img" onerror="this.style.display=\'none\'"></div>'
    : '<div class="cs-img-wrap cs-img-ph">👕</div>';
    var rows=CLOTH_CATS.map(function(c){
      var m=s[c.key+'_m']!==undefined?s[c.key+'_m']:0;
      var d=s[c.key+'_d']!==undefined?s[c.key+'_d']:0;
      return '<tr><td class="cs-cat">'+esc(c.label)+'</td>'+
        '<td class="cs-label">Model</td><td class="cs-val">'+m+'</td>'+
        '<td class="cs-label">Design</td><td class="cs-val">'+d+'</td></tr>';
    }).join('');
    return '<div class="cloth-set-col">'+
      '<div class="cs-title">'+esc(s.name)+'</div>'+
      imgH+
      (s.desc?'<div class="cs-desc">'+esc(s.desc)+'</div>':'')+
      clothCodeHtml(s)+
      '<table class="cs-table">'+rows+'</table>'+
    '</div>';
  }).join('');
  el.innerHTML='<div class="cloth-sets-grid">'+cols+'</div>';
}

function filterCloth(cat,btn){
  document.querySelectorAll('#mt-clothing .wf').forEach(function(b){b.classList.remove('active');});
  if(btn)btn.classList.add('active');
  renderClothing();
}

function previewClothImg(){
  var el=document.getElementById('cl-img-preview');if(!el)return;
  var url=document.getElementById('cl-img-url'),file=document.getElementById('cl-img');
  var val=((url&&url.value.trim())||(file&&file.value.trim())||'');
  var src=imgSrc(val);
  el.innerHTML=src?'<img src="'+esc(src)+'" style="max-height:110px;object-fit:contain;filter:drop-shadow(0 0 6px rgba(196,154,20,.3));" onerror="this.parentElement.innerHTML=\'<span style=color:var(--red)>nenalezeno</span>\'"/>':'—';
}

function toggleAddCloth(){
  document.getElementById('addClothPanel').classList.toggle('hidden');
}

function addCloth(){
  var name=document.getElementById('cl-name').value.trim();
  var desc=document.getElementById('cl-desc').value.trim();
  var imgFile=document.getElementById('cl-img')?document.getElementById('cl-img').value.trim():'';
  var imgUrl=document.getElementById('cl-img-url')?document.getElementById('cl-img-url').value.trim():'';
  var img=imgUrl||imgFile;
  var imgIsUrl=!!imgUrl;
  var st=document.getElementById('addClothStatus');
  if(!name){st.textContent='// ZADEJTE NÁZEV SETU';return;}
  var cats=['masks','chains','jackets','under','vests','bags','hands','pants','shoes','decals'];
  var codeEl=document.getElementById('cl-code');
  var setData={id:uid(),name:name,desc:desc,img:img,imgIsUrl:imgIsUrl,code:codeEl?codeEl.value.trim():''};
  cats.forEach(function(c){
    var mi=document.getElementById('cl-'+c+'-m');
    var di=document.getElementById('cl-'+c+'-d');
    setData[c+'_m']=mi?parseInt(mi.value)||0:0;
    setData[c+'_d']=di?parseInt(di.value)||0:0;
  });
  var items=DB.get('clothing')||[];
  items.push(setData);
  DB.set('clothing',items);
  addLog('cloth','Admin přidal outfit set: "'+name+'".',{extraPing:pingBox('ping-cloth'),embed:rich(C_PINK,'👕 NOVÝ OUTFIT SET','**'+name+'**'+(desc?'\n'+desc:''),setData.code?[['🔑 Kód outfitu','`'+setData.code+'`',false]]:[],{img:img,big:true,by:(getMember()?getMember().displayName:'Admin')})});  st.textContent='// SET PŘIDÁN';
  setTimeout(function(){st.textContent='';},3000);
  document.getElementById('cl-name').value='';
  document.getElementById('cl-desc').value='';
  if(document.getElementById('cl-img'))document.getElementById('cl-img').value='';
  if(document.getElementById('cl-img-url'))document.getElementById('cl-img-url').value='';if(codeEl)codeEl.value='';
  if(document.getElementById('cl-img-preview'))document.getElementById('cl-img-preview').innerHTML='—';
  cats.forEach(function(c){
    var mi=document.getElementById('cl-'+c+'-m');var di=document.getElementById('cl-'+c+'-d');
    if(mi)mi.value='0';if(di)di.value='0';
  });
  toast(name+' přidán','success');
  renderAdminClothing();
  renderClothing();
}

function switchAClothTab(cat,btn){
  document.querySelectorAll('#at-clothing .ctab').forEach(function(b){b.classList.remove('active');});
  if(btn)btn.classList.add('active');
  renderAdminClothing();
}

function renderAdminClothing(){
  var sets=DB.get('clothing')||[];
  var el=document.getElementById('aClothCols');
  if(!el)return;
  if(!sets.length){
    el.innerHTML='<div class="empty-s">// Žádné sety oblečení — přidejte první set</div>';
    return;
  }
  var cols=sets.map(function(s){
    var src=s.imgIsUrl?s.img:imgSrc(s.img);
    var imgH=s.img
      ? '<div class="cs-img-wrap"><img src="'+esc(src)+'" class="cs-img" onerror="this.style.display=\'none\'"/></div>'
      : '<div class="cs-img-wrap cs-img-ph">👕</div>';
    var rows=CLOTH_CATS.map(function(c){
      var m=s[c.key+'_m']!==undefined?s[c.key+'_m']:0;
      var d=s[c.key+'_d']!==undefined?s[c.key+'_d']:0;
      return '<tr><td class="cs-cat">'+esc(c.label)+'</td>'+
        '<td class="cs-label">Model</td><td class="cs-val">'+m+'</td>'+
        '<td class="cs-label">Design</td><td class="cs-val">'+d+'</td></tr>';
    }).join('');
    return '<div class="cloth-set-col">'+
      '<div class="cs-title">'+esc(s.name)+'</div>'+
      imgH+
      (s.desc?'<div class="cs-desc">'+esc(s.desc)+'</div>':'')+
      clothCodeHtml(s)+
      '<table class="cs-table">'+rows+'</table>'+
      '<button class="cloth-del-btn" style="margin-top:.5rem;width:100%;border-color:var(--acc-dim);color:var(--acc)" onclick="editClothCode(\''+s.id+'\')">🔑 '+(s.code?'ZMĚNIT KÓD':'PŘIDAT KÓD')+'</button>'+
      '<button class="cloth-del-btn" style="margin-top:.5rem;width:100%;" onclick="delCloth(\''+s.id+'\')">✕ SMAZAT SET</button>'+
    '</div>';
  }).join('');
  el.innerHTML='<div class="cloth-sets-grid">'+cols+'</div>';
}

function delCloth(id){
  if(!confirm('Smazat set oblečení?'))return;
  DB.set('clothing',(DB.get('clothing')||[]).filter(function(i){return i.id!==id;}));
  renderAdminClothing();
  renderClothing();
  toast('Set smazán','info');
}

function toggleAddExpense(){document.getElementById('addExpensePanel').classList.toggle('hidden');}
function addExpense(){
  var name=document.getElementById('exp-name').value.trim();
  var amount=parseInt(document.getElementById('exp-amount').value)||0;
  var type=document.getElementById('exp-type').value;
  var note=document.getElementById('exp-note').value.trim();
  var optEl=document.getElementById('exp-optional');
  var optional=!!(optEl&&optEl.checked);
  var st=document.getElementById('expStatus');
  if(!name||!amount){st.textContent='// VYPLŇTE POLE';return;}
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  fin.expenses.push({id:uid(),name:name,amount:amount,type:type,note:note,optional:optional});
  DB.set('finance',fin);
  addLog('fin','Admin přidal '+(optional?'nepovinnou ':'')+'výdajovou položku: "'+name+'" $'+amount+'.',{extraPing:pingBox('ping-exp'),embed:rich(C_YELLOW,'🧾 NOVÁ VÝDAJOVÁ POLOŽKA','**'+name+'**',[['💵 Částka',money(amount)],['Druh',optional?'Nepovinná':'Povinná']],{by:(getMember()?getMember().displayName:'Admin')})});
  st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},3000);
  ['exp-name','exp-note'].forEach(function(i){document.getElementById(i).value='';});document.getElementById('exp-amount').value='';
  if(optEl)optEl.checked=false;
  toast('Položka přidána','success');renderAdminFinance();
}
function delExpense(id){
  if(!confirm('Smazat položku?'))return;
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  fin.expenses=fin.expenses.filter(function(e){return e.id!==id;});DB.set('finance',fin);
  renderAdminFinance();
}
function renderAdminFinance(){
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var fs=DB.get('finsettings')||{weeklyFee:5000};
  var members=(DB.get('members')||[]).filter(function(x){return !x.hidden;});
  var wk=getWeekKey();
  var incomes=DB.get('incomes')||[];
  var confirmedIncome=incomes.filter(function(i){return i.status==='confirmed';}).reduce(function(s,i){return s+i.amount;},0);
  var total=fin.payments.reduce(function(s,p){return s+p.amount;},0)+confirmedIncome;
  var totalExp=fin.expenses.reduce(function(s,e){return s+e.amount;},0);
  var el=document.getElementById('financeAdminPanel');
  var summary='<div class="fa-summary">'+
    '<div class="fa-card"><div class="fa-card-title">CELKEM PŘIJATO</div><div class="fa-card-val acc">$'+total+'</div></div>'+
    '<div class="fa-card"><div class="fa-card-title">CELKEM VÝDAJE</div><div class="fa-card-val red">$'+totalExp+'</div></div>'+
    '<div class="fa-card"><div class="fa-card-title">BILANCE</div><div class="fa-card-val '+(total-totalExp>=0?'green':'red')+'">$'+(total-totalExp)+'</div></div>'+
  '</div>';
  var expenses='<div class="fa-expenses"><div class="fa-exp-title">// VÝDAJOVÉ POLOŽKY</div>'+
    (fin.expenses.length?fin.expenses.map(function(e){
      return '<div class="fa-exp-item"><span class="fa-exp-name">'+esc(e.name)+(e.note?' — <em>'+esc(e.note)+'</em>':'')+(e.optional?' <span style="font-family:Share Tech Mono,monospace;font-size:.6rem;color:var(--acc);">[NEPOVINNÁ]</span>':'')+'</span>'+
        '<div style="display:flex;gap:.5rem;align-items:center;"><span class="fa-exp-amt">$'+e.amount+' '+(e.type==='weekly'?'/ týden':'jednorázově')+'</span>'+
        '<button class="btn-micro del" onclick="delExpense(\''+e.id+'\')">✕</button></div></div>';
    }).join(''):'<div class="empty-s">// Žádné položky</div>')+
  '</div>';
  var payments='<div class="fa-member-payments"><div class="fa-exp-title">// TÝDENNÍ PŘÍSPĚVEK — '+wk+'</div>'+
    members.map(function(m){
      var paid=fin.payments.some(function(p){return p.memberId===m.id&&p.weekKey===wk&&(p.expenseId==='weekly'||!p.expenseId);});
      return '<div class="fa-pay-row '+(paid?'paid':'unpaid')+'">'+
        '<span class="fa-pay-name">'+esc(m.displayName)+'</span>'+
        '<div style="display:flex;gap:.5rem;align-items:center;">'+
          '<span class="fa-pay-status '+(paid?'paid':'unpaid')+'">'+(paid?'✓ ZAPLACENO':'✗ NEZAPLACENO')+'</span>'+
          (!paid?'<button class="btn-record-pay" onclick="recordPayment(\''+m.id+'\')">EVIDOVAT</button>':'')+
        '</div></div>';
    }).join('')+
  '</div>';
  var optionals=fin.expenses.filter(function(e){return e.optional;});
  var optSections=optionals.map(function(e){
    return '<div class="fa-member-payments" style="margin-top:1rem;"><div class="fa-exp-title">// NEPOVINNÁ: '+esc(e.name)+' — $'+e.amount+'</div>'+
      members.map(function(m){
        var paid=fin.payments.some(function(p){return p.memberId===m.id&&p.expenseId===e.id&&p.weekKey===wk;});
        return '<div class="fa-pay-row '+(paid?'paid':'unpaid')+'">'+
          '<span class="fa-pay-name">'+esc(m.displayName)+'</span>'+
          '<div style="display:flex;gap:.5rem;align-items:center;">'+
            '<span class="fa-pay-status '+(paid?'paid':'unpaid')+'">'+(paid?'✓ ZAPLATIL':'— NEZAPLATIL')+'</span>'+
            (!paid?'<button class="btn-record-pay" onclick="recordOptionalPayment2(\''+m.id+'\',\''+e.id+'\')">EVIDOVAT</button>':'')+
          '</div></div>';
      }).join('')+
    '</div>';
  }).join('');
  var hist='<div class="fa-member-payments"><div class="fa-exp-title">// HISTORIE PLATEB (lze smazat)</div>'+
    (fin.payments.length?fin.payments.slice().reverse().map(function(p){
      return '<div class="fa-pay-row paid"><span class="fa-pay-name">'+esc(p.memberName)+' — '+esc(p.note||'Platba')+'</span>'+
        '<div style="display:flex;gap:.6rem;align-items:center;"><span class="fa-exp-amt">$'+p.amount+' · '+esc(p.date||'')+' ('+esc(p.weekKey||'')+')</span>'+
        '<button class="btn-micro del" onclick="delPayment(\''+p.id+'\')">✕</button></div></div>';
    }).join(''):'<div class="empty-s">// Žádné platby</div>')+'</div>';
  var incHist='<div class="fa-member-payments"><div class="fa-exp-title">// POTVRZENÉ PŘÍJMY DO KASY (lze smazat)</div>'+
    (incomes.filter(function(i){return i.status==='confirmed';}).length?incomes.filter(function(i){return i.status==='confirmed';}).slice().reverse().map(function(i){
      return '<div class="fa-pay-row paid"><span class="fa-pay-name">'+esc(i.memberName)+' — '+esc(i.source)+(i.note?' ('+esc(i.note)+')':'')+'</span>'+
        '<div style="display:flex;gap:.6rem;align-items:center;"><span class="fa-exp-amt">$'+i.amount+' · '+esc(i.date||'')+'</span>'+
        '<button class="btn-micro del" onclick="delIncome(\''+i.id+'\')">✕</button></div></div>';
    }).join(''):'<div class="empty-s">// Žádné příjmy</div>')+'</div>';
  el.innerHTML=summary+expenses+payments+optSections+hist+incHist;
}
function delPayment(id){
  if(!confirm('Smazat záznam platby?'))return;
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var p=fin.payments.find(function(x){return x.id===id;});
  fin.payments=fin.payments.filter(function(x){return x.id!==id;});
  DB.set('finance',fin);
  toast('Platba smazána','info');renderAdminFinance();
}
function recordPayment(memberId,memberName){
  var fs=DB.get('finsettings')||{weeklyFee:5000};
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var wk=getWeekKey();
  fin.payments.push({id:uid(),memberId:memberId,memberName:memberName,weekKey:wk,amount:fs.weeklyFee,date:nowStr(),note:'Týdenní příspěvek',expenseId:'weekly'});
  DB.set('finance',fin);
  addLog('fin','Admin evidoval platbu od "'+memberName+'" — $'+fs.weeklyFee+' ('+wk+').',{embed:rich(C_GREEN,'💰 PLATBA EVIDOVÁNA',null,[['👤 Člen',memberName],['💵 Částka',money(fs.weeklyFee)],['📅 Týden',wk],['🧾 Za','Týdenní příspěvek',false]],{by:(getMember()?getMember().displayName:'Admin')})});
  toast('Platba evidována','success');renderAdminFinance();
}
function recordOptionalPayment(memberId,memberName,expenseId,expenseName,amount){
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var wk=getWeekKey();
  var already=fin.payments.some(function(p){return p.memberId===memberId&&p.expenseId===expenseId&&p.weekKey===wk;});
  if(already){toast('Platba již evidována','info');return;}
  fin.payments.push({id:uid(),memberId:memberId,memberName:memberName,weekKey:wk,amount:amount,date:nowStr(),note:expenseName,expenseId:expenseId});
  DB.set('finance',fin);
  addLog('fin','Admin evidoval platbu od "'+memberName+'" za "'+expenseName+'" — $'+amount+' ('+wk+').',{embed:rich(C_GREEN,'💰 PLATBA EVIDOVÁNA',null,[['👤 Člen',memberName],['💵 Částka',money(amount)],['📅 Týden',wk],['🧾 Za',expenseName,false]],{by:(getMember()?getMember().displayName:'Admin')})});
  toast('Platba evidována','success');renderAdminFinance();
}

function renderMyFinance(){
  var m=getMember();if(!m)return;
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var fs=DB.get('finsettings')||{weeklyFee:5000};
  var wk=getWeekKey();
  var el=document.getElementById('myFinance');if(!el)return;
  var html='';
  if(fs.weeklyFee>0&&!m.hidden){
    var weeklyPaid=fin.payments.some(function(p){return p.memberId===m.id&&p.weekKey===wk&&(p.expenseId==='weekly'||(!p.expenseId&&!p.note)||p.note==='Týdenní příspěvek');});
    html+='<div class="fa-expenses" style="margin-bottom:1rem;">'+
      '<div class="fa-exp-title">// TÝDENNÍ PŘÍSPĚVEK — '+wk+'</div>'+
      '<div class="fa-pay-row '+(weeklyPaid?'paid':'unpaid')+'" style="border-radius:4px;margin-top:.3rem;">'+
        '<span class="fa-pay-name">Povinný týdenní příspěvek</span>'+
        '<div style="display:flex;gap:.6rem;align-items:center;">'+
          '<span style="font-family:Share Tech Mono,monospace;font-size:.75rem;color:var(--muted);">$'+fs.weeklyFee+'</span>'+
          '<span class="fa-pay-status '+(weeklyPaid?'paid':'unpaid')+'">'+(weeklyPaid?'✓ ZAPLACENO':'✗ NEZAPLACENO')+'</span>'+
          (!weeklyPaid?'<button class="btn-record-pay" onclick="memberPayWeekly()">ZAPLATIL JSEM</button>':'')+
        '</div>'+
      '</div></div>';
  }
  var optionals=fin.expenses.filter(function(e){return e.optional===true||e.optional===1;});
  if(optionals.length){
    html+='<div class="fa-expenses"><div class="fa-exp-title">// NEPOVINNÉ PŘÍSPĚVKY</div>';
    optionals.forEach(function(e){
      var paid=fin.payments.some(function(p){return p.memberId===m.id&&p.expenseId===e.id;});
      html+='<div class="fa-pay-row '+(paid?'paid':'unpaid')+'" style="border-radius:4px;margin-top:.3rem;">'+
        '<div>'+
          '<span class="fa-pay-name">'+esc(e.name)+'</span>'+
          (e.note?'<div style="font-size:.65rem;color:var(--muted);font-family:Share Tech Mono,monospace;margin-top:.15rem;">'+esc(e.note)+'</div>':'')+
          '<div style="font-size:.65rem;color:var(--muted);font-family:Share Tech Mono,monospace;margin-top:.1rem;">$'+e.amount+' / '+(e.type==='weekly'?'týden':'jednorázově')+'</div>'+
        '</div>'+
        '<div style="display:flex;gap:.6rem;align-items:center;">'+
          '<span class="fa-pay-status '+(paid?'paid':'unpaid')+'">'+(paid?'✓ ZAPLACENO':'✗ NEZAPLACENO')+'</span>'+
          (!paid?'<button class="btn-record-pay" onclick="memberPayOptional(\''+e.id+'\')">ZAPLATIL JSEM</button>':'')+
        '</div>'+
      '</div>';
    });
    html+='</div>';
  }
  if(!html)html='<div class="empty-s">// Žádné aktivní příspěvky</div>';
  el.innerHTML=html;
}

function memberPayWeekly(){
  var m=getMember();if(!m)return;
  var fs=DB.get('finsettings')||{weeklyFee:5000};
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var wk=getWeekKey();
  var already=fin.payments.some(function(p){return p.memberId===m.id&&p.weekKey===wk&&p.expenseId==='weekly';});
  if(already){toast('Příspěvek již evidován','info');return;}
  fin.payments.push({id:uid(),memberId:m.id,memberName:m.displayName,weekKey:wk,amount:fs.weeklyFee,date:nowStr(),note:'Týdenní příspěvek',expenseId:'weekly'});
  DB.set('finance',fin);
  addLog('fin','Člen "'+m.displayName+'" evidoval týdenní příspěvek $'+fs.weeklyFee+' ('+wk+').',{embed:rich(C_GREEN,'💰 TÝDENNÍ PŘÍSPĚVEK',null,[['👤 Člen',m.displayName],['💵 Částka',money(fs.weeklyFee)],['📅 Týden',wk]],{by:m.displayName})});
  toast('Platba evidována ✓','success');renderMyFinance();updateBadges();
}

function memberPayOptional(expenseId){
  var m=getMember();if(!m)return;
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var exp=fin.expenses.find(function(e){return e.id===expenseId;});
  if(!exp)return;
  var wk=getWeekKey();
  var already=fin.payments.some(function(p){return p.memberId===m.id&&p.expenseId===expenseId&&p.weekKey===wk;});
  if(already){toast('Platba již evidována','info');return;}
  fin.payments.push({id:uid(),memberId:m.id,memberName:m.displayName,weekKey:wk,amount:exp.amount,date:nowStr(),note:exp.name,expenseId:expenseId});
  DB.set('finance',fin);
  addLog('fin','Člen "'+m.displayName+'" přispěl na "'+exp.name+'" — $'+exp.amount+' ('+wk+').',{embed:rich(C_GREEN,'💰 PŘÍSPĚVEK NA VÝDAJ',null,[['👤 Člen',m.displayName],['💵 Částka',money(exp.amount)],['📅 Týden',wk],['🧾 Na',exp.name,false]],{by:m.displayName})});
  toast('Platba evidována ✓','success');renderMyFinance();
}

function renderAdminExcuses(){
  var excuses=DB.get('excuses')||[];
  var el=document.getElementById('allExcuses');
  if(!excuses.length){el.innerHTML='<div class="empty-s">// Žádné omluvenky</div>';return;}
  el.innerHTML=excuses.slice().reverse().map(function(e){
    return '<div class="excuse-card excuse-'+e.status+'">'+
      '<div class="excuse-head"><span class="excuse-member">'+esc(e.memberName)+' — '+esc(e.event)+'</span>'+
      '<span class="excuse-chip '+e.status+'">'+(e.status==='pending'?'ČEKÁ':e.status==='accepted'?'NA VĚDOMÍ':'ZAMÍTNUTO')+'</span></div>'+
      '<div style="text-align:right"><button class="btn-micro del" onclick="delExcuse(\''+e.id+'\')">✕ SMAZAT</button></div>'+'<div class="excuse-detail">Datum: <strong>'+esc(e.date)+'</strong> — '+esc(e.reason)+'</div>'+
      (e.note?'<div class="excuse-detail" style="color:var(--muted)">'+esc(e.note)+'</div>':'')+
      '<div class="excuse-date-info">Odesláno: '+e.submitted+'</div>'+
      (e.status==='pending'?'<div class="excuse-actions"><button class="btn-acc small" onclick="resolveExcuse(\''+e.id+'\',\'accepted\')">BERU NA VĚDOMÍ</button><button class="btn-danger" onclick="resolveExcuse(\''+e.id+'\',\'denied\')">ZAMÍTNOUT</button></div>':'')+
    '</div>';
  }).join('');
}
function resolveExcuse(id,decision){
  var excuses=DB.get('excuses')||[];var e=excuses.find(function(x){return x.id===id;});
  if(!e)return;e.status=decision;DB.set('excuses',excuses);
  var ok=decision==='accepted';
  var dm=getMember();var who=dm?dm.displayName:'Admin';
  var dp=String(e.date||'').split('-');var dstr=dp.length===3?dp[2]+'. '+dp[1]+'. '+dp[0]:(e.date||'—');
  var embed={
    title:ok?'✅ OMLUVENKA — BERE SE NA VĚDOMÍ':'❌ OMLUVENKA ZAMÍTNUTA',
    description:'**'+e.memberName+'** — '+e.event,
    color:ok?0x2ecc71:0xe74c3c,
    fields:[
      {name:'👤 Člen',value:e.memberName,inline:true},
      {name:'📅 Datum',value:dstr,inline:true},
      {name:'⏳ Délka',value:e.length||'neuvedena',inline:true},
      {name:'📝 Důvod',value:e.reason||'—',inline:false}
    ],
    footer:{text:(ok?'Vzal na vědomí: ':'Zamítl: ')+who+' • '+nowStr()}
  };
  addLog('excuse',who+' '+(ok?'bere na vědomí':'zamítl')+' omluvenku od '+e.memberName+'.',{hook:'excuse_dec',private:true,embed:embed});
  toast('Omluvenka '+(decision==='accepted'?'vzata na vědomí':'zamítnuta'),'success');renderAdminExcuses();
}

function renderAdminReports(){
  var reports=DB.get('reports')||[];
  var el=document.getElementById('aReports');
  if(!reports.length){el.innerHTML='<div class="empty-s">// Žádná hlášení</div>';return;}
  el.innerHTML=reports.slice().reverse().map(function(r){
    return '<div class="rep-card"><div class="rep-from">// OD: '+esc(r.memberName)+' — '+r.date+'<button class="btn-micro del" style="float:right" onclick="delReport(\''+r.id+'\')">✕</button></div><div class="rep-body">'+esc(r.body)+'</div></div>';
  }).join('');
}

function radioCardsHtml(f,withVedeni){
  var rows=[
    {label:'PRIMÁRNÍ',val:f.primary,color:'var(--acc)'},
    {label:'SEKUNDÁRNÍ',val:f.secondary,color:'#38bdd8'},
    {label:'AKCE',val:f.action,color:'var(--green)'}
  ];
  if(withVedeni)rows.push({label:'VEDENÍ',val:f.vedeni,color:'var(--red)'});
  return '<div class="radio-grid">'+rows.map(function(r){
    return '<div class="radio-card"><div class="radio-label">'+r.label+'</div>'+
      '<div class="radio-freq" style="color:'+r.color+';">'+(r.val||'—')+'</div></div>';
  }).join('')+'</div>';
}
function renderAdminRadio(){
  var radios=DB.get('radios')||{primary:'',secondary:'',action:'',vedeni:''};
  var cfg=DB.get('radioauto2')||{};
  document.getElementById('rPrimary').value=radios.primary||'';
  document.getElementById('rSecondary').value=radios.secondary||'';
  document.getElementById('rAction').value=radios.action||'';
  document.getElementById('rVedeni').value=radios.vedeni||'';
  var rb=document.getElementById('rRegenBtn');if(rb)rb.style.display=canRegenRadios()?'':'none';
  var a=document.getElementById('rAuto');if(a)a.checked=!!cfg.on;
  var cur=currentRadios();
  var rc=document.getElementById('rCurrent');
  if(rc)rc.innerHTML='<div class="fa-exp-title">// AKTUÁLNĚ PLATÍ '+(cfg.on?'(AUTOMATICKY — slot '+radioSlotLabel(radioSlot())+')':'(RUČNĚ NASTAVENO)')+'</div>'+radioCardsHtml(cur,true);
  renderRadioTimes();
  var info=document.getElementById('rAutoInfo');
  if(info)info.textContent=cfg.on?'// AUTO je zapnuté pole níže se nepoužívají, platí frekvence z přehledu nahoře.':'';
}
function saveRadios(){
  var radios={
    primary:document.getElementById('rPrimary').value.trim(),
    secondary:document.getElementById('rSecondary').value.trim(),
    action:document.getElementById('rAction').value.trim(),
    vedeni:document.getElementById('rVedeni').value.trim()
  };
  DB.set('radios',radios);
  var cfg=DB.get('radioauto2')||{};
  if(!cfg.salt)cfg.salt=uid()+uid();
  var was=!!cfg.on;
  cfg.on=!!document.getElementById('rAuto').checked;
  if(cfg.on&&!was)cfg.lastSlot='';
  DB.set('radioauto2',cfg);
  var mm=getMember();var who=mm?mm.displayName:'Admin';
  addLog('radio','Admin aktualizoval frekvence vysílaček'+(cfg.on?' (automatická změna zapnuta: '+radioTimesText()+').':'.'),{embed:
    cfg.on?{title:'📻 Automatická změna frekvencí zapnuta',description:'Frekvence se budou měnit každý den v **'+radioTimesText()+'**.\nNastavil: **'+who+'**',color:0xc49a14,footer:{text:'Vysílačka'},timestamp:new Date().toISOString()}
          :radioEmbed('📻 Frekvence upraveny','Nové frekvence nastavil **'+who+'**.',radios)});
  setText('radioSaveStatus','// ULOŽENO');setTimeout(function(){setText('radioSaveStatus','');},2000);
  toast('Frekvence uloženy','success');
  renderAdminRadio();
  if(cfg.on)radioTick();
}

function rn(v){return String(v==null?'':v).split(/[.,]/)[0].replace(/\D/g,'');}
function radioEmbed(title,desc,f){
  return {
    title:title,description:desc,color:0xc49a14,
    fields:[
      {name:'🟡 Primární',value:'`'+rn(f.primary)+'`',inline:true},
      {name:'🔵 Sekundární',value:'`'+rn(f.secondary)+'`',inline:true},
      {name:'🟢 Akce',value:'`'+rn(f.action)+'`',inline:true}
    ],
    footer:{text:'Vysílačka'},timestamp:new Date().toISOString()
  };
}

function genNewRadios(){
  var cfg=DB.get('radioauto2')||{};
  var f;
  if(cfg.on){
    cfg.salt=uid()+uid();cfg.lastSlot=radioSlot();
    DB.set('radioauto2',cfg);
    f=autoRadios(cfg,cfg.lastSlot);
  }else{
    var used={},out=[];
    while(out.length<4){var n=String(100+Math.floor(Math.random()*9900));if(!used[n]){used[n]=1;out.push(n);}}
    f={primary:out[0],secondary:out[1],action:out[2],vedeni:out[3]};
    DB.set('radios',f);
  }
  return f;
}
function regenRadios(){
  if(!canRegenRadios()){toast('Nové frekvence smí generovat jen Mastermind, Overseer, Counselor, Devil\'s Advocate, Advisor a Captain','error');return;}
  function run(reason){
    reason=String(reason||'').trim().slice(0,300);
    var m=getMember();var who=m?m.displayName:'Admin';
    var f=genNewRadios();
    var st=DB.get('settings')||{};
    var ping=st.memberRoleId?'<@&'+st.memberRoleId+'>':'';
    if(!ping)toast('V Nastavení chybí ID role Member — označení se neodešle','error',4500);
    var em=radioEmbed('📻 Nové frekvence vysílaček','Vygeneroval: **'+who+'**\nStaré frekvence přestávají platit.',f);
    if(reason)em.fields.push({name:'📝 Důvod změny',value:reason,inline:false});
    addLog('radio','Nové frekvence (vygeneroval '+who+(reason?', důvod: '+reason:'')+') — Primární: '+f.primary+', Sekundární: '+f.secondary+', Akce: '+f.action+'.',
      {extraPing:ping,embed:em});
    toast('Nové frekvence vygenerovány','success');
    renderAdminRadio();
    var act=document.querySelector('#memberScreen.active .mt.active');
    if(act&&act.id==='mt-radio')renderMyRadio();
  }
  if(typeof window.tscDialog==='function'){
    window.tscDialog({title:'📻 NOVÉ FREKVENCE',text:'Vygenerovat nové frekvence hned teď? Staré přestanou platit.<div class="tsc-sub">Důvod změny (nepovinné) — ukáže se na Discordu, Member bude označen.</div>',input:true,value:'',ok:'VYGENEROVAT',cancel:'ZRUŠIT'},function(v){run(v);});
  }else{
    var r=prompt('Důvod změny frekvencí (nepovinné):','');
    if(r===null)return;
    run(r);
  }
}

var RADIO_DEF_TIMES=['15:00','17:00'];
function rtFmt(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
function rtParse(s){var p=/^(\d{1,2}):(\d{2})$/.exec(String(s||'').trim());if(!p)return null;var h=+p[1],m=+p[2];return(h>23||m>59)?null:h*60+m;}

function radioTimes(cfg){
  cfg=cfg||DB.get('radioauto2')||{};
  var src=(cfg.times&&cfg.times.length)?cfg.times:RADIO_DEF_TIMES,seen={},out=[];
  src.forEach(function(s){var m=rtParse(s);if(m!==null&&!seen[m]){seen[m]=1;out.push(m);}});
  if(!out.length)out=RADIO_DEF_TIMES.map(rtParse);
  return out.sort(function(x,y){return x-y;});
}
function radioTimesText(cfg){
  var t=radioTimes(cfg).map(rtFmt);
  return t.length>1?t.slice(0,-1).join(', ')+' a '+t[t.length-1]:t[0];
}

function radioTag(m){return m%60===0?String(m/60):rtFmt(m);}
function radioTagMin(tag){tag=String(tag);return tag.indexOf(':')>-1?rtParse(tag):(+tag)*60;}
function radioSlotLabel(slot){return rtFmt(radioTagMin(String(slot).split('-')[3]));}
function radioSlotStart(slot){var sp=String(slot).split('-');return new Date(+sp[0],+sp[1]-1,+sp[2],0,radioTagMin(sp[3]),0);}
function radioSlot(d,cfg){
  d=d||new Date();cfg=cfg||DB.get('radioauto2')||{};
  var ts=radioTimes(cfg),nowM=d.getHours()*60+d.getMinutes(),pick=-1;
  var base=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  ts.forEach(function(t){if(t<=nowM)pick=t;});
  if(pick<0){base.setDate(base.getDate()-1);pick=ts[ts.length-1];}
  var s=base.getFullYear()+'-'+(base.getMonth()+1)+'-'+base.getDate()+'-'+radioTag(pick);

  if(cfg.hold&&cfg.hold.bad===s)s=cfg.hold.keep;
  return s;
}
function radioNextChange(){
  var ts=radioTimes(),n=new Date(),nm=n.getHours()*60+n.getMinutes(),t=null,day='dnes';
  for(var i=0;i<ts.length;i++){if(ts[i]>nm){t=ts[i];break;}}
  if(t===null){t=ts[0];day='zítra';}
  var at=new Date(n.getFullYear(),n.getMonth(),n.getDate()+(day==='zítra'?1:0),0,t,0);
  return {at:at,text:day+' v '+rtFmt(t)};
}
function hashStr(str){var h=1779033703^str.length;for(var i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=(h<<13)|(h>>>19);}return h>>>0;}
function rngFrom(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function autoRadios(cfg,slot){
  var r=rngFrom(hashStr((cfg.salt||'x')+'|'+slot));var used={},out=[];
  while(out.length<4){var n=String(100+Math.floor(r()*9900));if(!used[n]){used[n]=1;out.push(n);}}
  return {primary:rn(out[0]),secondary:rn(out[1]),action:rn(out[2]),vedeni:rn(out[3])};
}
function currentRadios(){
  var cfg=DB.get('radioauto2')||{};
  if(cfg.on)return autoRadios(cfg,radioSlot());
  return DB.get('radios')||{primary:'',secondary:'',action:'',vedeni:''};
}


var RADIO_MAX_TIMES=12;
function renderRadioTimes(){
  var host=document.getElementById('rTimes');if(!host)return;
  var ts=radioTimes();
  host.innerHTML='<div class="rt-lbl">ČASY ZMĚNY (každý den)</div><div class="rt-list">'+
    ts.map(function(t){return '<span class="rt-chip">'+rtFmt(t)+(ts.length>1?'<button type="button" title="Odebrat čas" onclick="delRadioTime('+t+')">✕</button>':'')+'</span>';}).join('')+
    '</div><div class="rt-add"><input type="time" id="rtNew" class="rt-in" step="60"/><button type="button" class="btn-acc small" onclick="addRadioTime()">+ PŘIDAT ČAS</button></div>'+
    '<div class="rt-hint">Čas se ukládá hned. Přidáš-li čas, který dnes už uběhl, začne platit až od zítřka aktuální frekvence se nezmění.</div>';
}
function changeRadioTimes(arr,msg){
  var cfg=DB.get('radioauto2')||{};
  var oldSlot=radioSlot(null,cfg);
  var next=JSON.parse(JSON.stringify(cfg));
  next.times=arr.map(rtFmt);delete next.hold;
  var newSlot=radioSlot(null,next);
  if(newSlot!==oldSlot)next.hold={bad:newSlot,keep:oldSlot};
  if(!next.salt)next.salt=uid()+uid();
  DB.set('radioauto2',next);
  addLog('radio',msg+' Časy změny: '+radioTimesText(next)+'.',{noDiscord:true});
  renderAdminRadio();
  var act=document.querySelector('#memberScreen.active .mt.active');
  if(act&&act.id==='mt-radio')renderMyRadio();
}
function addRadioTime(){
  var inp=document.getElementById('rtNew');var m=inp?rtParse(inp.value):null;
  if(m===null){toast('Zadej čas ve tvaru HH:MM','error');return;}
  var ts=radioTimes();
  if(ts.indexOf(m)!==-1){toast('Tenhle čas už tam je','error');return;}
  if(ts.length>=RADIO_MAX_TIMES){toast('Maximum je '+RADIO_MAX_TIMES+' časů denně','error');return;}
  ts.push(m);ts.sort(function(x,y){return x-y;});
  changeRadioTimes(ts,'Přidán čas automatické změny frekvencí '+rtFmt(m)+'.');
  toast('Čas '+rtFmt(m)+' přidán','success');
}
function delRadioTime(m){
  var ts=radioTimes();
  if(ts.length<=1){toast('Musí zůstat aspoň jeden čas','error');return;}
  ts=ts.filter(function(x){return x!==m;});
  changeRadioTimes(ts,'Odebrán čas automatické změny frekvencí '+rtFmt(m)+'.');
  toast('Čas '+rtFmt(m)+' odebrán','success');
}
var radioBusy=false;
async function radioTick(){
  if(!currentMemberId||!sb)return;
  var act=document.querySelector('#memberScreen.active .mt.active');
  if(act&&act.id==='mt-radio')renderMyRadio();
  var cfg=DB.get('radioauto2')||{};
  if(!cfg.on||radioBusy)return;
  var slot=radioSlot();
  if(cfg.lastSlot===slot)return;
  radioBusy=true;
  try{
    var r=await sb.from(TABLE).select('value').eq('key','radioauto2').maybeSingle();
    var fresh=(r.data&&r.data.value)||cfg;
    slot=radioSlot(null,fresh);
    if(fresh.lastSlot===slot){DB.cache.radioauto2=fresh;}
    else if(fresh.lastAt&&Date.now()-fresh.lastAt<600000){
      DB.cache.radioauto2=fresh;
      console.warn('radioTick: přebíjení slotu potlačeno',fresh.lastSlot,'vs',slot);
    }
    else{
      fresh.lastSlot=slot;fresh.lastAt=Date.now();DB.set('radioauto2',fresh);
      var f=autoRadios(fresh,slot);
      var hh=radioSlotLabel(slot);
      var start=radioSlotStart(slot);
      var lateMin=Math.round((Date.now()-start.getTime())/60000);
      var nowHM=new Date().toTimeString().slice(0,5);
      var note=lateMin>5?' (oznámeno až v **'+nowHM+'**, nikdo nebyl online)':'';
      addLog('radio','Automatická změna frekvencí ('+hh+(lateMin>5?', oznámeno v '+nowHM:'')+', build 20261019c) — Primární: '+f.primary+', Sekundární: '+f.secondary+', Akce: '+f.action+'.',
        {embed:radioEmbed('📻 Automatická změna frekvencí','Platí od **'+hh+'**'+note+' — předchozí frekvence už nefungují.',f)});
    }
  }catch(e){console.error(e);}
  radioBusy=false;
}

function renderSettings(){
  var s=DB.get('settings')||{webhook:'',webhookName:'Frakce LOG'};
  var fs=DB.get('finsettings')||{weeklyFee:5000,feeDay:0};
  document.getElementById('discordWebhook').value=s.webhook||'';
  document.getElementById('discordName').value=s.webhookName||'Frakce LOG';
  document.getElementById('memberRoleId').value=s.memberRoleId||'';
  document.getElementById('weeklyFee').value=fs.weeklyFee||5000;
  document.getElementById('feeDay').value=fs.feeDay||0;
  renderSectionHooks();
  renderPanicList();
}
function saveWebhook(){
  var s=DB.get('settings')||{};
  s.webhook=document.getElementById('discordWebhook').value.trim();
  s.webhookName=document.getElementById('discordName').value.trim()||'Frakce LOG';
  s.memberRoleId=(document.getElementById('memberRoleId').value||'').replace(/\D/g,'');
  DB.set('settings',s);setText('webhookStatus','// ULOŽENO');setTimeout(function(){setText('webhookStatus','');},2000);toast('Webhook uložen','success');
}
function testWebhook(){
  var s=DB.get('settings')||{};
  if(!s.webhook){toast('Zadejte webhook URL','error');return;}
  fetch(s.webhook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:s.webhookName||'Frakce LOG',content:'✅ Test z Frakce LOG portálu — '+nowStr()})})
    .then(function(){toast('Test odeslán','success');}).catch(function(){toast('Chyba odesílání','error');});
}

function renderSectionHooks(){
  var s=DB.get('settings')||{};var secs=s.sections||{};
  var el=document.getElementById('sectionHooks');if(!el)return;
  el.innerHTML=SECTIONS.map(function(x){
    var c=secs[x.key]||{};
    return '<div class="sec-hook-row">'+
      '<label class="sec-hook-on"><input type="checkbox" id="sh-on-'+x.key+'"'+(c.on===false?'':' checked')+'/><span>'+esc(x.label)+'</span></label>'+
      '<div class="iw"><span class="ip">&gt;_</span><input type="text" id="sh-url-'+x.key+'" value="'+esc(c.url||'')+'" placeholder="Prázdné = hlavní webhook"/></div>'+
      '<div class="iw"><span class="ip">@</span><input type="text" id="sh-ping-'+x.key+'" value="'+esc(c.ping||'')+'" placeholder="Ping: ID role"/></div>'+
      '<button class="btn-ghost small" onclick="testSectionHook(\''+x.key+'\')">TEST</button>'+
    '</div>';
  }).join('');
  var cp=document.getElementById('catPings');
  if(cp)cp.innerHTML=CAT_PINGS.map(function(x){
    var c=secs['cat_'+x.key]||{};
    return '<div class="sec-hook-row cat">'+
      '<label class="sec-hook-on"><input type="checkbox" id="sh-on-cat_'+x.key+'"'+(c.on===false?'':' checked')+'/><span>'+esc(x.label)+'</span></label>'+
      '<div class="iw"><span class="ip">&gt;_</span><input type="text" id="sh-url-cat_'+x.key+'" value="'+esc(c.url||'')+'" placeholder="Webhook kategorie (prázdné = webhook Skladu)"/></div>'+
      '<div class="iw"><span class="ip">@</span><input type="text" id="sh-ping-cat_'+x.key+'" value="'+esc(c.ping||'')+'" placeholder="Ping: ID role"/></div>'+
      '<button class="btn-ghost small" onclick="testSectionHook(\'cat_'+x.key+'\')">TEST</button></div>';
  }).join('');
}
function saveSectionHooks(){
  var s=DB.get('settings')||{};s.sections={};
  SECTIONS.forEach(function(x){
    s.sections[x.key]={url:document.getElementById('sh-url-'+x.key).value.trim(),on:document.getElementById('sh-on-'+x.key).checked,ping:document.getElementById('sh-ping-'+x.key).value.trim()};
  });
  CAT_PINGS.forEach(function(x){
    s.sections['cat_'+x.key]={url:document.getElementById('sh-url-cat_'+x.key).value.trim(),on:document.getElementById('sh-on-cat_'+x.key).checked,ping:document.getElementById('sh-ping-cat_'+x.key).value.trim()};
  });
  DB.set('settings',s);
  addLog('sys','Admin upravil Discord nastavení sekcí.',{noPing:true});
  setText('sectionHooksStatus','// ULOŽENO');setTimeout(function(){setText('sectionHooksStatus','');},2000);
  toast('Discord sekce uloženy','success');
}
function testSectionHook(key){
  var s=DB.get('settings')||{};
  var url=document.getElementById('sh-url-'+key).value.trim()||s.webhook;
  if(!url){toast('Chybí webhook URL','error');return;}
  fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:s.webhookName||'Frakce LOG',content:'✅ Test sekce "'+sectionLabel(key)+'" — '+nowStr()})})
    .then(function(){toast('Test odeslán','success');}).catch(function(){toast('Chyba odesílání','error');});
}

function saveFinanceSettings(){
  var fs={weeklyFee:parseInt(document.getElementById('weeklyFee').value)||0,feeDay:parseInt(document.getElementById('feeDay').value)||0};
  DB.set('finsettings',fs);setText('feeStatus','// ULOŽENO');setTimeout(function(){setText('feeStatus','');},2000);toast('Nastavení uloženo','success');
}
function renderPanicList(){
  var cb=document.getElementById('panicEnabled');
  if(cb){cb.checked=panicOn();
    var t=document.getElementById('panicEnabledTxt');
    if(t)t.textContent=panicOn()?'PANIC tlačítko zapnuto':'PANIC tlačítko VYPNUTO';}
  var pList=DB.get('panicList')||[];var members=DB.get('members')||[];
  var el=document.getElementById('panicList');if(!el)return;
  if(!pList.length){el.innerHTML='<div class="empty-s">// Žádní blokovaní členové</div>';return;}
  el.innerHTML=pList.map(function(id){
    var m=members.find(function(x){return x.id===id;});
    return '<div style="display:flex;align-items:center;justify-content:space-between;padding:.5rem .8rem;background:var(--card);border-left:3px solid var(--red);margin-bottom:1px;">'+
      '<span style="font-family:Rajdhani,sans-serif;color:var(--textb);">'+(m?m.displayName:id)+' <span style="font-family:\'Share Tech Mono\',monospace;font-size:.6rem;color:var(--red);">PANIC LOCK</span></span>'+
      '<button class="btn-acc small" onclick="liftPanic(\''+id+'\')">ODEMKNOUT</button></div>';
  }).join('');
}

function renderMemberGrid(){
  var members=DB.get('members')||[];
  var el=document.getElementById('memberGrid');if(!el)return;
  if(!members.length){el.innerHTML='<div class="empty-s">// Žádní členové</div>';return;}
  el.innerHTML=members.map(function(m){
    var vedeni=isVedeni(m.position);var me0=getMember();var locked=m.position==='Mastermind'&&!(me0&&me0.position==='Mastermind');
    return '<div class="member-card '+(m.panic?'panic-card':'')+'">'+
      '<div class="mc-top">'+
        '<div class="mc-hex">'+esc(m.displayName.charAt(0).toUpperCase())+'</div>'+
        '<div class="mc-info">'+
          '<div class="mc-name">'+esc(m.displayName)+'</div>'+
          '<div class="mc-pos '+(vedeni?'vedeni':'other')+'">'+esc(m.position)+'</div>'+
          '<div class="mc-id" style="font-family:\'Share Tech Mono\',monospace;font-size:.6rem;color:var(--muted);">'+esc(m.email||('ID: '+m.id))+'</div>'+
        '</div>'+
        '<div class="mc-badges">'+
          (m.adminAccess?'<span class="badge-admin">ADMIN</span>':'')+
          (m.panic?'<span class="badge-panic">PANIC</span>':'')+
        '</div>'+
      '</div>'+
      '<div class="mc-meta">'+
        (m.note?'<div class="mc-note">'+esc(m.note)+'</div>':'')+
        (m.position==='Mastermind'?'<div class="mc-note">🔒 Chráněný účet — Mastermind nelze odebrat</div>':'')+
        (locked?'<div style="display:none">':'<div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.4rem;">')+
          '<div style="display:flex;gap:.4rem;width:100%;margin-bottom:.2rem;"><input type="text" class="mc-pos-sel" style="flex:1;min-width:0;" id="nm2-'+m.id+'" value="'+esc(m.displayName)+'" placeholder="IC jméno"/><button class="btn-acc small" onclick="changeName(\''+m.id+'\')">JMÉNO</button></div>'+
          '<div style="display:flex;gap:.4rem;width:100%;margin-bottom:.2rem;"><input type="text" class="mc-pos-sel" style="flex:1;min-width:0;" id="did-'+m.id+'" value="'+esc(m.discordId||'')+'" placeholder="Discord ID"/><button class="btn-acc small" onclick="changeDiscordId(\''+m.id+'\')">DISCORD</button></div>'+
          '<div style="display:flex;gap:.4rem;width:100%;margin-bottom:.2rem;flex-wrap:wrap;"><input type="text" class="mc-pos-sel" style="flex:1;min-width:70px;" id="fn-'+m.id+'" value="'+esc(rosterNames(m).first)+'" placeholder="Jméno"/><input type="text" class="mc-pos-sel" style="flex:1;min-width:70px;" id="ln-'+m.id+'" value="'+esc(rosterNames(m).last)+'" placeholder="Příjmení"/><input type="text" class="mc-pos-sel" style="flex:1;min-width:70px;" id="nk-'+m.id+'" value="'+esc(m.nick||'')+'" placeholder="Přezdívka"/><button class="btn-acc small" onclick="changeRosterInfo(\''+m.id+'\')">ÚDAJE</button></div>'+
          '<select class="mc-pos-sel" id="pos-'+m.id+'">'+POSITIONS.map(function(p){return '<option value="'+p+'"'+(m.position===p?' selected':'')+'>'+p+'</option>';}).join('')+'</select>'+
          '<button class="btn-acc small" onclick="changePosition(\''+m.id+'\')">POZICE</button>'+
          (ADMIN_POS.indexOf(m.position)!==-1?'':'<button class="btn-acc small" onclick="toggleAdminAccess(\''+m.id+'\')">'+(!m.adminAccess?'DÁT ADMIN':'ODEBRAT ADMIN')+'</button>')+
          (m.panic?'<button class="btn-acc small" onclick="liftPanic(\''+m.id+'\')">ODEMKNOUT</button>':'')+
          (m.position==='Mastermind'?'':'<button class="btn-danger small" onclick="deleteMember(\''+m.id+'\')">✕ SMAZAT</button>')+
        '</div>'+
      '</div>'+
    '</div>';
  }).join('');
}
function toggleNewMember(){
  document.getElementById('newMemberPanel').classList.toggle('hidden');
  document.getElementById('pwChangePanel').classList.add('hidden');
}
function togglePwPanel(){
  var panel=document.getElementById('pwChangePanel');
  panel.classList.toggle('hidden');
  document.getElementById('newMemberPanel').classList.add('hidden');
  if(!panel.classList.contains('hidden')) populatePwMember();
}
function populatePwMember(){
  var members=DB.get('members')||[];
  var sel=document.getElementById('pw-member');if(!sel)return;
  sel.innerHTML=members.map(function(m){
    return '<option value="'+m.id+'">'+esc(m.displayName)+' ('+esc(m.id)+')</option>';
  }).join('');
}
async function changePassword(){
  var memberId=document.getElementById('pw-member').value;
  var newPass=document.getElementById('pw-new').value;
  var conf=document.getElementById('pw-confirm').value;
  var st=document.getElementById('pwStatus');
  if(!newPass||newPass.length<6){st.textContent='// HESLO MUSÍ MÍT ALESPOŇ 6 ZNAKŮ';st.style.color='#e05555';return;}
  if(newPass!==conf){st.textContent='// HESLA SE NESHODUJÍ';st.style.color='#e05555';return;}
  var members=DB.get('members')||[];
  var m=members.find(function(x){return x.id===memberId;});
  if(!m){st.textContent='// ČLEN NENALEZEN';st.style.color='#e05555';return;}
  if(!canManage(m)){st.textContent='// HESLO MASTERMINDA MŮŽE MĚNIT JEN MASTERMIND';st.style.color='#e05555';return;}
  if(!m.authId){st.textContent='// ČLEN NEMÁ PROPOJENÝ ÚČET';st.style.color='#e05555';return;}
  st.style.color='var(--acc)';st.textContent='// UKLÁDÁM...';
  try{await adminApi({action:'setPassword',authId:m.authId,password:newPass});}
  catch(e){st.style.color='#e05555';st.textContent='// CHYBA: '+e.message;return;}
  addLog('member','Admin změnil heslo člena "'+m.displayName+'".',{embed:rich(C_ORANGE,'🔑 HESLO ZMĚNĚNO',memTag(m),[['🎖️ Hodnost',m.position]],{by:rosterWho()})});
  document.getElementById('pw-new').value='';
  document.getElementById('pw-confirm').value='';
  st.textContent='// HESLO ZMĚNĚNO PRO: '+m.displayName;
  setTimeout(function(){st.textContent='';},3000);
  toast('Heslo změněno ✓','success');
}
async function createMember(){
  var email=document.getElementById('nm-email').value.trim().toLowerCase();
  var name=document.getElementById('nm-name').value.trim();
  var pass=document.getElementById('nm-pass').value;
  var pos=document.getElementById('nm-pos').value;
  var admin=document.getElementById('nm-admin').checked;
  var hidden=!!document.getElementById('nm-hidden').checked;
  var note=document.getElementById('nm-note').value.trim();
  var discordId=(document.getElementById('nm-discord').value||'').replace(/\D/g,'');
  var firstName=document.getElementById('nm-first').value.trim();
  var lastName=document.getElementById('nm-last').value.trim();
  var nick=document.getElementById('nm-nick').value.trim();
  var st=document.getElementById('createStatus');
  if(!email||!name||!pass){st.textContent='// VYPLŇTE POVINNÁ POLE';return;}
  if(email.indexOf('@')<1){st.textContent='// NEPLATNÝ E-MAIL';return;}
  if(pass.length<6){st.textContent='// HESLO MIN. 6 ZNAKŮ';return;}
  var members=DB.get('members')||[];
  var me1=getMember();
  if(pos==='Mastermind'&&!(me1&&me1.position==='Mastermind')){st.textContent='// POZICI MASTERMIND MŮŽE PŘIDĚLIT JEN MASTERMIND';return;}
  if(hidden&&!(me1&&me1.position==='Mastermind')){st.textContent='// SKRYTÝ ÚČET MŮŽE VYTVOŘIT JEN MASTERMIND';return;}
  if(members.find(function(m){return (m.email||'').toLowerCase()===email;})){st.textContent='// E-MAIL JIŽ EXISTUJE';return;}
  st.textContent='// VYTVÁŘÍM ÚČET...';
  var res;
  try{res=await adminApi({action:'create',email:email,password:pass,hidden:hidden});}
  catch(e){st.textContent='// CHYBA: '+e.message;return;}
  members=DB.get('members')||[];
  members.push({id:uid(),authId:res.authId,email:email,displayName:name,position:pos,adminAccess:admin||ADMIN_POS.indexOf(pos)!==-1,note:note,discordId:discordId,firstName:firstName,lastName:lastName,nick:nick,strikes:0,panic:false,hidden:hidden});
  DB.set('members',members);
  addLog('member','Admin registroval nového člena: "'+name+'" ('+pos+').',{embed:rich(C_GREEN,'🆕 NOVÝ ČLEN','**'+name+'**'+(discordId?' (<@'+discordId+'>)':''),[['🎖️ Hodnost',pos],['🛡 Admin přístup',(admin||ADMIN_POS.indexOf(pos)!==-1)?'Ano':'Ne'],['🏷 Přezdívka',nick||'—']],{by:rosterWho()})});
  st.textContent='// ČLEN REGISTROVÁN';
  setTimeout(function(){st.textContent='';},3000);
  ['nm-email','nm-name','nm-pass','nm-note','nm-discord','nm-first','nm-last','nm-nick'].forEach(function(i){document.getElementById(i).value='';});
  document.getElementById('nm-admin').checked=false;document.getElementById('nm-hidden').checked=false;
  toast(name+' registrován','success');renderMemberGrid();populatePwMember();
}
function changeDiscordId(id){
  var members=DB.get('members')||[];var m=members.find(function(x){return x.id===id;});if(!m)return;
  if(!canManage(m)){toast('Mastermind může spravovat jen Mastermind','error');return;}
  var el=document.getElementById('did-'+id);
  var v=(el?el.value:'').replace(/\D/g,'');
  m.discordId=v;DB.set('members',members);
  addLog('member','Admin nastavil Discord ID člena "'+m.displayName+'".',{noDiscord:true});
  toast('Discord ID uloženo','success');renderMemberGrid();
}
function changeName(id){
  var members=DB.get('members')||[];var m=members.find(function(x){return x.id===id;});if(!m)return;
  var el=document.getElementById('nm2-'+id);var name=el?el.value.trim():'';
  if(!name){toast('Zadejte IC jméno','error');return;}
  if(!canManage(m)){toast('Mastermind může spravovat jen Mastermind','error');return;}
  var old=m.displayName;m.displayName=name;DB.set('members',members);
  addLog('member','Admin změnil jméno "'+old+'" na "'+name+'".',{embed:rich(C_BLUE,'✏️ ZMĚNA JMÉNA','**'+old+'** → **'+name+'**'+(m.discordId?' (<@'+m.discordId+'>)':''),[['🎖️ Hodnost',m.position]],{by:rosterWho()})});
  toast('Jméno změněno','success');renderMemberGrid();populatePwMember();
}
function changePosition(id){
  var members=DB.get('members')||[];var m=members.find(function(x){return x.id===id;});if(!m)return;
  var sel=document.getElementById('pos-'+id);if(!sel)return;
  var me=getMember();
  if(m.position==='Mastermind'){toast('Roli Mastermind nelze měnit','error');return;}
  if(!canManage(m)){toast('Mastermind může spravovat jen Mastermind','error');return;}
  if(sel.value==='Mastermind'&&!(me&&me.position==='Mastermind')){toast('Pozici Mastermind může přidělit jen Mastermind','error');return;}
  if(m.position==='Mastermind'&&sel.value!=='Mastermind'&&!members.some(function(x){return x.id!==m.id&&x.position==='Mastermind';})){toast('Musí zůstat alespoň jeden Mastermind','error');return;}
  var oldPos0=m.position;m.position=sel.value;syncAdminForPos(m,oldPos0);DB.set('members',members);
  addLog('member','Admin změnil pozici "'+m.displayName+'" na "'+m.position+'".',{embed:rich(C_PURPLE,'🎖️ ZMĚNA POZICE',memTag(m),[['Původní',oldPos0],['➡️ Nová',m.position]],{by:rosterWho()})});
  toast('Pozice aktualizována','success');renderMemberGrid();
}
function toggleAdminAccess(id){
  var members=DB.get('members')||[];var m=members.find(function(x){return x.id===id;});if(!m)return;
  if(!canManage(m)){toast('Mastermind může spravovat jen Mastermind','error');return;}
  if(ADMIN_POS.indexOf(m.position)!==-1){toast('Mastermind, Overseer a Counselor mají admin napevno','error');return;}
  m.adminAccess=!m.adminAccess;DB.set('members',members);
  addLog('member','Admin '+(m.adminAccess?'přidělil':'odebral')+' admin přístup "'+m.displayName+'".',{embed:rich(m.adminAccess?C_GREEN:C_RED,m.adminAccess?'🛡 ADMIN PŘÍSTUP PŘIDĚLEN':'🛡 ADMIN PŘÍSTUP ODEBRÁN',memTag(m),[['🎖️ Hodnost',m.position]],{by:rosterWho()})});
  toast('Admin přístup '+(m.adminAccess?'přidělen':'odebrán'),'info');renderMemberGrid();
}
async function deleteMember(id){
  var members=DB.get('members')||[];var m=members.find(function(x){return x.id===id;});
  if(!m)return;
  if(id===currentMemberId){toast('Nemůžeš smazat sám sebe','error');return;}
  if(m.position==='Mastermind'){toast('Mastermind nelze smazat','error');return;}
  if(!confirm('Smazat člena "'+m.displayName+'"? Smaže se i jeho přihlašovací účet.'))return;
  if(m.authId){
    try{await adminApi({action:'delete',authId:m.authId});}
    catch(e){toast('Chyba mazání účtu: '+e.message,'error',5000);return;}
  }
  DB.set('members',(DB.get('members')||[]).filter(function(x){return x.id!==id;}));
  toast('Člen smazán','info');renderMemberGrid();populatePwMember();
}
function liftPanic(id){
  var members=DB.get('members')||[];var m=members.find(function(x){return x.id===id;});
  if(!m)return;m.panic=false;DB.set('members',members);
  var pList=(DB.get('panicList')||[]).filter(function(x){return x!==id;});DB.set('panicList',pList);
  addLog('panic','Admin odemkl PANIC pro "'+m.displayName+'".');
  toast(m.displayName+' odemknut','success');renderMemberGrid();renderPanicList();
}

function renderAdminBoard(){
  renderDash();
  var posts=DB.get('board')||[];
  var confirmed=DB.get('boardConfirmed')||{};
  var el=document.getElementById('adminBoardList');if(!el)return;
  if(!posts.length){el.innerHTML='<div class="empty-s">// Nástěnka je prázdná</div>';return;}
  el.innerHTML=posts.slice().reverse().map(function(p){
    var confCount=(confirmed[p.id]||[]).length;
    return '<div class="board-post '+p.type+'">'+
      '<div class="bp-header"><div class="bp-title">'+esc(p.title)+'</div>'+
      '<div style="display:flex;gap:.5rem;align-items:center;">'+
        '<span class="bp-type '+p.type+'">'+{info:'INFO',warning:'VAROVÁNÍ',urgent:'URGENTNÍ',confirm:'POTVRDIT'}[p.type]+'</span>'+
        (p.type==='confirm'?'<span style="font-size:.65rem;color:var(--muted)">✓ '+confCount+'</span>':'')+
        '<button class="btn-micro del" onclick="delPost(\''+p.id+'\')">✕</button>'+
      '</div></div>'+
      '<div class="bp-body">'+esc(mentionView(p.body))+'</div>'+
      '<div class="bp-footer"><span class="bp-date">'+p.date+' — '+esc(p.author)+'</span></div>'+
    '</div>';
  }).join('');
}
var PICKERS=['pick-board','pick-task','pick-msg','pick-rep'];
function renderPickers(){
  var ms=(DB.get('members')||[]).slice().sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
  PICKERS.forEach(function(id){
    var el=document.getElementById(id);if(!el)return;
    el.innerHTML='<details class="pick-det"><summary>👥 Vybrat lidi k označení <span class="pick-count" id="'+id+'-n">(0)</span></summary>'+
      '<div class="pick-tools"><button type="button" class="btn-micro" onclick="pickAll(\''+id+'\',true)">VŠICHNI</button><button type="button" class="btn-micro" onclick="pickAll(\''+id+'\',false)">ŽÁDNÝ</button></div>'+
      '<div class="pick-list">'+(ms.length?ms.map(function(m){
        return m.discordId
          ?'<label class="pick-item"><input type="checkbox" value="'+esc(m.discordId)+'" onchange="pickUpdate(\''+id+'\')"/><span>'+esc(m.displayName)+'</span></label>'
          :'<label class="pick-item off" title="Člen nemá vyplněné Discord ID"><input type="checkbox" disabled/><span>'+esc(m.displayName)+' <em>(chybí Discord ID)</em></span></label>';
      }).join(''):'<span class="pick-item off">Žádní členové</span>')+'</div></details>';
  });
}
function pickUpdate(id){
  var el=document.getElementById(id);if(!el)return;
  setText(id+'-n','('+el.querySelectorAll('input[type=checkbox]:checked').length+')');
}
function pickAll(id,on){
  var el=document.getElementById(id);if(!el)return;
  el.querySelectorAll('input[type=checkbox]:not(:disabled)').forEach(function(c){c.checked=on;});
  pickUpdate(id);
}
// vrátí '<@id> <@id>' pro vybrané lidi a výběr vymaže
function pickPing(id){
  var el=document.getElementById(id);if(!el)return '';
  var out=[];
  el.querySelectorAll('input[type=checkbox]:checked').forEach(function(c){
    if(c.value)out.push('<@'+c.value+'>');c.checked=false;
  });
  pickUpdate(id);
  return out.join(' ');
}
function joinPings(){
  return Array.prototype.slice.call(arguments).filter(function(x){return x;}).join(' ');
}

function pingBox(id){
  var b=document.getElementById(id);
  if(!b||!b.checked)return '';
  b.checked=false;
  var s=DB.get('settings')||{};
  if(!s.memberRoleId){toast('V Nastavení chybí ID role Member','error',4000);return '';}
  return '<@&'+s.memberRoleId+'>';
}

function resolveMentions(t){
  t=String(t||'');
  var ms=(DB.get('members')||[]).filter(function(m){return m.discordId&&m.displayName;})
    .sort(function(a,b){return b.displayName.length-a.displayName.length;});
  ms.forEach(function(m){
    var re=new RegExp('@'+m.displayName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\w\u00C0-\u017F])','gi');
    t=t.replace(re,'<@'+m.discordId+'>');
  });
  return t;
}

function mentionView(t){
  var ms=DB.get('members')||[];
  return String(t||'').replace(/<@!?(\d{5,})>/g,function(x,id){
    var m=ms.find(function(y){return y.discordId===id;});return m?'@'+m.displayName:x;
  });
}
function postBoard(){
  var title=document.getElementById('boardTitle').value.trim();
  var body=document.getElementById('boardBody').value.trim();
  var type=document.getElementById('boardType').value;
  var st=document.getElementById('boardStatus');
  if(!title||!body){st.textContent='// VYPLŇTE POLE';return;}
  var posts=DB.get('board')||[];
  var author=getMember()?getMember().displayName:'Admin';
  posts.push({id:uid(),title:title,body:body,type:type,date:nowStr(),author:author});
  DB.set('board',posts);
  var bt={info:['ℹ️ INFO',C_BLUE],warning:['⚠️ VAROVÁNÍ',C_ORANGE],urgent:['🚨 URGENTNÍ',C_RED],confirm:['✅ POTVRĎTE PŘEČTENÍ',C_PURPLE]}[type]||['',C_BLUE];
  var dTitle=resolveMentions(title),dBody=resolveMentions(body);
  var mentions=[];var rx=/<@!?(\d{5,})>/g,mm;
  while((mm=rx.exec(dTitle+' '+dBody))){var tag='<@'+mm[1]+'>';if(mentions.indexOf(tag)===-1)mentions.push(tag);}
  var cfgS=DB.get('settings')||{};
  var pingBox=document.getElementById('boardPingMember');
  if(pingBox&&pingBox.checked){
    if(cfgS.memberRoleId)mentions.push('<@&'+cfgS.memberRoleId+'>');
    else toast('V Nastavení chybí ID role Member','error',4000);
  }
  pickPing('pick-board').split(' ').forEach(function(t){if(t&&mentions.indexOf(t)===-1)mentions.push(t);});
  addLog('board','Admin přidal příspěvek na nástěnku: "'+title+'".',{extraPing:mentions.join(' '),embed:rich(bt[1],'📌 NOVÝ PŘÍSPĚVEK NA NÁSTĚNCE','**'+dTitle+'**\n'+dBody,[['Typ',bt[0]],['Autor',author]],{by:author})});
  document.getElementById('boardTitle').value='';document.getElementById('boardBody').value='';
  if(pingBox)pingBox.checked=false;
  st.textContent='// ZVEŘEJNĚNO';setTimeout(function(){st.textContent='';},2000);
  toast('Příspěvek zveřejněn','success');renderAdminBoard();renderBoard();
}
function delPost(id){
  if(!confirm('Smazat příspěvek?'))return;
  DB.set('board',(DB.get('board')||[]).filter(function(p){return p.id!==id;}));
  var conf=DB.get('boardConfirmed')||{};delete conf[id];DB.set('boardConfirmed',conf);
  toast('Příspěvek smazán','info');renderAdminBoard();renderBoard();
}

function populateTaskTarget(){
  var members=DB.get('members')||[];var sel=document.getElementById('taskTarget');if(!sel)return;
  sel.innerHTML=members.map(function(m){return '<option value="'+m.id+'">'+esc(m.displayName)+'</option>';}).join('');
}
function populateMsgTarget(){
  var members=DB.get('members')||[];var sel=document.getElementById('msgTarget');if(!sel)return;
  sel.innerHTML=['<option value="all">— VŠICHNI ČLENOVÉ —</option>'].concat(members.map(function(m){return '<option value="'+m.id+'">'+esc(m.displayName)+'</option>';})).join('');
}
function assignTask(){
  var target=document.getElementById('taskTarget').value;
  var title=document.getElementById('taskTitle').value.trim();
  var desc=document.getElementById('taskDesc').value.trim();
  var prio=document.getElementById('taskPrio').value;
  var st=document.getElementById('taskStatus');
  if(!title){st.textContent='// ZADEJTE NÁZEV';return;}
  var tasks=DB.get('tasks')||{};
  if(!tasks[target])tasks[target]=[];
  tasks[target].push({id:uid(),title:title,desc:desc,priority:prio,date:nowStr(),done:false});
  DB.set('tasks',tasks);
  var m=DB.get('members')||[];var tm=m.find(function(x){return x.id===target;});
  var pr={low:['LOW',C_GREY],normal:['NORMAL',C_GREEN],high:['HIGH',C_ORANGE],urgent:['URGENT',C_RED]}[prio]||['NORMAL',C_GREEN];
  addLog('task','Admin přiřadil úkol "'+title+'" členovi "'+(tm?tm.displayName:target)+'".',{extraPing:joinPings(pingBox('ping-task'),pickPing('pick-task')),embed:rich(pr[1],'✅ NOVÝ ÚKOL','**'+title+'**',[['👤 Člen',tm?tm.displayName:target],['⚡ Priorita',pr[0]]],{by:(getMember()?getMember().displayName:'Admin')})});
  document.getElementById('taskTitle').value='';document.getElementById('taskDesc').value='';
  st.textContent='// ROZKAZ ODESLÁN';setTimeout(function(){st.textContent='';},2000);
  toast('Úkol přiřazen','success');renderAdminTasks();
}
function sendMsg(){
  var target=document.getElementById('msgTarget').value;
  var subject=document.getElementById('msgSubject').value.trim();
  var body=document.getElementById('msgBody').value.trim();
  var st=document.getElementById('msgStatus');
  if(!subject||!body){st.textContent='// VYPLŇTE POLE';return;}
  var msgs=DB.get('messages')||{};
  var members=DB.get('members')||[];
  var mid=uid();var targets=target==='all'?members.filter(function(m){return !m.hidden;}).map(function(m){return m.id;}):[target];
  var fromName=getMember()?getMember().displayName:'';
  targets.forEach(function(tid){if(!msgs[tid])msgs[tid]=[];msgs[tid].push({id:mid,subject:subject,body:body,date:nowStr(),from:fromName});});
  DB.set('messages',msgs);
  addLog('msg','Admin odeslal zprávu "'+subject+'" — '+(target==='all'?'všem':'jednomu členovi')+'.'+(target==='all'?'\n'+body:''),{noPing:target!=='all',extraPing:joinPings(pingBox('ping-msg'),pickPing('pick-msg')),embed:rich(C_TEAL,'💬 NOVÁ ZPRÁVA','**'+subject+'**'+(target==='all'?'\n'+body:''),[['Komu',target==='all'?'Všichni členové':'Jeden člen']],{by:(getMember()?getMember().displayName:'Admin')})});
  document.getElementById('msgSubject').value='';document.getElementById('msgBody').value='';
  st.textContent='// ZPRÁVA ODESLÁNA';setTimeout(function(){st.textContent='';},2000);
  toast('Zpráva odeslána','success');renderAdminMessages();
}

var aWhCat='all';
function aWhFilter(cat,btn){
  aWhCat=cat;document.querySelectorAll('#at-warehouse .wf').forEach(function(b){b.classList.remove('active');});btn.classList.add('active');renderAdminWarehouse();
}
function renderAdminWarehouse(){
  syncCats();
  var items=DB.get('warehouse')||[];
  var filtered=whView(items,aWhCat,aWhQ,aWhSort);
  var el=document.getElementById('aWhGrid');if(!el)return;
  if(!filtered.length){el.innerHTML='<div class="empty-s" style="grid-column:1/-1">// Žádné položky</div>';return;}
  el.innerHTML=filtered.map(function(item){
    var qc=item.qty===0?'empty':(item.min>0&&item.qty<=item.min?'low':'');
    var imgH=item.img?'<div class="wh-img"><img src="'+esc(imgSrc(item.img))+'" onerror="this.parentElement.innerHTML=\'<span class=wh-icon>?</span>\'"/></div>':'<div class="wh-img"><span class="wh-icon">?</span></div>';
    return '<div class="wh-item'+(item.qty===0?' wh-empty':(item.min>0&&item.qty<=item.min?' wh-low':''))+'">'+imgH+
      '<div class="wh-cat">'+(CAT[item.cat]||item.cat)+'</div>'+
      '<div class="wh-name">'+esc(item.name)+'</div>'+
      (item.note?'<div class="wh-note-text">'+esc(item.note)+'</div>':'')+
      '<div class="wh-qty-row"><span class="wh-qty '+qc+'">'+item.qty+'</span><span class="wh-unit"> KS</span></div>'+
            (item.min>0&&item.qty>0&&item.qty<=item.min?'<div class="wh-alert">NÍZKÁ ZÁSOBA</div>':'')+
      '<div style="display:flex;gap:.4rem;margin-top:.5rem;flex-wrap:wrap;">'+
        '<input class="wh-ev-input small" type="number" value="1" min="1" id="aqty-'+item.id+'"/>'+
        '<button class="btn-pickup" onclick="adminAddQty(\''+item.id+'\')">+ PŘIDAT</button>'+
        '<button class="btn-pickup" onclick="adminSubQty(\''+item.id+'\')" style="background:rgba(220,60,60,.15);border-color:var(--red)">− UBRAT</button>'+
        '<button class="btn-micro" title="Limit nízké zásoby" onclick="setItemMin(\''+item.id+'\')">🔔</button>'+
        '<button class="btn-micro" title="Přejmenovat položku" onclick="renameItem(\''+item.id+'\')">✏️</button>'+
        '<button class="btn-micro" title="Změnit foto" onclick="changeItemImg(\''+item.id+'\')">🖼</button>'+
        '<button class="btn-micro del" onclick="deleteItem(\''+item.id+'\')">✕</button>'+
      '</div></div>';
  }).join('');
}
function toggleAddItem(){document.getElementById('addItemPanel').classList.toggle('hidden');}
function previewImg(val){
  var el=document.getElementById('wi-preview');if(!el)return;
  var src=imgSrc(val);
  el.innerHTML=src?'<img src="'+esc(src)+'" style="max-height:60px;max-width:100%;object-fit:contain;" onerror="this.parentElement.innerHTML=\'nenalezeno\'"/>':'—';
}
function renameItem(id){
  var items=DB.get('warehouse')||[];var item=items.find(function(i){return i.id===id;});if(!item)return;
  var v=prompt('Nový název položky:',item.name||'');
  if(v===null)return;
  v=v.trim();
  if(!v){toast('Název nesmí být prázdný','error');return;}
  if(v===item.name)return;
  var old=item.name;item.name=v;DB.set('warehouse',items);
  addLog('wh',rosterWho()+' přejmenoval položku: '+old+' → '+v,{img:item.img,pingCat:item.cat,plain:true,icon:'✏️'});
  toast('Položka přejmenována','success');renderAdminWarehouse();renderMemberWarehouse();
}
function changeItemImg(id){
  var items=DB.get('warehouse')||[];var item=items.find(function(i){return i.id===id;});if(!item)return;
  var v=prompt('URL fotky z Fivemanage (nebo název souboru v images/):',item.img||'');
  if(v===null)return;
  item.img=v.trim();DB.set('warehouse',items);
  addLog('wh',rosterWho()+' změnil foto: '+item.name,{img:item.img,pingCat:item.cat,plain:true,icon:'🖼'});
  toast('Foto změněno','success');renderAdminWarehouse();renderMemberWarehouse();
}
function addItem(){
  var name=document.getElementById('wi-name').value.trim();
  var cat=document.getElementById('wi-cat').value;
  var qty=parseInt(document.getElementById('wi-qty').value)||0;
  var min=parseInt(document.getElementById('wi-min').value)||0;
  var img=document.getElementById('wi-img').value.trim();
  var note=document.getElementById('wi-note').value.trim();
  var st=document.getElementById('addItemStatus');
  if(!name){st.textContent='// ZADEJTE NÁZEV';return;}
  var items=DB.get('warehouse')||[];
  items.push({id:uid(),name:name,cat:cat,qty:qty,min:min,img:img,note:note});
  DB.set('warehouse',items);
  addLog('wh',rosterWho()+' přidal novou položku: '+name+' ('+qty+' ks)',{img:img,pingCat:cat,plain:true,icon:'🆕',extraPing:pingBox('ping-additem')});
  ['wi-name','wi-img','wi-note'].forEach(function(i){document.getElementById(i).value='';});
  document.getElementById('wi-qty').value='1';document.getElementById('wi-min').value='0';
  document.getElementById('wi-preview').innerHTML='—';
  st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},2000);
  toast(name+' přidán','success');renderAdminWarehouse();renderMemberWarehouse();
}
function adminAddQty(id){
  var items=DB.get('warehouse')||[];var item=items.find(function(i){return i.id===id;});if(!item)return;
  var el=document.getElementById('aqty-'+id);var amt=parseInt(el?el.value:1)||1;
  var before=item.qty;item.qty+=amt;DB.set('warehouse',items);
  addLog('wh',rosterWho()+' přidal '+amt+'× '+item.name+' ('+before+' → '+item.qty+')',{img:item.img,pingCat:item.cat,plain:true,icon:'📥'});
  toast('+'+amt+' přidáno','success');renderAdminWarehouse();renderMemberWarehouse();
}
function adminSubQty(id){
  var items=DB.get('warehouse')||[];var item=items.find(function(i){return i.id===id;});if(!item)return;
  var el=document.getElementById('aqty-'+id);var amt=parseInt(el?el.value:1)||1;
  var before=item.qty;item.qty=Math.max(0,item.qty-amt);DB.set('warehouse',items);
  addLog('wh',rosterWho()+' odebral '+amt+'× '+item.name+' ('+before+' → '+item.qty+')',{img:item.img,pingCat:item.cat,plain:true,icon:'📤'});
  stockAlert(item,before);
  toast('-'+amt+' odebráno','info');renderAdminWarehouse();renderMemberWarehouse();
}
function deleteItem(id){
  var items=DB.get('warehouse')||[];var item=items.find(function(i){return i.id===id;});
  if(!item||!confirm('Smazat položku "'+item.name+'"?'))return;
  DB.set('warehouse',items.filter(function(i){return i.id!==id;}));
  toast('Položka smazána','info');renderAdminWarehouse();renderMemberWarehouse();
}

var BOOST_TIERS=['D','C','B','A','A+','S','S+'];
var mBoostTier='all',aBoostTier='all',editBoostId=null;


// ── Boosting: potřebné itemy (výběr ze skladu / vlastní text) ──
var boostItemsState={'':[],'m':[]};
function boostWhFind(name,id){
  var wh=DB.get('warehouse')||[];var n=String(name||'').trim().toLowerCase();
  return wh.find(function(i){return (id&&i.id===id)||(n&&String(i.name).toLowerCase()===n);})||null;
}
function boostItemsGet(p){
  return (boostItemsState[p||'']||[]).map(function(x){return {name:x.name,qty:x.qty,wh:x.wh||''};});
}
function boostItemsSet(p,arr){
  boostItemsState[p||'']=(arr||[]).map(function(x){return {name:x.name,qty:Math.max(1,parseInt(x.qty)||1),wh:x.wh||''};});
  var i=bEl(p,'bo-itemin');if(i)i.value='';
  var q=bEl(p,'bo-itemqty');if(q)q.value='1';
  boostItemsRender(p);
}
function boostItemsDL(p){
  var dl=bEl(p,'bo-itemdl');if(!dl)return;
  dl.innerHTML=(DB.get('warehouse')||[]).slice().sort(function(a,b){return String(a.name).localeCompare(String(b.name),'cs');})
    .map(function(i){return '<option value="'+esc(i.name)+'"></option>';}).join('');
}
function boostItemAdd(p){
  p=p||'';
  var inp=bEl(p,'bo-itemin'),qEl=bEl(p,'bo-itemqty');if(!inp)return;
  var name=inp.value.trim().replace(/\s+/g,' ');
  if(!name){inp.focus();return;}
  var qty=Math.max(1,parseInt(qEl.value)||1);
  var w=boostWhFind(name,'');
  if(w)name=w.name;
  var list=boostItemsState[p];
  var ex=list.find(function(x){return x.name.toLowerCase()===name.toLowerCase();});
  if(ex)ex.qty+=qty;else list.push({name:name,qty:qty,wh:w?w.id:''});
  inp.value='';qEl.value='1';inp.focus();
  boostItemsRender(p);
}
function boostItemDel(p,idx){
  boostItemsState[p||''].splice(idx,1);boostItemsRender(p);
}
function boostItemsRender(p){
  var el=bEl(p,'bo-itemlist');if(!el)return;
  var list=boostItemsState[p||''];
  el.innerHTML=list.length?list.map(function(x,i){
    return '<span class="ht-chip bi-chip'+(x.wh?' wh':'')+'"><b>'+x.qty+'×</b> '+esc(x.name)+
      '<small>'+(x.wh?'SKLAD':'VLASTNÍ')+'</small>'+
      '<button type="button" onclick="boostItemDel(\''+(p||'')+'\','+i+')" title="Odebrat">✕</button></span>';
  }).join(''):'<span class="bi-empty">// zatím žádné itemy</span>';
}
function boostItemsText(items){
  return (items||[]).map(function(x){return x.qty+'× '+x.name;}).join(', ');
}
function boostItemsHtml(items){
  if(!items||!items.length)return '';
  return '<div class="boost-items"><div class="bi-h">POTŘEBNÉ ITEMY</div><div class="bi-row">'+
    items.map(function(x){
      var w=boostWhFind(x.name,x.wh),cls='',tip='',extra='';
      if(w){
        var ok=(w.qty||0)>=x.qty;cls=ok?' ok':' low';
        tip=' title="Na skladu: '+(w.qty||0)+' ks"';
        if(!ok)extra=' <em>sklad '+(w.qty||0)+'</em>';
      }
      return '<span class="bi-tag'+cls+'"'+tip+'><b>'+x.qty+'×</b> '+esc(x.name)+extra+'</span>';
    }).join('')+'</div></div>';
}

function boostList(tier){
  var list=(DB.get('boosting')||[]).filter(function(b){return tier==='all'||b.tier===tier;});
  return list.sort(function(a,b){
    var d=BOOST_TIERS.indexOf(b.tier)-BOOST_TIERS.indexOf(a.tier);
    return d!==0?d:String(a.name).localeCompare(String(b.name),'cs');
  });
}
function boostCard(b,admin){
  var src=imgSrc(b.img);
  var own=!admin&&b.ownerId&&b.ownerId===currentMemberId;
  var sc=admin?'':'m';
  var srcs=[b.img,b.img2,b.img3].map(imgSrc).filter(Boolean);
  var imgH='<div class="wh-img">'+(srcs.length?'<img class="boost-main" src="'+esc(srcs[0])+'" style="cursor:zoom-in" onclick="boostZoom(this.src)" onerror="this.parentElement.innerHTML=\'<span class=wh-icon>?</span>\'"/>':'<span class="wh-icon">?</span>')+'</div>'+
    (srcs.length>1?'<div class="boost-thumbs">'+srcs.map(function(s){return '<img src="'+esc(s)+'" onclick="boostSwap(this)"/>';}).join('')+'</div>':'');
  return '<div class="wh-item boost-item">'+
    '<span class="boost-tier t-'+String(b.tier).replace('+','p')+'">'+esc(b.tier)+'</span>'+
    imgH+
    '<div class="wh-name">'+esc(b.name)+'</div>'+
    '<div class="boost-stat"><span>MAX RYCHLOST</span><b>'+(b.speed?esc(b.speed)+' MP/H':'—')+'</b></div>'+
    '<div class="boost-stat"><span>HANDLING</span><b>'+(b.handling?esc(b.handling):'—')+'</b></div>'+
    '<div class="boost-stat"><span>CENA</span><b>'+(b.price?money(b.price):'—')+'</b></div>'+
    '<div class="boost-stat"><span>LOKACE</span><b class="boost-loc">'+(b.loc?esc(b.loc):'—')+'</b></div>'+
    '<div class="boost-stat"><span>BACKUP</span><b class="'+(b.backup?'bk-yes':'bk-no')+'">'+(b.backup?'POTŘEBA':'NE')+'</b></div>'+
    boostItemsHtml(b.items)+
    (b.note?'<div class="boost-note">'+esc(b.note)+'</div>':'')+
    (b.addedBy?'<div class="boost-by">// PŘIDAL: '+esc(b.addedBy)+'</div>':'')+
    ((admin||own)?'<div style="display:flex;gap:.4rem;margin-top:.5rem;">'+
      '<button class="btn-pickup" onclick="editBoost(\''+b.id+'\',\''+sc+'\')">✎ UPRAVIT</button>'+
      '<button class="btn-micro del" onclick="delBoost(\''+b.id+'\')">✕</button></div>':'')+
  '</div>';
}

function boostSwap(t){
  var card=t.closest('.boost-item');var m=card&&card.querySelector('.boost-main');
  if(m)m.src=t.src;
}
function boostZoom(src){
  var o=document.createElement('div');o.className='modal-ov';o.style.cursor='zoom-out';
  o.innerHTML='<img src="'+esc(src)+'" style="max-width:92vw;max-height:90vh;object-fit:contain;"/>';
  o.onclick=function(){if(o.parentNode)o.parentNode.removeChild(o);};
  document.body.appendChild(o);
}
function mBoostFilter(t,btn){
  mBoostTier=t;document.querySelectorAll('#mt-boosting .wf').forEach(function(b){b.classList.remove('active');});btn.classList.add('active');renderMemberBoosting();
}
function aBoostFilter(t,btn){
  aBoostTier=t;document.querySelectorAll('#at-boosting .wf').forEach(function(b){b.classList.remove('active');});btn.classList.add('active');renderAdminBoosting();
}
function renderMemberBoosting(){
  var el=document.getElementById('mBoostGrid');if(!el)return;
  var list=boostList(mBoostTier);
  el.innerHTML=list.length?list.map(function(b){return boostCard(b,false);}).join(''):'<div class="empty-s" style="grid-column:1/-1">// Žádná vozidla</div>';
}
function renderAdminBoosting(){
  var el=document.getElementById('aBoostGrid');if(!el)return;
  var list=boostList(aBoostTier);
  el.innerHTML=list.length?list.map(function(b){return boostCard(b,true);}).join(''):'<div class="empty-s" style="grid-column:1/-1">// Žádná vozidla</div>';
}
function bEl(p,n){return document.getElementById((p||'')+n);}
function canEditBoost(b){return !!b&&(isAdmin()||(b.ownerId&&b.ownerId===currentMemberId));}
function previewBoostImg(val,p){
  var el=bEl(p,'bo-preview');if(!el)return;
  var h=['bo-img','bo-img2','bo-img3'].map(function(id){
    var inp=bEl(p,id);var src=imgSrc(inp?inp.value:'');
    return src?'<img src="'+esc(src)+'" style="max-height:76px;max-width:120px;object-fit:contain;" onerror="this.style.display=\'none\'"/>':'';
  }).join('');
  el.innerHTML=h||'—';
}
function toggleBoostForm(p){
  var pn=bEl(p,'boostFormPanel');
  if(pn.classList.contains('hidden')){pn.classList.remove('hidden');}
  else resetBoostForm(p);
}
function resetBoostForm(p){
  editBoostId=null;
  ['bo-name','bo-speed','bo-handling','bo-price','bo-loc','bo-note','bo-img','bo-img2','bo-img3'].forEach(function(i){bEl(p,i).value='';});
  bEl(p,'bo-backup').checked=false;
  bEl(p,'bo-tier').value='D';
  boostItemsSet(p,[]);
  bEl(p,'bo-preview').innerHTML='—';
  setText((p||'')+'boostFormTitle','// NOVÉ VOZIDLO');
  setText((p||'')+'boostSaveBtn','PŘIDAT');
  bEl(p,'boostFormPanel').classList.add('hidden');
}
var GALLERY_URL=(location.origin&&location.origin!=='null')?location.origin+'/':'https://discord.com/';
function boostExtras(imgs){
  return (imgs||[]).slice(1,4).map(function(i){var u=absImg(i);return u?{url:GALLERY_URL,image:{url:u}}:null;}).filter(Boolean);
}
function boostEmbed(title,by,name,tier,speed,loc,backup,note,imgs,price,items){
  imgs=imgs||[];
  var e=rich(C_ORANGE,title,'**'+name+'**',[
    ['🏁 Tier','Tier '+tier],['⚡ Rychlost',speed?speed+' MP/H':'—'],['💰 Cena',price?money(price):'—'],['🛡 Backup',backup?'POTŘEBA':'NE'],
    ['📍 Lokace',loc||'neuvedena'],['🎒 Potřebné itemy',boostItemsText(items),false],['📝 Poznámka',note,false]
  ],{img:imgs[0],big:true,by:by});
  if(imgs.length>1)e.url=GALLERY_URL;
  return e;
}
function saveBoost(p){
  var m=getMember();if(!m)return;
  var name=bEl(p,'bo-name').value.trim();
  var tier=bEl(p,'bo-tier').value;
  var speed=bEl(p,'bo-speed').value.trim();
  var handling=bEl(p,'bo-handling').value.trim();
  var price=parseInt(bEl(p,'bo-price').value)||0;
  var loc=bEl(p,'bo-loc').value.trim();
  var backup=bEl(p,'bo-backup').checked;
  var note=bEl(p,'bo-note').value.trim();
  var imgs=['bo-img','bo-img2','bo-img3'].map(function(i){return bEl(p,i).value.trim();}).filter(Boolean);
  var img=imgs[0]||'',img2=imgs[1]||'',img3=imgs[2]||'';
  var st=bEl(p,'boostStatus');
  if(!name){st.textContent='// ZADEJTE NÁZEV AUTA';return;}
  boostItemAdd(p); // co je napsané v poli itemů a není přidané, se přidá automaticky
  var items=boostItemsGet(p);
  var exPing=pingBox((p||'')+'ping-boost');
  var list=DB.get('boosting')||[];
  var info='"'+name+'" (Tier '+tier+', '+(speed||'?')+' MP/H) — Lokace: '+(loc||'neuvedena')+' — Backup: '+(backup?'POTŘEBA':'ne')+(items.length?' — Itemy: '+boostItemsText(items):'')+(note?' — Poznámka: '+note:'');
  var short=name+' (Tier '+tier+(speed?', '+speed+' MP/H':'')+') · Cena: '+(price?money(price):'neuvedena')+' · Lokace: '+(loc||'neuvedena')+'; Backup: '+(backup?'POTŘEBA':'NE')+(items.length?'; Itemy: '+boostItemsText(items):'')+(note?'; Poznámka: '+note:'');
  if(editBoostId){
    var b=list.find(function(x){return x.id===editBoostId;});
    if(!canEditBoost(b)){toast('Nemáš oprávnění','error');return;}
    b.name=name;b.tier=tier;b.speed=speed;b.handling=handling;b.price=price;b.loc=loc;b.backup=backup;b.note=note;b.img=img;b.img2=img2;b.img3=img3;b.items=items;
    addLog('boost',m.displayName+' upravil vozidlo '+short,{extraPing:exPing,extraEmbeds:boostExtras(imgs),embed:boostEmbed('🚗 VOZIDLO UPRAVENO',m.displayName,name,tier,speed,loc,backup,note,imgs,price,items)});
    toast('Vozidlo upraveno','success');
  }else{
    list.push({id:uid(),name:name,tier:tier,speed:speed,handling:handling,price:price,loc:loc,backup:backup,note:note,items:items,img:img,img2:img2,img3:img3,ownerId:m.id,addedBy:m.displayName});
    addLog('boost',m.displayName+' přidal vozidlo '+short,{extraPing:exPing,extraEmbeds:boostExtras(imgs),embed:boostEmbed('🚗 NOVÉ VOZIDLO',m.displayName,name,tier,speed,loc,backup,note,imgs,price,items)});
    toast(name+' přidáno','success');
  }
  DB.set('boosting',list);
  resetBoostForm(p);
  renderAdminBoosting();renderMemberBoosting();
}
function editBoost(id,p){
  var b=(DB.get('boosting')||[]).find(function(x){return x.id===id;});
  if(!canEditBoost(b))return;
  p=p||'';editBoostId=id;
  bEl(p,'boostFormPanel').classList.remove('hidden');
  bEl(p,'bo-name').value=b.name||'';
  bEl(p,'bo-tier').value=b.tier||'D';
  bEl(p,'bo-speed').value=b.speed||'';
  bEl(p,'bo-handling').value=b.handling||'';
  bEl(p,'bo-price').value=b.price||'';
  bEl(p,'bo-loc').value=b.loc||'';
  bEl(p,'bo-backup').checked=!!b.backup;
  bEl(p,'bo-note').value=b.note||'';
  bEl(p,'bo-img').value=b.img||'';
  bEl(p,'bo-img2').value=b.img2||'';
  bEl(p,'bo-img3').value=b.img3||'';
  boostItemsSet(p,b.items||[]);
  previewBoostImg('',p);
  setText(p+'boostFormTitle','// UPRAVIT VOZIDLO');
  setText(p+'boostSaveBtn','ULOŽIT ZMĚNY');
  bEl(p,'boostFormPanel').scrollIntoView({behavior:'smooth',block:'center'});
}
function delBoost(id){
  var list=DB.get('boosting')||[];var b=list.find(function(x){return x.id===id;});
  if(!canEditBoost(b)||!confirm('Smazat vozidlo "'+b.name+'"?'))return;
  DB.set('boosting',list.filter(function(x){return x.id!==id;}));
  var dm=getMember();
  addLog('boost',(dm?dm.displayName:'Někdo')+' smazal vozidlo '+b.name,{plain:true,icon:'🗑'});
  toast('Vozidlo smazáno','info');
  renderAdminBoosting();renderMemberBoosting();
}

function heistCard(h,admin){
  var ok=!!h.escaped;
  return '<div class="heist-card '+(ok?'ok':'fail')+'">'+
    '<div class="heist-top"><span class="heist-target">'+esc(h.target)+'</span>'+
      '<span class="heist-chip '+(ok?'ok':'fail')+'">'+(ok?'✓ UJELI':'✗ NEUJELI')+'</span></div>'+
    '<div class="heist-meta"><span>👥 Lidí: <b>'+esc(h.people)+(heistCrewText(h)?' ('+esc(heistCrewText(h))+')':'')+'</b></span><span>💰 Loot: <b>'+esc(h.loot)+'</b></span></div>'+
    '<div class="heist-desc">'+esc(h.desc)+'</div>'+
    '<div class="heist-by">// '+esc(h.memberName)+' — '+esc(h.date)+
      (admin?' <button class="btn-micro del" style="float:right" onclick="delHeist(\''+h.id+'\')">✕ SMAZAT</button>':'')+'</div>'+
  '</div>';
}

function cut(s,n){
  s=String(s);if(s.length<=n)return s;
  var c=s.slice(0,n),sp=c.lastIndexOf(' ');
  if(sp>n*0.6)c=c.slice(0,sp);
  return c.replace(/\s+$/,'')+'…';
}

function splitText(s,n){
  var out=[];s=String(s);
  while(s.length>n){
    var c=s.slice(0,n),sp=Math.max(c.lastIndexOf('\n'),c.lastIndexOf(' '));
    if(sp<n*0.6)sp=n;
    out.push(s.slice(0,sp));s=s.slice(sp).replace(/^\s+/,'');
  }
  out.push(s);return out;
}

function memberLabel(m){var n=rosterNames(m);return n.nick||m.displayName;}
function heistCrewIds(){
  var el=document.getElementById('hs-crew');if(!el)return [];
  return Array.prototype.map.call(el.querySelectorAll('input[type=checkbox]:checked'),function(c){return c.value;});
}
function heistCrewUpdate(){
  var ids=heistCrewIds(),ms=DB.get('members')||[];
  setText('hs-crew-n','('+ids.length+')');
  setText('hs-crew-names',ids.map(function(id){var x=ms.find(function(y){return y.id===id;});return x?memberLabel(x):'?';}).join(', '));
}
function renderHeistCrew(){
  var el=document.getElementById('hs-crew');if(!el)return;
  var me=getMember(),sel;
  if(!el.dataset.init){sel=me?[me.id]:[];el.dataset.init='1';}else sel=heistCrewIds();
  var det=el.querySelector('details');var open=det?det.open:true;
  var ms=(DB.get('members')||[]).slice().sort(function(a,b){return memberLabel(a).localeCompare(memberLabel(b),'cs');});
  el.innerHTML='<details class="pick-det"'+(open?' open':'')+'><summary>👥 Vybrat lidi <span class="pick-count" id="hs-crew-n">(0)</span></summary>'+
    '<div class="pick-list">'+ms.map(function(m){
      var lb=memberLabel(m);
      return '<label class="pick-item"><input type="checkbox" value="'+esc(m.id)+'"'+(sel.indexOf(m.id)!==-1?' checked':'')+' onchange="heistCrewUpdate()"/><span>'+esc(lb)+(lb!==m.displayName?' <em>('+esc(m.displayName)+')</em>':'')+'</span></label>';
    }).join('')+'</div></details><div id="hs-crew-names" class="smsg" style="color:var(--textb);padding:.35rem 0 0;"></div>';
  heistCrewUpdate();
}
function heistCrewText(h){
  if(!h.crew||!h.crew.length)return '';
  var ms=DB.get('members')||[];
  return h.crew.map(function(id){var x=ms.find(function(y){return y.id===id;});return x?memberLabel(x):'(smazaný člen)';}).join(', ');
}

function heistParticipated(h,id){
  return (h.crew&&h.crew.length)?h.crew.indexOf(id)!==-1:h.memberId===id;
}
function submitHeist(){
  var m=getMember();if(!m)return;
  var t=document.getElementById('hs-target').value;
  var detail=document.getElementById('hs-detail').value.trim();
  var crew=heistCrewIds();var people=crew.length;
  var loot=document.getElementById('hs-loot').value.trim();
  var escaped=document.getElementById('hs-escaped').value==='yes';
  var desc=document.getElementById('hs-desc').value.trim();
  var st=document.getElementById('hsStatus');
  if(t==='Jiné'&&!detail){st.style.color='var(--red)';st.textContent='// UPŘESNĚTE, CO SE VYKRÁDALO';return;}
  if(people<1){st.style.color='var(--red)';st.textContent='// VYBERTE ALESPOŇ JEDNOHO ÚČASTNÍKA';return;}
  if(!loot){st.style.color='var(--red)';st.textContent='// ZADEJTE LOOT (nebo napište „nic“)';return;}
  if(!desc){st.style.color='var(--red)';st.textContent='// NAPIŠTE POPIS PRŮBĚHU';return;}
  var target=(t==='Jiné')?detail:(detail?(t+' — '+detail):t);
  var h={id:uid(),memberId:m.id,memberName:m.displayName,target:target,people:people,crew:crew,loot:loot,escaped:escaped,desc:desc,date:nowStr()};
  var crewTxt=heistCrewText(h);
  var list=DB.get('heists')||[];list.push(h);DB.set('heists',list);
  var story=cut(desc,1850);
  if(desc.length>1850)story+='\n*… zkráceno — celý report je na webu (Admin → Heisty)*';
  var storyFields=splitText(story,1000).map(function(part,i){
    return {name:i===0?'📝 Průběh':'\u200b',value:'>>> '+part,inline:false};
  });
  var em={
    title:cut((escaped?'✅ ':'❌ ')+'Heist: '+target,250),
    color:escaped?0x27ae60:0xc0392b,
    fields:[
      {name:'👥 Lidí',value:String(people),inline:true},
      {name:'🏃 Ujeli?',value:escaped?'**Ano**':'**Ne**',inline:true},
      {name:'🧑 Vedl',value:cut(m.displayName,200),inline:true},
      {name:'💰 Loot',value:cut(loot,1000),inline:false},
      {name:'🧑‍🤝‍🧑 Parta',value:cut(crewTxt||'—',1000),inline:false}
    ].concat(storyFields),
    footer:{text:'Heist report'},
    timestamp:new Date().toISOString()
  };
  addLog('heist',m.displayName+' nahlásil heist: '+target+' — '+(escaped?'ujeli':'neujeli')+', lidí: '+people+' ('+crewTxt+'), loot: '+loot+'.',{embed:em,icon:'💎',extraPing:pingBox('ping-heist')});
  ['hs-detail','hs-loot','hs-desc'].forEach(function(i){document.getElementById(i).value='';});
  var cel=document.getElementById('hs-crew');if(cel){cel.dataset.init='';renderHeistCrew();}
  document.getElementById('hs-target').selectedIndex=0;document.getElementById('hs-escaped').value='yes';
  st.style.color='';st.textContent='// REPORT ODESLÁN';setTimeout(function(){st.textContent='';},3000);
  toast('Heist report odeslán ✓','success');
  renderMyHeists();renderAdminHeists();
}
function renderMyHeists(){
  var m=getMember();if(!m)return;
  populateHeistTargets();renderHeistCrew();
  var el=document.getElementById('myHeists');if(!el)return;
  var list=(DB.get('heists')||[]).filter(function(h){return h.memberId===m.id||heistParticipated(h,m.id);});
  el.innerHTML=list.length?list.slice().reverse().map(function(h){return heistCard(h,false);}).join(''):'<div class="empty-s">// Zatím žádný heist</div>';
}
function renderAdminHeists(){
  renderHeistTargets();
  var el=document.getElementById('aHeists');if(!el)return;
  var list=DB.get('heists')||[];
  var ok=list.filter(function(h){return h.escaped;}).length;
  var stats='<div class="heist-stats">'+
    '<div class="inc-sum-card"><div class="inc-sum-title">CELKEM HEISTŮ</div><div class="inc-sum-val acc">'+list.length+'</div></div>'+
    '<div class="inc-sum-card"><div class="inc-sum-title">UJELI</div><div class="inc-sum-val green">'+ok+'</div></div>'+
    '<div class="inc-sum-card"><div class="inc-sum-title">NEUJELI</div><div class="inc-sum-val" style="color:var(--red)">'+(list.length-ok)+'</div></div>'+
  '</div>';
  el.innerHTML=stats+(list.length?list.slice().reverse().map(function(h){return heistCard(h,true);}).join(''):'<div class="empty-s">// Žádné reporty</div>');
}

function getHeistTargets(){
  var l=DB.get('heistTargets');
  return Array.isArray(l)?l:['Banka','Klenotnictví','Obchod','Bobcat'];
}
function populateHeistTargets(){
  var sel=document.getElementById('hs-target');if(!sel)return;
  var cur=sel.value;
  var opts=getHeistTargets().concat(['Jiné']);
  sel.innerHTML=opts.map(function(t){return '<option>'+esc(t)+'</option>';}).join('');
  if(opts.indexOf(cur)!==-1)sel.value=cur;
}
function renderHeistTargets(){
  var el=document.getElementById('heistTargetList');if(!el)return;
  var l=getHeistTargets();
  el.innerHTML=l.map(function(t,i){
    return '<span class="ht-chip">'+esc(t)+'<button title="Odebrat" onclick="delHeistTarget('+i+')">✕</button></span>';
  }).join('')+'<span class="ht-chip fixed">Jiné (vždy)</span>';
}
function addHeistTarget(){
  var inp=document.getElementById('ht-new');var st=document.getElementById('htStatus');
  var v=inp.value.trim();
  function err(m){st.style.color='var(--red)';st.textContent=m;}
  if(!v){err('// ZADEJTE NÁZEV');return;}
  if(v.length>40){err('// MAX. 40 ZNAKŮ');return;}
  var l=getHeistTargets();
  if(v.toLowerCase()==='jiné'||l.some(function(x){return x.toLowerCase()===v.toLowerCase();})){err('// TAKOVÁ KATEGORIE JIŽ EXISTUJE');return;}
  l.push(v);DB.set('heistTargets',l);
  addLog('heist','Admin přidal kategorii heistu: "'+v+'".',{noDiscord:true});
  inp.value='';st.style.color='';st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},2000);
  toast('Kategorie přidána','success');
  renderHeistTargets();populateHeistTargets();
}
function delHeistTarget(i){
  var l=getHeistTargets();var v=l[i];if(v===undefined)return;
  if(!confirm('Odebrat kategorii "'+v+'"? Staré reporty zůstanou beze změny.'))return;
  l.splice(i,1);DB.set('heistTargets',l);
  addLog('heist','Admin odebral kategorii heistu: "'+v+'".',{noDiscord:true});
  toast('Kategorie odebrána','info');
  renderHeistTargets();populateHeistTargets();
}
function delHeist(id){
  var list=DB.get('heists')||[];var h=list.find(function(x){return x.id===id;});
  if(!h||!confirm('Smazat report "'+h.target+'" od '+h.memberName+'?'))return;
  DB.set('heists',list.filter(function(x){return x.id!==id;}));
  addLog('heist','Admin smazal heist report: '+h.target+' ('+h.memberName+').',{noDiscord:true});
  toast('Report smazán','info');renderAdminHeists();renderMyHeists();
}

var LOG_LABELS={roster:'CREW LIST',ev:'VÝDEJ',wh:'SKLAD',task:'ÚKOL',msg:'ZPRÁVA',member:'ČLEN',board:'NÁSTĚNKA',sys:'SYSTÉM',fin:'FINANCE',panic:'PANIC',boost:'BOOSTING',heist:'HEIST',cloth:'OBLEČENÍ',excuse:'OMLUVENKA',report:'HLÁŠENÍ',radio:'VYSÍLAČKA'};
var logCat='all';
function logFilter(cat,btn){
  logCat=cat;document.querySelectorAll('#logFilters .wf').forEach(function(b){b.classList.remove('active');});
  if(btn)btn.classList.add('active');renderLog();
}
function renderLog(){
  syncCats();
  var log=DB.get('syslog')||[];var el=document.getElementById('aLog');
  var rows=[];
  log.forEach(function(e,idx){
    if(logCat==='all'||e.cat===logCat)rows.push({e:e,idx:idx});
  });
  if(!rows.length){el.innerHTML='<div class="empty-s">// Log je prázdný</div>';return;}
  el.innerHTML=rows.map(function(r){
    var e=r.e;
    return '<div class="log-entry">'+
      '<span class="log-time">'+e.time+'</span>'+
      '<span class="log-type '+e.type+'">'+(LOG_LABELS[e.type]||e.type)+'</span>'+
      (e.cat?'<span class="log-type cat">'+esc(CAT[e.cat]||e.cat)+'</span>':'')+
      '<span class="log-actor">'+esc(e.actor||'?')+'</span>'+
      '<span class="log-text">'+esc(e.text)+'</span><button class="btn-micro del" onclick="delLogEntry('+r.idx+')">✕</button></div>';
  }).join('');
}

function clearLog(){if(!confirm('Vymazat celý log?'))return;DB.set('syslog',[]);renderLog();toast('Log vymazán','info');}
function submitExcuse(){
  var m=getMember();if(!m)return;
  var date=document.getElementById('excDate').value;
  var event=document.getElementById('excEvent').value.trim();
  var reason=document.getElementById('excReason').value.trim();
  var length=document.getElementById('excLength').value.trim();
  var note=document.getElementById('excNote').value.trim();
  var st=document.getElementById('excStatus');
  if(!date||!event||!reason){st.textContent='// VYPLŇTE POVINNÁ POLE';return;}
  var excuses=DB.get('excuses')||[];
  excuses.push({id:uid(),memberId:m.id,memberName:m.displayName,date:date,event:event,reason:reason,length:length,note:note,status:'pending',submitted:nowStr()});
  DB.set('excuses',excuses);
  var dp=date.split('-');var dstr=dp.length===3?dp[2]+'. '+dp[1]+'. '+dp[0]:date;
  var tmpl='Dobrý den,\n\noznamuji, že se dne **'+dstr+'** nemohu zúčastnit **'+event+'**.\n\n'+
    'Důvod: **'+reason+'**\n\n'+
    'Předpokládaná délka nepřítomnosti: **'+(length||'neuvedena')+'**\n\n'+
    (note?'Poznámka: '+note+'\n\n':'')+
    'S pozdravem,\n**'+m.displayName+'**';
  addLog('excuse','Člen "'+m.displayName+'" odeslal omluvenku na "'+event+'".',{embedTitle:'✉ OMLUVENKA — '+m.displayName,discordText:tmpl,extraPing:pingBox('ping-exc')});
  ['excDate','excEvent','excReason','excLength','excNote'].forEach(function(i){document.getElementById(i).value='';});
  st.textContent='// ODESLÁNO';setTimeout(function(){st.textContent='';},2500);
  toast('Omluvenka odeslána','success');renderMyExcuses();renderAdminExcuses();
}
function renderMyExcuses(){
  var m=getMember();if(!m)return;
  var excuses=(DB.get('excuses')||[]).filter(function(e){return e.memberId===m.id;});
  var el=document.getElementById('myExcuses');if(!el)return;
  if(!excuses.length){el.innerHTML='<div class="empty-s">// Žádné omluvenky</div>';return;}
  el.innerHTML=excuses.slice().reverse().map(function(e){
    return '<div class="excuse-card excuse-'+e.status+'">'+
      '<div class="excuse-head"><span class="excuse-member">'+esc(e.event)+' — '+esc(e.date)+'</span>'+
      '<span class="excuse-chip '+e.status+'">'+(e.status==='pending'?'ČEKÁ':e.status==='accepted'?'NA VĚDOMÍ':'ZAMÍTNUTO')+'</span></div>'+
      '<div class="excuse-detail">'+esc(e.reason)+'</div>'+
      (e.note?'<div class="excuse-detail" style="color:var(--muted)">'+esc(e.note)+'</div>':'')+
      '<div class="excuse-date-info">Odesláno: '+e.submitted+'</div>'+
    '</div>';
  }).join('');
}

function submitReport(){
  var m=getMember();if(!m)return;
  var body=document.getElementById('reportText').value.trim();
  var st=document.getElementById('reportStatus');
  if(!body){st.textContent='// ZADEJTE ZPRÁVU';return;}
  var reports=DB.get('reports')||[];
  reports.push({id:uid(),memberId:m.id,memberName:m.displayName,body:body,date:nowStr()});
  DB.set('reports',reports);
  addLog('report','Člen "'+m.displayName+'" odeslal hlášení.',{extraPing:joinPings(pingBox('ping-rep'),pickPing('pick-rep')),embed:rich(C_PURPLE,'📄 NOVÉ HLÁŠENÍ','**'+m.displayName+'** odeslal hlášení.',[],{by:m.displayName})});
  document.getElementById('reportText').value='';
  st.textContent='// ODESLÁNO';setTimeout(function(){st.textContent='';},2500);
  toast('Hlášení odesláno','success');renderSentReports();renderAdminReports();
}
function renderSentReports(){
  var m=getMember();if(!m)return;
  var reports=(DB.get('reports')||[]).filter(function(r){return r.memberId===m.id;});
  var el=document.getElementById('mSentReports');if(!el)return;
  if(!reports.length){el.innerHTML='<div class="empty-s">// Žádná odeslána hlášení</div>';return;}
  el.innerHTML=reports.slice().reverse().map(function(r){
    return '<div class="rep-card"><div class="rep-from">// '+r.date+'</div><div class="rep-body">'+esc(r.body)+'</div></div>';
  }).join('');
}

function radioInfoHtml(){
  var next=radioNextChange().text;
  return '<div class="radio-info"><b>⚠ ZMĚNA VYSÍLAČEK</b> Každý den v <b>'+radioTimesText()+'</b> proběhne změna vysílaček (frekvence 100–9999). Nové frekvence se zobrazí tady.<div class="radio-info-next">// PŘÍŠTÍ ZMĚNA: '+next+'</div></div>';
}
function renderMyRadio(){
  var radios=currentRadios();
  var m=getMember();
  var vedeni=m&&isVedeni(m.position);
  var el=document.getElementById('radioDisplay');if(!el)return;
  var rows=[
    {label:'PRIMÁRNÍ',val:radios.primary,color:'var(--acc)'},
    {label:'SEKUNDÁRNÍ',val:radios.secondary,color:'#38bdd8'},
    {label:'AKCE',val:radios.action,color:'var(--green)'}
  ];
  if(m&&m.adminAccess)rows.push({label:'VEDENÍ',val:radios.vedeni,color:'var(--red)'});
  el.innerHTML=radioInfoHtml()+'<div class="radio-grid">'+rows.map(function(r){
    return '<div class="radio-card">'+
      '<div class="radio-label">'+r.label+'</div>'+
      '<div class="radio-freq" style="color:'+r.color+';">'+(r.val||'—')+'</div>'+
      (r.desc?'<div class="radio-desc">'+r.desc+'</div>':'')+
    '</div>';
  }).join('')+'</div>'+(canRegenRadios()?'<div style="margin-top:1rem;"><button class="btn-acc small" onclick="regenRadios()">🎲 VYGENEROVAT NOVÉ FREKVENCE</button></div>':'');
}
// ── KONTAKTY: Crew + Partneři (štítky), telefon s předvyplněnými závorkami ──
var CT_COLORS=['#c49a14','#4a90d9','#27ae60','#e056fd','#e67e22','#1abc9c','#e74c3c','#9b59b6'];
var ctView='crew',ctTagF='all';
function ctTags(){var a=DB.get('contactTags');return Array.isArray(a)?a:[];}
function ctTagById(id){return ctTags().filter(function(t){return t.id===id;})[0]||null;}
function ctColor(t){return t?CT_COLORS[(t.c||0)%CT_COLORS.length]:'';}
function ctEl(id){return document.getElementById(id);}

function phoneFmt(raw){
  var d=String(raw||'').replace(/\D/g,'').slice(0,12);
  if(d.length<=3)return '('+d+')';
  var o='('+d.slice(0,3)+') '+d.slice(3,6);
  if(d.length>6)o+='-'+d.slice(6);
  return o;
}
function phoneDigits(v){return String(v||'').replace(/\D/g,'');}
function phoneMask(el){
  if(!el||el.dataset.mask)return;el.dataset.mask='1';
  function fix(){
    var d=phoneDigits(el.value),v=phoneFmt(d);el.value=v;
    var pos=d.length<=3?1+d.length:v.length;
    try{el.setSelectionRange(pos,pos);}catch(e){}
  }
  el.addEventListener('input',fix);
  el.addEventListener('focus',function(){if(!el.value)el.value='()';setTimeout(fix,0);});
}
window.addEventListener('DOMContentLoaded',function(){phoneMask(ctEl('cPhone'));phoneMask(ctEl('myPhone'));});

function ctCopy(txt){
  txt=String(txt||'');if(!txt)return;
  function ok(){toast('Číslo '+txt+' zkopírováno ✓','success');}
  function fb(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}t.remove();}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
}
function contactsView(v){ctView=v==='partners'?'partners':'crew';renderContacts();}
function ctSetTag(id){ctTagF=id;renderContacts();}

function saveMyPhone(){
  var m=getMember();if(!m)return;
  var members=DB.get('members')||[],me=members.find(function(x){return x.id===m.id;});if(!me)return;
  var d=phoneDigits(ctEl('myPhone').value);
  me.phone=d?phoneFmt(d):'';
  DB.set('members',members);
  setText('myPhoneStatus','// ULOŽENO');setTimeout(function(){setText('myPhoneStatus','');},2000);
  toast(me.phone?'Číslo uloženo ✓':'Číslo odebráno','success');
  renderContacts();
}

function ctAddTag(){
  var m=getMember();
  if(!m||!isAdmin()){toast('Štítky spravuje jen vedení','error');return;}
  var inp=ctEl('ctTagNew'),v=inp.value.trim().replace(/\s+/g,' ');
  if(!v){toast('Zadej název štítku','error');return;}
  if(v.length>24){toast('Název je příliš dlouhý (max. 24 znaků)','error');return;}
  var l=ctTags();
  if(l.some(function(t){return t.name.toLowerCase()===v.toLowerCase();})){toast('Takový štítek už existuje','error');return;}
  l.push({id:uid(),name:v,c:l.length%CT_COLORS.length});
  DB.set('contactTags',l);
  addLog('sys',m.displayName+' vytvořil štítek kontaktů: '+v+'.',{noDiscord:true});
  inp.value='';toast('Štítek "'+v+'" vytvořen','success');renderContacts();
}
function ctDelTag(id){
  if(!isAdmin())return;
  var t=ctTagById(id);if(!t)return;
  function go(){
    DB.set('contactTags',ctTags().filter(function(x){return x.id!==id;}));
    if(ctTagF===id)ctTagF='all';
    toast('Štítek smazán','info');renderContacts();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ŠTÍTEK?',text:esc(t.name)+'<div class="tsc-sub">Kontakty zůstanou, jen přijdou o štítek.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(confirm('Smazat štítek "'+t.name+'"?'))go();
}
function ctEditTag(i,btn){
  var m=getMember();if(!m)return;
  var c=((DB.get('contacts')||{})[m.id]||[])[i];if(!c)return;
  var sel=document.createElement('select');sel.className='ct-tagsel';
  sel.innerHTML='<option value="">— bez štítku —</option>'+ctTags().map(function(t){return '<option value="'+esc(t.id)+'"'+(c.tag===t.id?' selected':'')+'>'+esc(t.name)+'</option>';}).join('');
  btn.replaceWith(sel);sel.focus();
  sel.onchange=function(){
    var contacts=DB.get('contacts')||{};
    if(contacts[m.id]&&contacts[m.id][i]){contacts[m.id][i].tag=sel.value;DB.set('contacts',contacts);}
    renderContacts();
  };
  sel.onblur=function(){renderContacts();};
}

function renderCrewContacts(m){
  var el=ctEl('crewContacts');if(!el)return;
  var inp=ctEl('myPhone');
  if(inp&&document.activeElement!==inp)inp.value=m.phone?phoneFmt(m.phone):'()';
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden;}).sort(function(a,b){
    var d=POSITIONS.indexOf(a.position)-POSITIONS.indexOf(b.position);
    return d!==0?d:String(a.displayName).localeCompare(String(b.displayName),'cs');
  });
  if(!ms.length){el.innerHTML='<div class="empty-s">// Žádní členové</div>';return;}
  el.innerHTML=ms.map(function(x){
    var n=rosterNames(x),nick=n.nick||x.displayName,full=(n.first+' '+n.last).trim();
    var ved=isVedeni(x.position);
    return '<div class="contact-card ct-crew" style="--ct:'+(ved?'var(--acc)':'var(--muted)')+'">'+
      '<div class="ct-hex">'+esc(nick.charAt(0).toUpperCase())+'</div>'+
      '<div class="contact-info">'+
        '<div class="contact-nick"><span class="prof-link" data-prof="'+esc(x.id)+'">'+esc(nick)+'</span> <span class="rs-pos '+(ved?'vedeni':'other')+'">'+esc(x.position)+'</span></div>'+
        (full&&full!==nick?'<div class="contact-name">'+esc(full)+'</div>':'')+
        (x.phone?'<button type="button" class="ct-phone" title="Kliknutím zkopíruješ" data-cp="'+esc(x.phone)+'" onclick="ctCopy(this.dataset.cp)">'+esc(x.phone)+'</button>'
                :'<div class="ct-nophone">číslo nevyplněno</div>')+
      '</div></div>';
  }).join('');
}

function renderPartnerContacts(m){
  var tags=ctTags();
  if(ctTagF!=='all'&&!ctTagById(ctTagF))ctTagF='all';
  var mgr=ctEl('ctTagMgr');
  if(mgr){
    mgr.classList.toggle('hidden',!isAdmin());
    var ch=ctEl('ctTagChips');
    if(ch)ch.innerHTML=tags.length?tags.map(function(t){
      return '<span class="ht-chip" style="border-color:'+ctColor(t)+'">'+esc(t.name)+'<button title="Smazat štítek" onclick="ctDelTag(\''+t.id+'\')">✕</button></span>';
    }).join(''):'<span class="smsg" style="color:var(--text)">Zatím žádné štítky — vytvoř první níže.</span>';
  }
  var sel=ctEl('cTag');
  if(sel&&document.activeElement!==sel){
    var cur=sel.value;
    sel.innerHTML='<option value="">— bez štítku —</option>'+tags.map(function(t){return '<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>';}).join('');
    sel.value=tags.some(function(t){return t.id===cur;})?cur:'';
  }
  var fl=ctEl('ctFilter');
  if(fl)fl.innerHTML=tags.length?'<button class="wf'+(ctTagF==='all'?' active':'')+'" onclick="ctSetTag(\'all\')">VŠE</button>'+tags.map(function(t){
    return '<button class="wf'+(ctTagF===t.id?' active':'')+'" style="--tc:'+ctColor(t)+'" onclick="ctSetTag(\''+t.id+'\')">'+esc(t.name.toUpperCase())+'</button>';
  }).join(''):'';
  var el=ctEl('contactsList');if(!el)return;
  var all=(DB.get('contacts')||{})[m.id]||[];
  var rows=[];all.forEach(function(c,i){if(ctTagF==='all'||c.tag===ctTagF)rows.push({c:c,i:i});});
  if(!rows.length){el.innerHTML='<div class="empty-s">// '+(all.length?'V tomto štítku nikdo není':'Žádné kontakty')+'</div>';return;}
  el.innerHTML=rows.map(function(r){
    var c=r.c,t=ctTagById(c.tag),full=((c.first||'')+' '+(c.last||'')).trim();
    return '<div class="contact-card"'+(t?' style="--ct:'+ctColor(t)+'"':'')+'>'+
      '<div class="ct-hex">'+esc(String(c.nick||'?').charAt(0).toUpperCase())+'</div>'+
      '<div class="contact-info">'+
        '<div class="contact-nick">'+esc(c.nick)+' <button type="button" class="ct-tag'+(t?'':' none')+'" title="Změnit štítek" onclick="ctEditTag('+r.i+',this)">'+(t?esc(t.name):'+ ŠTÍTEK')+'</button></div>'+
        (full?'<div class="contact-name">'+esc(full)+'</div>':'')+
        (c.note?'<div class="ct-note">'+esc(c.note)+'</div>':'')+
        '<button type="button" class="ct-phone" title="Kliknutím zkopíruješ" data-cp="'+esc(c.phone)+'" onclick="ctCopy(this.dataset.cp)">'+esc(c.phone)+'</button>'+
      '</div>'+
      '<button class="btn-micro del" title="Smazat kontakt" onclick="deleteContact('+r.i+')">✕</button>'+
    '</div>';
  }).join('');
}

function renderContacts(){
  var m=getMember();if(!m)return;
  var crew=ctView==='crew';
  var a=ctEl('ctTabCrew'),b=ctEl('ctTabPartners');
  if(a)a.classList.toggle('active',crew);
  if(b)b.classList.toggle('active',!crew);
  var pc=ctEl('ctCrew'),pp=ctEl('ctPartners');
  if(pc)pc.classList.toggle('hidden',!crew);
  if(pp)pp.classList.toggle('hidden',crew);
  renderCrewContacts(m);
  renderPartnerContacts(m);
}

function addContact(){
  var m=getMember();if(!m)return;
  var nick=ctEl('cNick').value.trim();
  var phoneRaw=ctEl('cPhone').value;
  var first=ctEl('cFirst').value.trim();
  var last=ctEl('cLast').value.trim();
  var note=ctEl('cNote').value.trim();
  var tag=ctEl('cTag').value;
  var st=ctEl('contactStatus');
  if(!nick||!phoneDigits(phoneRaw)){st.textContent='// VYPLŇTE POVINNÁ POLE';return;}
  var contacts=DB.get('contacts')||{};
  if(!contacts[m.id])contacts[m.id]=[];
  contacts[m.id].push({nick:nick,phone:phoneFmt(phoneRaw),first:first,last:last,note:note,tag:tag});
  DB.set('contacts',contacts);
  ['cNick','cFirst','cLast','cNote'].forEach(function(i){ctEl(i).value='';});
  ctEl('cPhone').value='()';
  st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},2000);
  toast(nick+' přidán','success');renderContacts();
}
function deleteContact(idx){
  var m=getMember();if(!m)return;
  var contacts=DB.get('contacts')||{};
  if(!contacts[m.id])return;
  contacts[m.id].splice(idx,1);
  DB.set('contacts',contacts);
  toast('Kontakt smazán','info');renderContacts();
}

function populateIncSource(){
  var items=DB.get('warehouse')||[];
  var drugs=items.filter(function(i){return i.cat==='drugs';});
  var sel=document.getElementById('incSource');if(!sel)return;
  var extra=['Zakázka','Loupež','Jiné'];
  sel.innerHTML=drugs.map(function(i){
    return '<option value="'+esc(i.name)+'">'+esc(i.name)+'</option>';
  }).join('')+extra.map(function(s){
    return '<option value="'+s+'">'+s+'</option>';
  }).join('');
}

function submitIncome(){
  var m=getMember();if(!m)return;
  var amount=parseInt(document.getElementById('incAmount').value)||0;
  var source=document.getElementById('incSource').value;
  var note=document.getElementById('incNote').value.trim();
  var st=document.getElementById('incStatus');
  if(!amount||amount<=0){st.textContent='// ZADEJTE ČÁSTKU';return;}
  var incomes=DB.get('incomes')||[];
  incomes.push({
    id:uid(),
    memberId:m.id,
    memberName:m.displayName,
    amount:amount,
    source:source,
    note:note,
    date:nowStr(),
    status:'pending'
  });
  DB.set('incomes',incomes);
  addLog('fin','Člen "'+m.displayName+'" nahlásil příjem $'+amount+' ('+source+').',{extraPing:pingBox('ping-inc'),embed:rich(C_YELLOW,'💵 NAHLÁŠEN PŘÍJEM',null,[['👤 Člen',m.displayName],['💵 Částka',money(amount)],['📦 Zdroj',source]],{by:m.displayName})});
  document.getElementById('incAmount').value='';
  document.getElementById('incNote').value='';
  st.textContent='// ODESLÁNO KE SCHVÁLENÍ';
  setTimeout(function(){st.textContent='';},3000);
  toast('Příjem nahlášen ✓','success');
  renderMyIncomes();
}

function renderMyIncomes(){
  var m=getMember();if(!m)return;
  var incomes=(DB.get('incomes')||[]).filter(function(i){return i.memberId===m.id;});
  var el=document.getElementById('myIncomeList');if(!el)return;

  // Celková statistika člena
  var confirmed=incomes.filter(function(i){return i.status==='confirmed';});
  var totalMy=confirmed.reduce(function(s,i){return s+i.amount;},0);
  var statHtml='<div class="inc-my-stat">'+
    '<div class="inc-stat-label">// TVŮJ CELKOVÝ PŘÍSPĚVEK DO KASY</div>'+
    '<div class="inc-stat-val">$'+totalMy.toLocaleString('cs-CZ')+'</div>'+
  '</div>';

  if(!incomes.length){el.innerHTML=statHtml+'<div class="empty-s">// Žádné záznamy</div>';return;}
  var rows=incomes.slice().reverse().map(function(i){
    var cls=i.status==='confirmed'?'confirmed':i.status==='rejected'?'rejected':'pending';
    var label={confirmed:'✓ POTVRZENO',rejected:'✗ ZAMÍTNUTO',pending:'⏳ ČEKÁ'}[i.status];
    return '<div class="inc-card '+cls+'">'+
      '<div class="inc-card-top">'+
        '<div>'+
          '<span class="inc-source">'+esc(i.source)+'</span>'+
          (i.note?'<span class="inc-note"> — '+esc(i.note)+'</span>':'')+
        '</div>'+
        '<div class="inc-amount">$'+i.amount.toLocaleString('cs-CZ')+'</div>'+
      '</div>'+
      '<div class="inc-card-bot">'+
        '<span class="inc-date">'+i.date+'</span>'+
        '<span class="inc-status '+cls+'">'+label+'</span>'+
      '</div>'+
    '</div>';
  }).join('');
  el.innerHTML=statHtml+rows;
}

function renderAdminIncomes(){
  var incomes=DB.get('incomes')||[];
  var members=DB.get('members')||[];
  var el=document.getElementById('adminIncomePanel');if(!el)return;
  var confirmed=incomes.filter(function(i){return i.status==='confirmed';});
  var pending=incomes.filter(function(i){return i.status==='pending';});
  var totalKasa=confirmed.reduce(function(s,i){return s+i.amount;},0);
  var summary='<div class="inc-summary">'+
    '<div class="inc-sum-card"><div class="inc-sum-title">CELKEM V KASE</div><div class="inc-sum-val green">$'+totalKasa.toLocaleString('cs-CZ')+'</div></div>'+
    '<div class="inc-sum-card"><div class="inc-sum-title">ČEKÁ NA SCHVÁLENÍ</div><div class="inc-sum-val acc">'+pending.length+' záznamů</div></div>'+
  '</div>';

  var memberTotals={};
  confirmed.forEach(function(i){
    if(!memberTotals[i.memberId])memberTotals[i.memberId]={name:i.memberName,total:0};
    memberTotals[i.memberId].total+=i.amount;
  });
  var sorted=Object.values(memberTotals).sort(function(a,b){return b.total-a.total;});
  var leaderboard='<div class="inc-leaderboard"><div class="fa-exp-title">// ŽEBŘÍČEK PŘÍSPĚVKŮ</div>'+
    (sorted.length?sorted.map(function(x,idx){
      return '<div class="inc-rank-row">'+
        '<span class="inc-rank-num">#'+(idx+1)+'</span>'+
        '<span class="inc-rank-name">'+esc(x.name)+'</span>'+
        '<span class="inc-rank-val">$'+x.total.toLocaleString('cs-CZ')+'</span>'+
      '</div>';
    }).join(''):'<div class="empty-s">// Žádné potvrzené příjmy</div>')+
  '</div>';

  var pendingHtml='<div class="inc-pending"><div class="fa-exp-title">// KE SCHVÁLENÍ</div>'+
    (pending.length?pending.slice().reverse().map(function(i){
      return '<div class="inc-card pending">'+
        '<div class="inc-card-top">'+
          '<div>'+
            '<span class="inc-rank-name">'+esc(i.memberName)+'</span>'+
            '<span class="inc-source" style="margin-left:.5rem;">'+esc(i.source)+'</span>'+
            (i.note?'<span class="inc-note"> — '+esc(i.note)+'</span>':'')+
          '</div>'+
          '<div class="inc-amount">$'+i.amount.toLocaleString('cs-CZ')+'</div>'+
        '</div>'+
        '<div class="inc-card-bot">'+
          '<span class="inc-date">'+i.date+'</span>'+
          '<div style="display:flex;gap:.4rem;">'+
            '<button class="btn-acc small" onclick="resolveIncome(\''+i.id+'\',\'confirmed\')">✓ POTVRDIT</button>'+
            '<button class="btn-danger" onclick="resolveIncome(\''+i.id+'\',\'rejected\')">✗ ZAMÍTNOUT</button>'+
            '<button class="btn-micro del" onclick="delIncome(\''+i.id+'\')">✕</button>'+
          '</div>'+
        '</div>'+
      '</div>';
    }).join(''):'<div class="empty-s">// Nic nečeká na schválení</div>')+
  '</div>';

  var historyHtml='<div class="inc-pending" style="margin-top:1rem;"><div class="fa-exp-title">// HISTORIE PŘÍJMŮ</div>'+
    (confirmed.length?confirmed.slice().reverse().map(function(i){
      return '<div class="inc-card confirmed" style="opacity:.8;">'+
        '<div class="inc-card-top">'+
          '<div>'+
            '<span class="inc-rank-name">'+esc(i.memberName)+'</span>'+
            '<span class="inc-source" style="margin-left:.5rem;">'+esc(i.source)+'</span>'+
            (i.note?'<span class="inc-note"> — '+esc(i.note)+'</span>':'')+
          '</div>'+
          '<div class="inc-amount">$'+i.amount.toLocaleString('cs-CZ')+'</div>'+
        '</div>'+
        '<div class="inc-card-bot"><span class="inc-date">'+i.date+'</span><span class="inc-status confirmed">✓ POTVRZENO</span><button class="btn-micro del" onclick="delIncome(\''+i.id+'\')">✕</button></div>'+
      '</div>';
    }).join(''):'<div class="empty-s">// Žádné potvrzené příjmy</div>')+
  '</div>';
  el.innerHTML=summary+leaderboard+pendingHtml+historyHtml;
}

function resolveIncome(id,decision){
  var incomes=DB.get('incomes')||[];
  var item=incomes.find(function(i){return i.id===id;});
  if(!item)return;
  item.status=decision;
  DB.set('incomes',incomes);
  var okI=decision==='confirmed';
  addLog('fin','Admin '+(okI?'potvrdil':'zamítl')+' příjem $'+item.amount+' od "'+item.memberName+'" ('+item.source+').',{embed:rich(okI?C_GREEN:C_RED,okI?'✅ PŘÍJEM POTVRZEN':'❌ PŘÍJEM ZAMÍTNUT',null,[['👤 Člen',item.memberName],['💵 Částka',money(item.amount)],['📦 Zdroj',item.source]],{by:(getMember()?getMember().displayName:'Admin')})});
  toast(decision==='confirmed'?'Příjem potvrzen ✓':'Zamítnuto ✗','info');
  renderAdminIncomes();
  renderAdminFinance();
}

function renderAdminTasks(){
  var el=document.getElementById('aTaskList');if(!el)return;
  var tasks=DB.get('tasks')||{};var members=DB.get('members')||[];var rows=[];
  Object.keys(tasks).forEach(function(mid){
    var mm=members.find(function(x){return x.id===mid;});
    (tasks[mid]||[]).forEach(function(t){rows.push({mid:mid,name:mm?mm.displayName:'(smazaný člen)',t:t});});
  });
  if(!rows.length){el.innerHTML='<div class="empty-s">// Žádné úkoly</div>';return;}
  el.innerHTML=rows.slice().reverse().map(function(r){
    var t=r.t;
    return '<div class="task-card '+t.priority+(t.done?' archived':'')+'">'+
      '<div class="task-top"><span class="task-name">'+esc(t.title)+' → '+esc(r.name)+'</span>'+
      '<div style="display:flex;gap:.5rem;align-items:center;"><span class="pchip '+t.priority+'">'+PRIO[t.priority]+'</span>'+
      '<button class="btn-micro del" onclick="delTaskAdmin(\''+r.mid+'\',\''+t.id+'\')">✕</button></div></div>'+
      '<div class="task-desc">'+esc(t.desc)+'</div>'+
      '<div class="task-meta"><span class="task-date">'+t.date+(t.done?' | '+({splneno:'✓ SPLNĚNO',casti:'~ ČÁSTEČNĚ',nesplneno:'✗ NESPLNĚNO'}[t.resolution]||'ARCHIVOVÁNO'):' | AKTIVNÍ')+'</span></div></div>';
  }).join('');
}

function delTaskAdmin(mid,tid){
  if(!confirm('Smazat úkol?'))return;
  var tasks=DB.get('tasks')||{};
  tasks[mid]=(tasks[mid]||[]).filter(function(t){return t.id!==tid;});
  DB.set('tasks',tasks);
  toast('Úkol smazán','info');renderAdminTasks();
}

function renderAdminMessages(){
  var el=document.getElementById('aMsgList');if(!el)return;
  var msgs=DB.get('messages')||{};var members=DB.get('members')||[];var map={},order=[];
  Object.keys(msgs).forEach(function(mid){
    var mm=members.find(function(x){return x.id===mid;});
    (msgs[mid]||[]).forEach(function(m){
      if(!map[m.id]){map[m.id]={m:m,to:[]};order.push(m.id);}
      map[m.id].to.push(mm?mm.displayName:'?');
    });
  });
  if(!order.length){el.innerHTML='<div class="empty-s">// Žádné odeslané zprávy</div>';return;}
  el.innerHTML=order.slice().reverse().map(function(id){
    var g=map[id],m=g.m;
    var to=g.to.length>3?'VŠICHNI ('+g.to.length+')':g.to.join(', ');
    return '<div class="msg-card"><div style="display:flex;justify-content:space-between;gap:.5rem;"><div class="msg-subject">'+esc(m.subject)+'</div>'+
      '<button class="btn-micro del" onclick="delMsgAdmin(\''+id+'\')">✕</button></div>'+
      '<div class="msg-body">'+esc(m.body)+'</div><div class="msg-from">// OD: '+esc(m.from||'VEDENÍ')+' · KOMU: '+esc(to)+' — '+m.date+'</div></div>';
  }).join('');
}
function delMsgAdmin(id){
  if(!confirm('Smazat zprávu (zmizí i členům)?'))return;
  var msgs=DB.get('messages')||{};
  Object.keys(msgs).forEach(function(mid){msgs[mid]=(msgs[mid]||[]).filter(function(m){return m.id!==id;});});
  DB.set('messages',msgs);
  toast('Zpráva smazána','info');renderAdminMessages();
}
function delExcuse(id){
  if(!confirm('Smazat omluvenku?'))return;
  DB.set('excuses',(DB.get('excuses')||[]).filter(function(e){return e.id!==id;}));
  toast('Omluvenka smazána','info');renderAdminExcuses();
}
function delReport(id){
  if(!confirm('Smazat hlášení?'))return;
  DB.set('reports',(DB.get('reports')||[]).filter(function(r){return r.id!==id;}));
  toast('Hlášení smazáno','info');renderAdminReports();
}
function delIncome(id){
  if(!confirm('Smazat záznam příjmu?'))return;
  DB.set('incomes',(DB.get('incomes')||[]).filter(function(i){return i.id!==id;}));
  toast('Záznam smazán','info');renderAdminIncomes();renderAdminFinance();
}
function delLogEntry(idx){
  var log=DB.get('syslog')||[];
  if(idx<0||idx>=log.length)return;
  log.splice(idx,1);DB.set('syslog',log);renderLog();
}

function rosterNames(m){
  var f=(m.firstName||'').trim(),l=(m.lastName||'').trim();
  if(!f&&!l){var p=String(m.displayName||'').trim().split(/\s+/);f=p[0]||'';l=p.slice(1).join(' ');}
  return {first:f,last:l,nick:(m.nick||'').trim()};
}
var ROSTER_POS=['Mastermind','Overseer','Advisor'];
function canRoster(){var m=getMember();return !!m&&ROSTER_POS.indexOf(m.position)!==-1;}
function renderRoster(admin){
  var el=document.getElementById(admin?'rosterAdmin':'rosterMember');if(!el)return;
  var ctl=admin&&canRoster();
  var bar=ctl?'<div class="fp-ftr" style="margin-bottom:.8rem;"><button class="btn-acc small" onclick="sendRosterToDiscord()">📤 POSLAT NA DISCORD</button><span id="rosterSendStatus" class="smsg"></span></div>':'';
  var note=(admin&&!ctl)?'<div class="radio-info" style="margin-bottom:.8rem;">Strike a návrhy povýšení mohou spravovat jen <b>Mastermind, Overseer a Advisor</b>. Ty ostatní vidí přehled jen pro čtení.</div>':'';
  var members=(DB.get('members')||[]).filter(function(x){return !x.hidden;}).sort(function(a,b){
    var d=POSITIONS.indexOf(a.position)-POSITIONS.indexOf(b.position);
    return d!==0?d:String(a.displayName).localeCompare(String(b.displayName),'cs');
  });
  if(!members.length){el.innerHTML='<div class="empty-s">// Žádní členové</div>';return;}
  var rows=members.map(function(m){
    var n=rosterNames(m);var s=Math.max(0,Math.min(3,parseInt(m.strikes)||0));
    var strike='<div class="rs-strikes s'+s+'">'+[1,2,3].map(function(i){return '<span class="rs-chip'+(i<=s?' on':'')+'">'+i+'</span>';}).join('')+'</div>';
    var promo=m.promo?('<div class="rs-promo"><b>→ '+esc(m.promo.to)+'</b>'+(m.promo.note?'<div class="rs-promo-note">'+esc(m.promo.note)+'</div>':'')+(m.promo.by?'<div class="rs-promo-by">// '+esc(m.promo.by)+(m.promo.date?' — '+esc(m.promo.date):'')+'</div>':'')+'</div>'):'<span class="rs-none">—</span>';
    var act='';
    if(ctl){
      if(m.position==='Mastermind'){act='<td class="rs-act"><span class="rs-none">🔒 Mastermind — bez strike a změny role</span></td>';}
      else{
        act='<td class="rs-act">'+
          '<div class="rs-act-row"><span class="rs-lbl">STRIKE</span><button class="btn-micro" onclick="setStrike(\''+m.id+'\',-1)"'+(s<=0?' disabled':'')+'>−</button><button class="btn-micro del" onclick="setStrike(\''+m.id+'\',1)"'+(s>=3?' disabled':'')+'>+</button></div>'+
          '<div class="rs-act-row"><select class="mc-pos-sel" id="rp-sel-'+m.id+'">'+POSITIONS.filter(function(p){return p!==m.position;}).map(function(p){return '<option'+(m.promo&&m.promo.to===p?' selected':'')+'>'+esc(p)+'</option>';}).join('')+'</select></div>'+
          '<div class="rs-act-row"><input type="text" class="mc-pos-sel" id="rp-note-'+m.id+'" placeholder="Důvod / poznámka" value="'+esc(m.promo?m.promo.note||'':'')+'"/></div>'+
          '<div class="rs-act-row"><button class="btn-acc small" onclick="proposePromo(\''+m.id+'\')">'+(m.promo?'ZMĚNIT NÁVRH':'NAVRHNOUT')+'</button>'+
          (m.promo?'<button class="btn-acc small" onclick="approvePromo(\''+m.id+'\')">✓ POVÝŠIT</button><button class="btn-micro del" onclick="clearPromo(\''+m.id+'\')">✕</button>':'')+'</div></td>';
      }
    }
    return '<tr'+(s>=3?' class="rs-danger"':'')+'>'+
      '<td data-l="Jméno">'+esc(n.first)+'</td>'+
      '<td data-l="Příjmení">'+esc(n.last)+'</td>'+
      '<td data-l="Přezdívka">'+(n.nick?esc(n.nick):'<span class="rs-none">—</span>')+'</td>'+
      '<td data-l="Hodnost"><span class="rs-pos '+(isVedeni(m.position)?'vedeni':'other')+'">'+esc(m.position)+'</span></td>'+
      '<td data-l="Strike">'+strike+'</td>'+
      '<td data-l="Návrh na povýšení">'+promo+'</td>'+act+'</tr>';
  }).join('');
  el.innerHTML=note+bar+'<div class="rs-scroll"><table class="rs-table"><thead><tr><th>JMÉNO</th><th>PŘÍJMENÍ</th><th>PŘEZDÍVKA</th><th>HODNOST</th><th>STRIKE</th><th>NÁVRH NA POVÝŠENÍ</th>'+(ctl?'<th>SPRÁVA</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function rosterTarget(id,namesOnly){
  var members=DB.get('members')||[];var m=members.find(function(x){return x.id===id;});
  if(!m)return null;
  if(!namesOnly){
    if(!canRoster()){toast('Strike a povýšení spravuje jen Mastermind, Overseer a Advisor','error');return null;}
    if(m.position==='Mastermind'){toast('Mastermindovi nelze dát strike ani změnit roli','error');return null;}
  }
  if(!canManage(m)){toast('Mastermind může spravovat jen Mastermind','error');return null;}
  return {members:members,m:m};
}

function sendRosterToDiscord(){
  if(!canRoster()){toast('Odeslat Crew List smí jen Mastermind, Overseer a Advisor','error');return;}
  var members=(DB.get('members')||[]).filter(function(x){return !x.hidden;}).sort(function(a,b){
    var d=POSITIONS.indexOf(a.position)-POSITIONS.indexOf(b.position);
    return d!==0?d:String(a.displayName).localeCompare(String(b.displayName),'cs');
  });
  if(!members.length){toast('Žádní členové','error');return;}
  var lines=members.map(function(m){
    var n=rosterNames(m);var s=Math.max(0,Math.min(3,parseInt(m.strikes)||0));
    var full=(n.first+' '+n.last).trim()||m.displayName;
    return '**'+m.position+'** — '+full+(n.nick?' „'+n.nick+'“':'')+
      '\n└ Strike: '+(s?'⚠️ **'+s+'/3**':'0/3')+(m.promo?' · ⬆️ Návrh: **'+m.promo.to+'**'+(m.promo.note?' ('+m.promo.note+')':''):'');
  });
  var chunks=[],cur='';
  lines.forEach(function(l){
    if((cur+'\n\n'+l).length>3400&&cur){chunks.push(cur);cur=l;}
    else cur=cur?cur+'\n\n'+l:l;
  });
  if(cur)chunks.push(cur);
  var who=rosterWho();
  var embeds=chunks.slice(0,10).map(function(c,i){
    return {title:i===0?'🪪 CREW LIST ('+members.length+')':'🪪 CREW LIST — pokračování',description:c,color:C_BLUE,footer:{text:who+' • '+nowStr()}};
  });
  addLog('roster',who+' odeslal seznam členů na Discord ('+members.length+' členů).',{embed:embeds[0],extraEmbeds:embeds.slice(1)});
  setText('rosterSendStatus','// ODESLÁNO');setTimeout(function(){setText('rosterSendStatus','');},2500);
  toast('Crew List odeslán na Discord','success');
}
function rosterWho(){var a=getMember();return a?a.displayName:'Admin';}
function changeRosterInfo(id){
  var t=rosterTarget(id,true);if(!t)return;
  t.m.firstName=(document.getElementById('fn-'+id).value||'').trim();
  t.m.lastName=(document.getElementById('ln-'+id).value||'').trim();
  t.m.nick=(document.getElementById('nk-'+id).value||'').trim();
  DB.set('members',t.members);
  addLog('member','Admin upravil jméno/příjmení/přezdívku člena "'+t.m.displayName+'".',{noDiscord:true});
  toast('Údaje uloženy','success');renderMemberGrid();
}
function setStrike(id,delta){
  var t=rosterTarget(id);if(!t)return;
  var old=Math.max(0,Math.min(3,parseInt(t.m.strikes)||0));
  var nu=Math.max(0,Math.min(3,old+delta));
  if(nu===old)return;
  t.m.strikes=nu;DB.set('members',t.members);
  var n=rosterNames(t.m);
  addLog('roster',rosterWho()+(delta>0?' udělil strike ':' odebral strike ')+'členovi '+t.m.displayName+' ('+old+' → '+nu+'/3).',{embed:rich(delta>0?(nu>=3?C_RED:C_ORANGE):C_GREEN,delta>0?'⚠️ STRIKE UDĚLEN':'✅ STRIKE ODEBRÁN','**'+t.m.displayName+'**',[
    ['👤 Jméno',(n.first+' '+n.last).trim()||'—'],['🏷 Přezdívka',n.nick||'—'],['🎖️ Hodnost',t.m.position],
    ['⚡ Strike',['—','1/3','2/3','3/3'][nu]+' (dříve '+old+'/3)']],{by:rosterWho()})});
  toast('Strike '+nu+'/3 — '+t.m.displayName,delta>0?'error':'success');
  renderRoster(true);
}
function proposePromo(id){
  var t=rosterTarget(id);if(!t)return;
  var to=document.getElementById('rp-sel-'+id).value;
  var note=(document.getElementById('rp-note-'+id).value||'').trim();
  t.m.promo={to:to,note:note,by:rosterWho(),date:nowStr()};
  DB.set('members',t.members);
  addLog('roster',rosterWho()+' navrhl povýšení: '+t.m.displayName+' ('+t.m.position+' → '+to+')'+(note?' — '+note:'')+'.',{hook:'promo',embed:rich(C_BLUE,'⬆️ NÁVRH NA POVÝŠENÍ','**'+t.m.displayName+'**',[
    ['🎖️ Nyní',t.m.position],['➡️ Navrženo',to],['📝 Důvod',note||'—',false]],{by:rosterWho()})});
  toast('Návrh na povýšení uložen','success');renderRoster(true);
}
function clearPromo(id){
  var t=rosterTarget(id);if(!t||!t.m.promo)return;
  delete t.m.promo;DB.set('members',t.members);
  addLog('roster',rosterWho()+' zrušil návrh na povýšení člena '+t.m.displayName+'.',{hook:'promo',embed:rich(C_GREY,'🚫 NÁVRH NA POVÝŠENÍ ZRUŠEN','**'+t.m.displayName+'**',[['🎖️ Hodnost',t.m.position]],{by:rosterWho()})});
  toast('Návrh zrušen','info');renderRoster(true);
}
function approvePromo(id){
  var t=rosterTarget(id);if(!t||!t.m.promo)return;
  var to=t.m.promo.to;var me=getMember();
  if(to==='Mastermind'&&!(me&&me.position==='Mastermind')){toast('Pozici Mastermind může přidělit jen Mastermind','error');return;}
  if(!confirm('Povýšit "'+t.m.displayName+'" na "'+to+'"?'))return;
  var old=t.m.position;t.m.position=to;syncAdminForPos(t.m,old);delete t.m.promo;
  DB.set('members',t.members);
  addLog('roster',rosterWho()+' povýšil '+t.m.displayName+' ('+old+' → '+to+').',{embed:rich(C_GREEN,'🏅 POVÝŠENÍ','**'+t.m.displayName+'**',[['🎖️ Původní',old],['➡️ Nová hodnost',to]],{by:rosterWho()})});
  toast('Povýšeno na '+to,'success');renderRoster(true);
}

SECTIONS.push({key:'cal',label:'Kalendář akcí'});
LOG_ICONS.cal='📅';LOG_LABELS.cal='KALENDÁŘ';
SECTIONS.push({key:'promo',label:'Crew List — návrhy na povýšení a povýšení'});
LOG_ICONS.promo='⬆️';

function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function parseCz(s){
  var r=/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})(?:[^\d]+(\d{1,2}):(\d{2}))?/.exec(String(s||''));
  if(!r)return null;
  return new Date(+r[3],+r[2]-1,+r[1],+(r[4]||0),+(r[5]||0));
}
function weekKeyOf(d){return getWeekKey(d);}
function agoStr(ts){
  var s=Math.max(0,(Date.now()-ts)/1000);
  if(s<60)return 'teď';
  if(s<3600)return Math.floor(s/60)+' min';
  if(s<86400)return Math.floor(s/3600)+' h';
  return Math.floor(s/86400)+' d';
}
function normS(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function adminActive(){return document.getElementById('adminScreen').classList.contains('active');}
function goTo(scope,key){
  var adm=adminActive();
  if(scope==='a'&&!adm){if(!isAdmin())return;goToAdmin();}
  else if(scope==='m'&&adm){goBackToMember();}
  goNav(scope,key);
}

function injectUX(){
  if(document.getElementById('palette'))return;
  var tools='<span class="sb-tools"><button class="tb" title="Hledat (Ctrl+K)" aria-label="Hledat" onclick="openPalette()">🔍</button>'+
    '<button class="tb bell" title="Upozornění" aria-label="Upozornění" onclick="toggleNotif(event)">🔔<i class="bell-n"></i></button></span>';
  document.querySelectorAll('.sidebar .sb-logo').forEach(function(l){l.insertAdjacentHTML('beforeend',tools);});
  document.querySelectorAll('.sidebar .sb-foot').forEach(function(f){f.insertAdjacentHTML('afterbegin',tools);});
  var p=document.createElement('div');p.id='palette';p.className='pal-ov';
  p.innerHTML='<div class="pal-box"><input id="palInput" class="pal-in" type="text" placeholder="Hledat záložku, člena, položku skladu, úkol…" autocomplete="off"/><div id="palList" class="pal-list"></div><div class="pal-hint">↑↓ výběr · Enter otevřít · Esc zavřít</div></div>';
  document.body.appendChild(p);
  var n=document.createElement('div');n.id='notifPanel';n.className='notif-panel';document.body.appendChild(n);
  p.addEventListener('mousedown',function(e){if(e.target===p)closePalette();});
  var inp=document.getElementById('palInput');
  inp.addEventListener('input',palRender);
  inp.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){e.preventDefault();palMove(1);}
    else if(e.key==='ArrowUp'){e.preventDefault();palMove(-1);}
    else if(e.key==='Enter'){e.preventDefault();palRun(palSel);}
    else if(e.key==='Escape'){e.preventDefault();closePalette();}
  });
  document.addEventListener('click',function(e){
    var np=document.getElementById('notifPanel');
    if(np&&np.classList.contains('open')&&!np.contains(e.target)&&!e.target.closest('.bell'))closeNotif();
  });
}
document.addEventListener('keydown',function(e){
  if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==='k'&&currentMemberId){
    e.preventDefault();
    var pal=document.getElementById('palette');
    if(pal&&pal.classList.contains('open'))closePalette();else openPalette();
  }
});

var palSel=0,palRes=[];
function palIndex(){
  var adm=adminActive(),scope=adm?'a':'m',out=[];
  menuItems(adm?'admin':'member').forEach(function(it){
    if(it.btn.classList.contains('hidden'))return;
    var nl=it.btn.querySelector('.nl');
    out.push({g:'ZÁLOŽKA',icon:it.icon,t:nl?nl.textContent:it.def,s:'',run:function(){it.btn.click();}});
  });
  out.push({g:'AKCE',icon:'🚪',t:'Odhlásit',s:'',run:function(){goBack();}});
  var members=DB.get('members')||[];
  members.forEach(function(x){
    var nm=[x.firstName,x.lastName].filter(Boolean).join(' ');
    out.push({g:'ČLEN',icon:'👤',t:x.displayName,s:[x.position,nm,x.nick].filter(Boolean).join(' · '),run:function(){goTo(scope,adm?'members':'roster');}});
  });
  (DB.get('warehouse')||[]).forEach(function(i){
    out.push({g:'SKLAD',icon:'📦',t:i.name,s:i.qty+' ks',run:function(){
      goTo(scope,'warehouse');
      setTimeout(function(){
        var inp=document.querySelector((scope==='a'?'#at-warehouse':'#mt-warehouse')+' .wh-search');
        if(inp)inp.value=i.name;whSearch(scope,i.name);
      },60);
    }});
  });
  (DB.get('board')||[]).slice().reverse().forEach(function(p){
    out.push({g:'OZNÁMENÍ',icon:'📣',t:p.title,s:p.author||'',run:function(){goTo(scope,'board');}});
  });
  var tasks=DB.get('tasks')||{};
  Object.keys(tasks).forEach(function(mid){
    if(!adm&&mid!==currentMemberId)return;
    var who=members.find(function(x){return x.id===mid;});
    (tasks[mid]||[]).forEach(function(t){out.push({g:'ÚKOL',icon:'📋',t:t.title,s:(adm&&who?who.displayName+' · ':'')+(t.done?'hotovo':'otevřený'),run:function(){goTo(scope,'tasks');}});});
  });
  var msgs=DB.get('messages')||{},seen={};
  Object.keys(msgs).forEach(function(mid){
    if(!adm&&mid!==currentMemberId)return;
    (msgs[mid]||[]).forEach(function(x){if(seen[x.id])return;seen[x.id]=1;out.push({g:'ZPRÁVA',icon:'💬',t:x.subject,s:x.date||'',run:function(){goTo(scope,'messages');}});});
  });
  (DB.get('events')||[]).forEach(function(e){
    var d=evStart(e);if(!d)return;
    out.push({g:'AKCE',icon:'📅',t:e.title,s:fmtEv(d),run:function(){goTo(scope,'calendar');}});
  });
  if(adm){
    (DB.get('heists')||[]).forEach(function(h){out.push({g:'HEIST',icon:'💎',t:h.target,s:(h.memberName||'')+' · '+(h.date||''),run:function(){goTo('a','heists');}});});
  }
  return out;
}
function openPalette(){
  if(!currentMemberId)return;
  injectUX();
  var ov=document.getElementById('palette');ov.classList.add('open');
  var inp=document.getElementById('palInput');inp.value='';
  palRender();setTimeout(function(){inp.focus();},30);
}
function closePalette(){var ov=document.getElementById('palette');if(ov)ov.classList.remove('open');}
function palRender(){
  var q=normS(document.getElementById('palInput').value).trim();
  var idx=palIndex(),res=[];
  if(!q){res=idx.filter(function(x){return x.g==='ZÁLOŽKA'||(x.g==='AKCE'&&x.icon==='🚪');});}
  else{
    idx.forEach(function(x){
      var tn=normS(x.t),sn=normS(x.s),sc=0;
      if(tn.indexOf(q)===0)sc=4;else if(tn.indexOf(' '+q)!==-1)sc=3;else if(tn.indexOf(q)!==-1)sc=2;else if(sn.indexOf(q)!==-1)sc=1;
      if(sc){x.sc=sc;res.push(x);}
    });
    res.sort(function(a,b){return b.sc-a.sc;});
  }
  palRes=res.slice(0,40);palSel=0;
  var l=document.getElementById('palList');
  l.innerHTML=palRes.length?palRes.map(function(x,i){
    return '<div class="pal-it'+(i===0?' sel':'')+'" onmousemove="palHover('+i+')" onclick="palRun('+i+')"><span class="pal-ic">'+esc(x.icon)+'</span><span class="pal-t">'+esc(x.t)+(x.s?'<small>'+esc(x.s)+'</small>':'')+'</span><span class="pal-g">'+x.g+'</span></div>';
  }).join(''):'<div class="empty-s">// Nic nenalezeno</div>';
}
function palHover(i){if(i===palSel)return;palSel=i;palMark();}
function palMark(){
  var its=document.querySelectorAll('#palList .pal-it');
  its.forEach(function(e,i){e.classList.toggle('sel',i===palSel);});
  if(its[palSel])its[palSel].scrollIntoView({block:'nearest'});
}
function palMove(d){if(!palRes.length)return;palSel=(palSel+d+palRes.length)%palRes.length;palMark();}
function palRun(i){var it=palRes[i];if(!it)return;closePalette();it.run();}

// ════════════ CENTRUM UPOZORNĚNÍ ════════════
var NOTIF_MAX=60;
function notifData(){var d=DB.get('notif_'+currentMemberId);return d&&d.items?d:{items:[],ids:[]};}
function notifSave(d){d.items=d.items.slice(0,NOTIF_MAX);d.ids=d.ids.slice(-800);DB.set('notif_'+currentMemberId,d);}
function notifSources(m){
  var out=[];
  var tasks=(DB.get('tasks')||{})[m.id]||[];
  tasks.forEach(function(t){out.push({id:'t_'+t.id,icon:'📋',title:'Nový úkol',text:t.title,go:['m','tasks'],ts:(parseCz(t.date)||new Date()).getTime()});});
  ((DB.get('messages')||{})[m.id]||[]).forEach(function(x){out.push({id:'m_'+x.id,icon:'💬',title:'Nová zpráva',text:x.subject,go:['m','messages'],ts:(parseCz(x.date)||new Date()).getTime()});});
  (DB.get('board')||[]).forEach(function(p){
    if(p.author===m.displayName)return;
    out.push({id:'b_'+p.id,icon:p.type==='urgent'?'🚨':'📣',title:p.type==='confirm'?'Oznámení k potvrzení':'Nové oznámení',text:p.title,go:['m','board'],ts:(parseCz(p.date)||new Date()).getTime()});
  });
  (DB.get('ooc')||[]).forEach(function(p){
    if(p.authorId===m.id)return;
    out.push({id:'o_'+p.id,icon:p.type==='urgent'?'🚨':'🗨',title:'Nové OOC oznámení',text:p.title,go:['m','ooc'],ts:(parseCz(p.date)||new Date()).getTime()});
  });
  var now=Date.now();
  (DB.get('events')||[]).forEach(function(e){
    var d=evStart(e);if(!d)return;
    if(e.by!==m.id)out.push({id:'e_'+e.id,icon:'📅',title:'Nová akce',text:e.title+' — '+fmtEv(d),go:['m','calendar'],ts:now});
    var diff=d.getTime()-now;
    if(diff>-600000&&diff<3600000&&(e.rsvp||{})[m.id]!=='no')out.push({id:'rem_'+e.id,icon:'⏰',title:'Za chvíli začíná',text:e.title+' ('+untilStr(d)+')',go:['m','calendar'],ts:now});
  });
  if(m.adminAccess){
    (DB.get('heists')||[]).forEach(function(h){if(h.memberId!==m.id)out.push({id:'h_'+h.id,icon:h.escaped?'💎':'❌',title:'Nový heist report',text:(h.memberName||'')+' — '+h.target,go:['a','heists'],ts:(parseCz(h.date)||new Date()).getTime()});});
    (DB.get('excuses')||[]).forEach(function(x){if(x.memberId!==m.id&&x.status==='pending')out.push({id:'x_'+x.id,icon:'📝',title:'Nová omluvenka',text:(x.memberName||'')+(x.event?' — '+x.event:''),go:['a','excuses'],ts:(parseCz(x.submitted)||new Date()).getTime()});});
    (DB.get('reports')||[]).forEach(function(r){if(r.memberId!==m.id)out.push({id:'r_'+r.id,icon:'📢',title:'Nové hlášení',text:(r.memberName||'')+': '+String(r.body||'').slice(0,60),go:['a','reports'],ts:(parseCz(r.date)||new Date()).getTime()});});
    (DB.get('incomes')||[]).forEach(function(i){if(i.memberId!==m.id&&i.status==='pending')out.push({id:'i_'+i.id,icon:'💰',title:'Příjem ke schválení',text:(i.memberName||'')+' — $'+i.amount,go:['a','incomes'],ts:(parseCz(i.date)||new Date()).getTime()});});
  }
  return out;
}
function notifSync(){
  var m=getMember();if(!m||m.panic||m.hidden)return;
  var raw=DB.get('notif_'+m.id);var first=!raw;
  var d=(raw&&raw.items)?raw:{items:[],ids:[]};
  var known={};d.ids.forEach(function(i){known[i]=1;});
  var fresh=notifSources(m).filter(function(s){return !known[s.id];});
  if(fresh.length){
    fresh.forEach(function(s){
      d.ids.push(s.id);
      d.items.push({id:s.id,icon:s.icon,title:s.title,text:s.text,go:s.go,ts:s.ts,read:first});
    });
    d.items.sort(function(a,b){return b.ts-a.ts;});
    notifSave(d);
    if(!first){
      if(fresh.length<=3)fresh.forEach(function(f){toast('🔔 '+f.title+': '+f.text,'info',4500);});
      else toast('🔔 '+fresh.length+' nových upozornění','info',4500);
      notifBeep();
    }
  }
  notifRender();
}
function notifBeep(){
  if(lsGet('tsc_mute')==='1')return;
  try{
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    var ac=window._tscAC||(window._tscAC=new C());
    if(ac.state==='suspended')ac.resume();
    [660,880].forEach(function(f,i){
      var o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;o.connect(g);g.connect(ac.destination);
      var t=ac.currentTime+i*.14;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.2);
      o.start(t);o.stop(t+.22);
    });
  }catch(e){}
}
function notifRender(){
  if(!currentMemberId)return;
  var hm=getMember();document.querySelectorAll('.bell').forEach(function(b){b.style.display=(hm&&hm.hidden)?'none':'';});
  var d=notifData();var un=d.items.filter(function(i){return !i.read;}).length;
  document.querySelectorAll('.bell-n').forEach(function(b){b.textContent=un>9?'9+':un;b.classList.toggle('on',un>0);});
  document.querySelectorAll('.bell').forEach(function(b){b.classList.toggle('ring',un>0);});
  document.title=(un?'('+un+') ':'')+'THE STRIKERS CREW';
  var p=document.getElementById('notifPanel');if(!p)return;
  var mute=lsGet('tsc_mute')==='1';
  p.innerHTML='<div class="np-head"><span>// UPOZORNĚNÍ</span><span class="np-act"><button onclick="notifToggleSound()" title="Zvuk">'+(mute?'🔇':'🔊')+'</button><button onclick="notifReadAll()">PŘEČTENO</button><button onclick="notifClear()">VYMAZAT</button></span></div>'+
    '<div class="np-list">'+(d.items.length?d.items.slice(0,40).map(function(n,i){
      return '<div class="np-it'+(n.read?'':' un')+'" onclick="notifGo('+i+')"><span class="np-ic">'+esc(n.icon)+'</span><div class="np-tx"><div class="np-t">'+esc(n.title)+'</div><div class="np-s">'+esc(n.text||'')+'</div></div><span class="np-ago">'+agoStr(n.ts)+'</span></div>';
    }).join(''):'<div class="empty-s">// Žádná upozornění</div>')+'</div>';
}
function toggleNotif(e){
  if(e)e.stopPropagation();
  injectUX();
  var p=document.getElementById('notifPanel');
  if(p.classList.contains('open'))closeNotif();
  else{notifRender();p.classList.add('open');}
}
function closeNotif(){
  var p=document.getElementById('notifPanel');if(!p||!p.classList.contains('open'))return;
  p.classList.remove('open');notifReadAll(true);
}
function notifReadAll(silent){
  var d=notifData();var ch=false;
  d.items.forEach(function(i){if(!i.read){i.read=true;ch=true;}});
  if(ch)notifSave(d);
  notifRender();
}
function notifClear(){var d=notifData();d.items=[];notifSave(d);notifRender();}
function notifToggleSound(){
  var mute=lsGet('tsc_mute')==='1';lsSet('tsc_mute',mute?'0':'1');
  if(mute)notifBeep();
  notifRender();
}
function notifGo(i){
  var d=notifData();var n=d.items[i];if(!n)return;
  if(!n.read){n.read=true;notifSave(d);}
  var p=document.getElementById('notifPanel');if(p)p.classList.remove('open');
  notifRender();
  if(n.go)goTo(n.go[0],n.go[1]);
}

var calMonth=null,calSel=null;
var EV_TYPES={heist:['HEIST','#c0392b'],meeting:['SCHŮZKA','#4a90d9'],training:['TRÉNINK','#27ae60'],other:['JINÉ','#c49a14']};
var DAYS_CZ=['Ne','Po','Út','St','Čt','Pá','So'];
var MONTHS_CZ=['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];
function pad2(n){return ('0'+n).slice(-2);}
function evStart(e){var r=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(e&&e.start||'');return r?new Date(+r[1],+r[2]-1,+r[3],+r[4],+r[5]):null;}
function ymd(d){return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());}
function fmtEv(d){return DAYS_CZ[d.getDay()]+' '+d.getDate()+'. '+(d.getMonth()+1)+'. '+d.getFullYear()+' · '+pad2(d.getHours())+':'+pad2(d.getMinutes());}
function untilStr(d){
  var ms=d.getTime()-Date.now();
  if(ms<0)return ms>-7200000?'probíhá':'proběhlo';
  var mi=Math.round(ms/60000);if(mi<60)return 'za '+mi+' min';
  var h=Math.round(mi/60);if(h<48)return 'za '+h+' h';
  return 'za '+Math.round(h/24)+' dní';
}
function evCard(e,scope,m,members){
  var t=EV_TYPES[e.type]||EV_TYPES.other,d=evStart(e),r=e.rsvp||{},mine=r[m.id];
  var names=function(v){return members.filter(function(x){return r[x.id]===v;}).map(function(x){return esc(x.displayName);});};
  var yes=names('yes'),mb=names('maybe'),no=names('no');
  var pending=members.length-yes.length-mb.length-no.length;
  var past=d.getTime()<Date.now()-2*3600000;
  return '<div class="ev-card" style="border-left-color:'+t[1]+'">'+
    '<div class="ev-top"><span class="ev-type" style="color:'+t[1]+';border-color:'+t[1]+'">'+t[0]+'</span><span class="ev-when">'+fmtEv(d)+'</span><span class="ev-until">'+untilStr(d)+'</span>'+
    (scope==='a'?'<button class="btn-micro del" style="margin-left:auto" onclick="delEvent(\''+e.id+'\')">✕</button>':'')+'</div>'+
    '<div class="ev-title">'+esc(e.title)+'</div>'+
    (e.place?'<div class="ev-meta">📍 '+esc(e.place)+'</div>':'')+
    (e.note?'<div class="ev-note">'+esc(e.note)+'</div>':'')+
    (past?'':'<div class="ev-rsvp">'+[['yes','✓ ZÚČASTNÍM SE'],['maybe','? MOŽNÁ'],['no','✕ NEMOHU']].map(function(p){
      return '<button class="rsvp '+p[0]+(mine===p[0]?' on':'')+'" onclick="rsvpEvent(\''+e.id+'\',\''+p[0]+'\')">'+p[1]+'</button>';}).join('')+'</div>')+
    '<div class="ev-who">'+
      '<div><b class="y">✓ '+yes.length+'</b> '+(yes.join(', ')||'—')+'</div>'+
      (mb.length?'<div><b class="m">? '+mb.length+'</b> '+mb.join(', ')+'</div>':'')+
      (no.length?'<div><b class="n">✕ '+no.length+'</b> '+no.join(', ')+'</div>':'')+
      '<div class="ev-pend">bez odpovědi: '+pending+'</div>'+
    '</div></div>';
}
function renderCalendar(scope){
  var el=document.getElementById('calBody'+(scope==='a'?'A':'M'));if(!el)return;
  var m=getMember();if(!m)return;
  if(scope==='a'){var ed=document.getElementById('evDate');if(ed&&!ed.value)ed.value=ymd(new Date());}
  var members=DB.get('members')||[];
  var evs=(DB.get('events')||[]).filter(function(e){return evStart(e);}).sort(function(x,y){return evStart(x)-evStart(y);});
  if(!calMonth){var n=new Date();calMonth=new Date(n.getFullYear(),n.getMonth(),1);}
  var y=calMonth.getFullYear(),mo=calMonth.getMonth();
  var offset=(new Date(y,mo,1).getDay()+6)%7,days=new Date(y,mo+1,0).getDate();
  var byDay={};evs.forEach(function(e){var k=ymd(evStart(e));(byDay[k]=byDay[k]||[]).push(e);});
  var todayK=ymd(new Date()),cells='';
  for(var i=0;i<offset;i++)cells+='<div class="cal-d empty"></div>';
  for(var d=1;d<=days;d++){
    var k=y+'-'+pad2(mo+1)+'-'+pad2(d),de=byDay[k]||[];
    cells+='<div class="cal-d'+(k===todayK?' today':'')+(k===calSel?' sel':'')+(de.length?' has':'')+'" onclick="calPick(\''+k+'\',\''+scope+'\')"><span class="cal-n">'+d+'</span><span class="cal-dots">'+
      de.slice(0,4).map(function(e){return '<i style="background:'+(EV_TYPES[e.type]||EV_TYPES.other)[1]+'"></i>';}).join('')+'</span></div>';
  }
  var grid='<div class="cal-grid-wrap"><div class="cal-head"><button class="btn-micro" onclick="calNav(-1,\''+scope+'\')">‹</button><span class="cal-mt">'+MONTHS_CZ[mo].toUpperCase()+' '+y+'</span><button class="btn-micro" onclick="calNav(1,\''+scope+'\')">›</button><button class="btn-micro" onclick="calToday(\''+scope+'\')">DNES</button></div>'+
    '<div class="cal-grid">'+['PO','ÚT','ST','ČT','PÁ','SO','NE'].map(function(x){return '<div class="cal-wd">'+x+'</div>';}).join('')+cells+'</div>'+
    '<div class="cal-legend">'+Object.keys(EV_TYPES).map(function(k){return '<span><i style="background:'+EV_TYPES[k][1]+'"></i>'+EV_TYPES[k][0]+'</span>';}).join('')+'</div></div>';
  var now=Date.now(),html='';
  if(calSel){
    var p=calSel.split('-');
    html+='<div class="sh">// AKCE — '+(+p[2])+'. '+(+p[1])+'. '+p[0]+' <a class="cal-clear" onclick="calPick(null,\''+scope+'\')">× zrušit výběr</a></div>';
    var l=byDay[calSel]||[];
    html+=l.length?l.map(function(e){return evCard(e,scope,m,members);}).join(''):'<div class="empty-s">// Tento den nic neplánujeme</div>';
  }else{
    var up=evs.filter(function(e){return evStart(e).getTime()>=now-2*3600000;});
    var pastL=evs.filter(function(e){return evStart(e).getTime()<now-2*3600000;}).slice(-5).reverse();
    html+='<div class="sh">// NADCHÁZEJÍCÍ AKCE ('+up.length+')</div>';
    html+=up.length?up.map(function(e){return evCard(e,scope,m,members);}).join(''):'<div class="empty-s">// Žádné naplánované akce</div>';
    if(pastL.length)html+='<div class="sh">// PROBĚHLÉ</div><div class="ev-past">'+pastL.map(function(e){return evCard(e,scope,m,members);}).join('')+'</div>';
  }
  el.innerHTML='<div class="cal-layout">'+grid+'<div class="ev-list">'+html+'</div></div>';
}
function calNav(dir,scope){calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+dir,1);calSel=null;renderCalendar(scope);}
function calToday(scope){var n=new Date();calMonth=new Date(n.getFullYear(),n.getMonth(),1);calSel=null;renderCalendar(scope);}
function calPick(k,scope){calSel=(k===null||calSel===k)?null:k;renderCalendar(scope);}
function rsvpEvent(id,val){
  var m=getMember();if(!m)return;
  var evs=DB.get('events')||[];var e=evs.find(function(x){return x.id===id;});if(!e)return;
  e.rsvp=e.rsvp||{};
  if(e.rsvp[m.id]===val)delete e.rsvp[m.id];else e.rsvp[m.id]=val;
  DB.set('events',evs);
  renderCalendar('m');renderCalendar('a');
  toast(e.rsvp[m.id]?'Odpověď uložena':'Odpověď zrušena','success');
}
function addEvent(){
  var m=getMember();if(!m||!m.adminAccess)return;
  var title=document.getElementById('evTitle').value.trim();
  var type=document.getElementById('evType').value;
  var date=document.getElementById('evDate').value;
  var time=document.getElementById('evTime').value;
  var place=document.getElementById('evPlace').value.trim();
  var note=document.getElementById('evNote').value.trim();
  var st=document.getElementById('evStatus');
  if(!title||!date||!time){st.style.color='var(--red)';st.textContent='// VYPLŇTE NÁZEV, DATUM A ČAS';return;}
  var evs=DB.get('events')||[];
  evs.push({id:uid(),title:title,type:type,start:date+'T'+time,place:place,note:note,by:m.id,byName:m.displayName,rsvp:{}});
  DB.set('events',evs);
  var d=evStart(evs[evs.length-1]);
  var tp=EV_TYPES[type]||EV_TYPES.other;
  addLog('cal',m.displayName+' naplánoval akci "'+title+'" ('+fmtEv(d)+').',{embed:rich(parseInt(tp[1].slice(1),16),'📅 NOVÁ AKCE V KALENDÁŘI','**'+title+'**',[
    ['🏷 Typ',tp[0]],['🕒 Kdy',fmtEv(d)],['📍 Místo',place||'neuvedeno'],['🧑 Naplánoval',m.displayName],['📝 Poznámka',note,false]],{by:m.displayName})});
  ['evTitle','evPlace','evNote'].forEach(function(i){document.getElementById(i).value='';});
  st.style.color='';st.textContent='// AKCE NAPLÁNOVÁNA';setTimeout(function(){st.textContent='';},2500);
  toast('Akce naplánována','success');
  renderCalendar('a');renderCalendar('m');
}
function delEvent(id){
  if(!confirm('Smazat tuto akci?'))return;
  DB.set('events',(DB.get('events')||[]).filter(function(e){return e.id!==id;}));
  toast('Akce smazána','info');renderCalendar('a');renderCalendar('m');
}

var statsRange='all';
function inRange(d){
  if(statsRange==='all')return true;
  if(!d)return false;
  return Date.now()-d.getTime()<=(+statsRange)*86400000;
}
function stUsd(n){return '$'+Number(n||0).toLocaleString('cs-CZ');}
function stK(n){return n>=1000?(Math.round(n/100)/10)+'k':String(n);}
function stBars(rows,fmt){
  if(!rows.length)return '<div class="empty-s">// Žádná data</div>';
  var max=Math.max.apply(null,rows.map(function(r){return r.v;}).concat([1]));
  return '<div class="st-bars">'+rows.map(function(r){
    return '<div class="st-br"><span class="st-bl" title="'+esc(r.l)+'">'+esc(r.l)+'</span><div class="st-bt"><div class="st-bf '+(r.c||'')+'" style="width:'+Math.max(2,r.v/max*100)+'%"></div></div><span class="st-bv">'+(fmt?fmt(r.v):r.v)+(r.x?'<small>'+esc(r.x)+'</small>':'')+'</span></div>';
  }).join('')+'</div>';
}
function stDonut(ok,bad){
  var t=ok+bad,C=2*Math.PI*40,a=t?ok/t*C:0;
  return '<svg viewBox="0 0 120 120" class="st-donut"><circle cx="60" cy="60" r="40" fill="none" stroke="#c0392b" stroke-width="16" opacity="'+(t?1:.15)+'"/>'+
    '<circle cx="60" cy="60" r="40" fill="none" stroke="#27ae60" stroke-width="16" stroke-dasharray="'+a+' '+(C-a)+'" transform="rotate(-90 60 60)"/>'+
    '<text x="60" y="60" text-anchor="middle" class="st-dt">'+(t?Math.round(ok/t*100):0)+'%</text><text x="60" y="76" text-anchor="middle" class="st-ds">ÚSPĚCH</text></svg>';
}
function stCols(cols,c1,c2){
  var W=320,H=150,pb=22,pt=16,n=cols.length,bw=Math.min(28,(W-20)/n*.6),gap=(W-n*bw)/(n+1);
  var max=Math.max.apply(null,cols.map(function(c){return c.a+(c.b||0);}).concat([1])),sc=(H-pb-pt)/max,y0=H-pb;
  var s='<svg viewBox="0 0 '+W+' '+H+'" class="st-cols"><line x1="0" y1="'+y0+'" x2="'+W+'" y2="'+y0+'" stroke="#2e2e2e"/>';
  cols.forEach(function(c,i){
    var x=gap+i*(bw+gap),ha=c.a*sc,hb=(c.b||0)*sc,tot=c.a+(c.b||0);
    if(c.a)s+='<rect x="'+x+'" y="'+(y0-ha)+'" width="'+bw+'" height="'+ha+'" fill="'+c1+'"/>';
    if(c.b)s+='<rect x="'+x+'" y="'+(y0-ha-hb)+'" width="'+bw+'" height="'+hb+'" fill="'+c2+'"/>';
    if(tot)s+='<text x="'+(x+bw/2)+'" y="'+(y0-ha-hb-3)+'" text-anchor="middle" class="st-cv">'+(c.t!==undefined?c.t:tot)+'</text>';
    s+='<text x="'+(x+bw/2)+'" y="'+(H-6)+'" text-anchor="middle" class="st-cl">'+esc(c.l)+'</text>';
  });
  return s+'</svg>';
}
function lastWeeks(n){
  var out=[],now=Date.now();
  for(var i=n-1;i>=0;i--){var d=new Date(now-i*7*86400000),k=weekKeyOf(d);if(!out.length||out[out.length-1].k!==k)out.push({k:k,l:'T'+k.split('W')[1]});}
  return out;
}
function renderStats(){
  var el=document.getElementById('statsBody');if(!el)return;
  var members=DB.get('members')||[];
  var allHeists=DB.get('heists')||[];
  var heists=allHeists.filter(function(h){return inRange(parseCz(h.date));});
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var incAll=(DB.get('incomes')||[]).filter(function(i){return i.status==='confirmed';});
  var payAll=fin.payments||[];
  var pay=payAll.filter(function(p){return inRange(parseCz(p.date));});
  var inc=incAll.filter(function(i){return inRange(parseCz(i.date));});
  var ok=heists.filter(function(h){return h.escaped;}).length,tot=heists.length,bad=tot-ok;
  var sum=function(a){return a.reduce(function(s,x){return s+(+x.amount||0);},0);};
  var money=sum(pay)+sum(inc),expenses=sum(fin.expenses||[]);
  var kpi='<div class="dash st-kpi">'+
    dashCard('💎','HEISTY',tot,ok+' úspěšných / '+bad+' neúspěšných','')+
    dashCard('🎯','ÚSPĚŠNOST',(tot?Math.round(ok/tot*100):0)+'%',tot?'ujeli vs. neujeli':'zatím žádná data',tot&&ok/tot<.5?'warn':'ok')+
    dashCard('💰','PŘÍJMY',stUsd(money),'příspěvky + schválené příjmy','')+
    dashCard('🧾','VÝDAJOVÉ POLOŽKY',stUsd(expenses),'součet všech položek','')+'</div>';

    var wks=lastWeeks(8),hw={},iw={};
  allHeists.forEach(function(h){var d=parseCz(h.date);if(!d)return;var k=weekKeyOf(d);hw[k]=hw[k]||{a:0,b:0};if(h.escaped)hw[k].a++;else hw[k].b++;});
  payAll.forEach(function(p){var k=p.weekKey;if(!k)return;iw[k]=(iw[k]||0)+(+p.amount||0);});
  incAll.forEach(function(i){var d=parseCz(i.date);if(!d)return;var k=weekKeyOf(d);iw[k]=(iw[k]||0)+(+i.amount||0);});
  var heistCols=wks.map(function(w){var v=hw[w.k]||{a:0,b:0};return {l:w.l,a:v.a,b:v.b};});
  var incCols=wks.map(function(w){var v=iw[w.k]||0;return {l:w.l,a:v,b:0,t:stK(v)};});
  // cíle
  var tg={};
  heists.forEach(function(h){var k=String(h.target||'?').split(' — ')[0];tg[k]=tg[k]||{n:0,ok:0};tg[k].n++;if(h.escaped)tg[k].ok++;});
  var tRows=Object.keys(tg).map(function(k){return {l:k,v:tg[k].n,x:' · '+Math.round(tg[k].ok/tg[k].n*100)+'%'};}).sort(function(a,b){return b.v-a.v;}).slice(0,6);
  // členové
  var tasks=DB.get('tasks')||{};
  var rows=members.map(function(x){
    var hc=heists.filter(function(h){return heistParticipated(h,x.id);}).length;
    var led=heists.filter(function(h){return h.memberId===x.id;}).length;
    var tl=tasks[x.id]||[],td=tl.filter(function(t){return t.done;}).length;
    var mny=sum(pay.filter(function(p){return p.memberId===x.id;}))+sum(inc.filter(function(i){return i.memberId===x.id;}));
    var seen=DB.cache['seen_'+x.id];
    return {n:x.displayName,pos:x.position,hc:hc,led:led,td:td,tt:tl.length,mny:mny,seen:(typeof seen==='number')?seen:0};
  }).sort(function(a,b){return b.hc-a.hc||b.mny-a.mny;});
  var earners=rows.filter(function(r){return r.mny>0;}).sort(function(a,b){return b.mny-a.mny;}).slice(0,8).map(function(r){return {l:r.n,v:r.mny,c:'gold'};});
  var hLead=rows.filter(function(r){return r.hc>0;}).slice(0,8).map(function(r){return {l:r.n,v:r.hc};});
  var table='<div class="st-table-wrap"><table class="st-table"><thead><tr><th>ČLEN</th><th>HODNOST</th><th>HEISTY (ÚČAST)</th><th>VEDL</th><th>ÚKOLY</th><th>PŘÍJMY</th><th>NAPOSLED</th></tr></thead><tbody>'+
    rows.map(function(r){
      var on=r.seen&&Date.now()-r.seen<PRESENCE_MS;
      return '<tr><td data-l="Člen">'+esc(r.n)+'</td><td data-l="Hodnost">'+esc(r.pos)+'</td><td data-l="Heisty">'+r.hc+'</td><td data-l="Vedl">'+r.led+'</td><td data-l="Úkoly">'+r.td+' / '+r.tt+'</td><td data-l="Příjmy">'+stUsd(r.mny)+'</td><td data-l="Naposledy">'+(on?'<span class="st-on">● online</span>':(r.seen?agoStr(r.seen):'—'))+'</td></tr>';
    }).join('')+'</tbody></table></div>';
  var box=function(t,b){return '<div class="st-box"><div class="st-bt-title">'+t+'</div>'+b+'</div>';};
  el.innerHTML=kpi+
    '<div class="st-grid">'+
      box('// ÚSPĚŠNOST HEISTŮ',tot?'<div class="st-donut-wrap">'+stDonut(ok,bad)+'<div class="st-leg"><div><i style="background:#27ae60"></i>Ujeli: <b>'+ok+'</b></div><div><i style="background:#c0392b"></i>Neujeli: <b>'+bad+'</b></div></div></div>':'<div class="empty-s">// Žádné heisty v tomto období</div>')+
      box('// HEISTY PO TÝDNECH <small>(zelená = úspěch, červená = neúspěch)</small>',stCols(heistCols,'#27ae60','#c0392b'))+
      box('// NEJČASTĚJŠÍ CÍLE <small>(počet · úspěšnost)</small>',stBars(tRows))+
      box('// PŘÍJMY PO TÝDNECH',stCols(incCols,'#c49a14','#c49a14'))+
      box('// NEJVÍCE HEISTŮ',stBars(hLead))+
      box('// NEJVÍCE PŘISPĚLI',stBars(earners,stUsd))+
    '</div>'+
    '<div class="sh">// AKTIVITA ČLENŮ</div>'+table;
}

window.addEventListener('DOMContentLoaded',function(){
  startClock();
  if(!window.supabase||SUPABASE_ANON_KEY.indexOf('VLOŽ')===0){
    showLoginBox();
    setText('loginErr','// DOPLŇ SUPABASE_ANON_KEY NA ZAČÁTKU app.js');
    return;
  }
  sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  sb.auth.onAuthStateChange(function(ev,ses){tscToken=ses?ses.access_token:null;});
  window.addEventListener('beforeunload',function(e){
    if(!DB.hasPending())return;
    DB.flushSync();
    e.preventDefault();e.returnValue='';
  });
  document.addEventListener('visibilitychange',function(){if(document.hidden&&DB.hasPending())DB.flushSync();});
  window.addEventListener('pagehide',function(){if(DB.hasPending())DB.flushSync();});
  sb.auth.getSession().then(function(r){
    var s=r.data&&r.data.session;
    if(s){return enterPortal(s,false).then(function(ok){if(!ok)showLoginBox();});}
    showLoginBox();
  }).catch(function(e){console.error(e);showLoginBox();});
});

;

/* ===== upgrade.js ===== */
(function(){
window.recordPayment=function(id){
    var m=(DB.get('members')||[]).find(function(x){return x.id===id;});
    var fs=DB.get('finsettings')||{weeklyFee:5000},fin=DB.get('finance')||{payments:[],expenses:[]},wk=getWeekKey();
    if(!m)return;
    fin.payments.push({id:uid(),memberId:id,memberName:m.displayName,weekKey:wk,amount:fs.weeklyFee,date:nowStr(),note:'Týdenní příspěvek',expenseId:'weekly'});
    DB.set('finance',fin);
    addLog('fin','Admin evidoval platbu od "'+m.displayName+'" — $'+fs.weeklyFee+' ('+wk+').',{embed:rich(C_GREEN,'💰 PLATBA EVIDOVÁNA',null,[['👤 Člen',m.displayName],['💵 Částka',money(fs.weeklyFee)],['📅 Týden',wk]],{by:rosterWho()})});
    toast('Platba evidována','success');renderAdminFinance();
  };
  window.recordOptionalPayment2=function(mid,eid){
    var m=(DB.get('members')||[]).find(function(x){return x.id===mid;});
    var e=((DB.get('finance')||{}).expenses||[]).find(function(x){return x.id===eid;});
    if(m&&e)recordOptionalPayment(mid,m.displayName,eid,e.name,e.amount);
  };

  var MAX_MEMBERS=16;
  function memCount(){return (DB.get('members')||[]).filter(function(m){return !m.hidden;}).length;}
  var _rd=window.renderDash;
  window.renderDash=function(){
    _rd();
    var ea=document.getElementById('dashA');
    if(ea)ea.querySelectorAll('.dc').forEach(function(c){
      var lb=c.querySelector('.dc-lb');
      if(!lb||lb.textContent!=='ČLENOVÉ')return;
      var n=memCount(),v=c.querySelector('.dc-val'),s=c.querySelector('.dc-sub');
      if(v)v.innerHTML=n+'<small>/'+MAX_MEMBERS+'</small>';
      if(s)s.textContent=n>=MAX_MEMBERS?'frakce je plná':'max '+MAX_MEMBERS+' lidí';
      c.classList.toggle('warn',n>=MAX_MEMBERS);
    });
    document.querySelectorAll('.dc-val').forEach(function(el){
      var n=el.firstChild&&el.firstChild.nodeType===3?parseInt(el.firstChild.nodeValue,10):NaN;
      if(isNaN(n)||n<1||n>9999||el.dataset.v==String(n))return;
      el.dataset.v=n;var t0=performance.now();
      (function f(t){var k=Math.min(1,(t-t0)/600);el.firstChild.nodeValue=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f);})(t0);
    });
  };

  var _rl=window.renderLog;
  window.renderLog=function(){
    _rl();
    var box=document.getElementById('at-log');
    if(box&&!document.getElementById('logQ')){
      var i=document.createElement('input');i.id='logQ';i.className='wh-search log-search';i.placeholder='🔍 Hledat v logu (jméno, text)…';
      i.oninput=filterLog;box.querySelector('#logFilters').before(i);
    }
    filterLog();
  };
  function filterLog(){
    var q=normS((document.getElementById('logQ')||{}).value||'');
    document.querySelectorAll('#aLog .log-entry').forEach(function(e){e.style.display=!q||normS(e.textContent).indexOf(q)!==-1?'':'none';});
  }

  var _rs=window.renderSettings;
  window.renderSettings=function(){
    _rs();
    var m=getMember(),host=document.getElementById('panicList');
    if(!host||!m||m.position!=='Mastermind'||document.getElementById('bkBtn'))return;
    var p=document.createElement('div');p.className='form-panel';p.style.margin='0 1.2rem 1rem';
    p.innerHTML='<div class="fp-title">// ZÁLOHA DAT</div><div class="fp-ftr"><button id="bkBtn" class="btn-acc small">⬇ STÁHNOUT ZÁLOHU (JSON)</button></div>';
    host.parentNode.after(p);
    p.querySelector('button').onclick=function(){
      var out={};Object.keys(DB.cache).forEach(function(k){if(!/^(seen|notif)_/.test(k))out[k]=DB.cache[k];});
      var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}));
      a.download='frakce-zaloha-'+new Date().toISOString().slice(0,10)+'.json';a.click();
      toast('Záloha stažena','success');
    };
  };

  var TH=[['Indigo','#5b7cfa','#4a62c8'],['Tyrkys','#14a38b','#0f7d6b'],['Zelená','#2f9e63','#237a4c'],['Růžová','#e2557f','#b53f64'],['Jantar','#d98a1f','#a96a12'],['Grafit','#7d8594','#5d6471']];
  function applyTheme(i){
    var t=TH[i]||TH[0],r=document.documentElement.style;
    r.setProperty('--acc',t[1]);r.setProperty('--acc-dim',t[2]);
    r.setProperty('--acc-glow',t[1]+'22');r.setProperty('--acc-dark',t[1]+'0d');
    lsSet('tsc_theme',String(i));
  }
  applyTheme(parseInt(lsGet('tsc_theme'))||0);
  function themePop(e){
    e.stopPropagation();
    var old=document.querySelector('.theme-pop');if(old){old.remove();return;}
    var r=e.currentTarget.getBoundingClientRect(),p=document.createElement('div');p.className='theme-pop';
    p.style.left=Math.max(8,Math.min(r.left,innerWidth-190))+'px';p.style.top=(r.bottom+6>innerHeight-60?r.top-50:r.bottom+6)+'px';
    var cur=parseInt(lsGet('tsc_theme'))||0;
    TH.forEach(function(t,i){var d=document.createElement('div');d.className='theme-dot'+(i===cur?' on':'');d.title=t[0];d.style.background=t[1];
      d.onclick=function(){applyTheme(i);p.remove();};p.appendChild(d);});
    document.body.appendChild(p);
    setTimeout(function(){document.addEventListener('click',function f(){p.remove();document.removeEventListener('click',f);});},0);
  }
  setInterval(function(){
    document.querySelectorAll('.sb-tools').forEach(function(w){
      if(w.querySelector('.theme'))return;
      var b=document.createElement('button');b.className='tb theme';b.title='Barevný motiv';b.setAttribute('aria-label','Barevný motiv');b.textContent='🎨';b.onclick=themePop;w.appendChild(b);
    });
  },1000);

  var pill=document.createElement('div');pill.className='net-pill';pill.textContent='⚠ OFFLINE — změny se uloží po připojení';
  document.body.appendChild(pill);
  addEventListener('offline',function(){pill.classList.add('on');});
  addEventListener('online',function(){pill.classList.remove('on');toast('Připojeno ✓','success');if(window.DB)DB.flush();});
  if(!navigator.onLine)pill.classList.add('on');

  function tscDialog(o,onOk){
    var old=document.querySelector('.tsc-confirm');if(old)old.remove();
    var ov=document.createElement('div');ov.className='modal-ov tsc-confirm';
    ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="modal-box tsc-cbox'+(o.danger?' danger':'')+'">'+
      '<div class="modal-title">'+o.title+'</div>'+
      '<div class="tsc-ctext">'+o.text+'</div>'+
      (o.input?'<div class="iw tsc-iw"><span class="ip">&gt;_</span><input type="text" class="tsc-in"/></div>':'')+
      '<div class="modal-ftr"><button class="'+(o.danger?'btn-danger':'btn-acc small')+' tsc-ok">'+o.ok+'</button>'+
      (o.single?'':'<button class="btn-ghost small tsc-no">'+(o.cancel||'ZRUŠIT')+'</button>')+'</div></div>';
    document.body.appendChild(ov);
    var inp=ov.querySelector('.tsc-in'),okb=ov.querySelector('.tsc-ok'),nob=ov.querySelector('.tsc-no');
    if(inp)inp.value=o.value==null?'':String(o.value);
    function close(){document.removeEventListener('keydown',key,true);if(ov.parentNode)ov.parentNode.removeChild(ov);}
    function ok(){var v=inp?inp.value:undefined;close();if(onOk)onOk(v);}
    function key(e){
      if(e.key==='Escape'){e.stopPropagation();close();}
      else if(e.key==='Enter'&&inp&&e.target===inp){e.preventDefault();ok();}
    }
    okb.onclick=ok;
    if(nob)nob.onclick=close;
    ov.addEventListener('mousedown',function(e){if(e.target===ov&&!o.single)close();});
    document.addEventListener('keydown',key,true);
    (inp||(o.danger&&nob)||okb).focus();
    if(inp)inp.select();
  }
  window.tscDialog=tscDialog;

  function describe(msg){
    var m=String(msg||'');
    if(/PANIC/i.test(m))return {title:'⚠ AKTIVOVAT PANIC?',text:'Váš přístup bude <b>okamžitě zablokován</b> a změní se frekvence vysílaček.<br>Odemknout vás může jen Vedení.',ok:'AKTIVOVAT PANIC',danger:true};
    var del=/^(Smazat|Vymazat)/i.test(m),rem=/^Odebrat/i.test(m);
    if(del||rem)return {title:'⚠ '+(del?'SMAZAT?':'ODEBRAT?'),text:esc(m)+(del?'<div class="tsc-sub">Tuto akci nelze vrátit.</div>':''),ok:del?'SMAZAT':'ODEBRAT',danger:true};
    if(/^Povýšit/i.test(m))return {title:'🏅 POVÝŠENÍ',text:esc(m),ok:'POVÝŠIT'};
    if(/frekvence/i.test(m))return {title:'📻 NOVÉ FREKVENCE',text:esc(m),ok:'VYGENEROVAT'};
    return {title:'// POTVRZENÍ',text:esc(m),ok:'POTVRDIT'};
  }

  function wrapConfirm(name){
    var orig=window[name];if(typeof orig!=='function')return;
    window[name]=function(){
      var self=this,args=arguments,oc=window.confirm,asked=null,res;
      window.confirm=function(m){asked=m;return false;};
      try{res=orig.apply(self,args);}finally{window.confirm=oc;}
      if(asked===null)return res;
      var d=describe(asked);d.cancel='ZRUŠIT';
      tscDialog(d,function(){
        window.confirm=function(){return true;};
        try{orig.apply(self,args);}finally{window.confirm=oc;}
      });
    };
  }
  ['triggerPanic','delCloth','delExpense','delPayment','delPost','deleteItem','delBoost','delHeistTarget','delHeist','clearLog',
   'delTaskAdmin','delMsgAdmin','delExcuse','delReport','delIncome','deleteMember','regenRadios','approvePromo','delEvent','delWhCat'].forEach(wrapConfirm);

  function wrapPrompt(name,title){
    var orig=window[name];if(typeof orig!=='function')return;
    window[name]=function(){
      var self=this,args=arguments,op=window.prompt,asked=null;
      window.prompt=function(m,d){asked={m:m,d:d};return null;};
      try{orig.apply(self,args);}finally{window.prompt=op;}
      if(!asked)return;
      tscDialog({title:title,text:esc(asked.m),input:true,value:asked.d,ok:'ULOŽIT',cancel:'ZRUŠIT'},function(val){
        window.prompt=function(){return val;};
        try{orig.apply(self,args);}finally{window.prompt=op;}
      });
    };
  }
  wrapPrompt('setItemMin','🔔 LIMIT NÍZKÉ ZÁSOBY');
  wrapPrompt('changeItemImg','🖼 ZMĚNIT FOTO');
  wrapPrompt('renameItem','✏️ PŘEJMENOVAT POLOŽKU');
  wrapPrompt('addWhCat','🗂 NOVÁ KATEGORIE');

  window.alert=function(m){tscDialog({title:'// UPOZORNĚNÍ',text:esc(m),ok:'OK',single:true});};

  function fullDialog(){
    tscDialog({title:'⚠ FRAKCE JE PLNÁ',
      text:'Máme maximální počet lidí ve frakci — <b>'+memCount()+'/'+MAX_MEMBERS+'</b>.<br>Server dovoluje maximálně '+MAX_MEMBERS+' členů. Nového člena jde přidat, až někoho odebereš.',
      ok:'ROZUMÍM',single:true,danger:true});
  }
  var _cm=window.createMember;
  window.createMember=function(){
    if(!(document.getElementById('nm-hidden')||{}).checked&&memCount()>=MAX_MEMBERS){setText('createStatus','// FRAKCE JE PLNÁ ('+MAX_MEMBERS+'/'+MAX_MEMBERS+')');fullDialog();return;}
    return _cm.apply(this,arguments);
  };
  var _tn=window.toggleNewMember;
  window.toggleNewMember=function(){
    var p=document.getElementById('newMemberPanel');
    return _tn.apply(this,arguments);
  };
  var _rmg=window.renderMemberGrid;
  window.renderMemberGrid=function(){
    _rmg();
    var host=document.getElementById('memberGrid');if(!host)return;
    var bar=document.getElementById('capBar');
    if(!bar){bar=document.createElement('div');bar.id='capBar';host.parentNode.insertBefore(bar,host);}
    var n=memCount(),left=MAX_MEMBERS-n,cls=left<=0?'full':(left<=2?'warn':'ok'),msg;
    if(left<=0)msg='🚫 <b>Frakce je plná — '+n+'/'+MAX_MEMBERS+'.</b> Server dovoluje maximálně '+MAX_MEMBERS+' lidí ve frakci. Nového člena jde přidat, až někoho odebereš.';
    else if(left<=2)msg='⚠ <b>Skoro plno — '+n+'/'+MAX_MEMBERS+'.</b> Server dovoluje maximálně '+MAX_MEMBERS+' lidí ve frakci, '+(left===1?'zbývá 1 volné místo.':'zbývají '+left+' volná místa.');
    else msg='👥 <b>Členů: '+n+'/'+MAX_MEMBERS+'</b> · server dovoluje maximálně '+MAX_MEMBERS+' lidí ve frakci.';
    var pips='';for(var i=0;i<MAX_MEMBERS;i++)pips+='<i'+(i<n?' class="on"':'')+'></i>';
    bar.className='cap-bar '+cls;
    bar.innerHTML=msg+'<div class="cap-pips">'+pips+'</div>';
  };
})();

;

/* ===== heslo.js ===== */
(function(){
  var MIN=6;

  function close(){var o=document.querySelector('.pw-self-ov');if(o)o.remove();}

  function openPw(first){
    close();
    var ov=document.createElement('div');ov.className='modal-ov pw-self-ov';
    ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="modal-box" style="max-width:400px;width:92vw">'+
      '<div class="modal-title">🔑 '+(first?'NASTAV SI SVOJE HESLO':'ZMĚNA HESLA')+'</div>'+
      (first?'<div style="font-size:.95rem;line-height:1.5;color:var(--textb);margin-bottom:.8rem">Dostal jsi od vedení jen dočasné heslo. Změň si ho na vlastní, které nikdo jiný nezná.</div>':'')+
      '<div class="field-group"><label class="fl">NOVÉ HESLO (min. '+MIN+' znaků)</label><div class="iw"><span class="ip">&gt;_</span><input type="password" id="pwsNew" autocomplete="new-password"/></div></div>'+
      '<div class="field-group" style="margin-top:.7rem"><label class="fl">NOVÉ HESLO ZNOVU</label><div class="iw"><span class="ip">&gt;_</span><input type="password" id="pwsConf" autocomplete="new-password"/></div></div>'+
      '<label style="display:flex;gap:.4rem;align-items:center;margin-top:.6rem;font:.6rem \'Share Tech Mono\',monospace;color:var(--text);cursor:pointer"><input type="checkbox" id="pwsShow"/> ZOBRAZIT HESLO</label>'+
      '<div id="pwsMsg" class="smsg" style="margin-top:.5rem;min-height:1em"></div>'+
      '<div class="modal-ftr"><button class="btn-acc small" id="pwsOk">ZMĚNIT HESLO</button><button class="btn-ghost small" id="pwsNo">'+(first?'POZDĚJI':'ZRUŠIT')+'</button></div></div>';
    document.body.appendChild(ov);
    var a=ov.querySelector('#pwsNew'),b=ov.querySelector('#pwsConf'),msg=ov.querySelector('#pwsMsg'),ok=ov.querySelector('#pwsOk');
    function err(t){msg.style.color='#e05555';msg.textContent=t;}
    ov.querySelector('#pwsShow').onchange=function(){a.type=b.type=this.checked?'text':'password';};
    ov.querySelector('#pwsNo').onclick=close;
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
    function key(e){
      if(!document.body.contains(ov)){document.removeEventListener('keydown',key,true);return;}
      if(e.key==='Escape'){e.stopPropagation();close();}
      else if(e.key==='Enter')submit();
    }
    document.addEventListener('keydown',key,true);
    var busy=false;
    async function submit(){
      if(busy)return;
      var p=a.value;
      if(p.length<MIN)return err('// HESLO MUSÍ MÍT ALESPOŇ '+MIN+' ZNAKŮ');
      if(p!==b.value)return err('// HESLA SE NESHODUJÍ');
      busy=true;ok.disabled=true;msg.style.color='var(--acc)';msg.textContent='// UKLÁDÁM...';
      try{
        var r=await sb.auth.updateUser({password:p});
        if(r.error)throw r.error;
      }catch(e){
        busy=false;ok.disabled=false;
        var t=String(e.message||e);
        if(/same|different/i.test(t))t='NOVÉ HESLO MUSÍ BÝT JINÉ NEŽ DOSAVADNÍ';
        else if(/weak|short|least/i.test(t))t='HESLO JE PŘÍLIŠ SLABÉ / KRÁTKÉ';
        else if(/reauth|recent/i.test(t))t='ODHLASTE SE, PŘIHLASTE ZNOVU A ZKUSTE TO HNED';
        return err('// '+t.toUpperCase());
      }
      var arr=DB.get('members')||[],m=arr.find(function(x){return x.id===currentMemberId;});
      if(m){m.pwChanged=true;DB.set('members',arr);}
      addLog('member','Člen si změnil vlastní heslo.',{noDiscord:true});
      toast('Heslo změněno ✓','success');
      close();
    }
    ok.onclick=submit;
    a.focus();
  }
  window.openPwSelf=openPw;

  setInterval(function(){
    var f=document.querySelector('#memberScreen .sb-foot');
    if(!f||f.querySelector('.pw-self-btn'))return;
    var bt=document.createElement('button');bt.className='btn-back pw-self-btn';bt.textContent='🔑 ZMĚNIT HESLO';
    bt.style.marginBottom='.4rem';bt.onclick=function(){openPw(false);};
    f.insertBefore(bt,f.querySelector('.btn-back'));
  },1000);

  var _ep=window.enterPortal;
  if(typeof _ep==='function'){
    window.enterPortal=async function(){
      var r=await _ep.apply(this,arguments);
      if(r){
        setTimeout(function(){
          var m=getMember();
          if(m&&!m.hidden&&!m.pwChanged&&!document.querySelector('.pw-self-ov'))openPw(true);
        },900);
      }
      return r;
    };
  }
})();

;

/* ===== vylepseni.js ===== */
(function(){
  function wkKey(d){return getWeekKey(d);}
  function weeksList(n){var out=[],seen={};for(var i=0;out.length<n&&i<n*2;i++){var d=new Date();d.setDate(d.getDate()-7*i);var k=wkKey(d);if(!seen[k]){seen[k]=1;out.push({key:k,date:d});}}return out;}
  function fin(){var f=DB.get('finance')||{payments:[],expenses:[]};f.payments=f.payments||[];return f;}
  function fee(){return Number((DB.get('finsettings')||{}).weeklyFee)||5000;}
  function isPaid(f,mid,wk){return f.payments.some(function(p){return p.memberId===mid&&p.weekKey===wk&&(p.expenseId==='weekly'||!p.expenseId);});}
  function members(){return DB.get('members')||[];}
  function players(){return members().filter(function(m){return !m.hidden;});}
  function memById(id){return members().filter(function(m){return m.id===id;})[0]||null;}
  function joinIdx(m,ws){if(!m.joined)return -1;var d=new Date(m.joined+'T12:00:00');if(isNaN(d))return -1;var k=wkKey(d);for(var i=0;i<ws.length;i++)if(ws[i].key===k)return i;return -1;}
  function liable(m,idx,ws){
    if(window.onVacation&&ws[idx]&&window.onVacation(m.id,ws[idx].key))return false; // dovolená
    var j=joinIdx(m,ws);return j===-1||idx<=j;
  }
  function mention(m){var id=String(m.discordId||'').replace(/\D/g,'');return id?'<@'+id+'>':'';}
  var DAYS=['neděli','pondělí','úterý','středu','čtvrtek','pátek','sobotu'];

  var upSel=0;
  function recordPaymentWeek(mid,wk){
    var m=memById(mid);if(!m)return;
    var f=fin();if(isPaid(f,mid,wk))return;
    f.payments.push({id:uid(),memberId:mid,memberName:m.displayName,weekKey:wk,amount:fee(),date:nowStr(),note:'Týdenní příspěvek',expenseId:'weekly'});
    DB.set('finance',f);
    addLog('fin','Admin evidoval platbu od "'+m.displayName+'" — $'+fee()+' ('+wk+').',{embed:rich(C_GREEN,'💰 PLATBA EVIDOVÁNA',null,[['👤 Člen',m.displayName],['💵 Částka',money(fee())],['📅 Týden',wk]],{by:rosterWho()})});
    toast('Platba evidována','success');renderAdminFinance();
  }
  function unpaidFor(wk,ws){
    var f=fin(),idx=0;for(var i=0;i<ws.length;i++)if(ws[i].key===wk)idx=i;
    return players().filter(function(m){return liable(m,idx,ws)&&!isPaid(f,m.id,wk);});
  }
  function sendReminder(wk,manual){
    var ws=weeksList(8),list=unpaidFor(wk,ws);
    if(!list.length){if(manual)toast('Všichni mají zaplaceno ✓','success');return false;}
    var amt=fee(),lines=list.map(function(m){return '• '+m.displayName+(mention(m)?' '+mention(m):'');}).join('\n');
    var pings=list.map(mention).filter(Boolean).join(' ');if(pings.length>1800)pings=pings.slice(0,1800);
    addLog('fin','Připomínka příspěvku — nezaplatili: '+list.map(function(m){return m.displayName;}).join(', ')+' ('+wk+').',{
      embed:rich(C_ORANGE,'⏰ PŘIPOMÍNKA TÝDENNÍHO PŘÍSPĚVKU','Příspěvek **'+money(amt)+'** za týden **'+wk+'** zatím nezaplatili:\n\n'+lines,
        [['📅 Týden',wk],['👥 Nezaplatilo',String(list.length)],['💵 Celkem chybí',money(list.length*amt)]],{by:manual?rosterWho():'Automatická připomínka'}),
      extraPing:pings});
    if(manual)toast('Připomínka odeslána na Discord','success');
    return true;
  }
  function remCfg(){var c=DB.get('finremind')||{};return {on:c.on!==false,hour:c.hour==null?18:c.hour,last:c.last||''};}
  function renderUnpaid(){
    var el=document.getElementById('financeAdminPanel');if(!el)return;
    var old=document.getElementById('unpaidBox');if(old)old.remove();
    var ws=weeksList(8);if(upSel>=ws.length)upSel=0;
    var wk=ws[upSel].key,f=fin(),all=players(),list=unpaidFor(wk,ws),amt=fee(),cfg=remCfg();
    var fs=DB.get('finsettings')||{},due=DAYS[parseInt(fs.feeDay)||0];
    var opts=ws.map(function(w,i){return '<option value="'+i+'"'+(i===upSel?' selected':'')+'>'+(i===0?'Tento týden':i===1?'Minulý týden':'Před '+i+' týdny')+' · '+w.key+'</option>';}).join('');
    var rows=list.length?list.map(function(m){
      return '<div class="fa-pay-row unpaid"><span class="fa-pay-name">'+esc(m.displayName)+'</span><div style="display:flex;gap:.5rem;align-items:center"><span class="fa-pay-status unpaid">✗ '+money(amt)+'</span><button class="btn-record-pay" data-pay="'+esc(m.id)+'">EVIDOVAT</button></div></div>';
    }).join(''):'<div class="empty-s">// Za tento týden mají všichni zaplaceno ✓</div>';
    var cols=ws.slice(0,6),mx='<div class="mx-wrap"><table class="mx"><thead><tr><th>ČLEN</th>'+cols.map(function(w,i){return '<th>'+(i===0?'TENTO':w.key.split('-')[1])+'</th>';}).join('')+'<th>DLUH</th></tr></thead><tbody>'+
      all.map(function(m){
        var n=0,c=cols.map(function(w,i){
          if(!liable(m,i,ws))return '<td class="na">–</td>';
          var p=isPaid(f,m.id,w.key);if(!p)n++;return '<td class="'+(p?'ok':'no')+'">'+(p?'✓':'✗')+'</td>';
        }).join('');
        return '<tr><td>'+esc(m.displayName)+'</td>'+c+'<td class="'+(n?'no':'ok')+'">'+(n?money(n*amt):'—')+'</td></tr>';
      }).join('')+'</tbody></table></div>';
    var hours='';for(var h=0;h<24;h++)hours+='<option value="'+h+'"'+(cfg.hour===h?' selected':'')+'>'+(h<10?'0':'')+h+':00</option>';
    var box=document.createElement('div');box.id='unpaidBox';
    box.innerHTML='<div class="fa-exp-title">// PŘEHLED NEPLATIČŮ</div>'+
      '<div class="up-bar"><select id="upWeek">'+opts+'</select>'+
        '<span class="up-sum'+(list.length?'':' ok')+'">NEZAPLATILO <b>'+list.length+'</b> Z '+all.length+' · CHYBÍ <b>'+money(list.length*amt)+'</b></span>'+
        (list.length?'<button class="btn-acc small" data-remind="1" style="margin-left:auto">📣 PŘIPOMENOUT NA DISCORD</button>':'')+'</div>'+
      rows+
      '<div class="fa-exp-title" style="margin-top:1rem">// POSLEDNÍCH 6 TÝDNŮ</div>'+mx+
      '<div class="up-set"><label><input type="checkbox" id="frOn"'+(cfg.on?' checked':'')+'/> AUTOMATICKÁ PŘIPOMÍNKA V DEN SPLATNOSTI ('+due+') OD</label><select id="frHour">'+hours+'</select>'+
        '<span>// odešle se, když je v ten čas někdo přihlášený, a jen jednou za den</span></div>';
    el.insertBefore(box,el.firstChild);
    box.onclick=function(e){
      var p=e.target.closest('[data-pay]');if(p){recordPaymentWeek(p.getAttribute('data-pay'),wk);return;}
      if(e.target.closest('[data-remind]'))sendReminder(wk,true);
    };
    box.onchange=function(e){
      if(e.target.id==='upWeek'){upSel=parseInt(e.target.value)||0;renderUnpaid();}
      else if(e.target.id==='frOn'||e.target.id==='frHour'){
        var c=remCfg();c.on=document.getElementById('frOn').checked;c.hour=parseInt(document.getElementById('frHour').value)||0;
        DB.set('finremind',c);toast('Nastavení připomínky uloženo','success');
      }
    };
  }
  var _raf=window.renderAdminFinance;
  window.renderAdminFinance=function(){_raf.apply(this,arguments);renderUnpaid();};

  var remBusy=false;
  async function remindTick(){
    if(remBusy||!currentMemberId||!sb||!DB.cache||DB.cache.members===undefined)return;
    var cfg=remCfg();if(!cfg.on)return;
    var now=new Date(),fs=DB.get('finsettings')||{};
    if(now.getDay()!==(parseInt(fs.feeDay)||0)||now.getHours()<cfg.hour)return;
    var today=ymd(now);if(cfg.last===today)return;
    remBusy=true;
    try{
      var r=await sb.from(TABLE).select('value').eq('key','finremind').maybeSingle();
      var fresh=(r.data&&r.data.value)||{on:cfg.on,hour:cfg.hour,last:''};
      if(fresh.last===today){DB.cache.finremind=fresh;}
      else{
        fresh.last=today;if(fresh.on===undefined)fresh.on=true;if(fresh.hour==null)fresh.hour=cfg.hour;
        DB.set('finremind',fresh);await DB.flush();
        sendReminder(wkKey(now),false);
      }
    }catch(e){console.error(e);}
    remBusy=false;
  }
  setInterval(remindTick,60000);setTimeout(remindTick,8000);

var AT={came:'✓ PŘIŠEL',absent:'✕ NEPŘIŠEL',exc:'○ OMLUVEN'},openAtt={};
  function started(e){var d=evStart(e);return !!d&&d.getTime()<=Date.now();}
  window.setAtt=function(evId,mid,val){
    if(!isAdmin())return;
    var evs=DB.get('events')||[],e=evs.filter(function(x){return x.id===evId;})[0];if(!e)return;
    e.att=e.att||{};if(e.att[mid]===val)delete e.att[mid];else e.att[mid]=val;
    DB.set('events',evs);renderCalendar('a');
  };
  window.attPrefill=function(evId){
    if(!isAdmin())return;
    var evs=DB.get('events')||[],e=evs.filter(function(x){return x.id===evId;})[0];if(!e)return;
    e.att=e.att||{};var n=0;
    Object.keys(e.rsvp||{}).forEach(function(mid){if(e.rsvp[mid]==='yes'&&!e.att[mid]){e.att[mid]='came';n++;}});
    DB.set('events',evs);toast(n?'Předvyplněno '+n+' členů podle přihlášek':'Není co předvyplnit','success');renderCalendar('a');
  };
  var _ec=window.evCard;
  window.evCard=function(e,scope,m,mems){
    var h=_ec.apply(this,arguments);
    if(!started(e))return h;
    var att=e.att||{},c={came:0,absent:0,exc:0};Object.keys(att).forEach(function(k){if(c[att[k]]!==undefined)c[att[k]]++;});
    var recorded=c.came+c.absent+c.exc>0;
    if(scope==='a'&&isAdmin()){
      var rows=mems.map(function(x){
        return '<div class="att-row"><span class="nm">'+esc(x.displayName)+'</span><span class="bt">'+
          Object.keys(AT).map(function(k){return '<button class="att-b '+k+(att[x.id]===k?' on':'')+'" onclick="setAtt(\''+e.id+'\',\''+x.id+'\',\''+k+'\')">'+AT[k]+'</button>';}).join('')+'</span></div>';
      }).join('');
      var panel='<details class="att-box" data-ev="'+e.id+'"'+(openAtt[e.id]?' open':'')+'><summary>📋 DOCHÁZKA — přišlo '+c.came+' · nepřišlo '+c.absent+' · omluveno '+c.exc+'</summary>'+
        '<div class="att-tools"><button class="btn-micro" onclick="attPrefill(\''+e.id+'\')">PŘEDVYPLNIT Z PŘIHLÁŠEK</button></div>'+rows+'</details>';
      return h.replace(/<\/div>$/,panel+'</div>');
    }
    if(recorded)return h.replace(/<\/div>$/,'<div class="att-sum">📋 DOCHÁZKA: přišlo '+c.came+' · nepřišlo '+c.absent+' · omluveno '+c.exc+'</div></div>');
    return h;
  };
  document.addEventListener('toggle',function(e){
    var d=e.target;if(d&&d.classList&&d.classList.contains('att-box'))openAtt[d.getAttribute('data-ev')]=d.open;
  },true);

  function attStats(mid){
    var c=0,a=0,x=0,last=[];
    (DB.get('events')||[]).filter(function(e){return e.att&&e.att[mid]&&evStart(e);}).sort(function(p,q){return evStart(q)-evStart(p);}).forEach(function(e){
      var v=e.att[mid];if(v==='came')c++;else if(v==='absent')a++;else x++;
      if(last.length<6)last.push({title:e.title,date:evStart(e),v:v});
    });
    return {came:c,absent:a,exc:x,total:c+a,pct:(c+a)?Math.round(c/(c+a)*100):null,last:last};
  }
  function pctCls(p){return p===null?'':(p>=75?'good':(p>=50?'mid':'bad'));}
  function renderAttOverview(){
    var host=document.getElementById('calBodyA');if(!host||!isAdmin())return;
    var old=document.getElementById('attOverview');if(old)old.remove();
    var rows=players().map(function(m){return {m:m,s:attStats(m.id)};}).sort(function(a,b){
      if(a.s.pct===null&&b.s.pct===null)return 0;if(a.s.pct===null)return 1;if(b.s.pct===null)return -1;return a.s.pct-b.s.pct;});
    var box=document.createElement('div');box.id='attOverview';
    box.innerHTML='<div class="fa-exp-title">// DOCHÁZKA ČLENŮ</div>'+
      '<div class="att-sum" style="margin:.3rem 0 .6rem">Počítá se jen z akcí, kde je docházka zaznamenaná. Omluvení se do procent nepočítají. Pod 50 % = červeně.</div>'+
      '<div class="mx-wrap"><table class="mx"><thead><tr><th>ČLEN</th><th>PŘIŠEL</th><th>NEPŘIŠEL</th><th>OMLUVEN</th><th>ÚČAST</th></tr></thead><tbody>'+
      rows.map(function(r){
        var s=r.s;
        return '<tr><td><span class="prof-link" data-prof="'+esc(r.m.id)+'">'+esc(r.m.displayName)+'</span></td><td class="ok">'+s.came+'</td><td class="'+(s.absent?'no':'na')+'">'+s.absent+'</td><td>'+s.exc+'</td>'+
          '<td>'+(s.pct===null?'<span class="na">—</span>':'<span class="att-pct '+pctCls(s.pct)+'">'+s.pct+' %</span><span class="att-bar"><i style="width:'+s.pct+'%"></i></span>')+'</td></tr>';
      }).join('')+'</tbody></table></div>';
    host.appendChild(box);
  }
  var _rc=window.renderCalendar;
  window.renderCalendar=function(scope){_rc.apply(this,arguments);if(scope==='a')renderAttOverview();};

  function calcLoot(amount,facPct,bonusPct,names,leaderIdx){
    amount=Math.max(0,Math.floor(amount)||0);facPct=Math.min(100,Math.max(0,+facPct||0));bonusPct=Math.min(100,Math.max(0,+bonusPct||0));
    var n=Math.max(1,names.length);
    var fac=Math.round(amount*facPct/100),pool=amount-fac,bonus=Math.floor(pool*bonusPct/100),rest=pool-bonus,per=Math.floor(rest/n),rem=rest-per*n;
    var shares=names.map(function(nm,i){return {name:nm,amt:per+(i===leaderIdx?bonus:0)};});
    if(leaderIdx<0)fac+=bonus; // bez vedoucího propadne bonus frakci
    fac+=rem;
    return {fac:fac,bonus:bonus,per:per,shares:shares,rem:rem,amount:amount};
  }
  window.__calcLoot=calcLoot;
  function parseAmount(txt){
    var m=/\d[\d\s.,\u00a0]*/.exec(String(txt||''));if(!m)return 0;
    var s=m[0].replace(/[\s\u00a0]/g,'');
    if(/^\d{1,3}([.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,'');
    else s=s.replace(',','.');
    return Math.floor(parseFloat(s))||0;
  }
  function lootFac(){var c=DB.get('lootcfg')||{};var v=parseFloat(c.fac);return isNaN(v)?10:Math.min(100,Math.max(0,v));}
  function isBoss(){var m=getMember();return !!m&&m.position==='Mastermind';}
  window.__lootCalc=null;
  function lootField(){return document.getElementById('hs-loot');}
  function lootValid(){
    var c=window.__lootCalc,f=lootField();
    return !!c&&!!f&&f.value===c.txt&&c.crew===heistCrewIds().join(',');
  }
  function syncLootBtn(){
    var f=lootField();if(!f)return;
    if(window.__lootCalc&&!lootValid()){window.__lootCalc=null;f.value='';} // změnila se parta nebo se report odeslal
    var b=document.querySelector('#mt-heist .fp-ftr button[onclick="submitHeist()"]');
    if(b){var ok=lootValid();b.disabled=!ok;b.title=ok?'':'Nejdřív vyplň loot přes „ROZDĚLIT LOOT“';}
  }
  setInterval(function(){if(!document.hidden)syncLootBtn();},800);
  var _sh=window.submitHeist;
  window.submitHeist=function(){
    syncLootBtn();
    if(!lootValid()){toast('Nejdřív vyplň loot přes „ROZDĚLIT LOOT“','error',4000);return;}
    var lc=window.__lootCalc,me=getMember(),n0=(DB.get('heists')||[]).length;
    var r=_sh.apply(this,arguments);
    var arr=DB.get('heists')||[];
    if(lc&&me&&arr.length>n0){ 
      var h=arr[arr.length-1];
      if(h&&h.memberId===me.id){h.lootTotal=lc.amount;h.lootFac=lc.fac;h.lootFacPct=lc.facPct;DB.set('heists',arr);}
    }
    return r;
  };

  function openLoot(){
    var old=document.querySelector('.loot-ov');if(old)old.remove();
    var me=getMember(),ids=heistCrewIds(),mems=ids.map(memById).filter(Boolean);
    if(!mems.length){toast('Nejdřív vyber účastníky heistu','error');return;}
    var names=mems.map(function(x){return memberLabel(x);});
    var leaderIdx=me?ids.indexOf(me.id):-1,boss=isBoss();
    var ov=document.createElement('div');ov.className='modal-ov loot-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="modal-box loot-box"><div class="modal-title">🧮 ROZDĚLENÍ LOOTU</div>'+
      '<div class="loot-grid">'+
        '<div class="field-group"><label class="fl">CELKOVÁ ČÁSTKA ($)</label><div class="iw"><span class="ip">$</span><input type="number" id="lcAmt" min="0" step="1"/></div></div>'+
        '<div class="field-group"><label class="fl">PODÍL FRAKCE (%)'+(boss?'':' 🔒')+'</label><div class="iw"><span class="ip">%</span><input type="number" id="lcFac" min="0" max="100" step="1"'+(boss?'':' disabled')+'/></div></div>'+
        '<div class="field-group"><label class="fl">BONUS PRO VEDOUCÍHO (% ze zbytku)</label><div class="iw"><span class="ip">%</span><input type="number" id="lcBon" min="0" max="100" step="1"/></div></div>'+
        '<div class="field-group"><label class="fl">POČET LIDÍ (podle výběru)</label><div class="iw"><span class="ip">#</span><input type="number" id="lcN" value="'+names.length+'" disabled/></div></div>'+
      '</div>'+(boss?'<div class="loot-warn" style="color:var(--acc)">// Jako Mastermind měníš podíl frakce pro všechny.</div>':'<div class="loot-warn" style="color:var(--text)">// Podíl frakce nastavuje Mastermind — nyní '+lootFac()+' %'+((DB.get('lootcfg')||{}).by?' (nastavil '+esc((DB.get('lootcfg')||{}).by)+', '+esc((DB.get('lootcfg')||{}).date||'')+')':'')+'.</div>')+
      '<div id="lcRes"></div>'+
      '<div class="modal-ftr"><button class="btn-acc small" id="lcPut">VLOŽIT DO LOOTU</button><button class="btn-ghost small" id="lcNo">ZAVŘÍT</button></div></div>';
    document.body.appendChild(ov);
    var A=ov.querySelector('#lcAmt'),F=ov.querySelector('#lcFac'),B=ov.querySelector('#lcBon'),R=ov.querySelector('#lcRes');
    var prev=window.__lootCalc;
    A.value=prev?prev.amount:parseAmount((lootField()||{}).value)||'';
    F.value=lootFac();B.value=lsGet('tsc_loot_bon')||0;
    var last=null;
    function calc(){
      var fac=boss?F.value:lootFac();
      last=calcLoot(parseFloat(A.value),fac,B.value,names,leaderIdx);
      last.facPct=Math.min(100,Math.max(0,+fac||0));last.bonPct=Math.min(100,Math.max(0,+B.value||0));
      lsSet('tsc_loot_bon',B.value||0);
      var pc=function(v){return last.amount?' <small style="color:var(--text)">'+(Math.round(v/last.amount*1000)/10)+' %</small>':'';};
      R.innerHTML='<div class="loot-res">'+
        last.shares.map(function(s,i){return '<div class="r"><span>'+esc(s.name)+(i===leaderIdx&&last.bonus?' ⭐ vedoucí':'')+pc(s.amt)+'</span><b>'+money(s.amt)+'</b></div>';}).join('')+
        '<div class="r fac"><span>🏛 Frakce'+(last.rem?' (vč. zbytku '+money(last.rem)+')':'')+pc(last.fac)+'</span><b>'+money(last.fac)+'</b></div>'+
        '<div class="r tot"><span>CELKEM</span><b>'+money(last.amount)+'</b></div></div>'+
        (leaderIdx!==-1?'':'<div class="loot-warn">// Nejsi v partě, bonus vedoucího propadá frakci.</div>');
    }
    [A,F,B].forEach(function(i){i.oninput=calc;});calc();
    [A,F,B].forEach(function(i){i.addEventListener('keydown',function(e){
      if(e.key!=='Enter')return;e.preventDefault();
      if(i===F&&boss)F.dispatchEvent(new Event('change'));
      ov.querySelector('#lcPut').click();
    });});
    if(boss)F.onchange=function(){
      var v=Math.min(100,Math.max(0,parseFloat(F.value)||0));F.value=v;
      DB.set('lootcfg',{fac:v,by:me.displayName,date:nowStr()});
      addLog('heist','Mastermind '+me.displayName+' nastavil podíl frakce z lootu na '+v+' %.',{noDiscord:true});
      toast('Podíl frakce nastaven na '+v+' %','success');calc();
    };
    function close(){document.removeEventListener('keydown',key,true);ov.remove();}
    function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
    document.addEventListener('keydown',key,true);
    ov.querySelector('#lcNo').onclick=close;
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
    ov.querySelector('#lcPut').onclick=function(){
      if(!last||isNaN(parseFloat(A.value))){toast('Zadej částku (i 0, když nic nebylo)','error');return;}
      var per=last.shares.map(function(s){return s.amt;}),same=per.every(function(x){return x===per[0];});
      var txt=last.amount===0?'nic ($0)':
        money(last.amount)+' — rozdělení: '+(same?money(per[0])+' na hlavu':last.shares.map(function(s){return s.name+' '+money(s.amt);}).join(', '))+', frakce '+money(last.fac)+' ('+last.facPct+' %)';
      var f=lootField();if(f)f.value=txt;
      window.__lootCalc={txt:txt,amount:last.amount,crew:ids.join(','),fac:last.fac,facPct:last.facPct,bonPct:last.bonPct};
      toast('Loot vyplněn — report jde odeslat','success');close();syncLootBtn();
    };
    A.focus();
  }
  (function addLootBtn(){
    var ftr=document.querySelector('#mt-heist .fp-ftr');if(!ftr||ftr.querySelector('.loot-btn'))return;
    var b=document.createElement('button');b.type='button';b.className='btn-ghost small loot-btn';b.textContent='🧮 ROZDĚLIT LOOT';b.onclick=openLoot;
    ftr.insertBefore(b,ftr.querySelector('.ping-chk')||ftr.lastElementChild);
    var f=lootField();
    if(f){f.readOnly=true;f.placeholder='Klikni na „🧮 ROZDĚLIT LOOT“ a vyplň rozdělení…';f.style.cursor='pointer';f.onclick=openLoot;}
    syncLootBtn();
  })();
  var _rah=window.renderAdminHeists;
  window.renderAdminHeists=function(){
    _rah.apply(this,arguments);
    var st=document.querySelector('#aHeists .heist-stats');if(!st)return;
    var tot=0,fac=0;
    (DB.get('heists')||[]).forEach(function(h){if(typeof h.lootTotal==='number'){tot+=h.lootTotal;fac+=(h.lootFac||0);}});
    st.insertAdjacentHTML('beforeend','<div class="inc-sum-card"><div class="inc-sum-title">LOOT CELKEM <small>(nové reporty)</small></div><div class="inc-sum-val acc">'+money(tot)+'</div></div>'+
      '<div class="inc-sum-card"><div class="inc-sum-title">FRAKCI PŘIPADLO</div><div class="inc-sum-val green">'+money(fac)+'</div></div>');
  };

  // ═════════ 4) PROFIL ČLENA ═════════
  function tile(k,v,cls){return '<div class="prof-tile"><div class="k">'+k+'</div><div class="v '+(cls||'')+'">'+v+'</div></div>';}
  function fmtDate(d){return d.getDate()+'. '+(d.getMonth()+1)+'. '+d.getFullYear();}
  function openProfile(id){
    var m=memById(id);if(!m)return;
    var me=getMember(),self=!!me&&me.id===id,adm=isAdmin(),full=self||adm;
    var old=document.querySelector('.prof-ov');if(old)old.remove();
    var n=rosterNames(m),strikes=Math.max(0,Math.min(3,parseInt(m.strikes)||0));
    var hs=(DB.get('heists')||[]),part=hs.filter(function(h){return heistParticipated(h,id);}),led=hs.filter(function(h){return h.memberId===id;}),esk=part.filter(function(h){return h.escaped;}).length;
    var hp=part.length?Math.round(esk/part.length*100):null,at=attStats(id);
    var tiles=tile('HEISTY',part.length+(led.length?' <small>('+led.length+'× vedl)</small>':''))+
      tile('ÚSPĚŠNOST',hp===null?'—':hp+' <small>%</small>',hp===null?'':(hp>=60?'g':(hp>=35?'o':'r')))+
      tile('DOCHÁZKA',at.pct===null?'—':at.pct+' <small>%</small>',pctCls(at.pct)==='good'?'g':pctCls(at.pct)==='mid'?'o':pctCls(at.pct)==='bad'?'r':'')+
      tile('STRIKE',strikes+'<small>/3</small>',strikes>=3?'r':(strikes?'o':'g'));
    var pr=praises().filter(function(x){return x.memberId===id;}),canDelP=function(x){var q=getMember();return !!q&&(isAdmin()||x.byId===q.id);};
    tiles+=tile('POCHVALY',String(pr.length),pr.length?'g':'');
    var sec='';
    if(pr.length)sec+='<div class="prof-sec">// POCHVALY</div>'+pr.slice(-5).reverse().map(function(x){
      return '<div class="prof-li"><span>⭐ '+esc(x.text)+'</span><span>'+esc(x.byName||'')+' · '+esc((x.time||'').split(',')[0])+(canDelP(x)?' <button class="btn-micro del" data-pdel="'+esc(x.id)+'">✕</button>':'')+'</span></div>';}).join('');
    if(at.last.length)sec+='<div class="prof-sec">// POSLEDNÍ AKCE</div>'+at.last.map(function(x){return '<div class="prof-li"><span>'+esc(x.title)+'</span><span>'+fmtDate(x.date)+' · '+AT[x.v]+'</span></div>';}).join('');
    if(full){
      var f=fin(),ws=weeksList(8),owed=0,paidN=0,cnt=0;
      ws.forEach(function(w,i){if(!liable(m,i,ws))return;cnt++;if(isPaid(f,id,w.key))paidN++;else owed++;});
      var now=isPaid(f,id,ws[0].key);
      tiles+=tile('PŘÍSPĚVEK (TÝDEN)',now?'✓':'✗',now?'g':'r')+tile('ZAPLACENO (8 T.)',paidN+'<small>/'+cnt+'</small>',owed?'o':'g');
      var ex=(DB.get('excuses')||[]).filter(function(x){return x.memberId===id;});
      tiles+=tile('OMLUVENKY',String(ex.length));
      if(ex.length)sec+='<div class="prof-sec">// POSLEDNÍ OMLUVENKY</div>'+ex.slice(-3).reverse().map(function(x){
        var st=x.status==='pending'?'čeká':x.status==='approved'?'schváleno':(/rej|den|decl/.test(x.status||'')?'zamítnuto':(x.status||''));
        return '<div class="prof-li"><span>'+esc(x.event)+'</span><span>'+esc(x.date)+' · '+st+'</span></div>';}).join('');
    }
    var joined=m.joined?fmtDate(new Date(m.joined+'T12:00:00')):'neuvedeno';
    var ov=document.createElement('div');ov.className='modal-ov prof-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="modal-box prof-box"><div class="prof-head"><div class="prof-hex">'+esc(m.displayName.charAt(0).toUpperCase())+'</div><div>'+
      '<div class="prof-name">'+esc(m.displayName)+'</div>'+
      '<div class="prof-sub">'+esc(m.position)+(n.nick?' · „'+esc(n.nick)+'“':'')+' · ČLEN OD: <span id="profJoined">'+joined+'</span></div></div></div>'+
      '<div class="prof-tiles">'+tiles+'</div>'+
      (m.promo?'<div class="prof-sec">// NÁVRH NA POVÝŠENÍ</div><div class="prof-li"><span>→ '+esc(m.promo.to)+'</span><span>'+esc(m.promo.note||'')+'</span></div>':'')+
      sec+
      (adm?'<div class="prof-sec">// ADMIN</div><div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap"><span class="fl" style="margin:0">DATUM VSTUPU</span><input type="date" id="profJ" value="'+esc(m.joined||'')+'" style="background:var(--surf);border:1px solid var(--brite);color:var(--textb);padding:.3rem .5rem"/><button class="btn-acc small" id="profJs">ULOŽIT</button></div>':'')+
      '<div class="modal-ftr">'+(canPraise()&&!self?'<button class="btn-acc small" id="profPraise">⭐ DÁT POCHVALU</button>':'')+'<button class="btn-ghost small" id="profNo">ZAVŘÍT</button></div></div>';
    document.body.appendChild(ov);
    function close(){document.removeEventListener('keydown',key,true);ov.remove();}
    function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
    document.addEventListener('keydown',key,true);
    ov.querySelector('#profNo').onclick=close;
    var pb=ov.querySelector('#profPraise');if(pb)pb.onclick=function(){close();openPraise(id);};
    ov.addEventListener('click',function(e){
      var d=e.target.closest&&e.target.closest('[data-pdel]');if(!d)return;
      delPraise(d.getAttribute('data-pdel'));close();openProfile(id);
    });
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
    var js=ov.querySelector('#profJs');
    if(js)js.onclick=function(){
      var v=ov.querySelector('#profJ').value,arr=members(),t=arr.filter(function(x){return x.id===id;})[0];if(!t)return;
      if(v)t.joined=v;else delete t.joined;DB.set('members',arr);
      ov.querySelector('#profJoined').textContent=v?fmtDate(new Date(v+'T12:00:00')):'neuvedeno';
      toast('Datum vstupu uloženo','success');
    };
  }
  window.openProfile=openProfile;
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('[data-prof]');
    if(t){e.preventDefault();openProfile(t.getAttribute('data-prof'));}
  });

  var _rmg=window.renderMemberGrid;
  window.renderMemberGrid=function(){
    _rmg.apply(this,arguments);
    var host=document.getElementById('memberGrid');if(!host)return;
    var cards=host.querySelectorAll('.member-card'),ms=members();
    Array.prototype.forEach.call(cards,function(c,i){
      if(!ms[i]||c.querySelector('.prof-btn'))return;
      var b=document.createElement('button');b.className='btn-micro prof-btn';b.setAttribute('data-prof',ms[i].id);b.textContent='👤 PROFIL';
      (c.querySelector('.mc-info')||c).appendChild(b);
    });
  };
  var _rr=window.renderRoster;
  window.renderRoster=function(admin){
    _rr.apply(this,arguments);
    var el=document.getElementById(admin?'rosterAdmin':'rosterMember');if(!el)return;
    var ms=players().slice().sort(function(a,b){var d=POSITIONS.indexOf(a.position)-POSITIONS.indexOf(b.position);return d!==0?d:String(a.displayName).localeCompare(String(b.displayName),'cs');});
    Array.prototype.forEach.call(el.querySelectorAll('tbody tr'),function(tr,i){
      if(!ms[i])return;var td=tr.firstElementChild;if(td){td.setAttribute('data-prof',ms[i].id);td.classList.add('prof-link');td.title='Zobrazit profil';var pn=praises().filter(function(x){return x.memberId===ms[i].id;}).length;if(pn)td.insertAdjacentHTML('beforeend',' <span title="Pochvaly" style="color:var(--acc)">⭐'+pn+'</span>');}
    });
  };
  var _cm=window.createMember;
  if(typeof _cm==='function')window.createMember=async function(){
    var before=members().map(function(x){return x.id;});
    var r=await _cm.apply(this,arguments);
    var arr=members(),ch=false;
    arr.forEach(function(x){if(before.indexOf(x.id)===-1&&!x.joined){x.joined=ymd(new Date());ch=true;}});
    if(ch)DB.set('members',arr);
    return r;
  };
  setInterval(function(){
    var f=document.querySelector('#memberScreen .sb-foot');
    if(!f||f.querySelector('.prof-self-btn'))return;
    var b=document.createElement('button');b.className='btn-back prof-self-btn';b.textContent='👤 MŮJ PROFIL';b.style.marginBottom='.4rem';
    b.onclick=function(){if(currentMemberId)openProfile(currentMemberId);};
    f.insertBefore(b,f.querySelector('.btn-back'));
  },1000);

  if(typeof SECTIONS!=='undefined'){
    if(!SECTIONS.some(function(x){return x.key==='praise';}))SECTIONS.push({key:'praise',label:'Pochvaly'});
    if(!SECTIONS.some(function(x){return x.key==='weekly';}))SECTIONS.push({key:'weekly',label:'Týdenní souhrn'});
  }
  if(typeof LOG_ICONS!=='undefined'){LOG_ICONS.praise='⭐';LOG_ICONS.weekly='📊';}
  function praises(){return DB.get('praises')||[];}
  function canPraise(){var m=getMember();return !!m&&(isVedeni(m.position)||isAdmin());}
  function givePraise(id,text,ping){
    var me=getMember(),m=memById(id);if(!me||!m||!canPraise()||me.id===id)return;
    var arr=praises();
    arr.push({id:uid(),memberId:id,memberName:m.displayName,text:text,byId:me.id,byName:me.displayName,time:nowStr(),ts:Date.now()});
    if(arr.length>1000)arr=arr.slice(-1000);
    DB.set('praises',arr);
    addLog('praise',me.displayName+' pochválil člena '+m.displayName+': '+text,{
      embed:rich(C_YELLOW,'⭐ POCHVALA',text,[['👤 Člen',m.displayName],['🧑 Pochválil',me.displayName],['⭐ Celkem pochval',String(arr.filter(function(x){return x.memberId===id;}).length)]],{by:me.displayName}),
      icon:'⭐',extraPing:ping?mention(m):''});
    toast('Pochvala odeslána ⭐','success');
  }
  function delPraise(pid){
    var arr=praises(),p=arr.filter(function(x){return x.id===pid;})[0],me=getMember();
    if(!p||!me||!(isAdmin()||p.byId===me.id))return;
    DB.set('praises',arr.filter(function(x){return x.id!==pid;}));
    addLog('praise','Smazána pochvala pro '+p.memberName+'.',{noDiscord:true});
    toast('Pochvala smazána','success');
  }
  function openPraise(id){
    var m=memById(id);if(!m||!canPraise())return;
    var old=document.querySelector('.praise-ov');if(old)old.remove();
    var ov=document.createElement('div');ov.className='modal-ov praise-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="modal-box" style="max-width:440px;width:94vw"><div class="modal-title">⭐ POCHVALA — '+esc(m.displayName)+'</div>'+
      '<div class="field-group"><label class="fl">ZA CO? *</label><textarea id="prTxt" class="adm-ta" maxlength="300" style="min-height:90px" placeholder="např. Skvěle vedl heist, pomohl s doplněním skladu…"></textarea></div>'+
      '<label style="display:flex;gap:.4rem;align-items:center;margin-top:.6rem;font:.6rem \'Share Tech Mono\',monospace;color:var(--text);cursor:pointer"><input type="checkbox" id="prPing" checked/> OZNAČIT ČLENA NA DISCORDU'+(m.discordId?'':' (nemá vyplněné Discord ID)')+'</label>'+
      '<div class="modal-ftr"><button class="btn-acc small" id="prOk">ODESLAT POCHVALU</button><button class="btn-ghost small" id="prNo">ZRUŠIT</button></div></div>';
    document.body.appendChild(ov);
    var T=ov.querySelector('#prTxt');
    function close(){document.removeEventListener('keydown',key,true);ov.remove();}
    function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
    document.addEventListener('keydown',key,true);
    ov.querySelector('#prNo').onclick=close;
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
    ov.querySelector('#prOk').onclick=function(){
      var tx=T.value.trim();if(!tx){toast('Napiš, za co pochvala je','error');T.focus();return;}
      givePraise(id,tx,ov.querySelector('#prPing').checked);close();openProfile(id);
    };
    T.focus();
  }

  function wcfg(){var c=DB.get('weeklycfg')||{};return {on:c.on!==false,day:c.day==null?0:c.day,hour:c.hour==null?20:c.hour,last:c.last||''};}
  function lootSum(txt){
    var s=String(txt||''),tot=0,re=/\$\s*(\d[\d\s.,\u00a0]*)/g,m,found=false;
    if((m=re.exec(s))){found=true;tot=parseAmount(m[1]);}
    if(!found){var n=parseAmount(s);if(n>=1000)tot=n;}
    return tot;
  }
  function buildWeekly(){
    var now=new Date(),from=now.getTime()-7*864e5,ms=members();
    var hs=(DB.get('heists')||[]).filter(function(h){var d=parseCz(h.date);return d&&d.getTime()>=from;});
    var esc_=hs.filter(function(h){return h.escaped;}).length,loot=0,facSum=0,cnt={};
    hs.forEach(function(h){loot+=(typeof h.lootTotal==='number'?h.lootTotal:lootSum(h.loot));facSum+=(typeof h.lootFac==='number'?h.lootFac:0);((h.crew&&h.crew.length)?h.crew:[h.memberId]).forEach(function(id){cnt[id]=(cnt[id]||0)+1;});});
    var top=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a];}).slice(0,3).map(function(id){var m=memById(id);return m?memberLabel(m)+' ('+cnt[id]+'×)':null;}).filter(Boolean);
    var ws=weeksList(8),wk=wkKey(now),un=unpaidFor(wk,ws);
    var evs=(DB.get('events')||[]).filter(function(e){var d=evStart(e);return d&&d.getTime()>=from&&d.getTime()<=now.getTime()&&e.att&&Object.keys(e.att).length;});
    var came=0,abs=0,absBy={};
    evs.forEach(function(e){Object.keys(e.att).forEach(function(id){if(e.att[id]==='came')came++;else if(e.att[id]==='absent'){abs++;absBy[id]=(absBy[id]||0)+1;}});});
    var absTxt=Object.keys(absBy).map(function(id){var m=memById(id);return m?memberLabel(m)+(absBy[id]>1?' ('+absBy[id]+'×)':''):null;}).filter(Boolean).join(', ');
    var pr=praises().filter(function(x){return x.ts>=from;});
    var fields=[
      ['💎 Heisty',hs.length?hs.length+' (ujeli '+esc_+', neujeli '+(hs.length-esc_)+')':'žádné'],
      ['💰 Loot',loot?money(loot):'—'],
      ['🏛 Frakci připadlo',facSum?money(facSum):'—'],
      ['⭐ Pochvaly',String(pr.length)],
      ['📋 Docházka',evs.length?(came+abs?Math.round(came/(came+abs)*100)+' % na '+evs.length+' '+(evs.length===1?'akci':'akcích'):'zapsána bez údajů'):'žádná zapsaná'],
      ['🏆 Nejaktivnější',top.join(', ')||'—',false],
      ['💵 Příspěvek '+wk+' — nezaplatili ('+un.length+')',un.length?un.map(function(m){return m.displayName;}).join(', '):'všichni zaplatili ✓',false]
    ];
    if(absTxt)fields.splice(5,0,['❌ Nepřišli na akce',absTxt,false]);
    var f0=new Date(from);
    return {desc:'Období: **'+f0.getDate()+'. '+(f0.getMonth()+1)+'.** – **'+now.getDate()+'. '+(now.getMonth()+1)+'. '+now.getFullYear()+'**\n*Loot je odhad z částek v $ uvedených v reportech.*',fields:fields,hs:hs.length,un:un.length};
  }
  function sendWeekly(manual){
    var w=buildWeekly();
    addLog('weekly','Týdenní souhrn — heistů: '+w.hs+', nezaplatilo: '+w.un+'.',{
      embed:rich(C_BLUE,'📊 TÝDENNÍ SOUHRN FRAKCE',w.desc,w.fields,{by:manual?rosterWho():'Automaticky'}),icon:'📊'});
    if(manual)toast('Týdenní souhrn odeslán na Discord','success');
  }
  var wkBusy=false;
  async function weeklyTick(){
    if(wkBusy||!currentMemberId||!sb||!DB.cache||DB.cache.members===undefined)return;
    var cfg=wcfg();if(!cfg.on)return;
    var now=new Date();if(now.getDay()!==cfg.day||now.getHours()<cfg.hour)return;
    var today=ymd(now);if(cfg.last===today)return;
    wkBusy=true;
    try{
      var r=await sb.from(TABLE).select('value').eq('key','weeklycfg').maybeSingle();
      var fresh=(r.data&&r.data.value)||{on:cfg.on,day:cfg.day,hour:cfg.hour,last:''};
      if(fresh.last===today){DB.cache.weeklycfg=fresh;}
      else{
        fresh.last=today;if(fresh.on===undefined)fresh.on=true;if(fresh.day==null)fresh.day=cfg.day;if(fresh.hour==null)fresh.hour=cfg.hour;
        DB.set('weeklycfg',fresh);await DB.flush();sendWeekly(false);
      }
    }catch(e){console.error(e);}
    wkBusy=false;
  }
  setInterval(weeklyTick,60000);setTimeout(weeklyTick,10000);

  var _rset=window.renderSettings;
  window.renderSettings=function(){
    _rset.apply(this,arguments);
    var host=document.getElementById('at-settings');if(!host)return;
    var cfg=wcfg(),p=document.getElementById('weeklyPanel');
    if(!p){
      p=document.createElement('div');p.id='weeklyPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
      var dn=['Neděle','Pondělí','Úterý','Středa','Čtvrtek','Pátek','Sobota'],h='';
      for(var i=0;i<24;i++)h+='<option value="'+i+'">'+(i<10?'0':'')+i+':00</option>';
      p.innerHTML='<div class="fp-title">// TÝDENNÍ SOUHRN NA DISCORD</div>'+
        '<div class="up-set" style="margin:0 0 .7rem;padding:0;border:none"><label><input type="checkbox" id="wkOn"/> POSÍLAT AUTOMATICKY</label>'+
        '<select id="wkDay" class="mc-pos-sel">'+dn.map(function(d,i){return '<option value="'+i+'">'+d+'</option>';}).join('')+'</select>'+
        '<select id="wkHour" class="mc-pos-sel">'+h+'</select></div>'+
        '<div class="att-sum">Souhrn za posledních 7 dní: heisty, odhad lootu, pochvaly, docházka, nejaktivnější a neplatiči. Posílá se do sekce „Týdenní souhrn“ (webhook jde nastavit níže). Odešle se, když je v zadaný čas někdo přihlášený.</div>'+
        '<div class="fp-ftr"><button class="btn-acc small" id="wkNow">📤 POSLAT TEĎ</button></div>';
      host.appendChild(p);
      p.addEventListener('change',function(){
        var c=wcfg();c.on=p.querySelector('#wkOn').checked;c.day=parseInt(p.querySelector('#wkDay').value)||0;c.hour=parseInt(p.querySelector('#wkHour').value)||0;
        DB.set('weeklycfg',c);toast('Nastavení souhrnu uloženo','success');
      });
      p.querySelector('#wkNow').onclick=function(){sendWeekly(true);};
    }
    p.querySelector('#wkOn').checked=cfg.on;p.querySelector('#wkDay').value=String(cfg.day);p.querySelector('#wkHour').value=String(cfg.hour);
  };

  if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.pochvaly='D';
  function renderPraiseTab(){
    var el=document.getElementById('praiseRoot');if(!el)return;
    var me=getMember();if(!me)return;
    var all=praises(),ms=members();
    var form='';
    if(canPraise()){
      form='<div class="form-panel" style="margin:1.2rem"><div class="fp-title">// NOVÁ POCHVALA (jen vedení)</div><div class="form-grid">'+
        '<div class="field-group"><label class="fl">KOHO POCHVÁLIT *</label><div class="iw"><span class="ip">&gt;_</span><select id="ptMem">'+
          ms.filter(function(x){return x.id!==me.id;}).sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');}).map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.displayName)+'</option>';}).join('')+'</select></div></div>'+
        '<div class="field-group fg-full"><label class="fl">ZA CO? *</label><textarea id="ptTxt" class="adm-ta" maxlength="300" style="min-height:80px" placeholder="např. Skvěle vedl heist, pomohl s doplněním skladu…"></textarea></div></div>'+
        '<div class="fp-ftr"><button class="btn-acc small" id="ptSend">⭐ ODESLAT POCHVALU</button><label class="ping-chk"><input type="checkbox" id="ptPing" checked/><span>🔔 Označit člena na Discordu</span></label></div></div>';
    }
    var cnt={};all.forEach(function(x){cnt[x.memberId]=(cnt[x.memberId]||0)+1;});
    var top=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a];}).slice(0,5).map(function(id,i){
      var m=memById(id);if(!m)return '';
      return '<div class="prof-li"><span>'+['🥇','🥈','🥉','4.','5.'][i]+' <span class="prof-link" data-prof="'+esc(id)+'">'+esc(m.displayName)+'</span></span><span>⭐ '+cnt[id]+'</span></div>';
    }).join('');
    var feed=all.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,50).map(function(x){
      var del=isAdmin()||x.byId===me.id;
      var m=memById(x.memberId);
      return '<div class="map-li" style="display:block;padding:.7rem .9rem;margin:0 1.2rem .5rem;background:var(--card);border:1px solid var(--border);border-left:3px solid var(--acc)">'+
        '<div style="color:var(--textb);font-size:1rem;line-height:1.45">⭐ '+esc(x.text)+'</div>'+
        '<div class="prof-sub" style="margin-top:.35rem"><span class="prof-link" data-prof="'+esc(x.memberId)+'">'+esc(m?m.displayName:x.memberName)+'</span> ← '+esc(x.byName||'?')+' · '+esc(x.time||'')+
        (del?' <button class="btn-micro del" data-pdel="'+esc(x.id)+'" style="margin-left:.4rem">✕</button>':'')+'</div></div>';
    }).join('');
    el.innerHTML=form+
      (top?'<div class="sh">// NEJVÍC POCHVALOVANÍ</div><div style="margin:0 1.2rem 1rem;padding:.5rem .9rem;background:var(--card);border:1px solid var(--border)">'+top+'</div>':'')+
      '<div class="sh">// POSLEDNÍ POCHVALY ('+all.length+')</div>'+(feed||'<div class="empty-s">// Zatím žádné pochvaly</div>');
    var b=el.querySelector('#ptSend');
    if(b)b.onclick=function(){
      var id=el.querySelector('#ptMem').value,tx=el.querySelector('#ptTxt').value.trim();
      if(!id)return;if(!tx){toast('Napiš, za co pochvala je','error');return;}
      givePraise(id,tx,el.querySelector('#ptPing').checked);renderPraiseTab();
    };
  }
  document.addEventListener('click',function(e){
    var d=e.target.closest&&e.target.closest('#praiseRoot [data-pdel]');
    if(d){delPraise(d.getAttribute('data-pdel'));renderPraiseTab();}
  });
  var _mtab=window.mTab;
  window.mTab=function(tab){var r=_mtab.apply(this,arguments);if(tab==='pochvaly')renderPraiseTab();return r;};
  if(typeof M_RENDER!=='undefined')M_RENDER.pochvaly=renderPraiseTab;

  var TRASH_KEYS={
    heists:['💎 Heist',function(x){return x.target+' — '+(x.memberName||'');}],
    warehouse:['📦 Sklad',function(x){return x.name+' ('+x.qty+' ks)';}],
    boosting:['🚗 Vozidlo',function(x){return x.name+' (Tier '+x.tier+')';}],
    excuses:['📝 Omluvenka',function(x){return (x.memberName||'')+' — '+(x.event||'');}],
    reports:['📢 Hlášení',function(x){return (x.memberName||'')+': '+String(x.body||'').slice(0,60);}],
    board:['📣 Oznámení',function(x){return x.title;}],
    clothing:['👕 Oblečení',function(x){return x.name;}],
    events:['📅 Akce',function(x){return x.title;}],
    incomes:['💰 Příjem',function(x){return (x.memberName||'')+' — $'+x.amount+' ('+(x.source||'')+')';}],
    praises:['⭐ Pochvala',function(x){return (x.memberName||'')+': '+String(x.text||'').slice(0,60);}]
  };
  var TRASH_DAYS=30,TRASH_MAX=150;
  function trashLive(){
    var a=DB.get('trash');a=Array.isArray(a)?a:[];
    var lim=Date.now()-TRASH_DAYS*864e5;
    return a.filter(function(e){return e&&e.ts>=lim;});
  }
  function trashAdd(key,items){
    var me=getMember(),by=me?me.displayName:'?',list=trashLive();
    items.forEach(function(it){list.unshift({id:uid(),key:key,item:it,by:by,ts:Date.now()});});
    if(list.length>TRASH_MAX)list=list.slice(0,TRASH_MAX);
    DB.set('trash',list);
  }
  var _dbset=DB.set;
  DB.set=function(k,v){
    try{
      if(TRASH_KEYS[k]&&Array.isArray(v)&&Array.isArray(DB.cache[k])){
        var keep={};v.forEach(function(x){if(x&&x.id)keep[x.id]=1;});
        var gone=DB.cache[k].filter(function(x){return x&&x.id&&!keep[x.id];});
        if(gone.length)trashAdd(k,gone);
      }
    }catch(e){console.error('trash',e);}
    return _dbset.apply(DB,arguments);
  };
  function trashLabel(e){var d=TRASH_KEYS[e.key];if(!d)return e.key;try{return d[1](e.item)||'(bez názvu)';}catch(x){return '(bez názvu)';}}
  function trashRestore(tid){
    var t=trashLive(),e=t.filter(function(x){return x.id===tid;})[0];if(!e)return;
    var arr=DB.get(e.key)||[];
    if(!arr.some(function(x){return x&&x.id===e.item.id;}))arr.push(e.item);
    DB.set(e.key,arr);
    DB.set('trash',t.filter(function(x){return x.id!==tid;}));
    addLog('sys',rosterWho()+' obnovil z koše: '+TRASH_KEYS[e.key][0]+' — '+trashLabel(e),{noDiscord:true});
    toast('Obnoveno ✓','success');
    renderTrash();try{refreshView();}catch(x){}
  }
  function trashPurge(tid){
    DB.set('trash',trashLive().filter(function(x){return x.id!==tid;}));
    toast('Trvale smazáno','info');renderTrash();
  }
  function trashEmpty(){DB.set('trash',[]);toast('Koš vysypán','info');renderTrash();}
  function trashAsk(title,text,ok,fn){
    if(typeof window.tscDialog==='function')window.tscDialog({title:title,text:text,ok:ok,danger:true,cancel:'ZRUŠIT'},fn);
    else if(confirm(title))fn();
  }
  function renderTrash(){
    var host=document.getElementById('at-settings');if(!host)return;
    var p=document.getElementById('trashPanel');
    if(!p){
      p=document.createElement('div');p.id='trashPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';host.appendChild(p);
      p.addEventListener('click',function(e){
        var b=e.target.closest('[data-tr]');if(!b)return;
        var a=b.getAttribute('data-tr'),id=b.getAttribute('data-id');
        if(a==='restore')trashRestore(id);
        else if(a==='purge')trashAsk('⚠ SMAZAT NAVŽDY?','Tuto položku už nepůjde vrátit.','SMAZAT',function(){trashPurge(id);});
        else if(a==='empty')trashAsk('⚠ VYSYPAT KOŠ?','Všechny položky v koši se smažou navždy.','VYSYPAT',trashEmpty);
      });
    }
    var list=trashLive();
    p.innerHTML='<div class="fp-title">// KOŠ — SMAZANÉ POLOŽKY ('+list.length+') · uchovává se '+TRASH_DAYS+' dní</div>'+
      (list.length?list.slice(0,60).map(function(e){
        var d=new Date(e.ts);
        return '<div class="tr-row"><span class="tr-type">'+esc(TRASH_KEYS[e.key]?TRASH_KEYS[e.key][0]:e.key)+'</span>'+
          '<span class="tr-name">'+esc(trashLabel(e))+'<small>smazal '+esc(e.by||'?')+' · '+d.toLocaleString('cs-CZ',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})+'</small></span>'+
          '<span class="tr-act"><button class="btn-acc small" data-tr="restore" data-id="'+esc(e.id)+'">↩ OBNOVIT</button>'+
          '<button class="btn-micro del" title="Smazat navždy" data-tr="purge" data-id="'+esc(e.id)+'">✕</button></span></div>';
      }).join('')+'<div class="fp-ftr" style="margin-top:.7rem"><button class="btn-ghost small" data-tr="empty">🗑 VYSYPAT KOŠ</button></div>'
      :'<div class="empty-s">// Koš je prázdný</div>');
  }
  var _rset2=window.renderSettings;
  window.renderSettings=function(){_rset2.apply(this,arguments);renderTrash();};
})();

;

/* ===== luxus.js ===== */
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
  var SEL='.dc,.board-post,.heist-card,.task-card,.ev-card,.member-card,.wh-item,.form-panel',raf=0,px,py,pt;
  document.addEventListener('pointermove',function(e){
    if(e.pointerType==='touch')return;
    px=e.clientX;py=e.clientY;pt=e.target;
    if(raf)return;
    raf=requestAnimationFrame(function(){
      raf=0;var c=pt&&pt.closest&&pt.closest(SEL);if(!c)return;
      var r=c.getBoundingClientRect();
      c.style.setProperty('--mx',(px-r.left)+'px');c.style.setProperty('--my',(py-r.top)+'px');
    });
  },{passive:true});

  var pal=null,prevFocus=null;
  function items(){
    var ms=[].slice.call(document.querySelectorAll('#memberScreen,#adminScreen')).filter(function(x){return !x.classList.contains('hidden');})[0];
    if(!ms)return [];
    var out=[].slice.call(ms.querySelectorAll('.sb-nav .nb')).filter(function(b){return !b.classList.contains('hidden');}).map(function(b){
      var i=b.querySelector('.ni'),l=b.querySelector('.nl');
      return {ic:i?i.textContent:'•',label:l?l.textContent:b.textContent,run:function(){b.click();}};
    });
    if(ms.id==='adminScreen'&&typeof window.goBackToMember==='function')out.push({ic:'←',label:'ZPĚT NA PORTÁL',run:function(){window.goBackToMember();}});
    if(typeof window.openPwSelf==='function')out.push({ic:'🔑',label:'ZMĚNIT HESLO',run:function(){window.openPwSelf(false);}});
    return out;
  }
  function closePal(){
    if(!pal)return;pal.remove();pal=null;
    if(prevFocus&&prevFocus.focus)prevFocus.focus();
  }
  function openPal(){
    var all=items();if(!all.length||pal)return;
    prevFocus=document.activeElement;
    pal=document.createElement('div');pal.className='lux-pal';pal.setAttribute('role','dialog');pal.setAttribute('aria-modal','true');
    pal.innerHTML='<div class="lux-pal-box"><input class="lux-pal-in" placeholder="Kam chceš skočit…" aria-label="Hledat záložku"/><div class="lux-pal-list"></div><div class="lux-pal-foot">↑↓ vybrat · Enter otevřít · Esc zavřít</div></div>';
    document.body.appendChild(pal);
    var inp=pal.querySelector('input'),list=pal.querySelector('.lux-pal-list'),cur=0,shown=[];
    function draw(){
      var q=norm(inp.value);
      shown=all.filter(function(x){return !q||norm(x.label).indexOf(q)!==-1;});
      if(cur>=shown.length)cur=Math.max(0,shown.length-1);
      list.innerHTML='';
      if(!shown.length){list.innerHTML='<div class="lux-pal-none">Nic nenalezeno</div>';return;}
      shown.forEach(function(x,i){
        var b=document.createElement('button');b.className='lux-pal-it'+(i===cur?' on':'');
        b.innerHTML='<span>'+x.ic+'</span><span></span>';b.lastChild.textContent=x.label;
        b.onclick=function(){closePal();x.run();};
        b.onmouseenter=function(){cur=i;draw();};
        list.appendChild(b);
      });
      var on=list.querySelector('.on');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest'});
    }
    inp.oninput=function(){cur=0;draw();};
    inp.onkeydown=function(e){
      if(e.key==='ArrowDown'){e.preventDefault();cur=Math.min(shown.length-1,cur+1);draw();}
      else if(e.key==='ArrowUp'){e.preventDefault();cur=Math.max(0,cur-1);draw();}
      else if(e.key==='Enter'&&shown[cur]){e.preventDefault();var x=shown[cur];closePal();x.run();}
      else if(e.key==='Escape'){e.stopPropagation();closePal();}
    };
    pal.addEventListener('mousedown',function(e){if(e.target===pal)closePal();});
    draw();inp.focus();
  }
  document.addEventListener('keydown',function(e){
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();pal?closePal():openPal();}
  },true);

  setInterval(function(){
    document.querySelectorAll('#memberScreen .sb-foot,#adminScreen .sb-foot').forEach(function(f){
      if(f.querySelector('.lux-k'))return;
      var b=document.createElement('button');b.className='lux-k';b.innerHTML='<span>⌕ HLEDAT</span><kbd>Ctrl K</kbd>';
      b.onclick=openPal;f.insertBefore(b,f.firstChild);});
  },1000);

  var scr=document.getElementById('selectScreen');
  if(scr&&!reduce){
    var cv=document.createElement('canvas');cv.id='luxDust';scr.insertBefore(cv,scr.firstChild);
    var cx=cv.getContext('2d'),W=0,H=0,P=[],N=46;
    function size(){var d=Math.min(2,devicePixelRatio||1);W=cv.width=innerWidth*d;H=cv.height=innerHeight*d;}
    function rgb(){var h=(getComputedStyle(document.documentElement).getPropertyValue('--acc')||'#c49a14').trim().replace('#','');
      if(h.length===3)h=h.replace(/(.)/g,'$1$1');var n=parseInt(h,16);return isNaN(n)?'196,154,20':((n>>16)&255)+','+((n>>8)&255)+','+(n&255);}
    size();addEventListener('resize',size);
    for(var i=0;i<N;i++)P.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.4,v:Math.random()*.00014+.00004,a:Math.random()*.5+.15,p:Math.random()*6.28});
    var col=rgb(),fr=0;
    (function loop(t){
      if(!scr.classList.contains('active')||document.hidden){setTimeout(function(){requestAnimationFrame(loop);},400);return;}
      if(++fr%90===0)col=rgb();
      cx.clearRect(0,0,W,H);
      P.forEach(function(q){
        q.y-=q.v*16;q.x+=Math.sin(t/3000+q.p)*.0003;
        if(q.y<-.02){q.y=1.02;q.x=Math.random();}
        cx.beginPath();cx.fillStyle='rgba('+col+','+(q.a*(.6+.4*Math.sin(t/900+q.p)))+')';
        cx.arc(q.x*W,q.y*H,q.r*(W/innerWidth),0,6.283);cx.fill();
      });
      requestAnimationFrame(loop);
    })(0);
  }
})();

(function(){
  function indicator(){document.querySelectorAll('#memberScreen .sb-nav,#adminScreen .sb-nav').forEach(indicatorFor);}
  function indicatorFor(nav){
    var ind=nav.querySelector('.lux-ind');
    if(!ind){
      ind=document.createElement('i');ind.className='lux-ind';nav.appendChild(ind);
      ind._mv=function(){
        var a=nav.querySelector('.nb.active');
        if(!a||!a.offsetHeight){ind.style.opacity=0;return;}
        ind.style.opacity=1;ind.style.height=a.offsetHeight+'px';ind.style.transform='translateY('+a.offsetTop+'px)';
      };
      new MutationObserver(ind._mv).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
      addEventListener('resize',ind._mv);
    }
    ind._mv();
  }
  function hello(){
    var ph=document.querySelector('#mt-board .ph'),nm=document.getElementById('sbName');
    if(!ph||!nm||!nm.textContent.trim())return;
    var h=new Date().getHours(),g=h<5?'Zdravím Vás':h<10?'Zdravím Vás':h<18?'Zdravím Vás':'Zdravím Vás';
    var el=document.querySelector('.lux-hello');
    if(!el){el=document.createElement('div');el.className='lux-hello';ph.after(el);}
    var t=g+', '+nm.textContent.trim();
    if(el.dataset.t!==t){el.dataset.t=t;el.innerHTML='';
      var b=document.createElement('b');b.textContent=nm.textContent.trim();
      el.appendChild(document.createTextNode(g+', '));el.appendChild(b);
      var s=document.createElement('small');s.textContent='ALT + 1–9 PŘEPÍNÁ ZÁLOŽKY · CTRL + K HLEDÁ';el.appendChild(s);}
  }
  setInterval(function(){if(!document.hidden){indicator();hello();}},1500);
  // Alt + číslo = záložka podle pořadí v menu
  document.addEventListener('keydown',function(e){
    if(!e.altKey||e.ctrlKey||e.metaKey||!/^[1-9]$/.test(e.key))return;
    var ms=[].slice.call(document.querySelectorAll('#memberScreen,#adminScreen')).filter(function(x){return !x.classList.contains('hidden');})[0];if(!ms)return;
    var b=[].slice.call(ms.querySelectorAll('.sb-nav .nb')).filter(function(x){return !x.classList.contains('hidden');})[+e.key-1];
    if(b){e.preventDefault();b.click();}
  });
})();

(function(){
  var prev=null;
  function nextChange(){
    if(typeof window.radioNextChange==='function')return window.radioNextChange();
    var n=new Date(),h=n.getHours(),t=new Date(n),day='dnes',hh=15;
    t.setMinutes(0,0,0);
    if(h<15)hh=15;else if(h<17)hh=17;else{t.setDate(t.getDate()+1);day='zítra';hh=15;}
    t.setHours(hh);
    return {at:t,text:day+' v '+hh+':00'};
  }
  function left(ms){
    var m=Math.max(1,Math.ceil(ms/60000));
    return m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+' min';
  }
  function tickCountdown(){
    var el=document.querySelector('#radioDisplay .radio-info-next');
    if(!el)return;
    var n=nextChange(),ms=n.at-new Date();
    el.textContent='// PŘÍŠTÍ ZMĚNA: '+n.text+' · za '+left(ms);
    el.classList.toggle('soon',ms<=5*60000);
  }

  function copy(val){
    function ok(){if(typeof toast==='function')toast('Frekvence '+val+' zkopírována ✓','success');}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(val).then(ok,fallback);}else fallback();
    function fallback(){
      var t=document.createElement('textarea');t.value=val;t.style.cssText='position:fixed;opacity:0';
      document.body.appendChild(t);t.select();
      try{document.execCommand('copy');ok();}catch(e){}
      t.remove();
    }
  }

  function enhance(){
    var host=document.getElementById('radioDisplay');if(!host)return;
    var now={};
    host.querySelectorAll('.radio-card').forEach(function(c){
      var lb=c.querySelector('.radio-label'),fr=c.querySelector('.radio-freq');
      if(!lb||!fr)return;
      var key=lb.textContent.trim(),val=fr.textContent.trim();
      now[key]=val;
      // barevný pruh podle frekvence
      c.style.borderLeftColor=getComputedStyle(fr).color;
      // zvýraznění změněné frekvence
      if(prev&&prev[key]!==undefined&&prev[key]!==val)c.classList.add('radio-flash');
      // kliknutí = zkopírovat
      if(val&&val!=='—'){
        c.classList.add('radio-copy');c.tabIndex=0;c.setAttribute('role','button');
        c.title='Klikni pro zkopírování';
        c.onclick=function(){copy(val);};
        c.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();copy(val);}};
      }
    });
    prev=now;
    tickCountdown();
  }

  var orig=window.renderMyRadio;
  if(typeof orig==='function'){
    window.renderMyRadio=function(){
      var r=orig.apply(this,arguments);
      enhance();
      return r;
    };
  }
  setInterval(tickCountdown,15000);
})();

/* ===== doplnky.js ===== */
(function(){
  function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
  var BASE_TITLE=document.title||'THE STRIKERS CREW';

  function unreadCounts(){
    var m=getMember();if(!m||m.hidden)return null;
    var cur=currentIds(m),s=loadSeen(m)||cur;
    function unseen(t){return (cur[t]||[]).filter(function(id){return (s[t]||[]).indexOf(id)===-1;});}
    var board=unseen('board');
    // oznámení k potvrzení se počítá, dokud ho člen nepotvrdí
    var conf=DB.get('boardConfirmed')||{};
    (DB.get('board')||[]).forEach(function(p){
      if(p.type==='confirm'&&!(conf[p.id]&&conf[p.id].indexOf(m.id)!==-1)&&board.indexOf(p.id)===-1)board.push(p.id);
    });
    return {board:board.length,tasks:unseen('tasks').length,messages:unseen('messages').length,ooc:unseen('ooc').length};
  }
  function setBadge(el,n){
    if(!el)return;
    el.textContent=n>99?'99+':String(n);
    el.classList.toggle('visible',n>0);
    el.classList.add('unread');
  }
  function paintBadges(){
    var c=unreadCounts();if(!c)return;
    var bb=document.getElementById('boardBadge');
    if(!bb){
      var btn=document.querySelector('#memberScreen .nb[onclick*="mTab(\'board\'"]');
      if(btn){bb=document.createElement('span');bb.className='nbadge';bb.id='boardBadge';btn.appendChild(bb);}
    }
    setBadge(bb,c.board);
    setBadge(document.getElementById('taskBadge'),c.tasks);
    setBadge(document.getElementById('msgBadge'),c.messages);
    setBadge(document.getElementById('oocBadge'),c.ooc);
    var total=c.board+c.tasks+c.messages+c.ooc;
    document.title=(total?'('+total+') ':'')+BASE_TITLE;
  }
  var _ub=window.updateBadges;
  if(typeof _ub==='function'){
    window.updateBadges=function(){var r=_ub.apply(this,arguments);try{paintBadges();}catch(e){}return r;};
  }
  setInterval(function(){try{if(typeof getMember==='function'&&getMember()&&window.updateBadges)window.updateBadges();}catch(e){}},4000);

  function p2(n){return (n<10?'0':'')+n;}
  function icsLocal(d){return d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate())+'T'+p2(d.getHours())+p2(d.getMinutes())+'00';}
  function icsEsc(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');}
  function fold(l){var o='';while(l.length>74){o+=l.slice(0,74)+'\r\n ';l=l.slice(74);}return o+l;}
  window.addToCalendar=function(id){
    var e=(DB.get('events')||[]).find(function(x){return x.id===id;});
    var d=e&&evStart(e);
    if(!e||!d){toast('Akci se nepodařilo najít','error');return;}
    var end=new Date(d.getTime()+2*3600000);
    var tp=(EV_TYPES[e.type]||EV_TYPES.other)[0];
    var stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
    var desc=tp+(e.note?'\n'+e.note:'');
    var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TSC//Frakce//CS','CALSCALE:GREGORIAN','BEGIN:VEVENT',
      'UID:'+e.id+'@tsc-frakce','DTSTAMP:'+stamp,'DTSTART:'+icsLocal(d),'DTEND:'+icsLocal(end),
      'SUMMARY:'+icsEsc(e.title)];
    if(e.place)L.push('LOCATION:'+icsEsc(e.place));
    L.push('DESCRIPTION:'+icsEsc(desc),
      'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(e.title),'END:VALARM',
      'END:VEVENT','END:VCALENDAR');
    var txt=L.map(fold).join('\r\n')+'\r\n';
    var a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar;charset=utf-8'}));
    a.download=(String(e.title).replace(/[^\w\u00C0-\u017F-]+/g,'_').slice(0,40)||'akce')+'.ics';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
    toast('Událost stažena — otevři ji a ulož do kalendáře','success');
  };
  var _ev=window.evCard;
  if(typeof _ev==='function'){
    window.evCard=function(e){
      var h=_ev.apply(this,arguments);
      if(!e||!e.id||typeof h!=='string')return h;
      var btn='<div class="ev-ics"><button class="btn-micro" onclick="addToCalendar(\''+e.id+'\')">📅 PŘIDAT DO KALENDÁŘE</button></div>';
      var i=h.lastIndexOf('</div>');
      return i<0?h:h.slice(0,i)+btn+h.slice(i);
    };
  }

  function makeFilter(host,id,placeholder,itemSel){
    if(!host||document.getElementById(id))return;
    var i=document.createElement('input');
    i.id=id;i.type='search';i.className='wh-search lux-find';i.placeholder=placeholder;i.setAttribute('aria-label',placeholder);
    host.parentNode.insertBefore(i,host);
    var none=document.createElement('div');none.className='empty-s lux-find-none';none.style.display='none';none.textContent='// Nic nenalezeno';
    host.parentNode.insertBefore(none,host.nextSibling);
    function apply(){
      var q=norm(i.value.trim()),n=0,tot=0;
      host.querySelectorAll(itemSel).forEach(function(el){
        tot++;var ok=!q||norm(el.textContent).indexOf(q)!==-1;
        el.style.display=ok?'':'none';if(ok)n++;
      });
      none.style.display=(q&&tot&&!n)?'':'none';
    }
    i.oninput=apply;i._apply=apply;
  }
  function reapply(id){var i=document.getElementById(id);if(i&&i._apply)i._apply();}
  makeFilter(document.getElementById('contactsList'),'contactQ','🔍 Hledat kontakt (přezdívka, jméno, číslo)…','.contact-card');
  makeFilter(document.getElementById('rosterMember'),'rosterQ','🔍 Hledat v crew listu (jméno, přezdívka, hodnost)…','tbody tr');
  makeFilter(document.getElementById('rosterAdmin'),'rosterQA','🔍 Hledat v crew listu (jméno, přezdívka, hodnost)…','tbody tr');
  var _rc=window.renderContacts;
  if(typeof _rc==='function')window.renderContacts=function(){var r=_rc.apply(this,arguments);reapply('contactQ');return r;};
  var _rr=window.renderRoster;
  if(typeof _rr==='function')window.renderRoster=function(admin){var r=_rr.apply(this,arguments);reapply(admin?'rosterQA':'rosterQ');return r;};

  var lowOnly={m:false,a:false},ctx=null;
  function isLow(i){return i.qty===0||(i.min>0&&i.qty<=i.min);}
  var _wv=window.whView;
  if(typeof _wv==='function'){
    window.whView=function(items){
      var out=_wv.apply(this,arguments);
      return (ctx&&lowOnly[ctx])?out.filter(isLow):out;
    };
  }
  function wrapWh(name,scope){
    var o=window[name];if(typeof o!=='function')return;
    window[name]=function(){
      ctx=scope;
      try{var r=o.apply(this,arguments);}finally{ctx=null;}
      var b=document.querySelector('.wh-lowbtn[data-s="'+scope+'"]');
      if(b){var n=(DB.get('warehouse')||[]).filter(isLow).length;b.firstChild.nodeValue='⚠ JEN MÁLO ZÁSOB ('+n+')';b.classList.toggle('on',lowOnly[scope]);}
      return r;
    };
  }
  wrapWh('renderMemberWarehouse','m');
  wrapWh('renderAdminWarehouse','a');
  document.querySelectorAll('.wh-tools').forEach(function(t){
    if(t.querySelector('.wh-lowbtn'))return;
    var scope=t.closest('#mt-warehouse')?'m':'a';
    var b=document.createElement('button');
    b.className='wh-lowbtn';b.type='button';b.dataset.s=scope;b.appendChild(document.createTextNode('⚠ JEN MÁLO ZÁSOB'));
    b.onclick=function(){
      lowOnly[scope]=!lowOnly[scope];
      var f=window[scope==='m'?'renderMemberWarehouse':'renderAdminWarehouse'];if(f)f();
    };
    t.appendChild(b);
  });

  var KEY='tsc_custom_color';
  function parseHex(s){
    s=String(s||'').trim().replace(/^#/,'');
    if(/^[0-9a-f]{3}$/i.test(s))s=s.replace(/(.)/g,'$1$1');
    if(!/^[0-9a-f]{6}$/i.test(s))return null;
    var n=parseInt(s,16);return [(n>>16)&255,(n>>8)&255,n&255];
  }
  function toHex(c){return '#'+c.map(function(v){return ('0'+Math.max(0,Math.min(255,Math.round(v))).toString(16)).slice(-2);}).join('');}
  function lum(c){return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255;}
  // příliš tmavá barva by na černém pozadí nebyla vidět → ztlumit k bílé
  function readable(c){var k=0;while(lum(c)<0.28&&k++<20)c=c.map(function(v){return v+(255-v)*0.1;});return c.map(Math.round);}
  function applyCustom(rgb,save){
    var c=readable(rgb),hex=toHex(c),dim=toHex(c.map(function(v){return v*0.55;}));
    var r=document.documentElement.style;
    r.setProperty('--acc',hex);r.setProperty('--acc-dim',dim);
    r.setProperty('--acc-glow',hex+'22');r.setProperty('--acc-dark',hex+'0d');
    if(save)lsSet(KEY,toHex(rgb));
  }
  var saved=parseHex(lsGet(KEY));
  if(saved)applyCustom(saved,false);
  function enhancePop(pop){
    if(pop.querySelector('.theme-custom'))return;
    pop.classList.add('has-custom');
    var cur=parseHex(lsGet(KEY))||parseHex(getComputedStyle(document.documentElement).getPropertyValue('--acc'))||[196,154,20];
    var w=document.createElement('div');w.className='theme-custom';
    w.innerHTML='<div class="tc-lbl">VLASTNÍ BARVA</div>'+
      '<div class="tc-row"><input type="color" class="tc-pick" aria-label="Výběr barvy"/><input type="text" class="tc-hex" maxlength="7" placeholder="#c49a14" aria-label="HEX"/></div>'+
      '<div class="tc-row tc-rgb"><label>R<input type="number" min="0" max="255" class="tc-r"/></label><label>G<input type="number" min="0" max="255" class="tc-g"/></label><label>B<input type="number" min="0" max="255" class="tc-b"/></label></div>'+
      '<button type="button" class="tc-reset">↺ VRÁTIT ZLATOU</button>';
    pop.appendChild(w);
    w.addEventListener('click',function(e){e.stopPropagation();}); // jinak by klik zavřel okno
    var pick=w.querySelector('.tc-pick'),hex=w.querySelector('.tc-hex'),
        R=w.querySelector('.tc-r'),G=w.querySelector('.tc-g'),B=w.querySelector('.tc-b');
    function fill(c,except){
      if(except!=='pick')pick.value=toHex(c);
      if(except!=='hex')hex.value=toHex(c);
      if(except!=='rgb'){R.value=c[0];G.value=c[1];B.value=c[2];}
    }
    function set(c,except){fill(c,except);applyCustom(c,true);pop.querySelectorAll('.theme-dot').forEach(function(d){d.classList.remove('on');});}
    fill(cur);
    pick.oninput=function(){var c=parseHex(pick.value);if(c)set(c,'pick');};
    hex.oninput=function(){var c=parseHex(hex.value);if(c)set(c,'hex');};
    function fromRgb(){
      var c=[R,G,B].map(function(x){var v=parseInt(x.value,10);return isNaN(v)?0:Math.max(0,Math.min(255,v));});
      set(c,'rgb');
    }
    R.oninput=G.oninput=B.oninput=fromRgb;
    w.querySelector('.tc-reset').onclick=function(){
      try{localStorage.removeItem(KEY);}catch(e){}
      var r=document.documentElement.style;
      r.setProperty('--acc','#c49a14');r.setProperty('--acc-dim','#7a6010');r.setProperty('--acc-glow','#c49a1422');r.setProperty('--acc-dark','#c49a140d');
      lsSet('tsc_theme','0');fill([196,154,20]);
    };
    // výběr hotového motivu zruší vlastní barvu
    pop.querySelectorAll('.theme-dot').forEach(function(d){
      d.addEventListener('click',function(){try{localStorage.removeItem(KEY);}catch(e){}});
    });
    var rc=pop.getBoundingClientRect();
    if(rc.right>innerWidth-8)pop.style.left=Math.max(8,innerWidth-rc.width-8)+'px';
    if(rc.bottom>innerHeight-8)pop.style.top=Math.max(8,innerHeight-rc.height-8)+'px';
  }
  new MutationObserver(function(list){
    list.forEach(function(m){m.addedNodes.forEach(function(n){
      if(n.nodeType===1&&n.classList&&n.classList.contains('theme-pop'))enhancePop(n);
    });});
  }).observe(document.body,{childList:true});
})();

(function(){
  var g=function(id){return document.getElementById(id);};

  /*GEN_START*/
  var UP='ABCDEFGHJKLMNPQRSTUVWXYZ',LO='abcdefghijkmnopqrstuvwxyz',DG='23456789'; 
  function rnd(n){ 
    var a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;
    do{crypto.getRandomValues(a);}while(a[0]>=lim);
    return a[0]%n;
  }
  function genPass(){
    var all=UP+LO+DG,c=[UP[rnd(UP.length)],LO[rnd(LO.length)],DG[rnd(DG.length)]];
    while(c.length<12)c.push(all[rnd(all.length)]);
    for(var i=c.length-1;i>0;i--){var j=rnd(i+1),t=c[i];c[i]=c[j];c[j]=t;}
    return c.slice(0,4).join('')+'-'+c.slice(4,8).join('')+'-'+c.slice(8).join('');
  }

  function copyText(txt,okMsg){
    function ok(){if(typeof toast==='function')toast(okMsg,'success');}
    function fb(){
      var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';
      document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}t.remove();
    }
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
  }

  function addGenRow(inputIds){
    var first=g(inputIds[0]);if(!first||first.dataset.gen)return;
    first.dataset.gen='1';
    var fg=first.closest('.field-group');if(!fg)return;
    var row=document.createElement('div');row.className='gen-row';
    row.innerHTML='<button type="button" class="gen-b gen-go">🎲 GENEROVAT</button><button type="button" class="gen-b gen-eye">👁 ZOBRAZIT</button><button type="button" class="gen-b gen-cp">📋 KOPÍROVAT</button>';
    fg.appendChild(row);
    function els(){return inputIds.map(g).filter(Boolean);}
    function show(v){els().forEach(function(e){e.type=v?'text':'password';});row.querySelector('.gen-eye').firstChild.nodeValue=v?'🙈 SKRÝT':'👁 ZOBRAZIT';}
    row.querySelector('.gen-go').onclick=function(){var p=genPass();els().forEach(function(e){e.value=p;});show(true);};
    row.querySelector('.gen-eye').onclick=function(){show(first.type==='password');};
    row.querySelector('.gen-cp').onclick=function(){if(!first.value){toast('Nejdřív vygeneruj heslo','error');return;}copyText(first.value,'Heslo zkopírováno ✓');};
  }
  addGenRow(['nm-pass']);
  addGenRow(['pw-new','pw-confirm']);

  // okno s hotovou zprávou pro nového člena
  function showCredentials(o){
    var old=document.querySelector('.cred-ov');if(old)old.remove();
    var msg='Ahoj'+(o.name?' '+o.name:'')+', tady jsou tvoje přihlašovací údaje do portálu:\n\n'+
      '🌐 Web: '+location.origin+'\n📧 E-mail: '+o.email+'\n🔑 Heslo: '+o.pass+'\n\n'+
      'Heslo je dočasné — po prvním přihlášení si ho změň na vlastní (okno se nabídne samo, jde i přes 🔑 v menu).';
    var ov=document.createElement('div');ov.className='modal-ov cred-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="modal-box" style="max-width:460px;width:94vw">'+
      '<div class="modal-title">'+(o.reset?'🔑 HESLO ZMĚNĚNO':'✅ ÚČET VYTVOŘEN')+'</div>'+
      '<div style="font-size:.9rem;line-height:1.5;color:var(--textb);margin-bottom:.6rem">Zkopíruj zprávu a pošli ji člověku <b>v soukromé zprávě</b>. Po zavření okna se heslo už nezobrazí.</div>'+
      '<textarea class="cred-ta" readonly rows="9"></textarea>'+
      '<div class="modal-ftr"><button class="btn-acc small cred-cp">📋 KOPÍROVAT ZPRÁVU</button><button class="btn-ghost small cred-x">ZAVŘÍT</button></div></div>';
    document.body.appendChild(ov);
    var ta=ov.querySelector('.cred-ta');ta.value=msg;
    function close(){document.removeEventListener('keydown',key,true);ov.remove();}
    function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
    document.addEventListener('keydown',key,true);
    ov.querySelector('.cred-x').onclick=close;
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
    ov.querySelector('.cred-cp').onclick=function(){copyText(msg,'Zpráva zkopírována ✓');};
    ta.focus();ta.select();
  }

  var _cm=window.createMember;
  if(typeof _cm==='function'){
    window.createMember=async function(){
      var email=((g('nm-email')||{}).value||'').trim().toLowerCase(),pass=(g('nm-pass')||{}).value||'',name=((g('nm-name')||{}).value||'').trim();
      var had=(DB.get('members')||[]).some(function(m){return (m.email||'').toLowerCase()===email;});
      var r=await _cm.apply(this,arguments);
      try{
        var ok=!had&&email&&(DB.get('members')||[]).some(function(m){return (m.email||'').toLowerCase()===email;});
        if(ok&&pass)showCredentials({email:email,pass:pass,name:name});
      }catch(e){}
      return r;
    };
  }

  var _cp=window.changePassword;
  if(typeof _cp==='function'){
    window.changePassword=async function(){
      var id=(g('pw-member')||{}).value,pass=(g('pw-new')||{}).value||'';
      var r=await _cp.apply(this,arguments);
      try{
        var st=(g('pwStatus')||{}).textContent||'';
        if(/^\/\/ HESLO ZMĚNĚNO/.test(st)){
          var m=(DB.get('members')||[]).find(function(x){return x.id===id;});
          if(m&&pass)showCredentials({email:m.email||'',pass:pass,name:m.displayName,reset:true});
        }
      }catch(e){}
      return r;
    };
  }
})();

(function(){
  var MIN_DAYS=4;
  window.onVacation=function(mid,wk){
    var days=0;
    (DB.get('excuses')||[]).forEach(function(e){
      if(e.memberId!==mid||e.status!=='accepted'||!e.date)return;
      var a=new Date(e.date+'T12:00:00'),b=new Date((e.dateTo||e.date)+'T12:00:00');
      if(isNaN(a)||isNaN(b)||b<a||(b-a)/864e5>366)return;
      for(var x=new Date(a);x<=b;x.setDate(x.getDate()+1))if(weekKeyOf(x)===wk)days++;
    });
    return days>=MIN_DAYS;
  };

  var from=document.getElementById('excDate'),len=document.getElementById('excLength');
  if(from&&len&&!document.getElementById('excDateTo')){
    var fg=from.closest('.field-group');
    fg.querySelector('.fl').textContent='DATUM — OD';
    var g=document.createElement('div');g.className='field-group';
    g.innerHTML='<label class="fl">DATUM — DO (poslední den nepřítomnosti)</label><div class="iw"><span class="ip">&gt;_</span><input type="date" id="excDateTo"/></div>';
    fg.after(g);
    var evG=document.getElementById('excEvent').closest('.field-group');if(evG)evG.classList.add('fg-full');
    var to=document.getElementById('excDateTo');
    len.placeholder='doplní se samo z dat Od–Do (jde i přepsat ručně)';

    var d=function(v){return v?new Date(v+'T12:00:00'):null;};
    var fmt=function(x){return x.getDate()+'. '+(x.getMonth()+1)+'.';};
    var word=function(n){return n===1?'den':(n>=2&&n<=4?'dny':'dní');};
    var calc=function(){
      to.min=from.value||'';
      var a=d(from.value),b=d(to.value);
      if(!a||!b)return;
      if(b<a){len.value='';return;}
      var days=Math.round((b-a)/864e5)+1;
      len.value=days===1?'1 den ('+fmt(a)+' '+a.getFullYear()+')'
        :days+' '+word(days)+' ('+fmt(a)+' – '+fmt(b)+' '+b.getFullYear()+')';
    };
    ['input','change'].forEach(function(ev){from.addEventListener(ev,calc);to.addEventListener(ev,calc);});

    var _se=window.submitExcuse;
    if(typeof _se==='function'){
      window.submitExcuse=function(){
        var a=d(from.value),b=d(to.value),toVal=to.value,n0=(DB.get('excuses')||[]).length;
        if(a&&b&&b<a){
          var st=document.getElementById('excStatus');
          if(st)st.textContent='// "DO" NESMÍ BÝT PŘED "OD"';
          toast('Datum „Do“ je dřív než „Od“','error');return;
        }
        var r=_se.apply(this,arguments);
        var arr=DB.get('excuses')||[];
        if(arr.length>n0){ 
          if(toVal){arr[arr.length-1].dateTo=toVal;DB.set('excuses',arr);}
          to.value='';
        }
        return r;
      };
    }
  }

  function paintRange(hostId,list){
    var cards=document.querySelectorAll('#'+hostId+' .excuse-card');
    list.slice().reverse().forEach(function(e,i){
      var c=cards[i];if(!c||!e.dateTo||e.dateTo===e.date||c.querySelector('.exc-range'))return;
      var det=c.querySelector('.excuse-detail');
      if(det)det.insertAdjacentHTML('afterend','<div class="excuse-detail exc-range">🌴 Nepřítomnost do: <strong>'+esc(e.dateTo)+'</strong>'+(e.length?' · '+esc(e.length):'')+'</div>');
    });
  }
  var _rae=window.renderAdminExcuses;
  if(typeof _rae==='function')window.renderAdminExcuses=function(){
    var r=_rae.apply(this,arguments);paintRange('allExcuses',DB.get('excuses')||[]);return r;
  };
  var _rme=window.renderMyExcuses;
  if(typeof _rme==='function')window.renderMyExcuses=function(){
    var r=_rme.apply(this,arguments),m=getMember();
    if(m)paintRange('myExcuses',(DB.get('excuses')||[]).filter(function(e){return e.memberId===m.id;}));
    return r;
  };

  /* D) Finance: dovolená = příspěvek se nepočítá */
  var _rmf=window.renderMyFinance;
  if(typeof _rmf==='function')window.renderMyFinance=function(){
    var r=_rmf.apply(this,arguments),m=getMember();
    if(m&&onVacation(m.id,getWeekKey())){
      var row=document.querySelector('#myFinance .fa-pay-row');
      if(row&&/Povinný týdenní/.test(row.textContent)){
        row.className='fa-pay-row paid';
        row.innerHTML='<span class="fa-pay-name">Povinný týdenní příspěvek</span><span class="fa-pay-status paid">🌴 DOVOLENÁ — NEPLATÍŠ</span>';
      }
    }
    return r;
  };
  var _ub=window.updateBadges;
  if(typeof _ub==='function')window.updateBadges=function(){
    var r=_ub.apply(this,arguments),m=getMember();
    if(m&&onVacation(m.id,getWeekKey())){var fb=document.getElementById('financeBadge');if(fb)fb.classList.remove('visible');}
    return r;
  };
  var _raf=window.renderAdminFinance;
  if(typeof _raf==='function')window.renderAdminFinance=function(){
    var r=_raf.apply(this,arguments),wk=getWeekKey();
    var box=[].slice.call(document.querySelectorAll('#financeAdminPanel .fa-member-payments')).filter(function(b){
      var t=b.querySelector('.fa-exp-title');return t&&t.textContent.indexOf('// TÝDENNÍ PŘÍSPĚVEK')===0;})[0];
    if(box)(DB.get('members')||[]).forEach(function(m){
      if(!onVacation(m.id,wk))return;
      [].forEach.call(box.querySelectorAll('.fa-pay-row.unpaid'),function(row){
        var n=row.querySelector('.fa-pay-name');
        if(n&&n.textContent===m.displayName){
          row.className='fa-pay-row paid';
          row.lastElementChild.innerHTML='<span class="fa-pay-status paid">🌴 DOVOLENÁ</span>';
        }
      });
    });
    return r;
  };
})();

(function(){
  var DEF_TPL='{prezdivka} - {tyden}';
  function acc(){return DB.get('bankacc')||{};}
  function boss(){var m=getMember();return !!m&&m.position==='Mastermind';}
  function tplOf(){return DEF_TPL;} 
  function feeRow(){
    var fs=DB.get('finsettings')||{},f=Number(fs.weeklyFee)||0;if(f<=0)return '';
    var D=['neděle','pondělí','úterý','středa','čtvrtek','pátek','sobota'];
    return '<div class="bank-meta"><span>TÝDENNÍ PŘÍSPĚVEK</span><b>'+money(f)+' · splatnost: '+D[parseInt(fs.feeDay)||0]+'</b></div>';
  }
  function wk(){var w=(getWeekKey().split('W')[1]||'');return 'W'+(w.length<2?'0'+w:w);}
  function fill(tpl,m){
    var n=(typeof rosterNames==='function')?rosterNames(m):{nick:''};
    return String(tpl||'').replace(/\{jmeno\}/gi,m.displayName).replace(/\{prezdivka\}/gi,n.nick||m.displayName).replace(/\{tyden\}/gi,wk()).trim();
  }
  function copyTxt(txt,msg){
    function ok(){toast(msg,'success');}
    function fb(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}t.remove();}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
  }

  function balRow(admin){
    function n(v){v=parseFloat(v);return isNaN(v)||v<0?0:v;}
    var lg=DB.get('acctlog');lg=Array.isArray(lg)?lg:[];
    var b=DB.get('acctbase'),p=(b&&typeof b.P==='number')?b.P:0,od=0;
    lg.forEach(function(x){var a=n(x.amount),o=x.type==='out';if(x.cur==='P')p+=o?-a:a;else if(o)od+=a;});
    var h='';
    if(admin){
      var fin=DB.get('finance')||{payments:[],expenses:[]},inc=(DB.get('incomes')||[]).filter(function(i){return i.status==='confirmed';});
      var d=(fin.payments||[]).reduce(function(s,x){return s+n(x.amount);},0)+inc.reduce(function(s,x){return s+n(x.amount);},0)-(fin.expenses||[]).reduce(function(s,x){return s+n(x.amount);},0)-od;
      h+='<div class="bank-meta"><span>BILANCE DOLARY</span><b>'+money(Math.round(d*100)/100)+'</b></div>';
    }
    return h;
  }
  function cardHtml(admin){
    var a=acc(),num=String(a.number||'').trim(),me=getMember(),tpl=tplOf(a);
    var head='<div class="bank-head"><span class="bank-t">🏦 // BANKOVNÍ ÚČET FRAKCE</span>'+
      (boss()?'<button class="btn-acc small" data-bank="edit">✎ UPRAVIT</button>':'')+'</div>';
    if(!num)return head+'<div class="bank-empty">'+(boss()?'Účet zatím není nastavený — klikni na „UPRAVIT“.':'Vedení zatím nenastavilo číslo účtu.')+'</div>';
    var h=head+
      '<div class="bank-row"><div class="bank-num">'+esc(num)+'</div><button class="btn-micro" data-bank="copy">📋 KOPÍROVAT</button></div>'+
      (a.holder?'<div class="bank-meta"><span>MAJITEL</span><b>'+esc(a.holder)+'</b></div>':'')+balRow(admin)+feeRow();
    var mine=(me&&tpl)?fill(tpl,me):'';
    if(mine)h+='<div class="bank-ref"><span>POZNÁMKA PRO PLATBU — NAPIŠ PŘESNĚ TAKTO</span><div class="bank-refrow"><code>'+esc(mine)+'</code><button class="btn-micro" data-bank="copyref" data-ref="'+esc(mine)+'">📋 KOPÍROVAT</button></div></div>';
    if(a.note)h+='<div class="bank-note">'+esc(a.note)+'</div>';
    if(admin&&tpl){
      var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden;});
      h+='<details class="bank-all"><summary>👥 POZNÁMKY PLATEB VŠECH ČLENŮ ('+ms.length+')</summary>'+ms.map(function(x){
        var t=fill(tpl,x);
        return '<div class="bank-li"><span class="n">'+esc(x.displayName)+'</span><code>'+esc(t)+'</code><button class="btn-micro" data-bank="copyref" data-ref="'+esc(t)+'">📋</button></div>';
      }).join('')+'</details>';
    }
    if(a.by)h+='<div class="bank-by">// naposledy upravil '+esc(a.by)+(a.date?' — '+esc(a.date):'')+'</div>';
    return h;
  }
  var openAll=false;
  function paint(id,beforeId,admin){
    var before=document.getElementById(beforeId);if(!before)return;
    var c=document.getElementById(id);
    if(!c){c=document.createElement('div');c.id=id;c.className='bank-card';before.parentNode.insertBefore(c,before);}
    var d=c.querySelector('.bank-all');if(d)openAll=d.open;
    c.innerHTML=cardHtml(admin);
    d=c.querySelector('.bank-all');if(d&&openAll)d.open=true;
  }
  function paintAll(){paint('bankCardM','myFinance',false);paint('bankCardA','financeAdminPanel',true);}

  var _rmf=window.renderMyFinance;
  if(typeof _rmf==='function')window.renderMyFinance=function(){var r=_rmf.apply(this,arguments);paint('bankCardM','myFinance',false);return r;};
  var _raf=window.renderAdminFinance;
  if(typeof _raf==='function')window.renderAdminFinance=function(){var r=_raf.apply(this,arguments);paint('bankCardA','financeAdminPanel',true);return r;};

  function openEdit(){
    if(!boss()){toast('Číslo účtu může měnit jen Mastermind','error');return;}
    var a=acc(),old=document.querySelector('.bank-ov');if(old)old.remove();
    var ov=document.createElement('div');ov.className='modal-ov bank-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="modal-box" style="max-width:460px;width:94vw;max-height:92vh;overflow-y:auto"><div class="modal-title">🏦 BANKOVNÍ ÚČET FRAKCE</div>'+
      '<div class="field-group"><label class="fl">ČÍSLO ÚČTU *</label><div class="iw"><span class="ip">#</span><input type="text" id="bkNum" maxlength="60"/></div></div>'+
      '<div class="field-group" style="margin-top:.7rem"><label class="fl">MAJITEL / NÁZEV ÚČTU</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="bkHolder" maxlength="80"/></div></div>'+
      '<div class="field-group" style="margin-top:.7rem"><label class="fl">POZNÁMKA PRO PLATBY (pevná)</label>'+
        '<div class="bank-hint">Každý člen píše do poznámky platby: <b>Přezdívka - WXX</b> (jeho přezdívka a číslo aktuálního týdne). Nastavuje se samo, nejde měnit.</div>'+
        '<div class="bank-prev" id="bkPrev"></div></div>'+
      '<div class="field-group" style="margin-top:.7rem"><label class="fl">DODATEČNÁ INFO PRO ČLENY (nepovinné)</label><textarea id="bkNote" class="adm-ta" maxlength="300" style="min-height:70px" placeholder="např. Částku neměň, platbu pošli nejpozději v neděli."></textarea></div>'+
      '<label style="display:flex;gap:.4rem;align-items:center;margin-top:.6rem;font:.6rem \'Share Tech Mono\',monospace;color:var(--text);cursor:pointer"><input type="checkbox" id="bkDc" checked/> OZNÁMIT ZMĚNU NA DISCORDU</label>'+
      '<div id="bkMsg" class="smsg" style="margin-top:.4rem;min-height:1em;color:#e05555"></div>'+
      '<div class="modal-ftr"><button class="btn-acc small" id="bkOk">ULOŽIT</button><button class="btn-ghost small" id="bkNo">ZRUŠIT</button></div></div>';
    document.body.appendChild(ov);
    var N=ov.querySelector('#bkNum'),H=ov.querySelector('#bkHolder'),T=ov.querySelector('#bkNote'),V=ov.querySelector('#bkPrev');
    N.value=a.number||'';H.value=a.holder||'';T.value=a.note||'';
    function prev(){var me=getMember(),t=me?fill(DEF_TPL,me):'';V.innerHTML='Náhled pro tebe: <code>'+esc(t)+'</code>';}
    prev();
    function close(){document.removeEventListener('keydown',key,true);ov.remove();}
    function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
    document.addEventListener('keydown',key,true);
    ov.querySelector('#bkNo').onclick=close;
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
    ov.querySelector('#bkOk').onclick=function(){
      if(!boss()){toast('Číslo účtu může měnit jen Mastermind','error');return;}
      var num=N.value.trim();
      if(!num){ov.querySelector('#bkMsg').textContent='// ZADEJ ČÍSLO ÚČTU';N.focus();return;}
      var me=getMember(),prevNum=acc().number||'';
      var data={number:num,holder:H.value.trim(),note:T.value.trim(),by:me.displayName,date:nowStr()};
      DB.set('bankacc',data);
      var dc=ov.querySelector('#bkDc').checked;
      addLog('fin',me.displayName+' změnil bankovní účet frakce'+(prevNum&&prevNum!==num?' ('+prevNum+' → '+num+')':'')+'.',dc?{
        embed:rich(C_YELLOW,'🏦 BANKOVNÍ ÚČET FRAKCE',data.note||null,[['🔢 Číslo účtu','`'+num+'`'],['👤 Majitel',data.holder||'—'],['📝 Poznámka k platbě','`Přezdívka - WXX`'],['🧑 Změnil',me.displayName]],{by:me.displayName})
      }:{noDiscord:true});
      toast('Bankovní účet uložen ✓','success');
      close();paintAll();
    };
    N.focus();
  }

  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-bank]');if(!b)return;
    var k=b.getAttribute('data-bank');
    if(k==='edit')openEdit();
    else if(k==='copy'){var n=String(acc().number||'').trim();if(n)copyTxt(n,'Číslo účtu zkopírováno ✓');}
    else if(k==='copyref'){var t=b.getAttribute('data-ref');if(t)copyTxt(t,'Text do poznámky zkopírován ✓');}
  });
})();

;

/* ===== wow.js ===== */
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function holo(box){
    if(box.dataset.holo)return;box.dataset.holo='1';
    box.addEventListener('pointermove',function(e){
      if(e.pointerType==='touch')return;
      var r=box.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      box.style.setProperty('--hx',(x*100)+'%');box.style.setProperty('--hy',(y*100)+'%');
      box.style.setProperty('--fx',(x*100)+'%');
      if(!reduce){box.style.setProperty('--rx',((.5-y)*7).toFixed(2)+'deg');box.style.setProperty('--ry',((x-.5)*9).toFixed(2)+'deg');}
    });
    box.addEventListener('pointerleave',function(){
      box.style.setProperty('--rx','0deg');box.style.setProperty('--ry','0deg');box.style.setProperty('--fx','-30%');
    });
  }
  new MutationObserver(function(list){
    list.forEach(function(m){m.addedNodes.forEach(function(n){
      if(n.nodeType===1&&n.classList&&n.classList.contains('prof-ov')){var b=n.querySelector('.prof-box');if(b)holo(b);}
    });});
  }).observe(document.body,{childList:true});

  var cv=null,cx=null,parts=[],run=false,W=0,H=0,D=1;
  function rgb(){
    var h=(getComputedStyle(document.documentElement).getPropertyValue('--acc')||'#c49a14').trim().replace('#','');
    if(h.length===3)h=h.replace(/(.)/g,'$1$1');var n=parseInt(h,16);
    return isNaN(n)?[196,154,20]:[(n>>16)&255,(n>>8)&255,n&255];
  }
  function palette(){
    var c=rgb(),lt=c.map(function(v){return Math.round(v+(255-v)*.55);}),dk=c.map(function(v){return Math.round(v*.7);});
    return [c,lt,dk,[255,248,225]].map(function(a){return 'rgb('+a.join(',')+')';});
  }
  function size(){D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;cx.setTransform(D,0,0,D,0,0);}
  function mk(x,y,vx,vy,g,cols,rain){
    return {x:x,y:y,vx:vx,vy:vy,g:g,w:5+Math.random()*7,h:4+Math.random()*6,r:Math.random()*6.28,vr:(Math.random()-.5)*.3,
      c:cols[Math.floor(Math.random()*cols.length)],coin:Math.random()<.35,ph:Math.random()*6.28,vp:.08+Math.random()*.12,rain:rain};
  }
  function burst(){
    if(reduce)return;
    if(!cv){cv=document.createElement('canvas');cv.id='wowConfetti';document.body.appendChild(cv);cx=cv.getContext('2d');size();}
    var cols=palette(),i;
    for(i=0;i<150;i++)parts.push(mk(Math.random()*W,-20-Math.random()*H*.5,(Math.random()-.5)*2.4,1.5+Math.random()*3.5,.045,cols,true));
    for(i=0;i<55;i++){
      parts.push(mk(0,H,3+Math.random()*7,-(11+Math.random()*9),.26,cols,false));
      parts.push(mk(W,H,-(3+Math.random()*7),-(11+Math.random()*9),.26,cols,false));
    }
    if(!run){run=true;requestAnimationFrame(loop);}
  }
  function loop(){
    if(!cv)return;
    cx.clearRect(0,0,W,H);
    parts=parts.filter(function(p){return p.y<H+30;});
    parts.forEach(function(p){
      p.vy+=p.g;p.vx*=p.rain?.998:.985;if(!p.rain)p.vy*=.99;
      p.x+=p.vx+Math.sin(p.ph)*(p.rain?.6:0);p.y+=p.vy;p.r+=p.vr;p.ph+=p.vp;
      cx.fillStyle=p.c;
      if(p.coin){cx.beginPath();cx.ellipse(p.x,p.y,Math.max(.6,Math.abs(Math.cos(p.ph))*p.w/1.5),p.w/1.5,0,0,6.283);cx.fill();}
      else{cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.scale(1,Math.abs(Math.cos(p.ph))*.9+.1);cx.fillRect(-p.w/2,-p.h/2,p.w,p.h);cx.restore();}
    });
    if(!parts.length){run=false;cv.remove();cv=null;cx=null;return;}
    requestAnimationFrame(loop);
  }
  window.tscBurst=burst;
  addEventListener('resize',function(){if(cv)size();});
  var _t=window.toast;
  if(typeof _t==='function'){
    window.toast=function(msg){
      var r=_t.apply(this,arguments);
      try{
        var s=String(msg||'');
        if(/^Pochvala odeslána/.test(s)||/^Povýšeno na/.test(s))burst();
        else if(/^Heist report odeslán/.test(s)){var a=DB.get('heists')||[],h=a[a.length-1];if(h&&h.escaped)burst();}
      }catch(e){}
      return r;
    };
  }

  var prev={},C=251.33;
  function pct(a,b){return b?Math.round(a/b*100):null;}
  function data(){
    var heists=DB.get('heists')||[],ok=heists.filter(function(h){return h.escaped;}).length;
    var ms=(DB.get('members')||[]).filter(function(m){return !m.hidden;});
    var fin=DB.get('finance')||{payments:[]},wk=getWeekKey();
    ms=ms.filter(function(m){return !(window.onVacation&&onVacation(m.id,wk));});
    var paid=ms.filter(function(m){return (fin.payments||[]).some(function(p){return p.memberId===m.id&&p.weekKey===wk&&(p.expenseId==='weekly'||!p.expenseId);});}).length;
    var wh=DB.get('warehouse')||[],good=wh.filter(function(i){return !(i.qty===0||(i.min>0&&i.qty<=i.min));}).length;
    var came=0,abs=0;
    (DB.get('events')||[]).forEach(function(e){Object.keys(e.att||{}).forEach(function(k){if(e.att[k]==='came')came++;else if(e.att[k]==='absent')abs++;});});
    return [
      {k:'heist',ic:'💎',l:'ÚSPĚŠNOST HEISTŮ',p:pct(ok,heists.length),s:ok+' z '+heists.length+' ujelo'},
      {k:'pay',ic:'💵',l:'PŘÍSPĚVKY TENTO TÝDEN',p:pct(paid,ms.length),s:paid+' z '+ms.length+' zaplatilo'},
      {k:'wh',ic:'📦',l:'SKLAD V POŘÁDKU',p:pct(good,wh.length),s:good+' z '+wh.length+' položek'},
      {k:'att',ic:'📋',l:'DOCHÁZKA NA AKCÍCH',p:pct(came,came+abs),s:came+' příchodů · '+abs+' absencí'}
    ];
  }
  function countTo(el,from,to){
    if(reduce||from===to){el.textContent=to+'%';return;}
    var t0=performance.now();
    (function f(t){
      var k=Math.min(1,(t-t0)/1000),e=1-Math.pow(1-k,3);
      el.textContent=Math.round(from+(to-from)*e)+'%';
      if(k<1&&document.body.contains(el))requestAnimationFrame(f);
    })(t0);
  }
  function renderPulse(){
    var host=document.getElementById('statsBody');if(!host||typeof DB==='undefined'||!getMember())return;
    var old=document.getElementById('pulse');if(old)old.remove();
    var d=data(),box=document.createElement('div');box.id='pulse';box.className='pulse';
    box.innerHTML='<div class="pulse-t">// PULS FRAKCE</div>'+d.map(function(x){
      var p=x.p==null?0:x.p,from=prev[x.k]==null?0:prev[x.k];
      var cls=x.p==null?'na':(p>=75?'good':(p>=50?'mid':'bad'));
      return '<div class="pr '+cls+'" data-k="'+x.k+'"><svg viewBox="0 0 100 100"><circle class="t" cx="50" cy="50" r="40"/>'+
        '<circle class="g" cx="50" cy="50" r="40" transform="rotate(-90 50 50)" style="stroke-dashoffset:'+(C*(1-from/100))+'"/></svg>'+
        '<div class="pr-in"><div class="pr-l">'+x.ic+' '+x.l+'</div><b class="pr-v">'+(x.p==null?'—':from+'%')+'</b><div class="pr-s">'+x.s+'</div></div></div>';
    }).join('');
    host.insertBefore(box,host.firstChild);
    void box.offsetWidth;
    d.forEach(function(x){
      var p=x.p==null?0:x.p,from=prev[x.k]==null?0:prev[x.k];
      var card=box.querySelector('[data-k="'+x.k+'"]');if(!card)return;
      card.querySelector('.g').style.strokeDashoffset=C*(1-p/100);
      if(x.p!=null)countTo(card.querySelector('.pr-v'),from,p);
      prev[x.k]=p;
    });
  }

  function intro(){
    if(reduce||document.getElementById('wowIntro'))return;
    var m=getMember();if(!m)return;
    var h=new Date().getHours(),g=h<10?'Dobré ráno':(h<18?'Dobrý den':'Dobrý večer');
    var ov=document.createElement('div');ov.id='wowIntro';
    ov.innerHTML='<div class="wi-in"><div class="wi-logo">T<span class="acc">S</span>C</div><div class="wi-line"></div><div class="wi-hi"></div><div class="wi-name"></div><div class="wi-pos"></div><div class="wi-st">// PŘÍSTUP POVOLEN</div></div>';
    ov.querySelector('.wi-hi').textContent=g+',';
    ov.querySelector('.wi-name').textContent=m.displayName;
    ov.querySelector('.wi-pos').textContent=String(m.position||'').toUpperCase();
    document.body.appendChild(ov);
    var done=false;
    function close(){if(done)return;done=true;ov.classList.add('out');setTimeout(function(){if(ov.parentNode)ov.parentNode.removeChild(ov);},650);}
    ov.addEventListener('click',close);
    setTimeout(close,3100);
  }
  var _ep=window.enterPortal;
  if(typeof _ep==='function'){
    window.enterPortal=async function(session,fresh){
      var r=await _ep.apply(this,arguments);
      if(r&&fresh){try{intro();}catch(e){}}
      return r;
    };
  }

var WEEKS=16;
  function heatmap(){
    var cnt={},tot=0;
    (DB.get('heists')||[]).forEach(function(h){var d=parseCz(h.date);if(d){var k=ymd(d);cnt[k]=(cnt[k]||0)+1;}});
    (DB.get('events')||[]).forEach(function(e){var d=evStart(e);if(d){var k=ymd(d);cnt[k]=(cnt[k]||0)+1;}});
    var now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    var mon=new Date(today);mon.setDate(mon.getDate()-((today.getDay()+6)%7)-(WEEKS-1)*7);
    var cells='',DN=['po','út','st','čt','pá','so','ne'];
    for(var w=0;w<WEEKS;w++)for(var r=0;r<7;r++){
      var d=new Date(mon);d.setDate(mon.getDate()+w*7+r);
      if(d>today){cells+='<i class="n"></i>';continue;}
      var k=ymd(d),c=cnt[k]||0,l=c===0?0:(c===1?1:(c===2?2:(c<5?3:4)));tot+=c;
      cells+='<i class="l'+l+(k===ymd(today)?' today':'')+'" title="'+DN[r]+' '+d.getDate()+'. '+(d.getMonth()+1)+'. — '+c+(c===1?' záznam':(c>1&&c<5?' záznamy':' záznamů'))+'"></i>';
    }
    return '<div class="hm">'+cells+'</div><div class="hm-leg">méně <i style="background:var(--surf)"></i><i style="background:color-mix(in srgb,var(--acc) 25%,var(--surf))"></i><i style="background:color-mix(in srgb,var(--acc) 48%,var(--surf))"></i><i style="background:color-mix(in srgb,var(--acc) 72%,var(--surf))"></i><i style="background:var(--acc)"></i> více<b>'+tot+' záznamů za '+WEEKS+' týdnů</b></div>';
  }
  function podium(){
    var hs=(DB.get('heists')||[]).filter(function(h){return inRange(parseCz(h.date));});
    var rows=(DB.get('members')||[]).filter(function(m){return !m.hidden;}).map(function(m){
      return {n:m.displayName,v:hs.filter(function(h){return heistParticipated(h,m.id);}).length};
    }).filter(function(r){return r.v>0;}).sort(function(a,b){return b.v-a.v;}).slice(0,3);
    if(!rows.length)return '<div class="empty-s">// Zatím žádné heisty v tomto období</div>';
    var max=rows[0].v,medals=['🥇','🥈','🥉'],order=rows.length===3?[1,0,2]:(rows.length===2?[1,0]:[0]);
    return '<div class="pod">'+order.map(function(i){
      var r=rows[i],hgt=i===0?100:Math.max(38,Math.round(r.v/max*85));
      return '<div class="pod-c p'+(i+1)+'"><div class="pod-n" title="'+esc(r.n)+'">'+esc(r.n)+'</div><div class="pod-v">'+r.v+' heistů</div><div class="pod-b" style="--h:'+Math.round(hgt*.62)+'%">'+medals[i]+'</div></div>';
    }).join('')+'</div>';
  }
  function renderExtras(){
    var host=document.getElementById('statsBody');if(!host||typeof DB==='undefined'||!getMember())return;
    var old=document.getElementById('wowrow');if(old)old.remove();
    var row=document.createElement('div');row.id='wowrow';row.className='st-grid wowrow';
    row.innerHTML='<div class="st-box"><div class="st-bt-title">// MAPA AKTIVITY <small>(heisty + akce, posledních '+WEEKS+' týdnů)</small></div>'+heatmap()+'</div>'+
      '<div class="st-box"><div class="st-bt-title">// PÓDIUM — NEJVÍC HEISTŮ</div>'+podium()+'</div>';
    var pulse=document.getElementById('pulse');
    host.insertBefore(row,pulse?pulse.nextSibling:host.firstChild);
  }

  var _rs=window.renderStats;
  if(typeof _rs==='function'){
    window.renderStats=function(){var r=_rs.apply(this,arguments);try{renderPulse();renderExtras();}catch(e){console.error('wow',e);}return r;};
  }
})();

;

/* ===== velikost.js ===== */
(function(){
  var KEY='tsc_ui_scale',MIN=80,MAX=150,STEP=5,DEF=100;
  function get(){var v=NaN;try{v=parseInt(localStorage.getItem(KEY),10);}catch(e){}return isNaN(v)?DEF:Math.min(MAX,Math.max(MIN,v));}
  function apply(v){document.documentElement.style.setProperty('--ui',v+'%');try{localStorage.setItem(KEY,String(v));}catch(e){}}
  apply(get());

  function pop(e){
    e.stopPropagation();
    var old=document.querySelector('.size-pop');if(old){old.remove();return;}
    var r=e.currentTarget.getBoundingClientRect(),p=document.createElement('div');p.className='size-pop';
    p.innerHTML='<div class="sp-t">Velikost webu</div>'+
      '<div class="sp-row"><button class="sp-b" data-d="-1" aria-label="Zmenšit">A−</button>'+
      '<input type="range" min="'+MIN+'" max="'+MAX+'" step="'+STEP+'" aria-label="Velikost webu"/>'+
      '<button class="sp-b" data-d="1" aria-label="Zvětšit">A+</button></div>'+
      '<div class="sp-v"></div>'+
      '<div class="sp-h">Změní velikost písma i ovládacích prvků. Nastavení platí jen pro tebe a v tomto prohlížeči.</div>'+
      '<button class="sp-r">Výchozí velikost</button>';
    document.body.appendChild(p);
    var rg=p.querySelector('input'),val=p.querySelector('.sp-v');
    function show(v){rg.value=v;val.textContent=v+' %';}
    function set(v){v=Math.min(MAX,Math.max(MIN,v));apply(v);show(v);}
    show(get());
    rg.oninput=function(){set(parseInt(rg.value,10));};
    p.querySelectorAll('.sp-b').forEach(function(b){b.onclick=function(){set(get()+STEP*parseInt(b.dataset.d,10));};});
    p.querySelector('.sp-r').onclick=function(){set(DEF);};
    function place(){
      var w=p.offsetWidth,h=p.offsetHeight;
      p.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
      p.style.top=(r.bottom+6+h>innerHeight?Math.max(8,r.top-h-6):r.bottom+6)+'px';
    }
    place();
    p.addEventListener('click',function(ev){ev.stopPropagation();});
    setTimeout(function(){document.addEventListener('click',function f(){p.remove();document.removeEventListener('click',f);});},0);
  }
  setInterval(function(){
    document.querySelectorAll('.sb-tools').forEach(function(w){
      if(w.querySelector('.tb.size'))return;
      var b=document.createElement('button');b.className='tb size';b.title='Velikost webu';b.setAttribute('aria-label','Velikost webu');b.textContent='Aa';b.style.fontWeight='700';
      b.onclick=pop;w.appendChild(b);
    });
  },1000);
  document.addEventListener('keydown',function(e){
    if(!(e.ctrlKey&&e.altKey))return;
    if(e.key==='+'||e.key==='='){e.preventDefault();apply(Math.min(MAX,get()+STEP));}
    else if(e.key==='-'){e.preventDefault();apply(Math.max(MIN,get()-STEP));}
    else if(e.key==='0'){e.preventDefault();apply(DEF);}
  });
})();

;

/* ===== novinky.js: Co je nového, Podnik / Dílna, Rychlé akce ===== */
(function(){
  var VER='2.0',DATE='24. 10. 2026',KEY='tsc_whatsnew';
  var NEWS=[
    ['🔧','Podnik / Dílna','Nová záložka a karta na Oznámeních. Jakmile podnik získáme, vedení přepne stav a objeví se tu odkaz na jeho portál.','NOVÉ'],
    ['⚡','Rychlé akce','Lišta na Oznámeních: heist, příjem do kasy, omluvenka, hlášení a kalendář na jedno kliknutí.','NOVÉ'],
    ['🚀','Rychlejší načítání','Web běží z jednoho skriptu a jednoho stylu, fotky a ikony jsou ve složce images.','NOVÉ'],
    ['⭐','Pochvaly a profil člena','Vedení může chválit členy. V profilu najdeš heisty, docházku, strike i příspěvky.'],
    ['🧮','Rozdělení lootu','Heist report se vyplňuje přes kalkulačku podílů pro členy, vedoucího i frakci.'],
    ['📊','Týdenní souhrn','Každý týden automaticky na Discord: heisty, loot, docházka a neplatiči.'],
    ['🗑','Koš','Smazané položky jde 30 dní vrátit (Administrace → Nastavení).'],
    ['🎨','Vzhled na míru','Barevné motivy, vlastní barva, velikost webu (tlačítko Aa) a hledání přes Ctrl + K.']
  ];
  function $(id){return document.getElementById(id);}
  function safeUrl(u){u=String(u||'').trim();return /^https?:\/\/[^\s"'<>]+$/i.test(u)?u:'';}
  function biz(){
    var b=DB.get('business')||{};
    return {state:b.state==='open'?'open':'soon',name:String(b.name||'Podnik / Dílna'),url:safeUrl(b.url),desc:String(b.desc||''),eta:String(b.eta||'')};
  }
  function canBiz(){var m=getMember();return !!m&&ADMIN_POS.indexOf(m.position)!==-1;}

  /* ── záložka PODNIK (vložení do menu a obsahu) ── */
  (function inject(){
    var nav=document.querySelector('#memberScreen .sb-nav');
    var main=document.querySelector('#memberScreen .main');
    if(!nav||!main||$('mt-business'))return;
    var btn=document.createElement('button');
    btn.className='nb';btn.setAttribute('onclick',"mTab('business',this)");
    btn.innerHTML='<span class="ni">🔧</span><span class="nl">PODNIK</span><span class="biz-tag soon" id="bizTag">BRZY</span>';
    var after=nav.querySelector('.nb[onclick*="\'clothing\'"]');
    if(after)after.insertAdjacentElement('afterend',btn);else nav.appendChild(btn);
    main.insertAdjacentHTML('beforeend','<div id="mt-business" class="mt"><div class="ph"><div class="pt">🔧 // PODNIK / DÍLNA</div></div><div id="bizRoot"></div></div>');
    if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.business='B';
    if(typeof M_RENDER!=='undefined')M_RENDER.business=renderBiz;
    var gk=document.querySelector('#mt-board .gk-card');
  })();

  function renderBiz(){
    var el=$('bizRoot');if(!el)return;
    var b=biz(),open=b.state==='open',pt=document.querySelector('#mt-business .pt');
    if(pt)pt.textContent='🔧 // '+b.name.toUpperCase();
    var h;
    if(open){
      h='<div class="biz-hero open"><div class="biz-ic">🔧</div><div class="biz-t">'+esc(b.name)+'</div><div class="biz-badge open">● OTEVŘENO</div>'+
        '<div class="biz-d">'+esc(b.desc||'Podnik frakce je v provozu.')+'</div>'+
        (b.url?'<a class="btn-acc biz-go-btn" href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">OTEVŘÍT PORTÁL ↗</a><div class="biz-url">'+esc(b.url)+'</div>'
              :'<div class="biz-eta">// Odkaz na portál zatím není nastaven — doplní ho vedení.</div>')+'</div>';
    }else{
      h='<div class="biz-hero soon"><div class="biz-ic">🔒</div><div class="biz-t">'+esc(b.name)+'</div><div class="biz-badge soon">PŘIPRAVUJEME</div>'+
        '<div class="biz-d">'+esc(b.desc||'Vlastní podnik frakce. Jakmile ho získáme, objeví se tady odkaz na jeho portál.')+'</div>'+
        (b.eta?'<div class="biz-eta">// '+esc(b.eta)+'</div>':'')+'</div>';
    }
    if(canBiz())h+='<div class="biz-adm">// Stav, název a odkaz se nastavují v Administraci → Nastavení → Podnik / Dílna.</div>';
    el.innerHTML=h;
  }
  var _mt=window.mTab;
  if(typeof _mt==='function')window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='business')renderBiz();return r;};

  function paintBiz(){
    if(!getMember())return;
    var b=biz(),open=b.state==='open',t=$('bizTag'),c=$('bizCard');
    if(t){t.textContent=open?'OPEN':'BRZY';t.className='biz-tag '+(open?'open':'soon');}
    if(c){
      var key=b.state+'|'+b.name;
      if(c.dataset.k!==key){
        c.dataset.k=key;c.className='biz-card '+(open?'open':'soon');
        c.innerHTML='<span class="biz-ci">'+(open?'🔧':'🔒')+'</span><div class="biz-ct"><b>'+esc(b.name)+'</b><small>'+
          (open?'Podnik je otevřený — klikni pro odkaz na portál':'Připravujeme — odkaz se zpřístupní, jakmile podnik získáme')+'</small></div><span class="biz-cg">'+(open?'OTEVŘÍT ↗':'BRZY')+'</span>';
      }
    }
  }
  var _rb=window.renderBoard;
  if(typeof _rb==='function')window.renderBoard=function(){var r=_rb.apply(this,arguments);paintBiz();return r;};

  /* ── nastavení podniku v Administraci ── */
  function renderBizPanel(){
    var host=$('at-settings');if(!host||!canBiz())return;
    var p=$('bizPanel'),b=biz();
    if(!p){
      p=document.createElement('div');p.id='bizPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
      p.innerHTML='<div class="fp-title">// PODNIK / DÍLNA</div><div class="form-grid">'+
        '<div class="field-group"><label class="fl">STAV</label><div class="iw"><span class="ip">&gt;_</span><select id="biz-state"><option value="soon">Připravujeme (zamčeno)</option><option value="open">Otevřeno (máme podnik)</option></select></div></div>'+
        '<div class="field-group"><label class="fl">NÁZEV</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="biz-name" maxlength="40" placeholder="Podnik / Dílna"/></div></div>'+
        '<div class="field-group fg-full"><label class="fl">ODKAZ NA PORTÁL PODNIKU (https://…)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="biz-url" placeholder="https://…"/></div></div>'+
        '<div class="field-group fg-full"><label class="fl">POPIS PRO ČLENY</label><textarea id="biz-desc" class="adm-ta" maxlength="300" style="min-height:70px"></textarea></div>'+
        '<div class="field-group fg-full"><label class="fl">POZNÁMKA „KDY“ (jen když je zamčeno, např. „po zakoupení licence“)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="biz-eta" maxlength="60"/></div></div>'+
        '</div><div class="fp-ftr"><button class="btn-acc small" id="bizSave">ULOŽIT</button><span id="bizStatus" class="smsg"></span></div>';
      host.appendChild(p);
      p.querySelector('#bizSave').onclick=saveBiz;
    }
    if(p.contains(document.activeElement))return;
    p.querySelector('#biz-state').value=b.state;p.querySelector('#biz-name').value=b.name;
    p.querySelector('#biz-url').value=b.url;p.querySelector('#biz-desc').value=b.desc;p.querySelector('#biz-eta').value=b.eta;
  }
  function saveBiz(){
    if(!canBiz()){toast('Podnik smí nastavit jen Mastermind, Overseer a Counselor','error');return;}
    var st=$('bizStatus'),raw=$('biz-url').value.trim(),url=safeUrl(raw);
    if(raw&&!url){st.style.color='var(--red)';st.textContent='// ODKAZ MUSÍ ZAČÍNAT https://';return;}
    var prev=biz(),me=getMember();
    var nb={state:$('biz-state').value==='open'?'open':'soon',name:($('biz-name').value.trim()||'Podnik / Dílna').slice(0,40),url:url,desc:$('biz-desc').value.trim().slice(0,300),eta:$('biz-eta').value.trim().slice(0,60)};
    DB.set('business',nb);
    var opened=nb.state==='open'&&prev.state!=='open';
    addLog('sys',me.displayName+' upravil nastavení podniku „'+nb.name+'“ ('+(nb.state==='open'?'otevřeno':'zamčeno')+').',
      opened?{embed:rich(C_GREEN,'🔧 '+nb.name.toUpperCase()+' — OTEVŘENO',nb.desc||'Podnik frakce je v provozu.',[['🔗 Portál',nb.url||'odkaz zatím nenastaven',false]],{by:me.displayName})}:{noDiscord:true});
    st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);
    toast('Podnik uložen','success');paintBiz();renderBiz();
  }
  var _rs=window.renderSettings;
  if(typeof _rs==='function')window.renderSettings=function(){var r=_rs.apply(this,arguments);try{renderBizPanel();}catch(e){console.error(e);}return r;};

  setInterval(function(){
    paintBiz();
    if($('bizPanel')&&canBiz())renderBizPanel();
  },1500);
})();

;


;

/* ===== Cíl kasy na podnik ===== */
(function(){
  function $(id){return document.getElementById(id);}
  function usd(n){return '$'+Number(n||0).toLocaleString('cs-CZ');}

  function goalCfg(){
    var g=DB.get('savegoal');
    if(!g)return {on:false};
    var t=Math.max(0,Math.floor(Number(g.target)||0));
    return {on:g.on!==false&&t>0,target:t,label:String(g.label||'dílnu'),since:g.since||'',auto:g.auto!==false,reached:!!g.reached,reachedAt:g.reachedAt||0};
  }
  function goalSaved(g){
    var since=g.since?new Date(g.since+'T00:00:00').getTime():0,sum=0;
    (DB.get('incomes')||[]).forEach(function(i){
      if(i.status!=='confirmed')return;
      if(since){var d=parseCz(i.date);if(!d||d.getTime()<since)return;}
      sum+=Number(i.amount)||0;
    });
    return sum;
  }
  function goalHtml(scope){
    var g=goalCfg();if(!g.on)return '';
    var b=DB.get('business')||{};
    if(b.state==='open'&&!g.reached)return '';
    var saved=goalSaved(g),pct=Math.min(100,Math.floor(saved/g.target*100)),done=g.reached||saved>=g.target;
    var go=scope==='m'?' onclick="goNav(\'m\',\''+(done?'business':'finance')+'\')" style="cursor:pointer"':'';
    var tip=done?'Klikni a podívej se na Podnik / Dílnu.':'Zbývá '+usd(Math.max(0,g.target-saved))+' — nos peníze do kasy (Finance → Vložit do kasy).';
    return '<div class="goal'+(done?' done':'')+'"'+go+' title="'+esc(tip)+'">'+
      '<div class="goal-row"><span class="goal-t">'+(done?'🎉':'🎯')+' CÍL KASY</span>'+
      '<span class="goal-tx">'+(done?'Splněno — <b>'+usd(g.target)+'</b> na <b>'+esc(g.label)+'</b>, Podnik je odemčen!':'Našetřeno <b>'+usd(saved)+'</b> z <b>'+usd(g.target)+'</b> na <b>'+esc(g.label)+'</b>')+'</span>'+
      '<span class="goal-p">'+pct+' %</span></div>'+
      '<div class="goal-bar"><i style="width:'+pct+'%"></i></div></div>';
  }

  var goalBusy=false;
  async function goalCheck(){
    if(goalBusy||!currentMemberId||!sb||!DB.cache||DB.cache.members===undefined)return;
    var g=goalCfg();if(!g.on||g.reached||!g.auto||goalSaved(g)<g.target)return;
    goalBusy=true;
    try{
      var r=await sb.from(TABLE).select('value').eq('key','savegoal').maybeSingle();
      var fresh=(r.data&&r.data.value)||DB.get('savegoal');
      if(!fresh||fresh.reached){if(fresh)DB.cache.savegoal=fresh;}
      else{
        fresh.reached=true;fresh.reachedAt=Date.now();
        DB.set('savegoal',fresh);await DB.flush();
        var b=DB.get('business')||{},was=b.state==='open';
        if(!was){b.state='open';DB.set('business',b);}
        if(!was)addLog('fin','Cíl kasy splněn ('+usd(g.target)+') — Podnik byl automaticky odemčen.',{embed:rich(C_GREEN,'🎉 CÍL KASY SPLNĚN','Našetřili jsme **'+usd(g.target)+'** na **'+g.label+'**. Podnik / Dílna je odemčen!',[['💰 Cíl',usd(g.target)]],{by:'Automaticky'})});
        try{renderDash();}catch(e){}
      }
    }catch(e){console.error('goal',e);}
    goalBusy=false;
  }
  function goalCelebrate(){
    var g=goalCfg();if(!g.on||!g.reached||!g.reachedAt)return;
    if(lsGet('tsc_goal_seen')===String(g.reachedAt))return;
    lsSet('tsc_goal_seen',String(g.reachedAt));
    if(Date.now()-g.reachedAt<3*864e5){toast('🎉 Cíl kasy splněn — Podnik je odemčen!','success',6000);if(typeof window.tscBurst==='function')window.tscBurst();}
  }

  /* vykreslení na Oznámeních */
  function extraHost(scope){
    var id=scope==='a'?'extraA':'extraM',el=$(id);
    if(!el){
      var anchor=$(scope==='a'?'dashA':'dashM');if(!anchor)return null;
      el=document.createElement('div');el.id=id;el.className='board-extra';anchor.before(el);
    }
    return el;
  }
  function paintExtras(){
    if(!getMember())return;
    ['m','a'].forEach(function(s){
      var h=extraHost(s);if(!h)return;
      var out=goalHtml(s);
      if(h.dataset.h!==out){h.dataset.h=out;h.innerHTML=out;}
    });
    goalCelebrate();goalCheck();
  }
  var _rd=window.renderDash;
  if(typeof _rd==='function')window.renderDash=function(){var r=_rd.apply(this,arguments);try{paintExtras();}catch(e){console.error(e);}return r;};
  setInterval(function(){try{goalCheck();}catch(e){}},60000);

  /* nastavení cíle (Administrace → Nastavení) */
  function canGoal(){var m=getMember();return !!m&&ADMIN_POS.indexOf(m.position)!==-1;}
  function renderGoalPanel(){
    var host=$('at-settings');if(!host||!canGoal())return;
    var p=$('goalPanel');
    if(!p){
      p=document.createElement('div');p.id='goalPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
      p.innerHTML='<div class="fp-title">// CÍL KASY NA PODNIK</div><div class="form-grid">'+
        '<div class="field-group"><label class="fl">CÍLOVÁ ČÁSTKA ($)</label><div class="iw"><span class="ip">$</span><input type="number" id="gl-target" min="0" step="1000"/></div></div>'+
        '<div class="field-group"><label class="fl">NA CO ŠETŘÍME (4. pád, např. „dílnu“)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="gl-label" maxlength="30" placeholder="dílnu"/></div></div>'+
        '<div class="field-group"><label class="fl">POČÍTAT PŘÍJMY OD (prázdné = všechny)</label><div class="iw"><span class="ip">&gt;_</span><input type="date" id="gl-since"/></div></div>'+
        '<div class="field-group"><label class="fl">PRUH NA OZNÁMENÍCH</label><div class="iw" style="padding:.4rem .8rem"><label style="display:flex;align-items:center;gap:.5rem;cursor:pointer"><input type="checkbox" id="gl-on" style="accent-color:var(--acc)"/><span style="font-size:.9rem;color:var(--textb)">Zobrazovat</span></label></div></div>'+
        '<div class="field-group fg-full"><label class="fl">PO SPLNĚNÍ</label><div class="iw" style="padding:.4rem .8rem"><label style="display:flex;align-items:center;gap:.5rem;cursor:pointer"><input type="checkbox" id="gl-auto" style="accent-color:var(--acc)"/><span style="font-size:.9rem;color:var(--textb)">Automaticky odemknout Podnik / Dílnu</span></label></div></div>'+
        '</div><div id="glNow" class="goal-now"></div><div class="fp-ftr"><button class="btn-acc small" id="glSave">ULOŽIT</button><span id="glSt" class="smsg"></span></div>';
      host.appendChild(p);
      p.querySelector('#glSave').onclick=saveGoal;
    }
    var g=DB.get('savegoal')||{},cur=goalCfg();
    var saved=goalSaved(cur.target!==undefined?cur:{since:''});
    var now=p.querySelector('#glNow');
    if(now)now.textContent='// Teď v kase (potvrzené příjmy'+(cur.since?' od '+cur.since:'')+'): '+usd(saved)+(cur.target?' z '+usd(cur.target):'')+(cur.reached?' · cíl už byl splněn':'');
    if(p.contains(document.activeElement))return;
    p.querySelector('#gl-target').value=g.target||'';p.querySelector('#gl-label').value=g.label||'';
    p.querySelector('#gl-since').value=g.since||'';p.querySelector('#gl-on').checked=g.on!==false&&!!g.target;
    p.querySelector('#gl-auto').checked=g.auto!==false;
  }
  function saveGoal(){
    var me=getMember(),st=$('glSt');
    if(!canGoal()){toast('Cíl smí nastavit jen Mastermind, Overseer a Counselor','error');return;}
    var target=Math.max(0,Math.floor(Number($('gl-target').value)||0));
    if(!target){st.style.color='var(--red)';st.textContent='// ZADEJ CÍLOVOU ČÁSTKU';return;}
    var prev=DB.get('savegoal')||{};
    var next={on:$('gl-on').checked,target:target,label:($('gl-label').value.trim()||'dílnu').slice(0,30),since:$('gl-since').value||'',auto:$('gl-auto').checked,
      reached:!!prev.reached&&prev.target===target&&prev.on!==false,reachedAt:prev.reachedAt||0};
    if(!next.reached)next.reachedAt=0;
    DB.set('savegoal',next);
    addLog('sys',me.displayName+' nastavil cíl kasy na '+usd(target)+' ('+next.label+').',{noDiscord:true});
    st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);
    toast('Cíl kasy uložen','success');
    renderGoalPanel();try{renderDash();}catch(e){}
    goalCheck();
  }
  var _rs=window.renderSettings;
  if(typeof _rs==='function')window.renderSettings=function(){var r=_rs.apply(this,arguments);try{renderGoalPanel();}catch(e){console.error(e);}return r;};
})();

/* ===== Kompaktní boční panel (skupiny jdou sbalit) ===== */
(function(){
  /* ══════════════════════════════════════════════
     4) KOMPAKTNÍ BOČNÍ PANEL (skupiny, které jdou sbalit)
     ══════════════════════════════════════════════ */
var NG={
  member:{sel:'#memberScreen .sb-nav',g:[
    ['PŘEHLED',['board','ooc','tasks','messages','calendar','rules']],
    ['INTERNÍ INFORMACE',['warehouse','boosting','heist','escape','clothing','vyroba','xtc','prodej','business']],
    ['FINANCE & PAPÍRY',['finance','requests','excuse','report']],
    ['LIDÉ',['radio','roster','pochvaly','contacts']]]},
  admin:{sel:'#adminScreen .sb-nav',g:[
    ['PŘEHLED',['board','tasks','templates','messages','calendar','rules']],
    ['INTERNÍ INFORMACE',['warehouse','boosting','drugsales','heists','vyroba','xtc','clothing']],
    ['FINANCE',['finance','requests','incomes','excuses','reports']],
    ['LIDÉ',['members','roster','nabor','radio']],
    ['SYSTÉM',['stats','log','settings']]]}
};
  var NG_KEY='tsc_nav_grp',hdrs={},lastActive={};
  function ngState(){try{return JSON.parse(lsGet(NG_KEY)||'{}')||{};}catch(e){return {};}}
  function ngSave(s){lsSet(NG_KEY,JSON.stringify(s));}
  function ngClosed(scope,i){
    var s=ngState(),k=scope+'|'+NG[scope].g[i][0];
    return k in s?!!s[k]:i!==0;
  }
  function ngHeader(scope,i){
    var k=scope+'|'+i;
    if(hdrs[k])return hdrs[k];
    var h=document.createElement('div');h.className='nav-grp';h.setAttribute('role','button');h.tabIndex=0;
    h.innerHTML='<span class="ng-t">'+esc(NG[scope].g[i][0])+'</span><i class="ng-c">▾</i>';
    function toggle(){
      var s=ngState();s[scope+'|'+NG[scope].g[i][0]]=!ngClosed(scope,i);ngSave(s);ngPaint(scope);
    }
    h.onclick=toggle;
    h.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}};
    hdrs[k]=h;return h;
  }
  function ngButtons(scope){
    var nav=document.querySelector(NG[scope].sel),by={};
    if(!nav)return {nav:null,by:by};
    [].slice.call(nav.querySelectorAll(':scope > .nb')).forEach(function(b){var k=menuKey(b);if(k)by[k]=b;});
    return {nav:nav,by:by};
  }
  function ngLayout(scope){
    var o=ngButtons(scope),nav=o.nav;if(!nav)return;
    var want=[],used=[];
    NG[scope].g.forEach(function(g,i){
      var items=g[1].map(function(k){return o.by[k];}).filter(Boolean);
      if(!items.length)return;
      want.push(ngHeader(scope,i));
      items.forEach(function(b){want.push(b);used.push(b);});
    });
    [].slice.call(nav.querySelectorAll(':scope > .nb')).forEach(function(b){if(used.indexOf(b)===-1)want.push(b);});
    var cur=[].slice.call(nav.children).filter(function(x){return x.classList.contains('nb')||x.classList.contains('nav-grp');});
    var same=cur.length===want.length&&cur.every(function(x,i){return x===want[i];});
    if(!same){
      var ind=nav.querySelector('.lux-ind');
      want.forEach(function(x){nav.insertBefore(x,ind||null);});
      if(ind&&ind._mv)ind._mv();
    }
    ngPaint(scope);
  }
  function ngPaint(scope){
    var o=ngButtons(scope);if(!o.nav)return;
    NG[scope].g.forEach(function(g,i){
      var closed=ngClosed(scope,i),alert=false,h=ngHeader(scope,i);
      g[1].forEach(function(k){
        var b=o.by[k];if(!b)return;
        b.classList.toggle('grp-hide',closed);
        if(closed&&(b.querySelector('.nbadge.visible')||b.classList.contains('has-new')))alert=true;
      });
      h.classList.toggle('closed',closed);h.classList.toggle('has-alert',alert);
      h.setAttribute('aria-expanded',closed?'false':'true');
    });
    var ind=o.nav.querySelector('.lux-ind');if(ind&&ind._mv)ind._mv();
  }
  function ngTick(){
    Object.keys(NG).forEach(function(scope){
      ngLayout(scope);
      var o=ngButtons(scope);if(!o.nav)return;
      var a=o.nav.querySelector(':scope > .nb.active'),k=a?menuKey(a):null;
      if(k&&k!==lastActive[scope]){
        lastActive[scope]=k;
        NG[scope].g.forEach(function(g,i){
          if(g[1].indexOf(k)!==-1&&ngClosed(scope,i)){var s=ngState();s[scope+'|'+g[0]]=false;ngSave(s);ngPaint(scope);}
        });
      }
    });
    var SHORT={'news-btn':'🆕 NOVINKY','pw-self-btn':'🔑 HESLO','prof-self-btn':'👤 PROFIL'};
    document.querySelectorAll('.sb-foot .news-btn,.sb-foot .pw-self-btn,.sb-foot .prof-self-btn').forEach(function(b){
      var key=Object.keys(SHORT).filter(function(c){return b.classList.contains(c);})[0];
      b.classList.add('foot-mini');
      if(key&&b.textContent!==SHORT[key]){if(!b.title)b.title=b.textContent;b.textContent=SHORT[key];}
    });
  }
  var _amc=window.applyMenuCfg;
  if(typeof _amc==='function')window.applyMenuCfg=function(){var r=_amc.apply(this,arguments);try{ngLayout('member');ngLayout('admin');}catch(e){console.error(e);}return r;};
  ngTick();setInterval(function(){if(!document.hidden)ngTick();},1500);
})();

/* ===== Šablony úkolů a hlášení ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function me(){return getMember();}
function members(){return DB.get('members')||[];}
function players(){return members().filter(function(m){return !m.hidden;});}
function memById(id){return members().filter(function(m){return m.id===id;})[0]||null;}
function fmtD(s){if(!s)return '—';var p=String(s).split('-');return p.length===3?(+p[2])+'. '+(+p[1])+'. '+p[0]:s;}
function memberPing(){var s=DB.get('settings')||{};return s.memberRoleId?'<@&'+s.memberRoleId+'>':'';}
function confirmDanger(title,text,ok,fn){
  if(typeof window.tscDialog==='function')window.tscDialog({title:title,text:text,ok:ok,danger:true,cancel:'ZRUŠIT'},fn);
  else if(window.confirm(title))fn();
}
var busy={};
function ready(){return !!currentMemberId&&!!sb&&!!DB.cache&&DB.cache.members!==undefined;}

if(!SECTIONS.some(function(x){return x.key==='tpl';}))SECTIONS.push({key:'tpl',label:'Šablony úkolů'});
LOG_ICONS.tpl='📋';LOG_LABELS.tpl='ŠABLONY';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.templates='A';

var TDAYS=['neděle','pondělí','úterý','středa','čtvrtek','pátek','sobota'];
var tplEdit=null,rpEdit=null;
function tpls(){var a=DB.get('tasktpl');return Array.isArray(a)?a:[];}
function rtpls(){var a=DB.get('reptpl');return Array.isArray(a)?a:[];}
function canTpl(){return !!isAdmin();}
function assignFromTpl(t,auto){
  var targets=(!t.target||t.target==='all')?players():[memById(t.target)].filter(Boolean);
  var tasks=DB.get('tasks')||{},n=0,names=[];
  targets.forEach(function(x){
    var arr=tasks[x.id]=tasks[x.id]||[];
    if(arr.some(function(k){return !k.done&&k.title===t.title;}))return;
    arr.push({id:uid(),title:t.title,desc:t.desc||'',priority:t.priority||'normal',date:nowStr(),done:false});n++;names.push(x.displayName);
  });
  if(!n)return 0;
  DB.set('tasks',tasks);
  var pr={low:['LOW',C_GREY],normal:['NORMAL',C_GREEN],high:['HIGH',C_ORANGE],urgent:['URGENT',C_RED]}[t.priority]||['NORMAL',C_GREEN];
  var who=(!t.target||t.target==='all')?'Všichni členové ('+n+')':names.join(', ');
  var m=me();
  addLog('task',(auto?'Automaticky':(m?m.displayName:'Admin'))+' zadal úkol ze šablony "'+t.name+'": "'+t.title+'" ('+n+' členů).',{
    extraPing:t.ping?memberPing():'',
    embed:rich(pr[1],'✅ NOVÝ ÚKOL'+(auto?' (opakovaný)':' (šablona)'),'**'+t.title+'**'+(t.desc?'\n'+t.desc:''),[['👥 Komu',who],['⚡ Priorita',pr[0]]],{by:auto?'Automatika':(m?m.displayName:'Admin')})});
  return n;
}
function tplFormHtml(){
  var hrs='';for(var h=0;h<24;h++)hrs+='<option value="'+h+'">'+(h<10?'0':'')+h+':00</option>';
  return '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title" id="tpTitle">// NOVÁ ŠABLONA ÚKOLU</div><div class="form-grid">'+
    '<div class="field-group"><label class="fl">NÁZEV ŠABLONY *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="tp-name" maxlength="40" placeholder="např. Týdenní sběr"/></div></div>'+
    '<div class="field-group"><label class="fl">PRIORITA</label><div class="iw"><span class="ip">&gt;_</span><select id="tp-prio"><option value="low">LOW</option><option value="normal" selected>NORMAL</option><option value="high">HIGH</option><option value="urgent">URGENT</option></select></div></div>'+
    '<div class="field-group fg-full"><label class="fl">NÁZEV ÚKOLU *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="tp-title" maxlength="80"/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">BRIEFING</label><textarea id="tp-desc" class="adm-ta" style="min-height:140px" maxlength="3000"></textarea></div>'+
    '<div class="field-group"><label class="fl">KOMU</label><div class="iw"><span class="ip">&gt;_</span><select id="tp-target"></select></div></div>'+
    '<div class="field-group"><label class="fl">DISCORD</label><div class="iw" style="padding:.4rem .8rem"><label class="ping-chk"><input type="checkbox" id="tp-ping"/><span>🔔 Označit Member při zadání</span></label></div></div>'+
    '<div class="field-group"><label class="fl">OPAKOVÁNÍ</label><div class="iw" style="padding:.4rem .8rem"><label class="ping-chk"><input type="checkbox" id="tp-rep"/><span>Zadávat automaticky každý týden</span></label></div></div>'+
    '<div class="field-group"><label class="fl">DEN A HODINA</label><div class="rx-two"><div class="iw"><select id="tp-day">'+TDAYS.map(function(d,i){return '<option value="'+i+'">'+d+'</option>';}).join('')+'</select></div><div class="iw"><select id="tp-hour">'+hrs+'</select></div></div></div></div>'+
    '<div class="rx-hint">Úkol se nezadá členovi, který už má úkol se stejným názvem otevřený. Automatika se spustí, když je v daný čas někdo přihlášený.</div>'+
    '<div class="fp-ftr"><button class="btn-acc small" id="tpSave" onclick="tplSave()">ULOŽIT ŠABLONU</button><button class="btn-ghost small" onclick="tplCancel()">ZRUŠIT</button><span id="tpSt" class="smsg"></span></div></div>'+
    '<div class="sh">// ŠABLONY ÚKOLŮ</div><div id="tplList" class="stream"></div>'+
    '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title" id="rpTitle">// ŠABLONA HLÁŠENÍ (člen ji vloží v záložce Hlášení)</div><div class="form-grid">'+
    '<div class="field-group fg-full"><label class="fl">NÁZEV *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rp-name" maxlength="40" placeholder="např. Hlášení po akci"/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">TEXT *</label><textarea id="rp-text" class="adm-ta" maxlength="1200" placeholder="Co se dělalo:\nCo se povedlo:\nCo se nepovedlo:"></textarea></div></div>'+
    '<div class="fp-ftr"><button class="btn-acc small" onclick="rpSave()">ULOŽIT</button><button class="btn-ghost small" onclick="rpCancel()">ZRUŠIT</button><span id="rpSt" class="smsg"></span></div></div>'+
    '<div class="sh">// ŠABLONY HLÁŠENÍ</div><div id="rpList" class="stream"></div>';
}
function renderTpl(){
  var root=$('templatesRoot');if(!root||!me())return;
  if(!root.dataset.built){root.dataset.built='1';root.innerHTML=tplFormHtml();}
  var sel=$('tp-target');
  if(sel&&document.activeElement!==sel){
    var cur=sel.value,h='<option value="all">— všichni členové —</option>'+players().map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.displayName)+'</option>';}).join('');
    if(sel.dataset.h!==h){sel.dataset.h=h;sel.innerHTML=h;sel.value=cur||'all';}
  }
  var L=tpls();
  $('tplList').innerHTML=L.length?L.map(function(t){
    var tg=(!t.target||t.target==='all')?'všichni':(memById(t.target)?memById(t.target).displayName:'(smazaný člen)');
    return '<div class="task-card '+(t.priority||'normal')+'"><div class="task-top"><span class="task-name">'+esc(t.name)+'</span><span class="pchip '+(t.priority||'normal')+'">'+(PRIO[t.priority]||'NORMAL')+'</span></div>'+
      '<div class="task-desc"><b>'+esc(t.title)+'</b>'+(t.desc?'<br>'+esc(t.desc):'')+'</div>'+
      '<div class="task-meta"><span class="task-date">Komu: '+esc(tg)+(t.repeat&&t.repeat.on?' · 🔁 každý týden: '+TDAYS[t.repeat.day]+' v '+(t.repeat.hour<10?'0':'')+t.repeat.hour+':00'+(t.last?' (naposledy '+esc(fmtD(t.last))+')':''):' · bez opakování')+'</span>'+
      '<div class="task-resolve"><button class="btn-acc small" onclick="tplRun(\''+t.id+'\')">▶ ZADAT TEĎ</button><button class="btn-micro" onclick="tplEditOpen(\''+t.id+'\')">✎</button><button class="btn-micro del" onclick="tplDel(\''+t.id+'\')">✕</button></div></div></div>';
  }).join(''):'<div class="empty-s">// Zatím žádné šablony úkolů</div>';
  var R=rtpls();
  $('rpList').innerHTML=R.length?R.map(function(r){
    return '<div class="rep-card"><div class="rep-from">// '+esc(r.name)+'<span style="float:right"><button class="btn-micro" onclick="rpEditOpen(\''+r.id+'\')">✎</button> <button class="btn-micro del" onclick="rpDel(\''+r.id+'\')">✕</button></span></div><div class="rep-body">'+esc(r.text)+'</div></div>';
  }).join(''):'<div class="empty-s">// Zatím žádné šablony hlášení</div>';
}
window.tplCancel=function(){
  tplEdit=null;['tp-name','tp-title','tp-desc'].forEach(function(i){$(i).value='';});
  $('tp-prio').value='normal';$('tp-target').value='all';$('tp-ping').checked=false;$('tp-rep').checked=false;$('tp-day').value='0';$('tp-hour').value='18';
  $('tpSave').textContent='ULOŽIT ŠABLONU';$('tpTitle').textContent='// NOVÁ ŠABLONA ÚKOLU';
};
window.tplEditOpen=function(id){
  var t=tpls().filter(function(x){return x.id===id;})[0];if(!t)return;tplEdit=id;
  $('tp-name').value=t.name;$('tp-title').value=t.title;$('tp-desc').value=t.desc||'';$('tp-prio').value=t.priority||'normal';
  $('tp-target').value=t.target||'all';$('tp-ping').checked=!!t.ping;$('tp-rep').checked=!!(t.repeat&&t.repeat.on);
  $('tp-day').value=String(t.repeat?t.repeat.day:0);$('tp-hour').value=String(t.repeat?t.repeat.hour:18);
  $('tpSave').textContent='ULOŽIT ZMĚNY';$('tpTitle').textContent='// UPRAVIT ŠABLONU';$('tp-name').scrollIntoView({behavior:'smooth',block:'center'});
};
window.tplSave=function(){
  if(!canTpl())return;var st=$('tpSt');
  var name=$('tp-name').value.trim(),title=$('tp-title').value.trim();
  if(!name||!title){st.style.color='var(--red)';st.textContent='// VYPLŇ NÁZEV ŠABLONY A ÚKOLU';return;}
  var a=tpls(),t=tplEdit?a.filter(function(x){return x.id===tplEdit;})[0]:null;
  if(!t){t={id:uid(),last:''};a.push(t);}
  t.name=name;t.title=title;t.desc=$('tp-desc').value.trim();t.priority=$('tp-prio').value;t.target=$('tp-target').value;t.ping=$('tp-ping').checked;
  t.repeat={on:$('tp-rep').checked,day:parseInt($('tp-day').value,10)||0,hour:parseInt($('tp-hour').value,10)||0};
  DB.set('tasktpl',a);addLog('tpl',me().displayName+' uložil šablonu úkolu "'+name+'".',{noDiscord:true});
  tplCancel();st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);toast('Šablona uložena','success');renderTpl();
};
window.tplRun=function(id){
  if(!canTpl())return;var t=tpls().filter(function(x){return x.id===id;})[0];if(!t)return;
  var n=assignFromTpl(t,false);
  toast(n?'Úkol zadán ('+n+' členů)':'Nikomu nebyl zadán — stejný úkol už mají otevřený',n?'success':'info',3500);
};
window.tplDel=function(id){
  var t=tpls().filter(function(x){return x.id===id;})[0];if(!t||!canTpl())return;
  confirmDanger('⚠ SMAZAT ŠABLONU?',esc(t.name),'SMAZAT',function(){DB.set('tasktpl',tpls().filter(function(x){return x.id!==id;}));toast('Šablona smazána','info');renderTpl();});
};
window.rpCancel=function(){rpEdit=null;$('rp-name').value='';$('rp-text').value='';$('rpTitle').textContent='// ŠABLONA HLÁŠENÍ (člen ji vloží v záložce Hlášení)';};
window.rpEditOpen=function(id){var r=rtpls().filter(function(x){return x.id===id;})[0];if(!r)return;rpEdit=id;$('rp-name').value=r.name;$('rp-text').value=r.text;$('rpTitle').textContent='// UPRAVIT ŠABLONU HLÁŠENÍ';$('rp-name').scrollIntoView({behavior:'smooth',block:'center'});};
window.rpSave=function(){
  if(!canTpl())return;var name=$('rp-name').value.trim(),text=$('rp-text').value.trim(),st=$('rpSt');
  if(!name||!text){st.style.color='var(--red)';st.textContent='// VYPLŇ NÁZEV I TEXT';return;}
  var a=rtpls(),r=rpEdit?a.filter(function(x){return x.id===rpEdit;})[0]:null;
  if(!r){r={id:uid()};a.push(r);}r.name=name;r.text=text;DB.set('reptpl',a);
  rpCancel();st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);toast('Šablona hlášení uložena','success');renderTpl();
};
window.rpDel=function(id){
  var r=rtpls().filter(function(x){return x.id===id;})[0];if(!r||!canTpl())return;
  confirmDanger('⚠ SMAZAT ŠABLONU?',esc(r.name),'SMAZAT',function(){DB.set('reptpl',rtpls().filter(function(x){return x.id!==id;}));toast('Šablona smazána','info');renderTpl();});
};
/* výběr šablony v záložce Hlášení */
function repTplInit(){
  var ta=$('reportText');if(!ta)return;var fg=ta.closest('.field-group');if(!fg)return;
  var list=rtpls(),w=$('repTplWrap'),key=list.map(function(x){return x.id+x.name;}).join('|');
  if(!w){w=document.createElement('div');w.id='repTplWrap';w.className='rx-tpl-row';fg.insertBefore(w,ta);}
  if(w.dataset.k===key)return;w.dataset.k=key;
  if(!list.length){w.innerHTML='';return;}
  w.innerHTML='<select id="repTplSel" class="rx-sel"><option value="">📄 Vložit šablonu hlášení…</option>'+list.map(function(r){return '<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>';}).join('')+'</select>';
  $('repTplSel').onchange=function(){
    var r=rtpls().filter(function(x){return x.id===this.value;}.bind(this))[0];
    if(r){ta.value=ta.value.trim()?ta.value.replace(/\s+$/,'')+'\n\n'+r.text:r.text;ta.focus();}
    this.value='';
  };
}
/* automatické zadávání opakovaných úkolů */
async function tplTick(){
  if(busy.tpl||!ready())return;
  var now=new Date(),t0=ymd(now);
  function due(t){return t.repeat&&t.repeat.on&&now.getDay()===t.repeat.day&&now.getHours()>=t.repeat.hour&&t.last!==t0;}
  if(!tpls().some(due))return;
  busy.tpl=1;
  try{
    var r=await sb.from(TABLE).select('value').eq('key','tasktpl').maybeSingle();
    var fresh=(r.data&&Array.isArray(r.data.value))?r.data.value:tpls(),run=[];
    fresh.forEach(function(t){if(due(t)){t.last=t0;run.push(t);}});
    if(run.length){DB.set('tasktpl',fresh);await DB.flush();run.forEach(function(t){assignFromTpl(t,true);});}
    else DB.cache.tasktpl=fresh;
  }catch(e){console.error('tplTick',e);}
  busy.tpl=0;
}

/* vložení záložky do administrace */
(function inject(){
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(!an||!am||$('at-templates'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"aTab('templates',this)");
  b.innerHTML='<span class="ni">📋</span><span class="nl">ŠABLONY</span>';
  var after=an.querySelector('.nb[onclick*="\'tasks\'"]');
  if(after)after.insertAdjacentElement('afterend',b);else an.appendChild(b);
  am.insertAdjacentHTML('beforeend','<div id="at-templates" class="at"><div class="ph"><div class="pt">📋 // ŠABLONY ÚKOLŮ A HLÁŠENÍ</div></div><div id="templatesRoot"></div></div>');
})();
A_RENDER.templates=renderTpl;
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='templates')renderTpl();return r;};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='report')repTplInit();return r;};
var _rsr=window.renderSentReports;
if(typeof _rsr==='function')window.renderSentReports=function(){var r=_rsr.apply(this,arguments);try{repTplInit();}catch(e){}return r;};

setInterval(function(){if(!document.hidden&&me()){try{repTplInit();}catch(e){}}},2000);
setInterval(function(){try{tplTick();}catch(e){console.error(e);}},60000);
setTimeout(function(){try{tplTick();}catch(e){}},12000);
})();

/* ===== Pravidla: povinný souhlas ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
if(!SECTIONS.some(function(x){return x.key==='rules';}))SECTIONS.push({key:'rules',label:'Pravidla (souhlas členů)'});
LOG_ICONS.rules='📜';LOG_LABELS.rules='PRAVIDLA';

function rules(){var r=DB.get('rules');return (r&&r.text)?r:null;}
function ack(id){return DB.get('rack_'+id);}
function need(m){var r=rules();if(!r||!m||m.hidden||m.panic)return false;var a=ack(m.id);return !a||a.v!==r.v;}
function canEdit(){var m=getMember();return !!m&&ADMIN_POS.indexOf(m.position)!==-1;}
function ready(){return !!currentMemberId&&!!sb&&!!DB.cache&&DB.cache.members!==undefined;}

function show(){
  var m=getMember(),r=rules();
  if(!m||!r||$('rulesOv'))return;
  var a=ack(m.id),done=!!a&&a.v===r.v;
  var ov=document.createElement('div');
  ov.className='modal-ov';ov.id='rulesOv';ov.style.zIndex='9850';
  ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  var foot=done
    ?'<div class="smsg" style="margin-top:.8rem">✓ Souhlas udělen: '+esc(a.at||'')+'</div><div class="modal-ftr"><button class="btn-ghost small" id="rlNo">ZAVŘÍT</button></div>'
    :'<div id="rlHint" class="smsg" style="color:var(--text);margin-top:.7rem">// Doscrolluj pravidla až dolů.</div>'+
     '<label class="ping-chk" style="margin-top:.5rem"><input type="checkbox" id="rlChk" disabled/><span>Přečetl/a jsem pravidla a souhlasím s nimi</span></label>'+
     '<div class="modal-ftr"><button class="btn-acc small" id="rlOk" disabled>SOUHLASÍM</button><button class="btn-ghost small" id="rlOut">ODHLÁSIT SE</button></div>';
  ov.innerHTML='<div class="modal-box" style="max-width:640px;width:94vw;max-height:92vh;display:flex;flex-direction:column">'+
    '<div class="modal-title">📜 PRAVIDLA WEBU A FRAKCE</div>'+
    '<div class="prof-sub" style="margin-bottom:.6rem">VERZE '+r.v+(r.date?' · ZMĚNĚNO '+esc(r.date):'')+'</div>'+
    '<div id="rulesTxt" style="overflow-y:auto;max-height:50vh;padding:.8rem 1rem;background:var(--surf);border:1px solid var(--border);color:var(--textb);font-size:.95rem;line-height:1.6">'+esc(r.text)+'</div>'+foot+'</div>';
  document.body.appendChild(ov);

  function close(){document.removeEventListener('keydown',key,true);ov.remove();}
  function key(e){if(done&&e.key==='Escape'){e.stopPropagation();close();}}
  document.addEventListener('keydown',key,true);

  if(done){
    $('rlNo').onclick=close;
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
    return;
  }
  var box=$('rulesTxt'),chk=$('rlChk'),ok=$('rlOk');
  function reached(){
    if(box.scrollTop+box.clientHeight>=box.scrollHeight-4){chk.disabled=false;$('rlHint').textContent='';}
  }
  box.onscroll=reached;setTimeout(reached,50);
  chk.onchange=function(){ok.disabled=!chk.checked;};
  ok.onclick=function(){
    if(!chk.checked)return;
    DB.set('rack_'+m.id,{v:r.v,at:nowStr(),ts:Date.now()});
    addLog('rules',m.displayName+' souhlasí s pravidly (verze '+r.v+').',{
      embed:rich(C_GREEN,'📜 SOUHLAS S PRAVIDLY',null,[['👤 Člen',m.displayName],['📅 Kdy',nowStr()],['📌 Verze','v'+r.v]],{by:m.displayName}),icon:'📜'});
    toast('Souhlas s pravidly uložen ✓','success');
    close();
  };
  $('rlOut').onclick=function(){close();goBack();};
}
window.showRules=show;

/* hlídání: kdo nesouhlasil s aktuální verzí, dostane okno */
setInterval(function(){
  if(document.hidden||!ready())return;
  var m=getMember();
  if(need(m)&&!$('rulesOv'))show();
},2000);

/* tlačítko v menu členů */
setInterval(function(){
  var f=document.querySelector('#memberScreen .sb-foot');
  if(!f||f.querySelector('.rules-self-btn')||!rules())return;
  var b=document.createElement('button');
  b.className='btn-back rules-self-btn foot-mini';b.textContent='📜 PRAVIDLA';b.title='Pravidla webu a frakce';
  b.onclick=show;
  f.insertBefore(b,f.lastElementChild);
},1500);

/* správa v Administraci → Nastavení */
function renderRulesPanel(){
  var host=$('at-settings');if(!host||!canEdit())return;
  var p=$('rulesPanel');
  if(!p){
    p=document.createElement('div');p.id='rulesPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
    p.innerHTML='<div class="fp-title">// PRAVIDLA ULOŽIŠTĚ A SKUPINY</div>'+
      '<div class="field-group fg-full"><label class="fl">TEXT PRAVIDEL</label><textarea id="rl-text" class="adm-ta" style="min-height:220px" maxlength="8000" placeholder="Sem napiš pravidla…"></textarea></div>'+
      '<div class="fp-ftr" style="margin-top:.7rem"><label class="ping-chk"><input type="checkbox" id="rl-new" checked/><span>Vyžádat nový souhlas od všech (zvýší verzi)</span></label>'+
      '<button class="btn-acc small" id="rlSave">ULOŽIT PRAVIDLA</button><span id="rlSt" class="smsg"></span></div>'+
      '<div class="fp-title" style="margin-top:1rem">// KDO SOUHLASIL</div><div id="rlList"></div>';
    host.appendChild(p);
    p.querySelector('#rlSave').onclick=function(){
      if(!canEdit())return;
      var me=getMember(),txt=$('rl-text').value.trim(),old=DB.get('rules')||{v:0,text:''},st=$('rlSt');
      var changed=txt!==(old.text||'');
      var v=old.v||0;
      if(txt&&(v===0||(changed&&$('rl-new').checked)))v=v+1;
      DB.set('rules',{text:txt,v:v,date:nowStr(),by:me.displayName});
      addLog('rules',me.displayName+(txt?' upravil pravidla (verze '+v+').':' smazal pravidla.'),{noDiscord:true});
      st.textContent='// ULOŽENO'+(txt?' (verze '+v+')':'');setTimeout(function(){st.textContent='';},2500);
      toast('Pravidla uložena','success');renderRulesPanel();
    };
  }
  var r=DB.get('rules')||{};
  var ta=$('rl-text');
  if(document.activeElement!==ta&&ta.dataset.v!==String(r.v||0)+'|'+(r.text||'').length){
    ta.value=r.text||'';ta.dataset.v=String(r.v||0)+'|'+(r.text||'').length;
  }
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden;});
  var okN=0;
  var rows=ms.map(function(x){
    var a=ack(x.id),good=!!r.v&&!!a&&a.v===r.v;if(good)okN++;
    return '<div class="prof-li"><span>'+esc(x.displayName)+'</span><span style="color:'+(good?'var(--green)':'var(--red)')+'">'+
      (good?'✓ '+esc(a.at||''):(a?'✗ souhlas jen s verzí v'+a.v:'✗ zatím nesouhlasil'))+'</span></div>';
  }).join('');
  $('rlList').innerHTML=r.text?('<div class="att-sum" style="margin-bottom:.4rem">Souhlasilo '+okN+' z '+ms.length+' (aktuální verze v'+r.v+')</div>'+rows)
    :'<div class="empty-s">// Pravidla zatím nejsou nastavena — nikdo nemusí nic odklikávat</div>';
}
var _rs=window.renderSettings;
if(typeof _rs==='function')window.renderSettings=function(){var r=_rs.apply(this,arguments);try{renderRulesPanel();}catch(e){console.error(e);}return r;};
})();

/* ===== Záložka PRAVIDLA (text + kdo souhlasil + odeslání na Discord) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.rules='A';

function rules(){var r=DB.get('rules');return (r&&r.text)?r:null;}
function ack(id){return DB.get('rack_'+id);}
function canSend(){var m=getMember();return !!m&&ADMIN_POS.indexOf(m.position)!==-1;}

function stat(r){
  var ok=[],no=[];
  (DB.get('members')||[]).filter(function(x){return !x.hidden;}).forEach(function(x){
    var a=ack(x.id);
    if(a&&a.v===r.v)ok.push({m:x,at:a.at||''});else no.push({m:x,old:a?a.v:0});
  });
  return {ok:ok,no:no,tot:ok.length+no.length};
}

function html(scope){
  var r=rules();
  if(!r)return '<div class="empty-s">// Pravidla zatím nejsou nastavena</div>';
  var s=stat(r),me=getMember(),a=me?ack(me.id):null,need=!!me&&!me.hidden&&(!a||a.v!==r.v);
  var h='<div class="excuse-template" style="margin:1.1rem 1.2rem">'+
    '<div class="excuse-tmpl-title">// PRAVIDLA — VERZE v'+r.v+(r.date?' · ZMĚNĚNO '+esc(r.date):'')+'</div>'+
    '<div style="color:var(--textb);font-size:1rem;line-height:1.65">'+esc(r.text)+'</div></div>';
  if(need)h+='<div class="fp-ftr" style="margin:0 1.2rem 1rem"><button class="btn-acc small" onclick="showRules()">📜 SOUHLASÍM — OTEVŘÍT</button></div>';
  h+='<div class="sh">// KDO SOUHLASIL: '+s.ok.length+' Z '+s.tot+'</div><div class="st-grid">'+
    '<div class="st-box"><div class="st-bt-title" style="color:var(--green)">✓ SOUHLASILI ('+s.ok.length+')</div>'+
      (s.ok.length?s.ok.map(function(x){return '<div class="prof-li"><span>'+esc(x.m.displayName)+'</span><span>'+esc(x.at)+'</span></div>';}).join(''):'<div class="empty-s">// Nikdo</div>')+'</div>'+
    '<div class="st-box"><div class="st-bt-title" style="color:var(--red)">✗ NESOUHLASILI ('+s.no.length+')</div>'+
      (s.no.length?s.no.map(function(x){return '<div class="prof-li"><span>'+esc(x.m.displayName)+'</span><span>'+(x.old?'jen verze v'+x.old:'zatím ne')+'</span></div>';}).join(''):'<div class="empty-s">// Všichni souhlasili ✓</div>')+'</div>'+
    '</div>';
  if(canSend())h+='<div class="fp-ftr" style="margin:1rem 1.2rem 2rem"><button class="btn-acc small" onclick="rulesSend(\''+scope+'\')">📤 POSLAT NA DISCORD</button>'+
    '<label class="ping-chk"><input type="checkbox" id="rlPing'+scope+'"/><span>🔔 Označit ty, kdo nesouhlasili</span></label></div>';
  return h;
}

function render(scope){
  var el=$(scope==='a'?'rulesRootA':'rulesRootM');if(!el||!getMember())return;
  var out=html(scope);
  if(el.dataset.h!==out){el.dataset.h=out;el.innerHTML=out;}
}

window.rulesSend=function(scope){
  if(!canSend()){toast('Odeslat smí jen vedení','error');return;}
  var r=rules();if(!r){toast('Pravidla nejsou nastavena','error');return;}
  var set=DB.get('settings')||{},sec=(set.sections||{}).rules||{};
  if(sec.on===false){toast('Sekce „Pravidla“ je v Nastavení vypnutá','error',4000);return;}
  if(!(sec.url||'').trim()&&!set.webhook){toast('Chybí webhook (Nastavení → Discord)','error',4000);return;}
  var me=getMember(),s=stat(r),pb=$('rlPing'+scope);
  var ping=(pb&&pb.checked)?s.no.filter(function(x){return x.m.discordId;}).map(function(x){return '<@'+x.m.discordId+'>';}).join(' '):'';
  if(pb)pb.checked=false;
  var chunks=splitText(r.text,3500);
  chunks.forEach(function(c,i){
    setTimeout(function(){
      sendToDiscord('rules','',{noPing:true,embed:{
        title:i===0?'📜 PRAVIDLA — verze v'+r.v:'📜 PRAVIDLA — pokračování',
        description:c,color:0x9b59b6,footer:{text:me.displayName+' • '+nowStr()}}});
    },i*800);
  });
  setTimeout(function(){
    var okTxt=s.ok.map(function(x){return x.m.displayName;}).join(', ')||'—';
    var noTxt=s.no.map(function(x){return x.m.displayName;}).join(', ')||'všichni souhlasili ✓';
    sendToDiscord('rules','',{extraPing:ping,embed:{
      title:'📜 PRAVIDLA — STAV SOUHLASŮ (v'+r.v+')',
      description:'Souhlasilo **'+s.ok.length+'** z **'+s.tot+'** členů.',
      color:s.no.length?0xe67e22:0x2ecc71,
      fields:[{name:'✅ Souhlasili ('+s.ok.length+')',value:clip(okTxt,1000),inline:false},
              {name:'❌ Nesouhlasili ('+s.no.length+')',value:clip(noTxt,1000),inline:false}],
      footer:{text:me.displayName+' • '+nowStr()}}});
  },chunks.length*800+400);
  addLog('rules',me.displayName+' odeslal pravidla a stav souhlasů na Discord ('+s.ok.length+'/'+s.tot+').',{noDiscord:true});
  toast('Pravidla odeslána na Discord ✓','success');
};

/* vložení záložky do menu a obsahu (člen i vedení) */
(function inject(){
  var mn=document.querySelector('#memberScreen .sb-nav'),mm=document.querySelector('#memberScreen .main');
  if(mn&&mm&&!$('mt-rules')){
    var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('rules',this)");
    b.innerHTML='<span class="ni">📜</span><span class="nl">PRAVIDLA</span>';
    var af=mn.querySelector('.nb[onclick*="\'calendar\'"]');
    if(af)af.insertAdjacentElement('afterend',b);else mn.appendChild(b);
    mm.insertAdjacentHTML('beforeend','<div id="mt-rules" class="mt"><div class="ph"><div class="pt">📜 // PRAVIDLA</div></div><div id="rulesRootM"></div></div>');
  }
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(an&&am&&!$('at-rules')){
    var c=document.createElement('button');c.className='nb';c.setAttribute('onclick',"aTab('rules',this)");
    c.innerHTML='<span class="ni">📜</span><span class="nl">PRAVIDLA</span>';
    var ac=an.querySelector('.nb[onclick*="\'calendar\'"]');
    if(ac)ac.insertAdjacentElement('afterend',c);else an.appendChild(c);
    am.insertAdjacentHTML('beforeend','<div id="at-rules" class="at"><div class="ph"><div class="pt">📜 // PRAVIDLA</div></div><div id="rulesRootA"></div></div>');
  }
})();

if(typeof M_RENDER!=='undefined')M_RENDER.rules=function(){render('m');};
if(typeof A_RENDER!=='undefined')A_RENDER.rules=function(){render('a');};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='rules')render('m');return r;};
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='rules')render('a');return r;};
})();

/* ===== OOC oznámení (kdo smí psát nastavuje vedení) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}

if(!SECTIONS.some(function(x){return x.key==='ooc';}))SECTIONS.push({key:'ooc',label:'OOC oznámení'});
LOG_ICONS.ooc='🗨';LOG_LABELS.ooc='OOC';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.ooc='A';

function posts(){var a=DB.get('ooc');return Array.isArray(a)?a:[];}
function cfg(){
  var c=DB.get('oocCfg')||{};
  return {positions:Array.isArray(c.positions)?c.positions:[],members:Array.isArray(c.members)?c.members:[]};
}
function isMgr(m){return !!m&&ADMIN_POS.indexOf(m.position)!==-1;}
function canWrite(m){
  if(!m||m.panic)return false;
  if(isMgr(m))return true;
  var c=cfg();
  return c.positions.indexOf(m.position)!==-1||c.members.indexOf(m.id)!==-1;
}
var TYPES={info:['ℹ️ INFO',C_BLUE,'INFO'],warning:['⚠️ DŮLEŽITÉ',C_ORANGE,'DŮLEŽITÉ'],urgent:['🚨 URGENTNÍ',C_RED,'URGENTNÍ']};

/* vložení záložky do menu a obsahu */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(!nav||!main||$('mt-ooc'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('ooc',this)");
  b.innerHTML='<span class="ni">🗨</span><span class="nl">OOC</span><span class="nbadge red" id="oocBadge"></span>';
  var af=nav.querySelector('.nb[onclick*="\'board\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
  main.insertAdjacentHTML('beforeend','<div id="mt-ooc" class="mt"><div class="ph"><div class="pt">🗨 // OOC OZNÁMENÍ</div></div><div id="oocRoot"></div></div>');
})();

function build(){
  var el=$('oocRoot');
  el.innerHTML='<div id="oocForm"></div><div id="oocCfg"></div><div class="sh">// OOC OZNÁMENÍ</div><div id="oocList" class="board-posts"></div>';
  el.dataset.built='1';
  $('oocCfg').addEventListener('change',function(){
    var m=getMember();if(!isMgr(m))return;
    var c={positions:[],members:[]};
    $('oocCfg').querySelectorAll('input[data-p]:checked').forEach(function(i){c.positions.push(i.getAttribute('data-p'));});
    $('oocCfg').querySelectorAll('input[data-m]:checked').forEach(function(i){c.members.push(i.getAttribute('data-m'));});
    DB.set('oocCfg',c);
    addLog('ooc',m.displayName+' upravil, kdo smí psát OOC oznámení.',{noDiscord:true});
    toast('Oprávnění uložena','success');
  });
}

function formHtml(){
  return '<div class="form-panel" style="margin:1.2rem"><div class="fp-title">// NOVÉ OOC OZNÁMENÍ</div><div class="form-grid">'+
    '<div class="field-group fg-full"><label class="fl">NADPIS *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="ooc-title" maxlength="100"/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">OBSAH * (označení hráče: @jméno)</label><textarea id="ooc-body" class="adm-ta" style="min-height:90px" maxlength="2000"></textarea></div>'+
    '<div class="field-group"><label class="fl">TYP</label><div class="iw"><span class="ip">&gt;_</span><select id="ooc-type"><option value="info">INFO</option><option value="warning">DŮLEŽITÉ</option><option value="urgent">URGENTNÍ</option></select></div></div>'+
    '</div><div class="fp-ftr"><button class="btn-acc small" onclick="oocPost()">ZVEŘEJNIT</button>'+
    '<label class="ping-chk"><input type="checkbox" id="ooc-ping"/><span>🔔 Označit Member</span></label><span id="oocSt" class="smsg"></span></div></div>';
}

function cfgHtml(){
  var c=cfg();
  var poss=POSITIONS.filter(function(p){return ADMIN_POS.indexOf(p)===-1;});
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden&&ADMIN_POS.indexOf(x.position)===-1;})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
  return '<div class="form-panel" style="margin:1.2rem"><div class="fp-title">// KDO SMÍ PSÁT OOC OZNÁMENÍ</div>'+
    '<div class="rx-hint" style="margin:0 0 .6rem">Mastermind, Overseer a Counselor smí psát vždy. Změny se ukládají hned.</div>'+
    '<div class="fl" style="margin:.4rem 0">PODLE POZICE</div><div class="pick-list" style="max-height:none">'+
    poss.map(function(p){return '<label class="pick-item"><input type="checkbox" data-p="'+esc(p)+'"'+(c.positions.indexOf(p)!==-1?' checked':'')+'/><span>'+esc(p)+'</span></label>';}).join('')+'</div>'+
    '<div class="fl" style="margin:.8rem 0 .4rem">KONKRÉTNÍ LIDÉ</div><div class="pick-list">'+
    (ms.length?ms.map(function(x){return '<label class="pick-item"><input type="checkbox" data-m="'+esc(x.id)+'"'+(c.members.indexOf(x.id)!==-1?' checked':'')+'/><span>'+esc(x.displayName)+' <em>('+esc(x.position)+')</em></span></label>';}).join(''):'<span class="pick-item off">Žádní členové</span>')+
    '</div></div>';
}

function render(){
  var m=getMember(),el=$('oocRoot');if(!m||!el)return;
  if(!el.dataset.built)build();
  var w=canWrite(m)?'1':'0',f=$('oocForm');
  if(f.dataset.w!==w){f.dataset.w=w;f.innerHTML=w==='1'?formHtml():'<div class="radio-info" style="margin:1.2rem">Oznámení tady zveřejňuje jen vedení a lidé, kterým to vedení povolilo.</div>';}
  var c=$('oocCfg');
  if(isMgr(m)){
    if(!c.contains(document.activeElement)){
      var h=cfgHtml();if(c.dataset.h!==h){c.dataset.h=h;c.innerHTML=h;}
    }
  }else if(c.innerHTML){c.innerHTML='';c.dataset.h='';}
  var L=posts().slice().reverse();
  $('oocList').innerHTML=L.length?L.map(function(p){
    var t=TYPES[p.type]||TYPES.info,del=isMgr(m)||p.authorId===m.id;
    return '<div class="board-post '+esc(p.type)+'"><div class="bp-header"><div class="bp-title">'+esc(p.title)+'</div>'+
      '<div style="display:flex;gap:.5rem;align-items:center"><span class="bp-type '+esc(p.type)+'">'+t[2]+'</span>'+
      (del?'<button class="btn-micro del" onclick="oocDel(\''+esc(p.id)+'\')">✕</button>':'')+'</div></div>'+
      '<div class="bp-body">'+esc(mentionView(p.body))+'</div>'+
      '<div class="bp-footer"><span class="bp-date">'+esc(p.date)+' — '+esc(p.author)+'</span></div></div>';
  }).join(''):'<div class="empty-s">// Zatím žádná OOC oznámení</div>';
}

window.oocPost=function(){
  var m=getMember();
  if(!canWrite(m)){toast('Na OOC oznámení nemáš oprávnění','error');return;}
  var title=$('ooc-title').value.trim(),body=$('ooc-body').value.trim(),type=$('ooc-type').value,st=$('oocSt');
  if(!title||!body){st.style.color='var(--red)';st.textContent='// VYPLŇ NADPIS A OBSAH';return;}
  if(!TYPES[type])type='info';
  var arr=posts();
  arr.push({id:uid(),title:title,body:body,type:type,date:nowStr(),author:m.displayName,authorId:m.id});
  if(arr.length>300)arr=arr.slice(-300);
  DB.set('ooc',arr);
  var dT=resolveMentions(title),dB=resolveMentions(body),mentions=[],rx=/<@!?(\d{5,})>/g,mm;
  while((mm=rx.exec(dT+' '+dB))){var tag='<@'+mm[1]+'>';if(mentions.indexOf(tag)===-1)mentions.push(tag);}
  var mp=pingBox('ooc-ping');if(mp)mentions.push(mp);
  var t=TYPES[type];
  addLog('ooc',m.displayName+' zveřejnil OOC oznámení: "'+title+'".',{
    extraPing:mentions.join(' '),
    embed:rich(t[1],'🗨 OOC OZNÁMENÍ','**'+dT+'**\n'+dB,[['Typ',t[0]],['Autor',m.discordId?'<@'+m.discordId+'>':m.displayName]],{by:m.displayName})});
  $('ooc-title').value='';$('ooc-body').value='';$('ooc-type').value='info';
  st.style.color='';st.textContent='// ZVEŘEJNĚNO';setTimeout(function(){st.textContent='';},2000);
  toast('OOC oznámení zveřejněno','success');render();
};

window.oocDel=function(id){
  var m=getMember(),p=posts().filter(function(x){return x.id===id;})[0];
  if(!p||!m||!(isMgr(m)||p.authorId===m.id))return;
  function go(){DB.set('ooc',posts().filter(function(x){return x.id!==id;}));toast('Oznámení smazáno','info');render();}
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT OZNÁMENÍ?',text:esc(p.title),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Smazat oznámení?'))go();
};

if(typeof M_RENDER!=='undefined')M_RENDER.ooc=render;
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='ooc')render();return r;};
})();


/* ===== Kategorie skladu: Discord hook i pro vlastní kategorie ===== */
(function(){
  var BASE=CAT_PINGS.slice();
  function sync(){
    var list=BASE.concat(customCats().map(function(c){return {key:c.key,label:'Sklad — '+c.name};}));
    CAT_PINGS.length=0;
    list.forEach(function(x){CAT_PINGS.push(x);});
  }
  var _r=window.renderSectionHooks;
  window.renderSectionHooks=function(){sync();return _r.apply(this,arguments);};
  var _s=window.saveSectionHooks;
  window.saveSectionHooks=function(){sync();return _s.apply(this,arguments);};
})();

/* ===== Přílohy u Oznámení a OOC ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
var MAX=6;

function parse(txt){
  var seen={},out=[];
  String(txt||'').split(/[\s,]+/).forEach(function(u){
    if(!/^https?:\/\/[^\s"'<>]+$/i.test(u)||seen[u]||out.length>=MAX)return;
    seen[u]=1;
    var path=u.split('?')[0],nm=path.split('/').pop()||'soubor';
    try{nm=decodeURIComponent(nm);}catch(e){}
    var img=/\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(path)||(/fivemanage\.com/i.test(u)&&!/\.[a-z0-9]{2,4}$/i.test(path));
    out.push({url:u,name:nm.slice(0,60),img:img});
  });
  return out;
}

function html(files){
  var imgs=files.filter(function(f){return f.img;}),oth=files.filter(function(f){return !f.img;});
  return '<div class="bp-att">'+
    (imgs.length?'<div class="att-imgs">'+imgs.map(function(f){
      return '<img src="'+esc(f.url)+'" alt="'+esc(f.name)+'" loading="lazy" title="Klikni pro zvětšení"/>';}).join('')+'</div>':'')+
    (oth.length?'<div class="att-files">'+oth.map(function(f){
      return '<a class="att-file" href="'+esc(f.url)+'" target="_blank" rel="noopener noreferrer">📎 '+esc(f.name)+'</a>';}).join('')+'</div>':'')+
  '</div>';
}

function capture(inputId,key,fn){
  var inp=$(inputId),files=inp?parse(inp.value):[];
  var n0=(DB.get(key)||[]).length,orig=window.addLog,r;
  if(files.length){
    window.addLog=function(type,text,opts){
      opts=opts||{};
      if(opts.embed){
        var e=opts.embed,im=files.filter(function(f){return f.img;})[0];
        if(im&&!e.image)e.image={url:im.url};
        var links=files.map(function(f){return '['+(f.img?'🖼 ':'📎 ')+f.name+']('+f.url+')';}).join('\n');
        e.fields=(e.fields||[]).concat([{name:'📎 Přílohy ('+files.length+')',value:clip(links,1000),inline:false}]);
      }
      return orig.call(this,type,text,opts);
    };
  }
  try{r=fn();}finally{window.addLog=orig;}
  var arr=DB.get(key)||[];
  if(files.length&&arr.length>n0){
    arr[arr.length-1].files=files;DB.set(key,arr);
    if(inp)inp.value='';
  }
  return r;
}
var _pb=window.postBoard;
if(typeof _pb==='function')window.postBoard=function(){var a=arguments,s=this;return capture('board-files','board',function(){return _pb.apply(s,a);});};
var _po=window.oocPost;
if(typeof _po==='function')window.oocPost=function(){var a=arguments,s=this;return capture('ooc-files','ooc',function(){return _po.apply(s,a);});};

function field(id,host){
  if(!host||$(id))return;
  var g=document.createElement('div');g.className='field-group fg-full';
  g.innerHTML='<label class="fl">PŘÍLOHY — ODKAZY NA FOTKY / SOUBORY (jeden na řádek, max. '+MAX+')</label>'+
    '<textarea id="'+id+'" class="adm-ta" style="min-height:60px" placeholder="https://r2.fivemanage.com/...\nhttps://cdn.discordapp.com/attachments/..."></textarea>'+
    '<div class="att-hint">Fotky se ukážou jako náhled, ostatní soubory jako odkaz.</div>';
  host.appendChild(g);
}

function paint(){
  [['boardPosts','board'],['adminBoardList','board'],['oocList','ooc']].forEach(function(p){
    var host=$(p[0]);if(!host)return;
    var list=(DB.get(p[1])||[]).slice().reverse();
    host.querySelectorAll(':scope > .board-post').forEach(function(card,i){
      var post=list[i];
      if(!post||!post.files||!post.files.length||card.querySelector('.bp-att'))return;
      var body=card.querySelector('.bp-body');
      if(body)body.insertAdjacentHTML('afterend',html(post.files));
    });
  });
}
setInterval(function(){
  if(document.hidden||!getMember())return;
  field('board-files',document.querySelector('#at-board .form-panel .form-grid'));
  field('ooc-files',document.querySelector('#oocForm .form-grid'));
  paint();
},800);

document.addEventListener('click',function(e){
  var im=e.target.closest&&e.target.closest('.bp-att img');
  if(im&&typeof boostZoom==='function'){e.preventDefault();boostZoom(im.src);}
});
})();


/* ===== Sklad: nový item bez fotky (neninic.png) + označení člena vedení, který foto doplní ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
var PH='neninic.png';
function isPh(v){return String(v||'').split('/').pop()===PH;}
function leaders(){
  return (DB.get('members')||[]).filter(function(m){return !m.hidden&&!m.panic&&(isVedeni(m.position)||m.adminAccess);})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
}
function fillSel(){
  var s=$('wi-photo-who');if(!s)return;
  var cur=s.value;
  s.innerHTML='<option value="">— vyber člena vedení —</option>'+leaders().map(function(m){
    return '<option value="'+esc(m.id)+'">'+esc(m.displayName)+' ('+esc(m.position)+')</option>';}).join('');
  if(cur)s.value=cur;
}
function build(){
  var img=$('wi-img');if(!img||$('wi-photo-later'))return;
  var anchor=img.closest('.field-group');if(!anchor)return;
  var g=document.createElement('div');g.className='field-group fg-full';
  g.innerHTML='<label class="fl">FOTO ZATÍM NENÍ</label>'+
    '<div class="iw" style="padding:.4rem .8rem"><label class="ping-chk"><input type="checkbox" id="wi-photo-later"/><span>📷 Foto doplním později — použít <b>'+PH+'</b></span></label></div>'+
    '<div id="wi-photo-box" class="hidden" style="margin-top:.5rem">'+
      '<div class="iw" style="padding:.4rem .8rem"><label class="ping-chk"><input type="checkbox" id="wi-photo-ping"/><span>🔔 Označit člena vedení, který foto doplní</span></label></div>'+
      '<div id="wi-photo-who-wrap" class="iw hidden" style="margin-top:.4rem"><span class="ip">&gt;_</span><select id="wi-photo-who"></select></div>'+
    '</div>';
  anchor.parentNode.insertBefore(g,anchor.nextSibling);
  $('wi-photo-later').onchange=function(){
    var on=this.checked,i=$('wi-img');
    i.value=on?PH:'';i.readOnly=on;
    $('wi-photo-box').classList.toggle('hidden',!on);
    if(!on){$('wi-photo-ping').checked=false;$('wi-photo-who-wrap').classList.add('hidden');}
    previewImg(i.value);fillSel();
  };
  $('wi-photo-ping').onchange=function(){
    $('wi-photo-who-wrap').classList.toggle('hidden',!this.checked);fillSel();
  };
}
function resetUi(){
  var l=$('wi-photo-later');if(!l)return;
  l.checked=false;$('wi-img').readOnly=false;
  $('wi-photo-ping').checked=false;$('wi-photo-box').classList.add('hidden');$('wi-photo-who-wrap').classList.add('hidden');
}
build();
var _tg=window.toggleAddItem;
if(typeof _tg==='function')window.toggleAddItem=function(){var r=_tg.apply(this,arguments);build();fillSel();return r;};

var _ai=window.addItem;
if(typeof _ai==='function')window.addItem=function(){
  build();
  var later=$('wi-photo-later'),isLater=!!(later&&later.checked);
  var pingOn=isLater&&$('wi-photo-ping').checked,who=pingOn?$('wi-photo-who').value:'';
  if(pingOn&&!who){setText('addItemStatus','// VYBER ČLENA VEDENÍ, KTERÝ DOPLNÍ FOTO');return;}
  if(isLater)$('wi-img').value=PH;
  var mem=who?(DB.get('members')||[]).filter(function(m){return m.id===who;})[0]:null;
  var n0=(DB.get('warehouse')||[]).length,orig=window.addLog,r;
  if(mem){
    window.addLog=function(type,text,opts){
      opts=opts||{};
      var tag=mem.discordId?'<@'+mem.discordId+'>':'';
      opts.extraPing=joinPings(opts.extraPing,tag);
      return orig.call(this,type,text+' — foto doplní: '+mem.displayName,opts);
    };
  }
  try{r=_ai.apply(this,arguments);}finally{window.addLog=orig;}
  var arr=DB.get('warehouse')||[];
  if(arr.length>n0){
    if(mem){
      var it=arr[arr.length-1];it.photoBy=mem.id;it.photoByName=mem.displayName;DB.set('warehouse',arr);
      if(!mem.discordId)toast(mem.displayName+' nemá vyplněné Discord ID — na Discordu nebude označen','info',4500);
    }
    resetUi();
    renderAdminWarehouse();renderMemberWarehouse();
  }
  return r;
};

function badge(scope){
  var host=$(scope==='a'?'aWhGrid':'mWhGrid');if(!host)return;
  var items=DB.get('warehouse')||[],dirty=false;
  items.forEach(function(it){if(it.photoBy&&!isPh(it.img)&&isAdmin()){delete it.photoBy;delete it.photoByName;dirty=true;}});
  if(dirty)DB.set('warehouse',items);
  var sel=scope==='a'?'adminAddQty':'pickupItem';
  host.querySelectorAll('.wh-item').forEach(function(card){
    if(card.querySelector('.wh-photo-wait'))return;
    var b=card.querySelector('[onclick*="'+sel+'"]'),m=b&&/\('([^']+)'\)/.exec(b.getAttribute('onclick')||'');
    var it=m&&items.filter(function(x){return x.id===m[1];})[0];
    if(!it||!isPh(it.img))return;
    var nm=card.querySelector('.wh-name');
    if(nm)nm.insertAdjacentHTML('afterend','<div class="wh-photo-wait">📷 Čeká na foto'+(it.photoByName?' — doplní '+esc(it.photoByName):'')+'</div>');
  });
}
var _rm=window.renderMemberWarehouse;
if(typeof _rm==='function')window.renderMemberWarehouse=function(){var r=_rm.apply(this,arguments);try{badge('m');}catch(e){}return r;};
var _ra=window.renderAdminWarehouse;
if(typeof _ra==='function')window.renderAdminWarehouse=function(){var r=_ra.apply(this,arguments);try{badge('a');}catch(e){}return r;};
})();


/* ===== Sklad (člen): vložit NOVÝ item bez fotky + označit člena vedení, který foto doplní ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
var PH='neninic.png',NEW='__new__',NEWCAT='__newcat__';
function leaders(){
  return (DB.get('members')||[]).filter(function(m){return !m.hidden&&!m.panic&&(isVedeni(m.position)||m.adminAccess);})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
}
function fillWho(){
  ['dep-photo-who','dep-hook-who'].forEach(function(id){
    var s=$(id);if(!s)return;var cur=s.value;
    s.innerHTML='<option value="">— vyber člena vedení —</option>'+leaders().map(function(m){
      return '<option value="'+esc(m.id)+'">'+esc(m.displayName)+' ('+esc(m.position)+')</option>';}).join('');
    if(cur)s.value=cur;
  });
}
function fillCat(){
  var s=$('dep-newcat');if(!s)return;var cur=s.value;syncCats();
  s.innerHTML=Object.keys(CAT).map(function(k){return '<option value="'+esc(k)+'">'+esc(CAT[k])+'</option>';}).join('')+
    '<option value="'+NEWCAT+'">➕ NOVÁ KATEGORIE…</option>';
  if(cur&&(CAT[cur]!==undefined||cur===NEWCAT))s.value=cur;
}
function toggle(){
  var sel=$('depItem'),box=$('dep-new');if(!sel||!box)return;
  var on=sel.value===NEW;box.classList.toggle('hidden',!on);
  if(on){fillCat();fillWho();}
  var nb=$('dep-newcat-box'),nc=$('dep-newcat');
  if(nb&&nc)nb.classList.toggle('hidden',!on||nc.value!==NEWCAT);
}
function build(){
  var f=document.querySelector('.wh-deposit-form');if(!f||$('dep-new'))return;
  var d=document.createElement('div');d.id='dep-new';d.className='dep-new hidden';
  d.innerHTML=
    '<div class="field-group"><label class="fl">NÁZEV NOVÉHO ITEMU *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="dep-newname" maxlength="60" placeholder="Název..."/></div></div>'+
    '<div class="field-group"><label class="fl">KATEGORIE</label><div class="iw"><span class="ip">&gt;_</span><select id="dep-newcat" class="fw"></select></div></div>'+
    '<div id="dep-newcat-box" class="field-group fg-full hidden"><label class="fl">NÁZEV NOVÉ KATEGORIE * (max. 24 znaků)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="dep-newcatname" maxlength="24" placeholder="např. Součástky..."/></div>'+
      '<div class="iw" style="padding:.4rem .8rem;margin-top:.4rem"><label class="ping-chk"><input type="checkbox" id="dep-hook-ping"/><span>🔔 Označit člena vedení, který nastaví Discord hook kategorie</span></label></div>'+
      '<div id="dep-hook-who-wrap" class="iw hidden" style="margin-top:.4rem"><span class="ip">&gt;_</span><select id="dep-hook-who" class="fw"></select></div></div>'+
    '<div class="field-group fg-full"><label class="fl">FOTO</label><div class="dep-ph"><img src="images/'+PH+'" alt="" onerror="this.style.display=\'none\'"/><span>Foto zatím není — nastaví se <b>'+PH+'</b>, vedení ho doplní.</span></div>'+
      '<div class="iw" style="padding:.4rem .8rem;margin-top:.4rem"><label class="ping-chk"><input type="checkbox" id="dep-photo-ping"/><span>🔔 Označit člena vedení, který foto doplní</span></label></div>'+
      '<div id="dep-photo-who-wrap" class="iw hidden" style="margin-top:.4rem"><span class="ip">&gt;_</span><select id="dep-photo-who" class="fw"></select></div></div>';
  f.insertBefore(d,f.querySelector('.dep-ftr'));
  $('depItem').addEventListener('change',toggle);
  $('dep-photo-ping').onchange=function(){$('dep-photo-who-wrap').classList.toggle('hidden',!this.checked);fillWho();};
  $('dep-newcat').onchange=function(){$('dep-newcat-box').classList.toggle('hidden',this.value!==NEWCAT);fillWho();};
  $('dep-hook-ping').onchange=function(){$('dep-hook-who-wrap').classList.toggle('hidden',!this.checked);fillWho();};
}
build();

var _pd=window.populateDepositSelect;
if(typeof _pd==='function')window.populateDepositSelect=function(){
  build();
  var sel=$('depItem'),cur=sel?sel.value:'';
  var r=_pd.apply(this,arguments);
  if(sel){
    var o=document.createElement('option');o.value=NEW;o.textContent='➕ NOVÝ ITEM (není v seznamu)';
    sel.appendChild(o);
    var ph=document.createElement('option');ph.value='';ph.textContent='🔍 Vyber položku (nebo ji vyhledej výše)…';
    sel.insertBefore(ph,sel.firstChild);
    sel.value=(cur&&sel.querySelector('option[value="'+cur+'"]'))?cur:'';
    toggle();
  }
  return r;
};

var _dp=window.depositItem;
if(typeof _dp==='function')window.depositItem=function(){
  var sel=$('depItem');
  if(!sel||sel.value!==NEW)return _dp.apply(this,arguments);
  var m=getMember();if(!m)return;
  var nameEl=$('depName'),amtEl=$('depAmt'),st=$('depStatus');
  var jmeno=nameEl.value.trim(),amt=Math.max(1,parseInt(amtEl.value)||1);
  var nn=($('dep-newname').value||'').trim().replace(/\s+/g,' ');
  var cat=$('dep-newcat').value||'other';
  var pingOn=$('dep-photo-ping').checked,who=pingOn?$('dep-photo-who').value:'';
  function err(t){st.style.color='var(--red)';st.textContent=t;setTimeout(function(){st.textContent='';st.style.color='';},3000);}
  if(!jmeno){nameEl.style.borderColor='var(--red)';nameEl.placeholder='Zadejte jméno!';setTimeout(function(){nameEl.style.borderColor='';nameEl.placeholder='Jméno...';},2000);return;}
  if(!nn){err('// ZADEJ NÁZEV NOVÉHO ITEMU');return;}
  if(pingOn&&!who){err('// VYBER ČLENA VEDENÍ');return;}
  var newCat=cat===NEWCAT,catName='',hookWho='';
  if(newCat){
    catName=($('dep-newcatname').value||'').trim().replace(/\s+/g,' ');
    if(!catName){err('// ZADEJ NÁZEV NOVÉ KATEGORIE');return;}
    if(catName.length>24){err('// NÁZEV KATEGORIE MAX. 24 ZNAKŮ');return;}
    var upc=catName.toUpperCase();
    if(Object.keys(CAT).some(function(k){return CAT[k]===upc;})){err('// TAKOVÁ KATEGORIE UŽ EXISTUJE — VYBER JI ZE SEZNAMU');return;}
    hookWho=$('dep-hook-ping').checked?$('dep-hook-who').value:'';
    if($('dep-hook-ping').checked&&!hookWho){err('// VYBER ČLENA VEDENÍ PRO HOOK');return;}
  }
  var items=DB.get('warehouse')||[];
  if(items.some(function(i){return String(i.name).toLowerCase()===nn.toLowerCase();})){err('// TAKOVÝ ITEM UŽ EXISTUJE — VYBER HO ZE SEZNAMU');return;}
  var mem=who?(DB.get('members')||[]).filter(function(x){return x.id===who;})[0]:null;
  if(newCat){
    var hm=hookWho?(DB.get('members')||[]).filter(function(x){return x.id===hookWho;})[0]:null;
    var cl=(DB.get('whcats')||[]).slice();cat='c_'+uid();
    var rec={key:cat,name:catName};if(hm){rec.hookBy=hm.id;rec.hookByName=hm.displayName;}
    cl.push(rec);DB.set('whcats',cl);syncCats();
    addLog('wh',whoName(jmeno,m)+' vytvořil novou kategorii skladu: '+catName+(hm?' — Discord hook nastaví: '+hm.displayName:' — chybí Discord hook'),
      {plain:true,icon:'🗂',extraPing:(hm&&hm.discordId)?'<@'+hm.discordId+'>':''});
    if(hm&&!hm.discordId)toast(hm.displayName+' nemá vyplněné Discord ID — na Discordu nebude označen','info',4500);
  }
  var it={id:uid(),name:nn,cat:cat,qty:amt,min:0,img:PH,note:'',addedBy:m.displayName};
  if(mem){it.photoBy=mem.id;it.photoByName=mem.displayName;}
  items.push(it);DB.set('warehouse',items);
  var tag=(mem&&mem.discordId)?'<@'+mem.discordId+'>':'';
  addLog('wh',whoName(jmeno,m)+' vložil nový item: '+amt+'× '+nn+' (0 → '+amt+')'+(mem?' — foto doplní: '+mem.displayName:' — chybí foto'),
    {img:PH,pingCat:cat,plain:true,icon:'🆕',extraPing:joinPings(pingBox('ping-dep'),tag)});
  if(mem&&!mem.discordId)toast(mem.displayName+' nemá vyplněné Discord ID — na Discordu nebude označen','info',4500);
  whResetName(nameEl);amtEl.value='1';$('dep-newname').value='';
  $('dep-photo-ping').checked=false;$('dep-photo-who-wrap').classList.add('hidden');
  $('dep-newcatname').value='';$('dep-hook-ping').checked=false;$('dep-hook-who-wrap').classList.add('hidden');
  fillCat();$('dep-newcat').value=cat;
  st.style.color='';st.textContent='// ✓ NOVÝ ITEM VLOŽEN DO SKLADU';setTimeout(function(){st.textContent='';},3000);
  toast(amt+'× '+nn+' přidáno do skladu ✓','success');
  renderMemberWarehouse();
  window.populateDepositSelect();
  sel.value=it.id;toggle();
};
})();


/* ===== Nastavení: štítek „hook nastaví …“ u kategorií vytvořených členem ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
var _r=window.renderSectionHooks;
if(typeof _r==='function')window.renderSectionHooks=function(){
  var r=_r.apply(this,arguments);
  try{
    customCats().forEach(function(c){
      if(!c.hookBy)return;
      var inp=$('sh-url-cat_'+c.key);if(!inp||inp.value.trim())return;
      var span=inp.closest('.sec-hook-row').querySelector('.sec-hook-on span');
      if(span&&!span.querySelector('.hook-wait'))span.insertAdjacentHTML('beforeend',' <em class="hook-wait">⚠ hook nastaví: '+esc(c.hookByName||'?')+'</em>');
    });
  }catch(e){}
  return r;
};
var _s=window.saveSectionHooks;
if(typeof _s==='function')window.saveSectionHooks=function(){
  var r=_s.apply(this,arguments);
  try{
    var list=customCats().slice(),ch=false;
    list.forEach(function(c){
      var inp=$('sh-url-cat_'+c.key);
      if(c.hookBy&&inp&&inp.value.trim()){delete c.hookBy;delete c.hookByName;ch=true;}
    });
    if(ch){DB.set('whcats',list);window.renderSectionHooks();}
  }catch(e){}
  return r;
};
})();


/* ===== Sklad (člen): hledání položky v panelu „Vložit do skladu“ ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}

/* styl (aby nebylo potřeba sahat do tsc.css) */
if(!$('depSearchCss')){
  var st=document.createElement('style');st.id='depSearchCss';
  st.textContent='.dep-find-hint{font-size:.7rem;color:var(--muted);margin-top:.25rem;letter-spacing:.04em}'+
    '.dep-find-hint b{color:var(--acc)}';
  document.head.appendChild(st);
}

var all=[];            /* kompletní seznam <option> po každém sestavení selectu */
var NEW='__new__';

function snapshot(){
  var sel=$('depItem');if(!sel)return;
  all=[].slice.call(sel.options).map(function(o){return {v:o.value,t:o.textContent};});
}

function apply(pickFirst){
  var sel=$('depItem'),inp=$('depFind'),hint=$('depFindHint');
  if(!sel||!inp)return;
  var q=norm(inp.value.trim()),prev=sel.value;
  var list=all.filter(function(o){return o.v===NEW||!q||norm(o.t).indexOf(q)!==-1;});
  var real=list.filter(function(o){return o.v!==NEW;});
  sel.innerHTML='';
  list.forEach(function(o){
    var op=document.createElement('option');op.value=o.v;op.textContent=o.t;sel.appendChild(op);
  });
  /* co vybrat: dosavadní výběr, jinak první nalezená položka */
  var want=prev;
  if(q&&(pickFirst||!list.some(function(o){return o.v===prev;})||prev===NEW))want=real.length?real[0].v:prev;
  if(list.some(function(o){return o.v===want;}))sel.value=want;
  sel.dispatchEvent(new Event('change'));   /* přepne formulář „nový item“ */
  if(hint){
    hint.innerHTML=!q?'':(real.length?'Nalezeno: <b>'+real.length+'</b>'+(real.length>1?' — vyber ze seznamu nebo stiskni Enter pro první':''):'Nic nenalezeno — můžeš vložit jako <b>➕ NOVÝ ITEM</b>');
  }
}

function build(){
  var sel=$('depItem');if(!sel||$('depFind'))return;
  var fg=sel.closest('.field-group');if(!fg)return;
  var w=document.createElement('div');w.className='iw';w.style.marginBottom='.35rem';
  w.innerHTML='<span class="ip">🔍</span><input type="search" id="depFind" placeholder="Hledat položku…" autocomplete="off" aria-label="Hledat položku ve skladu"/>';
  fg.insertBefore(w,fg.querySelector('.iw'));
  var hint=document.createElement('div');hint.id='depFindHint';hint.className='dep-find-hint';
  fg.appendChild(hint);
  var inp=$('depFind');
  inp.addEventListener('input',function(){apply(false);});
  inp.addEventListener('keydown',function(e){
    if(e.key==='Enter'){e.preventDefault();apply(true);var a=$('depAmt');if(a){a.focus();a.select();}}
    else if(e.key==='ArrowDown'){e.preventDefault();sel.focus();}
    else if(e.key==='Escape'){inp.value='';apply(false);}
  });
}

build();

/* po každém sestavení seznamu položek (otevření záložky, přidání nové položky…) */
var _pd=window.populateDepositSelect;
if(typeof _pd==='function')window.populateDepositSelect=function(){
  var r=_pd.apply(this,arguments);
  build();snapshot();apply(false);
  return r;
};

/* po úspěšném vložení vyčistit hledání, ať je seznam zase celý */
var _dp=window.depositItem;
if(typeof _dp==='function')window.depositItem=function(){
  var r=_dp.apply(this,arguments);
  var inp=$('depFind');
  if(inp&&inp.value){inp.value='';window.populateDepositSelect();}
  return r;
};

/* seznam se vždy skládá znovu z plného snapshotu */
if(typeof window.populateDepositSelect==='function'){
  try{window.populateDepositSelect();}catch(e){}
}
})();


/* ===== Sklad: hledání položky nad mřížkou (člen i admin) ===== */
(function(){
'use strict';
function build(scope){
  var tab=document.getElementById(scope==='a'?'at-warehouse':'mt-warehouse');
  if(!tab||tab.querySelector('.wh-search'))return;
  var inp=document.createElement('input');
  inp.type='search';inp.className='wh-search';
  inp.placeholder='🔍 Hledat položku ve skladu…';
  inp.setAttribute('aria-label','Hledat položku ve skladu');
  inp.autocomplete='off';
  inp.addEventListener('input',function(){whSearch(scope,inp.value);});
  inp.addEventListener('keydown',function(e){
    if(e.key==='Escape'){inp.value='';whSearch(scope,'');}
  });
  var tools=tab.querySelector('.wh-tools');
  if(tools){tools.insertBefore(inp,tools.firstChild);}
  else{
    var grid=document.getElementById(scope==='a'?'aWhGrid':'mWhGrid');
    if(grid)grid.parentNode.insertBefore(inp,grid);
  }
}
function run(){build('m');build('a');}
run();
setInterval(function(){if(!document.hidden)run();},1500);
})();


/* ===== Únikové cesty (popis s formátováním + fotky) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
if(!SECTIONS.some(function(x){return x.key==='escape';}))SECTIONS.push({key:'escape',label:'Únikové cesty'});
LOG_ICONS.escape='🛣';LOG_LABELS.escape='ÚNIKOVKY';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.escape='B';

var MAXPH=12,editId=null,saved=null;
var FONTS=[['Písmo…',''],['Jost','Jost'],['Rajdhani','Rajdhani'],['Cormorant Garamond','Cormorant Garamond'],['Orbitron','Orbitron'],['Share Tech Mono','Share Tech Mono'],['Arial','Arial'],['Georgia','Georgia'],['Courier New','Courier New']];
var SIZES=[12,14,16,18,20,24,28,32,40,48];
var FSZ={1:10,2:13,3:16,4:18,5:24,6:32,7:48};

function list(){var a=DB.get('escapes');return Array.isArray(a)?a:[];}
function canEdit(){return !!isAdmin();}

/* ── sanitizace (whitelist) — HTML se ukládá i zobrazuje jen přes ni ── */
var OKT={B:1,STRONG:1,I:1,EM:1,U:1,S:1,STRIKE:1,BR:1,P:1,DIV:1,SPAN:1,FONT:1,UL:1,OL:1,LI:1,H2:1,H3:1,BLOCKQUOTE:1,SUB:1,SUP:1};
var COL=/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i;
var OKC={
  'color':COL,'background-color':COL,
  'font-size':/^\d{1,3}(\.\d+)?(px|pt|em|rem|%)$/,
  'font-family':/^[\w\s,'"-]{1,80}$/,
  'text-align':/^(left|right|center|justify)$/,
  'font-weight':/^(normal|bold|\d{3})$/,
  'font-style':/^(normal|italic)$/,
  'text-decoration':/^(none|underline|line-through)( (underline|line-through))?$/,
  'text-decoration-line':/^(none|underline|line-through)( (underline|line-through))?$/
};
function clean(src,dst){
  Array.prototype.forEach.call(src.childNodes,function(n){
    if(n.nodeType===3){dst.appendChild(document.createTextNode(n.nodeValue));return;}
    if(n.nodeType!==1)return;
    var t=n.tagName;
    if(t==='SCRIPT'||t==='STYLE'||t==='IFRAME'||t==='OBJECT'||t==='TEMPLATE')return;
    if(!OKT[t]){clean(n,dst);return;}
    var e=document.createElement(t==='FONT'?'span':(t==='STRIKE'?'s':t.toLowerCase())),css=[];
    if(t==='FONT'){
      var c=n.getAttribute('color'),f=n.getAttribute('face'),z=n.getAttribute('size');
      if(c&&COL.test(c))css.push('color:'+c);
      if(f&&OKC['font-family'].test(f))css.push('font-family:'+f+' !important');
      if(z&&FSZ[z])css.push('font-size:'+FSZ[z]+'px');
    }
    for(var i=0;i<n.style.length;i++){
      var p=n.style[i],v=(n.style.getPropertyValue(p)||'').trim();
      if(OKC[p]&&OKC[p].test(v))css.push(p+':'+v+(p==='font-family'?' !important':''));
    }
    if(css.length)e.setAttribute('style',css.join(';'));
    clean(n,e);dst.appendChild(e);
  });
}
function sanitize(html){
  var d=new DOMParser().parseFromString('<body>'+String(html||'')+'</body>','text/html'),o=document.createElement('div');
  clean(d.body,o);return o.innerHTML;
}
function plainOf(html){var d=document.createElement('div');d.innerHTML=sanitize(html);return (d.textContent||'').trim();}

/* font-family musí mít !important (jinak ho přebije globální styl webu) */
function fixFonts(ed){
  ed.querySelectorAll('font').forEach(function(f){
    var s=document.createElement('span');
    if(f.getAttribute('face'))s.style.setProperty('font-family',f.getAttribute('face'),'important');
    if(f.getAttribute('color'))s.style.color=f.getAttribute('color');
    if(f.style.fontSize)s.style.fontSize=f.style.fontSize;
    else if(f.getAttribute('size')&&FSZ[f.getAttribute('size')])s.style.fontSize=FSZ[f.getAttribute('size')]+'px';
    while(f.firstChild)s.appendChild(f.firstChild);
    f.parentNode.replaceChild(s,f);
  });
  ed.querySelectorAll('[style*="font-family"]').forEach(function(e){
    var v=e.style.fontFamily;if(v)e.style.setProperty('font-family',v,'important');
  });
}

/* ── záložka (menu + obsah) ── */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(!nav||!main||$('mt-escape'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('escape',this)");
  b.innerHTML='<span class="ni">🛣</span><span class="nl">ÚNIKOVKY</span>';
  var af=nav.querySelector('.nb[onclick*="\'heist\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
  main.insertAdjacentHTML('beforeend','<div id="mt-escape" class="mt"><div class="ph"><div class="pt">🛣 // ÚNIKOVÉ CESTY</div></div><div id="escRoot"></div></div>');
})();

/* ── sestavení editoru ── */
function build(){
  var root=$('escRoot');root.dataset.built='1';
  var fo=FONTS.map(function(f){return '<option value="'+esc(f[1])+'">'+esc(f[0])+'</option>';}).join('');
  var so='<option value="">Výška…</option>'+SIZES.map(function(s){return '<option value="'+s+'">'+s+' px</option>';}).join('');
  root.innerHTML=
  '<div id="escForm" class="form-panel" style="margin:1.2rem"><div class="fp-title" id="escFT">// NOVÁ ÚNIKOVÁ CESTA</div><div class="form-grid">'+
    '<div class="field-group"><label class="fl">NÁZEV *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="esc-title" maxlength="80" placeholder="např. Fleeca Vinewood — trasa A"/></div></div>'+
    '<div class="field-group"><label class="fl">LOKACE / OBLAST</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="esc-place" maxlength="80" placeholder="např. Vinewood, Sandy Shores…"/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">POPIS</label>'+
      '<div class="esc-tools" id="escTools">'+
        '<select id="escFont" class="esc-sel">'+fo+'</select>'+
        '<select id="escSize" class="esc-sel">'+so+'</select>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb esc-cb" id="escColorBtn" title="Barva písma"><span class="esc-A">A</span><i class="esc-bar" id="escColorBar" style="background:#c49a14"></i></button>'+
        '<button type="button" class="esc-tb esc-cb" id="escHlBtn" title="Zvýraznění textu"><span class="esc-A hl">▐</span><i class="esc-bar" id="escHlBar" style="background:#7a6010"></i></button>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb" data-c="bold" title="Tučné"><b>B</b></button>'+
        '<button type="button" class="esc-tb" data-c="italic" title="Kurzíva"><i>I</i></button>'+
        '<button type="button" class="esc-tb" data-c="underline" title="Podtržené"><u>U</u></button>'+
        '<button type="button" class="esc-tb" data-c="strikeThrough" title="Přeškrtnuté"><s>S</s></button>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb" data-c="justifyLeft" title="Vlevo"><svg viewBox="0 0 16 16"><path d="M2 3h12M2 6.5h8M2 10h12M2 13.5h8"/></svg></button>'+
        '<button type="button" class="esc-tb" data-c="justifyCenter" title="Na střed"><svg viewBox="0 0 16 16"><path d="M2 3h12M4 6.5h8M2 10h12M4 13.5h8"/></svg></button>'+
        '<button type="button" class="esc-tb" data-c="justifyRight" title="Vpravo"><svg viewBox="0 0 16 16"><path d="M2 3h12M6 6.5h8M2 10h12M6 13.5h8"/></svg></button>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb" data-c="insertUnorderedList" title="Odrážky"><svg viewBox="0 0 16 16"><path d="M6 3.5h8M6 8h8M6 12.5h8"/><circle cx="2.7" cy="3.5" r="1"/><circle cx="2.7" cy="8" r="1"/><circle cx="2.7" cy="12.5" r="1"/></svg></button>'+
        '<button type="button" class="esc-tb" data-c="insertOrderedList" title="Číslování">1.</button>'+
        '<span class="esc-sep"></span>'+
        '<button type="button" class="esc-tb esc-clr" data-c="removeFormat" title="Smazat formátování">🧹</button>'+
      '</div>'+
      '<div id="escEd" class="esc-ed" contenteditable="true" data-ph="Popiš trasu: kudy jet, kde zabočit, kde se schovat…"></div></div>'+
    '<div class="field-group fg-full"><label class="fl">FOTKY — ODKAZY (jeden na řádek, max. '+MAXPH+')</label>'+
      '<textarea id="esc-photos" class="adm-ta" style="min-height:70px" placeholder="https://r2.fivemanage.com/...\nhttps://cdn.discordapp.com/attachments/..."></textarea>'+
      '<div class="att-hint">Odkazy z Fivemanage nebo Discordu. Náhled je hned pod polem.</div><div id="escPrev" class="esc-prev"></div></div>'+
  '</div><div class="fp-ftr"><button class="btn-acc small" id="escSave" onclick="escSave()">ULOŽIT</button>'+
    '<button class="btn-ghost small" onclick="escCancel()">ZRUŠIT</button>'+
    '<label class="ping-chk"><input type="checkbox" id="esc-ping"/><span>🔔 Označit Member na Discordu</span></label><span id="escSt" class="smsg"></span></div></div>'+
  '<div class="sh">// ÚNIKOVÉ CESTY</div>'+
  '<input type="search" id="escQ" class="wh-search lux-find" placeholder="🔍 Hledat (název, lokace, text)…" autocomplete="off"/>'+
  '<div id="escList" class="esc-list"></div>';

  var ed=$('escEd');
  document.addEventListener('selectionchange',function(){
    var s=getSelection();
    if(s.rangeCount&&ed.contains(s.anchorNode))saved=s.getRangeAt(0).cloneRange();
  });
  function restore(){
    ed.focus();
    if(saved){var s=getSelection();s.removeAllRanges();s.addRange(saved);}
  }
  function cmd(c,v){
    restore();
    document.execCommand('styleWithCSS',false,c!=='fontSize');
    document.execCommand(c,false,v==null?null:v);
    fixFonts(ed);
  }
  var tools=$('escTools');
  tools.addEventListener('mousedown',function(e){if(e.target.closest('.esc-tb'))e.preventDefault();});
  tools.addEventListener('click',function(e){
    var b=e.target.closest('.esc-tb[data-c]');if(b)cmd(b.getAttribute('data-c'));
  });
  $('escFont').onchange=function(){
    if(this.value)cmd('fontName',this.value);this.selectedIndex=0;
  };
  $('escSize').onchange=function(){
    var px=parseInt(this.value,10);this.selectedIndex=0;if(!px)return;
    cmd('fontSize','7');
    ed.querySelectorAll('font[size="7"]').forEach(function(f){f.removeAttribute('size');f.style.fontSize=px+'px';});
    fixFonts(ed);
  };
  var SW=['#ffffff','#e0d5b0','#c49a14','#e0b52a','#e67e22','#e74c3c','#c0392b','#e056fd','#9b59b6','#4a90d9','#38bdd8','#1abc9c','#27ae60','#6ab04c','#8a8a8a','#000000'];
  function closePal(){var p=$('escPop');if(p)p.remove();}
  function openPal(btn,kind){
    var had=$('escPop')&&$('escPop').dataset.k===kind;closePal();if(had)return;
    var p=document.createElement('div');p.id='escPop';p.className='esc-pop';p.dataset.k=kind;
    p.innerHTML='<div class="esc-pop-t">'+(kind==='fore'?'BARVA PÍSMA':'ZVÝRAZNĚNÍ TEXTU')+'</div><div class="esc-sw">'+
      SW.map(function(c){return '<button type="button" class="esc-s" data-col="'+c+'" style="background:'+c+'" title="'+c+'"></button>';}).join('')+'</div>'+
      '<div class="esc-pop-r"><label class="esc-cust">VLASTNÍ BARVA <input type="color" value="#c49a14"/></label>'+
      (kind==='back'?'<button type="button" class="esc-none" data-col="transparent">BEZ ZVÝRAZNĚNÍ</button>':'')+'</div>';
    document.body.appendChild(p);
    var r=btn.getBoundingClientRect(),w=p.offsetWidth;
    p.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';p.style.top=(r.bottom+6)+'px';
    function apply(c){
      cmd(kind==='fore'?'foreColor':'hiliteColor',c);
      var bar=btn.querySelector('.esc-bar');if(bar&&c!=='transparent')bar.style.background=c;
      closePal();
    }
    p.addEventListener('mousedown',function(e){if(!e.target.closest('input'))e.preventDefault();});
    p.addEventListener('click',function(e){var s=e.target.closest('[data-col]');if(s)apply(s.getAttribute('data-col'));});
    p.querySelector('input').onchange=function(){apply(this.value);};
  }
  $('escColorBtn').addEventListener('mousedown',function(e){e.preventDefault();});
  $('escHlBtn').addEventListener('mousedown',function(e){e.preventDefault();});
  $('escColorBtn').onclick=function(){openPal(this,'fore');};
  $('escHlBtn').onclick=function(){openPal(this,'back');};
  document.addEventListener('mousedown',function(e){
    if(!e.target.closest('#escPop')&&!e.target.closest('.esc-cb'))closePal();
  });
  ed.addEventListener('paste',function(e){
    e.preventDefault();
    var cd=e.clipboardData||window.clipboardData,h=cd.getData('text/html'),t=cd.getData('text/plain');
    document.execCommand('insertHTML',false,h?sanitize(h):esc(t));fixFonts(ed);
  });
  $('esc-photos').addEventListener('input',prevPhotos);
  $('escQ').addEventListener('input',render);
}

function parsePhotos(txt){
  var seen={},out=[];
  String(txt||'').split(/[\s,]+/).forEach(function(u){
    if(/^https?:\/\/[^\s"'<>]+$/i.test(u)&&!seen[u]&&out.length<MAXPH){seen[u]=1;out.push(u);}
  });
  return out;
}
function prevPhotos(){
  $('escPrev').innerHTML=parsePhotos($('esc-photos').value).map(function(u){
    return '<img src="'+esc(u)+'" alt="" loading="lazy"/>';
  }).join('');
}

/* ── ukládání ── */
window.escCancel=function(){
  editId=null;
  $('esc-title').value='';$('esc-place').value='';$('escEd').innerHTML='';$('esc-photos').value='';$('esc-ping').checked=false;
  $('escPrev').innerHTML='';$('escFT').textContent='// NOVÁ ÚNIKOVÁ CESTA';$('escSave').textContent='ULOŽIT';
};
window.escSave=function(){
  var m=getMember(),st=$('escSt');
  if(!m||!canEdit()){toast('Únikové cesty smí upravovat jen vedení','error');return;}
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var title=$('esc-title').value.trim(),place=$('esc-place').value.trim();
  fixFonts($('escEd'));
  var html=sanitize($('escEd').innerHTML),plain=plainOf(html),photos=parsePhotos($('esc-photos').value);
  if(!title){err('// ZADEJ NÁZEV');return;}
  if(!plain&&!photos.length){err('// PŘIDEJ POPIS NEBO ALESPOŇ JEDNU FOTKU');return;}
  var arr=list(),isEdit=!!editId,e=isEdit?arr.filter(function(x){return x.id===editId;})[0]:null;
  if(isEdit&&!e){editId=null;isEdit=false;}
  if(!e){e={id:uid(),by:m.id,byName:m.displayName,date:nowStr()};arr.push(e);}
  else e.edited=nowStr();
  e.title=title;e.place=place;e.html=html;e.photos=photos;
  DB.set('escapes',arr);
  var ping=pingBox('esc-ping');
  addLog('escape',m.displayName+(isEdit?' upravil':' přidal')+' únikovou cestu "'+title+'".',isEdit?{noDiscord:true}:{
    extraPing:ping,
    embed:rich(C_BLUE,'🛣 NOVÁ ÚNIKOVÁ CESTA','**'+title+'**'+(plain?'\n'+clip(plain,600):''),[['📍 Lokace',place||'neuvedena'],['🖼 Fotek',String(photos.length)]],{img:photos[0],big:true,by:m.displayName})});
  escCancel();
  st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);
  toast(isEdit?'Únikovka upravena':'Únikovka přidána','success');render();
};
window.escEdit=function(id){
  if(!canEdit())return;
  var e=list().filter(function(x){return x.id===id;})[0];if(!e)return;
  editId=id;
  $('esc-title').value=e.title||'';$('esc-place').value=e.place||'';
  $('escEd').innerHTML=sanitize(e.html||'');fixFonts($('escEd'));
  $('esc-photos').value=(e.photos||[]).join('\n');prevPhotos();
  $('escFT').textContent='// UPRAVIT ÚNIKOVOU CESTU';$('escSave').textContent='ULOŽIT ZMĚNY';
  $('escFT').scrollIntoView({behavior:'smooth',block:'center'});
};
window.escDel=function(id){
  if(!canEdit())return;
  var e=list().filter(function(x){return x.id===id;})[0];if(!e)return;
  function go(){
    DB.set('escapes',list().filter(function(x){return x.id!==id;}));
    if(editId===id)escCancel();
    addLog('escape',rosterWho()+' smazal únikovou cestu "'+e.title+'".',{noDiscord:true});
    toast('Únikovka smazána','info');render();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ÚNIKOVOU CESTU?',text:esc(e.title)+'<div class="tsc-sub">Tuto akci nelze vrátit.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Smazat únikovou cestu?'))go();
};

/* ── vykreslení ── */
function card(x){
  var ph=(x.photos||[]);
  return '<div class="esc-card"><div class="esc-top"><div><div class="esc-t">'+esc(x.title)+'</div>'+
    (x.place?'<div class="esc-pl">📍 '+esc(x.place)+'</div>':'')+'</div>'+
    (canEdit()?'<div class="esc-act"><button class="btn-micro" onclick="escEdit(\''+esc(x.id)+'\')">✎</button><button class="btn-micro del" onclick="escDel(\''+esc(x.id)+'\')">✕</button></div>':'')+'</div>'+
    (x.html?'<div class="esc-body">'+sanitize(x.html)+'</div>':'')+
    (ph.length?'<div class="esc-gal">'+ph.map(function(u){return '<img src="'+esc(u)+'" alt="" loading="lazy" title="Klikni pro zvětšení"/>';}).join('')+'</div>':'')+
    '<div class="esc-by">// '+esc(x.byName||'?')+' — '+esc(x.date||'')+(x.edited?' · upraveno '+esc(x.edited):'')+'</div></div>';
}
function render(){
  var m=getMember(),root=$('escRoot');if(!m||!root)return;
  if(!root.dataset.built)build();
  $('escForm').classList.toggle('hidden',!canEdit());
  var q=norm($('escQ').value.trim());
  var L=list().slice().reverse().filter(function(x){
    return !q||norm((x.title||'')+' '+(x.place||'')+' '+plainOf(x.html)).indexOf(q)!==-1;
  });
  var h=L.length?L.map(card).join(''):'<div class="empty-s">// '+(q?'Nic nenalezeno':'Zatím žádné únikové cesty')+'</div>';
  var host=$('escList');
  if(host.dataset.h!==h){host.dataset.h=h;host.innerHTML=h;}
}
document.addEventListener('click',function(e){
  var im=e.target.closest&&e.target.closest('.esc-gal img,.esc-body img');
  if(im&&typeof boostZoom==='function'){e.preventDefault();boostZoom(im.src);}
});

if(typeof M_RENDER!=='undefined')M_RENDER.escape=render;
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='escape')render();return r;};
})();


/* ===== Únikovky: typy + filtr, lepší Discord (formátování, galerie fotek, úpravy, ruční odeslání) ===== */
/* Vlož na ÚplNÝ KONEC tsc.js (za blok „Únikové cesty“). */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
var TAGS=['Auto','Motorka','Pěšky','Vrtulník','Loď','Jiné'];
var TCOL={'Auto':'#c49a14','Motorka':'#e67e22','Pěšky':'#27ae60','Vrtulník':'#4a90d9','Loď':'#38bdd8','Jiné':'#8a8a8a'};
var curEdit=null,tagF='all';

function list(){var a=DB.get('escapes');return Array.isArray(a)?a:[];}
function parsePhotos(txt){
  var seen={},out=[];
  String(txt||'').split(/[\s,]+/).forEach(function(u){
    if(/^https?:\/\/[^\s"'<>]+$/i.test(u)&&!seen[u]&&out.length<12){seen[u]=1;out.push(u);}
  });
  return out;
}

/* ── HTML z editoru → Discord markdown ── */
function wrap(m,i){
  var s=/^(\s*)([\s\S]*?)(\s*)$/.exec(i);
  return s[2]?s[1]+m+s[2]+m+s[3]:i;
}
function md(n){
  var o='';
  Array.prototype.forEach.call(n.childNodes,function(c){
    if(c.nodeType===3){o+=c.nodeValue;return;}
    if(c.nodeType!==1)return;
    var t=c.tagName,i;
    if(t==='UL'||t==='OL'){
      var k=0;o+='\n';
      Array.prototype.forEach.call(c.children,function(li){
        if(li.tagName!=='LI')return;k++;
        o+=(t==='OL'?k+'. ':'• ')+md(li).trim()+'\n';
      });
      return;
    }
    i=md(c);
    if(t==='B'||t==='STRONG')o+=wrap('**',i);
    else if(t==='I'||t==='EM')o+=wrap('*',i);
    else if(t==='U')o+=wrap('__',i);
    else if(t==='S'||t==='STRIKE')o+=wrap('~~',i);
    else if(t==='BR')o+='\n';
    else if(t==='H2'||t==='H3')o+='\n'+wrap('**',i.trim())+'\n';
    else if(t==='BLOCKQUOTE')o+='\n> '+i.trim().replace(/\n/g,'\n> ')+'\n';
    else if(t==='P'||t==='DIV')o+='\n'+i+'\n';
    else o+=i;
  });
  return o;
}
function htmlToMd(html){
  var b=new DOMParser().parseFromString('<body>'+String(html||'')+'</body>','text/html').body;
  return md(b).replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}

/* ── embed (hlavní + galerie dalších fotek) ── */
function build(e,edited,by){
  var photos=e.photos||[];
  var fields=[['📍 Lokace',e.place||'neuvedena'],['🏷 Typ',e.tag||'—'],['🖼 Fotek',String(photos.length)]];
  var desc='**'+e.title+'**'+(htmlToMd(e.html)?'\n\n'+htmlToMd(e.html):'');
  var em=rich(C_BLUE,edited?'✏️ ÚNIKOVÁ CESTA UPRAVENA':'🛣 NOVÁ ÚNIKOVÁ CESTA',desc,fields,{img:photos[0],big:true,by:by});
  if(photos.length>1)em.url=GALLERY_URL;
  var extra=photos.slice(1,4).map(function(u){var a=absImg(u);return a?{url:GALLERY_URL,image:{url:a}}:null;}).filter(Boolean);
  return {embed:em,extra:extra};
}

/* ── formulář: typ + „oznámit úpravu“ ── */
function injectForm(){
  var f=$('escForm');if(!f||$('esc-tag'))return;
  var place=$('esc-place');if(!place)return;
  var fg=place.closest('.field-group');
  var g=document.createElement('div');g.className='field-group';
  g.innerHTML='<label class="fl">TYP ÚTĚKU</label><div class="iw"><span class="ip">&gt;_</span><select id="esc-tag"><option value="">— bez typu —</option>'+
    TAGS.map(function(t){return '<option>'+t+'</option>';}).join('')+'</select></div>';
  fg.after(g);
  var ftr=f.querySelector('.fp-ftr'),ping=$('esc-ping');
  if(ftr&&ping){
    var l=document.createElement('label');l.className='ping-chk';
    l.innerHTML='<input type="checkbox" id="esc-notify-edit"/><span>📤 Při úpravě poslat na Discord</span>';
    ping.closest('label').after(l);
  }
}

/* ── wrapper nad uložením ── */
var _save=window.escSave;
if(typeof _save==='function')window.escSave=function(){
  var m=getMember(),tEl=$('esc-title');
  if(!m||!tEl)return _save.apply(this,arguments);
  var editing=!!$('escSave')&&$('escSave').textContent==='ULOŽIT ZMĚNY';
  var editId=editing?curEdit:null;
  var snap={
    title:tEl.value.trim(),place:($('esc-place').value||'').trim(),
    html:$('escEd').innerHTML,photos:parsePhotos($('esc-photos').value),
    tag:($('esc-tag')||{}).value||''
  };
  var pingOn=!!$('esc-ping')&&$('esc-ping').checked;
  var notify=!!$('esc-notify-edit')&&$('esc-notify-edit').checked;
  var n0=list().length,orig=window.addLog,r;
  window.addLog=function(type,text,opts){
    if(type==='escape'){
      var b=build(snap,editing,m.displayName),s=DB.get('settings')||{};
      var ping=pingOn&&s.memberRoleId?'<@&'+s.memberRoleId+'>':'';
      if(!editing||notify)opts={extraPing:ping,extraEmbeds:b.extra,embed:b.embed};
    }
    return orig.call(this,type,text,opts);
  };
  try{r=_save.apply(this,arguments);}finally{window.addLog=orig;}
  /* uložení typu k záznamu */
  var arr=list(),e=null;
  if(editId)e=arr.filter(function(x){return x.id===editId;})[0];
  else if(arr.length>n0)e=arr[arr.length-1];
  if(e&&e.title===snap.title){e.tag=snap.tag;DB.set('escapes',arr);}
  if($('esc-notify-edit'))$('esc-notify-edit').checked=false;
  return r;
};
var _edit=window.escEdit;
if(typeof _edit==='function')window.escEdit=function(id){
  var r=_edit.apply(this,arguments);curEdit=id;
  var e=list().filter(function(x){return x.id===id;})[0];
  injectForm();if(e&&$('esc-tag'))$('esc-tag').value=e.tag||'';
  return r;
};
var _cancel=window.escCancel;
if(typeof _cancel==='function')window.escCancel=function(){
  var r=_cancel.apply(this,arguments);curEdit=null;
  if($('esc-tag'))$('esc-tag').value='';
  return r;
};

/* ── ruční odeslání na Discord ── */
window.escDiscord=function(id){
  var m=getMember();if(!m||!isAdmin()){toast('Odeslat smí jen vedení','error');return;}
  var e=list().filter(function(x){return x.id===id;})[0];if(!e)return;
  var s=DB.get('settings')||{},sec=(s.sections||{}).escape||{};
  if(sec.on===false){toast('Sekce „Únikové cesty“ je v Nastavení vypnutá','error',4000);return;}
  if(!(sec.url||'').trim()&&!s.webhook){toast('Chybí webhook (Nastavení → Discord)','error',4000);return;}
  var b=build(e,false,m.displayName);
  b.embed.title='🛣 ÚNIKOVÁ CESTA';
  sendToDiscord('escape','',{embed:b.embed,extraEmbeds:b.extra});
  addLog('escape',m.displayName+' znovu odeslal únikovku "'+e.title+'" na Discord.',{noDiscord:true});
  toast('Únikovka odeslána na Discord ✓','success');
};

/* ── štítky na kartách, filtr, tlačítko Discord ── */
if(!$('escExtraCss')){
  var st=document.createElement('style');st.id='escExtraCss';
  st.textContent='.esc-tagb{display:inline-block;margin-top:.3rem;font-size:.62rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;padding:.08rem .5rem;border:1px solid var(--tc);color:var(--tc);background:color-mix(in srgb,var(--tc) 14%,transparent)}'+
    '#escTagF{display:flex;flex-wrap:wrap;gap:2px;padding:0 1.2rem .6rem}'+
    '@media(max-width:700px){#escTagF{padding:0 .7rem .6rem}}';
  document.head.appendChild(st);
}
function paint(){
  if(!getMember()||!$('escList'))return;
  injectForm();
  var wrapF=$('escTagF');
  if(!wrapF){wrapF=document.createElement('div');wrapF.id='escTagF';wrapF.className='wh-filters';$('escList').before(wrapF);}
  var used={};list().forEach(function(e){if(e.tag)used[e.tag]=1;});
  var key=tagF+'|'+Object.keys(used).join(',');
  if(wrapF.dataset.k!==key){
    wrapF.dataset.k=key;
    wrapF.innerHTML=Object.keys(used).length?
      '<button class="wf'+(tagF==='all'?' active':'')+'" data-t="all">VŠE</button>'+TAGS.filter(function(t){return used[t];}).map(function(t){
        return '<button class="wf'+(tagF===t?' active':'')+'" style="--tc:'+TCOL[t]+'" data-t="'+t+'">'+t.toUpperCase()+'</button>';}).join(''):'';
  }
  var arr=list();
  Array.prototype.forEach.call($('escList').querySelectorAll('.esc-card'),function(c){
    var t=c.querySelector('.esc-t');if(!t)return;
    var e=arr.filter(function(x){return x.title===t.textContent;})[0];
    if(e&&e.tag&&!c.querySelector('.esc-tagb'))
      t.insertAdjacentHTML('afterend','<span class="esc-tagb" style="--tc:'+(TCOL[e.tag]||'#8a8a8a')+'">'+e.tag+'</span>');
    var act=c.querySelector('.esc-act');
    if(e&&act&&!act.querySelector('.esc-dc'))
      act.insertAdjacentHTML('afterbegin','<button class="btn-micro esc-dc" title="Poslat na Discord" onclick="escDiscord(\''+e.id+'\')">📤</button>');
    c.style.display=(tagF==='all'||(e&&e.tag===tagF))?'':'none';
  });
}
document.addEventListener('click',function(ev){
  var b=ev.target.closest&&ev.target.closest('#escTagF [data-t]');
  if(b){tagF=b.getAttribute('data-t');$('escTagF').dataset.k='';paint();}
});
setInterval(function(){if(!document.hidden)try{paint();}catch(e){}},800);
})();

/* ===== Boosting: víc lokací u jednoho auta (přidat může každý člen) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}

if(!$('boostLocCss')){
  var st=document.createElement('style');st.id='boostLocCss';
  st.textContent=
    '.bl-box{padding:.3rem 0;border-top:1px solid var(--border)}'+
    '.bl-h{font-family:"Share Tech Mono",monospace;font-size:.55rem;letter-spacing:.06em;color:var(--muted);margin-bottom:.25rem}'+
    '.bl-row{display:flex;align-items:flex-start;gap:.4rem;padding:.2rem 0;font-size:.85rem;color:var(--textb);line-height:1.3;word-break:break-word}'+
    '.bl-row span{flex:1;min-width:0}'+
    '.bl-row small{display:block;font-family:"Share Tech Mono",monospace;font-size:.5rem;color:var(--muted);letter-spacing:.04em}'+
    '.bl-row .btn-micro{padding:.1rem .35rem;font-size:.55rem}'+
    '.bl-add{width:100%;margin-top:.35rem}';
  document.head.appendChild(st);
}

function list(){return DB.get('boosting')||[];}
function locsOf(b){
  var a=[];
  if(b.loc)a.push({loc:b.loc,by:b.addedBy||'',main:true});
  (b.moreLocs||[]).forEach(function(x,i){a.push({loc:x.loc,by:x.by||'',byId:x.byId,i:i});});
  return a;
}
function canDelLoc(x){
  var m=getMember();
  return !!m&&!x.main&&(isAdmin()||x.byId===m.id);
}

/* ── karta: seznam lokací + tlačítko ── */
var _card=window.boostCard;
if(typeof _card==='function')window.boostCard=function(b,admin){
  var h=_card.apply(this,arguments);
  var L=locsOf(b);
  var box='<div class="bl-box"><div class="bl-h">LOKACE ('+L.length+')</div>'+
    (L.length?L.map(function(x){
      return '<div class="bl-row"><span>📍 '+esc(x.loc)+(x.by?'<small>// '+esc(x.by)+'</small>':'')+'</span>'+
        (canDelLoc(x)?'<button class="btn-micro del" title="Odebrat lokaci" onclick="boostLocDel(\''+esc(b.id)+'\','+x.i+')">✕</button>':'')+'</div>';
    }).join(''):'<div class="bl-row"><span>—</span></div>')+
    '<button class="btn-pickup bl-add" onclick="boostLocAdd(\''+esc(b.id)+'\')">📍 + LOKACE</button></div>';
  var re=/<div class="boost-stat"><span>LOKACE<\/span><b class="boost-loc">[\s\S]*?<\/b><\/div>/;
  return re.test(h)?h.replace(re,function(){return box;}):h;
};

/* ── přidání lokace ── */
function addLoc(b,loc,m){
  var all=locsOf(b).map(function(x){return norm(x.loc);});
  if(all.indexOf(norm(loc))!==-1){toast('Tahle lokace už u auta je','info');return false;}
  b.moreLocs=b.moreLocs||[];
  b.moreLocs.push({loc:loc,by:m.displayName,byId:m.id,date:nowStr()});
  return true;
}
function logLoc(b,loc,m){
  addLog('boost',m.displayName+' přidal lokaci k autu '+b.name+' (Tier '+b.tier+'): '+loc,{
    embed:rich(C_ORANGE,'📍 NOVÁ LOKACE U VOZIDLA','**'+b.name+'**',[
      ['🏁 Tier','Tier '+b.tier],['📍 Nová lokace',loc],['📚 Lokací celkem',String(locsOf(b).length)],['🧑 Přidal',m.displayName]
    ],{img:b.img,by:m.displayName})});
}
window.boostLocAdd=function(id){
  var m=getMember();if(!m)return;
  var b=list().filter(function(x){return x.id===id;})[0];if(!b)return;
  function go(val){
    var loc=String(val||'').trim().replace(/\s+/g,' ').slice(0,120);
    if(!loc){toast('Zadej lokaci','error');return;}
    var arr=list(),t=arr.filter(function(x){return x.id===id;})[0];if(!t)return;
    if(!addLoc(t,loc,m))return;
    DB.set('boosting',arr);logLoc(t,loc,m);
    toast('Lokace přidána ✓','success');
    renderAdminBoosting();renderMemberBoosting();
  }
  if(typeof window.tscDialog==='function')
    window.tscDialog({title:'📍 NOVÁ LOKACE',text:esc(b.name)+' · Tier '+esc(b.tier)+'<div class="tsc-sub">Kde jsi stejné auto našel?</div>',input:true,value:'',ok:'PŘIDAT',cancel:'ZRUŠIT'},go);
  else go(prompt('Kde jsi stejné auto našel?',''));
};
window.boostLocDel=function(id,i){
  var m=getMember();if(!m)return;
  var arr=list(),b=arr.filter(function(x){return x.id===id;})[0];
  if(!b||!b.moreLocs||!b.moreLocs[i])return;
  var x=b.moreLocs[i];
  if(!(isAdmin()||x.byId===m.id)){toast('Lokaci smí odebrat jen ten, kdo ji přidal, nebo vedení','error');return;}
  function go(){
    var arr2=list(),t=arr2.filter(function(y){return y.id===id;})[0];if(!t||!t.moreLocs)return;
    t.moreLocs.splice(i,1);DB.set('boosting',arr2);
    addLog('boost',m.displayName+' odebral lokaci "'+x.loc+'" u auta '+t.name+'.',{noDiscord:true});
    toast('Lokace odebrána','info');renderAdminBoosting();renderMemberBoosting();
  }
  if(typeof window.tscDialog==='function')
    window.tscDialog({title:'⚠ ODEBRAT LOKACI?',text:esc(x.loc),ok:'ODEBRAT',danger:true,cancel:'ZRUŠIT'},go);
  else go();
};

/* ── nové auto, které už existuje (stejný název + tier) → přidá se jen lokace ── */
var _save=window.saveBoost;
if(typeof _save==='function')window.saveBoost=function(p){
  var m=getMember();
  if(!m||window.editBoostId||!bEl(p,'bo-name'))return _save.apply(this,arguments);
  var name=bEl(p,'bo-name').value.trim(),tier=bEl(p,'bo-tier').value,loc=bEl(p,'bo-loc').value.trim();
  if(!name)return _save.apply(this,arguments);
  var arr=list(),ex=arr.filter(function(b){return norm(b.name)===norm(name)&&b.tier===tier;})[0];
  if(!ex)return _save.apply(this,arguments);
  var st=bEl(p,'boostStatus');
  if(!loc){
    if(st)st.textContent='// AUTO UŽ EXISTUJE — ZADEJ ALESPOŇ NOVOU LOKACI';
    toast('„'+ex.name+'“ (Tier '+tier+') už existuje — zadej novou lokaci','error',4000);return;
  }
  if(!addLoc(ex,loc,m))return;
  DB.set('boosting',arr);logLoc(ex,loc,m);
  toast('Auto už existuje — lokace přidána k „'+ex.name+'“ ✓','success',4000);
  resetBoostForm(p);renderAdminBoosting();renderMemberBoosting();
};
})();

/* ===== VÝROBA: náklady várky, zápis výroby, prodej (vlož na ÚPLNÝ KONEC tsc.js) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}

if(!SECTIONS.some(function(x){return x.key==='vyroba';}))SECTIONS.push({key:'vyroba',label:'Výroba extáze'});
LOG_ICONS.vyroba='🧪';LOG_LABELS.vyroba='VÝROBA';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.vyroba='B';

/* ── data ── */
var DEF=[
 ['Peroxid vodíku',40,12,'P'],['Kyselina fosforečná',75,6,'P'],['Propylenglykol',40,12,'P'],
 ['Technický benzín',80,6,'P'],['Genkadon',1300,1,'P'],
 ['Aceton',60,0,'P'],['Bismut',55,0,'P'],['Potravinářský kofein',80,0,'P'],['Toluen',55,0,'P'],
 ['Kerosen',120,0,'P'],['Amanita Genkia',50,0,'P'],
 ['Kapátko',1,0,'D'],['Forma',50,0,'D'],['Pekáč',16,0,'D'],['Lithiová baterie',200,0,'D'],
 ['Semínko (co)',5,0,'D'],['Cukr',50,0,'D'],['Nadrcené listy',1,0,'D']];
function items(){
  var a=DB.get('vy_items');
  if(Array.isArray(a)&&a.some(function(x){return x.name;}))return a.map(function(x){if(!x.cur)x.cur='D';return x;});
  return DEF.map(function(d,i){return {id:'d'+i,name:d[0],price:d[1],qty:d[2],cur:d[3]};});
}
var PER=250;
var BAG=5;
var BAGPRICE_DEF=900;
function bagPrice(){var v=parseFloat(DB.get('vy_bagprice'));return v>0?v:BAGPRICE_DEF;}                            // prodejní cena 1 sáčku ($)
function bags(g){return Math.floor(num(g)/BAG);}
function rate(){return num(DB.get('vy_rate'));}
function unitText(t,g){if(!g)return '—';if(rate()>0)return money(r2(costUsd(t)/g));var x=[];if(t.p)x.push(fmtP(r2(t.p/g)));if(t.d||!t.p)x.push(money(r2(t.d/g)));return x.join(' + ');}
function fmtP(n){return Number(n||0).toLocaleString('cs-CZ')+' ₱';}
function totals(arr){
  var p=0,d=0;
  arr.forEach(function(i){var t=num(i.price)*num(i.qty);if(i.cur==='P')p+=t;else d+=t;});
  return {p:r2(p),d:r2(d)};
}
function costUsd(t){return r2(t.d+(rate()>0?t.p/rate():0));}
function sumText(t){
  var x=[];
  if(t.p)x.push(fmtP(t.p));
  if(t.d||!t.p)x.push(money(t.d));
  return x.join(' + ')+(t.p&&rate()>0?' = '+money(costUsd(t)):'');
}
function batches(){var a=DB.get('vy_batches');return Array.isArray(a)?a:[];}
function sales(){var a=DB.get('vy_sales');return Array.isArray(a)?a:[];}
function canDel(x){var m=getMember();return !!m&&(isAdmin()||x.byId===m.id);}

/* ── styl ── */
if(!$('vyCss')){
  var st=document.createElement('style');st.id='vyCss';
  st.textContent=
    '.vy-wrap{padding:0 0 2rem}'+
    '.vy-in{width:100%;min-width:0;background:transparent;border:0;border-bottom:1px solid var(--brite);color:var(--textb);font-size:.95rem;padding:.35rem .2rem;outline:0;text-align:right;color-scheme:dark}'+
    '.vy-in.t{text-align:left}.vy-in:focus{border-bottom-color:var(--acc)}'+
    '.vy-tbl{width:100%;border-collapse:collapse}'+
    '.vy-tbl th{font-size:.7rem;letter-spacing:.14em;color:var(--acc);text-align:right;padding:.4rem .5rem;border-bottom:1px solid var(--acc-dim)}'+
    '.vy-tbl th:first-child,.vy-tbl td:first-child{text-align:left}'+
    '.vy-tbl td{padding:.15rem .4rem;border-bottom:1px solid var(--border);color:var(--textb);text-align:right;vertical-align:middle}'+
    '.vy-tbl td.vy-tot{font-weight:600;white-space:nowrap}'+
    '.vy-sum td{border-bottom:0;padding-top:.7rem;font-size:1.1rem;color:var(--acc);font-weight:700}'+
    '.vy-ok{color:var(--green)!important}.vy-bad{color:var(--red)!important}'+
    '.vy-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin:.2rem 0 .9rem}'+
    '.vy-stats .inc-sum-card{min-width:0}'+
    '.vy-scroll{overflow-x:auto}'+
    '.vy-paid{width:90px}';
  document.head.appendChild(st);
}

/* ── záložka (menu + obsah) ── */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(!nav||!main||$('mt-vyroba'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('vyroba',this)");
  b.innerHTML='<span class="ni">🧪</span><span class="nl">VÝROBA</span>';
  var af=nav.querySelector('.nb[onclick*="\'clothing\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
  main.insertAdjacentHTML('beforeend','<div id="mt-vyroba" class="mt"><div class="ph"><div class="pt">🧪 // VÝROBA EXTÁZE</div></div><div id="vyRoot" class="vy-wrap"></div></div>');
})();

/* ── sestavení (jednou) ── */
function build(){
  var root=$('vyRoot');root.dataset.built='1';
  root.innerHTML=
  '<div id="vyStats" class="vy-stats" style="margin:1.1rem 1.2rem 0"></div>'+

  '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title">// NÁKLADY NA VÁRKU</div>'+
    '<div class="rx-hint" style="margin:0 0 .6rem">Můžou psát všichni. <b>Cena je za 1 kus</b> (ne celková cena z košíku — ta se dopočítá sama). Název, cenu i počet kusů jde přepsat.</div>'+
    '<div class="vy-scroll"><table class="vy-tbl"><thead><tr><th>ITEM</th><th>MĚNA</th><th>CENA ZA KS</th><th>KS</th><th>CELKOVÁ CENA</th><th></th></tr></thead>'+
    '<tbody id="vyTbody"></tbody><tfoot><tr class="vy-sum"><td colspan="4" style="text-align:right">SPOLU</td><td id="vySum" class="vy-tot">0</td><td></td></tr></tfoot></table></div>'+
    '<div class="fp-ftr" style="margin-top:.8rem"><span class="fl" style="margin:0">KURZ: 1 $ =</span><input type="number" id="vyRate" class="vy-in" min="0" step="any" style="max-width:90px" placeholder="? ₱"/><span class="att-hint" style="margin:0">kolik ₱ je 1 $ — podle toho se vše počítá v dolarech. Prázdné = ₱ zůstanou zvlášť</span></div>'+
    '<div class="fp-ftr" style="margin-top:.8rem"><span class="fl" style="margin:0">PRODEJNÍ CENA 1 SÁČKU: $</span><input type="number" id="vyBagPrice" class="vy-in" min="0" step="any" style="max-width:110px" placeholder="900"/><span class="att-hint" style="margin:0">mění se jen u nových várek, už zapsané si drží cenu z doby zápisu</span></div>'+
    '<div class="fp-ftr" style="margin-top:.8rem"><input type="text" id="vyNewName" class="vy-in t" maxlength="40" placeholder="Název nového itemu…" style="max-width:260px"/>'+
    '<button class="btn-acc small" onclick="vyAddItem()">+ PŘIDAT ITEM</button><button class="btn-ghost small" onclick="vyResetItems()">↺ OBNOVIT VÝCHOZÍ ITEMY A CENY</button></div></div>'+

  '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title">// ZAPSAT VÝROBU (kolik tabletek se udělalo)</div><div class="form-grid">'+
    '<div class="field-group"><label class="fl">VÁREK (1 várka = '+PER+' tbl; přepíše tabletky)</label><div class="iw"><span class="ip">#</span><input type="number" id="vyDoses" value="1" min="0" step="any"/></div></div>'+
    '<div class="field-group"><label class="fl">TABLETEK CELKEM *</label><div class="iw"><span class="ip">ks</span><input type="number" id="vyGrams" min="0" step="1" value="'+PER+'"/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">POZNÁMKA</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="vyBNote" maxlength="120" placeholder="Volitelné…"/></div></div>'+
    '</div><div class="rx-hint" style="margin:0 0 .6rem">Tabulka výše = náklady na JEDNU várku. Zadej počet tabletek — náklady se úměrně přepočítají a spočítá se cena za tabletu i za sáček. Posílá automaticky na aplikaci potvrzením.</div>'+
    '<div id="vyBagPrev" class="att-hint" style="margin-bottom:.6rem"></div>'+
    '<div class="fp-ftr"><button class="btn-acc small" onclick="vyAddBatch()">🧪 ZAPSAT VÁRKU</button><span id="vyBSt" class="smsg"></span></div>'+
    '<div id="vyBatches" class="vy-scroll" style="margin-top:.8rem"></div></div>'+

  '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title">// PRODEJ / PŘEDÁNÍ (odběratelé)</div><div class="form-grid">'+
    '<div class="field-group"><label class="fl">KOMU *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="vyWho" maxlength="60" placeholder="Název Skupiny / Jméno"/></div></div>'+
    '<div class="field-group"><label class="fl">KOLIK DÁNO (tabletek) *</label><div class="iw"><span class="ip">ks</span><input type="number" id="vySGrams" min="0" step="1" placeholder="0"/></div></div>'+
    '<div class="field-group"><label class="fl">OČEKÁVANÁ CENA ZPĚT ($) *</label><div class="iw"><span class="ip">$</span><input type="number" id="vyExp" min="0" step="1" placeholder="0"/></div></div>'+
    '<div class="field-group"><label class="fl">POZNÁMKA</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="vySNote" maxlength="120" placeholder="Volitelné…"/></div></div>'+
    '</div><div class="rx-hint" style="margin:0 0 .6rem">Inforamce ohledně předaní se automaticky posílá na aplikaci potvrzením.</div>'+
    '</div><div class="fp-ftr"><button class="btn-acc small" onclick="vyAddSale()">📦 ZAPSAT PŘEDÁNÍ</button><span id="vySSt" class="smsg"></span></div>'+
    '<div id="vySales" class="vy-scroll" style="margin-top:.8rem"></div></div>';

  var rt=root;
  var G=$('vyGrams'),D=$('vyDoses');
  
  G.addEventListener('input',function(){G.dataset.man='1';});
  function bagPrev(){
    var el=$('vyBagPrev');if(!el)return;
    var g=num(G.value),n=bags(g),rest=g-n*BAG,k=g/PER,T0=totals(items()),T={p:r2(T0.p*k),d:r2(T0.d*k)};if(document.activeElement!==D)D.value=g?r2(k):'';
    el.innerHTML=g?'🛍 <b>'+g+' tabletek = '+n+' sáčků</b> (po '+BAG+' tbl)'+(rest?' · zbyde '+rest+' tbl':'')+'<br>💸 Náklady celkem: <b>'+sumText(T)+'</b><br>📦 Cena za sáček: <b>'+(n?unitText(T,n):'—')+'</b> · za tabletu: <b>'+unitText(T,g)+'</b><br>💰 Prodej: <b>'+money(n*bagPrice())+'</b> ('+n+' × '+money(bagPrice())+') · zisk: <b>'+money(r2(n*bagPrice()-costUsd(T)))+'</b>':'';
  }
  D.addEventListener('input',function(){G.value=Math.round(num(D.value)*PER);});
  rt.addEventListener('input',bagPrev);window.vyBagPrev=bagPrev;bagPrev();
    rt.addEventListener('input',function(e){if(e.target.id==='vyRate'){DB.set('vy_rate',num(e.target.value));recalc();}else if(e.target.id==='vyBagPrice'){DB.set('vy_bagprice',num(e.target.value));if(window.vyBagPrev)window.vyBagPrev();renderLists();}else if(e.target.dataset&&e.target.dataset.vi)recalc();});
  rt.addEventListener('change',function(e){
    var t=e.target,d=t.dataset||{};
    if(t.id==='vyRate'){DB.set('vy_rate',num(t.value));recalc();renderLists();return;}
    if(d.vi){
      var arr=items(),it=arr.filter(function(x){return x.id===d.vi;})[0];if(!it)return;
      it[d.f]=d.f==='name'?(t.value.trim().slice(0,40)||it.name):d.f==='cur'?(t.value==='P'?'P':'D'):num(t.value);
      DB.set('vy_items',arr);recalc();
    }else if(d.vs){
      var s=sales(),x=s.filter(function(y){return y.id===d.vs;})[0];if(!x)return;
      var was=num(x.paid);x.paid=num(t.value);DB.set('vy_sales',s);
      var me=getMember();
      if(x.paid!==was)addLog('vyroba',me.displayName+' u předání pro "'+x.who+'" zapsal přijato '+money(x.paid)+' z '+money(x.expected)+'.',{
        embed:rich(x.paid>=x.expected?C_GREEN:C_YELLOW,'💵 PLATBA ZA PŘEDÁNÍ',null,[['👥 Komu',x.who],['💰 Očekáváno',money(x.expected)],['✅ Přijato',money(x.paid)],['⏳ Chybí',money(Math.max(0,x.expected-x.paid))]],{by:me.displayName})});
      renderLists();
    }
  });
}

/* ── tabulka nákladů ── */
function renderTbl(){
  var arr=items();
  $('vyTbody').innerHTML=arr.map(function(it){
    var t=r2(num(it.price)*num(it.qty));
    return '<tr data-r="'+esc(it.id)+'">'+
      '<td><input class="vy-in t" data-vi="'+esc(it.id)+'" data-f="name" maxlength="40" value="'+esc(it.name)+'"/></td>'+
      '<td><select class="vy-in" data-vi="'+esc(it.id)+'" data-f="cur"><option value="P"'+(it.cur==='P'?' selected':'')+'>₱</option><option value="D"'+(it.cur!=='P'?' selected':'')+'>$</option></select></td>'+
      '<td><input class="vy-in" type="number" min="0" step="any" data-vi="'+esc(it.id)+'" data-f="price" value="'+(num(it.price)||'')+'"/></td>'+
      '<td><input class="vy-in" type="number" min="0" step="1" data-vi="'+esc(it.id)+'" data-f="qty" value="'+(num(it.qty)||'')+'"/></td>'+
      '<td class="vy-tot">'+(it.cur==='P'?fmtP(t):money(t))+'</td>'+
      '<td><button class="btn-micro del" title="Smazat item" onclick="vyDelItem(\''+esc(it.id)+'\')">✕</button></td></tr>';
  }).join('');
  var rt=$('vyRate');if(rt&&document.activeElement!==rt)rt.value=rate()||'';
  var bp=$('vyBagPrice');if(bp&&document.activeElement!==bp)bp.value=bagPrice();
  recalc();
}
function recalc(){
  var p=0,d=0;
  Array.prototype.forEach.call($('vyTbody').querySelectorAll('tr'),function(tr){
    var pr=num(tr.querySelector('[data-f=price]').value),q=num(tr.querySelector('[data-f=qty]').value),
        c=tr.querySelector('[data-f=cur]').value,t=r2(pr*q);
    if(c==='P')p+=t;else d+=t;
    tr.querySelector('.vy-tot').textContent=c==='P'?fmtP(t):money(t);
  });
  p=r2(p);d=r2(d);
  var h='<div>'+fmtP(p)+'</div><div>'+money(d)+'</div>';
  if(p&&rate()>0)h+='<div style="margin-top:.3rem;padding-top:.3rem;border-top:1px solid var(--acc-dim)">= '+money(costUsd({p:p,d:d}))+' celkem v $</div>';
  $('vySum').innerHTML=h;
}
window.vyAddItem=function(){
  var m=getMember();if(!m)return;
  var inp=$('vyNewName'),name=inp.value.trim().replace(/\s+/g,' ');
  if(!name){toast('Zadej název itemu','error');inp.focus();return;}
  var arr=items();
  if(arr.some(function(x){return x.name.toLowerCase()===name.toLowerCase();})){toast('Takový item už v tabulce je','error');return;}
  arr.push({id:uid(),name:name,price:0,qty:0,cur:'P'});DB.set('vy_items',arr);
  addLog('vyroba',m.displayName+' přidal item do tabulky výroby: '+name+'.',{noDiscord:true});
  inp.value='';toast('Item přidán','success');renderTbl();
};
window.vyResetItems=function(){
  var m=getMember();if(!m)return;
  function go(){
    DB.set('vy_items',DEF.map(function(d,i){return {id:'d'+i,name:d[0],price:d[1],qty:d[2],cur:d[3]};}));
    addLog('vyroba',m.displayName+' obnovil výchozí itemy a ceny v tabulce výroby.',{noDiscord:true});
    toast('Výchozí itemy obnoveny','success');renderTbl();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ OBNOVIT VÝCHOZÍ?',text:'Tabulka se vrátí na výchozí itemy a ceny za kus. Vlastní úpravy a přidané itemy se smažou.',ok:'OBNOVIT',danger:true,cancel:'ZRUŠIT'},go);
  else go();
};
window.vyDelItem=function(id){
  var m=getMember(),arr=items(),it=arr.filter(function(x){return x.id===id;})[0];if(!m||!it)return;
  function go(){
    DB.set('vy_items',items().filter(function(x){return x.id!==id;}));
    addLog('vyroba',m.displayName+' smazal item z tabulky výroby: '+it.name+'.',{noDiscord:true});
    toast('Item smazán','info');renderTbl();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ITEM?',text:esc(it.name),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else go();
};

/* ── výroba ── */
window.vyAddBatch=function(){
  var m=getMember();if(!m)return;
  var st=$('vyBSt'),grams=num($('vyGrams').value),doses=Math.floor(num($('vyDoses').value)),note=$('vyBNote').value.trim();
  if(!grams){st.style.color='var(--red)';st.textContent='// ZADEJ POČET TABLETEK';return;}
  var T0=totals(items()),n=r2(grams/PER),T={p:r2(T0.p*n),d:r2(T0.d*n)},cost=costUsd(T),arr=batches();
  var b={id:uid(),date:nowStr(),by:m.displayName,byId:m.id,bagPrice:bagPrice(),doses:n,grams:grams,cost:cost,costP:T.p,costD:T.d,note:note};
  arr.push(b);DB.set('vy_batches',arr);
  addLog('vyroba',m.displayName+' zapsal výrobu: '+grams+' tabletek'+(n>1?' ('+n+' várky)':'')+', náklady '+sumText(T)+'.',{
    embed:rich(C_PINK,'🧪 NOVÁ VÁRKA',note||null,[['💊 Vyrobeno',grams+' tabletek'],['🧪 Várek',String(n)],['💸 Náklady',sumText(T)],['📊 Cena za tabletu',unitText(T,grams)],['🛍 Sáčků',bags(grams)+' (po '+BAG+' tbl)'],['📦 Cena za sáček',bags(grams)?unitText(T,bags(grams)):'—'],['💰 Prodej za sáčky',money(bags(grams)*bagPrice())+' ('+bags(grams)+' × '+money(bagPrice())+')'],['📈 Zisk',money(r2(bags(grams)*bagPrice()-cost))]],{by:m.displayName})});
  $('vyBNote').value='';$('vyDoses').value='1';$('vyGrams').value=PER;delete $('vyGrams').dataset.man;if(window.vyBagPrev)window.vyBagPrev();
  st.style.color='';st.textContent='// ZAPSÁNO';setTimeout(function(){st.textContent='';},2000);
  toast('Várka zapsána ✓','success');renderLists();
};
window.vyDelBatch=function(id){
  var m=getMember(),b=batches().filter(function(x){return x.id===id;})[0];if(!m||!b||!canDel(b))return;
  function go(){DB.set('vy_batches',batches().filter(function(x){return x.id!==id;}));
    addLog('vyroba',m.displayName+' smazal záznam várky ('+b.grams+' tbl, '+b.date+').',{noDiscord:true});toast('Záznam smazán','info');renderLists();}
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT VÁRKU?',text:esc(b.grams+' tbl — '+b.date),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);else go();
};

/* ── prodej / předání ── */
window.vyAddSale=function(){
  var m=getMember();if(!m)return;
  var st=$('vySSt'),who=$('vyWho').value.trim(),grams=num($('vySGrams').value),exp=num($('vyExp').value),note=$('vySNote').value.trim();
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  if(!who){err('// ZADEJ, KOMU');return;}
  if(!grams){err('// ZADEJ GRAMY');return;}
  var arr=sales();
  arr.push({id:uid(),date:nowStr(),by:m.displayName,byId:m.id,who:who,grams:grams,expected:exp,paid:0,note:note});
  DB.set('vy_sales',arr);
  addLog('vyroba',m.displayName+' předal '+grams+' tabletek — '+who+', očekává '+money(exp)+'.',{
    embed:rich(C_ORANGE,'📦 PŘEDÁNO NA PRODEJ',note||null,[['👥 Komu',who],['💊 Množství',grams+' tabletek'],['💰 Očekávaná cena zpět',money(exp)],['💲 Za tabletu',money(r2(exp/grams))]],{by:m.displayName})});
  ['vyWho','vySGrams','vyExp','vySNote'].forEach(function(i){$(i).value='';});
  st.style.color='';st.textContent='// ZAPSÁNO';setTimeout(function(){st.textContent='';},2000);
  toast('Předání zapsáno ✓','success');renderLists();
};
window.vyDelSale=function(id){
  var m=getMember(),s=sales().filter(function(x){return x.id===id;})[0];if(!m||!s||!canDel(s))return;
  function go(){DB.set('vy_sales',sales().filter(function(x){return x.id!==id;}));
    addLog('vyroba',m.displayName+' smazal předání pro "'+s.who+'" ('+s.grams+' tbl).',{noDiscord:true});toast('Záznam smazán','info');renderLists();}
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT PŘEDÁNÍ?',text:esc(s.who+' — '+s.grams+' tbl'),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);else go();
};

/* ── seznamy + souhrn ── */
function card(t,v,cls){return '<div class="inc-sum-card"><div class="inc-sum-title">'+t+'</div><div class="inc-sum-val '+(cls||'acc')+'">'+v+'</div></div>';}
function renderLists(){
  var B=batches(),S=sales();
  var made=B.reduce(function(s,x){return s+num(x.grams);},0),cost=B.reduce(function(s,x){return s+(rate()>0&&x.costP!=null?num(x.costD)+num(x.costP)/rate():num(x.cost));},0),costP=B.reduce(function(s,x){return s+num(x.costP);},0),costD=B.reduce(function(s,x){return s+(x.costD!=null?num(x.costD):num(x.cost));},0);
  var given=S.reduce(function(s,x){return s+num(x.grams);},0),exp=S.reduce(function(s,x){return s+num(x.expected);},0),paid=S.reduce(function(s,x){return s+num(x.paid);},0);
  var stock=made-given,left=Math.max(0,exp-paid);
  $('vyStats').innerHTML=
    card('VYROBENO CELKEM',made+' tbl')+card('SÁČKŮ VYROBENO',bags(made)+' sáč.')+card('VÝNOS PŘI PRODEJI ('+money(bagPrice())+'/sáček)',money(r2(B.reduce(function(s,x){return s+bags(x.grams)*(x.bagPrice||bagPrice());},0))),'green')+card('NÁKLADY CELKEM',money(r2(cost)),'')+
    card('PRŮMĚR / TABLETA',made?money(r2(cost/made)):'—')+
    card('PŘEDÁNO',given+' tbl')+card('SKLADEM (tbl)',stock+' tbl',stock<0?'':'green')+card('SKLADEM (sáčků)',bags(stock)+' sáč.',stock<0?'':'green')+
    card('OČEKÁVÁNO',money(r2(exp)))+card('PŘIJATO',money(r2(paid)),'green')+card('CHYBÍ',money(r2(left)),left?'':'green')+
    card('ZISK (PŘIJATO − NÁKLADY)',money(r2(paid-cost)),paid-cost>=0?'green':'');
  var bh=B.length?'<table class="vy-tbl"><thead><tr><th>DATUM</th><th>KDO</th><th>VÁREK</th><th>TABLETY</th><th>SÁČKY</th><th>NÁKLADY</th><th>/ TABLETA</th><th>/ SÁČEK</th><th>PRODEJ ZA SÁČKY</th><th></th></tr></thead><tbody>'+
    B.slice().reverse().map(function(b){
      return '<tr><td>'+esc(b.date)+(b.note?'<div class="att-hint">'+esc(b.note)+'</div>':'')+'</td><td>'+esc(b.by)+'</td><td>'+(b.doses||'—')+'</td><td class="vy-tot">'+b.grams+' tbl</td><td class="vy-tot">'+bags(b.grams)+' 🛍</td><td>'+money(r2(rate()>0&&b.costP!=null?num(b.costD)+num(b.costP)/rate():b.cost))+''+'</td><td>'+(b.costP?unitText({p:b.costP,d:b.costD||0},b.grams):(b.grams?money(r2(b.cost/b.grams)):'—'))+'</td><td>'+(bags(b.grams)?(b.costP?unitText({p:b.costP,d:b.costD||0},bags(b.grams)):money(r2(b.cost/bags(b.grams)))):'—')+'</td>'+
        '<td class="vy-tot vy-ok">'+money(bags(b.grams)*(b.bagPrice||bagPrice()))+'<div class="att-hint">'+bags(b.grams)+' × '+money(b.bagPrice||bagPrice())+'</div></td>'+
        '<td>'+(canDel(b)?'<button class="btn-micro del" onclick="vyDelBatch(\''+esc(b.id)+'\')">✕</button>':'')+'</td></tr>';
    }).join('')+'</tbody></table>':'<div class="empty-s">// Zatím žádná zapsaná výroba</div>';
  $('vyBatches').innerHTML=bh;
  var sh=S.length?'<table class="vy-tbl"><thead><tr><th>KOMU</th><th>TABLETY</th><th>OČEKÁVÁNO</th><th>PŘIJATO ($)</th><th>STAV</th><th></th></tr></thead><tbody>'+
    S.slice().reverse().map(function(x){
      var done=num(x.paid)>=num(x.expected)&&num(x.expected)>0;
      return '<tr><td>'+esc(x.who)+'<div class="att-hint">'+esc(x.date)+' · '+esc(x.by)+(x.note?' · '+esc(x.note):'')+'</div></td><td>'+x.grams+' tbl<div class="att-hint">'+bags(x.grams)+' sáč.</div></td><td>'+money(x.expected)+'</td>'+
        '<td><input class="vy-in vy-paid" type="number" min="0" step="1" data-vs="'+esc(x.id)+'" value="'+(num(x.paid)||'')+'" placeholder="0"/></td>'+
        '<td class="'+(done?'vy-ok':'vy-bad')+'">'+(done?'✓ ZAPLACENO':'chybí '+money(Math.max(0,num(x.expected)-num(x.paid))))+'</td>'+
        '<td>'+(canDel(x)?'<button class="btn-micro del" onclick="vyDelSale(\''+esc(x.id)+'\')">✕</button>':'')+'</td></tr>';
    }).join('')+'</tbody></table>':'<div class="empty-s">// Zatím žádné předání</div>';
  $('vySales').innerHTML=sh;
}

function render(){
  var m=getMember(),root=$('vyRoot');if(!m||!root)return;
  if(!root.dataset.built){build();renderTbl();}
  else if(!root.querySelector('#vyTbody').contains(document.activeElement))renderTbl();
  var a=document.activeElement;
  if(!(a&&a.dataset&&a.dataset.vs))renderLists();
  if(window.vyBagPrev)window.vyBagPrev();
}

if(typeof M_RENDER!=='undefined')M_RENDER.vyroba=render;
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='vyroba')render();return r;};
})();

/* ===== PRODEJ DROG: každý člen svoje, admin vidí všechny ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}

if(!SECTIONS.some(function(x){return x.key==='drugsale';}))SECTIONS.push({key:'drugsale',label:'Prodej drog — jen vlastní webhook, bez něj se neposílá'});
LOG_ICONS.drugsale='💊';LOG_LABELS.drugsale='PRODEJ DROG';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.prodej='B';

var DEF_DRUGS=['Tráva','Extáze','Metamfetamin'];
var adminF='all';

function all(){var a=DB.get('drugsales');return Array.isArray(a)?a:[];}
function tot(x){return r2(num(x.qty)*num(x.price));}
function sum(arr,f){return arr.reduce(function(s,x){return s+f(x);},0);}

/* ── styl ── */
if(!$('pdCss')){
  var st=document.createElement('style');st.id='pdCss';
  st.textContent=
    '.pd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin:.2rem 1.2rem .9rem}'+
    '.pd-box{margin:0 1.2rem 1rem;overflow-x:auto}'+
    '.pd-tot{font-weight:700;color:var(--acc);white-space:nowrap}'+
    '.pd-row{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;padding:.6rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--acc-dim)}'+
    '.pd-row .pd-d{font-weight:700;color:var(--textb);min-width:110px}'+
    '.pd-row .pd-m{flex:1;min-width:140px;font-size:.8rem;color:var(--text)}'+
    '.pd-row .pd-m small{display:block;color:var(--muted)}'+
    '.pd-flt{margin:0 1.2rem .8rem;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}'+
    '@media(max-width:700px){.pd-stats,.pd-box,.pd-flt{margin-left:.7rem;margin-right:.7rem}}';
  document.head.appendChild(st);
}

/* ── záložka (menu + obsah) ── */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(!nav||!main||$('mt-prodej'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('prodej',this)");
  b.innerHTML='<span class="ni">💊</span><span class="nl">PRODEJ DROG</span>';
  var af=nav.querySelector('.nb[onclick*="\'vyroba\'"]')||nav.querySelector('.nb[onclick*="\'clothing\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
  main.insertAdjacentHTML('beforeend','<div id="mt-prodej" class="mt"><div class="ph"><div class="pt">💊 // PRODEJ DROG</div></div><div id="pdRoot"></div></div>');
})();

/* ── formulář (sestaví se jednou) ── */
function build(){
  var root=$('pdRoot');root.dataset.built='1';
  root.innerHTML=
  '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title">// ZAPSAT PRODEJ</div><div class="form-grid">'+
    '<div class="field-group fg-full"><label class="fl">DROGA * (vyber ze skladu, nebo napiš vlastní)</label><div class="iw"><span class="ip">&gt;_</span>'+
      '<input type="text" id="pd-drug" list="pd-dl" maxlength="50" autocomplete="off" placeholder="Tráva, Extáze, Metamfetamin…"/><datalist id="pd-dl"></datalist></div></div>'+
    '<div class="field-group"><label class="fl">MNOŽSTVÍ (ks / g) *</label><div class="iw"><span class="ip">#</span><input type="number" id="pd-qty" min="0" step="any" placeholder="0"/></div></div>'+
    '<div class="field-group"><label class="fl">CENA ZA KUS ($) *</label><div class="iw"><span class="ip">$</span><input type="number" id="pd-price" min="0" step="any" placeholder="0"/></div></div>'+ 
    '<div class="field-group fg-full"><label class="fl">POZNÁMKA (komu, kde…)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="pd-note" maxlength="120" placeholder="Volitelné…"/></div></div>'+
  '</div><div id="pd-prev" class="att-hint" style="margin-bottom:.6rem"></div>'+
  '<div class="fp-ftr"><button class="btn-acc small" onclick="pdAdd()">💊 ZAPSAT PRODEJ</button><span id="pdSt" class="smsg"></span></div></div>'+
  '<div class="sh">// MOJE PRODEJE</div><div id="pdMine"></div>'+
  '<div id="pdAdmin"></div>';
  function prev(){
    var q=num($('pd-qty').value),p=num($('pd-price').value);
    $('pd-prev').textContent=(q&&p)?'Celkem: '+money(r2(q*p)):'';
  }
  $('pd-qty').addEventListener('input',prev);$('pd-price').addEventListener('input',prev);
  $('pd-drug').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();$('pd-qty').focus();}});
  root.addEventListener('change',function(e){
    if(e.target.id==='pdFilter'){adminF=e.target.value;renderAdmin();}
  });
}
function fillDl(){
  var dl=$('pd-dl');if(!dl)return;
  var names={};
  DEF_DRUGS.forEach(function(n){names[n]=1;});
  (DB.get('warehouse')||[]).forEach(function(i){if(i.cat==='drugs')names[i.name]=1;});
  all().forEach(function(x){if(x.drug)names[x.drug]=1;});
  var h=Object.keys(names).sort(function(a,b){return a.localeCompare(b,'cs');}).map(function(n){return '<option value="'+esc(n)+'"></option>';}).join('');
  if(dl.dataset.h!==h){dl.dataset.h=h;dl.innerHTML=h;}
}

/* ── zápis / mazání ── */
window.pdAdd=function(){
  var m=getMember();if(!m)return;
  var st=$('pdSt');
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var drug=$('pd-drug').value.trim().replace(/\s+/g,' '),qty=num($('pd-qty').value),price=num($('pd-price').value),note=$('pd-note').value.trim();
  if(!drug){err('// ZADEJ DROGU');return;}
  if(!qty){err('// ZADEJ MNOŽSTVÍ');return;}
  if(!price){err('// ZADEJ CENU ZA KUS');return;}
  var arr=all(),rec={id:uid(),memberId:m.id,memberName:m.displayName,drug:drug,qty:qty,price:price,note:note,date:nowStr(),ts:Date.now(),weekKey:getWeekKey()};
  arr.push(rec);
  if(arr.length>5000)arr=arr.slice(-5000);
  DB.set('drugsales',arr);
  addLog('drugsale',m.displayName+' prodal '+qty+'× '+drug+' po '+money(price)+' (celkem '+money(tot(rec))+').',{
    private:true,
    embed:rich(C_GREEN,'💊 PRODEJ DROG',note||null,[['👤 Člen',m.displayName],['🌿 Droga',drug],['📦 Množství',String(qty)],['💲 Za kus',money(price)],['💰 Celkem',money(tot(rec))]],{by:m.displayName})});
  ['pd-drug','pd-qty','pd-price','pd-note'].forEach(function(i){$(i).value='';});
  $('pd-prev').textContent='';
  st.style.color='';st.textContent='// ZAPSÁNO';setTimeout(function(){st.textContent='';},2000);
  toast('Prodej zapsán ✓','success');render();
};
window.pdDel=function(id){
  var m=getMember(),x=all().filter(function(y){return y.id===id;})[0];
  if(!m||!x||!(isAdmin()||x.memberId===m.id))return;
  function go(){
    DB.set('drugsales',all().filter(function(y){return y.id!==id;}));
    addLog('drugsale',m.displayName+' smazal záznam prodeje ('+x.memberName+': '+x.qty+'× '+x.drug+').',{noDiscord:true});
    toast('Záznam smazán','info');render();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ZÁZNAM?',text:esc(x.qty+'× '+x.drug+' — '+x.date),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else go();
};

/* ── vykreslování ── */
function card(t,v,cls){return '<div class="inc-sum-card"><div class="inc-sum-title">'+t+'</div><div class="inc-sum-val '+(cls||'acc')+'">'+v+'</div></div>';}
function byDrug(arr){
  var o={};
  arr.forEach(function(x){var k=x.drug;o[k]=o[k]||{n:0,q:0,s:0};o[k].n++;o[k].q+=num(x.qty);o[k].s+=tot(x);});
  return Object.keys(o).map(function(k){return {d:k,n:o[k].n,q:r2(o[k].q),s:r2(o[k].s)};}).sort(function(a,b){return b.s-a.s;});
}
function statsHtml(arr){
  var wk=getWeekKey(),week=arr.filter(function(x){return x.weekKey===wk;});
  return '<div class="pd-stats">'+
    card('TRŽBA CELKEM',money(r2(sum(arr,tot))))+
    card('TENTO TÝDEN',money(r2(sum(week,tot))),'green')+
    card('PRODEJŮ',String(arr.length))+
    card('KUSŮ CELKEM',String(r2(sum(arr,function(x){return num(x.qty);}))))+'</div>';
}
function drugTable(arr){
  var d=byDrug(arr);
  if(!d.length)return '';
  return '<div class="pd-box"><table class="mx"><thead><tr><th>DROGA</th><th>PRODEJŮ</th><th>KUSŮ</th><th>TRŽBA</th></tr></thead><tbody>'+
    d.map(function(r){return '<tr><td>'+esc(r.d)+'</td><td>'+r.n+'</td><td>'+r.q+'</td><td class="pd-tot">'+money(r.s)+'</td></tr>';}).join('')+'</tbody></table></div>';
}
function rows(arr,showWho){
  var m=getMember();
  if(!arr.length)return '<div class="empty-s">// Zatím žádné prodeje</div>';
  return '<div style="margin:0 1.2rem 1rem">'+arr.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,200).map(function(x){
    var del=m&&(isAdmin()||x.memberId===m.id);
    return '<div class="pd-row"><span class="pd-d">'+esc(x.drug)+'</span>'+
      '<span class="pd-m">'+x.qty+' × '+money(x.price)+(showWho?' · <b>'+esc(x.memberName)+'</b>':'')+'<small>'+esc(x.date)+(x.note?' · '+esc(x.note):'')+'</small></span>'+
      '<span class="pd-tot">'+money(tot(x))+'</span>'+
      (del?'<button class="btn-micro del" onclick="pdDel(\''+esc(x.id)+'\')">✕</button>':'')+'</div>';
  }).join('')+'</div>';
}
function renderMine(){
  var m=getMember();if(!m)return;
  var mine=all().filter(function(x){return x.memberId===m.id;});
  $('pdMine').innerHTML=statsHtml(mine)+drugTable(mine)+rows(mine,false);
}
function renderAdmin(){
  var host=$('pdAdmin'),m=getMember();if(!host||!m)return;
  if(!isAdmin()){host.innerHTML='';host.dataset.h='';return;}
  var A=all(),mem={};
  A.forEach(function(x){var k=x.memberId;mem[k]=mem[k]||{name:x.memberName,n:0,q:0,s:0};mem[k].name=x.memberName;mem[k].n++;mem[k].q+=num(x.qty);mem[k].s+=tot(x);});
  (DB.get('members')||[]).forEach(function(x){if(mem[x.id])mem[x.id].name=x.displayName;});
  var ids=Object.keys(mem).sort(function(a,b){return mem[b].s-mem[a].s;});
  if(adminF!=='all'&&!mem[adminF])adminF='all';
  var sel='<select id="pdFilter" class="st-range"><option value="all">Všichni členové</option>'+
    ids.map(function(id){return '<option value="'+esc(id)+'"'+(adminF===id?' selected':'')+'>'+esc(mem[id].name)+'</option>';}).join('')+'</select>';
  var list=adminF==='all'?A:A.filter(function(x){return x.memberId===adminF;});
  host.innerHTML='<div class="sh">// 🛡 PRODEJE VŠECH ČLENŮ (jen vedení)</div>'+
    statsHtml(A)+
    '<div class="pd-box"><table class="mx"><thead><tr><th>ČLEN</th><th>PRODEJŮ</th><th>KUSŮ</th><th>TRŽBA</th></tr></thead><tbody>'+
      (ids.length?ids.map(function(id){var r=mem[id];return '<tr><td><span class="prof-link" data-prof="'+esc(id)+'">'+esc(r.name)+'</span></td><td>'+r.n+'</td><td>'+r2(r.q)+'</td><td class="pd-tot">'+money(r2(r.s))+'</td></tr>';}).join(''):'<tr><td colspan="4" class="na">—</td></tr>')+
    '</tbody></table></div>'+
    '<div class="sh">// SOUHRN PODLE DROGY'+(adminF==='all'?'':' — '+esc(mem[adminF].name))+'</div>'+drugTable(list)+
    '<div class="pd-flt"><span class="fl" style="margin:0">ZOBRAZIT ZÁZNAMY:</span>'+sel+'</div>'+rows(list,true);
}
function render(){
  var m=getMember(),root=$('pdRoot');if(!m||!root)return;
  if(!root.dataset.built)build();
  fillDl();
  renderMine();
  var f=$('pdFilter');
  if(!(f&&document.activeElement===f))renderAdmin();
}

if(typeof M_RENDER!=='undefined')M_RENDER.prodej=render;
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='prodej')render();return r;};
})();

/* ===== PRODEJ DROG: záložka v Administraci + tržba po týdnech ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function all(){var a=DB.get('drugsales');return Array.isArray(a)?a:[];}
function tot(x){return r2(num(x.qty)*num(x.price));}
function sum(a,f){return a.reduce(function(s,x){return s+f(x);},0);}
function card(t,v,c){return '<div class="inc-sum-card"><div class="inc-sum-title">'+t+'</div><div class="inc-sum-val '+(c||'acc')+'">'+v+'</div></div>';}

if(!$('pdaCss')){
  var st=document.createElement('style');st.id='pdaCss';
  st.textContent='.pda-wrap{padding:0 0 2rem}.pda-box{margin:0 1.2rem 1rem;overflow-x:auto}'+
    '.pda-flt{margin:0 1.2rem .8rem;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}'+
    '.pda-g{margin:0 1.2rem 1rem}.pda-t{font-weight:700;color:var(--acc);white-space:nowrap}'+
    '@media(max-width:700px){.pda-box,.pda-flt,.pda-g{margin-left:.7rem;margin-right:.7rem}}';
  document.head.appendChild(st);
}

/* ── záložka v Administraci ── */
(function inject(){
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(!an||!am||$('at-drugsales'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"aTab('drugsales',this)");
  b.innerHTML='<span class="ni">💊</span><span class="nl">PRODEJ DROG</span>';
  var af=an.querySelector('.nb[onclick*="\'boosting\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else an.appendChild(b);
  am.insertAdjacentHTML('beforeend','<div id="at-drugsales" class="at"><div class="ph"><div class="pt">💊 // PRODEJ DROG — VŠICHNI ČLENOVÉ</div></div><div id="pdaRoot" class="pda-wrap"></div></div>');
})();
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.drugsales='B';

/* ── tržba po týdnech (graf + tabulka) ── */
function weeksBox(arr,title){
  var ws=lastWeeks(8),by={};
  arr.forEach(function(x){var k=x.weekKey;if(!k)return;by[k]=by[k]||{n:0,q:0,s:0,d:{}};
    by[k].n++;by[k].q+=num(x.qty);by[k].s+=tot(x);by[k].d[x.drug]=(by[k].d[x.drug]||0)+tot(x);});
  var cols=ws.map(function(w){var v=(by[w.k]||{s:0}).s;return {l:w.l,a:r2(v),b:0,t:stK(r2(v))};});
  var rows=ws.slice().reverse().map(function(w){
    var v=by[w.k];
    var top=v?Object.keys(v.d).sort(function(a,b){return v.d[b]-v.d[a];}).slice(0,3).map(function(k){return esc(k)+' '+money(r2(v.d[k]));}).join(', '):'—';
    return '<tr><td>'+esc(w.k)+'</td><td>'+(v?v.n:0)+'</td><td>'+(v?r2(v.q):0)+'</td><td class="pda-t">'+money(v?r2(v.s):0)+'</td><td style="text-align:left">'+top+'</td></tr>';
  }).join('');
  return '<div class="st-grid pda-g"><div class="st-box"><div class="st-bt-title">'+title+'</div>'+stCols(cols,'#c49a14','#c49a14')+'</div></div>'+
    '<div class="pda-box"><table class="mx"><thead><tr><th>TÝDEN</th><th>PRODEJŮ</th><th>KUSŮ</th><th>TRŽBA</th><th style="text-align:left">NEJVÍC SE PRODALO</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}

/* ── členská záložka: tržba po týdnech jen z vlastních prodejů ── */
function paintMember(){
  var root=$('pdRoot'),m=getMember();
  if(!root||!m||!root.dataset.built)return;
  var h=$('pdWeeksM');
  if(!h){h=document.createElement('div');h.id='pdWeeksM';var mine=$('pdMine');mine.parentNode.insertBefore(h,mine);}
  var mine=all().filter(function(x){return x.memberId===m.id;});
  var out='<div class="sh">// MOJE TRŽBA PO TÝDNECH</div>'+weeksBox(mine,'// MOJE TRŽBA PO TÝDNECH');
  if(h.dataset.h!==out){h.dataset.h=out;h.innerHTML=out;}
}

/* ── admin záložka ── */
var fMem='all',fWeek='all';
function paintAdmin(){
  var root=$('pdaRoot'),m=getMember();
  if(!root||!m||!isAdmin()||!$('at-drugsales').classList.contains('active'))return;
  if(root.contains(document.activeElement)&&document.activeElement.tagName==='SELECT')return;
  var A=all(),mem={};
  A.forEach(function(x){var k=x.memberId;mem[k]=mem[k]||{name:x.memberName,n:0,q:0,s:0};mem[k].n++;mem[k].q+=num(x.qty);mem[k].s+=tot(x);});
  (DB.get('members')||[]).forEach(function(x){if(mem[x.id])mem[x.id].name=x.displayName;});
  var ids=Object.keys(mem).sort(function(a,b){return mem[b].s-mem[a].s;});
  if(fMem!=='all'&&!mem[fMem])fMem='all';
  var wk=getWeekKey(),week=A.filter(function(x){return x.weekKey===wk;});
  var stats='<div class="dash st-kpi" style="margin-top:1rem">'+
    dashCard('💰','TRŽBA CELKEM',money(r2(sum(A,tot))),A.length+' prodejů','')+
    dashCard('📅','TENTO TÝDEN',money(r2(sum(week,tot))),week.length+' prodejů','ok')+
    dashCard('📦','KUSŮ CELKEM',String(r2(sum(A,function(x){return num(x.qty);}))),'','')+
    dashCard('👥','PRODÁVAJÍCÍ',String(ids.length),'členů s prodejem','')+'</div>';
  /* matice člen × posledních 6 týdnů */
  var ws=lastWeeks(8).slice(-6),mx={};
  A.forEach(function(x){mx[x.memberId]=mx[x.memberId]||{};mx[x.memberId][x.weekKey]=(mx[x.memberId][x.weekKey]||0)+tot(x);});
  var matrix='<div class="pda-box"><table class="mx"><thead><tr><th>ČLEN</th>'+ws.map(function(w){return '<th>'+w.l+'</th>';}).join('')+'<th>CELKEM</th></tr></thead><tbody>'+
    (ids.length?ids.map(function(id){
      return '<tr><td><span class="prof-link" data-prof="'+esc(id)+'">'+esc(mem[id].name)+'</span></td>'+
        ws.map(function(w){var v=(mx[id]||{})[w.k];return v?'<td class="ok">'+money(r2(v))+'</td>':'<td class="na">–</td>';}).join('')+
        '<td class="pda-t">'+money(r2(mem[id].s))+'</td></tr>';}).join(''):'<tr><td colspan="8" class="na">—</td></tr>')+'</tbody></table></div>';
  /* filtr + záznamy */
  var weeksAll=[];A.forEach(function(x){if(x.weekKey&&weeksAll.indexOf(x.weekKey)===-1)weeksAll.push(x.weekKey);});
  weeksAll.sort().reverse();
  if(fWeek!=='all'&&weeksAll.indexOf(fWeek)===-1)fWeek='all';
  var flt='<div class="pda-flt"><span class="fl" style="margin:0">ZÁZNAMY:</span>'+
    '<select id="pdaM" class="st-range"><option value="all">Všichni členové</option>'+ids.map(function(id){return '<option value="'+esc(id)+'"'+(fMem===id?' selected':'')+'>'+esc(mem[id].name)+'</option>';}).join('')+'</select>'+
    '<select id="pdaW" class="st-range"><option value="all">Všechny týdny</option>'+weeksAll.map(function(k){return '<option value="'+esc(k)+'"'+(fWeek===k?' selected':'')+'>'+esc(k)+'</option>';}).join('')+'</select></div>';
  var list=A.filter(function(x){return (fMem==='all'||x.memberId===fMem)&&(fWeek==='all'||x.weekKey===fWeek);})
    .sort(function(a,b){return (b.ts||0)-(a.ts||0);});
  var rows=list.length?'<div style="margin:0 1.2rem 1rem">'+list.slice(0,200).map(function(x){
    return '<div class="pd-row"><span class="pd-d">'+esc(x.drug)+'</span><span class="pd-m">'+x.qty+' × '+money(x.price)+' · <b>'+esc(x.memberName)+'</b><small>'+esc(x.date)+(x.note?' · '+esc(x.note):'')+'</small></span>'+
      '<span class="pd-tot">'+money(tot(x))+'</span><button class="btn-micro del" onclick="pdDel(\''+esc(x.id)+'\')">✕</button></div>';}).join('')+'</div>'
    :'<div class="empty-s">// Žádné záznamy</div>';
  var out=stats+'<div class="sh">// TRŽBA PO TÝDNECH — CELÁ FRAKCE</div>'+weeksBox(A,'// TRŽBA FRAKCE PO TÝDNECH')+
    '<div class="sh">// ČLENOVÉ × TÝDNY</div>'+matrix+'<div class="sh">// ZÁZNAMY</div>'+flt+rows;
  if(root.dataset.h!==out){root.dataset.h=out;root.innerHTML=out;}
}
document.addEventListener('change',function(e){
  if(e.target.id==='pdaM'){fMem=e.target.value;$('pdaRoot').dataset.h='';paintAdmin();}
  else if(e.target.id==='pdaW'){fWeek=e.target.value;$('pdaRoot').dataset.h='';paintAdmin();}
});

if(typeof A_RENDER!=='undefined')A_RENDER.drugsales=paintAdmin;
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='drugsales')paintAdmin();return r;};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='prodej')setTimeout(paintMember,0);return r;};
/* po zápisu/smazání se vše překreslí samo */
setInterval(function(){if(document.hidden||!getMember())return;try{paintMember();paintAdmin();}catch(e){console.error(e);}},1000);
})();

/* ===== PRODEJ DROG: celková získaná částka + podíl frakce (nastavuje Mastermind) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function all(){var a=DB.get('drugsales');return Array.isArray(a)?a:[];}
function isBoss(){var m=getMember();return !!m&&m.position==='Mastermind';}
function cfg(){
  var c=DB.get('drugcfg')||{},v=parseFloat(c.fac);
  return {fac:isNaN(v)?0:Math.min(100,Math.max(0,v)),by:c.by||'',date:c.date||''};
}
/* částka záznamu a její rozdělení (staré záznamy bez podílu = celé členovi) */
function totalOf(x){return typeof x.total==='number'?x.total:r2(num(x.qty)*num(x.price));}
function split(x){
  if(x.fac!=null)return {fac:num(x.fac),mine:num(x.mine)};
  return {fac:0,mine:totalOf(x)};
}
function sumSplit(arr){
  var f=0,mi=0,t=0;
  arr.forEach(function(x){var s=split(x);f+=s.fac;mi+=s.mine;t+=totalOf(x);});
  return {total:r2(t),fac:r2(f),mine:r2(mi)};
}
function card(t,v,c){return '<div class="inc-sum-card"><div class="inc-sum-title">'+t+'</div><div class="inc-sum-val '+(c||'acc')+'">'+v+'</div></div>';}

/* ── 1) pole „Celková částka“ ve formuláři člena ── */
function injectField(){
  var price=$('pd-price');if(!price||$('pd-total'))return;
  var fg=price.closest('.field-group');if(!fg)return;
  var g=document.createElement('div');g.className='field-group fg-full';
  g.innerHTML='<label class="fl">CELKEM ZÍSKÁNO ($) — když vyplníš, cena za kus se dopočítá sama</label>'+
    '<div class="iw"><span class="ip">$</span><input type="number" id="pd-total" min="0" step="any" placeholder="kolik jsi za prodej dostal"/></div>';
  fg.after(g);
  function prev(){
    var q=num($('pd-qty').value),tv=num($('pd-total').value),p=num($('pd-price').value);
    var t=tv>0?tv:r2(q*p),el=$('pd-prev');if(!el)return;
    if(!t){el.textContent='';return;}
    var c=cfg(),f=r2(t*c.fac/100);
    el.textContent='Celkem: '+money(t)+' · frakce '+c.fac+' % = '+money(f)+' · zbyde tobě '+money(r2(t-f));
  }
  ['pd-total','pd-qty','pd-price'].forEach(function(i){$(i).addEventListener('input',prev);});
}

/* ── 2) zápis prodeje: uloží celkovou částku a rozdělení ── */
var _add=window.pdAdd;
if(typeof _add==='function')window.pdAdd=function(){
  var m=getMember();if(!m)return;
  injectField();
  var T=$('pd-total'),tv=T?num(T.value):0,q=num($('pd-qty').value);
  if(tv>0&&q)$('pd-price').value=String(tv/q);
  var total=tv>0?tv:r2(q*num($('pd-price').value));
  var c=cfg(),fac=r2(total*c.fac/100),mine=r2(total-fac);
  var n0=all().length,orig=window.addLog,r;
  window.addLog=function(type,text,opts){
    if(type==='drugsale'&&opts&&opts.embed&&total>0){
      opts.embed.fields=(opts.embed.fields||[]).concat([
        {name:'🏛 Frakce ('+c.fac+' %)',value:money(fac),inline:true},
        {name:'🧑 Člen dostane',value:money(mine),inline:true}]);
    }
    return orig.call(this,type,text,opts);
  };
  try{r=_add.apply(this,arguments);}finally{window.addLog=orig;}
  var arr=all();
  if(arr.length>n0){
    var rec=arr[arr.length-1];
    rec.total=total;rec.facPct=c.fac;rec.fac=fac;rec.mine=mine;
    DB.set('drugsales',arr);
    if(T)T.value='';
    render2();
  }
  return r;
};

/* ── 3) členská záložka: kolik jde frakci a kolik zbyde mně ── */
function paintMember(){
  var m=getMember(),mine=$('pdMine');if(!m||!mine)return;
  injectField();
  var h=$('pdShareM');
  if(!h){h=document.createElement('div');h.id='pdShareM';mine.parentNode.insertBefore(h,mine);}
  var s=sumSplit(all().filter(function(x){return x.memberId===m.id;})),c=cfg();
  var out='<div class="pd-stats">'+card('ZÍSKÁNO CELKEM',money(s.total))+card('FRAKCI PŘIPADLO',money(s.fac),'')+card('ZBYDE MNĚ',money(s.mine),'green')+'</div>'+
    '<div class="att-hint" style="margin:-.4rem 1.2rem .8rem">Aktuální podíl frakce: <b>'+c.fac+' %</b>'+(c.by?' (nastavil '+esc(c.by)+(c.date?', '+esc(c.date):'')+')':'')+'. U každého prodeje se uloží podíl platný v den zápisu.</div>';
  if(h.dataset.h!==out){h.dataset.h=out;h.innerHTML=out;}
}
function render2(){try{paintMember();paintAdmin();}catch(e){console.error(e);}}

/* ── 4) Administrace: nastavení podílu (jen Mastermind) + přehled ── */
function buildPanel(){
  var tab=$('at-drugsales'),root=$('pdaRoot');
  if(!tab||!root||$('pdCfgPanel'))return;
  var p=document.createElement('div');p.id='pdCfgPanel';p.className='form-panel';p.style.margin='1.1rem 1.2rem';
  p.innerHTML='<div class="fp-title">// PODÍL FRAKCE Z PRODEJE DROG</div>'+
    '<div class="form-grid"><div class="field-group"><label class="fl">PODÍL FRAKCE (%)</label>'+
    '<div class="iw"><span class="ip">%</span><input type="number" id="pdc-fac" min="0" max="100" step="1"/></div></div></div>'+
    '<div id="pdc-info" class="att-hint" style="margin-bottom:.6rem"></div>'+
    '<div class="fp-ftr"><button class="btn-acc small" id="pdc-save">ULOŽIT PODÍL</button><span id="pdc-st" class="smsg"></span></div>'+
    '<div id="pdShareA" style="margin-top:1rem"></div>';
  root.parentNode.insertBefore(p,root);
  $('pdc-save').onclick=function(){
    var me=getMember(),st=$('pdc-st');
    if(!isBoss()){toast('Podíl frakce smí nastavit jen Mastermind','error');return;}
    var v=Math.min(100,Math.max(0,parseFloat($('pdc-fac').value)||0));
    DB.set('drugcfg',{fac:v,by:me.displayName,date:nowStr()});
    addLog('drugsale','Mastermind '+me.displayName+' nastavil podíl frakce z prodeje drog na '+v+' %.',{noDiscord:true});
    $('pdc-fac').value=v;
    st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);
    toast('Podíl frakce nastaven na '+v+' %','success');render2();
  };
}
function paintAdmin(){
  var tab=$('at-drugsales');if(!tab||!getMember()||!isAdmin())return;
  buildPanel();
  var inp=$('pdc-fac');if(!inp)return;
  var c=cfg(),boss=isBoss();
  inp.disabled=!boss;$('pdc-save').style.display=boss?'':'none';
  if(document.activeElement!==inp)inp.value=c.fac;
  $('pdc-info').textContent=boss
    ?'Jako Mastermind určuješ, kolik % z každého prodeje připadne frakci. Zbytek zůstává prodávajícímu členovi. Změna platí jen pro nové prodeje.'
    :'Podíl frakce nastavuje Mastermind — nyní '+c.fac+' %'+(c.by?' (nastavil '+c.by+')':'')+'. Zbytek zůstává prodávajícímu.';
  var A=all(),mem={};
  A.forEach(function(x){
    var k=x.memberId,s=split(x);
    mem[k]=mem[k]||{name:x.memberName,t:0,f:0,m:0};
    mem[k].name=x.memberName;mem[k].t+=totalOf(x);mem[k].f+=s.fac;mem[k].m+=s.mine;
  });
  (DB.get('members')||[]).forEach(function(x){if(mem[x.id])mem[x.id].name=x.displayName;});
  var ids=Object.keys(mem).sort(function(a,b){return mem[b].t-mem[a].t;}),S=sumSplit(A);
  var out='<div class="pd-stats" style="margin:0 0 .8rem">'+card('ZÍSKÁNO CELKEM',money(S.total))+card('FRAKCI PŘIPADLO',money(S.fac),'green')+card('ČLENŮM ZBYLO',money(S.mine),'')+'</div>'+
    '<div class="pda-box" style="margin:0"><table class="mx"><thead><tr><th>ČLEN</th><th>ZÍSKAL</th><th>FRAKCI</th><th>ZBYDE ČLENOVI</th></tr></thead><tbody>'+
    (ids.length?ids.map(function(id){var r=mem[id];
      return '<tr><td>'+esc(r.name)+'</td><td>'+money(r2(r.t))+'</td><td class="ok">'+money(r2(r.f))+'</td><td class="pda-t">'+money(r2(r.m))+'</td></tr>';}).join(''):'<tr><td colspan="4" class="na">—</td></tr>')+
    '</tbody></table></div>';
  var h=$('pdShareA');if(h&&h.dataset.h!==out){h.dataset.h=out;h.innerHTML=out;}
}

var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='drugsales')setTimeout(paintAdmin,0);return r;};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='prodej')setTimeout(render2,0);return r;};
setInterval(function(){if(!document.hidden&&getMember())render2();},1000);
})();

/* ===== PRODEJ DROG: bez ceny za kus, povinné „Celkem získáno“ ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}

/* skryje pole „Cena za kus“ a upraví popisek „Celkem získáno“ */
function tidy(){
  var p=$('pd-price');
  if(p){var fg=p.closest('.field-group');if(fg)fg.style.display='none';}
  var t=$('pd-total');
  if(t&&!t.dataset.req){
    t.dataset.req='1';
    t.placeholder='kolik jsi za prodej celkem dostal';
    var l=t.closest('.field-group').querySelector('.fl');
    if(l)l.textContent='CELKEM ZÍSKÁNO ($) *';
  }
  /* v seznamu prodejů už nezobrazovat „ks × cena“, jen množství */
  document.querySelectorAll('.pd-row .pd-m').forEach(function(m){
    var n=m.firstChild;
    if(n&&n.nodeType===3&&/ × \$/.test(n.nodeValue))
      n.nodeValue=n.nodeValue.replace(/^(\S+) × \$[\d\s\u00a0.,]+/,'$1 ks');
  });
}

var _add=window.pdAdd;
if(typeof _add==='function')window.pdAdd=function(){
  var T=$('pd-total'),st=$('pdSt');
  if(T&&!num(T.value)){
    if(st){st.style.color='var(--red)';st.textContent='// ZADEJ, KOLIK JSI CELKEM ZÍSKAL';}
    T.focus();return;
  }
  var orig=window.addLog,r;
  window.addLog=function(type,text,opts){
    if(type==='drugsale'){
      text=String(text).replace(/ po \$[^(]+\(celkem /,' (celkem ');
      if(opts&&opts.embed&&opts.embed.fields)
        opts.embed.fields=opts.embed.fields.filter(function(f){return f.name!=='💲 Za kus';});
    }
    return orig.call(this,type,text,opts);
  };
  try{r=_add.apply(this,arguments);}finally{window.addLog=orig;}
  return r;
};

setInterval(function(){if(!document.hidden)try{tidy();}catch(e){}},500);
})();

/* ===== NÁBOR: jen pro členy s ADMIN přístupem ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function safeUrl(u){u=String(u||'').trim();return /^https?:\/\/[^\s"'<>]+$/i.test(u)?u:'';}
function cfg(){
  var c=DB.get('recruit')||{};
  return {url:safeUrl(c.url),title:String(c.title||'Nábor do frakce'),text:String(c.text||''),by:c.by||'',date:c.date||''};
}
function copyTxt(txt,msg){
  function ok(){toast(msg,'success');}
  function fb(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}t.remove();}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
}

if(!$('recCss')){
  var st=document.createElement('style');st.id='recCss';
  st.textContent=
    '.rec-hero{margin:1.2rem;padding:1.8rem 1.5rem;text-align:center;background:linear-gradient(180deg,color-mix(in srgb,var(--acc) 7%,var(--card)),var(--card));border:1px solid var(--acc-dim);border-top:2px solid var(--acc)}'+
    '.rec-ic{font-size:2.6rem;line-height:1}'+
    '.rec-t{margin:.5rem 0;font:700 1.8rem var(--lux-serif,"Cormorant Garamond",serif);color:var(--textb)}'+
    '.rec-d{max-width:560px;margin:.6rem auto 1rem;font-size:1rem;line-height:1.6;color:var(--textb);white-space:pre-wrap}'+
    '.rec-url{font:.65rem "Share Tech Mono",monospace;color:var(--text);letter-spacing:.06em;word-break:break-all;margin:.6rem 0}'+
    '.rec-btns{display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap}'+
    '.rec-btns a{text-decoration:none}'+
    '@media(max-width:700px){.rec-hero{margin:.7rem}}';
  document.head.appendChild(st);
}

/* záložka v Administraci */
(function inject(){
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(!an||!am||$('at-nabor'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"aTab('nabor',this)");
  b.innerHTML='<span class="ni">🤝</span><span class="nl">NÁBOR</span>';
  var af=an.querySelector('.nb[onclick*="\'roster\'"]')||an.querySelector('.nb[onclick*="\'members\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else an.appendChild(b);
  am.insertAdjacentHTML('beforeend','<div id="at-nabor" class="at"><div class="ph"><div class="pt">🤝 // NÁBOR</div></div><div id="recRoot"></div></div>');
})();
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.nabor='E';

function build(){
  var root=$('recRoot');root.dataset.built='1';
  root.innerHTML=
    '<div id="recView"></div>'+
    '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title">// NASTAVENÍ NÁBORU</div><div class="form-grid">'+
      '<div class="field-group fg-full"><label class="fl">ODKAZ NA NÁBOR (https://…)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rec-url" placeholder="https://…"/></div></div>'+
      '<div class="field-group fg-full"><label class="fl">NÁZEV</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rec-title" maxlength="60" placeholder="Nábor do frakce"/></div></div>'+
      '<div class="field-group fg-full"><label class="fl">POPIS / POKYNY PRO VEDENÍ</label><textarea id="rec-text" class="adm-ta" maxlength="1500" style="min-height:100px" placeholder="Co se hledá, podmínky, na co si dát pozor…"></textarea></div>'+
    '</div><div class="fp-ftr"><button class="btn-acc small" id="recSave">ULOŽIT</button><span id="recSt" class="smsg"></span></div></div>';
  $('recSave').onclick=save;
  $('recView').addEventListener('click',function(e){
    var b=e.target.closest('[data-rec]');if(!b)return;
    if(b.getAttribute('data-rec')==='copy'){var u=cfg().url;if(u)copyTxt(u,'Odkaz zkopírován ✓');}
  });
}

function save(){
  var m=getMember(),st=$('recSt');
  if(!m||!isAdmin()){toast('Nábor smí upravovat jen člen s admin přístupem','error');return;}
  var raw=$('rec-url').value.trim(),url=safeUrl(raw);
  if(raw&&!url){st.style.color='var(--red)';st.textContent='// ODKAZ MUSÍ ZAČÍNAT https://';return;}
  DB.set('recruit',{url:url,title:($('rec-title').value.trim()||'Nábor do frakce').slice(0,60),text:$('rec-text').value.trim().slice(0,1500),by:m.displayName,date:nowStr()});
  addLog('sys',m.displayName+' upravil nastavení náboru.',{noDiscord:true});
  st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);
  toast('Nábor uložen','success');render();
}

function render(){
  var m=getMember(),root=$('recRoot');if(!m||!root)return;
  if(!isAdmin()){root.innerHTML='';root.dataset.built='';return;}   /* jistota: bez admina nic */
  if(!root.dataset.built)build();
  var c=cfg();
  var h='<div class="rec-hero"><div class="rec-ic">🤝</div><div class="rec-t">'+esc(c.title)+'</div>'+
    (c.text?'<div class="rec-d">'+esc(c.text).replace(/<br>/g,'\n')+'</div>':'')+
    (c.url?'<div class="rec-btns"><a class="btn-acc" href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">OTEVŘÍT NÁBOR ↗</a>'+
           '<button class="btn-ghost" data-rec="copy">📋 KOPÍROVAT ODKAZ</button></div><div class="rec-url">'+esc(c.url)+'</div>'
          :'<div class="rec-url">// Odkaz zatím není nastaven — vlož ho v nastavení níže.</div>')+
    (c.by?'<div class="rec-url" style="opacity:.7">// naposledy upravil '+esc(c.by)+(c.date?' — '+esc(c.date):'')+'</div>':'')+'</div>';
  var v=$('recView');if(v.dataset.h!==h){v.dataset.h=h;v.innerHTML=h;}
  if(!$('recRoot').contains(document.activeElement)){
    $('rec-url').value=c.url;$('rec-title').value=c.title;$('rec-text').value=c.text;
  }
}

if(typeof A_RENDER!=='undefined')A_RENDER.nabor=render;
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='nabor')render();return r;};
})();

(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function fmt(cur,n){return cur==='P'?Number(r2(n)).toLocaleString('cs-CZ')+' ₱':money(r2(n));}
function logs(){var a=DB.get('acctlog');return Array.isArray(a)?a:[];}
function baseP(){var b=DB.get('acctbase');return (b&&typeof b.P==='number')?b.P:0;}
function sums(){
  var s={D:{i:0,o:0},P:{i:0,o:0}};
  logs().forEach(function(x){var c=x.cur==='P'?'P':'D';s[c][x.type==='out'?'o':'i']+=num(x.amount);});
  var b=baseP();                       // počáteční stav pesos
  if(b>=0)s.P.i+=b;else s.P.o+=-b;
  return s;
}
function canDel(x){var m=getMember();return !!m&&(isAdmin()||x.memberId===m.id);}

if(!SECTIONS.some(function(x){return x.key==='acct';}))SECTIONS.push({key:'acct',label:'Vklady a výběry z účtu'});
LOG_ICONS.acct='🏦';LOG_LABELS.acct='ÚČET';

if(!$('acctCss')){
  var st=document.createElement('style');st.id='acctCss';
  st.textContent=
    '.ac-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.6rem;margin:0 1.2rem .9rem}'+
    '.ac-row{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;padding:.6rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--gdim)}'+
    '.ac-row.out{border-left-color:var(--red-dim)}'+
    '.ac-t{font-weight:700;min-width:80px;color:var(--green)}.ac-row.out .ac-t{color:var(--red)}'+
    '.ac-m{flex:1;min-width:140px;font-size:.85rem;color:var(--textb)}.ac-m small{display:block;color:var(--muted)}'+
    '.ac-amt{font-weight:700;white-space:nowrap;color:var(--textb)}'+
    '.ac-list{margin:0 1.2rem 1rem}'+
    '@media(max-width:700px){.ac-stats,.ac-list{margin-left:.7rem;margin-right:.7rem}}';
  document.head.appendChild(st);
}

function card(t,v,c){return '<div class="inc-sum-card"><div class="inc-sum-title">'+t+'</div><div class="inc-sum-val '+(c||'acc')+'">'+v+'</div></div>';}
function rowsHtml(arr,n){
  if(!arr.length)return '<div class="empty-s">// Zatím žádné záznamy</div>';
  return arr.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,n||80).map(function(x){
    var out=x.type==='out';
    return '<div class="ac-row'+(out?' out':'')+'"><span class="ac-t">'+(out?'⬆ VÝBĚR':'⬇ VKLAD')+'</span>'+
      '<span class="ac-m">'+esc(x.memberName||'?')+' · '+(x.cur==='P'?'Pesos':'Dolary')+'<small>'+esc(x.date||'')+(x.note?' · '+esc(x.note):'')+'</small></span>'+
      '<span class="ac-amt">'+(out?'−':'+')+fmt(x.cur,x.amount)+'</span>'+
      (canDel(x)?'<button class="btn-micro del" title="Smazat záznam" onclick="acctDel(\''+esc(x.id)+'\')">✕</button>':'')+'</div>';
  }).join('');
}
function statsHtml(){
  var s=sums(),bp=s.P.i-s.P.o,bd=s.D.i-s.D.o;
  return '<div class="ac-stats">'+
    card('🇵 PESOS NA ÚČTU',fmt('P',bp),bp<0?'':'green')+
    card('PESOS VLOŽENO / VYBRÁNO',fmt('P',s.P.i)+' / '+fmt('P',s.P.o),'')+
    card('$ VLOŽENO / VYBRÁNO',money(r2(s.D.i))+' / '+money(r2(s.D.o)),'')+'</div>';
}

/* ── panel ve Financích (členové) ── */
function build(){
  var host=$('mt-finance');if(!host||$('acctRoot'))return;
  var d=document.createElement('div');d.id='acctRoot';
  d.innerHTML=
    '<div class="ph" style="margin-top:.5rem"><div class="pt">🏦 // VKLADY A VÝBĚRY Z ÚČTU</div></div>'+
    '<div id="acStats"></div>'+
    '<div class="form-panel" style="margin:0 1.2rem 1rem"><div class="fp-title">// ZAPSAT VKLAD / VÝBĚR</div><div class="form-grid">'+
      '<div class="field-group"><label class="fl">CO SE STALO *</label><div class="iw"><span class="ip">&gt;_</span><select id="ac-type"><option value="in">VKLAD na účet</option><option value="out">VÝBĚR z účtu</option></select></div></div>'+
      '<div class="field-group"><label class="fl">MĚNA *</label><div class="iw"><span class="ip">&gt;_</span><select id="ac-cur"><option value="P">Pesos (₱)</option><option value="D">Dolary ($)</option></select></div></div>'+
      '<div class="field-group"><label class="fl">ČÁSTKA *</label><div class="iw"><span class="ip">#</span><input type="number" id="ac-amt" min="0" step="any" placeholder="0"/></div></div>'+
      '<div class="field-group"><label class="fl">POZNÁMKA / ZA CO</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="ac-note" maxlength="120" placeholder="např. nákup surovin, výplata…"/></div></div>'+
    '</div><div class="rx-hint" style="margin:0 0 .6rem">Výběr v dolarech se automaticky odečte z kasy a z bilance ve Financích (Administrace). Vklad v $ do kasy dál nahlašuj přes „Vložit do kasy“, aby se nepočítal dvakrát.</div>'+
    '<div class="fp-ftr"><button class="btn-acc small" onclick="acctAdd()">🏦 ZAPSAT</button><label class="ping-chk"><input type="checkbox" id="ac-ping"/><span>🔔 Označit Member</span></label><span id="acSt" class="smsg"></span></div></div>'+
    '<div id="acBaseBox" class="form-panel" style="margin:0 1.2rem 1rem;display:none"><div class="fp-title">// NASTAVIT AKTUÁLNÍ ZŮSTATEK PESOS</div>'+
    '<div class="form-grid"><div class="field-group"><label class="fl">KOLIK PESOS MÁŠ TEĎ NA ÚČTU</label><div class="iw"><span class="ip">₱</span><input type="number" id="ac-base" min="0" step="any" placeholder="0"/></div></div></div>'+
    '<div id="acBaseInfo" class="att-hint" style="margin-bottom:.6rem"></div>'+
    '<div class="fp-ftr"><button class="btn-acc small" onclick="acctSetBase()">💾 NASTAVIT ZŮSTATEK</button><span id="acBaseSt" class="smsg"></span></div></div>'+
    '<div class="sh">// HISTORIE ÚČTU</div><div id="acList" class="ac-list"></div>';
  host.appendChild(d);
}
function paintMember(){
  if(!getMember())return;
  build();
  var s=$('acStats'),l=$('acList');if(!s||!l)return;
  var a=statsHtml(),b=rowsHtml(logs());
  if(s.dataset.h!==a){s.dataset.h=a;s.innerHTML=a;}
  if(l.dataset.h!==b){l.dataset.h=b;l.innerHTML=b;}
    var bx=$('acBaseBox');
  if(bx){
    bx.style.display=isAdmin()?'':'none';
    var s2=sums(),bal=s2.P.i-s2.P.o,inf=$('acBaseInfo');
    if(inf)inf.textContent='Aktuálně v aplikaci: '+fmt('P',bal)+(DB.get('acctbase')&&DB.get('acctbase').by?' · naposledy nastavil '+DB.get('acctbase').by+' ('+DB.get('acctbase').date+')':'');
  }
}

window.acctAdd=function(){
  var m=getMember();if(!m)return;
  var st=$('acSt');
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var type=$('ac-type').value==='out'?'out':'in',cur=$('ac-cur').value==='P'?'P':'D',amount=num($('ac-amt').value),note=$('ac-note').value.trim();
  if(!amount){err('// ZADEJ ČÁSTKU');return;}
  var rec={id:uid(),type:type,cur:cur,amount:amount,note:note,memberId:m.id,memberName:m.displayName,date:nowStr(),ts:Date.now()};
  var arr=logs();arr.push(rec);if(arr.length>3000)arr=arr.slice(-3000);
  DB.set('acctlog',arr);
  var out=type==='out',s=sums(),bal=cur==='P'?s.P.i-s.P.o:null;
  addLog('acct',m.displayName+(out?' vybral z účtu ':' vložil na účet ')+fmt(cur,amount)+(note?' ('+note+')':'')+'.',{
    extraPing:pingBox('ac-ping'),
    embed:rich(out?C_ORANGE:C_GREEN,out?'⬆ VÝBĚR Z ÚČTU':'⬇ VKLAD NA ÚČET',note||null,
      [['👤 Člen',m.displayName],['💱 Měna',cur==='P'?'Pesos (₱)':'Dolary ($)'],['💰 Částka',fmt(cur,amount)],
       ['🏦 Zůstatek pesos',bal!=null?fmt('P',bal):'—']].concat(out&&cur==='D'?[['📉 Odečteno z kasy',money(r2(amount)),false]]:[]),{by:m.displayName})});
  $('ac-amt').value='';$('ac-note').value='';
  st.style.color='';st.textContent='// ZAPSÁNO';setTimeout(function(){st.textContent='';},2000);
  toast((out?'Výběr':'Vklad')+' zapsán ✓','success');
  paintMember();try{renderAdminFinance();}catch(e){}
};
window.acctSetBase=function(){
  var m=getMember(),st=$('acBaseSt');
  if(!m||!isAdmin()){toast('Zůstatek smí nastavit jen vedení','error');return;}
  var v=parseFloat(String($('ac-base').value).replace(/\s/g,'').replace(',','.'));
  if(isNaN(v)||v<0){st.style.color='var(--red)';st.textContent='// ZADEJ ČÁSTKU (0 nebo víc)';return;}
  var s=sums(),flow=(s.P.i-s.P.o)-baseP();   // jen pohyby ze záznamů
  var nb=r2(v-flow),old=s.P.i-s.P.o;
  DB.set('acctbase',{P:nb,by:m.displayName,date:nowStr()});
  addLog('acct',m.displayName+' nastavil zůstatek pesos na '+fmt('P',v)+' (dříve '+fmt('P',old)+').',{
    embed:rich(C_YELLOW,'🏦 ZŮSTATEK PESOS NASTAVEN',null,[['👤 Nastavil',m.displayName],['🏦 Nový zůstatek',fmt('P',v)],['↩ Původní',fmt('P',old)]],{by:m.displayName})});
  $('ac-base').value='';
  st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);
  toast('Zůstatek pesos nastaven ✓','success');
  paintMember();try{renderAdminFinance();}catch(e){}
};

window.acctDel=function(id){
  var m=getMember(),x=logs().filter(function(y){return y.id===id;})[0];
  if(!m||!x||!canDel(x))return;
  function go(){
    DB.set('acctlog',logs().filter(function(y){return y.id!==id;}));
    addLog('acct',m.displayName+' smazal záznam účtu ('+(x.type==='out'?'výběr ':'vklad ')+fmt(x.cur,x.amount)+', '+x.memberName+').',{noDiscord:true});
    toast('Záznam smazán','info');paintMember();try{renderAdminFinance();}catch(e){}
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ZÁZNAM?',text:esc((x.type==='out'?'Výběr ':'Vklad ')+fmt(x.cur,x.amount)+' — '+x.date),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else go();
};

/* ── Administrace → Finance: výběry v $ se odečtou z bilance ── */
var _raf=window.renderAdminFinance;
if(typeof _raf==='function')window.renderAdminFinance=function(){
  var r=_raf.apply(this,arguments);
  try{
    var panel=$('financeAdminPanel');if(!panel)return r;
    var old=$('acctAdm');if(old)old.remove();
    var fin=DB.get('finance')||{payments:[],expenses:[]};
    var inc=(DB.get('incomes')||[]).filter(function(i){return i.status==='confirmed';});
    var total=(fin.payments||[]).reduce(function(s,p){return s+num(p.amount);},0)+inc.reduce(function(s,i){return s+num(i.amount);},0);
    var exp=(fin.expenses||[]).reduce(function(s,e){return s+num(e.amount);},0);
    var s=sums(),outD=s.D.o,bil=r2(total-exp-outD);
    var cards=panel.querySelectorAll('.fa-summary .fa-card');
    if(cards.length>=3){
      var v=cards[2].querySelector('.fa-card-val');
      if(v){v.textContent='$'+bil;v.className='fa-card-val '+(bil>=0?'green':'red');}
      var t=cards[2].querySelector('.fa-card-title');if(t)t.textContent='BILANCE (po odečtu výběrů)';
      var sm=panel.querySelector('.fa-summary');
      sm.insertAdjacentHTML('beforeend',
        '<div class="fa-card"><div class="fa-card-title">VÝBĚRY Z ÚČTU ($)</div><div class="fa-card-val red">$'+r2(outD)+'</div></div>');
    }
    var box=document.createElement('div');box.id='acctAdm';box.className='fa-member-payments';
    box.innerHTML='<div class="fa-exp-title">// VKLADY A VÝBĚRY Z ÚČTU (lze smazat)</div><div style="margin-top:.4rem">'+rowsHtml(logs(),100)+'</div>';
    panel.appendChild(box);
  }catch(e){console.error('acct',e);}
  return r;
};

var _rmf=window.renderMyFinance;
if(typeof _rmf==='function')window.renderMyFinance=function(){var r=_rmf.apply(this,arguments);try{paintMember();}catch(e){}return r;};
setInterval(function(){if(!document.hidden&&getMember()&&$('mt-finance')&&$('mt-finance').classList.contains('active'))try{paintMember();}catch(e){}},1500);
})();

/* ===== Označení MEMBER: zapínání/vypínání (jen člen s Discord ID 726173849678512151) ===== */
(function(){
'use strict';
var OWNER_DC='726173849678512151';
function $(id){return document.getElementById(id);}

/* místa, kde se označení Member nabízí: [klíč, popisek, [id checkboxů], [prefixy id]] */
var PLACES=[
  ['board','Oznámení (nástěnka)',['boardPingMember'],[]],
  ['ooc','OOC oznámení',['ooc-ping'],[]],
  ['task','Úkoly (zadání úkolu)',['ping-task'],[]],
  ['tpl','Šablony úkolů',['tp-ping'],[]],
  ['msg','Zprávy',['ping-msg'],[]],
  ['report','Hlášení',['ping-rep'],[]],
  ['excuse','Omluvenky',['ping-exc'],[]],
  ['heist','Heisty',['ping-heist'],[]],
  ['income','Finance — vložit do kasy',['ping-inc'],[]],
  ['expense','Finance — nová položka',['ping-exp'],[]],
  ['acct','Finance — vklad/výběr z účtu',['ac-ping'],[]],
  ['wh','Sklad — vložení / nová položka',['ping-dep','ping-additem'],[]],
  ['whpick','Sklad — vyzvednutí',[],['pk-']],
  ['boost','Boosting',['ping-boost','mping-boost'],[]],
  ['cloth','Oblečení',['ping-cloth'],[]],
  ['escape','Únikovky',['esc-ping'],[]]
];

function isOwner(){var m=getMember();return !!m&&String(m.discordId||'')===OWNER_DC;}
function cfg(){var c=DB.get('memberPingCfg')||{};return {all:c.all!==false,off:c.off||{}};}
function placeOf(id){
  for(var i=0;i<PLACES.length;i++){
    var p=PLACES[i];
    if(p[2].indexOf(id)!==-1)return p;
    for(var j=0;j<p[3].length;j++)if(String(id).indexOf(p[3][j])===0)return p;
  }
  return null;
}
function isOff(id){
  var c=cfg();if(!c.all)return true;
  var p=placeOf(id);return !!p&&!!c.off[p[0]];
}

/* pojistka: když je místo vypnuté, pingBox nic nevrátí */
var _pb=window.pingBox;
if(typeof _pb==='function')window.pingBox=function(id){
  if(isOff(id)){var b=$(id);if(b)b.checked=false;return '';}
  return _pb.apply(this,arguments);
};

/* schování checkboxů ve formulářích */
function hideBox(el,off){
  var lab=el.closest('label');
  if(lab)lab.style.display=off?'none':'';
  if(off)el.checked=false;
}
function applyHide(){
  if(!getMember())return;
  PLACES.forEach(function(p){
    p[2].forEach(function(id){var el=$(id);if(el)hideBox(el,isOff(id));});
    p[3].forEach(function(pre){
      document.querySelectorAll('input[id^="'+pre+'"]').forEach(function(el){hideBox(el,isOff(el.id));});
    });
  });
}
setInterval(function(){if(!document.hidden)try{applyHide();}catch(e){}},700);

/* panel v Administraci → Nastavení (jen pro vlastníka) */
function renderPanel(){
  var host=$('at-settings'),p=$('mpPanel');
  if(!host)return;
  if(!isOwner()){if(p)p.remove();return;}
  if(!p){
    p=document.createElement('div');p.id='mpPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
    host.appendChild(p);
    p.addEventListener('change',function(e){
      if(!isOwner()){toast('Tohle smí měnit jen určený člen','error');return;}
      var t=e.target,c=cfg();
      if(t.id==='mpAll')c.all=t.checked;
      else if(t.dataset&&t.dataset.mp){if(t.checked)delete c.off[t.dataset.mp];else c.off[t.dataset.mp]=true;}
      else return;
      DB.set('memberPingCfg',c);
      var m=getMember();
      addLog('sys',m.displayName+' upravil nastavení označení Member.',{noDiscord:true});
      toast('Nastavení uloženo','success');
      renderPanel();applyHide();
    });
  }
  if(p.contains(document.activeElement))return;
  var c=cfg();
  p.innerHTML='<div class="fp-title">// OZNAČENÍ MEMBER — ZAPNOUT / VYPNOUT</div>'+
    '<div class="iw" style="padding:.4rem .8rem;margin-bottom:.8rem"><label class="ping-chk"><input type="checkbox" id="mpAll"'+(c.all?' checked':'')+'/><span><b>Označení Member celkově zapnuto</b> (vypnuto = nikde se nenabízí)</span></label></div>'+
    '<div class="fl" style="margin-bottom:.4rem">PO MÍSTECH (zaškrtnuto = možnost „Označit Member“ tam je)</div>'+
    '<div class="pick-list" style="max-height:none;opacity:'+(c.all?1:.45)+'">'+
    PLACES.map(function(x){
      return '<label class="pick-item"><input type="checkbox" data-mp="'+x[0]+'"'+(c.off[x[0]]?'':' checked')+(c.all?'':' disabled')+'/><span>'+x[1]+'</span></label>';
    }).join('')+'</div>'+
    '<div class="rx-hint" style="margin:.6rem 0 0">Tento panel vidí jen člen s Discord ID '+OWNER_DC+'.</div>';
}
var _rs=window.renderSettings;
if(typeof _rs==='function')window.renderSettings=function(){
  var r=_rs.apply(this,arguments);
  try{renderPanel();}catch(e){console.error(e);}
  return r;
};
})();

/* ===== Finance: přehlednější stránka (stavový pruh + vysvětlivky) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}

if(!$('finHelpCss')){
  var st=document.createElement('style');st.id='finHelpCss';
  st.textContent=
    '.fin-sum{margin:1rem 1.2rem;padding:1rem 1.2rem;display:flex;gap:.9rem;align-items:center;background:var(--card);border:1px solid var(--border);border-left:4px solid var(--acc)}'+
    '.fin-sum.ok{border-left-color:var(--green);background:color-mix(in srgb,var(--green) 6%,var(--card))}'+
    '.fin-sum.due{border-left-color:var(--red);background:color-mix(in srgb,var(--red) 7%,var(--card))}'+
    '.fin-sum .fs-ic{font-size:1.8rem;line-height:1}'+
    '.fin-sum .fs-t{font-size:1.15rem;font-weight:700;color:var(--textb)}'+
    '.fin-sum .fs-s{font-size:.88rem;color:var(--text);margin-top:.2rem;line-height:1.45}'+
    '.fin-sum .fs-s b{color:var(--acc)}'+
    '.fin-hint{margin:.2rem 1.2rem .9rem;padding:.55rem .8rem;font-size:.88rem;line-height:1.5;color:var(--text);border-left:2px solid var(--acc-dim);background:color-mix(in srgb,var(--acc) 4%,transparent)}'+
    '.fin-hint b{color:var(--textb)}'+
    '@media(max-width:700px){.fin-sum,.fin-hint{margin-left:.7rem;margin-right:.7rem}}';
  document.head.appendChild(st);
}

/* nadpis (hledá se podle textu) → [nový nadpis, vysvětlivka] */
var MEMBER=[
  ['// FINANCE',null,'Tady vidíš, <b>co máš zaplatit frakci</b>. Zaplať na bankovní účet níže (včetně poznámky k platbě) a potom klikni na <b>ZAPLATIL JSEM</b>.'],
  ['// VLOŽIT DO KASY','💰 // NAHLÁSIT PŘÍJEM DO KASY','Použij, když jsi <b>vydělal peníze pro frakci</b> (zakázka, loupež, prodej…). Vedení příjem potvrdí a částka se přičte do kasy. <b>Není to týdenní příspěvek.</b>'],
  ['// MÉ PŘÍJMY','📊 // MÉ NAHLÁŠENÉ PŘÍJMY','Co jsi už nahlásil: <b>⏳ čeká</b> na vedení, <b>✓ potvrzeno</b> (počítá se do kasy), <b>✗ zamítnuto</b>.'],
  ['// VKLADY A VÝBĚRY','🏦 // POHYBY NA BANKOVNÍM ÚČTU','Jen <b>záznam vkladů a výběrů</b> na účtu frakce (pesos / dolary). Nenahrazuje příspěvek ani nahlášení příjmu.']
];
var ADMIN=[
  ['// FINANCE',null,'<b>Bilance</b> = přijaté příspěvky + potvrzené příjmy − výdajové položky − výběry v $. Nezaplacené příspěvky a neplatiče najdeš v přehledu níže.']
];

function addHints(rootSel,list){
  var root=document.querySelector(rootSel);if(!root)return;
  root.querySelectorAll('.ph .pt').forEach(function(pt){
    var txt=pt.textContent;
    for(var i=0;i<list.length;i++){
      var d=list[i];
      if(txt.indexOf(d[0])===-1)continue;
      if(d[1]&&txt!==d[1])pt.textContent=d[1];
      var ph=pt.closest('.ph');
      if(ph&&!ph.nextElementSibling?.classList.contains('fin-hint')){
        var h=document.createElement('div');h.className='fin-hint';h.innerHTML=d[2];
        ph.after(h);
      }
      break;
    }
  });
}

/* stavový pruh: co mám teď udělat */
function summary(){
  var m=getMember();if(!m)return '';
  var fs=DB.get('finsettings')||{weeklyFee:0},fin=DB.get('finance')||{payments:[],expenses:[]};
  var wk=getWeekKey(),fee=Number(fs.weeklyFee)||0;
  var cls,ic,t,s='';
  if(m.hidden||fee<=0){cls='ok';ic='ℹ️';t='Týdenní příspěvek se tě netýká';}
  else if(window.onVacation&&window.onVacation(m.id,wk)){cls='ok';ic='🌴';t='Máš dovolenou — tento týden neplatíš';}
  else{
    var paid=(fin.payments||[]).some(function(p){return p.memberId===m.id&&p.weekKey===wk&&(p.expenseId==='weekly'||!p.expenseId);});
    if(paid){cls='ok';ic='✅';t='Tento týden máš zaplaceno';s='Nic dalšího dělat nemusíš.';}
    else{cls='due';ic='⏰';t='Zbývá zaplatit '+money(fee);s='Pošli platbu na <b>bankovní účet</b> níže s poznámkou k platbě a pak klikni na <b>ZAPLATIL JSEM</b>.';}
  }
  var opt=(fin.expenses||[]).filter(function(e){return (e.optional===true||e.optional===1)&&!(fin.payments||[]).some(function(p){return p.memberId===m.id&&p.expenseId===e.id;});}).length;
  if(opt)s+=(s?' ':'')+'K dispozici je ještě <b>'+opt+' nepovinný příspěvek</b> (dobrovolný).';
  return '<div class="fin-sum '+cls+'"><span class="fs-ic">'+ic+'</span><div><div class="fs-t">'+t+'</div>'+(s?'<div class="fs-s">'+s+'</div>':'')+'</div></div>';
}
function paint(){
  if(!getMember())return;
  var tab=$('mt-finance');if(!tab)return;
  addHints('#mt-finance',MEMBER);addHints('#at-finance',ADMIN);
  var box=$('finSum');
  if(!box){
    box=document.createElement('div');box.id='finSum';
    var first=tab.querySelector('.ph');
    var hint=first&&first.nextElementSibling&&first.nextElementSibling.classList.contains('fin-hint')?first.nextElementSibling:first;
    if(hint)hint.after(box);
  }
  var h=summary();if(box.dataset.h!==h){box.dataset.h=h;box.innerHTML=h;}
}
setInterval(function(){if(!document.hidden)try{paint();}catch(e){console.error('finhelp',e);}},1000);
})();

(function(){
'use strict';
var K='whi_',PH='neninic.png';
function $(id){return document.getElementById(id);}
function copy(o){return JSON.parse(JSON.stringify(o));}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}

/* ───────── 1) cache s ochranou proti zastaralým realtime událostem ───────── */
var force=false;
(function(){
  var store=DB.cache;
  function wrapC(o){return new Proxy(o,{set:function(t,k,v){
    if(!force&&typeof k==='string'&&k.indexOf(K)===0){
      var c=t[k];
      if(c&&v&&typeof c.rev==='number'&&typeof v.rev==='number'&&v.rev<=c.rev)return true; // starší/stejná verze → ignorovat
    }
    t[k]=v;return true;}});}
  Object.defineProperty(DB,'cache',{configurable:true,enumerable:true,
    get:function(){return store;},
    set:function(o){store=(o&&typeof o==='object')?wrapC(o):o;}});
  DB.cache=store;
})();
function setC(key,val){force=true;try{DB.cache[key]=val;}finally{force=false;}}

/* ───────── 2) data ───────── */
function raw(){var c=DB.cache,out=[];Object.keys(c).forEach(function(k){if(k.indexOf(K)===0&&c[k])out.push(c[k]);});return out;}
function items(){
  return raw().filter(function(x){return !x.del;}).map(function(x){var k=keepOf(x);return x.min===k?x:Object.assign({},x,{min:k});}).sort(function(a,b){
    return (a.ord||0)-(b.ord||0)||String(a.name).localeCompare(String(b.name),'cs');});
}
function deleted(){return raw().filter(function(x){return x.del;}).sort(function(a,b){return (b.delTs||0)-(a.delTs||0);});}
function get(id){var x=DB.cache[K+id];if(!x||x.del)return null;var k=keepOf(x);return x.min===k?x:Object.assign({},x,{min:k});}
function isLow(i){var q=+i.qty||0,mn=keepOf(i);return q===0||q<=mn;}
function isPh(v){return String(v||'').split('/').pop()===PH;}
function maxOrd(){return raw().reduce(function(m,x){return Math.max(m,x.ord||0);},0);}
function keepOf(i){return i&&i.keep===false?0:1;}

/* kompatibilita: ostatní kód čte DB.get('warehouse') a někdy do něj zapisuje */
var _get=DB.get;
DB.get=function(k){if(k==='warehouse')return copy(items());return _get.apply(this,arguments);};
var _set=DB.set;
DB.set=function(k,v){if(k==='warehouse'&&Array.isArray(v)){legacySync(v);return;}return _set.apply(this,arguments);};

/* ───────── 3) atomické zápisy ───────── */
var pend={},Q=Promise.resolve();

async function cas(key,mutate){
  for(var n=0;n<8;n++){
    var r=await sb.from(TABLE).select('value,updated_at').eq('key',key).maybeSingle();
    if(r.error)throw r.error;
    var cur=r.data?r.data.value:null,ts=r.data?r.data.updated_at:null;
    var next=mutate(cur?copy(cur):null);
    if(next===false||next===undefined)return {val:cur,aborted:true};
    next.rev=((cur&&cur.rev)||0)+1;
    var now=new Date().toISOString(),res;
    if(!r.data){
      res=await sb.from(TABLE).insert({key:key,value:next,updated_at:now});
      if(res.error){if(String(res.error.code)==='23505')continue;throw res.error;}
    }else{
      res=await sb.from(TABLE).update({value:next,updated_at:now}).eq('key',key).eq('updated_at',ts).select('key');
      if(res.error)throw res.error;
      if(!res.data||!res.data.length){await sleep(40+Math.random()*80);continue;} // mezitím to změnil někdo jiný → znovu
    }
    return {val:next,aborted:false};
  }
  throw new Error('Konflikt zápisu');
}
function write(id,mutate){
  var key=K+id;pend[id]=(pend[id]||0)+1;
  var p=Q.then(function(){return cas(key,mutate);});
  Q=p.catch(function(){});
  return p.then(function(r){
    pend[id]--;if(!pend[id]&&r.val)setC(key,r.val);return r;
  },function(e){
    pend[id]--;if(!pend[id])pullOne(id);throw e;
  });
}
function opt(id,fn){var c=DB.cache[K+id];if(!c)return;var o=copy(c);fn(o);setC(K+id,o);}

async function pullOne(id){
  try{var r=await sb.from(TABLE).select('value').eq('key',K+id).maybeSingle();if(r.data&&r.data.value)setC(K+id,r.data.value);}catch(e){}
  renderBoth();
}
var lastPull=0;
async function pullAll(){
  if(!sb||!currentMemberId||Date.now()-lastPull<2500)return;
  lastPull=Date.now();
  try{
    var r=await sb.from(TABLE).select('key,value').like('key',K+'*');
    if(r.error||!r.data)return;
    r.data.forEach(function(row){if(!pend[row.key.slice(K.length)]&&row.value)setC(row.key,row.value);});
    renderBoth();
  }catch(e){console.error('sklad pull',e);}
}

/* změna množství o delta; vrací {ok,before,after,item} nebo {ok:false,err} */
async function adjust(id,delta){
  var before=0,after=0,err='';
  opt(id,function(o){var k=keepOf(o);if(delta<0&&(+o.qty||0)+delta<k)return;o.qty=Math.max(0,(+o.qty||0)+delta);o.min=k;});
  var r;
  try{
    r=await write(id,function(it){
      if(!it||it.del){err='gone';return false;}
      before=+it.qty||0;var k=keepOf(it);
      if(delta<0&&before+delta<k){err='low';return false;}
      it.min=k;it.qty=before+delta;after=it.qty;return it;});
  }catch(e){console.error('sklad adjust',e);return {ok:false,err:'net'};}
  if(r.aborted)return {ok:false,err:err};
  return {ok:true,before:before,after:after,item:r.val};
}
async function create(it){
  it.id=it.id||uid();it.rev=1;it.ord=maxOrd()+1;
  var key=K+it.id;setC(key,it);
  var r=await sb.from(TABLE).insert({key:key,value:it,updated_at:new Date().toISOString()});
  if(r.error){delete DB.cache[key];throw r.error;}
  return it;
}
function legacySync(arr){
  var cur={};items().forEach(function(i){cur[i.id]=i;});var seen={};
  arr.forEach(function(n){
    seen[n.id]=1;var o=cur[n.id];
    if(!o){create(Object.assign({},n)).catch(console.error);return;}
    var d=(+n.qty||0)-(+o.qty||0),f={};
    ['name','cat','min','img','note'].forEach(function(k){if(n[k]!==o[k])f[k]=n[k];});
    if(d)adjust(n.id,d);
    if(Object.keys(f).length)write(n.id,function(it){if(!it)return false;Object.assign(it,f);return it;}).catch(console.error);
  });
  Object.keys(cur).forEach(function(id){if(!seen[id])softDel(id);});
}
function softDel(id){return write(id,function(it){if(!it)return false;it.del=true;it.delTs=Date.now();it.delBy=(getMember()||{}).displayName||'';return it;});}

/* ───────── 4) převod starého pole + start ───────── */
async function migrate(){
  if(raw().length)return;
  var legacy=DB.cache.warehouse;
  if(!Array.isArray(legacy)||!legacy.length)legacy=defaultWarehouse().map(function(x,i){x.id='d'+i;return x;});
  var now=new Date().toISOString();
  var rows=legacy.map(function(it,i){var v=Object.assign({},it,{ord:i+1,rev:1});return {key:K+it.id,value:v,updated_at:now};});
  var r=await sb.from(TABLE).upsert(rows,{onConflict:'key',ignoreDuplicates:true});
  if(r.error){console.error('sklad migrace',r.error);toast('Převod skladu selhal: '+r.error.message,'error',6000);return;}
  await pullAll();lastPull=0;await pullAll();
}
var booted=null;
setInterval(function(){
  if(!sb||!currentMemberId||!DB.cache||DB.cache.members===undefined||booted===DB.cache)return;
  booted=DB.cache;
  migrate().then(function(){renderBoth();}).catch(console.error);
},700);

/* ───────── 5) vzhled ───────── */
if(!$('wh2Css')){
  var st=document.createElement('style');st.id='wh2Css';
  st.textContent=
'.wh2{padding:0 0 2rem}'+
'.wh2-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin:1rem 1.2rem}'+
'.wh2-st{padding:.8rem 1rem;background:var(--card);border:1px solid var(--border);border-top:2px solid var(--acc-dim)}'+
'.wh2-st[data-a]{cursor:pointer}.wh2-st[data-a]:hover{border-color:var(--acc-dim)}'+
'.wh2-st.warn{border-top-color:#f1c40f}.wh2-st.bad{border-top-color:var(--red)}.wh2-st.on{background:var(--acc-dark)}'+
'.wh2-st span{display:block;font-size:.68rem;letter-spacing:.16em;color:var(--text)}'+
'html body .wh2-st b{display:block;font-family:"Cormorant Garamond",Georgia,serif!important;font-size:2rem;line-height:1.1;color:var(--acc)}'+
'.wh2-st.warn b{color:#f1c40f}.wh2-st.bad b{color:var(--red)}'+
'.wh2-bar{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:0 1.2rem .7rem}'+
'.wh2-bar .wh-search{flex:1;min-width:180px;margin:0}'+
'.wh2-tg.on{background:orange!important;border-color:orange!important;color:#080808!important}'+
'.wh2-cats{display:flex;flex-wrap:wrap;gap:2px;margin:0 1.2rem .9rem}'+
'.wh2-cats .wf small{opacity:.6;margin-left:.3rem}.wh2-cats .wf .x{margin-left:.35rem;opacity:.55}.wh2-cats .wf .x:hover{opacity:1;color:var(--red)}'+
'.wh2-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:.8rem;margin:0 1.2rem}'+
'.wh2-card{position:relative;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--border);padding:.8rem;transition:border-color .15s,background .15s}'+
'.wh2-card:hover{border-color:var(--acc-dim);background:var(--surf)}'+
'.wh2-card.low{box-shadow:inset 0 3px 0 #f1c40f}.wh2-card.empty{box-shadow:inset 0 3px 0 var(--red)}'+
'.wh2-card.empty .wh2-img img{opacity:.4;filter:grayscale(.7)}'+
'.wh2-img{height:96px;display:flex;align-items:center;justify-content:center;background:var(--surf);border:1px solid var(--border);margin-bottom:.55rem;overflow:hidden}'+
'.wh2-img img{max-width:100%;max-height:92px;object-fit:contain}'+
'.wh2-cat{font-size:.62rem;letter-spacing:.14em;color:var(--muted)}'+
'.wh2-name{font-size:1.05rem;font-weight:700;color:var(--textb);line-height:1.2;margin:.1rem 0}'+
'.wh2-note{font-size:.78rem;color:var(--muted);font-style:italic}'+
'.wh2-wait{margin:.3rem 0;font-size:.7rem;font-weight:600;color:orange;border:1px dashed orange;padding:.12rem .4rem;align-self:flex-start}'+
'.wh2-qty{display:flex;align-items:baseline;gap:.35rem;margin:.45rem 0 .25rem}'+
'html body .wh2-n{font-family:"Cormorant Garamond",Georgia,serif!important;font-size:2.4rem;font-weight:700;color:var(--acc);line-height:1}'+
'.wh2-card.low .wh2-n{color:#f1c40f}.wh2-card.empty .wh2-n{color:var(--red)}'+
'.wh2-u,.wh2-m{font-size:.65rem;letter-spacing:.1em;color:var(--muted)}'+
'.wh2-lvl{height:4px;background:var(--surf);margin-bottom:.4rem}.wh2-lvl i{display:block;height:100%;background:var(--acc)}'+
'.wh2-card.low .wh2-lvl i{background:#f1c40f}'+
'.wh2-flag{position:absolute;top:.5rem;right:.5rem;font-size:.6rem;font-weight:700;letter-spacing:.1em;padding:.1rem .4rem;background:var(--bg);border:1px solid #f1c40f;color:#f1c40f}'+
'.wh2-flag.bad{border-color:var(--red);color:var(--red)}'+
'.wh2-act{display:flex;gap:.3rem;margin-top:auto;padding-top:.4rem;flex-wrap:wrap}.wh2-act .btn-acc{flex:1;padding:.5rem .3rem}'+
'.wh2-grid.list{grid-template-columns:1fr;gap:2px}'+
'.wh2-grid.list .wh2-card{flex-direction:row;align-items:center;gap:1rem;padding:.5rem .8rem}'+
'.wh2-grid.list .wh2-img{width:64px;height:48px;margin:0;flex:none}.wh2-grid.list .wh2-img img{max-height:44px}'+
'.wh2-grid.list .wh2-qty{margin:0;min-width:110px}.wh2-grid.list .wh2-lvl,.wh2-grid.list .wh2-note{display:none}'+
'.wh2-grid.list .wh2-act{margin:0 0 0 auto;padding:0;flex-wrap:nowrap}.wh2-grid.list .wh2-flag{position:static}'+
'.wh2-extra{margin:1.2rem 1.2rem 0}'+
'.wh2-lg{display:flex;gap:.7rem;padding:.35rem .5rem;border-bottom:1px solid var(--border);font-size:.82rem;color:var(--text)}'+
'.wh2-lg time{flex:none;font-size:.62rem;color:var(--muted);white-space:nowrap;padding-top:.15rem}'+
'.wh2-tr{display:flex;align-items:center;gap:.6rem;padding:.4rem .6rem;background:var(--card);border-left:3px solid var(--red-dim);margin-bottom:1px;color:var(--textb)}'+
'.wh2-tr small{color:var(--muted);margin-left:.4rem}.wh2-tr .btn-acc{margin-left:auto}'+
'.wh2-mb{width:430px;max-width:94vw;max-height:92vh;overflow-y:auto}'+
'.wh2-mb .field-group{margin-top:.7rem}'+
'.wh2-info{display:flex;gap:.8rem;align-items:center;padding:.6rem .8rem;background:var(--surf);border:1px solid var(--border);margin-bottom:.2rem;color:var(--textb)}'+
'.wh2-info img{width:48px;height:40px;object-fit:contain}.wh2-info b{display:block;font-size:1.05rem}.wh2-info small{color:var(--text)}'+
'.wh2-amt{display:flex;gap:.4rem;align-items:center}.wh2-amt input{flex:1;min-width:0;text-align:center;font-size:1.3rem;background:transparent;border:0;border-bottom:1px solid var(--brite);color:var(--textb);padding:.3rem;outline:0}'+
'.wh2-amt input:focus{border-bottom-color:var(--acc)}.wh2-amt button{width:2.6rem;height:2.6rem;font-size:1.3rem}'+
'.wh2-chips{display:flex;gap:.3rem;margin-top:.4rem;flex-wrap:wrap}'+
'.wh2-sub{margin-top:.5rem;padding:.6rem .7rem;border:1px dashed var(--acc-dim);background:color-mix(in srgb,var(--acc) 4%,transparent)}'+
'@media(max-width:700px){.wh2-stats,.wh2-bar,.wh2-cats,.wh2-grid,.wh2-extra{margin-left:.7rem;margin-right:.7rem}.wh2-grid{grid-template-columns:1fr 1fr;gap:.5rem}.wh2-grid.list{grid-template-columns:1fr}.wh2-img{height:74px}.wh2-n{font-size:2rem}'+
'.wh2-grid.list .wh2-card{flex-wrap:wrap}.wh2-grid.list .wh2-act{width:100%}}';
  document.head.appendChild(st);
}

/* ───────── 6) stav + vykreslení ───────── */
var S={m:{cat:'all',q:'',sort:'default',low:false,view:'grid'},a:{cat:'all',q:'',sort:'default',low:false,view:'grid'}};
var lastSig={m:'',a:''};
function tab(s){return $(s==='a'?'at-warehouse':'mt-warehouse');}
function root(s){return $(s==='a'?'whRootA':'whRootM');}

function ensure(scope){
  var t=tab(scope);if(!t)return null;
  if(!t.dataset.v2){
    var ph=t.querySelector('.ph');t.innerHTML='';
    if(ph){ph.innerHTML='<div class="pt">📦 // SKLAD</div>';t.appendChild(ph);}
    t.insertAdjacentHTML('beforeend','<div class="wh-rule" role="alert">⚠️ VE SKLADU MUSÍ ZŮSTAT MINIMÁLNĚ 1 KUS U POLOŽEK S POJISTKOU 🔒 — poslední kus nikdy nebrat! ⚠️</div>');
    var adm=scope==='a';
    t.insertAdjacentHTML('beforeend','<div class="wh2" id="whRoot'+(adm?'A':'M')+'">'+
      '<div class="wh2-stats"></div>'+
      '<div class="wh2-bar"><input type="search" class="wh-search wh2-q" placeholder="🔍 Hledat položku…" autocomplete="off" aria-label="Hledat položku"/>'+
      '<select class="wh2-sort st-range"><option value="default">Řazení: výchozí</option><option value="name">Název A–Z</option><option value="low">Nejdřív docházející</option><option value="qtyAsc">Množství ↑</option><option value="qtyDesc">Množství ↓</option></select>'+
      '<button class="wf wh2-tg" data-a="lowf">⚠ MÁLO ZÁSOB</button>'+
      '<button class="btn-micro" data-a="view" title="Přepnout karty / seznam">☰</button>'+
      '<button class="btn-acc small" data-a="put">⬆ VLOŽIT</button>'+
      (adm?'<button class="btn-acc small" data-a="new">➕ NOVÁ POLOŽKA</button><button class="btn-ghost small" data-a="addcat">🗂 + KATEGORIE</button>':'')+
      '</div><div class="wh2-cats"></div><div class="wh2-grid"></div><div class="wh2-extra"></div></div>');
    t.dataset.v2='1';bind(root(scope),scope);
  }
  return root(scope);
}
function bind(r,scope){
  r.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');if(!b||!r.contains(b)||b.disabled)return;
    var a=b.getAttribute('data-a'),id=b.getAttribute('data-id'),s=S[scope];
    if(a==='take')openMove('take',id,scope);
    else if(a==='put')openMove('put',id||null,scope);
    else if(a==='edit')openEdit(id);
    else if(a==='new')openNew(scope);
    else if(a==='addcat'){if(typeof addWhCat==='function')addWhCat();}
    else if(a==='delcat'){if(typeof delWhCat==='function')delWhCat(id);}
    else if(a==='cat'){s.cat=id;paint(scope);}
    else if(a==='lowf'){s.low=!s.low;paint(scope);}
    else if(a==='view'){s.view=s.view==='grid'?'list':'grid';paint(scope);}
    else if(a==='restore')restore(id);
  });
  r.addEventListener('input',function(e){if(e.target.classList.contains('wh2-q')){S[scope].q=e.target.value;paintGrid(scope);}});
  r.addEventListener('change',function(e){if(e.target.classList.contains('wh2-sort')){S[scope].sort=e.target.value;paintGrid(scope);}});
  r.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.dataset.ph&&t.parentElement)t.parentElement.innerHTML='<span class="wh-icon">?</span>';},true);
}
function signature(){
  var log=DB.cache.syslog;
  return raw().map(function(i){return i.id+'|'+i.qty+'|'+i.rev+'|'+i.cat+'|'+i.min+'|'+(i.del?1:0);}).join(';')+'#'+(log?log.length:0)+'#'+Object.keys(CAT).join(',');
}
function view(scope){
  var s=S[scope],q=normS(s.q.trim());
  var out=items().filter(function(i){
    if(s.cat!=='all'&&i.cat!==s.cat)return false;
    if(s.low&&!isLow(i))return false;
    if(q&&normS(i.name+' '+(i.note||'')).indexOf(q)===-1)return false;
    return true;});
  var lv=function(i){return i.qty===0?0:(+i.min>0&&i.qty<=i.min?1:2);};
  if(s.sort==='name')out.sort(function(a,b){return String(a.name).localeCompare(String(b.name),'cs');});
  else if(s.sort==='qtyAsc')out.sort(function(a,b){return a.qty-b.qty;});
  else if(s.sort==='qtyDesc')out.sort(function(a,b){return b.qty-a.qty;});
  else if(s.sort==='low')out.sort(function(a,b){return lv(a)-lv(b)||a.qty-b.qty;});
  return out;
}
function card(i,adm){
  var q=+i.qty||0,mn=keepOf(i),cls=q===0?' empty':(q<=mn?' low':'');
  var img=i.img?'<img data-ph="1" src="'+esc(imgSrc(i.img))+'" alt="" loading="lazy"/>':'<span class="wh-icon">?</span>';
  var wait=isPh(i.img)?'<div class="wh2-wait">📷 Čeká na foto'+(i.photoByName?' — doplní '+esc(i.photoByName):'')+'</div>':'';
  var id=esc(i.id);
  return '<div class="wh2-card'+cls+'">'+
    '<div class="wh2-img">'+img+'</div><div class="wh2-cat">'+esc(CAT[i.cat]||i.cat)+'</div>'+
    '<div class="wh2-name">'+esc(i.name)+'</div>'+(i.note?'<div class="wh2-note">'+esc(i.note)+'</div>':'')+wait+
    '<div class="wh2-qty"><span class="wh2-n">'+q+'</span><span class="wh2-u">KS</span>'+(mn>0?'<span class="wh2-m">🔒 limit '+mn+'</span>':'<span class="wh2-m">bez pojistky</span>')+'</div>'+
    (mn>0?'<div class="wh2-lvl"><i style="width:'+Math.min(100,Math.round(q/(mn*2)*100))+'%"></i></div>':'')+
    (q===0?'<div class="wh2-flag bad">DOŠLO</div>':(cls?'<div class="wh2-flag">NÍZKÁ ZÁSOBA</div>':''))+
    '<div class="wh2-act"><button class="btn-acc small" data-a="take" data-id="'+id+'"'+(q<=mn?' disabled title="'+(mn?'Poslední kus musí ve skladu zůstat':'Není co vzít')+'"':'')+'>⬇ VZÍT</button>'+
    '<button class="btn-acc small" data-a="put" data-id="'+id+'">⬆ VLOŽIT</button>'+
    (adm?'<button class="btn-micro" data-a="edit" data-id="'+id+'" title="Upravit">✎</button>':'')+'</div></div>';
}
function paintStats(scope){
  var r=root(scope),el=r.querySelector('.wh2-stats'),all=items();
  var low=all.filter(isLow).length,zero=all.filter(function(i){return !(i.qty>0);}).length;
  var tot=all.reduce(function(s,i){return s+(+i.qty||0);},0);
  el.innerHTML='<div class="wh2-st"><span>POLOŽEK</span><b>'+all.length+'</b></div>'+
    '<div class="wh2-st"><span>KUSŮ CELKEM</span><b>'+tot+'</b></div>'+
    '<div class="wh2-st warn'+(S[scope].low?' on':'')+'" data-a="lowf" title="Zobrazit jen docházející"><span>DOCHÁZÍ</span><b>'+low+'</b></div>'+
    '<div class="wh2-st bad"><span>DOŠLO (0 KS)</span><b>'+zero+'</b></div>';
}
function paintCats(scope){
  var r=root(scope),s=S[scope],all=items(),adm=scope==='a';
  syncCats();
  if(s.cat!=='all'&&CAT[s.cat]===undefined)s.cat='all';
  var cnt={};all.forEach(function(i){cnt[i.cat]=(cnt[i.cat]||0)+1;});
  var base=(typeof BASE_CAT_KEYS!=='undefined')?BASE_CAT_KEYS:[];
  r.querySelector('.wh2-cats').innerHTML='<button class="wf'+(s.cat==='all'?' active':'')+'" data-a="cat" data-id="all">VŠE<small>'+all.length+'</small></button>'+
    Object.keys(CAT).map(function(k){
      return '<button class="wf'+(s.cat===k?' active':'')+'" data-a="cat" data-id="'+esc(k)+'">'+esc(CAT[k])+'<small>'+(cnt[k]||0)+'</small>'+
        (adm&&base.indexOf(k)===-1?'<span class="x" data-a="delcat" data-id="'+esc(k)+'" title="Smazat kategorii">✕</span>':'')+'</button>';}).join('');
}
function paintGrid(scope){
  var r=root(scope),s=S[scope],g=r.querySelector('.wh2-grid'),adm=scope==='a',list=view(scope);
  g.className='wh2-grid'+(s.view==='list'?' list':'');
  g.innerHTML=list.length?list.map(function(i){return card(i,adm);}).join(''):'<div class="empty-s" style="grid-column:1/-1">// Žádné položky</div>';
  var tg=r.querySelector('.wh2-tg');if(tg)tg.classList.toggle('on',s.low);
}
function paintExtra(scope){
  var r=root(scope),el=r.querySelector('.wh2-extra'),log=(DB.cache.syslog||[]).filter(function(e){return e.type==='wh'||e.type==='ev';}).slice(0,12);
  var h='<div class="sh" style="margin:0 0 .4rem;padding-left:0">// POSLEDNÍ POHYBY VE SKLADU</div>'+
    (log.length?log.map(function(e){return '<div class="wh2-lg"><time>'+esc(e.time)+'</time><span>'+esc(e.text)+'</span></div>';}).join(''):'<div class="empty-s">// Zatím žádné pohyby</div>');
  if(scope==='a'){
    var d=deleted();
    if(d.length)h+='<div class="sh" style="margin:1rem 0 .4rem;padding-left:0">// SMAZANÉ POLOŽKY ('+d.length+')</div>'+d.slice(0,30).map(function(i){
      return '<div class="wh2-tr">🗑 '+esc(i.name)+'<small>'+(+i.qty||0)+' ks'+(i.delBy?' · smazal '+esc(i.delBy):'')+'</small><button class="btn-acc small" data-a="restore" data-id="'+esc(i.id)+'">↩ OBNOVIT</button></div>';}).join('');
  }
  el.innerHTML=h;
}
function paint(scope){
  if(!root(scope))return;
  paintStats(scope);paintCats(scope);paintGrid(scope);paintExtra(scope);lastSig[scope]=signature();
}
function renderBoth(){['m','a'].forEach(function(s){var t=tab(s);if(t&&t.dataset.v2)try{paint(s);}catch(e){console.error('sklad paint',e);}});}

/* veřejné funkce, které volá zbytek webu */
window.renderMemberWarehouse=function(){if(!getMember())return;ensure('m');paint('m');pullAll();};
window.renderAdminWarehouse=function(){if(!getMember())return;ensure('a');paint('a');pullAll();};
window.populateDepositSelect=function(){};
window.toggleAddItem=function(){openNew('a');};
window.whSearch=function(scope,v){S[scope].q=v||'';var r=ensure(scope);if(!r)return;var i=r.querySelector('.wh2-q');if(i&&i.value!==S[scope].q)i.value=S[scope].q;paintGrid(scope);};
window.whSort=function(scope,v){S[scope].sort=v;var r=ensure(scope);if(r){var s=r.querySelector('.wh2-sort');if(s)s.value=v;paintGrid(scope);}};
window.mWhFilter=function(c){S.m.cat=c;if(root('m'))paint('m');};
window.aWhFilter=function(c){S.a.cat=c;if(root('a'))paint('a');};

/* živé překreslení při změně od ostatních + pojistka proti zmeškané realtime události */
setInterval(function(){
  if(document.hidden)return;
  ['m','a'].forEach(function(s){
    var t=tab(s);if(!t||!t.dataset.v2||!t.classList.contains('active'))return;
    if(signature()!==lastSig[s])try{paint(s);}catch(e){console.error(e);}
  });
},1000);
setInterval(function(){
  if(document.hidden)return;
  var a=(tab('m')&&tab('m').classList.contains('active'))||(tab('a')&&tab('a').classList.contains('active'));
  if(a)pullAll();
},15000);

/* ───────── 7) okna (vzít / vložit / nová / upravit) ───────── */
function ov(html){
  var o=document.createElement('div');o.className='modal-ov wh2-ov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
  o.innerHTML='<div class="modal-box wh2-mb">'+html+'</div>';document.body.appendChild(o);
  function close(){document.removeEventListener('keydown',key,true);o.remove();}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
  document.addEventListener('keydown',key,true);
  o.addEventListener('mousedown',function(e){if(e.target===o)close();});
  return {el:o,close:close,q:function(s){return o.querySelector(s);}};
}
function fld(label,inner,cls){return '<div class="field-group'+(cls?' '+cls:'')+'"><label class="fl">'+label+'</label><div class="iw"><span class="ip">&gt;_</span>'+inner+'</div></div>';}
function leaders(){
  return (DB.get('members')||[]).filter(function(m){return !m.hidden&&!m.panic&&(isVedeni(m.position)||m.adminAccess);})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
}
function leaderOpts(){return '<option value="">— vyber člena vedení —</option>'+leaders().map(function(m){return '<option value="'+esc(m.id)+'">'+esc(m.displayName)+' ('+esc(m.position)+')</option>';}).join('');}
function chk(id,label){return '<div class="iw" style="padding:.4rem .8rem;margin-top:.4rem"><label class="ping-chk"><input type="checkbox" id="'+id+'"/><span>'+label+'</span></label></div>';}
function whoSel(){return fld('VAŠE JMÉNO','<select id="wm-who" class="fw">'+whNameOpts()+'</select>');}

function openMove(mode,id,scope){
  var m=getMember();if(!m)return;
  var take=mode==='take',cur=id||'';
var sel=id?'':'<div class="field-group"><label class="fl">POLOŽKA</label>'+
    '<div class="iw"><span class="ip">🔍</span><input type="text" id="wm-find" placeholder="Začni psát název…" autocomplete="off"/></div>'+
    '<div id="wm-list" class="wm-list"></div></div>';
  var chips=take?[1,5,10,'VŠE']:[1,5,10,25];
  var o=ov('<div class="modal-title">'+(take?'⬇ VZÍT ZE SKLADU':'⬆ VLOŽIT DO SKLADU')+'</div><div id="wm-info" class="wh2-info"></div>'+sel+
    '<div class="field-group"><label class="fl">MNOŽSTVÍ</label><div class="wh2-amt"><button type="button" class="btn-micro" data-d="-1">−</button><input type="number" id="wm-amt" value="1" min="1" step="1"/><button type="button" class="btn-micro" data-d="1">+</button></div>'+
    '<div class="wh2-chips">'+chips.map(function(c){return '<button type="button" class="wf" data-c="'+c+'">'+(c==='VŠE'?'VŠE':'+'+c)+'</button>';}).join('')+'</div></div>'+
    whoSel()+chk(take?'pk-modal':'ping-dep','🔔 Označit Member')+
    '<div id="wm-err" class="smsg" style="color:var(--red);margin-top:.5rem;min-height:1em"></div>'+
    '<div class="modal-ftr"><button class="btn-acc small" id="wm-ok">'+(take?'⬇ VZÍT':'⬆ VLOŽIT')+'</button><button class="btn-ghost small" id="wm-no">ZRUŠIT</button></div>');
  var amt=o.q('#wm-amt'),info=o.q('#wm-info'),err=o.q('#wm-err'),find=o.q('#wm-find'),listEl=o.q('#wm-list');
  function item(){return cur?get(cur):null;}
  function paintInfo(){
    var it=item();
    info.innerHTML=it?'<img src="'+esc(imgSrc(it.img))+'" alt="" onerror="this.style.display=\'none\'"/><div><b>'+esc(it.name)+'</b><small>Na skladu: '+(+it.qty||0)+' ks'+(take?' · lze vzít max. '+Math.max(0,(+it.qty||0)-keepOf(it)):'')+'</small></div>':'<div><small>Vyber položku ze seznamu.</small></div>';
  }
  paintInfo();
   function paintList(){
    if(!listEl)return;
    var q=normS(find.value.trim());
    var arr=items().filter(function(i){return !q||normS(i.name).indexOf(q)!==-1;});
    if(take)arr=arr.filter(function(i){return (+i.qty||0)>keepOf(i)||i.id===cur;});
    listEl.innerHTML=arr.slice(0,60).map(function(i){
      var n=+i.qty||0;
      return '<button type="button" class="wm-it'+(i.id===cur?' on':'')+(n===0?' zero':'')+'" data-id="'+esc(i.id)+'">'+
        '<img src="'+esc(imgSrc(i.img))+'" alt="" onerror="this.style.visibility=\'hidden\'"/>'+
        '<span class="wm-n">'+esc(i.name)+'</span><span class="wm-q">'+n+' ks</span></button>';
    }).join('')+
    '<button type="button" class="wm-it wm-new" data-id="__new__"><span class="wm-n">➕ NOVÁ POLOŽKA (není v seznamu)…</span></button>';
  }
  if(find){
    paintList();
    find.addEventListener('input',paintList);
    find.addEventListener('keydown',function(e){
      if(e.key==='Enter'){
        e.preventDefault();
        var first=listEl.querySelector('.wm-it:not(.wm-new)');
        if(first)first.click();
      }
    });
    listEl.addEventListener('click',function(e){
      var b=e.target.closest('.wm-it');if(!b)return;
      var v=b.getAttribute('data-id');
      if(v==='__new__'){o.close();openNew(scope);return;}
      cur=v;paintInfo();paintList();
      amt.focus();amt.select();
    });
  }
  o.q('.wh2-amt').addEventListener('click',function(e){
    var b=e.target.closest('[data-d]');if(!b)return;
    amt.value=Math.max(1,(parseInt(amt.value)||1)+parseInt(b.getAttribute('data-d')));
  });
  o.q('.wh2-chips').addEventListener('click',function(e){
    var b=e.target.closest('[data-c]');if(!b)return;
    var c=b.getAttribute('data-c'),it=item();
    if(c==='VŠE')amt.value=it?Math.max(1,(+it.qty||0)-keepOf(it)):1;else amt.value=(parseInt(amt.value)||0)+parseInt(c);
  });
  function submit(){
    err.textContent='';
    if(!cur){err.textContent='// VYBER POLOŽKU';return;}
    var it=item();if(!it){err.textContent='// POLOŽKA UŽ NEEXISTUJE';return;}
    var n=Math.floor(+amt.value);
    if(!(n>=1)){err.textContent='// ZADEJ MNOŽSTVÍ (min. 1)';return;}
    var mx=Math.max(0,(+it.qty||0)-keepOf(it));
    if(take&&n>mx){err.textContent='// LZE VZÍT MAX. '+mx+' KS'+(keepOf(it)?' — 1 KS MUSÍ VE SKLADU ZŮSTAT':'');return;}
    var jmeno=(o.q('#wm-who').value||'').trim()||m.displayName;
    var ping=pingBox(take?'pk-modal':'ping-dep');
    o.close();move(cur,take?-n:n,jmeno,ping,n);
  }
  o.q('#wm-ok').onclick=submit;o.q('#wm-no').onclick=o.close;
  amt.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();submit();}});
  if(find&&!cur)find.focus();else{amt.focus();amt.select();}
}
async function move(id,delta,jmeno,ping,n){
  var m=getMember();if(!m)return;
  var p=adjust(id,delta);renderBoth();              // změna je vidět OKAMŽITĚ
  var r=await p;renderBoth();
  if(!r.ok){
    toast(r.err==='low'?'Nejde vzít — ve skladu musí zůstat minimálně 1 kus':(r.err==='gone'?'Položka už neexistuje':'Uložení se nepovedlo, zkus to znovu'),'error',4500);
    return;
  }
  var it=r.item,out=delta<0;
  addLog(out?'ev':'wh',whoName(jmeno,m)+(out?' vyzvedl ':' vložil ')+n+'× '+it.name+' ('+r.before+' → '+r.after+')',{img:it.img,pingCat:it.cat,plain:true,icon:out?'📤':'📥',extraPing:ping});
  if(out)stockAlert(it,r.before);
  toast(n+'× '+it.name+(out?' vydáno ✓':' vloženo ✓'),'success');
}

function catOpts(sel){
  syncCats();
  return Object.keys(CAT).map(function(k){return '<option value="'+esc(k)+'"'+(k===sel?' selected':'')+'>'+esc(CAT[k])+'</option>';}).join('');
}
function openNew(scope){
  var m=getMember();if(!m)return;var adm=!!isAdmin();
  var o=ov('<div class="modal-title">➕ NOVÁ POLOŽKA</div>'+
    fld('NÁZEV *','<input type="text" id="wn-name" maxlength="60"/>')+
    fld('KATEGORIE','<select id="wn-cat" class="fw">'+catOpts('')+'<option value="__newcat__">➕ NOVÁ KATEGORIE…</option></select>')+
    '<div id="wn-ncbox" class="wh2-sub hidden">'+fld('NÁZEV NOVÉ KATEGORIE * (max. 24 znaků)','<input type="text" id="wn-ncname" maxlength="24"/>')+
      chk('wn-hookp','🔔 Označit člena vedení, který nastaví Discord hook kategorie')+
      '<div id="wn-hookw" class="iw hidden" style="margin-top:.4rem"><span class="ip">&gt;_</span><select id="wn-hooks" class="fw">'+leaderOpts()+'</select></div></div>'+
    fld('POČÁTEČNÍ MNOŽSTVÍ','<input type="number" id="wn-qty" min="1" value="1"/>')+
    (adm?fld('POZNÁMKA','<input type="text" id="wn-note" maxlength="120"/>'):'')+    fld('FOTO — URL (prázdné = '+PH+', foto doplní vedení)','<input type="text" id="wn-img" placeholder="https://r2.fivemanage.com/..."/>')+
    '<div id="wn-pbox" class="wh2-sub">'+chk('wn-photop','🔔 Označit člena vedení, který foto doplní')+
      '<div id="wn-photow" class="iw hidden" style="margin-top:.4rem"><span class="ip">&gt;_</span><select id="wn-photos" class="fw">'+leaderOpts()+'</select></div></div>'+
    whoSel()+chk('ping-dep','🔔 Označit Member')+
    '<div id="wn-err" class="smsg" style="color:var(--red);margin-top:.5rem;min-height:1em"></div>'+
    '<div class="modal-ftr"><button class="btn-acc small" id="wn-ok">PŘIDAT</button><button class="btn-ghost small" id="wn-no">ZRUŠIT</button></div>');
  var err=o.q('#wn-err');
  o.q('#wn-cat').onchange=function(){o.q('#wn-ncbox').classList.toggle('hidden',this.value!=='__newcat__');};
  o.q('#wn-hookp').onchange=function(){o.q('#wn-hookw').classList.toggle('hidden',!this.checked);};
  o.q('#wn-photop').onchange=function(){o.q('#wn-photow').classList.toggle('hidden',!this.checked);};
  o.q('#wn-img').oninput=function(){o.q('#wn-pbox').classList.toggle('hidden',!!this.value.trim());};
  o.q('#wn-no').onclick=o.close;
  function memBy(id){return id?(DB.get('members')||[]).filter(function(x){return x.id===id;})[0]:null;}
  o.q('#wn-ok').onclick=async function(){
    err.textContent='';
    var name=o.q('#wn-name').value.trim().replace(/\s+/g,' '),cat=o.q('#wn-cat').value;
    var qty=Math.max(1,Math.floor(+o.q('#wn-qty').value)||1);
    var min=1,note=adm?o.q('#wn-note').value.trim():'';
    var img=o.q('#wn-img').value.trim(),later=!img;
    if(!name){err.textContent='// ZADEJ NÁZEV';return;}
    if(items().some(function(i){return String(i.name).toLowerCase()===name.toLowerCase();})){err.textContent='// TAKOVÁ POLOŽKA UŽ EXISTUJE — VYBER JI V SEZNAMU';return;}
    var mem=null,hm=null,ncName='';
    if(later&&o.q('#wn-photop').checked){mem=memBy(o.q('#wn-photos').value);if(!mem){err.textContent='// VYBER ČLENA VEDENÍ PRO FOTO';return;}}
    if(cat==='__newcat__'){
      ncName=o.q('#wn-ncname').value.trim().replace(/\s+/g,' ');
      if(!ncName){err.textContent='// ZADEJ NÁZEV NOVÉ KATEGORIE';return;}
      if(Object.keys(CAT).some(function(k){return CAT[k]===ncName.toUpperCase();})){err.textContent='// TAKOVÁ KATEGORIE UŽ EXISTUJE';return;}
      if(o.q('#wn-hookp').checked){hm=memBy(o.q('#wn-hooks').value);if(!hm){err.textContent='// VYBER ČLENA VEDENÍ PRO HOOK';return;}}
    }
    var jmeno=(o.q('#wm-who').value||'').trim()||m.displayName,ping=pingBox('ping-dep');
    o.close();
    if(ncName){
      var cl=(DB.get('whcats')||[]).slice();cat='c_'+uid();
      var rec={key:cat,name:ncName};if(hm){rec.hookBy=hm.id;rec.hookByName=hm.displayName;}
      cl.push(rec);DB.set('whcats',cl);syncCats();
      addLog('wh',whoName(jmeno,m)+' vytvořil novou kategorii skladu: '+ncName+(hm?' — Discord hook nastaví: '+hm.displayName:' — chybí Discord hook'),{plain:true,icon:'🗂',extraPing:(hm&&hm.discordId)?'<@'+hm.discordId+'>':''});
    }
    var it={id:uid(),name:name,cat:cat,qty:qty,min:min,note:note,img:later?PH:img,addedBy:m.displayName};
    if(mem){it.photoBy=mem.id;it.photoByName=mem.displayName;}
    try{await create(it);}catch(e){console.error(e);toast('Položku se nepodařilo uložit','error',5000);renderBoth();return;}
    var tag=(mem&&mem.discordId)?'<@'+mem.discordId+'>':'';
    addLog('wh',whoName(jmeno,m)+' vložil nový item: '+qty+'× '+name+' (0 → '+qty+')'+(mem?' — foto doplní: '+mem.displayName:(later?' — chybí foto':'')),
      {img:it.img,pingCat:cat,plain:true,icon:'🆕',extraPing:joinPings(ping,tag)});
    if(mem&&!mem.discordId)toast(mem.displayName+' nemá vyplněné Discord ID — na Discordu nebude označen','info',4500);
    toast(name+' přidáno do skladu ✓','success');renderBoth();
  };
  o.q('#wn-name').focus();
}

function openEdit(id){
  var m=getMember();if(!m||!isAdmin())return;
  var it=get(id);if(!it)return;
  var o=ov('<div class="modal-title">✎ UPRAVIT POLOŽKU</div>'+
    fld('NÁZEV *','<input type="text" id="we-name" maxlength="60" value="'+esc(it.name)+'"/>')+
    fld('KATEGORIE','<select id="we-cat" class="fw">'+catOpts(it.cat)+'</select>')+
    fld('MNOŽSTVÍ (přepíše aktuální stav)','<input type="number" id="we-qty" min="0" value="'+(+it.qty||0)+'"/>')+
    fld('POZNÁMKA','<input type="text" id="we-note" maxlength="120" value="'+esc(it.note||'')+'"/>')+
    (isBossPos(getMember())?'<div class="iw" style="padding:.4rem .8rem;margin-top:.7rem"><label class="ping-chk"><input type="checkbox" id="we-keep"'+(keepOf(it)?' checked':'')+'/><span>🔒 V SKLADU MUSÍ ZŮSTAT MIN. 1 KS (nastavuje jen Mastermind)</span></label></div>':'')+
    fld('FOTO — URL nebo název souboru','<input type="text" id="we-img" value="'+esc(it.img||'')+'"/>')+
    '<div id="we-err" class="smsg" style="color:var(--red);margin-top:.5rem;min-height:1em"></div>'+
    '<div class="modal-ftr"><button class="btn-acc small" id="we-ok">ULOŽIT</button><button class="btn-danger small" id="we-del">🗑 SMAZAT</button><button class="btn-ghost small" id="we-no">ZRUŠIT</button></div>');
  var err=o.q('#we-err');
  o.q('#we-no').onclick=o.close;
  o.q('#we-ok').onclick=async function(){
    var name=o.q('#we-name').value.trim().replace(/\s+/g,' '),cat=o.q('#we-cat').value;
    var qty=Math.max(0,Math.floor(+o.q('#we-qty').value)||0);
    var keepNew=isBossPos(getMember())?o.q('#we-keep').checked:(it.keep!==false),min=keepNew?1:0;
    var note=o.q('#we-note').value.trim(),img=o.q('#we-img').value.trim();
    if(!name){err.textContent='// ZADEJ NÁZEV';return;}
    if(items().some(function(i){return i.id!==id&&String(i.name).toLowerCase()===name.toLowerCase();})){err.textContent='// POLOŽKA S TÍMTO NÁZVEM UŽ EXISTUJE';return;}
    o.close();
    var changes=[],before=0,after=0,old={};
    opt(id,function(x){x.name=name;x.cat=cat;x.qty=qty;x.min=min;x.keep=keepNew;x.note=note;x.img=img;});renderBoth();
    var r;
    try{r=await write(id,function(x){
      if(!x||x.del)return false;
      changes=[];old=copy(x);before=+x.qty||0;
      if(x.name!==name)changes.push('název '+x.name+' → '+name);
      if(x.cat!==cat)changes.push('kategorie '+(CAT[x.cat]||x.cat)+' → '+(CAT[cat]||cat));
      if(before!==qty)changes.push('množství '+before+' → '+qty);
      if(isBossPos(getMember())&&keepOf(x)!==min)changes.push(min?'pojistka 1 ks zapnuta':'pojistka 1 ks vypnuta');
      if((x.note||'')!==note)changes.push('poznámka');
      if((x.img||'')!==img)changes.push('foto');
      x.name=name;x.cat=cat;x.qty=qty;x.min=min;x.note=note;x.img=img;after=qty;if(isBossPos(getMember()))x.keep=keepNew;
      if(!isPh(img)){delete x.photoBy;delete x.photoByName;}
      return x;});}
    catch(e){console.error(e);toast('Uložení se nepovedlo','error',4500);renderBoth();return;}
    renderBoth();
    if(r.aborted){toast('Položka už neexistuje','error');return;}
    if(!changes.length){toast('Beze změny','info');return;}
    addLog('wh',rosterWho()+' upravil položku '+name+': '+changes.join('; '),{img:img,pingCat:cat,plain:true,icon:'✏️'});
    toast('Položka uložena ✓','success');
    var it2=r.val;if(it2&&before!==after)stockAlert(it2,before);
  };
  o.q('#we-del').onclick=function(){
    function go(){
      o.close();
      softDel(id).then(function(){
        addLog('wh',rosterWho()+' smazal položku '+it.name+' ('+(+it.qty||0)+' ks)',{img:it.img,pingCat:it.cat,plain:true,icon:'🗑'});
        toast('Položka smazána (jde obnovit níže)','info');renderBoth();
      }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');renderBoth();});
      opt(id,function(x){x.del=true;});renderBoth();
    }
    if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT POLOŽKU?',text:esc(it.name)+'<div class="tsc-sub">Smazané položky jdou obnovit dole na stránce skladu.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
    else if(window.confirm('Smazat položku "'+it.name+'"?'))go();
  };
}
async function restore(id){
  if(!isAdmin())return;
  try{
    var r=await write(id,function(x){if(!x)return false;delete x.del;delete x.delTs;delete x.delBy;return x;});
    var it=r.val;if(it)addLog('wh',rosterWho()+' obnovil položku '+it.name,{img:it.img,pingCat:it.cat,plain:true,icon:'↩'});
    toast('Položka obnovena ✓','success');
  }catch(e){console.error(e);toast('Obnovení se nepovedlo','error');}
  renderBoth();
}
})();

/* ===== FINANCE 3.0: bankovní vzhled (vlož na ÚPLNÝ KONEC tsc.js, starý blok FINANCE 2.0 smaž) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function fmtP(n){return Number(r2(n)).toLocaleString('cs-CZ')+' ₱';}
function fmt(c,n){return c==='P'?fmtP(n):money(r2(n));}
var tab='over',lastSig='',ptype='in',pcat='Prodej',usrc='';
var PCATS=[['Prodej','🛒'],['Zakázka','📦'],['Nákup','🧾'],['Výplata','💼'],['Převod','🔁'],['Jiné','✨']];
var KEEP=['f2-pa','f2-pn','f2-ua','f2-un','fin2-ping','fin2-ping-u'];

if(!$('fin3Css')){
  var st=document.createElement('style');st.id='fin3Css';
  st.textContent=
  '#mt-finance>*:not(.ph:first-child):not(#fin2Root):not(#bankCardM){display:none!important}'+
  '#mt-finance>#bankCardM{display:none}'+
  '.f3{padding:0 0 2.5rem;max-width:760px;margin:0 auto}'+
  '.f3-seg{display:flex;gap:.3rem;margin:1.2rem;padding:.3rem;background:var(--surf);border:1px solid var(--border);border-radius:999px}'+
  '.f3-seg button{flex:1;padding:.6rem .4rem;border:0;border-radius:999px;background:transparent;color:var(--text);font-size:.85rem;font-weight:600;letter-spacing:.06em;cursor:pointer;transition:all .2s;white-space:nowrap}'+
  '.f3-seg button:hover{color:var(--acc)}'+
  '.f3-seg button.on{background:var(--acc);color:#080808}'+
  '.f3-body{margin:0 1.2rem;display:flex;flex-direction:column;gap:1rem}'+
  '.f3-hero{position:relative;overflow:hidden;padding:1.5rem 1.6rem;border-radius:20px;border:1px solid var(--acc-dim);'+
    'background:radial-gradient(420px 220px at 100% 0,color-mix(in srgb,var(--acc) 30%,transparent),transparent 70%),linear-gradient(160deg,#17150f,#0b0b0a)}'+
  '.f3-hero small{display:block;font-size:.68rem;letter-spacing:.22em;color:var(--text)}'+
  'html body .f3-big{display:block;margin:.35rem 0 .2rem;font-family:"Cormorant Garamond",Georgia,serif!important;font-size:3.2rem;font-weight:700;line-height:1;color:var(--acc)}'+
  '.f3-big.neg{color:var(--red)}'+
  '.f3-minis{display:flex;gap:1.6rem;margin-top:1rem;padding-top:.9rem;border-top:1px solid rgba(255,255,255,.08);flex-wrap:wrap}'+
  '.f3-minis div span{display:block;font-size:.62rem;letter-spacing:.16em;color:var(--muted)}'+
  '.f3-minis div b{font-size:1.1rem;color:var(--textb)}'+
  '.f3-status{display:flex;gap:.9rem;align-items:center;padding:1rem 1.2rem;border-radius:16px;background:var(--card);border:1px solid var(--border)}'+
  '.f3-status.ok{background:color-mix(in srgb,var(--green) 8%,var(--card));border-color:var(--gdim)}'+
  '.f3-status.due{background:color-mix(in srgb,var(--red) 9%,var(--card));border-color:var(--red-dim)}'+
  '.f3-status .i{font-size:1.7rem}.f3-status b{display:block;font-size:1.1rem;color:var(--textb)}.f3-status span{font-size:.85rem;color:var(--text)}'+
  '.f3-status .go{margin-left:auto}'+
  '.f3-btn{padding:.7rem 1.3rem;border:0;border-radius:999px;background:var(--acc);color:#080808;font-weight:700;font-size:.85rem;letter-spacing:.08em;cursor:pointer;transition:transform .15s,filter .15s;white-space:nowrap}'+
  '.f3-btn:hover{filter:brightness(1.1)}.f3-btn:active{transform:scale(.96)}'+
  '.f3-btn.ghost{background:transparent;border:1px solid var(--brite);color:var(--textb)}'+
  '.f3-btn.wide{width:100%;padding:.95rem;font-size:.95rem}'+
  '.f3-actions{display:flex;gap:.6rem;flex-wrap:wrap}.f3-actions .f3-btn{flex:1;min-width:140px}'+
  '.f3-h{margin:.4rem 0 0;font-size:.72rem;font-weight:600;letter-spacing:.2em;color:var(--acc)}'+
  '.f3-day{margin:.7rem 0 .2rem;font-size:.7rem;letter-spacing:.14em;color:var(--muted)}'+
  '.f3-tx{display:flex;align-items:center;gap:.8rem;padding:.7rem .9rem;border-radius:14px;background:var(--card);border:1px solid var(--border);margin-bottom:.35rem}'+
  '.f3-ic{flex:none;width:2.4rem;height:2.4rem;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.05rem;font-weight:700;background:color-mix(in srgb,var(--green) 18%,transparent);color:var(--green)}'+
  '.f3-tx.out .f3-ic{background:color-mix(in srgb,var(--red) 18%,transparent);color:var(--red)}'+
  '.f3-tx.na .f3-ic{background:var(--surf);color:var(--muted)}'+
  '.f3-tx .m{flex:1;min-width:0;color:var(--textb);font-size:.95rem;font-weight:600}'+
  '.f3-tx .m small{display:block;font-weight:400;font-size:.75rem;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.f3-tx .a{font-weight:700;color:var(--green);white-space:nowrap}.f3-tx.out .a{color:var(--red)}.f3-tx.na .a{color:var(--text)}'+
  '.f3-x{border:0;background:transparent;color:var(--muted);cursor:pointer;font-size:.9rem;padding:.3rem}.f3-x:hover{color:var(--red)}'+
  '.f3-card{padding:1.2rem;border-radius:20px;background:var(--card);border:1px solid var(--border)}'+
  '.f3-two{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}'+
  '.f3-tg{padding:.9rem;border-radius:14px;border:1px solid var(--border);background:var(--surf);color:var(--text);font-weight:700;font-size:.95rem;cursor:pointer;transition:all .15s}'+
  '.f3-tg.in.on{background:color-mix(in srgb,var(--green) 20%,var(--surf));border-color:var(--green);color:var(--green)}'+
  '.f3-tg.out.on{background:color-mix(in srgb,var(--red) 20%,var(--surf));border-color:var(--red);color:var(--red)}'+
  '.f3-amt{display:flex;align-items:center;justify-content:center;gap:.5rem;margin:1.1rem 0 .6rem}'+
  '.f3-amt span{font-size:2.2rem;color:var(--acc);font-weight:700}'+
  '.f3-amt input{width:100%;max-width:260px;text-align:center;font-size:3rem;font-weight:700;background:transparent;border:0;border-bottom:2px solid var(--brite);color:var(--textb);padding:.2rem;outline:0;border-radius:0}'+
  '.f3-amt input:focus{border-bottom-color:var(--acc)}'+
  '.f3-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin:.5rem 0}'+
  '.f3-chip{padding:.45rem .9rem;border-radius:999px;border:1px solid var(--border);background:var(--surf);color:var(--text);font-size:.85rem;cursor:pointer;transition:all .15s}'+
  '.f3-chip:hover{border-color:var(--acc-dim);color:var(--acc)}.f3-chip.on{background:var(--acc);border-color:var(--acc);color:#080808;font-weight:700}'+
  '.f3-note{width:100%;box-sizing:border-box;margin:.4rem 0 .8rem;padding:.8rem 1rem;border-radius:12px;background:var(--surf);border:1px solid var(--border);color:var(--textb);font-size:.95rem;outline:0}'+
  '.f3-note:focus{border-color:var(--acc)}'+
  '.f3-foot{display:flex;align-items:center;justify-content:space-between;gap:.6rem;flex-wrap:wrap;margin-top:.7rem}'+
  '.f3-weeks{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:.5rem}'+
  '.f3-wk{padding:.8rem .5rem;border-radius:14px;text-align:center;background:var(--card);border:1px solid var(--border)}'+
  '.f3-wk.ok{border-color:var(--gdim);background:color-mix(in srgb,var(--green) 7%,var(--card))}'+
  '.f3-wk.bad{border-color:var(--red-dim);background:color-mix(in srgb,var(--red) 8%,var(--card))}'+
  '.f3-wk b{display:block;font-size:1.3rem}.f3-wk small{font-size:.7rem;letter-spacing:.1em;color:var(--text)}'+
  '.f3-fee{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;padding:1rem 1.2rem;border-radius:16px;background:var(--card);border:1px solid var(--border)}'+
  '.f3-fee .m{flex:1;min-width:150px;color:var(--textb);font-weight:600}.f3-fee .m small{display:block;font-weight:400;color:var(--muted);font-size:.78rem}'+
  '.f3-fee .a{font-weight:700;font-size:1.15rem;color:var(--acc)}'+
  '.f3-empty{padding:1.5rem;text-align:center;font-size:.85rem;color:var(--muted)}'+
  '@media(max-width:700px){.f3-seg{margin:.8rem .7rem}.f3-body{margin:0 .7rem}.f3-big{font-size:2.6rem}.f3-seg button{font-size:.72rem;padding:.55rem .2rem}}';
  document.head.appendChild(st);
}

function L(k,d){var a=DB.get(k);return a==null?d:a;}
function plog(){var a=DB.get('acctlog');return Array.isArray(a)?a:[];}
function psum(){
  var s={P:{i:0,o:0},D:{i:0,o:0}},b=DB.get('acctbase');
  plog().forEach(function(x){var c=x.cur==='P'?'P':'D';s[c][x.type==='out'?'o':'i']+=num(x.amount);});
  var bp=(b&&typeof b.P==='number')?b.P:0;if(bp>=0)s.P.i+=bp;else s.P.o+=-bp;
  return s;
}
function weeks(n){var o=[],seen={};for(var i=0;o.length<n&&i<n*2;i++){var d=new Date();d.setDate(d.getDate()-7*i);var k=getWeekKey(d);if(!seen[k]){seen[k]=1;o.push(k);}}return o;}
function paid(fin,mid,k){return (fin.payments||[]).some(function(p){return p.memberId===mid&&p.weekKey===k&&(p.expenseId==='weekly'||!p.expenseId);});}

function build(){
  var host=$('mt-finance');if(!host||$('fin2Root'))return;
  var d=document.createElement('div');d.id='fin2Root';d.className='f3';
  d.innerHTML='<div class="f3-seg">'+[['over','Přehled'],['fee','Příspěvek'],['usd','$ Dolary']].map(function(t){
    return '<button data-t="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div><div id="f2Body" class="f3-body"></div>';
  host.appendChild(d);
  d.addEventListener('click',function(e){
    var t=e.target.closest('[data-t]');if(t){tab=t.getAttribute('data-t');lastSig='';window.renderMyFinance();return;}
    var k=e.target.closest('[data-k]');
    if(k){var v=k.getAttribute('data-v'),w=k.getAttribute('data-k');
      if(w==='pt')ptype=v;else if(w==='pc')pcat=v;else if(w==='us')usrc=v;
      lastSig='';render(true);return;}
    var a=e.target.closest('[data-a]');if(!a)return;
    var act=a.getAttribute('data-a'),id=a.getAttribute('data-id');
    if(act==='pay'){memberPayWeekly();lastSig='';render(true);}
    else if(act==='opt'){memberPayOptional(id);lastSig='';render(true);}
    else if(act==='padd')addPeso();
    else if(act==='uadd')addUsd();
    else if(act==='pdel'&&typeof acctDel==='function')acctDel(id);
    else if(act==='preset')resetPeso();
  });
}

/* ── společné prvky ── */
function dayOf(x){var m=/^\s*(\d{1,2}\.\s*\d{1,2}\.\s*\d{4})/.exec(String(x.date||''));return m?m[1]:(String(x.date||'').split(',')[0]||'—');}
function tmOf(x){var m=/(\d{1,2}:\d{2})/.exec(String(x.date||''));return m?m[1]:'';}
function txList(arr,n,canDel){
  if(!arr.length)return '<div class="f3-empty">Zatím žádné zápisy</div>';
  var me=getMember(),last='',h='';
  var balMap={},run=(function(){var b=DB.get('acctbase');return (b&&typeof b.P==='number')?b.P:0;})();
  plog().filter(function(x){return x.cur==='P';}).sort(function(a,b){return (a.ts||0)-(b.ts||0);}).forEach(function(x){run+=(x.type==='out'?-1:1)*num(x.amount);balMap[x.id]=run;});
  arr.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,n).forEach(function(x){
    var d=dayOf(x);if(d!==last){last=d;h+='<div class="f3-day">'+esc(d)+'</div>';}
    var out=x.type==='out',del=canDel&&me&&(isAdmin()||x.memberId===me.id);
    h+='<div class="f3-tx'+(out?' out':'')+'"><span class="f3-ic">'+(out?'↑':'↓')+'</span><span class="m">'+esc(x.cat||(out?'Výdej':'Příjem'))+' · '+esc(x.memberName||'?')+
      '<small>'+esc([tmOf(x),x.note,(x.cur==='P'&&balMap[x.id]!=null?'zůstatek '+fmtP(balMap[x.id]):'')].filter(Boolean).join(' · '))+'</small></span><span class="a">'+(out?'−':'+')+fmt(x.cur,x.amount)+'</span>'+
      (del?'<button class="f3-x" title="Smazat" data-a="pdel" data-id="'+esc(x.id)+'">✕</button>':'')+'</div>';
  });
  return h;
}
function ping(id){return '<label class="ping-chk"><input type="checkbox" id="'+id+'"/><span>🔔 Označit Member</span></label>';}

/* ── záložky ── */
function vOver(m){
  var fin=L('finance',{payments:[],expenses:[]}),fs=L('finsettings',{weeklyFee:0}),k=getWeekKey(),fee=Number(fs.weeklyFee)||0;
  var vac=window.onVacation&&window.onVacation(m.id,k),ok=m.hidden||fee<=0||vac||paid(fin,m.id,k);
  var usd=L('incomes',[]).filter(function(i){return i.memberId===m.id&&i.status==='confirmed';}).reduce(function(a,i){return a+num(i.amount);},0);
  return '<div class="f3-hero"><small>MŮJ PŘÍNOS DO KASY</small><span class="f3-big">'+money(usd)+'</span></div>'+
    '<div class="f3-status '+(ok?'ok':'due')+'"><span class="i">'+(vac?'🌴':ok?'✅':'⏰')+'</span><div><b>'+
      (vac?'Dovolená — tento týden neplatíš':m.hidden||fee<=0?'Příspěvek se tě netýká':ok?'Tento týden máš zaplaceno':'Zbývá zaplatit '+money(fee))+'</b><span>'+
      (ok?'Nic dalšího dělat nemusíš.':'Zaplať na účet a potvrď v záložce Příspěvek.')+'</span></div>'+
      (ok?'':'<button class="f3-btn go" data-t="fee">ZAPLATIT</button>')+'</div>'+
    '<div class="f3-actions"><button class="f3-btn" data-t="usd">$ Nahlásit příjem</button></div>';
}
function vFee(m){
  var fin=L('finance',{payments:[],expenses:[]}),fs=L('finsettings',{weeklyFee:0}),fee=Number(fs.weeklyFee)||0,cur=getWeekKey();
  var h='<div id="f2Bank"></div>';
  if(fee>0&&!m.hidden){
    var ok=paid(fin,m.id,cur),D=['neděle','pondělí','úterý','středa','čtvrtek','pátek','sobota'][parseInt(fs.feeDay)||0];
    h+='<div class="f3-h">TÝDENNÍ PŘÍSPĚVEK</div>'+
      '<div class="f3-fee"><span class="m">Povinný příspěvek · '+cur+'<small>splatnost: '+D+'</small></span><span class="a">'+money(fee)+'</span>'+
      (ok?'<span class="smsg">✓ ZAPLACENO</span>':'<button class="f3-btn" data-a="pay">Zaplatil jsem</button>')+'</div>'+
      '<div class="f3-h">POSLEDNÍCH 6 TÝDNŮ</div><div class="f3-weeks">'+weeks(6).map(function(k){
        var v=window.onVacation&&window.onVacation(m.id,k),p=paid(fin,m.id,k),c=v||p?'ok':'bad';
        return '<div class="f3-wk '+c+'"><b>'+(v?'🌴':p?'✓':'✗')+'</b><small>'+k.split('-')[1]+(k===cur?' · TEN':'')+'</small></div>';}).join('')+'</div>';
  }else h+='<div class="f3-empty">Týdenní příspěvek se tě netýká</div>';
  var opt=(fin.expenses||[]).filter(function(e){return e.optional===true||e.optional===1;});
  if(opt.length)h+='<div class="f3-h">NEPOVINNÉ PŘÍSPĚVKY</div>'+opt.map(function(e){
    var p=(fin.payments||[]).some(function(x){return x.memberId===m.id&&x.expenseId===e.id;});
    return '<div class="f3-fee"><span class="m">'+esc(e.name)+(e.note?'<small>'+esc(e.note)+'</small>':'')+'</span><span class="a">'+money(e.amount)+'</span>'+
      (p?'<span class="smsg">✓ ZAPLACENO</span>':'<button class="f3-btn ghost" data-a="opt" data-id="'+esc(e.id)+'">Zaplatil jsem</button>')+'</div>';}).join('');
  return h;
}
function vPeso(m){
  var s=psum(),bal=s.P.i-s.P.o,mine=plog().filter(function(x){return x.cur==='P'&&x.memberId===m.id;});
  var boss=m.position==='Mastermind',out=ptype==='out';
  return '<div class="f3-hero"><small>₱ ZŮSTATEK NA ÚČTU</small><span class="f3-big'+(bal<0?' neg':'')+'">'+fmtP(bal)+'</span>'+
    '<div class="f3-minis"><div><span>CELKEM VLOŽENO</span><b>'+fmtP(s.P.i)+'</b></div><div><span>CELKEM VYBRÁNO</span><b>'+fmtP(s.P.o)+'</b></div></div>'+
    (boss?'<div style="margin-top:1rem"><button class="f3-btn ghost" data-a="preset">🔄 Vynulovat pesos (Boss)</button></div>':'')+'</div>'+
    '<div class="f3-card"><div class="f3-two"><button class="f3-tg in'+(ptype==='in'?' on':'')+'" data-k="pt" data-v="in">↓ Vklad</button><button class="f3-tg out'+(ptype==='out'?' on':'')+'" data-k="pt" data-v="out">↑ Výběr</button></div>'+
    '<div class="f3-amt"><span>₱</span><input type="number" id="f2-pa" min="0" step="any" placeholder="0" inputmode="decimal"/></div>'+
    '<div class="f3-chips">'+PCATS.map(function(c){return '<button class="f3-chip'+(pcat===c[0]?' on':'')+'" data-k="pc" data-v="'+c[0]+'">'+c[1]+' '+c[0]+'</button>';}).join('')+'</div>'+
    '<input type="text" id="f2-pn" class="f3-note" maxlength="120" placeholder="'+(out?'DŮVOD VÝBĚRU * (povinné) — např. nákup surovin':'Poznámka (nepovinné)')+'"/>'+
    '<button class="f3-btn wide" data-a="padd">'+(out?'Zapsat výběr':'Zapsat vklad')+'</button>'+
    '<div class="f3-foot">'+ping('fin2-ping')+'<span id="f2St" class="smsg"></span></div></div>'+
    '<div class="f3-h">MOJE ZÁPISY</div>'+txList(mine,30,true)+
    '<div class="f3-h">POHYBY CELÉ FRAKCE</div>'+txList(plog().filter(function(x){return x.cur==='P';}),15,true);
}
function vUsd(m){
  var srcs=(DB.get('warehouse')||[]).filter(function(i){return i.cat==='drugs';}).map(function(i){return i.name;}).concat(['Zakázka','Loupež','Jiné']);
  if(!usrc||srcs.indexOf(usrc)===-1)usrc=srcs[0];
  var mine=L('incomes',[]).filter(function(i){return i.memberId===m.id;});
  var tot=mine.filter(function(i){return i.status==='confirmed';}).reduce(function(a,i){return a+num(i.amount);},0);
  return '<div class="f3-hero"><small>MŮJ PŘÍSPĚVEK DO KASY</small><span class="f3-big">'+money(tot)+'</span></div>'+
    '<div class="f3-card"><div class="f3-amt"><span>$</span><input type="number" id="f2-ua" min="1" placeholder="0" inputmode="numeric"/></div>'+
    '<div class="f3-chips">'+srcs.map(function(s){return '<button class="f3-chip'+(usrc===s?' on':'')+'" data-k="us" data-v="'+esc(s)+'">'+esc(s)+'</button>';}).join('')+'</div>'+
    '<input type="text" id="f2-un" class="f3-note" maxlength="120" placeholder="Poznámka (nepovinné)"/>'+
    '<button class="f3-btn wide" data-a="uadd">Nahlásit příjem do kasy</button>'+
    '<div class="f3-foot">'+ping('fin2-ping-u')+'<span id="f2SU" class="smsg"></span></div></div>'+
    '<div class="f3-h">MÉ NAHLÁŠENÉ PŘÍJMY</div>'+(mine.length?mine.slice().reverse().slice(0,30).map(function(i){
      var lb={confirmed:'potvrzeno',rejected:'zamítnuto',pending:'čeká na vedení'}[i.status],c=i.status==='rejected'?' out':i.status==='pending'?' na':'';
      return '<div class="f3-tx'+c+'"><span class="f3-ic">'+(i.status==='rejected'?'✕':i.status==='pending'?'⏳':'✓')+'</span><span class="m">'+esc(i.source)+(i.note?' — '+esc(i.note):'')+'<small>'+esc(i.date)+' · '+lb+'</small></span><span class="a">'+money(i.amount)+'</span></div>';}).join(''):'<div class="f3-empty">Žádné záznamy</div>');
}

/* ── zápisy ── */
function addPeso(){
  var m=getMember();if(!m)return;var st=$('f2St');
  var amount=num($('f2-pa').value),note=$('f2-pn').value.trim();
  if(!amount){st.style.color='var(--red)';st.textContent='// ZADEJ ČÁSTKU';return;}
  if(ptype==='out'&&note.length<3){st.style.color='var(--red)';st.textContent='// U VÝBĚRU JE POVINNÝ DŮVOD';$('f2-pn').focus();return;}
  var type=ptype,cat=pcat,arr=plog();
  arr.push({id:uid(),type:type,cur:'P',amount:amount,cat:cat,note:note,memberId:m.id,memberName:m.displayName,date:nowStr(),ts:Date.now()});
  if(arr.length>3000)arr=arr.slice(-3000);DB.set('acctlog',arr);
  var out=type==='out',bal=psum();bal=bal.P.i-bal.P.o;
  addLog('acct',m.displayName+(out?' vydal ':' přijal ')+fmtP(amount)+' ('+cat+(note?', '+note:'')+'). Zůstatek: '+fmtP(bal)+'.',{extraPing:pingBox('fin2-ping'),
    embed:rich(out?C_ORANGE:C_GREEN,out?'₱ VÝDEJ PESOS':'₱ PŘÍJEM PESOS',note||null,[['👤 Člen',m.displayName],['🏷 Kategorie',cat],['💰 Částka',fmtP(amount)],['🏦 Zůstatek pesos',fmtP(bal)]],{by:m.displayName})});
  toast('Zápis uložen ✓','success');
  ['f2-pa','f2-pn'].forEach(function(i){if($(i))$(i).value='';});
  lastSig='';render(true);try{renderAdminFinance();}catch(e){}
}
function addUsd(){
  var m=getMember();if(!m)return;var st=$('f2SU'),amount=Math.floor(num($('f2-ua').value));
  if(!amount){st.style.color='var(--red)';st.textContent='// ZADEJ ČÁSTKU';return;}
  var src=usrc,note=$('f2-un').value.trim(),arr=L('incomes',[]);
  arr.push({id:uid(),memberId:m.id,memberName:m.displayName,amount:amount,source:src,note:note,date:nowStr(),status:'pending'});DB.set('incomes',arr);
  addLog('fin','Člen "'+m.displayName+'" nahlásil příjem $'+amount+' ('+src+').',{extraPing:pingBox('fin2-ping-u'),embed:rich(C_YELLOW,'💵 NAHLÁŠEN PŘÍJEM',null,[['👤 Člen',m.displayName],['💵 Částka',money(amount)],['📦 Zdroj',src]],{by:m.displayName})});
  toast('Příjem nahlášen ✓','success');
  ['f2-ua','f2-un'].forEach(function(i){if($(i))$(i).value='';});
  lastSig='';render(true);
}

/* ── vykreslení ── */
function resetPeso(){
  var m=getMember();
  if(!m||m.position!=='Mastermind'){toast('Pesos smí vynulovat jen Boss (Mastermind)','error');return;}
  var s=psum(),bal=s.P.i-s.P.o;
  function go(){
    var me=getMember();
    if(!me||me.position!=='Mastermind')return;
    var all=plog(),pesos=all.filter(function(x){return x.cur==='P';});
    var ar=L('acctarchive',[]);
    ar.push({date:nowStr(),by:me.displayName,balance:bal,log:pesos});
    DB.set('acctarchive',ar.slice(-10));
    DB.set('acctlog',all.filter(function(x){return x.cur!=='P';}));
    DB.set('acctbase',{P:0,by:me.displayName,date:nowStr()});
    addLog('acct',me.displayName+' vynuloval pesos (původní zůstatek '+fmtP(bal)+').',{
      embed:rich(C_RED,'🔄 PESOS VYNULOVÁNY',null,[['👤 Boss',me.displayName],['↩ Původní zůstatek',fmtP(bal)],['🏦 Nový zůstatek',fmtP(0)]],{by:me.displayName})});
    toast('Pesos vynulovány ✓','success');
    lastSig='';render(true);try{renderAdminFinance();}catch(e){}
  }
  if(typeof window.tscDialog==='function')
    window.tscDialog({title:'⚠ VYNULOVAT PESOS?',text:'Zůstatek <b>'+fmtP(bal)+'</b> se nastaví na 0 a historie pesos se smaže.<div class="tsc-sub">Staré záznamy se uloží do zálohy (acctarchive).</div>',ok:'VYNULOVAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Vynulovat pesos?'))go();
}
function render(force){
  var m=getMember(),host=$('mt-finance');if(!m||!host)return;
  build();var body=$('f2Body');if(!body)return;
  var bank=$('bankCardM');
  var sig=tab+'|'+['finance','finsettings','acctlog','acctbase','incomes','warehouse'].map(function(k){return JSON.stringify(DB.cache[k]||'');}).join('|');
  var a=document.activeElement;
  if(!force&&(sig===lastSig||(a&&body.contains(a)&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))))return;
  lastSig=sig;
  var keep={};KEEP.forEach(function(id){var e=$(id);if(e)keep[id]=e.type==='checkbox'?e.checked:e.value;});
  if(bank&&bank.parentNode!==host){host.appendChild(bank);bank.style.display='none';}
  body.innerHTML=tab==='fee'?vFee(m):tab==='usd'?vUsd(m):vOver(m);
  KEEP.forEach(function(id){var e=$(id);if(e&&id in keep){if(e.type==='checkbox')e.checked=keep[id];else e.value=keep[id];}});
  document.querySelectorAll('#fin2Root .f3-seg button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-t')===tab);});
  if(tab==='fee'&&bank){var slot=$('f2Bank');if(slot){slot.appendChild(bank);bank.style.display='';}}
}
var _prev=window.renderMyFinance;
window.renderMyFinance=function(){var r=typeof _prev==='function'?_prev.apply(this,arguments):undefined;try{render(true);}catch(e){console.error('fin3',e);}return r;};
setInterval(function(){if(!document.hidden&&getMember()&&$('mt-finance')&&$('mt-finance').classList.contains('active'))try{render();}catch(e){console.error(e);}},1500);
})();

/* ===== BEZPEČNOST 1: Discord přes server + settings jen pro adminy ===== */
(function(){
'use strict';
var _get=DB.get,_set=DB.set,_sd=DB.setDefault;
function meNow(){var ms=_get.call(DB,'members')||[];return ms.filter(function(m){return m.id===currentMemberId;})[0]||null;}
function admin(){var m=meNow();return !!m&&!!m.adminAccess;}

/* člen vidí z nastavení jen ID role Member */
DB.get=function(k){
  if(k==='settings'&&!admin()){var p=_get.call(DB,'pubcfg')||{};return {memberRoleId:p.memberRoleId||''};}
  return _get.apply(this,arguments);
};
/* admin ukládá nastavení → zrcadlí se veřejná část */
DB.set=function(k,v){
  var r=_set.apply(this,arguments);
  if(k==='settings'&&v&&typeof v==='object'){
    var id=String(v.memberRoleId||''),cur=_get.call(DB,'pubcfg')||{};
    if(cur.memberRoleId!==id)_set.call(DB,'pubcfg',{memberRoleId:id});
  }
  return r;
};
/* člen nesmí zakládat výchozí settings (po zapnutí RLS by to hlásilo chybu ukládání) */
DB.setDefault=function(k){if(k==='settings')return;return _sd.apply(this,arguments);};

/* jednorázová migrace: admin po přihlášení vytvoří pubcfg ze stávajících nastavení */
setInterval(function(){
  if(document.hidden||!currentMemberId||!admin())return;
  var s=_get.call(DB,'settings');if(!s||typeof s!=='object')return;
  var id=String(s.memberRoleId||''),cur=_get.call(DB,'pubcfg')||{};
  if(cur.memberRoleId!==id)_set.call(DB,'pubcfg',{memberRoleId:id});
},4000);

/* Discord jde přes /api/discord — webhook URL klient nikdy nevidí */
window.sendToDiscord=function(type,msg,opts){
  opts=opts||{};
  if(!tscToken)return;
  var payload={type:type,msg:String(msg==null?'':msg),time:nowStr(),opts:{
    embed:opts.embed,extraEmbeds:opts.extraEmbeds,embedTitle:opts.embedTitle,
    img:opts.img?absImg(opts.img):'',extraPing:opts.extraPing||'',
    noPing:!!opts.noPing,private:!!opts.private,pingCat:opts.pingCat||''}};
  try{
    fetch('/api/discord',{method:'POST',keepalive:true,
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+tscToken},
      body:JSON.stringify(payload)}).catch(function(){});
  }catch(e){}
};
})();

/* ===== FINANCE: celkový zůstatek frakce viditelný pro všechny členy ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function fmtP(n){return Number(r2(n)).toLocaleString('cs-CZ')+' ₱';}

if(!$('f3TotalCss')){
  var st=document.createElement('style');st.id='f3TotalCss';
  st.textContent=
   '.f3-total{display:grid;grid-template-columns:1fr;gap:1rem}'+
   '.f3-total .col small{display:block;font-size:.68rem;letter-spacing:.2em;color:var(--text)}'+
   'html body .f3-total .f3-big{font-size:2.4rem}'+
   '.f3-total .sub{font-size:.72rem;color:var(--muted);margin-top:.2rem;line-height:1.4}'+
   '.f3-total .ttl{grid-column:1/-1;font-size:.72rem;font-weight:600;letter-spacing:.2em;color:var(--acc)}'+
   '@media(max-width:700px){.f3-total{grid-template-columns:1fr}}';
  document.head.appendChild(st);
}

function balances(){
  var log=DB.get('acctlog');log=Array.isArray(log)?log:[];
  var base=DB.get('acctbase'),p=(base&&typeof base.P==='number')?base.P:0,outD=0;
  log.forEach(function(x){
    var a=num(x.amount),o=x.type==='out';
    if(x.cur==='P')p+=o?-a:a;
    else if(o)outD+=a;
  });
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var inc=(DB.get('incomes')||[]).filter(function(i){return i.status==='confirmed';});
  var pay=(fin.payments||[]).reduce(function(s,x){return s+num(x.amount);},0);
  var incS=inc.reduce(function(s,x){return s+num(x.amount);},0);
  var exp=(fin.expenses||[]).reduce(function(s,x){return s+num(x.amount);},0);
  return {P:r2(p),D:r2(pay+incS-exp-outD),pay:pay,inc:incS,exp:exp,outD:outD};
}

function paint(){
  var host=$('f2Body');if(!host||!getMember())return;
  var b=document.querySelector('#fin2Root .f3-seg button.on');
  var tab=b?b.getAttribute('data-t'):'';
  var ex=$('f3Total');
  if(tab!=='over'&&tab!=='usd'){if(ex)ex.remove();return;}
  var v=balances();
  var h='<div class="ttl">🏦 CELKOVÝ ZŮSTATEK FRAKCE</div>'+
    '<div class="col"><small>$ KASA (DOLARY)</small><span class="f3-big'+(v.D<0?' neg':'')+'">'+money(v.D)+'</span>'+
    '<div class="sub">příspěvky '+money(r2(v.pay))+' + příjmy '+money(r2(v.inc))+' − výdaje '+money(r2(v.exp))+' − výběry '+money(r2(v.outD))+'</div></div>';
  if(ex&&ex.dataset.h===h&&host.firstChild===ex)return;
  if(ex)ex.remove();
  ex=document.createElement('div');ex.id='f3Total';ex.className='f3-hero f3-total';ex.dataset.h=h;ex.innerHTML=h;
  host.insertBefore(ex,host.firstChild);
}
setInterval(function(){if(!document.hidden)try{paint();}catch(e){console.error('f3total',e);}},700);
})();

/* ===== VÝROBA: „Obnovit výchozí itemy“ jen pro adminy ===== */
(function(){
'use strict';

/* 1) pojistka: funkci nespustí nikdo bez admin přístupu */
var _reset=window.vyResetItems;
if(typeof _reset==='function'){
  window.vyResetItems=function(){
    if(!isAdmin()){
      toast('Výchozí itemy smí obnovit jen admin','error');
      return;
    }
    return _reset.apply(this,arguments);
  };
}

/* 2) tlačítko se členům schová (hledá se podle onclick) */
function paint(){
  var btn=document.querySelector('#vyRoot button[onclick*="vyResetItems"]');
  if(!btn)return;
  var show=!!getMember()&&isAdmin();
  var want=show?'':'none';
  if(btn.style.display!==want)btn.style.display=want;
}
setInterval(function(){if(!document.hidden)try{paint();}catch(e){}},700);
})();

/* ===== FINANCE: výběr v dolarech (jako u pesos) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
var CATS=[['Nákup','🧾'],['Výplata','💼'],['Zakázka','📦'],['Převod','🔁'],['Jiné','✨']];
var cat='Nákup',draft={a:'',n:'',p:false};

function logs(){var a=DB.get('acctlog');return Array.isArray(a)?a:[];}
function dBal(){
  var fin=DB.get('finance')||{payments:[],expenses:[]};
  var inc=(DB.get('incomes')||[]).filter(function(i){return i.status==='confirmed';});
  var s=0;
  (fin.payments||[]).forEach(function(x){s+=num(x.amount);});
  inc.forEach(function(x){s+=num(x.amount);});
  (fin.expenses||[]).forEach(function(x){s-=num(x.amount);});
  logs().forEach(function(x){if(x.cur==='D'&&x.type==='out')s-=num(x.amount);});
  return r2(s);
}

function rows(){
  var me=getMember();
  var arr=logs().filter(function(x){return x.cur==='D'&&x.type==='out';})
    .sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,30);
  if(!arr.length)return '<div class="f3-empty">Zatím žádné výběry v dolarech</div>';
  return arr.map(function(x){
    var del=me&&(isAdmin()||x.memberId===me.id);
    return '<div class="f3-tx out"><span class="f3-ic">↑</span><span class="m">'+esc(x.cat||'Výdej')+' · '+esc(x.memberName||'?')+
      '<small>'+esc([x.date,x.note].filter(Boolean).join(' · '))+'</small></span><span class="a">−'+money(r2(num(x.amount)))+'</span>'+
      (del?'<button class="f3-x" title="Smazat" data-a="pdel" data-id="'+esc(x.id)+'">✕</button>':'')+'</div>';
  }).join('');
}

function panelHtml(){
  return '<div class="f3-h">$ VÝBĚR Z KASY</div>'+
    '<div class="f3-card"><div class="smsg" style="color:var(--text);margin-bottom:.4rem">Aktuálně v kase: <b>'+money(dBal())+'</b></div>'+
    '<div class="f3-amt"><span>$</span><input type="number" id="f3d-a" min="0" step="any" placeholder="0" inputmode="decimal"/></div>'+
    '<div class="f3-chips">'+CATS.map(function(c){return '<button type="button" class="f3-chip'+(cat===c[0]?' on':'')+'" data-dc="'+c[0]+'">'+c[1]+' '+c[0]+'</button>';}).join('')+'</div>'+
    '<input type="text" id="f3d-n" class="f3-note" maxlength="120" placeholder="DŮVOD VÝBĚRU * (povinné) — např. nákup surovin"/>'+
    '<button type="button" class="f3-btn wide" id="f3d-go">Zapsat výběr</button>'+
    '<div class="f3-foot"><label class="ping-chk"><input type="checkbox" id="f3d-p"/><span>🔔 Označit Member</span></label><span id="f3d-st" class="smsg"></span></div></div>'+
    '<div class="f3-h">VÝBĚRY V DOLARECH</div><div id="f3d-list">'+rows()+'</div>';
}

function paint(){
  var body=$('f2Body');if(!body||!getMember())return;
  var b=document.querySelector('#fin2Root .f3-seg button.on');
  var tab=b?b.getAttribute('data-t'):'';
  var ex=$('f3dBox');
  if(tab!=='usd'){if(ex)ex.remove();return;}
  var a=document.activeElement;
  if(ex&&ex.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;   // nepřepisovat při psaní
  var h=panelHtml();
  if(ex&&ex.dataset.h===h&&ex.parentNode===body)return;
  if(ex)ex.remove();
  ex=document.createElement('div');ex.id='f3dBox';ex.dataset.h=h;
  ex.style.cssText='display:flex;flex-direction:column;gap:1rem';
  ex.innerHTML=h;
  var card=body.querySelector('.f3-card');
  if(card)card.after(ex);else body.appendChild(ex);
  $('f3d-a').value=draft.a;$('f3d-n').value=draft.n;$('f3d-p').checked=draft.p;
  $('f3d-a').oninput=function(){draft.a=this.value;};
  $('f3d-n').oninput=function(){draft.n=this.value;};
  $('f3d-p').onchange=function(){draft.p=this.checked;};
  $('f3d-go').onclick=add;
}

document.addEventListener('click',function(e){
  var c=e.target.closest&&e.target.closest('[data-dc]');
  if(!c)return;
  cat=c.getAttribute('data-dc');
  var ex=$('f3dBox');if(ex)ex.dataset.h='';
  var box=ex;if(box){box.querySelectorAll('[data-dc]').forEach(function(x){x.classList.toggle('on',x===c);});}
});

function add(){
  var m=getMember();if(!m)return;
  var st=$('f3d-st'),amount=num($('f3d-a').value),note=$('f3d-n').value.trim();
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  if(!amount){err('// ZADEJ ČÁSTKU');return;}
  if(note.length<3){err('// U VÝBĚRU JE POVINNÝ DŮVOD');$('f3d-n').focus();return;}
  var bal=dBal();
  if(amount>bal){err('// V KASE JE JEN '+money(bal));return;}
  var arr=logs();
  arr.push({id:uid(),type:'out',cur:'D',amount:amount,cat:cat,note:note,memberId:m.id,memberName:m.displayName,date:nowStr(),ts:Date.now()});
  if(arr.length>3000)arr=arr.slice(-3000);
  DB.set('acctlog',arr);
  var after=dBal();
  addLog('acct',m.displayName+' vybral z kasy '+money(amount)+' ('+cat+', '+note+'). Zůstatek kasy: '+money(after)+'.',{
    extraPing:pingBox('f3d-p'),
    embed:rich(C_ORANGE,'$ VÝBĚR Z KASY',note,[['👤 Člen',m.displayName],['🏷 Kategorie',cat],['💰 Částka',money(amount)],['🏦 Zůstatek kasy',money(after)]],{by:m.displayName})});
  draft={a:'',n:'',p:false};
  toast('Výběr zapsán ✓','success');
  var ex=$('f3dBox');if(ex)ex.remove();
  try{renderAdminFinance();}catch(e){}
  paint();
}
setInterval(function(){if(!document.hidden)try{paint();}catch(e){console.error('usd-out',e);}},700);
})();

/* ===== VÁNOČNÍ MOTIV (zapíná/vypíná jen člen s Discord ID 726173849678512151) ===== */
(function(){
'use strict';
var OWNER_DC='726173849678512151',LS='tsc_xmas';
function $(id){return document.getElementById(id);}
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── styl ── */
if(!$('xmasCss')){
  var st=document.createElement('style');st.id='xmasCss';
  st.textContent=
  'html.xmas{--corner:linear-gradient(#c0392b,#c0392b)}'+
  'html.xmas .nb.active,html.xmas #adminScreen .nb.active{background:linear-gradient(90deg,rgba(192,57,43,.28),transparent)!important;color:#ff8a7a!important}'+
  'html.xmas .nb.active .ni{color:#ff8a7a!important}'+
  'html.xmas .nb:hover{color:#6fdc9a!important}'+
  'html.xmas .ph::before{background:#c0392b!important}'+
  'html.xmas .ph::after,html.xmas #adminScreen .ph::after{background:linear-gradient(90deg,transparent,#c0392b,#27ae60,#c0392b,transparent)!important}'+
  'html.xmas .btn-acc{border-color:#c0392b!important;color:#ff8a7a!important}'+
  'html.xmas .btn-acc::before{background:#c0392b!important}'+
  'html.xmas .btn-acc:hover{color:#fff!important}'+
  'html.xmas .wf.active,html.xmas .ttab.active{border-color:#27ae60!important;color:#6fdc9a!important;background:rgba(39,174,96,.12)!important}'+
  'html.xmas .sidebar::after{background:linear-gradient(180deg,transparent,#c0392b 25%,#27ae60 75%,transparent)!important}'+
  'html.xmas .sb-logo::before{content:"🎄";margin-right:.45rem;font-size:1.1em}'+
  'html.xmas .board-post{border-left-color:#27ae60!important}'+
  '#xmasLights{position:fixed;top:0;left:0;right:0;height:10px;z-index:9996;pointer-events:none;'+
    'background:'+
    'radial-gradient(circle at 10px 6px,#e74c3c 3.5px,transparent 4.5px) 0 0/80px 10px repeat-x,'+
    'radial-gradient(circle at 30px 6px,#f1c40f 3.5px,transparent 4.5px) 0 0/80px 10px repeat-x,'+
    'radial-gradient(circle at 50px 6px,#2ecc71 3.5px,transparent 4.5px) 0 0/80px 10px repeat-x,'+
    'radial-gradient(circle at 70px 6px,#3498db 3.5px,transparent 4.5px) 0 0/80px 10px repeat-x,'+
    'linear-gradient(#2a2a2a,#2a2a2a) 0 2px/100% 1px no-repeat;'+
    'filter:drop-shadow(0 0 4px rgba(255,255,255,.35));animation:xmTw 2.4s ease-in-out infinite}'+
  '@keyframes xmTw{0%,100%{opacity:1}50%{opacity:.55}}'+
  '#xmasSnow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9995}'+
  '.xm-banner{margin:.9rem 1.2rem 0;padding:.7rem 1.1rem;text-align:center;font-size:1rem;color:#f3ead0;letter-spacing:.06em;'+
    'border:1px solid #7f1900;border-left:4px solid #c0392b;border-right:4px solid #27ae60;background:linear-gradient(90deg,rgba(192,57,43,.14),rgba(39,174,96,.14))}'+
  '.xm-banner b{color:#ff8a7a}'+
  '@media(max-width:700px){.xm-banner{margin:.7rem .7rem 0;font-size:.88rem}}'+
  '@media(prefers-reduced-motion:reduce){#xmasLights{animation:none}}';
  document.head.appendChild(st);
}

/* ── konfigurace ── */
function isOwner(){var m=getMember();return !!m&&String(m.discordId||'')===OWNER_DC;}
function cfg(){var c=DB.get('xmasCfg')||{};return {on:!!c.on,snow:c.snow!==false,lights:c.lights!==false,banner:c.banner!==false};}
function loaded(){return !!DB.cache&&DB.cache.members!==undefined;}
function lsGet2(){try{return JSON.parse(localStorage.getItem(LS)||'null');}catch(e){return null;}}
function lsSet2(c){try{localStorage.setItem(LS,JSON.stringify(c));}catch(e){}}
function effective(){
  if(loaded()){var c=cfg();lsSet2(c);return c;}      /* po načtení dat platí ta z databáze */
  return lsGet2()||{on:false};                        /* před přihlášením: poslední známá */
}

/* ── sníh ── */
var cv=null,cx=null,flakes=[],W=0,H=0,D=1,running=false;
function size(){D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;cx.setTransform(D,0,0,D,0,0);}
function snowOn(){
  if(cv||reduce)return;
  cv=document.createElement('canvas');cv.id='xmasSnow';document.body.appendChild(cv);cx=cv.getContext('2d');size();
  var n=Math.round(Math.min(110,Math.max(45,innerWidth/14)));flakes=[];
  for(var i=0;i<n;i++)flakes.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*2.4+.8,v:Math.random()*.9+.35,p:Math.random()*6.28,a:Math.random()*.5+.4});
  if(!running){running=true;requestAnimationFrame(loop);}
}
function snowOff(){if(cv){cv.remove();cv=null;cx=null;}}
function loop(t){
  if(!cv){running=false;return;}
  cx.clearRect(0,0,W,H);
  flakes.forEach(function(f){
    f.y+=f.v;f.x+=Math.sin(t/1500+f.p)*.35;
    if(f.y>H+5){f.y=-5;f.x=Math.random()*W;}
    if(f.x>W+5)f.x=-5;else if(f.x<-5)f.x=W+5;
    cx.beginPath();cx.fillStyle='rgba(255,255,255,'+f.a+')';cx.arc(f.x,f.y,f.r,0,6.283);cx.fill();
  });
  requestAnimationFrame(loop);
}
addEventListener('resize',function(){if(cv)size();});

/* ── světýlka + banner ── */
function lightsSet(on){
  var el=$('xmasLights');
  if(on&&!el){el=document.createElement('div');el.id='xmasLights';document.body.appendChild(el);}
  else if(!on&&el)el.remove();
}
function daysText(){
  var n=new Date(),y=n.getFullYear(),m=n.getMonth(),d=n.getDate();
  if(m===11&&d===24)return 'Dnes je <b>Štědrý den</b> 🎄';
  if(m===11&&(d===25||d===26))return '<b>Veselé Vánoce</b> 🎁';
  var t=new Date(y,11,24),today=new Date(y,m,d);
  if(today>t)t=new Date(y+1,11,24);
  var k=Math.round((t-today)/864e5);
  return 'Do Štědrého dne zbývá <b>'+k+' '+(k===1?'den':(k>=2&&k<=4?'dny':'dní'))+'</b> 🎅';
}
function bannerSet(on){
  var el=$('xmasBanner'),ph=document.querySelector('#mt-board .ph');
  if(!on||!ph){if(el)el.remove();return;}
  if(!el){el=document.createElement('div');el.id='xmasBanner';el.className='xm-banner';}
  if(el.previousElementSibling!==ph)ph.after(el);
  var h='🎄 Přejeme všem v crew krásné svátky — '+daysText();
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;}
}

/* ── použití ── */
function apply(){
  var c=effective(),on=!!c.on;
  document.documentElement.classList.toggle('xmas',on);
  if(on&&c.snow!==false)snowOn();else snowOff();
  lightsSet(on&&c.lights!==false);
  bannerSet(on&&c.banner!==false&&!!getMember());
}
apply();
setInterval(function(){try{apply();}catch(e){console.error('xmas',e);}},1000);

/* ── panel v Administraci → Nastavení (jen vlastník) ── */
function renderPanel(){
  var host=$('at-settings'),p=$('xmasPanel');
  if(!host)return;
  if(!isOwner()){if(p)p.remove();return;}
  if(!p){
    p=document.createElement('div');p.id='xmasPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
    host.appendChild(p);
    p.addEventListener('change',function(e){
      if(!isOwner()){toast('Vánoční motiv smí měnit jen určený člen','error');return;}
      var t=e.target,k=t.getAttribute('data-x');if(!k)return;
      var c=cfg();c[k]=t.checked;
      DB.set('xmasCfg',c);
      addLog('sys',getMember().displayName+' '+(k==='on'?(c.on?'ZAPNUL':'VYPNUL')+' vánoční motiv.':'upravil vánoční motiv.'),{noDiscord:true});
      toast(k==='on'?(c.on?'🎄 Vánoční motiv zapnut':'Vánoční motiv vypnut'):'Nastavení uloženo','success');
      apply();renderPanel();
    });
  }
  if(p.contains(document.activeElement))return;
  var c=cfg(),dis=c.on?'':' disabled';
  p.innerHTML='<div class="fp-title">// 🎄 VÁNOČNÍ MOTIV</div>'+
    '<div class="iw" style="padding:.4rem .8rem;margin-bottom:.8rem"><label class="ping-chk"><input type="checkbox" data-x="on"'+(c.on?' checked':'')+'/><span><b>Vánoční motiv zapnutý</b> (platí pro všechny členy)</span></label></div>'+
    '<div class="pick-list" style="max-height:none;opacity:'+(c.on?1:.45)+'">'+
      '<label class="pick-item"><input type="checkbox" data-x="snow"'+(c.snow?' checked':'')+dis+'/><span>❄ Padající sníh</span></label>'+
      '<label class="pick-item"><input type="checkbox" data-x="lights"'+(c.lights?' checked':'')+dis+'/><span>💡 Světýlka nahoře</span></label>'+
      '<label class="pick-item"><input type="checkbox" data-x="banner"'+(c.banner?' checked':'')+dis+'/><span>🎅 Pruh s odpočtem na Oznámeních</span></label></div>'+
    '<div class="rx-hint" style="margin:.6rem 0 0">Tento panel vidí jen člen s Discord ID '+OWNER_DC+'. Členům, kteří mají zapnuté snížené animace v systému, se sníh a blikání nezobrazí.</div>';
}
var _rs=window.renderSettings;
if(typeof _rs==='function')window.renderSettings=function(){
  var r=_rs.apply(this,arguments);
  try{renderPanel();}catch(e){console.error(e);}
  return r;
};
})();

/* ===== VÁNOČNÍ MOTIV 2.0 (vlož ZA původní vánoční blok) ===== */
(function(){
'use strict';
var OWNER_DC='726173849678512151',LS2='tsc_xmas2';
function $(id){return document.getElementById(id);}
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var DEF={garland:true,caps:true,advent:true,sound:true,wind:true,login:true,autoOff:true,preview:false,intensity:'normal'};

function loaded(){return !!DB.cache&&DB.cache.members!==undefined;}
function isOwner(){var m=getMember();return !!m&&String(m.discordId||'')===OWNER_DC;}
function lsj(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function base(){return loaded()?(DB.get('xmasCfg')||{}):(lsj('tsc_xmas')||{});}
function c2(){
  var c;
  if(loaded()){c=Object.assign({},DEF,DB.get('xmasCfg2')||{});try{localStorage.setItem(LS2,JSON.stringify(c));}catch(e){}}
  else c=Object.assign({},DEF,lsj(LS2)||{});
  return c;
}

/* ───────── styl ───────── */
if(!$('xmas2Css')){
  var st=document.createElement('style');st.id='xmas2Css';
  st.textContent=
  'html.xm-garland #xmasLights{display:none!important}'+
  'html.xm2snow #xmasSnow{display:none!important}'+
  '#xmasGarland{position:fixed;top:0;left:0;width:100%;height:36px;z-index:9996;pointer-events:none}'+
  '#xmasGarland path{fill:none;stroke:#1d1d1d;stroke-width:1.8}'+
  '.xg-b{fill:var(--c);animation:xgB 2.2s ease-in-out infinite}'+
  '@keyframes xgB{0%,100%{opacity:1;filter:drop-shadow(0 0 5px var(--c))}50%{opacity:.4;filter:none}}'+
  '#xmasSnow2{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9995}'+
  /* sněhové čepice na kartách */
  'html.xm-caps .dc,html.xm-caps .board-post,html.xm-caps .form-panel,html.xm-caps .wh2-card,html.xm-caps .ev-card,html.xm-caps .st-box,html.xm-caps .heist-card,html.xm-caps .task-card{position:relative}'+
  'html.xm-caps .dc::before,html.xm-caps .board-post::before,html.xm-caps .form-panel::before,html.xm-caps .wh2-card::before,html.xm-caps .ev-card::before,html.xm-caps .st-box::before,html.xm-caps .heist-card::before,html.xm-caps .task-card::before{'+
    'content:"";position:absolute;left:6px;right:6px;top:-5px;height:8px;pointer-events:none;z-index:2;opacity:.94;'+
    'background:radial-gradient(circle at 9px 5px,#fff 4.2px,transparent 4.8px) 0 0/24px 8px repeat-x,radial-gradient(circle at 20px 4px,#e6eef6 3.2px,transparent 3.8px) 0 0/24px 8px repeat-x,linear-gradient(#fff,#fff) 0 5px/100% 3px no-repeat;border-radius:4px}'+
  'html.xmas .toast{border-left-color:#c0392b!important;border-right:3px solid #27ae60!important}'+
  'html.xmas .modal-box,html.xmas .sel-box{box-shadow:0 0 0 1px rgba(192,57,43,.35),0 0 38px -14px #27ae60!important}'+
  /* přihlášení */
  '.xm-login{margin:.2rem 0 .5rem;font-size:1.6rem;letter-spacing:.5rem}'+
  '.xm-login span{display:inline-block;animation:xmTw2 2.2s ease-in-out infinite}'+
  '.xm-login span:nth-child(2n){animation-delay:.5s}.xm-login span:nth-child(3n){animation-delay:1s}'+
  '.xm-login small{display:block;margin-top:.3rem;font-size:.65rem;letter-spacing:.4em;color:#ff8a7a}'+
  '@keyframes xmTw2{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(-4px);opacity:.6}}'+
  /* adventní kalendář */
  '.adv{margin:.9rem 1.2rem 0;padding:1rem 1.1rem;border:1px solid #7f1900;border-top:2px solid #c0392b;background:linear-gradient(160deg,rgba(192,57,43,.1),rgba(39,174,96,.08)),var(--card)}'+
  '.adv-t{display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;margin-bottom:.7rem;font-size:.72rem;font-weight:600;letter-spacing:.2em;color:#ff8a7a}'+
  '.adv-t span{color:var(--text);letter-spacing:.08em;font-weight:400;font-size:.8rem}'+
  '.adv-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:.4rem}'+
  '.adv-d{aspect-ratio:1;border:1px solid var(--brite);background:var(--surf);color:var(--textb);font-size:1.05rem;font-weight:700;cursor:pointer;position:relative;transition:transform .15s,border-color .15s}'+
  '.adv-d:hover:not(:disabled){transform:translateY(-2px);border-color:#27ae60}'+
  '.adv-d.today{border-color:#f1c40f;box-shadow:0 0 14px -3px #f1c40f;animation:xmTw2 1.8s ease-in-out infinite}'+
  '.adv-d.open{background:rgba(39,174,96,.16);border-color:#27ae60;color:#6fdc9a}'+
  '.adv-d:disabled{opacity:.35;cursor:not-allowed}'+
  '.adv-d i{position:absolute;right:2px;top:0;font-style:normal;font-size:.7rem}'+
  '@media(max-width:700px){.adv{margin:.7rem .7rem 0}.adv-g{grid-template-columns:repeat(6,1fr)}}'+
  '@media(prefers-reduced-motion:reduce){.xg-b,.xm-login span,.adv-d.today{animation:none}}';
  document.head.appendChild(st);
}

/* ───────── sníh s vrstvami, větrem a vločkami ───────── */
var sc=null,sx=null,fl=[],sW=0,sH=0,sKey='',wind=0,mx=.5;
addEventListener('pointermove',function(e){if(e.pointerType!=='touch')mx=e.clientX/Math.max(1,innerWidth);},{passive:true});
function sSize(){var d=Math.min(2,devicePixelRatio||1);sW=innerWidth;sH=innerHeight;sc.width=sW*d;sc.height=sH*d;sx.setTransform(d,0,0,d,0,0);}
function snowStop(){if(sc){sc.remove();sc=null;sx=null;}sKey='';document.documentElement.classList.remove('xm2snow');}
function snowStart(intens){
  if(reduce)return;
  if(sc&&sKey===intens)return;
  snowStop();sKey=intens;
  sc=document.createElement('canvas');sc.id='xmasSnow2';document.body.appendChild(sc);sx=sc.getContext('2d');sSize();
  var k={low:.5,normal:1,high:1.9}[intens]||1,n=Math.round(Math.min(220,Math.max(40,innerWidth/11))*k);
  fl=[];
  for(var i=0;i<n;i++){var z=Math.random();
    fl.push({x:Math.random()*sW,y:Math.random()*sH,z:z,r:.7+z*2.7,v:.3+z*1.1,p:Math.random()*6.28,a:.3+z*.6,sw:.2+Math.random()*.5,rot:Math.random()*6.28});}
  document.documentElement.classList.add('xm2snow');
  requestAnimationFrame(sLoop);
}
function sLoop(t){
  if(!sc)return;
  var o=c2(),gust=Math.sin(t/4000)*.4+Math.sin(t/1700)*.15,target=gust+(o.wind?(mx-.5)*1.6:0);
  wind+=(target-wind)*.02;
  sx.clearRect(0,0,sW,sH);
  for(var i=0;i<fl.length;i++){
    var f=fl[i];
    f.y+=f.v;f.x+=wind*(.4+f.z)+Math.sin(t/1500+f.p)*f.sw*.5;f.rot+=.01;
    if(f.y>sH+8){f.y=-8;f.x=Math.random()*sW;}
    if(f.x>sW+8)f.x=-8;else if(f.x<-8)f.x=sW+8;
    sx.fillStyle='rgba(255,255,255,'+f.a+')';sx.strokeStyle='rgba(255,255,255,'+f.a+')';
    if(f.r>2.9){                                   // velké = šestiramenné vločky
      sx.lineWidth=.9;sx.beginPath();
      for(var a=0;a<3;a++){var an=f.rot+a*1.0472,dx=Math.cos(an)*f.r*1.6,dy=Math.sin(an)*f.r*1.6;sx.moveTo(f.x-dx,f.y-dy);sx.lineTo(f.x+dx,f.y+dy);}
      sx.stroke();
    }else{sx.beginPath();sx.arc(f.x,f.y,f.r,0,6.283);sx.fill();}
  }
  requestAnimationFrame(sLoop);
}
addEventListener('resize',function(){if(sc)sSize();});

/* ───────── girlanda s blikajícími žárovkami ───────── */
var COLS=['#e74c3c','#f1c40f','#2ecc71','#3498db','#e056fd','#ff9f43'];
function garlandSet(on){
  var el=$('xmasGarland');
  if(!on){if(el)el.remove();return;}
  var w=innerWidth;
  if(el&&el.dataset.w===String(w))return;
  if(el)el.remove();
  var seg=Math.max(70,Math.min(110,w/10)),n=Math.ceil(w/seg),d='M0,2',b='',idx=0;
  for(var i=0;i<n;i++){
    var x0=i*seg,x1=x0+seg,cx=x0+seg/2,cy=26;
    d+=' Q'+cx+','+cy+' '+x1+',2';
    [.2,.5,.8].forEach(function(t){
      var u=1-t,x=u*u*x0+2*u*t*cx+t*t*x1,y=u*u*2+2*u*t*cy+t*t*2,c=COLS[idx%COLS.length];
      b+='<rect x="'+(x-2)+'" y="'+(y-1)+'" width="4" height="5" fill="#2b2b2b"/>'+
         '<circle class="xg-b" cx="'+x+'" cy="'+(y+8.5)+'" r="4.4" style="--c:'+c+';animation-delay:'+((idx*.37)%2.2)+'s"/>';
      idx++;
    });
  }
  el=document.createElement('div');el.id='xmasGarland';el.dataset.w=String(w);
  el.innerHTML='<svg width="'+w+'" height="36" viewBox="0 0 '+w+' 36"><path d="'+d+'"/>'+b+'</svg>';
  document.body.appendChild(el);
}

/* ───────── přihlašovací obrazovka ───────── */
function loginSet(on){
  var wrap=document.querySelector('#selectScreen .sel-wrap'),el=$('xmLogin');
  if(!on||!wrap){if(el)el.remove();return;}
  if(el)return;
  el=document.createElement('div');el.id='xmLogin';el.className='xm-login';
  el.innerHTML='<span>🎄</span><span>❄</span><span>🎁</span><span>❄</span><span>🎄</span><small>VESELÉ VÁNOCE</small>';
  var logo=wrap.querySelector('.sel-logo');wrap.insertBefore(el,logo||wrap.firstChild);
}

/* ───────── rolničkový zvuk upozornění ───────── */
var _beep=window.notifBeep;
window.notifBeep=function(){
  var on=document.documentElement.classList.contains('xmas')&&c2().sound;
  if(!on||typeof _beep!=='function'&&!on)return typeof _beep==='function'?_beep.apply(this,arguments):undefined;
  try{
    if(localStorage.getItem('tsc_mute')==='1')return;
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    var ac=window._tscAC||(window._tscAC=new C());if(ac.state==='suspended')ac.resume();
    [[1568,0],[2093,.1],[1976,.2],[2637,.32]].forEach(function(n){
      [1,2.76].forEach(function(mul,k){
        var o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=n[0]*mul;o.connect(g);g.connect(ac.destination);
        var t=ac.currentTime+n[1],v=k?.025:.07;
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.55);
        o.start(t);o.stop(t+.6);
      });
    });
  }catch(e){}
};

/* ───────── úvodní uvítání ───────── */
new MutationObserver(function(list){
  if(!document.documentElement.classList.contains('xmas'))return;
  list.forEach(function(m){m.addedNodes.forEach(function(n){
    if(n.nodeType===1&&n.id==='wowIntro'){var h=n.querySelector('.wi-hi');if(h)h.textContent='Veselé Vánoce 🎄,';}
  });});
}).observe(document.body,{childList:true});

/* klik na logo = zlatý déšť */
document.addEventListener('click',function(e){
  if(!document.documentElement.classList.contains('xmas'))return;
  if(e.target.closest&&e.target.closest('.sb-logo')&&typeof window.tscBurst==='function')window.tscBurst();
});

/* ───────── adventní kalendář ───────── */
var MSG=[
 'Začíná prosinec. Dej si horký čaj a zkontroluj sklad. 🍵','Kdo smí vzít poslední kus ze skladu? Nikdo. I o Vánocích. 📦','Připomínka: příspěvek se platí i v adventu. 💵',
 'Dneska se nese v duchu úklidu skladu. Žádné rozházené bedny.','První adventní týden za námi. Dobrá práce, crew!','Mikuláš už byl. Kdo dostal uhlí? 😈',
 'Tip: Ctrl + K najde cokoli, i dárek pro kolegu.','Dnes pochval někoho z crew. Zasloužil si to. ⭐','Doplň zásoby dřív, než vyprodají všechno.',
 'Vánoční hádanka: co mají společného heist a stromeček? Obojí se musí dobře naplánovat. 🎄','Kdo zítra přijde na akci, dostane virtuální cukroví. 🍪','Dnes je den dobrých úniků. Zkontroluj únikovky.',
 'Polovina prosince. Sníh padá, lootu přibývá. ❄','Zkontroluj vysílačky, ať ti nic neuteče.','Dnes nikomu nezávidíme. Ani lepšímu autu v Boostingu.',
 'Trocha klidu před svátky: nic se nemusí stihnout hned.','Poděkuj vedení, má práce víc, než je vidět. 🙏','Dnes žádný strike. Jen dobrá nálada.',
 'Tři dny do Štědrého dne. Připrav omluvenku, jestli budeš pryč. 📝','Vyměň si v crew pár slov o tom, co se letos povedlo.','Dnes ber úkoly s úsměvem. I ty urgentní.',
 'Zítra už je Štědrý den. Dárky zabaleny? 🎁','Skoro tam! Zhasni na chvíli displej a nadechni se.','🎄 ŠTĚDRÝ DEN! Přejeme všem v crew krásné Vánoce a hodně zdraví i štěstí. 🎅'
];
function advDay(o){
  var n=new Date();
  if(n.getMonth()===11&&n.getDate()<=26)return Math.min(24,n.getDate());
  return o.preview?12:0;
}
function openedList(){var m=getMember();return (m&&lsj('tsc_adv_'+m.id+'_'+new Date().getFullYear()))||[];}
function saveOpened(a){var m=getMember();if(m)try{localStorage.setItem('tsc_adv_'+m.id+'_'+new Date().getFullYear(),JSON.stringify(a));}catch(e){}}
function advSet(on,o){
  var el=$('xmasAdvent'),host=document.querySelector('#mt-board .ph'),day=on?advDay(o):0;
  if(!on||!day||!host||!getMember()){if(el)el.remove();return;}
  var op=openedList(),h=day+'|'+op.join(',');
  if(!el){el=document.createElement('div');el.id='xmasAdvent';el.className='adv';
    el.addEventListener('click',function(e){
      var b=e.target.closest('.adv-d');if(!b||b.disabled)return;
      var d=+b.getAttribute('data-d'),a=openedList();
      if(a.indexOf(d)===-1){a.push(d);saveOpened(a);}
      el.dataset.h='';
      var dlg=window.tscDialog;
      if(typeof dlg==='function')dlg({title:'🎁 DNES JE '+d+'. PROSINCE',text:esc(MSG[d-1]),ok:'DÍKY',single:true});
      else toast(MSG[d-1],'info',6000);
      if(d===24&&typeof window.tscBurst==='function')window.tscBurst();
    });}
  var anchor=$('xmasBanner')||host;
  if(el.previousElementSibling!==anchor)anchor.after(el);
  if(el.dataset.h===h)return;
  el.dataset.h=h;
  var g='';for(var d=1;d<=24;d++){
    var isO=op.indexOf(d)!==-1,future=d>day;
    g+='<button class="adv-d'+(d===day?' today':'')+(isO?' open':'')+'" data-d="'+d+'"'+(future?' disabled title="Ještě ne"':'')+'>'+d+(isO?'<i>🎁</i>':(future?'<i>🔒</i>':''))+'</button>';
  }
  el.innerHTML='<div class="adv-t">🎄 ADVENTNÍ KALENDÁŘ <span>'+(o.preview&&!(new Date().getMonth()===11)?'(náhled)':'Klikni na dnešní dvířka')+'</span></div><div class="adv-g">'+g+'</div>';
}

/* ───────── jednorázové události ───────── */
var prevOn=null;
function events(on){
  if(prevOn===false&&on&&loaded()){
    toast('🎄 Vánoční motiv zapnut','success');
    if(typeof window.tscBurst==='function')window.tscBurst();
  }
  prevOn=on;
  var n=new Date();
  if(on&&loaded()&&n.getMonth()===11&&n.getDate()>=24&&n.getDate()<=26){
    var k='tsc_xm_burst',y=String(n.getFullYear());
    try{if(localStorage.getItem(k)!==y){localStorage.setItem(k,y);toast('🎅 Veselé Vánoce, crew!','success',6000);if(typeof window.tscBurst==='function')setTimeout(window.tscBurst,600);}}catch(e){}
  }
}
/* po svátcích (po 6. 1., před 1. 11.) se motiv vypne sám, zapíše to admin */
function autoOff(){
  if(!loaded()||!getMember()||!isAdmin())return;
  var o=c2(),b=DB.get('xmasCfg')||{};
  if(!o.autoOff||!b.on)return;
  var n=new Date(),m=n.getMonth(),d=n.getDate();
  var out=(m===0&&d>6)||(m>=1&&m<=9);
  if(out){b.on=false;DB.set('xmasCfg',b);addLog('sys','Vánoční motiv se po svátcích vypnul automaticky.',{noDiscord:true});}
}

/* ───────── hlavní smyčka ───────── */
function tick(){
  var html=document.documentElement,on=html.classList.contains('xmas'),o=c2(),b=base();
  html.classList.toggle('xm-caps',on&&o.caps);
  html.classList.toggle('xm-garland',on&&b.lights!==false&&o.garland);
  if(on&&b.snow!==false)snowStart(o.intensity);else snowStop();
  garlandSet(on&&b.lights!==false&&o.garland);
  loginSet(on&&o.login);
  advSet(on&&b.banner!==false&&o.advent,o);
  events(on);
  autoOff();
}
setInterval(function(){try{tick();}catch(e){console.error('xmas2',e);}},1000);
tick();

/* ───────── panel v Nastavení (jen vlastník) ───────── */
function renderPanel(){
  var host=$('at-settings'),p=$('xmas2Panel');
  if(!host)return;
  if(!isOwner()){if(p)p.remove();return;}
  if(!p){
    p=document.createElement('div');p.id='xmas2Panel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
    host.appendChild(p);
    p.addEventListener('change',function(e){
      if(!isOwner()){toast('Vánoční motiv smí měnit jen určený člen','error');return;}
      var t=e.target,k=t.getAttribute('data-y');if(!k)return;
      var c=Object.assign({},DEF,DB.get('xmasCfg2')||{});
      c[k]=t.type==='checkbox'?t.checked:t.value;
      DB.set('xmasCfg2',c);toast('Nastavení uloženo','success');
      tick();renderPanel();
    });
  }
  if(p.contains(document.activeElement))return;
  var c=c2();
  function cb(k,l){return '<label class="pick-item"><input type="checkbox" data-y="'+k+'"'+(c[k]?' checked':'')+'/><span>'+l+'</span></label>';}
  p.innerHTML='<div class="fp-title">// 🎄 VÁNOČNÍ MOTIV 2.0 — DETAILY</div>'+
    '<div class="pick-list" style="max-height:none">'+
      cb('garland','💡 Girlanda s blikajícími žárovkami (místo jednoduchých světýlek)')+
      cb('caps','☃ Sněhové čepice na kartách')+
      cb('wind','🌬 Vítr podle myši a větší vločky')+
      cb('advent','🎁 Adventní kalendář na Oznámeních (1.–24. 12.)')+
      cb('sound','🔔 Rolničky místo pípnutí upozornění')+
      cb('login','🎅 Ozdoba na přihlašovací obrazovce')+
      cb('autoOff','⏱ Vypnout motiv automaticky po 6. lednu')+
      cb('preview','👀 Náhled adventního kalendáře i mimo prosinec')+
    '</div>'+
    '<div class="field-group" style="margin-top:.8rem;max-width:260px"><label class="fl">HUSTOTA SNĚHU</label><div class="iw"><span class="ip">&gt;_</span>'+
      '<select data-y="intensity"><option value="low"'+(c.intensity==='low'?' selected':'')+'>Řídký</option><option value="normal"'+(c.intensity==='normal'?' selected':'')+'>Normální</option><option value="high"'+(c.intensity==='high'?' selected':'')+'>Sněhová bouře</option></select></div></div>'+
    '<div class="rx-hint" style="margin:.6rem 0 0">Hlavní vypínač a sníh/světýlka/pruh jsou v panelu výše. Tento panel vidí jen člen s Discord ID '+OWNER_DC+'.</div>';
}
var _rs=window.renderSettings;
if(typeof _rs==='function')window.renderSettings=function(){
  var r=_rs.apply(this,arguments);
  try{renderPanel();}catch(e){console.error(e);}
  return r;
};
})();

/* ===== VÁNOČNÍ HUDBA (zapíná/vypíná jen člen s Discord ID 726173849678512151) ===== */
(function(){
'use strict';
var OWNER_DC='726173849678512151',VID='KhqNTjbQ71A',MUTE_LS='tsc_xm_mute';
function $(id){return document.getElementById(id);}
function loaded(){return !!DB.cache&&DB.cache.members!==undefined;}
function isOwner(){var m=getMember();return !!m&&String(m.discordId||'')===OWNER_DC;}
function cfg(){var c=DB.get('xmasMusic')||{};var v=parseInt(c.vol,10);return {on:!!c.on,vol:isNaN(v)?35:Math.min(100,Math.max(0,v))};}
function localMuted(){try{return localStorage.getItem(MUTE_LS)==='1';}catch(e){return false;}}
function setLocalMuted(v){try{localStorage.setItem(MUTE_LS,v?'1':'0');}catch(e){}}
/* hraje jen od listopadu do 26. 12. (pak se vypne samo) */
function inSeason(){var n=new Date(),m=n.getMonth(),d=n.getDate();return m===10||(m===11&&d<=26);}
function shouldPlay(){
  return loaded()&&!!getMember()&&document.documentElement.classList.contains('xmas')&&cfg().on&&inSeason();
}

if(!$('xmMusicCss')){
  var st=document.createElement('style');st.id='xmMusicCss';
  st.textContent=
   '#xmMusicHost{position:fixed;left:-9999px;top:0;width:200px;height:200px;overflow:hidden;pointer-events:none;opacity:0}'+
   '#xmMusicBtn{position:fixed;z-index:9997;left:calc(var(--rail,14.75rem) + 1rem);bottom:1rem;display:flex;align-items:center;gap:.5rem;'+
    'padding:.45rem .8rem;background:var(--card);border:1px solid #7f1900;border-left:3px solid #c0392b;color:var(--textb);font-size:.8rem;letter-spacing:.1em;cursor:pointer;opacity:.9}'+
   '#xmMusicBtn:hover{opacity:1;border-color:#27ae60}'+
   '#xmMusicBtn.wait{animation:xmTw2 1.6s ease-in-out infinite}'+
   '@media(max-width:700px){#xmMusicBtn{left:.7rem;bottom:calc(72px + env(safe-area-inset-bottom,0px))}}';
  document.head.appendChild(st);
}

/* ── YouTube přehrávač ── */
var player=null,ready=false,loading=false,gesture=false;
function loadApi(){
  if(loading)return;loading=true;
  var prev=window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady=function(){if(typeof prev==='function')try{prev();}catch(e){}create();};
  if(window.YT&&window.YT.Player){create();return;}
  var s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s);
}
function create(){
  if(player||!window.YT||!YT.Player)return;
  var h=document.createElement('div');h.id='xmMusicHost';h.innerHTML='<div id="xmYT"></div>';document.body.appendChild(h);
  player=new YT.Player('xmYT',{width:'200',height:'200',videoId:VID,
    playerVars:{autoplay:0,controls:0,disablekb:1,playsinline:1,rel:0,modestbranding:1,origin:location.origin},
    events:{
      onReady:function(){ready=true;try{player.setVolume(cfg().vol);}catch(e){}},
      onStateChange:function(e){if(e.data===0){try{player.seekTo(0);player.playVideo();}catch(x){}}}  /* smyčka */
    }});
}
function state(){try{return player.getPlayerState();}catch(e){return -2;}}

/* prohlížeč zakazuje zvuk bez kliknutí → čeká se na první klik/klávesu */
['pointerdown','keydown','touchstart'].forEach(function(ev){
  document.addEventListener(ev,function(){gesture=true;tick();},{capture:true,passive:true});
});

function button(show,muted,waiting){
  var b=$('xmMusicBtn');
  if(!show){if(b)b.remove();return;}
  if(!b){
    b=document.createElement('button');b.id='xmMusicBtn';b.type='button';
    b.onclick=function(){gesture=true;setLocalMuted(!localMuted());tick();};
    document.body.appendChild(b);
  }
  var t=waiting?'🎵 KLIKNI PRO HUDBU':(muted?'🔇 HUDBA VYPNUTA (jen u tebe)':'🎵 VÁNOČNÍ HUDBA');
  if(b.textContent!==t)b.textContent=t;
  b.classList.toggle('wait',!!waiting);
  b.title=muted?'Zapnout hudbu u mě':'Ztlumit hudbu u mě';
}

function tick(){
  var want=shouldPlay();
  if(!want){
    if(player&&ready&&state()===1)try{player.pauseVideo();}catch(e){}
    button(false);return;
  }
  if(!player)loadApi();
  var muted=localMuted();
  if(player&&ready){
    var s=state(),playing=(s===1||s===3);
    try{player.setVolume(cfg().vol);}catch(e){}
    if(muted){if(s===1)try{player.pauseVideo();}catch(e){}}
    else if(gesture&&!playing)try{player.playVideo();}catch(e){}
    button(true,muted,!muted&&!gesture&&!playing);
  }else button(true,muted,!muted&&!gesture);
}
setInterval(function(){try{tick();}catch(e){console.error('xmMusic',e);}},1000);

/* ── panel v Administraci → Nastavení (jen vlastník) ── */
function renderPanel(){
  var host=$('at-settings'),p=$('xmMusicPanel');
  if(!host)return;
  if(!isOwner()){if(p)p.remove();return;}
  if(!p){
    p=document.createElement('div');p.id='xmMusicPanel';p.className='form-panel';p.style.margin='0 1.2rem 1rem';
    host.appendChild(p);
    p.addEventListener('change',function(e){
      if(!isOwner()){toast('Hudbu smí měnit jen určený člen','error');return;}
      var t=e.target,k=t.getAttribute('data-m');if(!k)return;
      var c=cfg();
      if(k==='on')c.on=t.checked;else if(k==='vol')c.vol=Math.min(100,Math.max(0,parseInt(t.value,10)||0));
      DB.set('xmasMusic',c);
      addLog('sys',getMember().displayName+' '+(k==='on'?(c.on?'ZAPNUL':'VYPNUL')+' vánoční hudbu.':'změnil hlasitost vánoční hudby na '+c.vol+' %.'),{noDiscord:true});
      toast(k==='on'?(c.on?'🎵 Hudba zapnuta':'Hudba vypnuta'):'Hlasitost uložena','success');
      tick();renderPanel();
    });
  }
  if(p.contains(document.activeElement))return;
  var c=cfg();
  p.innerHTML='<div class="fp-title">// 🎵 VÁNOČNÍ HUDBA</div>'+
    '<div class="iw" style="padding:.4rem .8rem;margin-bottom:.8rem"><label class="ping-chk"><input type="checkbox" data-m="on"'+(c.on?' checked':'')+'/><span><b>Hudba zapnutá</b> (hraje všem přihlášeným, když je zapnutý vánoční motiv)</span></label></div>'+
    '<div class="field-group" style="max-width:300px"><label class="fl">HLASITOST (%)</label><div class="iw"><span class="ip">♪</span><input type="number" data-m="vol" min="0" max="100" step="5" value="'+c.vol+'"/></div></div>'+
    '<div class="rx-hint" style="margin:.6rem 0 0">Hraje jen v období listopad – 26. 12. a jen při zapnutém vánočním motivu. Každý člen si ji může u sebe ztlumit tlačítkem vlevo dole, ale vypnout ji všem smí jen člen s Discord ID '+OWNER_DC+'. Prohlížeče pustí zvuk až po prvním kliknutí na stránce.</div>';
}
var _rs=window.renderSettings;
if(typeof _rs==='function')window.renderSettings=function(){
  var r=_rs.apply(this,arguments);
  try{renderPanel();}catch(e){console.error(e);}
  return r;
};
})();

/* ===== PRODEJ EXTÁZE: sáčky, cena pro skupinu, zbytek pro sebe (vlož na ÚPLNÝ KONEC tsc.js) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v){var n=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.'));return isNaN(n)||n<0?0:n;}
function r2(n){return Math.round(n*100)/100;}
function arr(a){return Array.isArray(a)?a:[];}

if(!SECTIONS.some(function(x){return x.key==='xtc';}))SECTIONS.push({key:'xtc',label:'Prodej extáze — jen vlastní webhook, bez něj se neposílá'});
LOG_ICONS.xtc='🧪';LOG_LABELS.xtc='PRODEJ EXTÁZE';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.xtc='B';

/* ── data a oprávnění ── */
function sales(){return arr(DB.get('xtc_sales'));}
function cfg(){
  var c=DB.get('xtc_cfg')||{};
  return {price:num(c.price)||900,vp:arr(c.vp),vm:arr(c.vm),pp:arr(c.pp),pm:arr(c.pm),by:c.by||'',date:c.date||''};
}
function canAll(){var m=getMember(),c=cfg();return !!m&&(isAdmin()||c.vp.indexOf(m.position)!==-1||c.vm.indexOf(m.id)!==-1);}
function canPrice(){var m=getMember(),c=cfg();return !!m&&(isAdmin()||c.pp.indexOf(m.position)!==-1||c.pm.indexOf(m.id)!==-1);}
function canDel(x){var m=getMember();return !!m&&(isAdmin()||x.memberId===m.id);}
function sum(a,f){return a.reduce(function(s,x){return s+f(x);},0);}
function card(t,v,c){return '<div class="inc-sum-card"><div class="inc-sum-title">'+t+'</div><div class="inc-sum-val '+(c||'acc')+'">'+v+'</div></div>';}

/* ── styl ── */
if(!$('xtcCss')){
  var st=document.createElement('style');st.id='xtcCss';
  st.textContent=
   '.xtc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin:1rem 1.2rem}'+
   '.xtc-box{margin:0 1.2rem 1rem;overflow-x:auto}'+
   '.xtc-row{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;padding:.7rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--acc-dim)}'+
   '.xtc-row .w{flex:1;min-width:200px;color:var(--textb);font-size:.95rem;line-height:1.5}'+
   '.xtc-row .w small{display:block;color:var(--muted);font-size:.75rem}'+
   '.xtc-row .w b{color:var(--acc)}'+
   '.xtc-mine{font-weight:700;white-space:nowrap;color:var(--green)}.xtc-mine.neg{color:var(--red)}'+
   '.xtc-flt{margin:0 1.2rem .8rem;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}'+
   '@media(max-width:700px){.xtc-stats,.xtc-box,.xtc-flt{margin-left:.7rem;margin-right:.7rem}}';
  document.head.appendChild(st);
}

/* ── záložky (člen + administrace) ── */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(nav&&main&&!$('mt-xtc')){
    var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('xtc',this)");
    b.innerHTML='<span class="ni">🧪</span><span class="nl">PRODEJ EXTÁZE</span>';
    var af=nav.querySelector('.nb[onclick*="\'prodej\'"]')||nav.querySelector('.nb[onclick*="\'vyroba\'"]')||nav.querySelector('.nb[onclick*="\'clothing\'"]');
    if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
    main.insertAdjacentHTML('beforeend','<div id="mt-xtc" class="mt"><div class="ph"><div class="pt">🧪 // PRODEJ EXTÁZE</div></div><div id="xtcRootM"></div></div>');
  }
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(an&&am&&!$('at-xtc')){
    var c=document.createElement('button');c.className='nb';c.setAttribute('onclick',"aTab('xtc',this)");
    c.innerHTML='<span class="ni">🧪</span><span class="nl">PRODEJ EXTÁZE</span>';
    var ac=an.querySelector('.nb[onclick*="\'drugsales\'"]')||an.querySelector('.nb[onclick*="\'boosting\'"]');
    if(ac)ac.insertAdjacentElement('afterend',c);else an.appendChild(c);
    am.insertAdjacentHTML('beforeend','<div id="at-xtc" class="at"><div class="ph"><div class="pt">🧪 // PRODEJ EXTÁZE — VŠICHNI ČLENOVÉ</div></div><div id="xtcRootA"></div></div>');
  }
})();

/* ── sestavení (jednou na scope) ── */
var filt={m:'all',a:'all'};
function build(sc){
  var root=$('xtcRoot'+(sc==='a'?'A':'M'));root.dataset.built='1';
  var s=sc;
  root.innerHTML=
   '<div id="xtcStats'+s+'" class="xtc-stats"></div>'+
   '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title">// ZAPSAT PRODEJ EXTÁZE</div><div class="form-grid">'+
     '<div class="field-group"><label class="fl">KOLIK SÁČKŮ JSI DOSTAL *</label><div class="iw"><span class="ip">🛍</span><input type="number" id="xtcB'+s+'" min="1" step="1" placeholder="0"/></div></div>'+
     '<div class="field-group"><label class="fl">CENA PRO SKUPINU ($ ZA SÁČEK)'+'</label><div class="iw"><span class="ip">$</span><input type="number" id="xtcP'+s+'" min="0" step="any"/></div></div>'+
     '<div class="field-group fg-full"><label class="fl">CELKEM ZÍSKÁNO Z PRODEJE ($) *</label><div class="iw"><span class="ip">$</span><input type="number" id="xtcT'+s+'" min="0" step="any" placeholder="kolik jsi za prodej celkem dostal"/></div></div>'+
     '<div class="field-group fg-full"><label class="fl">POZNÁMKA</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="xtcN'+s+'" maxlength="120" placeholder="Volitelné…"/></div></div>'+
   '</div><div id="xtcPrev'+s+'" class="att-hint" style="margin-bottom:.6rem;font-size:.95rem"></div>'+
   '<div class="fp-ftr"><button class="btn-acc small" onclick="xtcAdd(\''+s+'\')">🧪 ZAPSAT PRODEJ</button>'+
   '<label class="ping-chk"><input type="checkbox" id="xtcPing'+s+'"/><span>🔔 Označit Member</span></label><span id="xtcSt'+s+'" class="smsg"></span></div></div>'+
   '<div id="xtcCfg'+s+'"></div>'+
   '<div id="xtcFlt'+s+'"></div><div id="xtcList'+s+'"></div>';
  function prev(){
    var b=Math.floor(num($('xtcB'+s).value)),t=num($('xtcT'+s).value),p=num($('xtcP'+s).value),el=$('xtcPrev'+s);
    if(!b||!t){el.textContent='';return;}
    var g=r2(b*p),mine=r2(t-g);
    el.innerHTML=b+' sáčků × '+money(p)+' = skupina <b>'+money(g)+'</b> · pro sebe <b style="color:'+(mine<0?'var(--red)':'var(--green)')+'">'+money(mine)+'</b>';
  }
  ['xtcB','xtcT','xtcP'].forEach(function(i){$(i+s).addEventListener('input',prev);});
  root.addEventListener('change',function(e){
    if(e.target.id==='xtcF'+s){filt[s]=e.target.value;paintList(s);}
  });
}

/* ── zápis ── */
window.xtcAdd=function(s){
  var m=getMember();if(!m)return;
  var st=$('xtcSt'+s);
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var bags=Math.floor(num($('xtcB'+s).value)),total=num($('xtcT'+s).value),note=$('xtcN'+s).value.trim();
  var price=canPrice()?num($('xtcP'+s).value):cfg().price;
  if(!bags){err('// ZADEJ POČET SÁČKŮ');return;}
  if(!total){err('// ZADEJ, KOLIK JSI CELKEM ZÍSKAL');return;}
  if(!price){err('// CENA PRO SKUPINU NENÍ NASTAVENÁ');return;}
  var group=r2(bags*price),mine=r2(total-group);
  var list=sales();
  list.push({id:uid(),memberId:m.id,memberName:m.displayName,bags:bags,price:price,total:total,group:group,mine:mine,note:note,date:nowStr(),ts:Date.now(),weekKey:getWeekKey()});
  if(list.length>5000)list=list.slice(-5000);
  DB.set('xtc_sales',list);
  addLog('xtc',m.displayName+': '+bags+' sáčků extáze, získáno '+money(total)+', skupina '+money(group)+' ('+money(price)+'/sáček), pro sebe '+money(mine)+'.',{
    private:true,extraPing:pingBox('xtcPing'+s),
    embed:rich(mine<0?C_RED:C_GREEN,'🧪 PRODEJ EXTÁZE',note||null,[
      ['👤 Člen',m.displayName],['🛍 Sáčků',String(bags)],['💲 Cena pro skupinu',money(price)+' / sáček'],
      ['💰 Získáno celkem',money(total)],['🏛 Skupina',money(group)],['🧑 Zbytek pro sebe',money(mine)]],{by:m.displayName})});
  ['xtcB','xtcT','xtcN'].forEach(function(i){$(i+s).value='';});$('xtcPrev'+s).textContent='';
  st.style.color='';st.textContent='// ZAPSÁNO';setTimeout(function(){st.textContent='';},2000);
  toast('Prodej zapsán ✓','success');render(s);
};
window.xtcDel=function(id){
  var m=getMember(),x=sales().filter(function(y){return y.id===id;})[0];
  if(!m||!x||!canDel(x))return;
  function go(){
    DB.set('xtc_sales',sales().filter(function(y){return y.id!==id;}));
    addLog('xtc',m.displayName+' smazal záznam extáze ('+x.memberName+': '+x.bags+' sáčků, '+x.date+').',{noDiscord:true});
    toast('Záznam smazán','info');render('m');render('a');
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ZÁZNAM?',text:esc(x.memberName+' — '+x.bags+' sáčků, '+x.date),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);else go();
};
/* změna ceny pro skupinu u hotového záznamu (jen kdo smí nastavovat cenu) */
window.xtcEditPrice=function(id){
  var m=getMember(),x=sales().filter(function(y){return y.id===id;})[0];
  if(!m||!x)return;
  if(!canPrice()){toast('Cenu pro skupinu smí měnit jen admin nebo určený člen','error');return;}
  function go(val){
    var p=num(val);if(!p){toast('Zadej cenu za sáček','error');return;}
    var a=sales(),r=a.filter(function(y){return y.id===id;})[0];if(!r)return;
    var old=r.price;r.price=p;r.group=r2(r.bags*p);r.mine=r2(r.total-r.group);
    DB.set('xtc_sales',a);
    addLog('xtc',m.displayName+' změnil cenu pro skupinu u záznamu '+r.memberName+' ('+money(old)+' → '+money(p)+' za sáček).',{
      private:true,embed:rich(C_BLUE,'✏️ ZMĚNA CENY PRO SKUPINU',null,[['👤 Člen',r.memberName],['🛍 Sáčků',String(r.bags)],['↩ Původně',money(old)],['➡️ Nově',money(p)],['🧑 Zbytek pro sebe',money(r.mine)]],{by:m.displayName})});
    toast('Cena upravena ✓','success');render('m');render('a');
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'✏️ CENA PRO SKUPINU',text:esc(x.memberName+' — '+x.bags+' sáčků')+'<div class="tsc-sub">Nová cena za 1 sáček ($)</div>',input:true,value:x.price,ok:'ULOŽIT',cancel:'ZRUŠIT'},go);
  else go(prompt('Nová cena za sáček ($):',x.price));
};

/* ── nastavení (jen admin) ── */
function cfgHtml(s){
  var c=cfg(),poss=POSITIONS.filter(function(p){return ADMIN_POS.indexOf(p)===-1;});
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden&&!x.adminAccess;})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
  function box(attr,key,val,lbl){return '<label class="pick-item"><input type="checkbox" data-'+attr+'="'+esc(val)+'"'+(c[key].indexOf(val)!==-1?' checked':'')+'/><span>'+lbl+'</span></label>';}
  return '<div class="form-panel" style="margin:1.1rem 1.2rem"><div class="fp-title">// NASTAVENÍ PRODEJE EXTÁZE (jen admin)</div>'+
    '<div class="form-grid"><div class="field-group"><label class="fl">VÝCHOZÍ CENA PRO SKUPINU ($ ZA SÁČEK)</label><div class="iw"><span class="ip">$</span><input type="number" id="xtcCP'+s+'" min="0" step="any" value="'+c.price+'"/></div></div></div>'+
    '<div class="fp-ftr" style="margin-bottom:.8rem"><button class="btn-acc small" onclick="xtcSavePrice(\''+s+'\')">ULOŽIT CENU</button><span class="smsg" style="color:var(--text)">'+(c.by?'naposledy '+esc(c.by)+', '+esc(c.date):'')+'</span></div>'+
    '<div class="rx-hint" style="margin:0 0 .6rem">Admini vidí a nastavují vše vždy. Zaškrtni, komu dalšímu to povolit — změny se ukládají hned.</div>'+
    '<div class="fl" style="margin:.4rem 0">👁 SMÍ VIDĚT PRODEJE VŠECH — PODLE POZICE</div><div class="pick-list" style="max-height:none">'+poss.map(function(p){return box('vp','vp',p,esc(p));}).join('')+'</div>'+
    '<div class="fl" style="margin:.7rem 0 .4rem">👁 SMÍ VIDĚT PRODEJE VŠECH — KONKRÉTNÍ LIDÉ</div><div class="pick-list">'+(ms.length?ms.map(function(x){return box('vm','vm',x.id,esc(x.displayName)+' <em>('+esc(x.position)+')</em>');}).join(''):'<span class="pick-item off">Žádní členové</span>')+'</div>'+
    '<div class="fl" style="margin:.9rem 0 .4rem">💲 SMÍ NASTAVOVAT CENU PRO SKUPINU — PODLE POZICE</div><div class="pick-list" style="max-height:none">'+poss.map(function(p){return box('pp','pp',p,esc(p));}).join('')+'</div>'+
    '<div class="fl" style="margin:.7rem 0 .4rem">💲 SMÍ NASTAVOVAT CENU PRO SKUPINU — KONKRÉTNÍ LIDÉ</div><div class="pick-list">'+(ms.length?ms.map(function(x){return box('pm','pm',x.id,esc(x.displayName)+' <em>('+esc(x.position)+')</em>');}).join(''):'<span class="pick-item off">Žádní členové</span>')+'</div></div>';
}
window.xtcSavePrice=function(s){
  var m=getMember();if(!m||!isAdmin()){toast('Cenu výchozí smí měnit jen admin','error');return;}
  var p=num($('xtcCP'+s).value);if(!p){toast('Zadej cenu za sáček','error');return;}
  var c=DB.get('xtc_cfg')||{};c.price=p;c.by=m.displayName;c.date=nowStr();DB.set('xtc_cfg',c);
  addLog('xtc',m.displayName+' nastavil výchozí cenu pro skupinu na '+money(p)+' za sáček.',{noDiscord:true});
  toast('Cena uložena','success');render('m');render('a');
};
document.addEventListener('change',function(e){
  var t=e.target;if(!t.dataset||!(t.dataset.vp!==undefined||t.dataset.vm!==undefined||t.dataset.pp!==undefined||t.dataset.pm!==undefined))return;
  if(!t.closest('[id^=xtcCfg]'))return;
  var m=getMember();if(!m||!isAdmin()){toast('Oprávnění smí měnit jen admin','error');return;}
  var c=DB.get('xtc_cfg')||{};
  ['vp','vm','pp','pm'].forEach(function(k){
    if(t.dataset[k]===undefined)return;
    var l=arr(c[k]),v=t.dataset[k],i=l.indexOf(v);
    if(t.checked&&i===-1)l.push(v);else if(!t.checked&&i!==-1)l.splice(i,1);
    c[k]=l;
  });
  DB.set('xtc_cfg',c);
  addLog('xtc',m.displayName+' upravil oprávnění u prodeje extáze.',{noDiscord:true});
  toast('Oprávnění uložena','success');
});

/* ── vykreslení ── */
function statsHtml(a){
  return card('SÁČKŮ CELKEM',String(sum(a,function(x){return num(x.bags);})))+
    card('ZÍSKÁNO CELKEM',money(r2(sum(a,function(x){return num(x.total);}))))+
    card('SKUPINĚ',money(r2(sum(a,function(x){return num(x.group);}))),'')+
    card('PRO SEBE',money(r2(sum(a,function(x){return num(x.mine);}))),'green');
}
function rows(a,showWho){
  if(!a.length)return '<div class="empty-s">// Zatím žádné záznamy</div>';
  return '<div class="xtc-box">'+a.slice().sort(function(x,y){return (y.ts||0)-(x.ts||0);}).slice(0,200).map(function(x){
    return '<div class="xtc-row"><span class="w">'+(showWho?'<b>'+esc(x.memberName)+'</b> — ':'')+x.bags+' sáčků extáze — '+money(x.price)+' za sáček → skupina <b>'+money(x.group)+'</b>'+
      '<small>'+esc(x.date)+' · získáno celkem '+money(x.total)+(x.note?' · '+esc(x.note):'')+'</small></span>'+
      '<span class="xtc-mine'+(x.mine<0?' neg':'')+'">pro sebe '+money(x.mine)+'</span>'+
      (canPrice()?'<button class="btn-micro" title="Upravit cenu pro skupinu" onclick="xtcEditPrice(\''+esc(x.id)+'\')">✎ CENA</button>':'')+
      (canDel(x)?'<button class="btn-micro del" onclick="xtcDel(\''+esc(x.id)+'\')">✕</button>':'')+'</div>';
  }).join('')+'</div>';
}
function paintList(s){
  var m=getMember();if(!m)return;
  var all=canAll(),A=sales(),mine=A.filter(function(x){return x.memberId===m.id;});
  var stats=$('xtcStats'+s);
  var flt=$('xtcFlt'+s),list=$('xtcList'+s);
  var data=mine,showWho=false,head='<div class="sh">// MOJE PRODEJE</div>';
  if(all){
    var mem={};A.forEach(function(x){var k=x.memberId;mem[k]=mem[k]||{name:x.memberName,b:0,t:0,g:0,m:0};mem[k].name=x.memberName;mem[k].b+=num(x.bags);mem[k].t+=num(x.total);mem[k].g+=num(x.group);mem[k].m+=num(x.mine);});
    (DB.get('members')||[]).forEach(function(x){if(mem[x.id])mem[x.id].name=x.displayName;});
    var ids=Object.keys(mem).sort(function(a,b){return mem[b].t-mem[a].t;});
    if(filt[s]!=='all'&&!mem[filt[s]])filt[s]='all';
    data=filt[s]==='all'?A:A.filter(function(x){return x.memberId===filt[s];});showWho=true;
    stats.innerHTML=statsHtml(A);
    head='<div class="sh">// 🛡 PŘEHLED VŠECH ČLENŮ</div><div class="xtc-box"><table class="mx"><thead><tr><th>ČLEN</th><th>SÁČKŮ</th><th>ZÍSKAL</th><th>SKUPINĚ</th><th>PRO SEBE</th></tr></thead><tbody>'+
      (ids.length?ids.map(function(id){var r=mem[id];return '<tr><td>'+esc(r.name)+'</td><td>'+r.b+'</td><td>'+money(r2(r.t))+'</td><td>'+money(r2(r.g))+'</td><td class="ok">'+money(r2(r.m))+'</td></tr>';}).join(''):'<tr><td colspan="5" class="na">—</td></tr>')+
      '</tbody></table></div>';
    var sel='<div class="xtc-flt"><span class="fl" style="margin:0">ZOBRAZIT ZÁZNAMY:</span><select id="xtcF'+s+'" class="st-range"><option value="all">Všichni členové</option>'+
      ids.map(function(id){return '<option value="'+esc(id)+'"'+(filt[s]===id?' selected':'')+'>'+esc(mem[id].name)+'</option>';}).join('')+'</select></div>';
    if(!(flt.contains(document.activeElement)&&document.activeElement.tagName==='SELECT'))flt.innerHTML=head+sel;
  }else{
    stats.innerHTML=statsHtml(mine);flt.innerHTML=head;
  }
  list.innerHTML=rows(data,showWho);
}
function render(s){
  var m=getMember(),root=$('xtcRoot'+(s==='a'?'A':'M'));if(!m||!root)return;
  if(!root.dataset.built)build(s);
  /* cena pro skupinu: kdo nesmí měnit, vidí jen pevnou hodnotu */
  var P=$('xtcP'+s);
  if(P){P.disabled=!canPrice();if(document.activeElement!==P)P.value=cfg().price;}
  /* nastavení jen pro admina */
  var c=$('xtcCfg'+s);
  if(isAdmin()){if(!c.contains(document.activeElement)){var h=cfgHtml(s);if(c.dataset.h!==h){c.dataset.h=h;c.innerHTML=h;}}}
  else if(c.innerHTML){c.innerHTML='';c.dataset.h='';}
  paintList(s);
}

if(typeof M_RENDER!=='undefined')M_RENDER.xtc=function(){render('m');};
if(typeof A_RENDER!=='undefined')A_RENDER.xtc=function(){render('a');};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='xtc')render('m');return r;};
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='xtc')render('a');return r;};
setInterval(function(){
  if(document.hidden||!getMember())return;
  try{
    if($('mt-xtc')&&$('mt-xtc').classList.contains('active'))render('m');
    if($('at-xtc')&&$('at-xtc').classList.contains('active'))render('a');
  }catch(e){console.error('xtc',e);}
},1500);
})();

/* ══ ŽÁDOST O PENÍZE — samostatná záložka (člen + administrace) ══ */
(function(){
'use strict';
var KEY='moneyreq',SEEN='tsc_req_seen';
function $(id){return document.getElementById(id);}
function E(s){return esc(s);}
function all(){var a=DB.get(KEY);return Array.isArray(a)?a:[];}
function me(){return getMember();}
function fmt(ts){var d=new Date(ts);return d.toLocaleDateString('cs-CZ')+' '+d.toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'});}
var LBL={pending:'⏳ ČEKÁ NA VEDENÍ',approved:'✅ SCHVÁLENO',rejected:'❌ ZAMÍTNUTO'};
var CLS={pending:'pending',approved:'confirmed',rejected:'rejected'};

if(!SECTIONS.some(function(x){return x.key==='req';}))SECTIONS.push({key:'req',label:'Žádosti o peníze'});
LOG_ICONS.req='🙏';LOG_LABELS.req='ŽÁDOST';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.requests='C';

if(!$('rqCss')){
  var st=document.createElement('style');st.id='rqCss';
  st.textContent='.rq-wrap{max-width:760px;margin:0 auto;padding:0 0 2.5rem}.rq-body{margin:0 1.2rem;display:flex;flex-direction:column;gap:1rem}'+
   '.rq-card{margin-bottom:.5rem}'+
   '.rq-reason{margin:.35rem 0;color:var(--textb);font-size:.95rem;line-height:1.5;word-break:break-word;white-space:pre-wrap}'+
   '.rq-act{display:flex;gap:.4rem;margin-top:.5rem;flex-wrap:wrap}'+
   '.rq-ok{border-color:var(--green)!important;color:var(--green)!important}'+
   '.rq-ok:hover{background:var(--green)!important;color:#080808!important}'+
   '.rq-cnt{display:inline-block;margin-left:.5rem;padding:.05rem .5rem;background:var(--acc);color:#080808;font-size:.75rem;font-weight:700}'+
   '.rq-dec{font-size:.72rem;color:var(--muted);letter-spacing:.06em;margin-top:.3rem}'+
   '@media(max-width:700px){.rq-body{margin:0 .7rem}}';
  document.head.appendChild(st);
}

/* ── záložky v menu + obsah ── */
(function inject(){
  var mn=document.querySelector('#memberScreen .sb-nav'),mm=document.querySelector('#memberScreen .main');
  if(mn&&mm&&!$('mt-requests')){
    var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('requests',this)");
    b.innerHTML='<span class="ni">🙏</span><span class="nl">ŽÁDOST O PENÍZE</span>';
    var af=mn.querySelector('.nb[onclick*="\'finance\'"]');
    if(af)af.insertAdjacentElement('afterend',b);else mn.appendChild(b);
    mm.insertAdjacentHTML('beforeend','<div id="mt-requests" class="mt"><div class="ph"><div class="pt">🙏 // ŽÁDOST O PENÍZE</div></div><div id="rqRootM" class="rq-wrap"></div></div>');
  }
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(an&&am&&!$('at-requests')){
    var c=document.createElement('button');c.className='nb';c.setAttribute('onclick',"aTab('requests',this)");
    c.innerHTML='<span class="ni">🙏</span><span class="nl">ŽÁDOST O PENÍZE</span><span class="nbadge red" id="rqBadge"></span>';
    var ac=an.querySelector('.nb[onclick*="\'finance\'"]');
    if(ac)ac.insertAdjacentElement('afterend',c);else an.appendChild(c);
    am.insertAdjacentHTML('beforeend','<div id="at-requests" class="at"><div class="ph"><div class="pt">🙏 // ŽÁDOSTI O PENÍZE</div></div><div id="rqRootA" class="rq-wrap"></div></div>');
  }
})();

function card(r,admin){
  var dec=r.status!=='pending'?'<div class="rq-dec">'+(r.status==='approved'?'Schválil':'Zamítl')+': '+E(r.by||'vedení')+' · '+fmt(r.decidedTs)+'</div>':'';
  var btn=admin&&r.status==='pending'?'<div class="rq-act"><button type="button" class="btn-micro rq-ok" data-rq="approved" data-id="'+E(r.id)+'">✓ SCHVÁLIT</button><button type="button" class="btn-micro del" data-rq="rejected" data-id="'+E(r.id)+'">✕ ZAMÍTNOUT</button></div>':'';
  return '<div class="inc-card rq-card '+CLS[r.status]+'"><div class="inc-card-top"><span class="inc-source">'+(admin?E(r.name):'ŽÁDOST')+'</span><span class="inc-amount">'+money(r.amount)+'</span></div>'+
    '<div class="rq-reason">'+E(r.reason)+'</div><div class="inc-card-bot"><span class="inc-date">'+fmt(r.ts)+'</span><span class="inc-status '+CLS[r.status]+'">'+LBL[r.status]+'</span></div>'+dec+btn+'<div class="rq-act"><button type="button" class="btn-micro del" data-rqdel="'+E(r.id)+'">🗑 SMAZAT</button></div></div>';
}

/* ── ČLEN ── */
function buildMember(){
  var root=$('rqRootM');if(!root||root.dataset.built)return;
  root.dataset.built='1';
  root.innerHTML='<div class="rq-body">'+
    '<div class="f3-h">🙏 POŽÁDAT VEDENÍ O PENÍZE</div>'+
    '<div class="f3-card">'+
      '<div class="f3-amt"><span>$</span><input type="number" id="rqAmt" min="1" step="1" placeholder="0" inputmode="numeric"/></div>'+
      '<textarea id="rqWhy" class="f3-note" maxlength="500" rows="3" placeholder="DŮVOD * — na co peníze potřebuješ"></textarea>'+
      '<button type="button" class="f3-btn wide" id="rqSend">📨 Odeslat vedení</button>'+
      '<div class="f3-foot"><span id="rqMsg" class="smsg"></span></div>'+
    '</div>'+
    '<div class="f3-h">MÉ ŽÁDOSTI</div><div id="rqMine"></div></div>';
  $('rqSend').onclick=submit;
}
function submit(){
  var m=me();if(!m)return;
  var msg=$('rqMsg');
  function err(t){msg.style.color='var(--red)';msg.textContent=t;}
  var amt=Math.floor(Number($('rqAmt').value)),why=($('rqWhy').value||'').trim();
  if(!(amt>0)){err('// ZADEJ ČÁSTKU');return;}
  if(why.length<3){err('// NAPIŠ DŮVOD');return;}
  var a=all();
  a.push({id:uid(),memberId:m.id,name:m.displayName,amount:amt,reason:why.slice(0,500),status:'pending',ts:Date.now()});
  DB.set(KEY,a);
  addLog('req',m.displayName+' žádá vedení o '+money(amt)+' — '+why.slice(0,120),{
    embed:rich(C_YELLOW,'🙏 NOVÁ ŽÁDOST O PENÍZE',why.slice(0,500),[['👤 Člen',m.displayName],['💵 Částka',money(amt)]],{by:m.displayName})});
  $('rqAmt').value='';$('rqWhy').value='';
  msg.style.color='';msg.textContent='// ODESLÁNO VEDENÍ';setTimeout(function(){msg.textContent='';},3000);
  toast('Žádost odeslána vedení ✓','success');
  hm='';paintMember();
}
var hm='',ha='';
function paintMember(){
  var tab=$('mt-requests');if(!tab||!tab.classList.contains('active')||!me())return;
  buildMember();
  var box=$('rqMine');if(!box)return;
  var mine=all().filter(function(r){return r.memberId===me().id;}).sort(function(a,b){return b.ts-a.ts;});
  var h=mine.length?mine.slice(0,30).map(function(r){return card(r,false);}).join(''):'<div class="f3-empty">Zatím žádné žádosti</div>';
  if(h!==hm){hm=h;box.innerHTML=h;}
}

/* ── VEDENÍ ── */
function buildAdmin(){
  var root=$('rqRootA');if(!root||root.dataset.built)return;
  root.dataset.built='1';
  root.innerHTML='<div class="rq-body"><div id="rqAdm"></div></div>';
  root.addEventListener('click',function(e){
    var b=e.target.closest('[data-rq]');if(!b)return;
    var m=me();if(!m||!isAdmin()){toast('Rozhodovat smí jen vedení','error');return;}
    var a=all(),r=a.filter(function(x){return x.id===b.getAttribute('data-id');})[0];
    if(!r||r.status!=='pending')return;
    r.status=b.getAttribute('data-rq')==='approved'?'approved':'rejected';
    r.by=m.displayName;r.decidedTs=Date.now();
    DB.set(KEY,a);
    var ok=r.status==='approved';
    var tm=(DB.get('members')||[]).filter(function(x){return x.id===r.memberId;})[0];
    addLog('req',m.displayName+(ok?' schválil':' zamítl')+' žádost '+r.name+' o '+money(r.amount)+'.',{
      extraPing:(tm&&tm.discordId)?'<@'+tm.discordId+'>':'',
      embed:rich(ok?C_GREEN:C_RED,ok?'✅ ŽÁDOST SCHVÁLENA':'❌ ŽÁDOST ZAMÍTNUTA',r.reason,[['👤 Člen',r.name],['💵 Částka',money(r.amount)],['🧑 Rozhodl',m.displayName]],{by:m.displayName})});
    toast(ok?'Žádost schválena':'Žádost zamítnuta',ok?'success':'info');
    ha='';paintAdmin();
  });
}
function paintAdmin(){
  var tab=$('at-requests');if(!tab||!tab.classList.contains('active')||!me()||!isAdmin())return;
  buildAdmin();var box=$('rqAdm');if(!box)return;
  var a=all(),
    pend=a.filter(function(r){return r.status==='pending';}).sort(function(x,y){return x.ts-y.ts;}),
    done=a.filter(function(r){return r.status!=='pending';}).sort(function(x,y){return (y.decidedTs||0)-(x.decidedTs||0);}).slice(0,30);
  var h='<div class="f3-h">ČEKAJÍCÍ ŽÁDOSTI'+(pend.length?'<span class="rq-cnt">'+pend.length+'</span>':'')+'</div>'+
    (pend.length?pend.map(function(r){return card(r,true);}).join(''):'<div class="f3-empty">Žádné čekající žádosti</div>')+
    (done.length?'<div class="f3-h" style="margin-top:1rem">VYŘÍZENÉ ('+done.length+')</div>'+done.map(function(r){return card(r,true);}).join(''):'');
  if(h!==ha){ha=h;box.innerHTML=h;}
}
function badge(){
  var b=$('rqBadge');if(!b||!me()||!isAdmin())return;
  var n=all().filter(function(r){return r.status==='pending';}).length;
  b.textContent=n>99?'99+':String(n);b.classList.toggle('visible',n>0);
}

/* ── člen dostane toast po rozhodnutí ── */
function notify(){
  var m=me();if(!m)return;
  var seen={};try{seen=JSON.parse(localStorage.getItem(SEEN)||'{}');}catch(e){}
  var first=!Object.keys(seen).length,ch=false;
  all().forEach(function(r){
    if(r.memberId!==m.id||r.status==='pending'||seen[r.id])return;
    seen[r.id]=1;ch=true;
    if(!first)toast('💰 Žádost na '+money(r.amount)+': '+(r.status==='approved'?'SCHVÁLENO':'ZAMÍTNUTO'),r.status==='approved'?'success':'error',6000);
  });
  if(ch||first){try{localStorage.setItem(SEEN,JSON.stringify(seen));}catch(e){}}
}

/* ── mazání (člen jen své, vedení všechny) ── */
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-rqdel]');if(!b)return;
  var m=me();if(!m)return;
  var id=b.getAttribute('data-rqdel'),r=all().filter(function(x){return x.id===id;})[0];
  if(!r)return;
  if(!(isAdmin()||r.memberId===m.id)){toast('Tuhle žádost nemůžeš smazat','error');return;}
  function go(){
    DB.set(KEY,all().filter(function(x){return x.id!==id;}));
    addLog('req',m.displayName+' smazal žádost '+r.name+' o '+money(r.amount)+'.',{noDiscord:true});
    toast('Žádost smazána','info');hm='';ha='';paintMember();paintAdmin();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT ŽÁDOST?',text:E(money(r.amount)+' — '+r.reason.slice(0,80))+'<div class="tsc-sub">Tuto akci nelze vrátit.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Smazat žádost?'))go();
});

if(typeof M_RENDER!=='undefined')M_RENDER.requests=function(){hm='';paintMember();};
if(typeof A_RENDER!=='undefined')A_RENDER.requests=function(){ha='';paintAdmin();};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='requests'){hm='';paintMember();}return r;};
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='requests'){ha='';paintAdmin();}return r;};

setInterval(function(){if(document.hidden)return;try{paintMember();paintAdmin();badge();}catch(e){console.error('req',e);}},1500);
setInterval(function(){if(!document.hidden)try{notify();}catch(e){}},10000);
})();

/* ===== HUB MENU v2: popisy sekcí, OOC jako samostatné menu vedle IC oznámení ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}

var HUBS={
  m:{nav:'#memberScreen .sb-nav',main:'#memberScreen .main',pre:'mt-',fn:'mTab',
    top:{board:1,ooc:2,tasks:3,calendar:4,warehouse:5,clothing:6},
    hubs:[
      {k:'hub_komu',ic:'💬',n:'KOMUNIKACE',o:10,items:{
        messages:'Soukromé zprávy, které ti poslalo vedení.',
        report:'Napiš vedení hlášení nebo nahlas problém. Můžeš použít hotovou šablonu.',
        excuse:'Omluv svou nepřítomnost na akci nebo schůzce. Vedení ji vezme na vědomí nebo zamítne.',
        rules:'Pravidla webu a frakce. Je tu vidět, kdo s nimi už souhlasil.'}},
      {k:'hub_prace',ic:'🧰',n:'PRÁCE A BYZNYS',o:11,items:{
        garage:'Zakoupená vozidla frakce: SPZ, Full Tuning a VIN.',
        boosting:'Seznam aut k boostingu: tier, cena, lokace, potřebné itemy a fotky.',
        heist:'Napiš report po heistu: kdo jel, kolik se vyloupilo, rozdělení lootu.',
        escape:'Únikové cesty s popisem a fotkami. Hledej podle názvu nebo typu útěku.',
        vyroba:'Výroba extáze: náklady na várku, počet tabletek a sáčků, odhad zisku.',
        xtc:'Zapiš prodej extáze: kolik sáčků, kolik jde skupině a kolik zbývá tobě.',
        prodej:'Zapiš svůj prodej drog a podívej se na tržby po týdnech.',
        business:'Vlastní podnik frakce a odkaz na jeho portál, jakmile ho získáme.'}},
      {k:'hub_fin',ic:'💵',n:'FINANCE',o:12,items:{
        finance:'Týdenní příspěvek, bankovní účet frakce, pesos a dolary v kase.',
        requests:'Požádej vedení o peníze a sleduj, jestli žádost schválili.'}},
      {k:'hub_lide',ic:'👥',n:'LIDÉ',o:13,items:{
        radio:'Aktuální frekvence vysílaček a čas další změny.',
        roster:'Seznam členů s hodností, striky a návrhy na povýšení.',
        pochvaly:'Pochvaly od vedení a žebříček nejvíc chválených.',
        contacts:'Čísla členů frakce a tvoji partneři se štítky.'}}
    ]},
  a:{nav:'#adminScreen .sb-nav',main:'#adminScreen .main',pre:'at-',fn:'aTab',
    top:{board:1,tasks:3,calendar:4,warehouse:5},
    hubs:[
      {k:'hub_komu',ic:'💬',n:'KOMUNIKACE',o:10,items:{
        messages:'Pošli zprávu jednomu členovi nebo všem najednou.',
        templates:'Šablony úkolů (i opakované) a šablony hlášení pro členy.',
        rules:'Text pravidel, nové verze a přehled, kdo souhlasil.',
        excuses:'Omluvenky od členů ke schválení nebo zamítnutí.',
        reports:'Hlášení, která členové poslali vedení.'}},
      {k:'hub_prace',ic:'🧰',n:'PRÁCE A BYZNYS',o:11,items:{
        boosting:'Správa aut k boostingu: úprava, mazání, lokace.',
        heists:'Všechny heist reporty, statistiky a kategorie cílů.',
        vyroba:'Výroba extáze: náklady, várky a předání odběratelům.',
        xtc:'Prodej extáze všech členů, cena pro skupinu a oprávnění.',
        drugsales:'Prodej drog všech členů, podíl frakce a tržby po týdnech.',
        clothing:'Outfit sety s fotkami, čísly kategorií a kódy.'}},
      {k:'hub_fin',ic:'💵',n:'FINANCE',o:12,items:{
        finance:'Bilance, výdajové položky, neplatiči a evidence plateb.',
        requests:'Žádosti členů o peníze ke schválení.',
        incomes:'Příjmy do kasy ke schválení a žebříček přispěvatelů.'}},
      {k:'hub_lide',ic:'👥',n:'LIDÉ',o:13,items:{
        members:'Registrace členů, pozice, hesla, Discord ID a admin přístup.',
        roster:'Striky, návrhy na povýšení a odeslání crew listu na Discord.',
        nabor:'Odkaz na nábor a pokyny pro vedení.',
        radio:'Ruční nebo automatická změna frekvencí a časy změn.'}},
      {k:'hub_sys',ic:'⚙️',n:'SYSTÉM',o:14,items:{
        stats:'Grafy a přehledy: heisty, příjmy, docházka a aktivita členů.',
        log:'Záznam všech akcí na webu s hledáním a filtry.',
        settings:'Discord webhooky, panic, týdenní příspěvek, koš a zálohy.'}}
    ]}
};

/* názvy v menu: IC / OOC oznámení */
var RENAME={board:'IC OZNÁMENÍ',ooc:'OOC OZNÁMENÍ'};

if(!$('hubCss')){
  var st=document.createElement('style');st.id='hubCss';
  st.textContent=
  '.nav-grp{display:none!important}'+
  'html body .sb-nav .nb.hub-child{display:none!important}'+
  'html body .sb-nav .nb.grp-hide:not(.hub-child){display:flex!important}'+
  '.hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:.8rem;padding:1.2rem 1.4rem 2rem}'+
  '.hub-card{display:flex;align-items:center;gap:1rem;padding:1.1rem 1.2rem;background:var(--card);border:1px solid var(--border);border-radius:14px;color:var(--textb);text-align:left;cursor:pointer;transition:border-color .2s,background .2s,transform .2s}'+
  '.hub-card:hover{border-color:var(--acc);background:var(--surf);transform:translateY(-2px)}'+
  '.hub-ic{flex:none;width:2.8rem;height:2.8rem;display:flex;align-items:center;justify-content:center;font-size:1.6rem;background:var(--surf);border-radius:10px}'+
  '.hub-t{flex:1;min-width:0}.hub-t b{display:block;font-size:1.05rem;font-weight:600;letter-spacing:.04em}'+
  '.hub-t small{display:block;margin-top:.25rem;font-size:.82rem;line-height:1.45;color:var(--text);white-space:normal}'+
  '.hub-go{flex:none;font-size:1.2rem;color:var(--muted);transition:transform .2s,color .2s}'+
  '.hub-card:hover .hub-go{transform:translateX(4px);color:var(--acc)}'+
  '@media(max-width:700px){.hub-grid{grid-template-columns:1fr;padding:.8rem .7rem 2rem}}';
  document.head.appendChild(st);
}

function btnOf(cfg,key){
  var nav=document.querySelector(cfg.nav);if(!nav)return null;
  return nav.querySelector(':scope > .nb[onclick*="\''+key+'\'"]');
}
function childOf(cfg,key){
  return cfg.hubs.filter(function(x){return x.items[key]!==undefined;})[0]||null;
}

function build(scope){
  var cfg=HUBS[scope],nav=document.querySelector(cfg.nav),main=document.querySelector(cfg.main);
  if(!nav||!main)return;
  cfg.hubs.forEach(function(h){
    if(!$(cfg.pre+h.k)){
      var b=document.createElement('button');b.className='nb hub-btn';
      b.setAttribute('onclick',cfg.fn+"('"+h.k+"',this)");
      b.innerHTML='<span class="ni">'+h.ic+'</span><span class="nl">'+h.n+'</span>';
      nav.appendChild(b);
      main.insertAdjacentHTML('beforeend','<div id="'+cfg.pre+h.k+'" class="'+(scope==='m'?'mt':'at')+'"><div class="ph"><div class="pt">'+h.ic+' // '+h.n+'</div></div><div class="hub-grid" id="hubg_'+scope+'_'+h.k+'"></div></div>');
    }
  });
}

function paint(scope){
  var cfg=HUBS[scope];
  cfg.hubs.forEach(function(h){
    var g=$('hubg_'+scope+'_'+h.k);if(!g)return;
    var cards='',guide='';
    Object.keys(h.items).forEach(function(k){
      var b=btnOf(cfg,k);if(!b||b.classList.contains('hidden'))return;
      var ic=b.querySelector('.ni'),nl=b.querySelector('.nl'),name=nl?nl.textContent:k;
      cards+='<button type="button" class="hub-card" data-k="'+k+'"><span class="hub-ic">'+(ic?ic.textContent:'•')+'</span>'+
        '<span class="hub-t"><b>'+name+'</b></span><span class="hub-go">→</span></button>';
        guide+='<div class="hub-gr" data-k="'+k+'"><b><i class="hg-i">'+(ic?ic.textContent:'•')+'</i>'+name+':</b><span>'+h.items[k]+'</span></div>';    });
    var html='<div class="hub-cards">'+cards+'</div>'+(guide?'<div class="hub-line"></div><div class="hub-guide">'+guide+'</div>':'');
    if(g.dataset.h!==html){g.dataset.h=html;g.innerHTML=html;}
    g.onclick=function(e){
      var c=e.target.closest('.hub-card,.hub-gr');if(!c)return;
      goNav(scope,c.getAttribute('data-k'));
    };
  });
}

function layout(scope){
  var cfg=HUBS[scope],nav=document.querySelector(cfg.nav);if(!nav)return;
  Array.prototype.forEach.call(nav.querySelectorAll(':scope > .nb'),function(b){
    var m=/\(\s*'([^']+)'/.exec(b.getAttribute('onclick')||''),
        key=b.id==='adminNavBtn'?'admin':(m?m[1]:null);if(!key)return;
    var hub=cfg.hubs.filter(function(x){return x.k===key;})[0],ch=childOf(cfg,key);
    b.classList.toggle('hub-child',!!ch);
    var ord=hub?hub.o:(cfg.top[key]!==undefined?cfg.top[key]:(key==='admin'?30:20));
    if(b.style.order!==String(ord))b.style.order=ord;
    /* IC / OOC oznámení: výchozí název (přejmenování od Mastermindu dál platí) */
    if(scope==='m'&&RENAME[key]){
      if(b.dataset.defName!==RENAME[key])b.dataset.defName=RENAME[key];
      var nl=b.querySelector('.nl'),cur=(DB.get('menu_cfg')||{}).member;
      var custom=cur&&cur.names&&cur.names[key];
      if(nl&&!custom&&nl.textContent!==RENAME[key])nl.textContent=RENAME[key];
    }
    if(hub){
      var alert=Object.keys(hub.items).some(function(k){
        var c=btnOf(cfg,k);return c&&(c.classList.contains('has-new')||c.querySelector('.nbadge.visible'));});
      b.classList.toggle('has-new',alert);
    }
  });
  var act=document.querySelector(cfg.main+' .'+(scope==='m'?'mt':'at')+'.active');
  if(act){
    var tab=act.id.slice(3),hub2=childOf(cfg,tab);
    if(hub2){
      Array.prototype.forEach.call(nav.querySelectorAll(':scope > .nb'),function(b){
        b.classList.toggle('active',b===btnOf(cfg,hub2.k));
      });
    }
  }
}

function tick(){
  if(document.hidden||!getMember())return;
  ['m','a'].forEach(function(s){try{build(s);layout(s);paint(s);}catch(e){console.error('hub',e);}});
}
var _mt=window.mTab;window.mTab=function(){var r=_mt.apply(this,arguments);try{layout('m');}catch(e){}return r;};
var _at=window.aTab;window.aTab=function(){var r=_at.apply(this,arguments);try{layout('a');}catch(e){}return r;};
setInterval(tick,1000);setTimeout(tick,300);
})();

/* ===== FINANCE: slučující (atomický) zápis, souběžné zápisy se neztratí ===== */
(function(){
'use strict';
var KEYS=['finance','incomes','acctlog','drugsales','xtc_sales','moneyreq','vy_batches','vy_sales'];
var pend={},Q=Promise.resolve();
function copy(o){return o==null?o:JSON.parse(JSON.stringify(o));}
function sig(x){return JSON.stringify(x===undefined?null:x);}
function isArr(a){return Array.isArray(a);}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}

/* ── rozdíl mezi starým a novým stavem (podle id záznamů) ── */
function colsOf(v){
  if(isArr(v))return {'':v};
  var o={};
  if(v&&typeof v==='object')Object.keys(v).forEach(function(k){if(isArr(v[k]))o[k]=v[k];});
  return o;
}
function diff(prev,next){
  var P=colsOf(prev),N=colsOf(next),d={cols:{},scal:{},ok:true};
  Object.keys(N).forEach(function(p){
    var pa=P[p]||[],na=N[p],pm={},nm={},c={add:[],del:[],mod:[]};
    pa.forEach(function(x){if(!x||x.id==null)d.ok=false;else pm[x.id]=x;});
    na.forEach(function(x){if(!x||x.id==null)d.ok=false;else nm[x.id]=x;});
    na.forEach(function(x){
      if(!x||x.id==null)return;
      if(!pm[x.id])c.add.push(x);else if(sig(pm[x.id])!==sig(x))c.mod.push(x);
    });
    pa.forEach(function(x){if(x&&x.id!=null&&!nm[x.id])c.del.push(x.id);});
    if(c.add.length||c.del.length||c.mod.length)d.cols[p]=c;
  });
  if(next&&typeof next==='object'&&!isArr(next)){
    Object.keys(next).forEach(function(k){
      if(!isArr(next[k])&&sig(next[k])!==sig((prev||{})[k]))d.scal[k]=next[k];
    });
  }
  return d;
}
function apply(base,d,arrTop){
  var out=base==null?(arrTop?[]:{}):copy(base);
  Object.keys(d.cols).forEach(function(p){
    var c=d.cols[p],arr=arrTop?out:(isArr(out[p])?out[p]:[]);
    var delS={},modM={},have={};
    c.del.forEach(function(id){delS[id]=1;});
    c.mod.forEach(function(x){modM[x.id]=x;});
    var res=arr.filter(function(x){return !(x&&delS[x.id]);}).map(function(x){
      if(x&&x.id!=null)have[x.id]=1;
      return (x&&modM[x.id])?modM[x.id]:x;
    });
    c.add.forEach(function(x){if(!have[x.id])res.push(x);});
    if(arrTop)out=res;else out[p]=res;
  });
  if(!arrTop)Object.keys(d.scal).forEach(function(k){out[k]=d.scal[k];});
  return out;
}

/* ── zápis s kontrolou verze (compare-and-swap) ── */
async function cas(key,d,arrTop){
  for(var n=0;n<10;n++){
    var r=await sb.from(TABLE).select('value,updated_at').eq('key',key).maybeSingle();
    if(r.error)throw r.error;
    var next=apply(r.data?r.data.value:null,d,arrTop),now=new Date().toISOString(),res;
    if(!r.data){
      res=await sb.from(TABLE).insert({key:key,value:next,updated_at:now});
      if(res.error){if(String(res.error.code)==='23505')continue;throw res.error;}
    }else{
      res=await sb.from(TABLE).update({value:next,updated_at:now}).eq('key',key).eq('updated_at',r.data.updated_at).select('key');
      if(res.error)throw res.error;
      if(!res.data||!res.data.length){await sleep(40+Math.random()*80);continue;}   // mezitím někdo zapsal → znovu
    }
    return next;
  }
  throw new Error('Konflikt zápisu');
}
async function resync(key){
  try{
    var r=await sb.from(TABLE).select('value').eq('key',key).maybeSingle();
    if(r.data&&r.data.value!==undefined&&!pend[key]){DB.cache[key]=r.data.value;scheduleRefresh();}
  }catch(e){}
}

/* ── obalení DB.set ── */
var _set=DB.set;
DB.set=function(k,v){
  if(KEYS.indexOf(k)===-1||!sb||!tscToken||v==null)return _set.apply(this,arguments);
  var prev=DB.cache[k],d=diff(prev,v);
  if(!d.ok)return _set.apply(this,arguments);          // záznamy bez id → staré chování
  /* smazané příjmy dál padají do koše */
  if(k==='incomes'&&d.cols['']&&d.cols[''].del.length){
    try{
      var me=getMember(),tr=DB.get('trash');tr=isArr(tr)?tr:[];
      (prev||[]).forEach(function(x){
        if(x&&d.cols[''].del.indexOf(x.id)!==-1)tr.unshift({id:uid(),key:'incomes',item:x,by:me?me.displayName:'?',ts:Date.now()});
      });
      DB.set('trash',tr.slice(0,150));
    }catch(e){console.error('trash',e);}
  }
  DB.cache[k]=copy(v);DB.lastWrite[k]=Date.now();      // okamžitě viditelné
  if(!Object.keys(d.cols).length&&!Object.keys(d.scal).length)return;
  var arrTop=isArr(v);
  pend[k]=(pend[k]||0)+1;
  var p=Q.then(function(){return cas(k,d,arrTop);});
  Q=p.catch(function(){});
  p.then(function(merged){
    pend[k]--;
    DB.lastWrite[k]=Date.now();
    if(!pend[k]&&sig(merged)!==sig(DB.cache[k])){DB.cache[k]=merged;scheduleRefresh();}  // doplní záznamy od ostatních
  },function(e){
    pend[k]--;console.error('fin cas',k,e);
    toast('Uložení se nepovedlo ('+k+') — data se znovu načítají','error',5000);
    resync(k);
  });
};

/* upozornění při zavření stránky, dokud něco neodešlo */
window.addEventListener('beforeunload',function(e){
  var n=0;Object.keys(pend).forEach(function(k){n+=pend[k]||0;});
  if(n){e.preventDefault();e.returnValue='';}
});
})();

/* ===== CHANGELOG: grafický changelog + odeslání na Discord (jen admin) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function arr(a){return Array.isArray(a)?a:[];}

if(!SECTIONS.some(function(x){return x.key==='changelog';}))SECTIONS.push({key:'changelog',label:'Changelog — jen vlastní webhook, bez něj se neposílá'});
LOG_ICONS.changelog='📋';LOG_LABELS.changelog='CHANGELOG';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.changelog='E';

var TYPES={
  new :{ic:'✨',n:'Nové',      c:0x2ecc71,css:'#2ecc71'},
  look:{ic:'🎨',n:'Vzhled',    c:0x9b59b6,css:'#9b59b6'},
  opt :{ic:'⚡',n:'Optimalizace',c:0xf1c40f,css:'#f1c40f'},
  fix :{ic:'🐛',n:'Opravy',    c:0xe74c3c,css:'#e74c3c'},
  chg :{ic:'🔧',n:'Změny',     c:0x3498db,css:'#3498db'},
  sec :{ic:'🔒',n:'Bezpečnost',c:0x95a5a6,css:'#95a5a6'}
};
var ORD=['new','look','opt','fix','chg','sec'];
var KEYMAP={nove:'new',new:'new','+':'new',vzhled:'look',design:'look',look:'look',ui:'look',
  opt:'opt',optimalizace:'opt',rychlost:'opt',oprava:'fix',opravy:'fix',fix:'fix',bug:'fix',
  zmena:'chg',zmeny:'chg',chg:'chg',change:'chg',bezpecnost:'sec',security:'sec',sec:'sec'};

var rows=[{t:'new',x:''}],editId=null;

/* ── styl ── */
if(!$('clCss')){
  var st=document.createElement('style');st.id='clCss';
  st.textContent=
   '.cl-wrap{max-width:980px;margin:0 auto;padding:0 0 2.5rem}'+
   '.cl-row{display:flex;gap:.5rem;align-items:center;margin-bottom:.4rem}'+
   '.cl-row select{flex:none;width:150px;background:var(--surf);border:1px solid var(--border);color:var(--textb);padding:.5rem;color-scheme:dark}'+
   '.cl-row input{flex:1;min-width:0;background:transparent;border:0;border-bottom:1px solid var(--brite);color:var(--textb);padding:.5rem .3rem;font-size:.95rem;outline:0}'+
   '.cl-row input:focus{border-bottom-color:var(--acc)}'+
   '.cl-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:0 1.2rem}'+
   '.cl-grid .form-panel{margin:0!important}'+
   '.cl-prev{background:#2b2d31;border-left:4px solid var(--c,#c49a14);border-radius:6px;padding:.9rem 1rem;color:#dbdee1;font-family:system-ui,Segoe UI,sans-serif!important;font-size:.9rem;line-height:1.45}'+
   '.cl-prev *{font-family:system-ui,Segoe UI,sans-serif!important}'+
   '.cl-prev .t{font-weight:700;color:#fff;font-size:1rem;margin-bottom:.3rem}'+
   '.cl-prev .d{color:#dbdee1;margin-bottom:.5rem;white-space:pre-wrap}'+
   '.cl-prev .f{margin-top:.55rem}.cl-prev .f b{display:block;color:#fff;font-size:.88rem}'+
   '.cl-prev .f div{padding-left:.2rem}'+
   '.cl-prev img{max-width:100%;border-radius:4px;margin-top:.6rem}'+
   '.cl-prev .ft{margin-top:.7rem;font-size:.72rem;color:#949ba4}'+
   '.cl-hist{margin:0 1.2rem}'+
   '.cl-h{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;padding:.7rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--acc-dim)}'+
   '.cl-h .v{font:700 1.1rem Orbitron,sans-serif!important;color:var(--acc)}'+
   '.cl-h .w{flex:1;min-width:180px;color:var(--textb)}.cl-h .w small{display:block;color:var(--muted);font-size:.75rem}'+
   '@media(max-width:900px){.cl-grid{grid-template-columns:1fr}}'+
   '@media(max-width:700px){.cl-grid,.cl-hist{margin-left:.7rem;margin-right:.7rem}.cl-row select{width:110px}}';
  document.head.appendChild(st);
}

/* ── záložka v Administraci ── */
(function inject(){
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(!an||!am||$('at-changelog'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"aTab('changelog',this)");
  b.innerHTML='<span class="ni">📋</span><span class="nl">CHANGELOG</span>';
  var af=an.querySelector('.nb[onclick*="\'stats\'"]')||an.querySelector('.nb[onclick*="\'log\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else an.appendChild(b);
  am.insertAdjacentHTML('beforeend','<div id="at-changelog" class="at"><div class="ph"><div class="pt">📋 // CHANGELOG</div></div><div id="clRoot" class="cl-wrap"></div></div>');
})();

/* ── data ── */
function hist(){return arr(DB.get('changelog'));}
function nextVer(){
  var h=hist();if(!h.length)return '2.1';
  var p=String(h[h.length-1].ver||'2.0').split('.').map(function(n){return parseInt(n,10)||0;});
  p[p.length-1]++;return p.join('.');
}
function collect(){
  var items=[];
  Array.prototype.forEach.call(document.querySelectorAll('#clRows .cl-row'),function(r){
    var t=r.querySelector('select').value,x=r.querySelector('input').value.trim();
    if(x)items.push({t:t,x:x.slice(0,300)});
  });
  return {ver:$('cl-ver').value.trim().slice(0,12),title:$('cl-title').value.trim().slice(0,80),
    intro:$('cl-intro').value.trim().slice(0,600),banner:$('cl-banner').value.trim(),items:items};
}
function syncRows(){
  rows=[];
  Array.prototype.forEach.call(document.querySelectorAll('#clRows .cl-row'),function(r){
    rows.push({t:r.querySelector('select').value,x:r.querySelector('input').value});
  });
  if(!rows.length)rows=[{t:'new',x:''}];
}

/* ── sestavení formuláře ── */
function build(){
  var root=$('clRoot');root.dataset.built='1';
  root.innerHTML=
  '<div class="cl-grid"><div class="form-panel"><div class="fp-title" id="clFT">// NOVÝ CHANGELOG</div><div class="form-grid">'+
    '<div class="field-group"><label class="fl">VERZE *</label><div class="iw"><span class="ip">v</span><input type="text" id="cl-ver" maxlength="12"/></div></div>'+
    '<div class="field-group"><label class="fl">NÁZEV AKTUALIZACE</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="cl-title" maxlength="80" placeholder="např. Vánoční update"/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">ÚVODNÍ VĚTA</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="cl-intro" maxlength="600" placeholder="Volitelné krátké shrnutí…"/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">BANNER — URL OBRÁZKU (nepovinné)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="cl-banner" placeholder="https://r2.fivemanage.com/..."/></div></div>'+
    '<div class="field-group fg-full"><label class="fl">RYCHLÉ VLOŽENÍ (jeden řádek = jedna změna, např. „vzhled: nový panel“, „oprava: sklad“)</label>'+
      '<textarea id="cl-bulk" class="adm-ta" style="min-height:80px" placeholder="nové: Záložka Changelog&#10;vzhled: Nový panel financí&#10;optimalizace: Rychlejší načítání&#10;oprava: Kalendář na mobilu"></textarea>'+
      '<div style="margin-top:.4rem"><button type="button" class="btn-ghost small" id="clBulkGo">⤵ ROZLOŽIT DO ŘÁDKŮ</button></div></div>'+
    '<div class="field-group fg-full"><label class="fl">ZMĚNY *</label><div id="clRows"></div>'+
      '<button type="button" class="btn-micro" id="clAdd">+ PŘIDAT ŘÁDEK</button></div>'+
  '</div><div class="fp-ftr"><button class="btn-acc small" id="clSend">📤 ODESLAT NA DISCORD</button>'+
    '<button class="btn-ghost small" id="clSave">💾 JEN ULOŽIT</button><button class="btn-ghost small" id="clReset">ZRUŠIT</button>'+
    '<label class="ping-chk"><input type="checkbox" id="cl-ping"/><span>🔔 Označit Member</span></label><span id="clSt" class="smsg"></span></div></div>'+
  '<div class="form-panel"><div class="fp-title">// NÁHLED</div><div id="clPrev" class="cl-prev"></div></div></div>'+
  '<div class="sh" style="margin-top:1.2rem">// HISTORIE CHANGELOGŮ</div><div id="clHist" class="cl-hist"></div>';

  $('cl-ver').value=nextVer();
  rowsPaint();prev();

  root.addEventListener('input',function(e){if(e.target.closest('.cl-grid'))prev();});
  root.addEventListener('change',function(e){if(e.target.closest('.cl-grid'))prev();});
  root.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    if(b.id==='clAdd'){syncRows();rows.push({t:rows.length?rows[rows.length-1].t:'new',x:''});rowsPaint();prev();
      var l=document.querySelectorAll('#clRows .cl-row input');if(l.length)l[l.length-1].focus();}
    else if(b.classList.contains('cl-del')){syncRows();rows.splice(+b.getAttribute('data-i'),1);if(!rows.length)rows=[{t:'new',x:''}];rowsPaint();prev();}
    else if(b.id==='clBulkGo')bulk();
    else if(b.id==='clSend')submit(true);
    else if(b.id==='clSave')submit(false);
    else if(b.id==='clReset')reset();
    else if(b.getAttribute('data-h')){
      var a=b.getAttribute('data-h'),id=b.getAttribute('data-id');
      if(a==='resend')resend(id);else if(a==='edit')load(id);else if(a==='del')del(id);
    }
  });
}
function rowsPaint(){
  $('clRows').innerHTML=rows.map(function(r,i){
    return '<div class="cl-row"><select>'+ORD.map(function(k){return '<option value="'+k+'"'+(r.t===k?' selected':'')+'>'+TYPES[k].ic+' '+TYPES[k].n+'</option>';}).join('')+'</select>'+
      '<input type="text" maxlength="300" placeholder="Co se změnilo…" value="'+esc(r.x).replace(/<br>/g,' ')+'"/>'+
      '<button type="button" class="btn-micro del cl-del" data-i="'+i+'" title="Odebrat">✕</button></div>';
  }).join('');
}
function bulk(){
  var ta=$('cl-bulk'),lines=ta.value.split('\n').map(function(s){return s.trim();}).filter(Boolean);
  if(!lines.length){toast('Nejdřív něco vlož','error');return;}
  syncRows();rows=rows.filter(function(r){return r.x.trim();});
  lines.forEach(function(l){
    var m=/^[-•*]?\s*([^:]{1,14}):\s*(.+)$/.exec(l),t='new',x=l.replace(/^[-•*]\s*/,'');
    if(m){var k=KEYMAP[normS(m[1]).trim()];if(k){t=k;x=m[2].trim();}}
    else if(/^\+\s*/.test(l)){x=l.replace(/^\+\s*/,'');}
    rows.push({t:t,x:x});
  });
  ta.value='';rowsPaint();prev();toast('Rozloženo do řádků ✓','success');
}

/* ── náhled ── */
function color(items){
  var cnt={};items.forEach(function(i){cnt[i.t]=(cnt[i.t]||0)+1;});
  var best=ORD.filter(function(k){return cnt[k];}).sort(function(a,b){return cnt[b]-cnt[a];})[0];
  return TYPES[best||'new'];
}
function prev(){
  var e=$('clPrev');if(!e)return;
  var d=collect(),c=color(d.items),by=(getMember()||{}).displayName||'';
  e.style.setProperty('--c',c.css);
  var h='<div class="t">📋 CHANGELOG — v'+esc(d.ver||'?')+(d.title?' · '+esc(d.title):'')+'</div>'+(d.intro?'<div class="d">'+esc(d.intro)+'</div>':'');
  ORD.forEach(function(k){
    var it=d.items.filter(function(i){return i.t===k;});if(!it.length)return;
    h+='<div class="f"><b>'+TYPES[k].ic+' '+TYPES[k].n+'</b>'+it.map(function(i){return '<div>• '+esc(i.x)+'</div>';}).join('')+'</div>';
  });
  if(!d.items.length)h+='<div class="f" style="color:#949ba4">Přidej aspoň jednu změnu…</div>';
  if(/^https?:\/\//i.test(d.banner))h+='<img src="'+esc(d.banner)+'" alt="" onerror="this.style.display=\'none\'"/>';
  h+='<div class="ft">'+esc(by)+' • '+esc(nowStr())+'</div>';
  e.innerHTML=h;
}

/* ── Discord embed ── */
function embedOf(d,by){
  var c=color(d.items);
  var fields=[];
  ORD.forEach(function(k){
    var it=d.items.filter(function(i){return i.t===k;});if(!it.length)return;
    var parts=splitText(it.map(function(i){return '• '+i.x;}).join('\n'),1000);
    parts.forEach(function(p,i){fields.push([i===0?TYPES[k].ic+' '+TYPES[k].n:'\u200b',p,false]);});
  });
  var em=rich(c.c,'📋 CHANGELOG — v'+d.ver+(d.title?' · '+d.title:''),d.intro||null,fields,
    {by:by,img:/^https?:\/\//i.test(d.banner)?d.banner:'',big:true});
  em.timestamp=new Date().toISOString();
  return em;
}
function hookOk(){
  var s=DB.get('settings')||{},sec=(s.sections||{}).changelog||{};
  if(sec.on===false){toast('Sekce „Changelog“ je v Nastavení vypnutá','error',4500);return false;}
  if(!(sec.url||'').trim()){toast('Nastav webhook sekce „Changelog“ (Nastavení → Discord po sekcích)','error',5000);return false;}
  return true;
}
function sendEntry(d,by,ping){
  addLog('changelog',by+' vydal changelog v'+d.ver+(d.title?' — '+d.title:'')+' ('+d.items.length+' změn).',
    {private:true,extraPing:ping,embed:embedOf(d,by)});
}

/* ── akce ── */
function submit(send){
  var m=getMember(),st=$('clSt');
  if(!m||!isAdmin()){toast('Changelog smí tvořit jen admin','error');return;}
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var d=collect();
  if(!d.ver){err('// ZADEJ VERZI');return;}
  if(!d.items.length){err('// PŘIDEJ ALESPOŇ JEDNU ZMĚNU');return;}
  if(send&&!hookOk())return;
  var list=hist(),rec;
  if(editId&&(rec=list.filter(function(x){return x.id===editId;})[0])){
    Object.assign(rec,d,{edited:nowStr()});
  }else{
    rec={id:uid(),ver:d.ver,title:d.title,intro:d.intro,banner:d.banner,items:d.items,date:nowStr(),ts:Date.now(),by:m.displayName,sent:false};
    list.push(rec);
  }
  if(send){rec.sent=true;rec.sentAt=nowStr();}
  if(list.length>100)list=list.slice(-100);
  DB.set('changelog',list);
  if(send)sendEntry(d,m.displayName,pingBox('cl-ping'));
  st.style.color='';st.textContent=send?'// ODESLÁNO':'// ULOŽENO';setTimeout(function(){st.textContent='';},2500);
  toast(send?'Changelog odeslán na Discord ✓':'Changelog uložen ✓','success');
  if(send&&typeof window.tscBurst==='function')window.tscBurst();
  reset();
}
function reset(){
  editId=null;rows=[{t:'new',x:''}];
  ['cl-title','cl-intro','cl-banner','cl-bulk'].forEach(function(i){var e=$(i);if(e)e.value='';});
  $('cl-ver').value=nextVer();$('cl-ping').checked=false;$('clFT').textContent='// NOVÝ CHANGELOG';$('clSend').textContent='📤 ODESLAT NA DISCORD';
  rowsPaint();prev();paintHist();
}
function load(id){
  var r=hist().filter(function(x){return x.id===id;})[0];if(!r)return;
  editId=id;rows=arr(r.items).map(function(i){return {t:i.t,x:i.x};});
  $('cl-ver').value=r.ver||'';$('cl-title').value=r.title||'';$('cl-intro').value=r.intro||'';$('cl-banner').value=r.banner||'';
  $('clFT').textContent='// UPRAVIT CHANGELOG v'+r.ver;$('clSend').textContent='📤 ULOŽIT A ODESLAT';
  rowsPaint();prev();$('clFT').scrollIntoView({behavior:'smooth',block:'center'});
}
function resend(id){
  var m=getMember(),r=hist().filter(function(x){return x.id===id;})[0];
  if(!m||!isAdmin()||!r||!hookOk())return;
  sendEntry(r,m.displayName,'');
  var l=hist(),x=l.filter(function(y){return y.id===id;})[0];if(x){x.sent=true;x.sentAt=nowStr();DB.set('changelog',l);}
  toast('Changelog znovu odeslán ✓','success');paintHist();
}
function del(id){
  var m=getMember(),r=hist().filter(function(x){return x.id===id;})[0];
  if(!m||!isAdmin()||!r)return;
  function go(){DB.set('changelog',hist().filter(function(x){return x.id!==id;}));
    addLog('changelog',m.displayName+' smazal changelog v'+r.ver+'.',{noDiscord:true});toast('Smazáno','info');paintHist();}
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT CHANGELOG?',text:esc('v'+r.ver+(r.title?' — '+r.title:'')),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);else go();
}
function paintHist(){
  var h=$('clHist');if(!h)return;
  var l=hist().slice().reverse();
  h.innerHTML=l.length?l.map(function(r){
    var n=arr(r.items).length;
    return '<div class="cl-h"><span class="v">v'+esc(r.ver)+'</span><span class="w">'+esc(r.title||'(bez názvu)')+
      '<small>'+esc(r.date)+' · '+esc(r.by||'')+' · '+n+' změn · '+(r.sent?'✅ odesláno '+esc(r.sentAt||''):'📝 jen uloženo')+'</small></span>'+
      '<button class="btn-micro" data-h="resend" data-id="'+esc(r.id)+'" title="Odeslat znovu">📤</button>'+
      '<button class="btn-micro" data-h="edit" data-id="'+esc(r.id)+'" title="Upravit">✎</button>'+
      '<button class="btn-micro del" data-h="del" data-id="'+esc(r.id)+'" title="Smazat">✕</button></div>';
  }).join(''):'<div class="empty-s">// Zatím žádný changelog</div>';
}

function render(){
  var m=getMember(),root=$('clRoot');if(!m||!root)return;
  if(!isAdmin()){root.innerHTML='';root.dataset.built='';return;}
  if(!root.dataset.built)build();
  paintHist();
}
if(typeof A_RENDER!=='undefined')A_RENDER.changelog=render;
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='changelog')render();return r;};
})();

/* ══ VYLEPŠENÍ 3 — načíst PO tsc.js ══
   1) Rychlé akce na Oznámeních
   2) Štítek NOVÉ (příspěvky do 24 h) + sbalení dlouhých příspěvků
   3) Tlačítko „nahoru“
   4) Lišta při přepnutí záložky
   5) Ripple efekt na tlačítkách
   6) Nápověda kláves (stiskni ?)                                         */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function ready(){return typeof getMember==='function'&&!!getMember();}

/* 1) RYCHLÉ AKCE */
var QA=[['💎','Heist report','heist'],['💰','Nahlásit příjem','finance'],['📝','Omluvenka','excuse'],
        ['📢','Hlášení','report'],['📅','Kalendář','calendar'],['📦','Sklad','warehouse']];
function quick(){
  var tab=$('mt-board');
  if(!tab||!tab.classList.contains('active')||$('quickBar'))return;
  var anchor=tab.querySelector('.gk-card')||tab.querySelector('.ph');
  if(!anchor)return;
  var bar=document.createElement('div');bar.id='quickBar';bar.className='qa-bar';
  bar.innerHTML='<span class="qa-t">⚡ RYCHLÉ AKCE</span>'+QA.map(function(q){
    return '<button type="button" class="qa-b" data-go="'+q[2]+'"><i>'+q[0]+'</i>'+q[1]+'</button>';}).join('');
  bar.addEventListener('click',function(e){
    var b=e.target.closest('[data-go]');
    if(b&&typeof goNav==='function')goNav('m',b.getAttribute('data-go'));
  });
  anchor.after(bar);
}

/* 2) NOVÉ + sbalení */
function posts(){
  var tab=$('mt-board'),host=$('boardPosts');
  if(!tab||!host||!tab.classList.contains('active'))return;
  var list=(DB.get('board')||[]).slice().reverse();
  host.querySelectorAll(':scope > .board-post').forEach(function(c,i){
    var p=list[i];if(!p)return;
    if(!c.dataset.nw){
      c.dataset.nw='1';
      var d=typeof parseCz==='function'?parseCz(p.date):null;
      var t=c.querySelector('.bp-title');
      if(d&&t&&Date.now()-d.getTime()<864e5)t.insertAdjacentHTML('beforeend','<span class="new-tag">NOVÉ</span>');
    }
    var b=c.querySelector('.bp-body');
    if(b&&!c.dataset.cl&&b.scrollHeight>190){
      c.dataset.cl='1';b.classList.add('clamped');
      var btn=document.createElement('button');btn.type='button';btn.className='bp-more';btn.textContent='▼ ZOBRAZIT VÍCE';
      btn.onclick=function(){
        var open=b.classList.toggle('clamped');
        btn.textContent=open?'▼ ZOBRAZIT VÍCE':'▲ ZOBRAZIT MÉNĚ';
      };
      b.after(btn);
    }
  });
}

/* 3) TLAČÍTKO NAHORU */
var bt=document.createElement('button');
bt.id='backTop';bt.type='button';bt.title='Nahoru';bt.setAttribute('aria-label','Nahoru');bt.textContent='↑';
document.body.appendChild(bt);
bt.onclick=function(){
  window.scrollTo({top:0,behavior:'smooth'});
  document.querySelectorAll('.main').forEach(function(m){m.scrollTo({top:0,behavior:'smooth'});});
};
document.addEventListener('scroll',function(e){
  var t=e.target,y=(t===document||t===document.documentElement)?window.scrollY:(t.classList&&t.classList.contains('main')?t.scrollTop:null);
  if(y===null)return;
  bt.classList.toggle('on',y>400);
},true);

/* 4) LIŠTA PŘI PŘEPNUTÍ ZÁLOŽKY */
var bar=document.createElement('div');bar.id='tabBar';document.body.appendChild(bar);
function flash(){bar.classList.remove('go');void bar.offsetWidth;bar.classList.add('go');}
['mTab','aTab'].forEach(function(n){
  var o=window[n];if(typeof o!=='function')return;
  window[n]=function(){var r=o.apply(this,arguments);try{flash();}catch(e){}return r;};
});

/* 5) RIPPLE */
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.btn-acc,.btn-ghost,.f3-btn,.hub-card,.qa-b');
  if(!b||b.disabled)return;
  var r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*2,sp=document.createElement('span');
  sp.className='rip';
  sp.style.cssText='width:'+s+'px;height:'+s+'px;left:'+(e.clientX-r.left-s/2)+'px;top:'+(e.clientY-r.top-s/2)+'px';
  b.appendChild(sp);setTimeout(function(){sp.remove();},650);
},true);

/* 6) NÁPOVĚDA KLÁVES */
function help(){
  var old=$('kbHelp');if(old){old.remove();return;}
  var ov=document.createElement('div');ov.id='kbHelp';ov.className='modal-ov';
  ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  ov.innerHTML='<div class="modal-box" style="max-width:420px;width:92vw"><div class="modal-title">⌨ KLÁVESOVÉ ZKRATKY</div>'+
    '<div class="kb-list">'+
    '<kbd>Ctrl + K</kbd><span>Rychlé hledání a skok na záložku</span>'+
    '<kbd>Alt + 1–9</kbd><span>Přepnutí záložky podle pořadí v menu</span>'+
    '<kbd>Ctrl + Alt + +/−</kbd><span>Velikost webu</span>'+
    '<kbd>?</kbd><span>Tato nápověda</span>'+
    '<kbd>Esc</kbd><span>Zavřít okno</span></div>'+
    '<div class="modal-ftr"><button class="btn-ghost small" id="kbX">ZAVŘÍT</button></div></div>';
  document.body.appendChild(ov);
  function close(){document.removeEventListener('keydown',key,true);ov.remove();}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
  document.addEventListener('keydown',key,true);
  $('kbX').onclick=close;
  ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
}
document.addEventListener('keydown',function(e){
  if(e.key!=='?'||e.ctrlKey||e.metaKey||e.altKey||!ready())return;
  var a=document.activeElement;
  if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||(a&&a.isContentEditable))return;
  e.preventDefault();help();
});

/* 7) NOVINKY — okno pro všechny členy, čte changelog z Administrace */
var CT={new:['✨','Nové'],look:['🎨','Vzhled'],opt:['⚡','Optimalizace'],fix:['🐛','Opravy'],chg:['🔧','Změny'],sec:['🔒','Bezpečnost']};
var CORD=['new','look','opt','fix','chg','sec'];
function clList(){var a=DB.get('changelog');return Array.isArray(a)?a:[];}
function clLast(){var l=clList();return l.length?l[l.length-1].id:'';}
function clSeen(){try{return localStorage.getItem('tsc_cl_seen')||'';}catch(e){return '';}}
function openNews(){
  var old=$('newsOv');if(old){old.remove();return;}
  var list=clList().slice().reverse().slice(0,10),seen=clSeen();
  var body=list.length?list.map(function(r,i){
    var groups=CORD.map(function(k){
      var it=(r.items||[]).filter(function(x){return x.t===k;});
      return it.map(function(x){
        return '<div class="news-it"><span class="news-ic">'+CT[k][0]+'</span><div class="news-tx"><b>'+esc(CT[k][1])+'</b><span>'+esc(x.x)+'</span></div></div>';
      }).join('');
    }).join('');
    return '<div class="news-head"><span class="news-ver">v'+esc(r.ver)+'</span><div><b>'+esc(r.title||'Aktualizace')+'</b>'+
      (i===0&&r.id!==seen?'<i class="news-new">NOVÉ</i>':'')+'<div class="news-date">'+esc(r.date||'')+'</div></div></div>'+
      (r.intro?'<div class="att-hint" style="margin-bottom:.5rem">'+esc(r.intro)+'</div>':'')+
      '<div class="news-list" style="margin-bottom:1.2rem">'+groups+'</div>';
  }).join(''):'<div class="empty-s">// Vedení zatím nezveřejnilo žádný changelog</div>';
  var ov=document.createElement('div');ov.id='newsOv';ov.className='modal-ov';
  ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  ov.innerHTML='<div class="modal-box news-box"><div class="modal-title">🆕 CO JE NOVÉHO</div>'+body+
    '<div class="modal-ftr"><button class="btn-ghost small" id="newsX">ZAVŘÍT</button></div></div>';
  document.body.appendChild(ov);
  try{localStorage.setItem('tsc_cl_seen',clLast());}catch(e){}
  function close(){document.removeEventListener('keydown',key,true);ov.remove();newsBtn();}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
  document.addEventListener('keydown',key,true);
  $('newsX').onclick=close;
  ov.addEventListener('mousedown',function(e){if(e.target===ov)close();});
  newsBtn();
}
function newsBtn(){
  document.querySelectorAll('.sb-foot').forEach(function(f){
    var b=f.querySelector('.news-btn');
    if(!b){
      b=document.createElement('button');b.type='button';b.className='btn-back news-btn foot-mini';
      b.textContent='🆕 NOVINKY';b.title='Co je nového';b.onclick=openNews;
      f.insertBefore(b,f.lastElementChild);
    }
    b.classList.toggle('unseen',!!clLast()&&clLast()!==clSeen());
  });
}

/* smyčka */
setInterval(function(){
  if(document.hidden||!ready())return;
  try{quick();posts();newsBtn();}catch(e){console.error('vylepseni3',e);}
},1200);
})();

/* ===== NEAKTIVITA: automatická varování na Discord („Automatický Systém TSC“) ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function num(v,d){var n=parseFloat(v);return isNaN(n)||n<0?d:n;}
var DAY=864e5;

if(!SECTIONS.some(function(x){return x.key==='inactive';}))SECTIONS.push({key:'inactive',label:'Neaktivita členů (Automatický Systém TSC)'});
LOG_ICONS.inactive='💤';LOG_LABELS.inactive='NEAKTIVITA';

/* ── nastavení ── */
function cfg(){
  var c=DB.get('inactcfg')||{};
  return {on:c.on!==false,days:Math.max(1,num(c.days,7)),repeat:num(c.repeat,3),ping:c.ping!==false,since:c.since||0};
}
function canEdit(){var m=getMember();return !!m&&ADMIN_POS.indexOf(m.position)!==-1;}
function ready(){return !!currentMemberId&&!!sb&&!!DB.cache&&DB.cache.members!==undefined;}

/* člen s přijatou omluvenkou, která pokrývá dnešek, se nehlídá */
function excused(m){
  var t=new Date(),today=new Date(t.getFullYear(),t.getMonth(),t.getDate(),12).getTime();
  return (DB.get('excuses')||[]).some(function(e){
    if(e.memberId!==m.id||e.status!=='accepted'||!e.date)return false;
    var a=new Date(e.date+'T00:00:00').getTime(),b=new Date((e.dateTo||e.date)+'T23:59:59').getTime();
    return !isNaN(a)&&!isNaN(b)&&today>=a&&today<=b;
  });
}
/* poslední aktivita = poslední „seen“ (ping každé 2 min při otevřeném webu) */
function lastSeen(m,c){
  var s=DB.cache['seen_'+m.id];
  return typeof s==='number'?s:(c.since||Date.now());
}
function inactive(c){
  var now=Date.now(),lim=c.days*DAY;
  return (DB.get('members')||[]).filter(function(m){return !m.hidden&&!m.panic;}).map(function(m){
    var last=lastSeen(m,c);return {m:m,last:last,idle:now-last};
  }).filter(function(x){return x.idle>=lim&&!excused(x.m);})
    .sort(function(a,b){return b.idle-a.idle;});
}
function dText(ms){
  var d=Math.floor(ms/DAY);
  if(d<1)return 'méně než den';
  return d+' '+(d===1?'den':(d>=2&&d<=4?'dny':'dní'));
}

/* ── odeslání ── */
function send(list,c,manual,hbase){
  if(!list.length)return;
  var meS=getMember();
  histPush(list.map(function(x){return {ts:Date.now(),id:x.m.id,name:x.m.displayName,kind:manual?'manual':'auto',by:manual&&meS?meS.displayName:'',idle:x.idle};}),hbase);
  var lines=list.map(function(x){
    var tag=x.m.discordId?' (<@'+x.m.discordId+'>)':'';
    return '• **'+x.m.displayName+'**'+tag+' — bez aktivity **'+dText(x.idle)+'**';
  }).join('\n');
  var em={
    author:{name:'🤖 Automatický Systém TSC'},
    title:'💤 UPOZORNĚNÍ NA NEAKTIVITU',
    description:'Tito členové se na webu neobjevili déle než **'+c.days+' '+(c.days===1?'den':(c.days<5?'dny':'dní'))+'**:\n\n'+lines+
      '\n\nPokud máš důvod, pošli **omluvenku** (záložka Omluvenky).',
    color:0xe67e22,
    footer:{text:'Automatický Systém TSC'+(manual?' • ruční odeslání • ':' • ')+nowStr()},
    timestamp:new Date().toISOString()
  };
  var ping=c.ping?list.filter(function(x){return x.m.discordId;}).map(function(x){return '<@'+x.m.discordId+'>';}).join(' '):'';
  addLog('inactive','Automatický Systém TSC: neaktivní — '+list.map(function(x){return x.m.displayName+' ('+dText(x.idle)+')';}).join(', ')+'.',
    {embed:em,extraPing:ping});
}

/* ruční upozornění jednoho člena (bez ohledu na limit dnů) */
function sendOne(id){
  var me=getMember(),m=(DB.get('members')||[]).filter(function(x){return x.id===id;})[0];
  if(!me||!canEdit()){toast('Ruční upozornění smí poslat jen vedení','error');return;}
  if(!m)return;
  if(excused(m)){toast(m.displayName+' má schválenou omluvenku na dnešek — upozornění se neposílá','info',4500);return;}
  var c=cfg(),last=lastSeen(m,c),idle=Date.now()-last,seen=DB.cache['seen_'+m.id];
  var tag=m.discordId?'<@'+m.discordId+'>':'';
  var when=(typeof seen==='number')?(idle>=DAY?'bez aktivity **'+dText(idle)+'**':'naposledy aktivní **před '+Math.max(1,Math.round(idle/60000))+' min**'):'zatím **nezaznamenána žádná aktivita**';
  var em={
    author:{name:'🤖 Automatický Systém TSC'},
    title:'💤 UPOZORNĚNÍ NA NEAKTIVITU',
    description:'**'+m.displayName+'**'+(tag?' ('+tag+')':'')+' — '+when+'.\n\nProsíme o aktivitu. Pokud máš důvod, pošli **omluvenku** (záložka Omluvenky).',
    color:0xe67e22,
    footer:{text:'Ruční upozornění od '+me.displayName+' • '+nowStr()},
    timestamp:new Date().toISOString()
  };
  addLog('inactive',me.displayName+' ručně upozornil na neaktivitu člena '+m.displayName+'.',{embed:em,extraPing:tag});
  histPush([{ts:Date.now(),id:m.id,name:m.displayName,kind:'manual',by:me.displayName,idle:(typeof seen==='number')?idle:null}]);
  /* ať ho automatika hned znovu nevaruje */
  var st=DB.get('inactstate')||{};st[m.id]=Date.now();DB.set('inactstate',st);
  toast(m.discordId?'Upozornění pro '+m.displayName+' odesláno ✓':'Odesláno bez označení — '+m.displayName+' nemá vyplněné Discord ID',m.discordId?'success':'info',4500);
}

var busy=false;
async function tick(){
  if(busy||!ready())return;
  var c=cfg();if(!c.on)return;
  /* první spuštění: nastaví se výchozí bod, ať nikdo nedostane varování hned */
  if(!c.since){
    var raw=DB.get('inactcfg')||{};raw.since=Date.now();
    if(canEdit())DB.set('inactcfg',raw);
    return;
  }
  var list=inactive(c);if(!list.length)return;
  busy=true;
  try{
    /* čerstvý stav z databáze, ať to neodešle víc přihlášených najednou */
    var r=await sb.from(TABLE).select('key,value').in('key',['inactstate','inacthist']);
    var fresh={};((r&&r.data)||[]).forEach(function(x){fresh[x.key]=x.value;});
    var st=fresh.inactstate||DB.get('inactstate')||{},now=Date.now(),due=[];
    list.forEach(function(x){
      var w=st[x.m.id]||0;
      /* už varován po poslední aktivitě? */
      var warned=w>x.last;
      if(!warned||(c.repeat>0&&now-w>=c.repeat*DAY))due.push(x);
    });
    if(due.length){
      due.forEach(function(x){st[x.m.id]=now;});
      DB.set('inactstate',st);await DB.flush();
      send(due,c,false,Array.isArray(fresh.inacthist)?fresh.inacthist:null);
    }
  }catch(e){console.error('inactive',e);}
  busy=false;
}
setInterval(function(){if(!document.hidden)tick();},10*60*1000);
setTimeout(function(){tick();},20000);

/* ── HISTORIE UPOZORNĚNÍ + záložka NEAKTIVITA (vedení + členové, které vedení přidá) ── */
var HIST_MAX=500;
function histPush(entries,base){
  var h=Array.isArray(base)?base.slice():(DB.get('inacthist')||[]);
  if(!Array.isArray(h))h=[];
  entries.forEach(function(e){h.push(e);});
  if(h.length>HIST_MAX)h=h.slice(h.length-HIST_MAX);
  DB.set('inacthist',h);
}
function viewIds(){var v=DB.get('inactview');return (v&&Array.isArray(v.ids))?v.ids:[];}
function alwaysView(m){return !!m&&(ADMIN_POS.indexOf(m.position)!==-1||!!m.adminAccess);}
function canView(){var m=getMember();return !!m&&(alwaysView(m)||viewIds().indexOf(m.id)!==-1);}
function fmtTs(ts){return new Date(ts).toLocaleString('cs-CZ',{day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'});}

if(!$('inhCss')){
  var st0=document.createElement('style');st0.id='inhCss';
  st0.textContent=
    '.inh-wrap{margin:0 1.2rem 1rem}'+
    '.inh-sum{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;padding:.55rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--gdim)}'+
    '.inh-sum b{min-width:140px;color:var(--textb)}.inh-sum .n{font-weight:700;color:var(--acc);min-width:60px}'+
    '.inh-sum small,.inh-row small{color:var(--muted)}'+
    '.inh-row{display:flex;gap:.8rem;flex-wrap:wrap;padding:.45rem .9rem;margin-bottom:1px;background:var(--card);font-size:.82rem;color:var(--text)}'+
    '.inh-row .d{min-width:150px;color:var(--muted)}.inh-row b{color:var(--textb)}'+
    '.inh-acc{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.3rem .8rem;margin:.5rem 0}'+
    '@media(max-width:700px){.inh-wrap{margin-left:.7rem;margin-right:.7rem}}';
  document.head.appendChild(st0);
}

(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(!nav||!main||$('mt-inactivity'))return;
  var btn=document.createElement('button');btn.className='nb';btn.id='inactNavBtn';btn.style.display='none';
  btn.setAttribute('onclick',"mTab('inactivity',this)");
  btn.innerHTML='<span class="ni">💤</span><span class="nl">NEAKTIVITA</span>';
  var after=nav.querySelector('.nb[onclick*="\'excuse\'"]');
  if(after)after.insertAdjacentElement('afterend',btn);else nav.appendChild(btn);
  main.insertAdjacentHTML('beforeend','<div id="mt-inactivity" class="mt"><div class="ph"><div class="pt">💤 // NEAKTIVITA — HISTORIE UPOZORNĚNÍ</div></div><div id="inhRoot"></div></div>');
  if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.inactivity='D';
  if(typeof M_RENDER!=='undefined')M_RENDER.inactivity=renderInh;
})();
function paintInhNav(){
  var b=$('inactNavBtn');if(!b||!getMember())return;
  var show=canView();
  b.style.display=show?'':'none';
  if(!show&&b.classList.contains('active')){var bb=document.querySelector('#memberScreen .sb-nav .nb');if(bb)bb.click();}
}
setInterval(paintInhNav,1500);

var inhFilter='';
function renderInh(){
  ['inhRoot','inhRootA'].forEach(function(id){var r=$(id);if(r)renderInhOne(r);});
  try{renderPanel();}catch(e){console.error(e);}
}
function renderInhOne(root){
  if(!canView()){root.innerHTML='';return;}
  var hist=DB.get('inacthist');if(!Array.isArray(hist))hist=[];
  var members=(DB.get('members')||[]).filter(function(m){return !m.hidden;});
  var stat={};
  hist.forEach(function(e){
    var s=stat[e.id]||(stat[e.id]={name:e.name,n:0,auto:0,man:0,last:0});
    s.n++;if(e.kind==='auto')s.auto++;else s.man++;
    if(e.ts>s.last)s.last=e.ts;s.name=e.name||s.name;
  });
  var sum=Object.keys(stat).map(function(k){return stat[k];}).sort(function(a,b){return b.n-a.n||b.last-a.last;});
  var h='<div class="inh-wrap"><div class="fl" style="margin:.2rem 0 .5rem">KOLIKRÁT KDO DOSTAL UPOZORNĚNÍ</div>'+
    (sum.length?sum.map(function(s){
      return '<div class="inh-sum"><b>'+esc(s.name||'?')+'</b><span class="n">'+s.n+'×</span><small>automaticky '+s.auto+' · ručně '+s.man+' · naposledy '+esc(fmtTs(s.last))+'</small></div>';
    }).join(''):'<div class="empty-s">// Zatím nikdo žádné upozornění nedostal</div>')+'</div>';
  var opts='<option value="">Všichni členové</option>'+members.map(function(m){return '<option value="'+esc(m.id)+'"'+(inhFilter===m.id?' selected':'')+'>'+esc(m.displayName)+'</option>';}).join('');
  var list=hist.filter(function(e){return !inhFilter||e.id===inhFilter;}).slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,150);
  h+='<div class="inh-wrap"><div style="display:flex;gap:.8rem;align-items:center;flex-wrap:wrap;margin:.6rem 0 .5rem"><div class="fl" style="margin:0">HISTORIE (POSLEDNÍCH '+list.length+')</div>'+
    '<div class="iw" style="max-width:260px"><select data-inh="filter">'+opts+'</select></div></div>'+
    (list.length?list.map(function(e){
      return '<div class="inh-row"><span class="d">'+esc(fmtTs(e.ts))+'</span><b>'+esc(e.name||'?')+'</b><span>'+(e.kind==='auto'?'🤖 automaticky':'✋ ručně — '+esc(e.by||''))+'</span>'+
        (typeof e.idle==='number'?'<small>bez aktivity '+esc(dText(e.idle))+'</small>':'')+'</div>';
    }).join(''):'<div class="empty-s">// Žádné záznamy</div>')+'</div>';
  if(canEdit()){
    var ids=viewIds();
    h+='<div class="form-panel" style="margin:1rem 1.2rem"><div class="fp-title">// KDO TUTO ZÁLOŽKU VIDÍ</div>'+
      '<div class="rx-hint" style="margin:0 0 .4rem">Vedení (Mastermind, Overseer, Counselor) a členové s admin přístupem ji vidí vždy. Zaškrtni další členy, kteří ji mají vidět.</div>'+
      '<div class="inh-acc">'+members.map(function(m){
        var fixed=alwaysView(m);
        return '<label class="ping-chk"><input type="checkbox" data-inh="view" data-id="'+esc(m.id)+'"'+((fixed||ids.indexOf(m.id)!==-1)?' checked':'')+(fixed?' disabled':'')+'/><span>'+esc(m.displayName)+(fixed?' <small>(vždy)</small>':'')+'</span></label>';
      }).join('')+'</div>'+
      '<div class="fp-ftr"><button type="button" class="btn-micro" data-inh="clear">🗑 SMAZAT HISTORII</button></div></div>';
  }
  if(root.contains(document.activeElement)&&document.activeElement.tagName==='SELECT'&&root.dataset.h===h)return;
  root.innerHTML=h;root.dataset.h=h;
  if(!root.dataset.bound){
    root.dataset.bound='1';
    root.addEventListener('change',function(e){
      var t=e.target,k=t.getAttribute&&t.getAttribute('data-inh');if(!k)return;
      if(k==='filter'){inhFilter=t.value;renderInh();return;}
      if(k==='view'&&canEdit()){
        var set=viewIds().slice(),id=t.getAttribute('data-id'),i=set.indexOf(id);
        if(t.checked&&i===-1)set.push(id);if(!t.checked&&i!==-1)set.splice(i,1);
        DB.set('inactview',{ids:set});
        var mm=(DB.get('members')||[]).filter(function(x){return x.id===id;})[0];
        addLog('sys',getMember().displayName+(t.checked?' povolil ':' odebral ')+'členu '+(mm?mm.displayName:'?')+' přístup k historii neaktivity.',{noDiscord:true});
        toast('Přístup uložen','success');renderInh();
      }
    });
    root.addEventListener('click',function(e){
      var b=e.target.closest('[data-inh="clear"]');if(!b||!canEdit())return;
      if(!confirm('Opravdu smazat celou historii upozornění?'))return;
      DB.set('inacthist',[]);
      addLog('sys',getMember().displayName+' smazal historii upozornění na neaktivitu.',{noDiscord:true});
      toast('Historie smazána','info');renderInh();
    });
  }
}
/* záložka i v Admin módu */
(function injectAdmin(){
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(!an||!am||$('at-inactivity'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"aTab('inactivity',this)");
  b.innerHTML='<span class="ni">💤</span><span class="nl">NEAKTIVITA</span>';
  var af=an.querySelector('.nb[onclick*="\'excuses\'"]')||an.querySelector('.nb[onclick*="\'members\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else an.appendChild(b);
  am.insertAdjacentHTML('beforeend','<div id="at-inactivity" class="at"><div class="ph"><div class="pt">💤 // NEAKTIVITA — HISTORIE UPOZORNĚNÍ</div></div><div id="inhRootA"></div></div>');
  if(typeof A_RENDER!=='undefined')A_RENDER.inactivity=renderInh;
})();
var _atI=window.aTab;
if(typeof _atI==='function')window.aTab=function(tab){var r=_atI.apply(this,arguments);if(tab==='inactivity')renderInh();return r;};
var _mtI=window.mTab;
if(typeof _mtI==='function')window.mTab=function(tab){var r=_mtI.apply(this,arguments);if(tab==='inactivity')renderInh();return r;};

/* ── panel v Administraci → Nastavení ── */
function ago(ts){return ts?dText(Date.now()-ts)+' zpět':'—';}
function renderPanel(){
  var host=$('at-inactivity');if(!host||!canEdit())return;
  var p=$('inactPanel');
  if(!p){
    p=document.createElement('div');p.id='inactPanel';p.className='form-panel';p.style.margin='1rem 1.2rem';
    host.insertBefore(p,$('inhRootA')||null);
    p.addEventListener('change',function(e){
      var t=e.target,k=t.getAttribute('data-i');if(!k||!canEdit())return;
      var c=DB.get('inactcfg')||{};
      if(k==='on'||k==='ping')c[k]=t.checked;
      else c[k]=Math.max(k==='days'?1:0,num(t.value,k==='days'?7:3));
      if(!c.since)c.since=Date.now();
      DB.set('inactcfg',c);
      addLog('sys',getMember().displayName+' upravil nastavení varování o neaktivitě.',{noDiscord:true});
      toast('Nastavení uloženo','success');renderPanel();
    });
    p.addEventListener('click',function(e){
      var one=e.target.closest('[data-ip]');
      if(one){sendOne(one.getAttribute('data-ip'));return;}
      var b=e.target.closest('[data-ia]');if(!b)return;
      var c=cfg(),l=inactive(c);
      if(!l.length){toast('Nikdo teď není neaktivní','info');return;}
      send(l,c,true);toast('Varování odesláno na Discord','success');
    });
  }
  if(p.contains(document.activeElement))return;
  var c=cfg(),l=inactive(c);
  p.innerHTML='<div class="fp-title">// 💤 VAROVÁNÍ O NEAKTIVITĚ (Automatický Systém TSC)</div>'+
    '<div class="iw" style="padding:.4rem .8rem;margin-bottom:.8rem"><label class="ping-chk"><input type="checkbox" data-i="on"'+(c.on?' checked':'')+'/><span><b>Posílat varování automaticky</b></span></label></div>'+
    '<div class="form-grid">'+
      '<div class="field-group"><label class="fl">VAROVAT PO (DNECH BEZ AKTIVITY)</label><div class="iw"><span class="ip">#</span><input type="number" data-i="days" min="1" step="1" value="'+c.days+'"/></div></div>'+
      '<div class="field-group"><label class="fl">OPAKOVAT KAŽDÝCH (DNÍ, 0 = JEN JEDNOU)</label><div class="iw"><span class="ip">#</span><input type="number" data-i="repeat" min="0" step="1" value="'+c.repeat+'"/></div></div>'+
    '</div>'+
    '<div class="iw" style="padding:.4rem .8rem;margin-bottom:.6rem"><label class="ping-chk"><input type="checkbox" data-i="ping"'+(c.ping?' checked':'')+'/><span>🔔 Označit neaktivní členy na Discordu (mají-li vyplněné Discord ID)</span></label></div>'+
    '<div class="fp-ftr"><button type="button" class="btn-acc small" data-ia="send">📤 POSLAT TEĎ (NEAKTIVNÍ: '+l.length+')</button></div>'+
    '<div class="fl" style="margin:.8rem 0 .3rem">POSLEDNÍ AKTIVITA ČLENŮ</div>'+
    (DB.get('members')||[]).filter(function(m){return !m.hidden;}).map(function(m){
      var ls=DB.cache['seen_'+m.id],idle=Date.now()-lastSeen(m,c),bad=idle>=c.days*DAY&&!excused(m);
      return '<div class="prof-li" style="align-items:center"><span>'+esc(m.displayName)+'</span><span style="display:flex;gap:.6rem;align-items:center;color:'+(bad?'var(--red)':'var(--text)')+'">'+(typeof ls==='number'?ago(ls)+' ('+fmtTs(ls)+')':'ještě nezaznamenáno')+(excused(m)?' · omluven':'')+'<button type="button" class="btn-micro" data-ip="'+esc(m.id)+'" title="'+(excused(m)?'Člen má schválenou omluvenku':'Poslat upozornění na Discord tomuto členovi')+'"'+(m.panic||excused(m)?' disabled':'')+'>📤 PING</button></span></div>';
    }).join('')+
    '<div class="rx-hint" style="margin:.6rem 0 0">Aktivita = člen má otevřený web. Kdo má schválenou omluvenku na dnešek, se nehlídá. Webhook a roli pro ping nastavíš v Nastavení → Discord po sekcích → „Neaktivita členů“ (prázdné = hlavní webhook). Kontrola běží, když je někdo přihlášený.</div>';
}
})();

/* ===== DARKCHAT: generátor místností ===== */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function arr(a){return Array.isArray(a)?a:[];}

if(!SECTIONS.some(function(x){return x.key==='darkchat';}))SECTIONS.push({key:'darkchat',label:'DarkChat — jen vlastní webhook, bez něj se neposílá'});
LOG_ICONS.darkchat='🕶';LOG_LABELS.darkchat='DARKCHAT';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.darkchat='B';

/* ── data a oprávnění ── */
function rooms(){return arr(DB.get('dc_rooms'));}
function cfg(){var c=DB.get('dc_cfg')||{};return {pos:arr(c.pos),mem:arr(c.mem),by:c.by||'',date:c.date||''};}
function canUse(){
  var m=getMember();if(!m||m.panic)return false;
  if(isAdmin())return true;
  var c=cfg();return c.pos.indexOf(m.position)!==-1||c.mem.indexOf(m.id)!==-1;
}
function canEdit(r){var m=getMember();return !!m&&(isAdmin()||r.byId===m.id);}

/* ── generátor (crypto) ── */
var WORDS=['shadow','ghost','raven','wolf','viper','cobra','night','black','silent','storm','iron','ember','phantom','falcon','onyx','cipher','nova','zero','delta','echo','crow','void','smoke','dagger','rogue','omega','noir','hydra','venom','blade'];
var AL='abcdefghjkmnpqrstuvwxyz',AU='ABCDEFGHJKMNPQRSTUVWXYZ',DG='23456789',SY='!@#$%&*?';
function rnd(n){var a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a);}while(a[0]>=lim);return a[0]%n;}
function pick(s){return s[rnd(s.length)];}
function genName(style,prefix){
  var n;
  if(style==='rand'){n='';for(var i=0;i<8;i++)n+=pick(AL+DG);}
  else if(style==='two')n=pick(WORDS)+'_'+pick(WORDS);
  else n=pick(WORDS)+'_'+(1000+rnd(9000));
  prefix=String(prefix||'').trim().replace(/\s+/g,'_');
  return (prefix?prefix+'_':'')+n;
}
function genPass(type,len){
  len=Math.min(32,Math.max(4,parseInt(len,10)||8));
  if(type==='pin'){var p='';for(var i=0;i<len;i++)p+=pick('0123456789');return p;}
  var set=type==='strong'?AL+AU+DG+SY:AL+AU+DG,c=[pick(AL),pick(AU),pick(DG)];
  if(type==='strong')c.push(pick(SY));
  while(c.length<len)c.push(pick(set));
  for(var j=c.length-1;j>0;j--){var k=rnd(j+1),t=c[j];c[j]=c[k];c[k]=t;}
  return c.slice(0,len).join('');
}
function copyTxt(txt,msg){
  txt=String(txt||'');if(!txt)return;
  function ok(){toast(msg||'Zkopírováno ✓','success');}
  function fb(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}t.remove();}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();
}

/* ── styl ── */
if(!$('dcCss')){
  var st=document.createElement('style');st.id='dcCss';
  st.textContent=
   '.dc-wrap{padding:0 0 2.5rem}'+
   '.dc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin:1rem 1.2rem}'+
   '.dc-gen{display:flex;gap:.4rem;align-items:center}.dc-gen .iw{flex:1;min-width:0}'+
   '.dc-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.6rem;margin:.2rem 0 .8rem}'+
   '.dc-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:.7rem;margin:0 1.2rem}'+
   '.dc-card{padding:1rem 1.1rem;background:var(--card);border:1px solid var(--border);border-left:3px solid var(--acc)}'+
   '.dc-top{display:flex;justify-content:space-between;gap:.5rem;align-items:flex-start}'+
   '.dc-nm{font:700 1.15rem ui-monospace,Menlo,Consolas,monospace!important;color:var(--acc);word-break:break-all}'+
   '.dc-tag{font-size:.62rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;padding:.08rem .45rem;border:1px solid var(--acc-dim);color:var(--acc);white-space:nowrap}'+
   '.dc-pw{margin:.5rem 0;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}'+
   '.dc-pw code{font:700 1rem ui-monospace,Menlo,Consolas,monospace!important;padding:.2rem .6rem;background:var(--surf);border:1px dashed var(--brite);color:var(--textb);word-break:break-all}'+
   '.dc-note{font-size:.85rem;color:var(--text);margin:.3rem 0}'+
   '.dc-by{font-size:.72rem;color:var(--muted);letter-spacing:.05em}'+
   '.dc-act{display:flex;gap:.3rem;flex-wrap:wrap;margin-top:.6rem}'+
   '.dc-sent{color:var(--green)}'+
   '.dc-acc{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.3rem .8rem;margin:.4rem 0}'+
   '@media(max-width:700px){.dc-stats,.dc-list{margin-left:.7rem;margin-right:.7rem}.dc-list{grid-template-columns:1fr}}';
  document.head.appendChild(st);
}

/* ── záložky (člen + administrace) ── */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(nav&&main&&!$('mt-darkchat')){
    var b=document.createElement('button');b.className='nb hidden';b.id='dcNavBtn';b.setAttribute('onclick',"mTab('darkchat',this)");
    b.innerHTML='<span class="ni">🕶</span><span class="nl">DARKCHAT</span>';
    var af=nav.querySelector('.nb[onclick*="\'escape\'"]')||nav.querySelector('.nb[onclick*="\'heist\'"]');
    if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
    main.insertAdjacentHTML('beforeend','<div id="mt-darkchat" class="mt"><div class="ph"><div class="pt">🕶 // DARKCHAT MÍSTNOSTI</div></div><div id="dcRootM" class="dc-wrap"></div></div>');
  }
  var an=document.querySelector('#adminScreen .sb-nav'),am=document.querySelector('#adminScreen .main');
  if(an&&am&&!$('at-darkchat')){
    var c=document.createElement('button');c.className='nb';c.setAttribute('onclick',"aTab('darkchat',this)");
    c.innerHTML='<span class="ni">🕶</span><span class="nl">DARKCHAT</span>';
    var ac=an.querySelector('.nb[onclick*="\'heists\'"]')||an.querySelector('.nb[onclick*="\'boosting\'"]');
    if(ac)ac.insertAdjacentElement('afterend',c);else an.appendChild(c);
    am.insertAdjacentHTML('beforeend','<div id="at-darkchat" class="at"><div class="ph"><div class="pt">🕶 // DARKCHAT — SPRÁVA</div></div><div id="dcRootA" class="dc-wrap"></div></div>');
  }
})();
function paintNav(){
  var b=$('dcNavBtn');if(!b||!getMember())return;
  var show=canUse();
  b.classList.toggle('hidden',!show);
  if(!show&&b.classList.contains('active')){var f=document.querySelector('#memberScreen .sb-nav .nb');if(f)f.click();}
}

/* ── sestavení ── */
var filt={m:'',a:''},shown={};
function build(s){
  var root=$('dcRoot'+(s==='a'?'A':'M'));root.dataset.built='1';
  root.innerHTML=
  '<div id="dcStats'+s+'" class="dc-stats"></div>'+
  '<div class="form-panel" style="margin:1rem 1.2rem"><div class="fp-title">// NOVÁ DARKCHAT MÍSTNOST</div>'+
   '<div class="dc-opts">'+
    '<div class="field-group"><label class="fl">STYL NÁZVU</label><div class="iw"><span class="ip">&gt;_</span><select id="dcStyle'+s+'"><option value="word">slovo_1234</option><option value="two">slovo_slovo</option><option value="rand">náhodné znaky</option></select></div></div>'+
    '<div class="field-group"><label class="fl">PŘEDPONA (nepovinné)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="dcPre'+s+'" maxlength="12" placeholder="např. tsc"/></div></div>'+
    '<div class="field-group"><label class="fl">TYP HESLA</label><div class="iw"><span class="ip">&gt;_</span><select id="dcPT'+s+'"><option value="alnum">písmena + čísla</option><option value="pin">jen čísla (PIN)</option><option value="strong">se symboly</option></select></div></div>'+
    '<div class="field-group"><label class="fl">DÉLKA HESLA</label><div class="iw"><span class="ip">#</span><input type="number" id="dcLen'+s+'" min="4" max="32" value="8"/></div></div>'+
   '</div>'+
   '<div class="form-grid">'+
    '<div class="field-group"><label class="fl">NÁZEV MÍSTNOSTI *</label><div class="dc-gen"><div class="iw"><span class="ip">#</span><input type="text" id="dcN'+s+'" maxlength="40" autocomplete="off"/></div><button type="button" class="btn-micro" data-dc="gn" title="Vygenerovat název">🎲</button></div></div>'+
    '<div class="field-group"><label class="fl">HESLO *</label><div class="dc-gen"><div class="iw"><span class="ip">🔑</span><input type="text" id="dcP'+s+'" maxlength="40" autocomplete="off"/></div><button type="button" class="btn-micro" data-dc="gp" title="Vygenerovat heslo">🎲</button></div></div>'+
    '<div class="field-group"><label class="fl">ÚČEL / SKUPINA</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="dcT'+s+'" maxlength="30" placeholder="např. Heist, Boosting, Vedení"/></div></div>'+
    '<div class="field-group"><label class="fl">POZNÁMKA</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="dcO'+s+'" maxlength="140" placeholder="Volitelné…"/></div></div>'+
   '</div>'+
   '<div class="fp-ftr"><button type="button" class="btn-ghost small" data-dc="ga">🎲 VYGENEROVAT VŠE</button>'+
    '<button type="button" class="btn-acc small" data-dc="save">🕶 ULOŽIT MÍSTNOST</button>'+
    '<label class="ping-chk"><input type="checkbox" id="dcSend'+s+'" checked/><span>📤 Poslat na Discord</span></label>'+
    '<label class="ping-chk"><input type="checkbox" id="dcPing'+s+'"/><span>🔔 Označit Member</span></label>'+
    '<span id="dcSt'+s+'" class="smsg"></span></div></div>'+
  '<div id="dcCfg'+s+'"></div>'+
  '<div class="sh">// ULOŽENÉ MÍSTNOSTI</div>'+
  '<input type="search" id="dcQ'+s+'" class="wh-search lux-find" placeholder="🔍 Hledat (název, účel, poznámka)…" autocomplete="off"/>'+
  '<div id="dcList'+s+'" class="dc-list"></div>';
  fillGen(s,true);
  $('dcQ'+s).addEventListener('input',function(){filt[s]=this.value;paintList(s);});
  root.addEventListener('click',function(e){onClick(e,s);});
  root.addEventListener('change',onCfgChange);
}
function fillGen(s,both){
  if(both||!$('dcN'+s).value)$('dcN'+s).value=genName($('dcStyle'+s).value,$('dcPre'+s).value);
  if(both||!$('dcP'+s).value)$('dcP'+s).value=genPass($('dcPT'+s).value,$('dcLen'+s).value);
}

/* ── akce ── */
function onClick(e,s){
  var b=e.target.closest('[data-dc]');if(!b)return;
  var a=b.getAttribute('data-dc'),id=b.getAttribute('data-id');
  if(a==='gn')$('dcN'+s).value=genName($('dcStyle'+s).value,$('dcPre'+s).value);
  else if(a==='gp')$('dcP'+s).value=genPass($('dcPT'+s).value,$('dcLen'+s).value);
  else if(a==='ga')fillGen(s,true);
  else if(a==='save')save(s);
  else if(a==='show'){shown[id]=!shown[id];paintList(s);}
  else if(a==='cn'){var r=get(id);if(r)copyTxt(r.name,'Název zkopírován ✓');}
  else if(a==='cp'){var r2=get(id);if(r2)copyTxt(r2.pass,'Heslo zkopírováno ✓');}
  else if(a==='cb'){var r3=get(id);if(r3)copyTxt('Místnost: '+r3.name+'\nHeslo: '+r3.pass,'Údaje zkopírovány ✓');}
  else if(a==='dc')resend(id);
  else if(a==='np')newPass(id,s);
  else if(a==='del')del(id,s);
}
function get(id){return rooms().filter(function(x){return x.id===id;})[0]||null;}

function embedOf(r,title,by){
  return rich(C_PURPLE,title,r.note||null,[
    ['📛 Místnost','`'+r.name+'`'],['🔑 Heslo','||'+r.pass+'||'],
    ['🏷 Účel',r.tag||'—'],['🧑 Vytvořil',r.by||by||'—']],{by:by||r.by});
}
function hookOk(){
  var s=DB.get('settings')||{},sec=(s.sections||{}).darkchat||{};
  if(sec.on===false){toast('Sekce „DarkChat“ je v Nastavení vypnutá','error',4500);return false;}
  if(!(sec.url||'').trim()){toast('Nastav webhook sekce „DarkChat“ (Nastavení → Discord po sekcích)','error',5000);return false;}
  return true;
}
function sendDiscord(r,title,ping){
  var m=getMember();
  addLog('darkchat',(m?m.displayName:'?')+' odeslal DarkChat místnost "'+r.name+'" na Discord.',{private:true,extraPing:ping||'',embed:embedOf(r,title,m?m.displayName:'')});
}
function save(s){
  var m=getMember(),st=$('dcSt'+s);
  if(!m||!canUse()){toast('Na DarkChat nemáš oprávnění','error');return;}
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var name=$('dcN'+s).value.trim().replace(/\s+/g,'_'),pass=$('dcP'+s).value.trim();
  var tag=$('dcT'+s).value.trim(),note=$('dcO'+s).value.trim(),send=$('dcSend'+s).checked;
  if(!name){err('// ZADEJ NÁZEV');return;}
  if(!pass){err('// ZADEJ HESLO');return;}
  if(rooms().some(function(x){return x.name.toLowerCase()===name.toLowerCase();})){err('// MÍSTNOST S TÍMTO NÁZVEM UŽ EXISTUJE');return;}
  if(send&&!hookOk())return;
  var r={id:uid(),name:name,pass:pass,tag:tag,note:note,by:m.displayName,byId:m.id,date:nowStr(),ts:Date.now(),sent:false};
  if(send){r.sent=true;r.sentAt=nowStr();}
  var a=rooms();a.push(r);if(a.length>500)a=a.slice(-500);
  DB.set('dc_rooms',a);
  if(send)sendDiscord(r,'🕶 NOVÁ DARKCHAT MÍSTNOST',pingBox('dcPing'+s));
  else addLog('darkchat',m.displayName+' vytvořil DarkChat místnost "'+name+'".',{noDiscord:true});
  ['dcT','dcO'].forEach(function(i){$(i+s).value='';});
  fillGen(s,true);
  st.style.color='';st.textContent=send?'// ULOŽENO A ODESLÁNO':'// ULOŽENO';setTimeout(function(){st.textContent='';},2500);
  toast('Místnost uložena ✓','success');renderAll();
}
function resend(id){
  var r=get(id),m=getMember();if(!r||!m||!canUse())return;
  if(!hookOk())return;
  sendDiscord(r,'🕶 DARKCHAT MÍSTNOST',pingBox('dcPingM')||pingBox('dcPingA'));
  var a=rooms(),x=a.filter(function(y){return y.id===id;})[0];if(x){x.sent=true;x.sentAt=nowStr();DB.set('dc_rooms',a);}
  toast('Odesláno na Discord ✓','success');renderAll();
}
function newPass(id,s){
  var r=get(id);if(!r||!canEdit(r))return;
  var p=genPass($('dcPT'+s).value,$('dcLen'+s).value);
  function go(){
    var a=rooms(),x=a.filter(function(y){return y.id===id;})[0];if(!x)return;
    x.pass=p;x.changed=nowStr();DB.set('dc_rooms',a);shown[id]=true;
    addLog('darkchat',getMember().displayName+' změnil heslo místnosti "'+x.name+'".',{noDiscord:true});
    toast('Nové heslo: '+p,'success',6000);renderAll();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'🔄 NOVÉ HESLO',text:esc(r.name)+'<div class="tsc-sub">Staré heslo přestane platit v záznamu. Ve hře ho musíš změnit ručně.</div>',ok:'ZMĚNIT',cancel:'ZRUŠIT'},go);
  else go();
}
function del(id,s){
  var r=get(id),m=getMember();if(!r||!m||!canEdit(r))return;
  function go(){
    DB.set('dc_rooms',rooms().filter(function(x){return x.id!==id;}));
    addLog('darkchat',m.displayName+' smazal DarkChat místnost "'+r.name+'".',{noDiscord:true});
    toast('Místnost smazána','info');renderAll();
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT MÍSTNOST?',text:esc(r.name),ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Smazat místnost?'))go();
}

/* ── oprávnění (jen admin) ── */
function cfgHtml(){
  var c=cfg(),poss=POSITIONS.filter(function(p){return ADMIN_POS.indexOf(p)===-1;});
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden&&!x.adminAccess;})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
  function box(k,v,l){return '<label class="pick-item"><input type="checkbox" data-dcc="'+k+'" data-v="'+esc(v)+'"'+(c[k].indexOf(v)!==-1?' checked':'')+'/><span>'+l+'</span></label>';}
  return '<div class="form-panel" style="margin:1rem 1.2rem"><div class="fp-title">// KDO SMÍ POUŽÍVAT DARKCHAT (jen admin)</div>'+
    '<div class="rx-hint" style="margin:0 0 .5rem">Admini mají přístup vždy. Zaškrtnuté pozice a lidé uvidí záložku, uvidí uložené místnosti i hesla a mohou generovat nové. Změny se ukládají hned.</div>'+
    '<div class="fl" style="margin:.3rem 0">PODLE POZICE</div><div class="dc-acc">'+poss.map(function(p){return box('pos',p,esc(p));}).join('')+'</div>'+
    '<div class="fl" style="margin:.7rem 0 .3rem">KONKRÉTNÍ LIDÉ</div><div class="dc-acc">'+
      (ms.length?ms.map(function(x){return box('mem',x.id,esc(x.displayName)+' <em>('+esc(x.position)+')</em>');}).join(''):'<span class="pick-item off">Žádní členové</span>')+'</div>'+
    (c.by?'<div class="dc-by">// naposledy upravil '+esc(c.by)+', '+esc(c.date)+'</div>':'')+'</div>';
}
function onCfgChange(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-dcc');if(!k)return;
  var m=getMember();if(!m||!isAdmin()){toast('Oprávnění smí měnit jen admin','error');return;}
  var c=DB.get('dc_cfg')||{},l=arr(c[k]),v=t.getAttribute('data-v'),i=l.indexOf(v);
  if(t.checked&&i===-1)l.push(v);else if(!t.checked&&i!==-1)l.splice(i,1);
  c[k]=l;c.by=m.displayName;c.date=nowStr();
  DB.set('dc_cfg',c);
  addLog('darkchat',m.displayName+' upravil oprávnění k DarkChatu.',{noDiscord:true});
  toast('Oprávnění uložena','success');renderAll();
}

/* ── vykreslení ── */
function card(r){
  var vis=!!shown[r.id],id=esc(r.id),ed=canEdit(r);
  return '<div class="dc-card"><div class="dc-top"><span class="dc-nm">'+esc(r.name)+'</span>'+(r.tag?'<span class="dc-tag">'+esc(r.tag)+'</span>':'')+'</div>'+
    '<div class="dc-pw"><code>'+(vis?esc(r.pass):'••••••••')+'</code><button type="button" class="btn-micro" data-dc="show" data-id="'+id+'">'+(vis?'🙈':'👁')+'</button></div>'+
    (r.note?'<div class="dc-note">'+esc(r.note)+'</div>':'')+
    '<div class="dc-by">// '+esc(r.by||'?')+' — '+esc(r.date||'')+(r.changed?' · heslo změněno '+esc(r.changed):'')+(r.sent?' · <span class="dc-sent">📤 odesláno</span>':'')+'</div>'+
    '<div class="dc-act"><button type="button" class="btn-micro" data-dc="cn" data-id="'+id+'">📋 NÁZEV</button>'+
    '<button type="button" class="btn-micro" data-dc="cp" data-id="'+id+'">📋 HESLO</button>'+
    '<button type="button" class="btn-micro" data-dc="cb" data-id="'+id+'">📋 OBOJE</button>'+
    '<button type="button" class="btn-micro" data-dc="dc" data-id="'+id+'" title="Poslat na Discord">📤</button>'+
    (ed?'<button type="button" class="btn-micro" data-dc="np" data-id="'+id+'" title="Nové heslo">🔄</button><button type="button" class="btn-micro del" data-dc="del" data-id="'+id+'">✕</button>':'')+'</div></div>';
}
function paintList(s){
  var el=$('dcList'+s);if(!el)return;
  var q=normS((filt[s]||'').trim()),L=rooms().slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).filter(function(r){
    return !q||normS([r.name,r.tag,r.note,r.by].join(' ')).indexOf(q)!==-1;});
  var h=L.length?L.map(card).join(''):'<div class="empty-s" style="grid-column:1/-1">// '+(q?'Nic nenalezeno':'Zatím žádné místnosti')+'</div>';
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;}
}
function render(s){
  var root=$('dcRoot'+(s==='a'?'A':'M'));if(!root||!getMember())return;
  if(!canUse()){root.innerHTML='<div class="radio-info" style="margin:1.2rem">Na DarkChat nemáš přístup. Požádej vedení.</div>';root.dataset.built='';return;}
  if(!root.dataset.built)build(s);
  var A=rooms(),wk=getWeekKey();
  var week=A.filter(function(r){return r.ts&&getWeekKey(new Date(r.ts))===wk;}).length;
  var st=$('dcStats'+s),sh='<div class="inc-sum-card"><div class="inc-sum-title">MÍSTNOSTÍ</div><div class="inc-sum-val acc">'+A.length+'</div></div>'+
    '<div class="inc-sum-card"><div class="inc-sum-title">TENTO TÝDEN</div><div class="inc-sum-val green">'+week+'</div></div>'+
    '<div class="inc-sum-card"><div class="inc-sum-title">ODESLÁNO NA DISCORD</div><div class="inc-sum-val acc">'+A.filter(function(r){return r.sent;}).length+'</div></div>';
  if(st&&st.dataset.h!==sh){st.dataset.h=sh;st.innerHTML=sh;}
  var c=$('dcCfg'+s);
  if(isAdmin()){if(!c.contains(document.activeElement)){var h=cfgHtml();if(c.dataset.h!==h){c.dataset.h=h;c.innerHTML=h;}}}
  else if(c.innerHTML){c.innerHTML='';c.dataset.h='';}
  paintList(s);
}
function renderAll(){
  paintNav();
  if($('mt-darkchat')&&$('mt-darkchat').classList.contains('active'))render('m');
  if($('at-darkchat')&&$('at-darkchat').classList.contains('active'))render('a');
}

if(typeof M_RENDER!=='undefined')M_RENDER.darkchat=function(){render('m');};
if(typeof A_RENDER!=='undefined')A_RENDER.darkchat=function(){render('a');};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='darkchat'){if(!canUse()){toast('Na DarkChat nemáš oprávnění','error');}render('m');}return r;};
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='darkchat')render('a');return r;};
setInterval(function(){
  if(document.hidden||!getMember())return;
  try{renderAll();}catch(e){console.error('darkchat',e);}
},1500);
})();

/* ===== STRIKE: vlastní Discord roomka (ne Crew List) ===== */
(function(){
'use strict';
if(!SECTIONS.some(function(x){return x.key==='strike';}))
  SECTIONS.push({key:'strike',label:'Crew List — strike (udělení / odebrání)'});
LOG_ICONS.strike='⚠️';

var _ss=window.setStrike;
if(typeof _ss==='function')window.setStrike=function(){
  var orig=window.addLog;
  window.addLog=function(type,text,opts){
    if(type==='roster'){opts=opts||{};opts.hook='strike';}
    return orig.call(this,type,text,opts);
  };
  try{return _ss.apply(this,arguments);}finally{window.addLog=orig;}
};
})();
;

/* ████████ rozsireni.js ████████ */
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
;

/* ████████ trezor.js ████████ */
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

;

/* ████████ finance4.js ████████ */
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
;

;

/* ████████ finance5.js (Finance 5 + Nájem s datem začátku) ████████ */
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

  '.f5-hero{padding:0 0 1.2rem;border-bottom:1px solid var(--border)}'+
  '.f5-hero .k{font-size:.8rem;color:var(--text)}'+
  'html body .f5-big{display:block;margin:.1rem 0 .3rem;font-family:"Cormorant Garamond",Georgia,serif!important;font-size:3.6rem;font-weight:700;line-height:1.05;color:var(--acc)}'+
  '.f5-big.neg{color:var(--red)}'+
  '.f5-sub{font-size:.82rem;color:var(--muted);line-height:1.5}'+
  '.f5-minis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1rem 1.5rem;margin-top:1.1rem}'+
  '.f5-minis div span{display:block;font-size:.75rem;color:var(--text)}'+
  '.f5-minis div b{display:block;margin-top:.1rem;font-size:1.25rem;font-weight:600;color:var(--textb)}'+

  '.f5-status{display:flex;align-items:center;gap:1rem;padding:.9rem 1.1rem;border:1px solid var(--border);border-left:4px solid var(--acc);background:var(--card)}'+
  '.f5-status.ok{border-left-color:var(--green)}.f5-status.due{border-left-color:var(--red)}'+
  '.f5-status .t{flex:1;min-width:0}'+
  '.f5-status b{display:block;font-size:1.05rem;color:var(--textb)}'+
  '.f5-status span{font-size:.85rem;color:var(--text)}'+

  '.f5-btn{padding:.7rem 1.3rem;border:1px solid var(--acc);background:var(--acc);color:#080808;font-size:.9rem;font-weight:700;letter-spacing:.04em;cursor:pointer;transition:filter .15s,transform .1s;white-space:nowrap}'+
  '.f5-btn:hover{filter:brightness(1.1)}.f5-btn:active{transform:scale(.97)}'+
  '.f5-btn:disabled{opacity:.45;cursor:not-allowed}'+
  '.f5-btn.ghost{background:transparent;color:var(--textb);border-color:var(--brite)}'+
  '.f5-btn.ghost:hover{border-color:var(--acc);color:var(--acc);filter:none}'+
  '.f5-btn.wide{width:100%;padding:.9rem;font-size:.95rem}'+
  '.f5-row{display:flex;gap:.6rem;flex-wrap:wrap}.f5-row .f5-btn{flex:1;min-width:140px}'+
  '.f5-row .f5-note{flex:1;min-width:120px}'+

  '.f5-h{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;margin:0 0 -.4rem}'+
  '.f5-h h3{font-size:1.1rem;font-weight:600;color:var(--textb);letter-spacing:.02em}'+
  '.f5-h small{font-size:.8rem;color:var(--muted)}'+

  '.f5-tx{display:flex;align-items:center;gap:.8rem;padding:.65rem 0;border-bottom:1px solid var(--border)}'+
  '.f5-tx i{flex:none;width:2rem;height:2rem;display:flex;align-items:center;justify-content:center;border-radius:50%;font-style:normal;font-weight:700;background:color-mix(in srgb,var(--green) 16%,transparent);color:var(--green)}'+
  '.f5-tx.out i{background:color-mix(in srgb,var(--red) 16%,transparent);color:var(--red)}'+
  '.f5-tx .m{flex:1;min-width:0;font-size:.95rem;color:var(--textb)}'+
  '.f5-tx .m small{display:block;font-size:.78rem;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.f5-tx .a{font-weight:700;white-space:nowrap;color:var(--green)}.f5-tx.out .a{color:var(--red)}'+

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
  '.f5-note{width:100%;box-sizing:border-box;padding:.75rem .9rem;border:1px solid var(--border);background:var(--surf);color:var(--textb);font-size:.95rem;outline:0;color-scheme:dark}'+
  '.f5-note:focus{border-color:var(--acc)}'+
  '.f5-msg{min-height:1.1em;font-size:.85rem;color:var(--red)}.f5-msg.ok{color:var(--green)}'+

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
  var L=logs(),accs=myAccs(),fin=DB.get('finance')||{payments:[],expenses:[]},fs=DB.get('finsettings')||{weeklyFee:0};
  var fee=Number(fs.weeklyFee)||0,wk=getWeekKey();
  var vac=window.onVacation&&window.onVacation(m.id,wk);
  var ok=m.hidden||fee<=0||vac||paid(fin,m.id,wk);
  var mineInc=arr(DB.get('incomes')).filter(function(i){return i.memberId===m.id&&i.status==='confirmed';}).reduce(function(s,i){return s+num(i.amount);},0);
  var mineDep=L.filter(function(x){return x.type==='in'&&x.memberId===m.id;}).reduce(function(s,x){return s+num(x.amount);},0);

  var tot=accTotal();
  var h='<div class="f5-hero"><div class="k">Celkový zůstatek frakce (součet všech účtů)</div>'+
    '<span class="f5-big'+(tot<0?' neg':'')+'">'+fmtA(tot)+'</span>'+
    '<div class="f5-sub">součet zůstatků všech bankovních účtů frakce ('+arr(DB.get('fin4_acc')).length+')</div>'+
    '<div class="f5-minis"><div><span>Můj přínos do kasy</span><b>'+money(mineInc)+'</b></div>'+
    '<div><span>Vloženo mnou na účty</span><b>'+fmtA(mineDep)+'</b></div></div></div>';

  h+='<div class="f5-status '+(ok?'ok':'due')+'"><div class="t"><b>'+
    (vac?'Máš dovolenou, tento týden neplatíš':(m.hidden||fee<=0)?'Příspěvek se tě netýká':ok?'Tento týden máš zaplaceno':'Zbývá zaplatit '+money(fee))+'</b><span>'+
    (ok?'Nic dalšího dělat nemusíš.':'Pošli platbu na účet frakce a potvrď ji v záložce Příspěvek.')+'</span></div>'+
    (ok?'':'<button type="button" class="f5-btn" data-a="tab" data-v="fee">Zaplatit</button>')+'</div>';

  h+='<div class="f5-row"><button type="button" class="f5-btn" data-a="go" data-v="in">Vložit na účet</button>'+
     '<button type="button" class="f5-btn ghost" data-a="go" data-v="out">Vybrat z účtu</button></div>';

  h+='<div class="f4-head" style="margin:0"><h3>Moje účty</h3><span class="f4-cnt">'+accs.length+'</span></div>';
  if(accs.length){
    var tt=0;
    h+='<div class="f4-grid" style="margin:0">'+accs.map(function(a){
      var b=F().bal(a,L);tt+=b;
      var rk=(a.roles||{})[m.id],role=rk?RL[rk]:(isAdmin()?'Vedení':'');
      return '<button type="button" class="f4-card" data-a="acc" data-id="'+esc(a.id)+'">'+
        '<div class="f4-top"><span class="f4-ic">'+ICO+'</span><span class="f4-nm"><b>'+esc(a.name)+'</b><small>'+esc(a.kind||'Sdílený')+(role?' · '+esc(role):'')+'</small></span></div>'+
        '<span class="f4-amt'+(b<0?' neg':'')+'">'+fmtA(b)+'</span><span class="f4-no">'+esc(a.number||'')+'</span></button>';
    }).join('')+
    '<div class="f4-card total"><div class="f4-top"><span class="f4-ic">'+ICO_T+'</span><span class="f4-nm"><b>Celková částka</b><small>Součet všech účtů ('+accs.length+')</small></span></div>'+
      '<span class="f4-amt'+(tt<0?' neg':'')+'">'+fmtA(r2(tt))+'</span><span class="f4-no">CELKEM</span></div></div>';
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

/* ───────── NÁJEM: pravidelné platby strhávané z účtu ─────────
   Nové položky: start (datum první platby) + period (days|weeks|months) + every (po kolika).
   Staré položky (period weekly|biweekly|monthly + day) fungují dál beze změny. */
var RENT='rent_items',RD={n:'',a:'',acc:'',per:'weeks',every:'1',start:ymd(new Date())},rentBusy=false;
var WDN=['neděli','pondělí','úterý','středu','čtvrtek','pátek','sobotu'];

function allAccs(){return arr(DB.get('fin4_acc'));}
function rents(){return arr(DB.get(RENT));}
function pYmd(s){var p=String(s).split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function addM(s,n){var y=s.getFullYear(),m=s.getMonth()+n,dim=new Date(y,m+1,0).getDate();return new Date(y,m,Math.min(s.getDate(),dim));}
function everyOf(it){return Math.max(1,parseInt(it.every,10)||1);}
function stepDays(it){return it.period==='weeks'?7*everyOf(it):everyOf(it);}
function monthK(it,t){
  var s=pYmd(it.start),e=everyOf(it);
  var k=(t.getFullYear()-s.getFullYear())*12+t.getMonth()-s.getMonth();
  k=Math.floor(k/e)*e;
  if(addM(s,k)>t)k-=e;
  return k;
}
/* starý způsob (položky bez data začátku) */
function dueDateOld(it,now){
  var t=new Date(now.getFullYear(),now.getMonth(),now.getDate()),d=new Date(t);
  if(it.period==='monthly'){
    var dm=Math.min(28,Math.max(1,parseInt(it.day,10)||1));
    d=new Date(t.getFullYear(),t.getMonth(),dm);
    if(d>t)d=new Date(t.getFullYear(),t.getMonth()-1,dm);
  }else if(it.period==='biweekly'&&it.anchor){
    var an=pYmd(it.anchor),kk=Math.max(0,Math.floor(Math.round((t-an)/864e5)/14));
    d=new Date(an.getFullYear(),an.getMonth(),an.getDate()+14*kk);
  }else{
    var wd=parseInt(it.day,10)||0;
    while(d.getDay()!==wd)d.setDate(d.getDate()-1);
  }
  return d;
}
/* poslední termín splatnosti (≤ dnes), nebo null když první platba je teprve v budoucnu */
function dueDate(it,now){
  if(!it.start)return dueDateOld(it,now);
  var t=new Date(now.getFullYear(),now.getMonth(),now.getDate()),s=pYmd(it.start);
  if(s>t)return null;
  if(it.period==='months')return addM(s,monthK(it,t));
  var st=stepDays(it),k=Math.floor(Math.round((t-s)/864e5)/st);
  return new Date(s.getFullYear(),s.getMonth(),s.getDate()+k*st);
}
function nextDue(it){
  var now=new Date(),t=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  if(!it.start){
    var d0=dueDateOld(it,now);
    if(it.period==='monthly')return new Date(d0.getFullYear(),d0.getMonth()+1,Math.min(28,Math.max(1,parseInt(it.day,10)||1)));
    d0.setDate(d0.getDate()+(it.period==='biweekly'?14:7));return d0;
  }
  var s=pYmd(it.start);
  if(s>=t)return s;
  if(it.period==='months')return addM(s,monthK(it,t)+everyOf(it));
  var cur=dueDate(it,t);
  return new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()+stepDays(it));
}
function czD(d){return d.getDate()+'. '+(d.getMonth()+1)+'. '+d.getFullYear();}
function schedTxt(it){
  if(it.start){
    var e=everyOf(it);
    var u=it.period==='months'?(e===1?'měsíc':e<5?'měsíce':'měsíců'):it.period==='weeks'?(e===1?'týden':e<5?'týdny':'týdnů'):(e===1?'den':e<5?'dny':'dní');
    return (e===1?'každý ':'každých '+e+' ')+u+' (od '+czD(pYmd(it.start))+')';
  }
  if(it.period==='monthly')return 'každý měsíc '+(parseInt(it.day,10)||1)+'. dne';
  if(it.period==='biweekly')return 'každých 14 dní — '+WDN[parseInt(it.day,10)||0];
  return 'každý týden — '+WDN[parseInt(it.day,10)||0];
}

async function rentCharge(id,key,manual){
  var info={},m=getMember();
  try{
    await window.rxCas(RENT,function(a){
      var t=a.filter(function(x){return x.id===id;})[0];
      if(!t||(!manual&&t.last===key)){info.skip=1;return false;}
      info.t=JSON.parse(JSON.stringify(t));
      if(!manual)t.last=key;
      return a;
    });
  }catch(e){console.error('rent claim',e);return;}
  if(info.skip)return;
  var it=info.t,acc=allAccs().filter(function(x){return x.id===it.accId;})[0];
  if(!acc){toast('Nájem „'+it.name+'“: účet už neexistuje','error',5000);return;}
  var after=0;
  try{
    await window.rxCas('fin4_log',function(L){
      var bal=F().bal(acc,L);
      L.push({id:uid(),accId:acc.id,type:'out',amount:it.amount,note:'Nájem — '+it.name+(manual?' (ručně)':''),
        memberId:'system',memberName:manual&&m?m.displayName:'Nájem (automaticky)',date:nowStr(),ts:Date.now(),rentId:it.id});
      after=r2(bal-it.amount);
      return L.length>5000?L.slice(-5000):L;
    });
  }catch(e){console.error('rent log',e);toast('Nájem „'+it.name+'“ se nepodařilo odečíst z účtu','error',5000);return;}
  addLog('acct4','Nájem „'+it.name+'“ '+fmtA(it.amount)+' odečten z účtu '+acc.name+'. Zůstatek: '+fmtA(after)+'.',{
    embed:rich(after<0?C_RED:C_ORANGE,'🏠 NÁJEM STRŽEN Z ÚČTU',null,
      [['🏷 Položka',it.name],['🏦 Účet',acc.name],['💰 Částka',fmtA(it.amount)],['📊 Zůstatek účtu',fmtA(after)+(after<0?' ⚠ záporný':'')]],{by:manual&&m?m.displayName:'Automaticky'})});
  lastSig='';
  try{render(true);}catch(e){}
}
async function rentTick(){
  if(rentBusy||document.hidden||!window.currentMemberId||!sb||!DB.cache||DB.cache.members===undefined||!F())return;
  rentBusy=true;
  try{
    var list=rents(),now=new Date();
    for(var i=0;i<list.length;i++){
      var it=list[i];if(it.active===false)continue;
      var dd=dueDate(it,now);if(!dd)continue;      /* první platba ještě nenastala */
      var key=ymd(dd);
      if(it.last!==key)await rentCharge(it.id,key,false);
    }
  }catch(e){console.error('rentTick',e);}
  rentBusy=false;
}
setInterval(rentTick,60000);setTimeout(rentTick,9000);

async function rentAdd(){
  var m=getMember();
  if(!m||!isAdmin()){toast('Nájem smí nastavovat jen vedení','error');return;}
  var st=$('r5St');
  function err(t){if(st){st.className='f5-msg';st.textContent=t;}}
  var name=String(RD.n||'').trim().slice(0,40),amt=num(RD.a),acc=allAccs().filter(function(x){return x.id===RD.acc;})[0];
  var per=['days','weeks','months'].indexOf(RD.per)!==-1?RD.per:'weeks';
  var every=Math.max(1,Math.min(per==='days'?365:per==='weeks'?52:24,parseInt(RD.every,10)||1));
  if(!name){err('Zadej název.');return;}
  if(!amt){err('Zadej částku.');return;}
  if(!acc){err('Vyber účet.');return;}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(RD.start||'')){err('Vyber datum první platby.');return;}
  var it={id:uid(),name:name,amount:amt,accId:acc.id,period:per,every:every,start:RD.start,active:true,by:m.displayName,date:nowStr()};
  var dd=dueDate(it,new Date());
  /* start v minulosti = zpětně se nestrhává; start dnes/v budoucnu = strhne se v ten den */
  it.last=(dd&&RD.start<ymd(new Date()))?ymd(dd):'';
  try{await window.rxCas(RENT,function(a){a.push(it);return a.length>100?a.slice(-100):a;});}
  catch(e){console.error(e);err('Uložení se nepovedlo.');return;}
  RD.n='';RD.a='';
  addLog('acct4',m.displayName+' přidal nájem „'+name+'“ '+fmtA(amt)+' z účtu '+acc.name+' ('+schedTxt(it)+').',{noDiscord:true});
  toast('Nájem přidán ✓ — příští strhnutí '+czD(it.last?nextDue(it):pYmd(it.start)),'success',4500);
  lastSig='';render(true);
}
function rentDel(id){
  var it=rents().filter(function(x){return x.id===id;})[0];if(!it||!isAdmin())return;
  function go(){
    window.rxCas(RENT,function(a){return a.filter(function(x){return x.id!==id;});}).then(function(){
      addLog('acct4',getMember().displayName+' smazal nájem „'+it.name+'“.',{noDiscord:true});
      toast('Nájem smazán','info');lastSig='';render(true);
    }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT NÁJEM?',text:esc(it.name)+'<div class="tsc-sub">Už se nebude strhávat. Dosavadní platby v historii zůstanou.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Smazat nájem?'))go();
}
function rentNow(id){
  var it=rents().filter(function(x){return x.id===id;})[0];if(!it||!isAdmin())return;
  function go(){rentCharge(id,'',true);}
  if(typeof window.tscDialog==='function')window.tscDialog({title:'💸 STRHNOUT TEĎ?',text:esc(it.name+' — '+fmtA(it.amount))+'<div class="tsc-sub">Odečte se z účtu hned, mimo pravidelný termín.</div>',ok:'STRHNOUT',cancel:'ZRUŠIT'},go);
  else go();
}
function rentToggle(id){
  if(!isAdmin())return;
  window.rxCas(RENT,function(a){var t=a.filter(function(x){return x.id===id;})[0];if(!t)return false;
    t.active=t.active===false;
    if(t.active){var dd=dueDate(t,new Date());t.last=dd?ymd(dd):'';}
    return a;})
  .then(function(){lastSig='';render(true);}).catch(function(e){console.error(e);});
}
function rentDraft(t){
  var map={r5n:'n',r5a:'a',r5acc:'acc',r5per:'per',r5every:'every',r5start:'start'};
  if(!t||!map[t.id])return false;
  RD[map[t.id]]=t.value;
  return true;
}
function rentRestore(){
  [['r5n','n'],['r5a','a'],['r5acc','acc'],['r5per','per'],['r5every','every'],['r5start','start']].forEach(function(p){var e=$(p[0]);if(e)e.value=RD[p[1]];});
}
/* všechna strhnutí položky v intervalu <from,to> (včetně) */
function occIn(it,from,to){
  var out=[],d,k;
  if(it.start){
    var s=pYmd(it.start);
    if(it.period==='months'){
      var e=everyOf(it);
      for(k=0;k<600;k++){d=addM(s,k*e);if(d>to)break;if(d>=from)out.push(d);}
    }else{
      var st=stepDays(it),k0=s<from?Math.floor(Math.round((from-s)/864e5)/st):0;
      for(k=k0;k<k0+400;k++){d=new Date(s.getFullYear(),s.getMonth(),s.getDate()+k*st);if(d>to)break;if(d>=from)out.push(d);}
    }
    return out;
  }
  if(it.period==='monthly'){
    var dm=Math.min(28,Math.max(1,parseInt(it.day,10)||1));
    d=new Date(from.getFullYear(),from.getMonth(),dm);
    if(d>=from&&d<=to)out.push(d);
    return out;
  }
  var wd=parseInt(it.day,10)||0,an=(it.period==='biweekly'&&it.anchor)?pYmd(it.anchor):null;
  for(d=new Date(from);d<=to;d.setDate(d.getDate()+1)){
    if(d.getDay()!==wd)continue;
    if(an){var df=Math.round((d-an)/864e5);if(df<0||df%14)continue;}
    out.push(new Date(d));
  }
  return out;
}
function vRent(m){
  var adm=isAdmin(),L=logs(),items=rents(),accs=allAccs(),byId={};
  accs.forEach(function(a){byId[a.id]=a;});
  var now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  var mFrom=new Date(now.getFullYear(),now.getMonth(),1),mTo=new Date(now.getFullYear(),now.getMonth()+1,0);
  var oneSum=0,monthTot=0,monthLeft=0,monthCnt=0,perMonth=0,act=0;
  items.forEach(function(it){
    if(it.active===false)return;
    act++;
    var a=num(it.amount),e=everyOf(it);
    oneSum+=a;
    occIn(it,mFrom,mTo).forEach(function(d){monthTot+=a;monthCnt++;if(d>=today)monthLeft+=a;});
    perMonth+=it.start?(it.period==='months'?a/e:it.period==='weeks'?a*(52/12)/e:a*(365/12)/e)
                      :(it.period==='monthly'?a:a*(it.period==='biweekly'?26:52)/12);
  });
  var h='<div class="f5-hero"><div class="k">Součet jedné splátky všech položek</div><span class="f5-big">'+fmtA(r2(oneSum))+'</span>'+
    '<div class="f5-sub">'+act+' aktivních položek, každá se strhává podle svého rozpisu</div>'+
    '<div class="f5-minis"><div><span>Tento měsíc se strhne celkem ('+monthCnt+'×)</span><b>'+fmtA(r2(monthTot))+'</b></div>'+
    '<div><span>Z toho ještě zbývá do konce měsíce</span><b>'+fmtA(r2(monthLeft))+'</b></div>'+
    '<div><span>Průměr za měsíc (roční průměr)</span><b>'+fmtA(r2(perMonth))+'</b></div></div></div>';
  h+='<div class="f5-h"><h3>Položky</h3></div>';
  h+=items.length?items.map(function(it){
    var acc=byId[it.accId],off=it.active===false,nd=nextDue(it);
    return '<div class="f5-fee"'+(off?' style="opacity:.55"':'')+'><span class="m">'+esc(it.name)+
      '<small>z účtu '+esc(acc?acc.name:'(smazaný účet)')+' · '+esc(schedTxt(it))+(off?' · POZASTAVENO':' · příště '+czD(nd))+'</small></span>'+
      '<span class="a">'+fmtA(it.amount)+'</span>'+
      (adm?'<button type="button" class="f5-btn ghost" data-a="rentnow" data-id="'+esc(it.id)+'">Strhnout teď</button>'+
           '<button type="button" class="f5-btn ghost" data-a="renttg" data-id="'+esc(it.id)+'">'+(off?'▶':'⏸')+'</button>'+
           '<button type="button" class="f5-btn ghost" data-a="rentdel" data-id="'+esc(it.id)+'">✕</button>':'')+'</div>';
  }).join(''):'<div class="f5-empty">Zatím žádný nájem'+(adm?' — přidej první níže.':'.')+'</div>';
  if(adm){
    if(!allAccs().some(function(a){return a.id===RD.acc;}))RD.acc=accs[0]?accs[0].id:'';
    h+='<div class="f5-h"><h3>Přidat nájem</h3></div><div class="f5-form">'+
      '<input type="text" id="r5n" class="f5-note" maxlength="40" placeholder="Název (např. Nájem dílny)"/>'+
      '<input type="number" id="r5a" class="f5-note" min="0" step="any" placeholder="Částka za jedno strhnutí"/>'+
      '<div><span class="f5-lbl">Z jakého účtu se strhává</span><select id="r5acc" class="f5-note">'+
        (accs.length?accs.map(function(a){return '<option value="'+esc(a.id)+'">'+esc(a.name)+' ('+fmtA(F().bal(a,L))+')</option>';}).join(''):'<option value="">— nejdřív založ účet —</option>')+'</select></div>'+
      '<div><span class="f5-lbl">Kdy se platí poprvé</span><input type="date" id="r5start" class="f5-note"/></div>'+
      '<div><span class="f5-lbl">Jak často se platí</span><div class="f5-row">'+
        '<input type="number" id="r5every" class="f5-note" min="1" step="1" placeholder="Každých…"/>'+
        '<select id="r5per" class="f5-note"><option value="days">dní</option><option value="weeks">týdnů</option><option value="months">měsíců</option></select></div></div>'+
      '<div class="f5-sub">Příklady: 1 týden = každý týden, 14 dní = jednou za dva týdny, 1 měsíc = každý měsíc ve stejný den. U měsíčních plateb se použije den z data první platby (když měsíc takový den nemá, strhne se poslední den měsíce). Strhává se automaticky, když je v ten den někdo přihlášený. Zůstatek účtu může jít do mínusu.</div>'+
      '<button type="button" class="f5-btn wide" data-a="rentadd">Přidat nájem</button><div id="r5St" class="f5-msg"></div></div>';
  }
  var hist=L.filter(function(x){return x.rentId;}).sort(function(a,b){return (b.ts||0)-(a.ts||0);}).slice(0,20);
  h+='<div class="f5-h"><h3>Poslední strhnutí</h3></div>'+(hist.length?'<div>'+hist.map(function(x){return txRow(x,byId[x.accId]?byId[x.accId].name:'Účet');}).join('')+'</div>':'<div class="f5-empty">Zatím nic nebylo strženo.</div>');
  return h;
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
  d.innerHTML='<div class="f5-tabs">'+[['over','Přehled'],['fee','Příspěvek'],['usd','Dolary'],['rent','Nájem']].map(function(t){
    return '<button type="button" data-a="tab" data-v="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div><div id="f5Body" class="f5-body"></div>';
  var ph=host.querySelector('.ph');
  if(ph)ph.after(d);else host.insertBefore(d,host.firstChild);
  d.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');if(!b||b.disabled)return;
    var a=b.getAttribute('data-a'),v=b.getAttribute('data-v'),id=b.getAttribute('data-id');
    if(a==='submit'){submit();return;}
    if(a==='rentadd'){rentAdd();return;}
    if(a==='rentdel'){rentDel(id);return;}
    if(a==='rentnow'){rentNow(id);return;}
    if(a==='renttg'){rentToggle(id);return;}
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
    if(rentDraft(e.target))return;
    if(e.target.id==='f5a')draft.a=e.target.value;
    else if(e.target.id==='f5n')draft.n=e.target.value;
  });
  d.addEventListener('change',function(e){rentDraft(e.target);});
}
function render(force){
  var m=getMember(),host=$('mt-finance');if(!m||!host||!F())return;
  build();
  var body=$('f5Body');if(!body)return;
  var a=document.activeElement;
  if(!force&&a&&body.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  var bank=$('bankCardM');
  var sig=[tab,mode,sel,cat.in,cat.out,
    JSON.stringify(DB.cache.fin4_acc||''),JSON.stringify(DB.cache.fin4_log||''),JSON.stringify(DB.cache.rent_items||''),JSON.stringify(DB.cache.finance||''),
    JSON.stringify(DB.cache.finsettings||''),JSON.stringify(DB.cache.incomes||''),JSON.stringify(DB.cache.acctlog||''),
    tab==='fee'&&bank?bank.innerHTML:''].join('|');
  if(!force&&sig===lastSig)return;
  lastSig=sig;
  var ea=$('f5a'),en=$('f5n');if(ea)draft.a=ea.value;if(en)draft.n=en.value;
  body.innerHTML=tab==='fee'?vFee(m):tab==='usd'?vUsd(m):tab==='rent'?vRent(m):vOver(m);
  document.querySelectorAll('#fin5Root .f5-tabs button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===tab);});
  if($('f5a'))$('f5a').value=draft.a;
  if($('f5n'))$('f5n').value=draft.n;
  if(tab==='rent')rentRestore();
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

/* ===== KONTAKTY: společní partneři pro celou frakci ===== */
(function(){
'use strict';
var K='contacts_shared';
function arr(a){return Array.isArray(a)?a:[];}
function list(){return arr(DB.get(K));}
function norm(c){return String(c.nick||'').toLowerCase().trim()+'|'+String(c.phone||'').replace(/\D/g,'');}
function ready(){return !!currentMemberId&&!!sb&&!!DB.cache&&DB.cache.members!==undefined;}
function canDel(c){var m=getMember();return !!m&&(isAdmin()||c.byId===m.id);}

/* jednorázové sloučení starých kontaktů všech členů */
var busy=false;
async function migrate(){
  if(busy||!ready()||DB.cache.contacts_mig)return;
  busy=true;
  try{
    var old=DB.get('contacts')||{},members=DB.get('members')||[];
    await window.rxCas(K,function(a){
      var seen={},ch=false;a.forEach(function(x){seen[norm(x)]=1;});
      Object.keys(old).forEach(function(mid){
        var mm=members.filter(function(x){return x.id===mid;})[0];
        arr(old[mid]).forEach(function(c){
          var k=norm(c);if(seen[k])return;seen[k]=1;
          a.push(Object.assign({},c,{id:uid(),byId:mid,byName:mm?mm.displayName:''}));ch=true;
        });
      });
      return ch?a:false;
    });
    DB.set('contacts_mig',true);
  }catch(e){console.error('contacts migrate',e);}
  busy=false;
}
setInterval(migrate,3000);

/* přidání */
window.addContact=async function(){
  var m=getMember();if(!m)return;
  var nick=ctEl('cNick').value.trim(),phoneRaw=ctEl('cPhone').value,st=ctEl('contactStatus');
  if(!nick||!phoneDigits(phoneRaw)){st.textContent='// VYPLŇTE POVINNÁ POLE';return;}
  var rec={id:uid(),nick:nick,phone:phoneFmt(phoneRaw),first:ctEl('cFirst').value.trim(),last:ctEl('cLast').value.trim(),
    note:ctEl('cNote').value.trim(),tag:ctEl('cTag').value,byId:m.id,byName:m.displayName,date:nowStr()};
  try{await window.rxCas(K,function(a){a.push(rec);return a;});}
  catch(e){console.error(e);toast('Uložení se nepovedlo, zkus to znovu','error');return;}
  ['cNick','cFirst','cLast','cNote'].forEach(function(i){ctEl(i).value='';});
  ctEl('cPhone').value='()';
  st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},2000);
  toast(nick+' přidán','success');renderContacts();
};
/* smazání */
window.deleteContactS=function(id){
  var c=list().filter(function(x){return x.id===id;})[0];if(!c||!canDel(c))return;
  window.rxCas(K,function(a){return a.filter(function(x){return x.id!==id;});})
    .then(function(){toast('Kontakt smazán','info');renderContacts();})
    .catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
};
/* změna štítku */
window.ctEditTagS=function(id,btn){
  var c=list().filter(function(x){return x.id===id;})[0];if(!c)return;
  var sel=document.createElement('select');sel.className='ct-tagsel';
  sel.innerHTML='<option value="">— bez štítku —</option>'+ctTags().map(function(t){return '<option value="'+esc(t.id)+'"'+(c.tag===t.id?' selected':'')+'>'+esc(t.name)+'</option>';}).join('');
  btn.replaceWith(sel);sel.focus();
  sel.onchange=function(){
    window.rxCas(K,function(a){var t=a.filter(function(x){return x.id===id;})[0];if(!t)return false;t.tag=sel.value;return a;})
      .then(renderContacts).catch(console.error);
  };
  sel.onblur=function(){renderContacts();};
};

/* vykreslení (nahrazuje původní) */
window.renderPartnerContacts=function(m){
  var tags=ctTags();
  if(ctTagF!=='all'&&!ctTagById(ctTagF))ctTagF='all';
  var mgr=ctEl('ctTagMgr');
  if(mgr){
    mgr.classList.toggle('hidden',!isAdmin());
    var ch=ctEl('ctTagChips');
    if(ch)ch.innerHTML=tags.length?tags.map(function(t){
      return '<span class="ht-chip" style="border-color:'+ctColor(t)+'">'+esc(t.name)+'<button title="Smazat štítek" onclick="ctDelTag(\''+t.id+'\')">✕</button></span>';
    }).join(''):'<span class="smsg" style="color:var(--text)">Zatím žádné štítky — vytvoř první níže.</span>';
  }
  var sel=ctEl('cTag');
  if(sel&&document.activeElement!==sel){
    var cur=sel.value;
    sel.innerHTML='<option value="">— bez štítku —</option>'+tags.map(function(t){return '<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>';}).join('');
    sel.value=tags.some(function(t){return t.id===cur;})?cur:'';
  }
  var fl=ctEl('ctFilter');
  if(fl)fl.innerHTML=tags.length?'<button class="wf'+(ctTagF==='all'?' active':'')+'" onclick="ctSetTag(\'all\')">VŠE</button>'+tags.map(function(t){
    return '<button class="wf'+(ctTagF===t.id?' active':'')+'" style="--tc:'+ctColor(t)+'" onclick="ctSetTag(\''+t.id+'\')">'+esc(t.name.toUpperCase())+'</button>';
  }).join(''):'';
  var hd=document.querySelector('#ctPartners > .sh');if(hd)hd.textContent='// PARTNEŘI A KONTAKTY FRAKCE';
  var el=ctEl('contactsList');if(!el)return;
  var all=list().slice().reverse();
  var rows=all.filter(function(c){return ctTagF==='all'||c.tag===ctTagF;});
  if(!rows.length){el.innerHTML='<div class="empty-s">// '+(all.length?'V tomto štítku nikdo není':'Žádné kontakty')+'</div>';return;}
  el.innerHTML=rows.map(function(c){
    var t=ctTagById(c.tag),full=((c.first||'')+' '+(c.last||'')).trim();
    return '<div class="contact-card"'+(t?' style="--ct:'+ctColor(t)+'"':'')+'>'+
      '<div class="ct-hex">'+esc(String(c.nick||'?').charAt(0).toUpperCase())+'</div>'+
      '<div class="contact-info">'+
        '<div class="contact-nick">'+esc(c.nick)+' <button type="button" class="ct-tag'+(t?'':' none')+'" title="Změnit štítek" onclick="ctEditTagS(\''+esc(c.id)+'\',this)">'+(t?esc(t.name):'+ ŠTÍTEK')+'</button></div>'+
        (full?'<div class="contact-name">'+esc(full)+'</div>':'')+
        (c.note?'<div class="ct-note">'+esc(c.note)+'</div>':'')+
        '<button type="button" class="ct-phone" title="Kliknutím zkopíruješ" data-cp="'+esc(c.phone)+'" onclick="ctCopy(this.dataset.cp)">'+esc(c.phone)+'</button>'+
        (c.byName?'<div class="ct-note" style="font-size:.72rem;color:var(--muted)">přidal: '+esc(c.byName)+'</div>':'')+
      '</div>'+
      (canDel(c)?'<button class="btn-micro del" title="Smazat kontakt" onclick="deleteContactS(\''+esc(c.id)+'\')">✕</button>':'')+
    '</div>';
  }).join('');
};

/* průběžné překreslení, ať se nové kontakty od ostatních ukážou */
setInterval(function(){
  var t=document.getElementById('mt-contacts');
  if(document.hidden||!getMember()||!t||!t.classList.contains('active'))return;
  var a=document.activeElement;
  if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  try{renderContacts();}catch(e){}
},92000);
})();

/* ===== GARÁŽ: evidence vozidel (SPZ, Full Tuning, VIN) — vlož na ÚPLNÝ KONEC tsc.js ===== */
(function(){
'use strict';
var K='garage';
function $(id){return document.getElementById(id);}
function arr(a){return Array.isArray(a)?a:[];}
function list(){return arr(DB.get(K));}
function normPlate(p){return String(p||'').toUpperCase().replace(/\s+/g,'').trim();}
function canDel(v){var m=getMember();return !!m&&(isAdmin()||v.byId===m.id);}

if(!SECTIONS.some(function(x){return x.key==='garage';}))SECTIONS.push({key:'garage',label:'Garáž (zakoupená vozidla)'});
LOG_ICONS.garage='🚗';LOG_LABELS.garage='GARÁŽ';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.garage='B';

/* atomický zápis (když rxCas z rozsireni.js není, použije se běžný DB.set) */
function mut(fn){
  if(typeof window.rxCas==='function')return window.rxCas(K,function(a){return fn(a);});
  var a=list(),r=fn(a);if(r!==false)DB.set(K,r);
  return Promise.resolve();
}

/* ── styl ── */
if(!$('garCss')){
  var st=document.createElement('style');st.id='garCss';
  st.textContent=
   '.gr-wrap{padding:0 0 2.5rem}'+
   '.gr-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin:1rem 1.2rem}'+
   '.gr-bar{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin:0 1.2rem .8rem}'+
   '.gr-bar .wh-search{flex:1;min-width:200px;margin:0}'+
   '.gr-flt{display:flex;flex-wrap:wrap;gap:2px;margin:0 1.2rem .9rem}'+
   '.gr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.8rem;margin:0 1.2rem}'+
   '.gr-card{display:flex;flex-direction:column;padding:.7rem;background:var(--card);border:1px solid var(--border);border-radius:10px;transition:border-color .2s,background .2s}'+
   '.gr-card:hover{border-color:var(--acc-dim);background:var(--surf)}'+
   '.gr-img{height:130px;display:flex;align-items:center;justify-content:center;background:var(--surf);border:1px solid var(--border);border-radius:8px;overflow:hidden;font-size:2.6rem;margin-bottom:.6rem}'+
   '.gr-img img{width:100%;height:100%;object-fit:cover;cursor:zoom-in}'+
   '.gr-nm{font-size:1.15rem;font-weight:700;color:var(--textb);line-height:1.2}'+
   '.gr-pl{margin-top:.15rem;font:.85rem ui-monospace,Menlo,Consolas,monospace!important;letter-spacing:.14em;color:var(--acc)}'+
   '.gr-loc{align-self:flex-start;margin:.5rem 0 .2rem;padding:.12rem .6rem;font-size:.72rem;color:var(--text);background:var(--surf);border:1px solid var(--border);border-radius:999px}'+
   '.gr-badges{display:flex;gap:.35rem;flex-wrap:wrap;margin:.5rem 0}'+
   '.gr-b{padding:.3rem .65rem;font-size:.72rem;font-weight:700;letter-spacing:.06em;cursor:pointer;border:1px solid var(--border);background:transparent;color:var(--muted);border-radius:6px;transition:all .15s}'+
   '.gr-b.on{border-color:var(--green);background:color-mix(in srgb,var(--green) 16%,transparent);color:var(--green)}'+
   '.gr-b.off{border-color:var(--red-dim);color:var(--red)}'+
   '.gr-b:hover{filter:brightness(1.2)}'+
   '.gr-note{font-size:.82rem;color:var(--text);line-height:1.4;margin-bottom:.3rem;word-break:break-word}'+
   '.gr-by{margin-top:auto;padding-top:.3rem;font-size:.7rem;color:var(--muted);letter-spacing:.04em}'+
   '.gr-act{display:flex;gap:.3rem;margin-top:.5rem}'+
   '@media(max-width:700px){.gr-stats,.gr-bar,.gr-flt,.gr-grid{margin-left:.7rem;margin-right:.7rem}.gr-grid{grid-template-columns:1fr 1fr;gap:.5rem}.gr-img{height:100px}}'+
   '@media(max-width:460px){.gr-grid{grid-template-columns:1fr}}';
  document.head.appendChild(st);
}

/* ── záložka v menu + obsah ── */
(function inject(){
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(!nav||!main||$('mt-garage'))return;
  var b=document.createElement('button');b.className='nb';b.setAttribute('onclick',"mTab('garage',this)");
  b.innerHTML='<span class="ni">🚗</span><span class="nl">GARÁŽ</span>';
  var af=nav.querySelector('.nb[onclick*="\'clothing\'"]')||nav.querySelector('.nb[onclick*="\'heist\'"]');
  if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
  main.insertAdjacentHTML('beforeend','<div id="mt-garage" class="mt"><div class="ph"><div class="pt">🚗 // GARÁŽ</div></div><div id="garRoot" class="gr-wrap"></div></div>');
})();

var F={q:'',flt:'all'},editId=null;

/* ── formulář a rozhraní (postaví se jednou) ── */
function build(){
  var root=$('garRoot');root.dataset.built='1';
  root.innerHTML=
   '<div id="grStats" class="gr-stats"></div>'+
   '<div class="form-panel" style="margin:1rem 1.2rem"><div class="fp-title" id="grFT">// PŘIDAT VOZIDLO</div><div class="form-grid">'+
     '<div class="field-group"><label class="fl">NÁZEV VOZIDLA *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="gr-name" maxlength="40" placeholder="např. Surfer"/></div></div>'+
     '<div class="field-group"><label class="fl">SPZ *</label><div class="iw"><span class="ip">#</span><input type="text" id="gr-plate" maxlength="10" placeholder="např. 638BSB0B" autocomplete="off"/></div></div>'+
     '<div class="field-group"><label class="fl">LOKACE (nepovinné)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="gr-loc" maxlength="40" placeholder="např. Sandy Shores"/></div></div>'+
     '<div class="field-group"><label class="fl">FOTO — URL (nepovinné)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="gr-img" placeholder="https://r2.fivemanage.com/..."/></div></div>'+
     '<div class="field-group"><label class="fl">FULL TUNING</label><div class="iw" style="padding:.4rem .8rem"><label class="ping-chk"><input type="checkbox" id="gr-tune"/><span>🔧 Vozidlo má Full Tuning</span></label></div></div>'+
     '<div class="field-group"><label class="fl">VIN</label><div class="iw" style="padding:.4rem .8rem"><label class="ping-chk"><input type="checkbox" id="gr-vin"/><span>🪪 Vozidlo má VIN</span></label></div></div>'+
     '<div class="field-group fg-full"><label class="fl">POZNÁMKA</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="gr-note" maxlength="140" placeholder="např. firemní auto, rezerva, na akce…"/></div></div>'+
   '</div><div class="fp-ftr"><button class="btn-acc small" id="grSave">🚗 PŘIDAT VOZIDLO</button>'+
     '<button class="btn-ghost small hidden" id="grCancel">ZRUŠIT ÚPRAVU</button>'+
     '<label class="ping-chk"><input type="checkbox" id="gr-ping"/><span>🔔 Označit Member</span></label><span id="grSt" class="smsg"></span></div></div>'+
   '<div class="gr-bar"><input type="search" id="grQ" class="wh-search" placeholder="🔍 Hledat SPZ, vozidlo, lokaci nebo poznámku…" autocomplete="off"/></div>'+
   '<div class="gr-flt" id="grFlt"></div>'+
   '<div id="grList" class="gr-grid"></div>';
  $('grSave').onclick=save;
  $('grCancel').onclick=resetForm;
  $('grQ').addEventListener('input',function(){F.q=this.value;paintList();});
  $('gr-plate').addEventListener('input',function(){this.value=this.value.toUpperCase();});
  $('grFlt').addEventListener('click',function(e){
    var b=e.target.closest('[data-f]');if(!b)return;
    F.flt=b.getAttribute('data-f');paintList();
  });
  $('grList').addEventListener('click',onCard);
}

function resetForm(){
  editId=null;
  ['gr-name','gr-plate','gr-loc','gr-img','gr-note'].forEach(function(i){$(i).value='';});
  $('gr-tune').checked=false;$('gr-vin').checked=false;$('gr-ping').checked=false;
  $('grFT').textContent='// PŘIDAT VOZIDLO';
  $('grSave').textContent='🚗 PŘIDAT VOZIDLO';
  $('grCancel').classList.add('hidden');
}

/* ── uložení (nové i úprava) ── */
async function save(){
  var m=getMember(),st=$('grSt');if(!m)return;
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var name=$('gr-name').value.trim().replace(/\s+/g,' '),plate=normPlate($('gr-plate').value);
  var rec={name:name,plate:plate,loc:$('gr-loc').value.trim(),img:$('gr-img').value.trim(),
    note:$('gr-note').value.trim(),tune:$('gr-tune').checked,vin:$('gr-vin').checked};
  if(!name){err('// ZADEJ NÁZEV VOZIDLA');return;}
  if(!plate){err('// ZADEJ SPZ');return;}
  var isEdit=!!editId,eid=editId,info={};
  try{
    await mut(function(a){
      if(a.some(function(x){return x.id!==eid&&normPlate(x.plate)===plate;})){info.dup=1;return false;}
      if(isEdit){
        var t=a.filter(function(x){return x.id===eid;})[0];
        if(!t){info.gone=1;return false;}
        if(!(isAdmin()||t.byId===m.id)){info.perm=1;return false;}
        Object.assign(t,rec);t.edited=nowStr();
      }else{
        a.push(Object.assign({id:uid(),by:m.displayName,byId:m.id,date:nowStr(),ts:Date.now()},rec));
      }
      return a.length>500?a.slice(-500):a;
    });
  }catch(e){console.error(e);err('// ULOŽENÍ SE NEPOVEDLO, ZKUS TO ZNOVU');return;}
  if(info.dup){err('// VOZIDLO S TOUTO SPZ UŽ V GARÁŽI JE');return;}
  if(info.gone){err('// VOZIDLO UŽ NEEXISTUJE');resetForm();return;}
  if(info.perm){err('// NEMÁŠ OPRÁVNĚNÍ UPRAVIT TOTO VOZIDLO');return;}
  var ping=pingBox('gr-ping');
  addLog('garage',m.displayName+(isEdit?' upravil':' přidal')+' vozidlo do garáže: '+name+' ('+plate+').',{
    extraPing:isEdit?'':ping,
    embed:rich(isEdit?C_BLUE:C_GREEN,isEdit?'✏️ VOZIDLO UPRAVENO':'🚗 NOVÉ VOZIDLO V GARÁŽI','**'+name+'**'+(rec.note?'\n'+rec.note:''),[
      ['🔢 SPZ','`'+plate+'`'],['📍 Lokace',rec.loc||'neuvedena'],
      ['🔧 Full Tuning',rec.tune?'✅ Ano':'❌ Ne'],['🪪 VIN',rec.vin?'✅ Ano':'❌ Ne']],{img:rec.img,by:m.displayName})});
  resetForm();
  st.style.color='';st.textContent='// ULOŽENO';setTimeout(function(){st.textContent='';},2000);
  toast(isEdit?'Vozidlo upraveno ✓':'Vozidlo přidáno do garáže ✓','success');
  paint(true);
}

/* ── akce na kartě ── */
function onCard(e){
  var im=e.target.closest('.gr-img img');
  if(im&&typeof boostZoom==='function'){boostZoom(im.src);return;}
  var b=e.target.closest('[data-g]');if(!b)return;
  var a=b.getAttribute('data-g'),id=b.getAttribute('data-id');
  if(a==='tune'||a==='vin')toggle(id,a);
  else if(a==='edit')load(id);
  else if(a==='del')del(id);
}
async function toggle(id,k){
  var m=getMember();if(!m)return;
  var info={};
  try{
    await mut(function(a){
      var t=a.filter(function(x){return x.id===id;})[0];
      if(!t){info.gone=1;return false;}
      t[k]=!t[k];t.edited=nowStr();info.v=JSON.parse(JSON.stringify(t));return a;
    });
  }catch(e){console.error(e);toast('Uložení se nepovedlo','error');return;}
  if(info.gone){toast('Vozidlo už neexistuje','error');paint(true);return;}
  var v=info.v,lab=k==='tune'?'Full Tuning':'VIN',on=!!v[k];
  addLog('garage',m.displayName+' u vozidla '+v.name+' ('+v.plate+') nastavil '+lab+': '+(on?'ano':'ne')+'.',{
    embed:rich(on?C_GREEN:C_ORANGE,(k==='tune'?'🔧':'🪪')+' '+lab.toUpperCase()+(on?' — ANO':' — NE'),'**'+v.name+'** (`'+v.plate+'`)',[
      ['🔧 Full Tuning',v.tune?'✅ Ano':'❌ Ne'],['🪪 VIN',v.vin?'✅ Ano':'❌ Ne']],{img:v.img,by:m.displayName})});
  toast(lab+': '+(on?'ano ✓':'ne'),'success');
  paint(true);
}
function load(id){
  var v=list().filter(function(x){return x.id===id;})[0];
  if(!v||!canDel(v))return;
  editId=id;
  $('gr-name').value=v.name||'';$('gr-plate').value=v.plate||'';$('gr-loc').value=v.loc||'';
  $('gr-img').value=v.img||'';$('gr-note').value=v.note||'';
  $('gr-tune').checked=!!v.tune;$('gr-vin').checked=!!v.vin;
  $('grFT').textContent='// UPRAVIT VOZIDLO';
  $('grSave').textContent='💾 ULOŽIT ZMĚNY';
  $('grCancel').classList.remove('hidden');
  $('grFT').scrollIntoView({behavior:'smooth',block:'center'});
}
function del(id){
  var m=getMember(),v=list().filter(function(x){return x.id===id;})[0];
  if(!m||!v||!canDel(v))return;
  function go(){
    mut(function(a){return a.filter(function(x){return x.id!==id;});}).then(function(){
      addLog('garage',m.displayName+' odebral vozidlo z garáže: '+v.name+' ('+v.plate+').',{noDiscord:true});
      if(editId===id)resetForm();
      toast('Vozidlo odebráno','info');paint(true);
    }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
  }
  if(typeof window.tscDialog==='function')
    window.tscDialog({title:'⚠ ODEBRAT VOZIDLO?',text:esc(v.name+' — '+v.plate)+'<div class="tsc-sub">Vozidlo zmizí ze seznamu frakční garáže.</div>',ok:'ODEBRAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Odebrat vozidlo?'))go();
}

/* ── vykreslení ── */
function card(v){
  var id=esc(v.id),src=v.img?imgSrc(v.img):'';
  var img=src?'<img src="'+esc(src)+'" alt="" loading="lazy" onerror="this.parentElement.innerHTML=\'🚗\'"/>':'🚗';
  return '<div class="gr-card"><div class="gr-img">'+img+'</div>'+
    '<div class="gr-nm">'+esc(v.name)+'</div><div class="gr-pl">'+esc(v.plate)+'</div>'+
    (v.loc?'<span class="gr-loc">'+esc(v.loc)+'</span>':'')+
    '<div class="gr-badges">'+
      '<button type="button" class="gr-b '+(v.tune?'on':'off')+'" data-g="tune" data-id="'+id+'" title="Klikni pro změnu">🔧 FULL TUNING '+(v.tune?'✓':'✗')+'</button>'+
      '<button type="button" class="gr-b '+(v.vin?'on':'off')+'" data-g="vin" data-id="'+id+'" title="Klikni pro změnu">🪪 VIN '+(v.vin?'✓':'✗')+'</button></div>'+
    (v.note?'<div class="gr-note">'+esc(v.note)+'</div>':'')+
    '<div class="gr-by">// '+esc(v.by||'?')+' — '+esc(v.date||'')+'</div>'+
    (canDel(v)?'<div class="gr-act"><button type="button" class="btn-micro" data-g="edit" data-id="'+id+'">✎ UPRAVIT</button><button type="button" class="btn-micro del" data-g="del" data-id="'+id+'">✕</button></div>':'')+
  '</div>';
}
function statCard(t,v,c){return '<div class="inc-sum-card"><div class="inc-sum-title">'+t+'</div><div class="inc-sum-val '+(c||'acc')+'">'+v+'</div></div>';}
function paintStats(){
  var L=list(),noVin=L.filter(function(v){return !v.vin;}).length;
  var h=statCard('VOZIDEL V GARÁŽI',String(L.length))+
    statCard('FULL TUNING',L.filter(function(v){return v.tune;}).length+' / '+L.length,'green')+
    statCard('S VIN',L.filter(function(v){return v.vin;}).length+' / '+L.length,'green')+
    statCard('BEZ VIN',String(noVin),noVin?'':'green');
  var el=$('grStats');if(el&&el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;}
}
var FLTS=[['all','VŠE'],['tune','FULL TUNING'],['notune','BEZ TUNINGU'],['vin','S VIN'],['novin','BEZ VIN']];
function paintFlt(){
  var h=FLTS.map(function(f){return '<button class="wf'+(F.flt===f[0]?' active':'')+'" data-f="'+f[0]+'">'+f[1]+'</button>';}).join('');
  var el=$('grFlt');if(el&&el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;}
}
function paintList(){
  paintFlt();
  var el=$('grList');if(!el)return;
  var q=normS((F.q||'').trim());
  var L=list().slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);}).filter(function(v){
    if(F.flt==='tune'&&!v.tune)return false;
    if(F.flt==='notune'&&v.tune)return false;
    if(F.flt==='vin'&&!v.vin)return false;
    if(F.flt==='novin'&&v.vin)return false;
    return !q||normS([v.name,v.plate,v.loc,v.note,v.by].join(' ')).indexOf(q)!==-1;
  });
  var h=L.length?L.map(card).join(''):'<div class="empty-s" style="grid-column:1/-1">// '+(list().length?'Nic nenalezeno':'Zatím žádná vozidla — přidej první')+'</div>';
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;}
}
function paint(force){
  var m=getMember(),root=$('garRoot');if(!m||!root)return;
  if(!root.dataset.built)build();
  paintStats();
  var a=document.activeElement;
  if(!force&&a&&a.id==='grQ')return;
  paintList();
}

if(typeof M_RENDER!=='undefined')M_RENDER.garage=function(){paint(false);};
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='garage')paint(true);return r;};
setInterval(function(){
  var t=$('mt-garage');
  if(document.hidden||!getMember()||!t||!t.classList.contains('active'))return;
  try{paint(false);}catch(e){console.error('garage',e);}
},1500);
})();

/* ===== NÁBOR: pořadí uchazečů + odesílání na Discord ===== */
(function(){
'use strict';
var K='recruit_q',LS='tsc_recq_auto';
function $(id){return document.getElementById(id);}
function arr(a){return Array.isArray(a)?a:[];}
function list(){return arr(DB.get(K));}
function digits(s){return String(s||'').replace(/\D/g,'');}
function mut(fn){
  if(typeof window.rxCas==='function')return window.rxCas(K,function(a){return fn(a);});
  var a=list(),r=fn(a);if(r!==false)DB.set(K,r);
  return Promise.resolve();
}

if(!SECTIONS.some(function(x){return x.key==='recruit';}))
  SECTIONS.push({key:'recruit',label:'Nábor — pořadí uchazečů (jen vlastní webhook, bez něj se neposílá)'});
LOG_ICONS.recruit='🤝';LOG_LABELS.recruit='NÁBOR';

/* ── styl ── */
if(!$('recQCss')){
  var st=document.createElement('style');st.id='recQCss';
  st.textContent=
   '#recQ{margin:1.1rem 1.2rem 0}'+
   '.rq-row{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;padding:.65rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--acc-dim)}'+
   '.rq-row.ok{border-left-color:var(--green)}'+
   '.rq-row .w{flex:1;min-width:220px;color:var(--textb);font-size:.95rem}'+
   '.rq-row .w small{display:block;color:var(--muted);font-size:.75rem}'+
   '.rq-row select{background:var(--surf);border:1px solid var(--border);color:var(--textb);padding:.35rem;color-scheme:dark}'+
   '.rq-prev{margin:.6rem 0;padding:.7rem .9rem;background:#2b2d31;border-left:4px solid var(--acc);border-radius:6px;color:#dbdee1;font-size:.88rem;line-height:1.5;white-space:pre-wrap;font-family:system-ui,Segoe UI,sans-serif!important}'+
   '.rq-prev b{color:#fff}'+
   '@media(max-width:700px){#recQ{margin:.8rem .7rem 0}}';
  document.head.appendChild(st);
}

/* ── Discord zpráva (podle vzoru) ── */
function stText(s){return s==='ok'?'Přijat':'Čeká';}
function lineOf(x){
  return '• '+x.name+' - tel. '+x.phone+' - '+stText(x.status)+
    (x.ticket?' · 🎫 <#'+x.ticket+'>':'')+(x.dc?' · <@'+x.dc+'>':'');
}
function embedOf(by){
  var L=list(),wait=L.some(function(x){return x.status!=='ok';});
  var fields=[{name:'Vzor záznamu:',value:'`Jméno Příjmení - tel. (444) 555-0000 - Čeká / Přijat`',inline:false}];
  if(!L.length)fields.push({name:'Aktuální pořadí:',value:'*Zatím nikdo v pořadí.*',inline:false});
  else splitText(L.map(lineOf).join('\n'),1000).forEach(function(p,i){
    fields.push({name:i===0?'Aktuální pořadí:':'\u200b',value:p,inline:false});
  });
  return {
    author:{name:'TSC | Nábor'},
    description:'Seznam uchazečů, kteří prošli prvním sítem a čekají na osobní setkání. Konkrétní čas ani místo se zde **neřeší**, domlouvá se až přímo žádosti.',
    color:wait?0xe67e22:0x2ecc71,
    fields:fields,
    footer:{text:(by?by+' • ':'')+nowStr()},
    timestamp:new Date().toISOString()
  };
}
function hookOk(silent){
  var s=DB.get('settings')||{},sec=(s.sections||{}).recruit||{};
  if(sec.on===false){if(!silent)toast('Sekce „Nábor“ je v Nastavení vypnutá','error',4500);return false;}
  if(!(sec.url||'').trim()){if(!silent)toast('Nastav webhook sekce „Nábor“ (Nastavení → Discord po sekcích)','error',5000);return false;}
  return true;
}
function send(manual,ping){
  var m=getMember();if(!m)return;
  if(!hookOk(!manual))return;
  addLog('recruit',m.displayName+' odeslal pořadí uchazečů na Discord ('+list().length+').',{private:true,extraPing:ping||'',embed:embedOf(m.displayName)});
  if(manual)toast('Pořadí odesláno na Discord ✓','success');
}
function autoOn(){try{return localStorage.getItem(LS)!=='0';}catch(e){return true;}}

/* ── panel ── */
function build(){
  var host=$('at-nabor'),root=$('recRoot');
  if(!host||!root||$('recQ'))return;
  var p=document.createElement('div');p.id='recQ';
  p.innerHTML=
   '<div class="form-panel" style="margin:0 0 1rem"><div class="fp-title">// POŘADÍ UCHAZEČŮ (PŘIDAT ZÁZNAM)</div><div class="form-grid">'+
     '<div class="field-group"><label class="fl">JMÉNO A PŘÍJMENÍ *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rq-name" maxlength="60" placeholder="Jméno Příjmení"/></div></div>'+
     '<div class="field-group"><label class="fl">TELEFON *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rq-phone" value="()" inputmode="tel" placeholder="(444) 555-0000"/></div></div>'+
     '<div class="field-group"><label class="fl">STATUS</label><div class="iw"><span class="ip">&gt;_</span><select id="rq-status"><option value="wait">Čeká</option><option value="ok">Přijat</option></select></div></div>'+
     '<div class="field-group"><label class="fl">DISCORD ID UCHAZEČE (nepovinné)</label><div class="iw"><span class="ip">@</span><input type="text" id="rq-dc" placeholder="123456789012345678"/></div></div>'+
     '<div class="field-group fg-full"><label class="fl">DISCORD ID TICKETU (kanálu) — ukáže, jaký ticket uchazeč má</label><div class="iw"><span class="ip">#</span><input type="text" id="rq-ticket" placeholder="ID ticket kanálu (pravý klik na kanál → Kopírovat ID)"/></div></div>'+
   '</div><div class="fp-ftr"><button type="button" class="btn-acc small" id="rqAdd">+ PŘIDAT DO POŘADÍ</button>'+
     '<label class="ping-chk"><input type="checkbox" id="rq-auto"/><span>📤 Po každé změně poslat aktualizované pořadí na Discord</span></label>'+
     '<label class="ping-chk"><input type="checkbox" id="rq-ping"/><span>🔔 Označit uchazeče (má-li Discord ID)</span></label>'+
     '<span id="rqSt" class="smsg"></span></div></div>'+
   '<div class="sh" style="margin-top:0">// AKTUÁLNÍ POŘADÍ</div><div id="rqList"></div>'+
   '<div class="fp-ftr" style="margin:.8rem 0"><button type="button" class="btn-ghost small" id="rqSend">📤 ODESLAT POŘADÍ NA DISCORD</button></div>'+
   '<div class="fl" style="margin:.4rem 0">NÁHLED ZPRÁVY</div><div id="rqPrev" class="rq-prev"></div>';
  host.insertBefore(p,root);
  if(typeof phoneMask==='function')phoneMask($('rq-phone'));
  $('rq-auto').checked=autoOn();
  $('rq-auto').onchange=function(){try{localStorage.setItem(LS,this.checked?'1':'0');}catch(e){}};
  $('rqAdd').onclick=add;
  $('rqSend').onclick=function(){send(true);};
  p.addEventListener('click',function(e){
    var b=e.target.closest('[data-rq]');if(!b)return;
    if(b.getAttribute('data-rq')==='del')del(b.getAttribute('data-id'));
  });
  p.addEventListener('change',function(e){
    var s=e.target.closest('select[data-rqs]');if(s)setStatus(s.getAttribute('data-rqs'),s.value);
  });
}

async function add(){
  var m=getMember(),st=$('rqSt');
  if(!m||!isAdmin()){toast('Nábor smí upravovat jen admin','error');return;}
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var name=$('rq-name').value.trim().replace(/\s+/g,' '),ph=digits($('rq-phone').value);
  if(!name){err('// ZADEJ JMÉNO A PŘÍJMENÍ');return;}
  if(ph.length<4){err('// ZADEJ TELEFON');return;}
  var dc=digits($('rq-dc').value),tk=digits($('rq-ticket').value);
  if($('rq-dc').value.trim()&&dc.length<5){err('// DISCORD ID UCHAZEČE JE NEPLATNÉ');return;}
  if($('rq-ticket').value.trim()&&tk.length<5){err('// DISCORD ID TICKETU JE NEPLATNÉ');return;}
  var rec={id:uid(),name:name,phone:phoneFmt(ph),status:$('rq-status').value==='ok'?'ok':'wait',dc:dc,ticket:tk,by:m.displayName,date:nowStr(),ts:Date.now()};
  try{await mut(function(a){a.push(rec);return a.length>300?a.slice(-300):a;});}
  catch(e){console.error(e);err('// ULOŽENÍ SE NEPOVEDLO');return;}
  var ping=$('rq-ping').checked&&dc?'<@'+dc+'>':'';
  ['rq-name','rq-dc','rq-ticket'].forEach(function(i){$(i).value='';});
  $('rq-phone').value='()';$('rq-status').value='wait';$('rq-ping').checked=false;
  st.style.color='';st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},2000);
  toast(name+' přidán do pořadí ✓','success');
  paint();
  if($('rq-auto').checked)send(false,ping);
}
async function setStatus(id,val){
  var m=getMember();if(!m||!isAdmin())return;
  var info={};
  try{await mut(function(a){var t=a.filter(function(x){return x.id===id;})[0];if(!t){return false;}t.status=val==='ok'?'ok':'wait';info.n=t.name;return a;});}
  catch(e){console.error(e);toast('Uložení se nepovedlo','error');return;}
  if(!info.n)return;
  toast(info.n+': '+stText(val),'success');paint();
  if(autoOn())send(false);
}
function del(id){
  var m=getMember(),x=list().filter(function(y){return y.id===id;})[0];
  if(!m||!isAdmin()||!x)return;
  function go(){
    mut(function(a){return a.filter(function(y){return y.id!==id;});}).then(function(){
      addLog('recruit',m.displayName+' odebral uchazeče z pořadí: '+x.name+'.',{noDiscord:true});
      toast('Odebráno z pořadí','info');paint();
      if(autoOn())send(false);
    }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ ODEBRAT Z POŘADÍ?',text:esc(x.name),ok:'ODEBRAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Odebrat z pořadí?'))go();
}

function previewHtml(){
  var L=list();
  return 'Seznam uchazečů, kteří prošli prvním sítem a čekají na osobní setkání. Konkrétní čas ani místo se zde <b>neřeší</b>, domlouvá se až přímo žádosti.\n\n'+
    '<b>Vzor záznamu:</b>\n<code>Jméno Příjmení - tel. (444) 555-0000 - Čeká / Přijat</code>\n\n<b>Aktuální pořadí:</b>\n'+
    (L.length?L.map(function(x){return esc(lineOf(x).replace(/<#(\d+)>/g,'#ticket-$1').replace(/<@(\d+)>/g,'@$1')).replace(/<br>/g,'');}).join('\n'):'<i>Zatím nikdo v pořadí.</i>');
}
function paint(){
  var m=getMember();if(!m||!isAdmin())return;
  build();
  var el=$('rqList');if(!el)return;
  var L=list();
  var h=L.length?L.map(function(x,i){
    return '<div class="rq-row'+(x.status==='ok'?' ok':'')+'"><span class="w"><b>'+(i+1)+'. '+esc(x.name)+'</b> — tel. '+esc(x.phone)+
      '<small>'+(x.ticket?'🎫 ticket ID '+esc(x.ticket)+' · ':'')+(x.dc?'DC ID '+esc(x.dc)+' · ':'')+esc(x.date)+' · '+esc(x.by||'')+'</small></span>'+
      '<select data-rqs="'+esc(x.id)+'"><option value="wait"'+(x.status!=='ok'?' selected':'')+'>Čeká</option><option value="ok"'+(x.status==='ok'?' selected':'')+'>Přijat</option></select>'+
      '<button type="button" class="btn-micro del" data-rq="del" data-id="'+esc(x.id)+'">✕</button></div>';
  }).join(''):'<div class="empty-s">// Zatím nikdo v pořadí</div>';
  if(el.dataset.h!==h&&!el.contains(document.activeElement)){el.dataset.h=h;el.innerHTML=h;}
  var pv=$('rqPrev'),ph=previewHtml();
  if(pv&&pv.dataset.h!==ph){pv.dataset.h=ph;pv.innerHTML=ph;}
}

if(typeof A_RENDER!=='undefined'){var _o=A_RENDER.nabor;A_RENDER.nabor=function(){if(_o)_o();paint();};}
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='nabor')paint();return r;};
setInterval(function(){
  var t=$('at-nabor');
  if(document.hidden||!getMember()||!t||!t.classList.contains('active'))return;
  try{paint();}catch(e){console.error('recruit',e);}
},1500);
})();

/* ===== NÁBOR: schování původní karty s odkazem a nastavení ===== */
(function(){
'use strict';
if(!document.getElementById('recHideCss')){
  var st=document.createElement('style');st.id='recHideCss';
  st.textContent='#recView,#recRoot{display:none!important}';
  document.head.appendChild(st);
}
})();

/* ===== NÁBOR: pořadí uchazečů + role, které smí psát (nahrazuje předchozí blok) ===== */
(function(){
'use strict';
var K='recruit_q',CFG='recruit_cfg',LS='tsc_recq_auto';
function $(id){return document.getElementById(id);}
function arr(a){return Array.isArray(a)?a:[];}
function list(){return arr(DB.get(K));}
function digits(s){return String(s||'').replace(/\D/g,'');}
function mut(fn){
  if(typeof window.rxCas==='function')return window.rxCas(K,function(a){return fn(a);});
  var a=list(),r=fn(a);if(r!==false)DB.set(K,r);
  return Promise.resolve();
}

if(!SECTIONS.some(function(x){return x.key==='recruit';}))
  SECTIONS.push({key:'recruit',label:'Nábor — pořadí uchazečů (jen vlastní webhook, bez něj se neposílá)'});
LOG_ICONS.recruit='🤝';LOG_LABELS.recruit='NÁBOR';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.recruitq='E';

/* ── oprávnění ── */
function cfg(){var c=DB.get(CFG)||{};return {pos:arr(c.pos),mem:arr(c.mem),by:c.by||'',date:c.date||''};}
function canUse(){
  var m=getMember();if(!m||m.panic)return false;
  if(isAdmin())return true;
  var c=cfg();return c.pos.indexOf(m.position)!==-1||c.mem.indexOf(m.id)!==-1;
}

/* ── styl ── */
if(!$('recQCss')){
  var st=document.createElement('style');st.id='recQCss';
  st.textContent=
   '#recQ{margin:1.1rem 1.2rem 0}'+
   '.rq-row{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;padding:.65rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--acc-dim)}'+
   '.rq-row.ok{border-left-color:var(--green)}'+
   '.rq-row .w{flex:1;min-width:220px;color:var(--textb);font-size:.95rem}'+
   '.rq-row .w small{display:block;color:var(--muted);font-size:.75rem}'+
   '.rq-row select{background:var(--surf);border:1px solid var(--border);color:var(--textb);padding:.35rem;color-scheme:dark}'+
   '.rq-prev{margin:.6rem 0;padding:.7rem .9rem;background:#2b2d31;border-left:4px solid var(--acc);border-radius:6px;color:#dbdee1;font-size:.88rem;line-height:1.5;white-space:pre-wrap;font-family:system-ui,Segoe UI,sans-serif!important}'+
   '.rq-prev b{color:#fff}'+
   '.rq-acc{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.3rem .8rem;margin:.4rem 0}'+
   '@media(max-width:700px){#recQ{margin:.8rem .7rem 0}}';
  document.head.appendChild(st);
}

/* ── záložky: mount v administraci + nová členská záložka ── */
(function inject(){
  var ta=$('at-nabor');
  if(ta&&!$('recMountA')){var ph=ta.querySelector('.ph');if(ph)ph.insertAdjacentHTML('afterend','<div id="recMountA"></div>');}
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(nav&&main&&!$('mt-recruitq')){
    var b=document.createElement('button');b.className='nb hidden';b.id='recNavBtn';b.setAttribute('onclick',"mTab('recruitq',this)");
    b.innerHTML='<span class="ni">🤝</span><span class="nl">NÁBOR</span>';
    var af=nav.querySelector('.nb[onclick*="\'roster\'"]')||nav.querySelector('.nb[onclick*="\'contacts\'"]');
    if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
    main.insertAdjacentHTML('beforeend','<div id="mt-recruitq" class="mt"><div class="ph"><div class="pt">🤝 // NÁBOR — POŘADÍ UCHAZEČŮ</div></div><div id="recMountM"></div></div>');
  }
})();
function paintNav(){
  var b=$('recNavBtn');if(!b||!getMember())return;
  var show=canUse();
  b.classList.toggle('hidden',!show);
  if(!show&&b.classList.contains('active')){var f=document.querySelector('#memberScreen .sb-nav .nb');if(f)f.click();}
}

/* ── Discord zpráva ── */
function stText(s){return s==='ok'?'Přijat':'Čeká';}
function lineOf(x){
  return '• '+x.name+' - tel. '+x.phone+' - '+stText(x.status)+
    (x.ticket?' · 🎫 <#'+x.ticket+'>':'')+(x.dc?' · <@'+x.dc+'>':'');
}
function embedOf(by){
  var L=list(),wait=L.some(function(x){return x.status!=='ok';});
  var fields=[{name:'Vzor záznamu:',value:'`Jméno Příjmení - tel. (444) 555-0000 - Čeká / Přijat`',inline:false}];
  if(!L.length)fields.push({name:'Aktuální pořadí:',value:'*Zatím nikdo v pořadí.*',inline:false});
  else splitText(L.map(lineOf).join('\n'),1000).forEach(function(p,i){
    fields.push({name:i===0?'Aktuální pořadí:':'\u200b',value:p,inline:false});
  });
  return {
    author:{name:'TSC | Nábor'},
    description:'Seznam uchazečů, kteří prošli prvním sítem a čekají na osobní setkání. Konkrétní čas ani místo se zde **neřeší**, domlouvá se až přímo žádosti.',
    color:wait?0xe67e22:0x2ecc71,fields:fields,
    footer:{text:(by?by+' • ':'')+nowStr()},timestamp:new Date().toISOString()
  };
}
/* člen nevidí nastavení webhooků, kontrolu dělá server; kontroluje se jen u admina */
function hookOk(silent){
  if(!isAdmin())return true;
  var s=DB.get('settings')||{},sec=(s.sections||{}).recruit||{};
  if(sec.on===false){if(!silent)toast('Sekce „Nábor“ je v Nastavení vypnutá','error',4500);return false;}
  if(!(sec.url||'').trim()){if(!silent)toast('Nastav webhook sekce „Nábor“ (Nastavení → Discord po sekcích)','error',5000);return false;}
  return true;
}
function send(manual,ping){
  var m=getMember();if(!m)return;
  if(!hookOk(!manual))return;
  addLog('recruit',m.displayName+' odeslal pořadí uchazečů na Discord ('+list().length+').',{private:true,extraPing:ping||'',embed:embedOf(m.displayName)});
  if(manual)toast('Pořadí odesláno na Discord ✓','success');
}
function autoOn(){try{return localStorage.getItem(LS)!=='0';}catch(e){return true;}}

/* ── nastavení práv (jen admin) ── */
function cfgHtml(){
  var c=cfg(),poss=POSITIONS.filter(function(p){return ADMIN_POS.indexOf(p)===-1;});
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden&&!x.adminAccess;})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
  function box(k,v,l){return '<label class="pick-item"><input type="checkbox" data-rqc="'+k+'" data-v="'+esc(v)+'"'+(c[k].indexOf(v)!==-1?' checked':'')+'/><span>'+l+'</span></label>';}
  return '<div class="form-panel" style="margin:0 0 1rem"><div class="fp-title">// KDO SMÍ PSÁT DO POŘADÍ UCHAZEČŮ</div>'+
    '<div class="rx-hint" style="margin:0 0 .5rem">Admini smí vždy. Zaškrtnuté role a lidé uvidí záložku <b>NÁBOR</b> v menu a mohou přidávat, měnit status, mazat a odesílat pořadí na Discord. Změny se ukládají hned.</div>'+
    '<div class="fl" style="margin:.3rem 0">PODLE ROLE (POZICE)</div><div class="rq-acc">'+poss.map(function(p){return box('pos',p,esc(p));}).join('')+'</div>'+
    '<div class="fl" style="margin:.7rem 0 .3rem">KONKRÉTNÍ LIDÉ</div><div class="rq-acc">'+
      (ms.length?ms.map(function(x){return box('mem',x.id,esc(x.displayName)+' <em>('+esc(x.position)+')</em>');}).join(''):'<span class="pick-item off">Žádní členové</span>')+'</div>'+
    (c.by?'<div class="att-hint">// naposledy upravil '+esc(c.by)+', '+esc(c.date)+'</div>':'')+'</div>';
}
function onCfg(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-rqc');if(!k)return;
  var m=getMember();if(!m||!isAdmin()){toast('Oprávnění smí měnit jen admin','error');return;}
  var c=DB.get(CFG)||{},l=arr(c[k]),v=t.getAttribute('data-v'),i=l.indexOf(v);
  if(t.checked&&i===-1)l.push(v);else if(!t.checked&&i!==-1)l.splice(i,1);
  c[k]=l;c.by=m.displayName;c.date=nowStr();
  DB.set(CFG,c);
  addLog('recruit',m.displayName+' upravil, kdo smí psát do pořadí uchazečů.',{noDiscord:true});
  toast('Oprávnění uložena','success');
  paint();
}

/* ── panel (postaví se jednou, přesouvá se do aktivní záložky) ── */
function build(){
  if($('recQ'))return $('recQ');
  var p=document.createElement('div');p.id='recQ';
  p.innerHTML=
   '<div id="rqCfg"></div>'+
   '<div class="form-panel" style="margin:0 0 1rem"><div class="fp-title">// POŘADÍ UCHAZEČŮ (PŘIDAT ZÁZNAM)</div><div class="form-grid">'+
     '<div class="field-group"><label class="fl">JMÉNO A PŘÍJMENÍ *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rq-name" maxlength="60" placeholder="Jméno Příjmení"/></div></div>'+
     '<div class="field-group"><label class="fl">TELEFON *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rq-phone" value="()" inputmode="tel" placeholder="(444) 555-0000"/></div></div>'+
     '<div class="field-group"><label class="fl">STATUS</label><div class="iw"><span class="ip">&gt;_</span><select id="rq-status"><option value="wait">Čeká</option><option value="ok">Přijat</option></select></div></div>'+
     '<div class="field-group"><label class="fl">DISCORD ID UCHAZEČE (nepovinné)</label><div class="iw"><span class="ip">@</span><input type="text" id="rq-dc" placeholder="123456789012345678"/></div></div>'+
     '<div class="field-group fg-full"><label class="fl">DISCORD ID TICKETU (kanálu)</label><div class="iw"><span class="ip">#</span><input type="text" id="rq-ticket" placeholder="ID ticket kanálu (pravý klik na kanál → Kopírovat ID)"/></div></div>'+
   '</div><div class="fp-ftr"><button type="button" class="btn-acc small" id="rqAdd">+ PŘIDAT DO POŘADÍ</button>'+
     '<label class="ping-chk"><input type="checkbox" id="rq-auto"/><span>📤 Po každé změně poslat pořadí na Discord</span></label>'+
     '<label class="ping-chk"><input type="checkbox" id="rq-ping"/><span>🔔 Označit uchazeče (má-li Discord ID)</span></label>'+
     '<span id="rqSt" class="smsg"></span></div></div>'+
   '<div class="sh" style="margin-top:0">// AKTUÁLNÍ POŘADÍ</div><div id="rqList"></div>'+
   '<div class="fp-ftr" style="margin:.8rem 0"><button type="button" class="btn-ghost small" id="rqSend">📤 ODESLAT POŘADÍ NA DISCORD</button></div>'+
   '<div class="fl" style="margin:.4rem 0">NÁHLED ZPRÁVY</div><div id="rqPrev" class="rq-prev"></div>';
  document.body.appendChild(p);
  if(typeof phoneMask==='function')phoneMask($('rq-phone'));
  $('rq-auto').checked=autoOn();
  $('rq-auto').onchange=function(){try{localStorage.setItem(LS,this.checked?'1':'0');}catch(e){}};
  $('rqAdd').onclick=add;
  $('rqSend').onclick=function(){if(!canUse())return;send(true);};
  p.addEventListener('click',function(e){
    var b=e.target.closest('[data-rq]');if(!b)return;
    if(b.getAttribute('data-rq')==='del')del(b.getAttribute('data-id'));
  });
  p.addEventListener('change',function(e){
    if(e.target.getAttribute&&e.target.getAttribute('data-rqc')){onCfg(e);return;}
    var s=e.target.closest('select[data-rqs]');if(s)setStatus(s.getAttribute('data-rqs'),s.value);
  });
  return p;
}

/* ── akce ── */
async function add(){
  var m=getMember(),st=$('rqSt');
  if(!m||!canUse()){toast('Na zápis do pořadí nemáš oprávnění','error');return;}
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var name=$('rq-name').value.trim().replace(/\s+/g,' '),ph=digits($('rq-phone').value);
  if(!name){err('// ZADEJ JMÉNO A PŘÍJMENÍ');return;}
  if(ph.length<4){err('// ZADEJ TELEFON');return;}
  var dc=digits($('rq-dc').value),tk=digits($('rq-ticket').value);
  if($('rq-dc').value.trim()&&dc.length<5){err('// DISCORD ID UCHAZEČE JE NEPLATNÉ');return;}
  if($('rq-ticket').value.trim()&&tk.length<5){err('// DISCORD ID TICKETU JE NEPLATNÉ');return;}
  var rec={id:uid(),name:name,phone:phoneFmt(ph),status:$('rq-status').value==='ok'?'ok':'wait',dc:dc,ticket:tk,by:m.displayName,date:nowStr(),ts:Date.now()};
  try{await mut(function(a){a.push(rec);return a.length>300?a.slice(-300):a;});}
  catch(e){console.error(e);err('// ULOŽENÍ SE NEPOVEDLO');return;}
  var ping=$('rq-ping').checked&&dc?'<@'+dc+'>':'';
  ['rq-name','rq-dc','rq-ticket'].forEach(function(i){$(i).value='';});
  $('rq-phone').value='()';$('rq-status').value='wait';$('rq-ping').checked=false;
  st.style.color='';st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},2000);
  toast(name+' přidán do pořadí ✓','success');
  paint();
  if($('rq-auto').checked)send(false,ping);
}
async function setStatus(id,val){
  var m=getMember();if(!m||!canUse())return;
  var info={};
  try{await mut(function(a){var t=a.filter(function(x){return x.id===id;})[0];if(!t)return false;t.status=val==='ok'?'ok':'wait';info.n=t.name;return a;});}
  catch(e){console.error(e);toast('Uložení se nepovedlo','error');return;}
  if(!info.n)return;
  toast(info.n+': '+stText(val),'success');paint();
  if(autoOn())send(false);
}
function del(id){
  var m=getMember(),x=list().filter(function(y){return y.id===id;})[0];
  if(!m||!canUse()||!x)return;
  function go(){
    mut(function(a){return a.filter(function(y){return y.id!==id;});}).then(function(){
      addLog('recruit',m.displayName+' odebral uchazeče z pořadí: '+x.name+'.',{noDiscord:true});
      toast('Odebráno z pořadí','info');paint();
      if(autoOn())send(false);
    }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ ODEBRAT Z POŘADÍ?',text:esc(x.name),ok:'ODEBRAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Odebrat z pořadí?'))go();
}

/* ── vykreslení ── */
function previewHtml(){
  var L=list();
  return 'Seznam uchazečů, kteří prošli prvním sítem a čekají na osobní setkání. Konkrétní čas ani místo se zde <b>neřeší</b>, domlouvá se až přímo žádosti.\n\n'+
    '<b>Vzor záznamu:</b>\n<code>Jméno Příjmení - tel. (444) 555-0000 - Čeká / Přijat</code>\n\n<b>Aktuální pořadí:</b>\n'+
    (L.length?L.map(function(x){return esc(lineOf(x).replace(/<#(\d+)>/g,'#ticket-$1').replace(/<@(\d+)>/g,'@$1')).replace(/<br>/g,'');}).join('\n'):'<i>Zatím nikdo v pořadí.</i>');
}
function paint(){
  paintNav();
  var m=getMember();if(!m)return;
  var A=$('at-nabor'),M=$('mt-recruitq');
  var target=(A&&A.classList.contains('active'))?$('recMountA'):(M&&M.classList.contains('active'))?$('recMountM'):null;
  if(!target)return;
  if(!canUse()){
    target.innerHTML='<div class="radio-info" style="margin:1.2rem">Do pořadí uchazečů nemáš přístup. Požádej vedení.</div>';
    return;
  }
  var p=build();
  if(p.parentNode!==target){target.innerHTML='';target.appendChild(p);}
  var c=$('rqCfg');
  if(isAdmin()){
    if(!c.contains(document.activeElement)){var ch=cfgHtml();if(c.dataset.h!==ch){c.dataset.h=ch;c.innerHTML=ch;}}
  }else if(c.innerHTML){c.innerHTML='';c.dataset.h='';}
  var el=$('rqList'),L=list();
  var h=L.length?L.map(function(x,i){
    return '<div class="rq-row'+(x.status==='ok'?' ok':'')+'"><span class="w"><b>'+(i+1)+'. '+esc(x.name)+'</b> — tel. '+esc(x.phone)+
      '<small>'+(x.ticket?'🎫 ticket ID '+esc(x.ticket)+' · ':'')+(x.dc?'DC ID '+esc(x.dc)+' · ':'')+esc(x.date)+' · '+esc(x.by||'')+'</small></span>'+
      '<select data-rqs="'+esc(x.id)+'"><option value="wait"'+(x.status!=='ok'?' selected':'')+'>Čeká</option><option value="ok"'+(x.status==='ok'?' selected':'')+'>Přijat</option></select>'+
      '<button type="button" class="btn-micro del" data-rq="del" data-id="'+esc(x.id)+'">✕</button></div>';
  }).join(''):'<div class="empty-s">// Zatím nikdo v pořadí</div>';
  if(el.dataset.h!==h&&!el.contains(document.activeElement)){el.dataset.h=h;el.innerHTML=h;}
  var pv=$('rqPrev'),ph=previewHtml();
  if(pv&&pv.dataset.h!==ph){pv.dataset.h=ph;pv.innerHTML=ph;}
}

if(typeof M_RENDER!=='undefined')M_RENDER.recruitq=paint;
if(typeof A_RENDER!=='undefined'){var _o=A_RENDER.nabor;A_RENDER.nabor=function(){if(_o)_o();paint();};}
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='recruitq')paint();return r;};
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='nabor')paint();return r;};
setInterval(function(){
  if(document.hidden||!getMember())return;
  try{paint();}catch(e){console.error('recruit',e);}
},1500);
})();

/* ===== NÁBOR 2.0: pořadí, stavy, poznámky, archiv, jedna upravovaná zpráva na Discordu ===== */
(function(){
'use strict';
var K='recruit_q',CFG='recruit_cfg',MSG='recruit_msg',LS='tsc_recq_auto';
function $(id){return document.getElementById(id);}
function arr(a){return Array.isArray(a)?a:[];}
function list(){return arr(DB.get(K));}
function digits(s){return String(s||'').replace(/\D/g,'');}
function mut(fn){
  if(typeof window.rxCas==='function')return window.rxCas(K,function(a){return fn(a);});
  var a=list(),r=fn(a);if(r!==false)DB.set(K,r);
  return Promise.resolve();
}
function upd(id,fn){
  var info={};
  return mut(function(a){var t=a.filter(function(x){return x.id===id;})[0];if(!t)return false;fn(t);info.t=JSON.parse(JSON.stringify(t));return a;}).then(function(){return info.t||null;});
}

if(!SECTIONS.some(function(x){return x.key==='recruit';}))
  SECTIONS.push({key:'recruit',label:'Nábor — pořadí uchazečů (jen vlastní webhook, bez něj se neposílá)'});
LOG_ICONS.recruit='🤝';LOG_LABELS.recruit='NÁBOR';
if(typeof MENU_GROUPS!=='undefined')MENU_GROUPS.recruitq='E';

/* stavy: [text, ukázat na Discordu?] */
var ST={
  wait:['Čeká',true],
  meet:['Čeká na setkání',true],
  done:['Setkání proběhlo',true],
  ok:['Přijat',true],
  no:['Zamítnut',false],
  ghost:['Nedostavil se',false]
};
var ST_ORD=['wait','meet','done','ok','no','ghost'];
function stOf(x){return ST[x.status]?x.status:'wait';}

/* ── oprávnění ── */
function cfg(){var c=DB.get(CFG)||{};return {pos:arr(c.pos),mem:arr(c.mem),by:c.by||'',date:c.date||''};}
function canUse(){
  var m=getMember();if(!m||m.panic)return false;
  if(isAdmin())return true;
  var c=cfg();return c.pos.indexOf(m.position)!==-1||c.mem.indexOf(m.id)!==-1;
}

/* ── styl ── */
if(!$('recQCss')){
  var st=document.createElement('style');st.id='recQCss';
  st.textContent=
   '#recQ{margin:1.1rem 1.2rem 0}'+
   '.rq-row{display:flex;align-items:flex-start;gap:.6rem;flex-wrap:wrap;padding:.65rem .9rem;margin-bottom:1px;background:var(--card);border-left:3px solid var(--acc-dim)}'+
   '.rq-row.s-ok{border-left-color:var(--green)}.rq-row.s-meet,.rq-row.s-done{border-left-color:#4a90d9}'+
   '.rq-row.s-no,.rq-row.s-ghost{border-left-color:var(--red-dim);opacity:.8}'+
   '.rq-row .w{flex:1;min-width:240px;color:var(--textb);font-size:.95rem}'+
   '.rq-row .w small{display:block;color:var(--muted);font-size:.75rem;margin-top:.1rem}'+
   '.rq-row .w .late{color:var(--red);font-weight:700}'+
   '.rq-ed{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.4rem}'+
   '.rq-ed input{background:transparent;border:0;border-bottom:1px solid var(--brite);color:var(--textb);font-size:.85rem;padding:.3rem .2rem;outline:0;color-scheme:dark}'+
   '.rq-ed input:focus{border-bottom-color:var(--acc)}'+
   '.rq-ed input[type=text]{flex:1;min-width:150px}'+
   '.rq-ctl{display:flex;gap:.3rem;align-items:center;flex-wrap:wrap}'+
   '.rq-row select{background:var(--surf);border:1px solid var(--border);color:var(--textb);padding:.35rem;color-scheme:dark}'+
   '.rq-prev{margin:.6rem 0;padding:.7rem .9rem;background:#2b2d31;border-left:4px solid var(--acc);border-radius:6px;color:#dbdee1;font-size:.88rem;line-height:1.5;white-space:pre-wrap;font-family:system-ui,Segoe UI,sans-serif!important}'+
   '.rq-prev b{color:#fff}'+
   '.rq-acc{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.3rem .8rem;margin:.4rem 0}'+
   '.rq-arch summary{cursor:pointer;font-size:.72rem;font-weight:600;letter-spacing:.16em;color:var(--acc);padding:.5rem 0}'+
   '@media(max-width:700px){#recQ{margin:.8rem .7rem 0}}';
  document.head.appendChild(st);
}

/* ── záložky: mount v administraci + členská záložka ── */
(function inject(){
  var ta=$('at-nabor');
  if(ta&&!$('recMountA')){var ph=ta.querySelector('.ph');if(ph)ph.insertAdjacentHTML('afterend','<div id="recMountA"></div>');}
  var nav=document.querySelector('#memberScreen .sb-nav'),main=document.querySelector('#memberScreen .main');
  if(nav&&main&&!$('mt-recruitq')){
    var b=document.createElement('button');b.className='nb hidden';b.id='recNavBtn';b.setAttribute('onclick',"mTab('recruitq',this)");
    b.innerHTML='<span class="ni">🤝</span><span class="nl">NÁBOR</span>';
    var af=nav.querySelector('.nb[onclick*="\'roster\'"]')||nav.querySelector('.nb[onclick*="\'contacts\'"]');
    if(af)af.insertAdjacentElement('afterend',b);else nav.appendChild(b);
    main.insertAdjacentHTML('beforeend','<div id="mt-recruitq" class="mt"><div class="ph"><div class="pt">🤝 // NÁBOR — POŘADÍ UCHAZEČŮ</div></div><div id="recMountM"></div></div>');
  }
})();
function paintNav(){
  var b=$('recNavBtn');if(!b||!getMember())return;
  var show=canUse();
  b.classList.toggle('hidden',!show);
  if(!show&&b.classList.contains('active')){var f=document.querySelector('#memberScreen .sb-nav .nb');if(f)f.click();}
}

/* ── pořadí: čekající nahoře, přijatí dole, archiv mimo ── */
function rank(x){return stOf(x)==='ok'?1:0;}
function active(){
  return list().map(function(x,i){return {x:x,i:i};}).filter(function(o){return !o.x.arch;})
    .sort(function(a,b){return rank(a.x)-rank(b.x)||a.i-b.i;}).map(function(o){return o.x;});
}
function archived(){return list().filter(function(x){return x.arch;}).sort(function(a,b){return (b.archTs||0)-(a.archTs||0);});}
function onDiscord(){return active().filter(function(x){return ST[stOf(x)][1];});}

/* ── Discord zpráva ── */
function lineOf(x){
  return '• '+x.name+' - tel. '+x.phone+' - '+ST[stOf(x)][0]+
    (x.ticket?' · 🎫 <#'+x.ticket+'>':'')+(x.dc?' · <@'+x.dc+'>':'');
}
function embedOf(by){
  var L=onDiscord(),wait=L.some(function(x){return stOf(x)!=='ok';});
  var fields=[{name:'Vzor záznamu:',value:'`Jméno Příjmení - tel. (444) 555-0000 - Čeká / Přijat`',inline:false}];
  if(!L.length)fields.push({name:'Aktuální pořadí:',value:'*Zatím nikdo v pořadí.*',inline:false});
  else splitText(L.map(lineOf).join('\n'),1000).forEach(function(p,i){
    fields.push({name:i===0?'Aktuální pořadí:':'\u200b',value:p,inline:false});
  });
  return {
    author:{name:'TSC | Nábor'},
    description:'Seznam uchazečů, kteří prošli prvním sítem a čekají na osobní setkání. Konkrétní čas ani místo se zde **neřeší**, domlouvá se až přímo žádosti.',
    color:wait?0xe67e22:0x2ecc71,fields:fields,
    footer:{text:(by?by+' • ':'')+nowStr()},timestamp:new Date().toISOString()
  };
}
function autoOn(){try{return localStorage.getItem(LS)!=='0';}catch(e){return true;}}

/* přímé volání /api/discord, aby šlo číst ID zprávy a upravovat ji */
async function push(opts,msg){
  if(typeof tscToken==='undefined'||!tscToken)return {};
  try{
    var r=await fetch('/api/discord',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tscToken},
      body:JSON.stringify({type:'recruit',msg:msg||'',time:nowStr(),opts:opts})});
    return await r.json();
  }catch(e){console.error(e);return {};}
}
var sending=false,again=false;
async function send(manual,fresh){
  var m=getMember();if(!m)return;
  if(sending){again=true;return;}
  sending=true;
  try{
    var mid=fresh?'':((DB.get(MSG)||{}).id||'');
    var j=await push({embed:embedOf(m.displayName),private:true,noPing:true,editId:mid});
    if(j.ok&&j.id){
      if(j.id!==mid)DB.set(MSG,{id:j.id,at:nowStr(),by:m.displayName});
      addLog('recruit',m.displayName+(j.edited?' upravil':' odeslal')+' pořadí uchazečů na Discordu ('+onDiscord().length+').',{noDiscord:true});
      if(manual)toast(j.edited?'Zpráva na Discordu upravena ✓':'Zpráva odeslána na Discord ✓','success');
    }else if(j.skipped==='nohook'){
      if(manual)toast('Nastav webhook sekce „Nábor“ (Nastavení → Discord po sekcích)','error',5000);
    }else if(j.skipped==='off'){
      if(manual)toast('Sekce „Nábor“ je v Nastavení vypnutá','error',4500);
    }else if(manual)toast('Odeslání na Discord se nepovedlo','error',4500);
  }finally{sending=false;}
  if(again){again=false;send(false);}
}
function afterChange(){paint();if(autoOn())send(false);}

/* ── nastavení práv (jen admin) ── */
function cfgHtml(){
  var c=cfg(),poss=POSITIONS.filter(function(p){return ADMIN_POS.indexOf(p)===-1;});
  var ms=(DB.get('members')||[]).filter(function(x){return !x.hidden&&!x.adminAccess;})
    .sort(function(a,b){return String(a.displayName).localeCompare(String(b.displayName),'cs');});
  function box(k,v,l){return '<label class="pick-item"><input type="checkbox" data-rqc="'+k+'" data-v="'+esc(v)+'"'+(c[k].indexOf(v)!==-1?' checked':'')+'/><span>'+l+'</span></label>';}
  return '<div class="form-panel" style="margin:0 0 1rem"><div class="fp-title">// KDO SMÍ PSÁT DO POŘADÍ UCHAZEČŮ</div>'+
    '<div class="rx-hint" style="margin:0 0 .5rem">Admini smí vždy. Zaškrtnuté role a lidé uvidí záložku <b>NÁBOR</b> v menu. Změny se ukládají hned.</div>'+
    '<div class="fl" style="margin:.3rem 0">PODLE ROLE (POZICE)</div><div class="rq-acc">'+poss.map(function(p){return box('pos',p,esc(p));}).join('')+'</div>'+
    '<div class="fl" style="margin:.7rem 0 .3rem">KONKRÉTNÍ LIDÉ</div><div class="rq-acc">'+
      (ms.length?ms.map(function(x){return box('mem',x.id,esc(x.displayName)+' <em>('+esc(x.position)+')</em>');}).join(''):'<span class="pick-item off">Žádní členové</span>')+'</div>'+
    (c.by?'<div class="att-hint">// naposledy upravil '+esc(c.by)+', '+esc(c.date)+'</div>':'')+'</div>';
}
function onCfg(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-rqc');if(!k)return;
  var m=getMember();if(!m||!isAdmin()){toast('Oprávnění smí měnit jen admin','error');return;}
  var c=DB.get(CFG)||{},l=arr(c[k]),v=t.getAttribute('data-v'),i=l.indexOf(v);
  if(t.checked&&i===-1)l.push(v);else if(!t.checked&&i!==-1)l.splice(i,1);
  c[k]=l;c.by=m.displayName;c.date=nowStr();
  DB.set(CFG,c);
  addLog('recruit',m.displayName+' upravil, kdo smí psát do pořadí uchazečů.',{noDiscord:true});
  toast('Oprávnění uložena','success');paint();
}

/* ── panel ── */
function build(){
  if($('recQ'))return $('recQ');
  var p=document.createElement('div');p.id='recQ';
  p.innerHTML=
   '<div id="rqCfg"></div>'+
   '<div class="form-panel" style="margin:0 0 1rem"><div class="fp-title">// PŘIDAT UCHAZEČE</div><div class="form-grid">'+
     '<div class="field-group"><label class="fl">JMÉNO A PŘÍJMENÍ *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rq-name" maxlength="60" placeholder="Jméno Příjmení"/></div></div>'+
     '<div class="field-group"><label class="fl">TELEFON *</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rq-phone" value="()" inputmode="tel" placeholder="(444) 555-0000"/></div></div>'+
     '<div class="field-group"><label class="fl">STATUS</label><div class="iw"><span class="ip">&gt;_</span><select id="rq-status">'+ST_ORD.map(function(k){return '<option value="'+k+'">'+ST[k][0]+'</option>';}).join('')+'</select></div></div>'+
     '<div class="field-group"><label class="fl">DISCORD ID UCHAZEČE (nepovinné)</label><div class="iw"><span class="ip">@</span><input type="text" id="rq-dc" placeholder="123456789012345678"/></div></div>'+
     '<div class="field-group fg-full"><label class="fl">DISCORD ID TICKETU (kanálu)</label><div class="iw"><span class="ip">#</span><input type="text" id="rq-ticket" placeholder="ID ticket kanálu (pravý klik na kanál → Kopírovat ID)"/></div></div>'+
     '<div class="field-group fg-full"><label class="fl">POZNÁMKA (jen pro vedení, na Discord se neposílá)</label><div class="iw"><span class="ip">&gt;_</span><input type="text" id="rq-note" maxlength="200" placeholder="Volitelné…"/></div></div>'+
   '</div><div class="fp-ftr"><button type="button" class="btn-acc small" id="rqAdd">+ PŘIDAT DO POŘADÍ</button>'+
     '<label class="ping-chk"><input type="checkbox" id="rq-auto"/><span>📤 Po každé změně upravit zprávu na Discordu</span></label>'+
     '<label class="ping-chk"><input type="checkbox" id="rq-ping"/><span>🔔 Označit uchazeče (má-li Discord ID)</span></label>'+
     '<span id="rqSt" class="smsg"></span></div></div>'+
   '<div class="sh" style="margin-top:0">// AKTUÁLNÍ POŘADÍ</div><div id="rqList"></div>'+
   '<div class="fp-ftr" style="margin:.8rem 0"><button type="button" class="btn-ghost small" id="rqSend">📤 AKTUALIZOVAT ZPRÁVU NA DISCORDU</button>'+
     '<button type="button" class="btn-ghost small" id="rqFresh" title="Pošle novou zprávu a od teď bude upravovat tu">📌 POSLAT JAKO NOVOU ZPRÁVU</button></div>'+
   '<details class="rq-arch" id="rqArchBox"><summary>📦 ARCHIV (<span id="rqArchN">0</span>)</summary><div id="rqArch"></div></details>'+
   '<div class="fl" style="margin:.8rem 0 .4rem">NÁHLED ZPRÁVY</div><div id="rqPrev" class="rq-prev"></div>';
  document.body.appendChild(p);
  if(typeof phoneMask==='function')phoneMask($('rq-phone'));
  $('rq-auto').checked=autoOn();
  $('rq-auto').onchange=function(){try{localStorage.setItem(LS,this.checked?'1':'0');}catch(e){}};
  $('rqAdd').onclick=add;
  $('rqSend').onclick=function(){if(canUse())send(true,false);};
  $('rqFresh').onclick=function(){if(canUse())send(true,true);};
  p.addEventListener('click',function(e){
    var b=e.target.closest('[data-rq]');if(!b)return;
    var a=b.getAttribute('data-rq'),id=b.getAttribute('data-id');
    if(a==='del')del(id);
    else if(a==='up')move(id,-1);
    else if(a==='dn')move(id,1);
    else if(a==='arch')toArchive(id,true);
    else if(a==='rest')toArchive(id,false);
    else if(a==='cp'&&typeof ctCopy==='function')ctCopy(b.getAttribute('data-ph'));
  });
  p.addEventListener('change',function(e){
    var t=e.target;
    if(t.getAttribute&&t.getAttribute('data-rqc')){onCfg(e);return;}
    var s=t.getAttribute&&t.getAttribute('data-rqs');if(s){setStatus(s,t.value);return;}
    var n=t.getAttribute&&t.getAttribute('data-rqn');if(n){setField(n,'note',t.value.trim().slice(0,200));return;}
    var d=t.getAttribute&&t.getAttribute('data-rqd');if(d)setField(d,'contact',t.value);
  });
  return p;
}

/* ── akce ── */
async function add(){
  var m=getMember(),st=$('rqSt');
  if(!m||!canUse()){toast('Na zápis do pořadí nemáš oprávnění','error');return;}
  function err(t){st.style.color='var(--red)';st.textContent=t;}
  var name=$('rq-name').value.trim().replace(/\s+/g,' '),ph=digits($('rq-phone').value);
  if(!name){err('// ZADEJ JMÉNO A PŘÍJMENÍ');return;}
  if(ph.length<4){err('// ZADEJ TELEFON');return;}
  var dc=digits($('rq-dc').value),tk=digits($('rq-ticket').value);
  if($('rq-dc').value.trim()&&dc.length<5){err('// DISCORD ID UCHAZEČE JE NEPLATNÉ');return;}
  if($('rq-ticket').value.trim()&&tk.length<5){err('// DISCORD ID TICKETU JE NEPLATNÉ');return;}
  var stv=$('rq-status').value;if(!ST[stv])stv='wait';
  var rec={id:uid(),name:name,phone:phoneFmt(ph),status:stv,dc:dc,ticket:tk,note:$('rq-note').value.trim().slice(0,200),
    contact:'',by:m.displayName,date:nowStr(),ts:Date.now()};
  var dup='';
  try{
    await mut(function(a){
      var d=a.filter(function(x){return !x.arch&&(digits(x.phone)===ph||(dc&&x.dc===dc));})[0];
      if(d){dup=d.name;return false;}
      a.push(rec);return a.length>400?a.slice(-400):a;
    });
  }catch(e){console.error(e);err('// ULOŽENÍ SE NEPOVEDLO');return;}
  if(dup){err('// UŽ JE V POŘADÍ: '+dup+' (stejný telefon / Discord ID)');return;}
  var ping=$('rq-ping').checked&&dc?'<@'+dc+'>':'';
  ['rq-name','rq-dc','rq-ticket','rq-note'].forEach(function(i){$(i).value='';});
  $('rq-phone').value='()';$('rq-status').value='wait';$('rq-ping').checked=false;
  st.style.color='';st.textContent='// PŘIDÁNO';setTimeout(function(){st.textContent='';},2000);
  toast(name+' přidán do pořadí ✓','success');
  afterChange();
  /* úprava zprávy nikoho neoznačí, proto samostatná krátká zpráva s pingem */
  if(ping)push({private:true,noPing:true,extraPing:ping},'🤝 '+name+' byl přidán do pořadí uchazečů.');
}
async function setStatus(id,val){
  var m=getMember();if(!m||!canUse())return;
  if(!ST[val])val='wait';
  var t;
  try{t=await upd(id,function(x){x.status=val;x.statusAt=nowStr();});}
  catch(e){console.error(e);toast('Uložení se nepovedlo','error');return;}
  if(!t)return;
  addLog('recruit',m.displayName+' změnil status uchazeče '+t.name+' na „'+ST[val][0]+'“.',{noDiscord:true});
  toast(t.name+': '+ST[val][0],'success');afterChange();
}
async function setField(id,k,v){
  if(!canUse())return;
  try{await upd(id,function(x){x[k]=v;if(k==='contact'||k==='note')x.touched=nowStr();});}
  catch(e){console.error(e);toast('Uložení se nepovedlo','error');return;}
  paint();                       /* poznámka a kontakt se na Discord neposílají */
}
async function move(id,dir){
  if(!canUse())return;
  var A=active(),i=A.map(function(x){return x.id;}).indexOf(id),n=A[i+dir];
  if(i<0||!n||rank(n)!==rank(A[i]))return;
  try{
    await mut(function(a){
      var p=-1,q=-1;a.forEach(function(x,k){if(x.id===id)p=k;if(x.id===n.id)q=k;});
      if(p<0||q<0)return false;
      var t=a[p];a[p]=a[q];a[q]=t;return a;
    });
  }catch(e){console.error(e);toast('Přesun se nepovedl','error');return;}
  afterChange();
}
async function toArchive(id,on){
  var m=getMember();if(!m||!canUse())return;
  var t;
  try{t=await upd(id,function(x){if(on){x.arch=true;x.archTs=Date.now();x.archAt=nowStr();x.archBy=m.displayName;}else{delete x.arch;delete x.archTs;delete x.archAt;delete x.archBy;}});}
  catch(e){console.error(e);toast('Uložení se nepovedlo','error');return;}
  if(!t)return;
  addLog('recruit',m.displayName+(on?' archivoval':' vrátil z archivu')+' uchazeče '+t.name+'.',{noDiscord:true});
  toast(on?'Přesunuto do archivu 📦':'Vráceno do pořadí ↩','info');afterChange();
}
function del(id){
  var m=getMember(),x=list().filter(function(y){return y.id===id;})[0];
  if(!m||!canUse()||!x)return;
  function go(){
    mut(function(a){return a.filter(function(y){return y.id!==id;});}).then(function(){
      addLog('recruit',m.displayName+' trvale smazal uchazeče '+x.name+' z archivu.',{noDiscord:true});
      toast('Smazáno nadobro','info');paint();
    }).catch(function(e){console.error(e);toast('Smazání se nepovedlo','error');});
  }
  if(typeof window.tscDialog==='function')window.tscDialog({title:'⚠ SMAZAT NADOBRO?',text:esc(x.name)+'<div class="tsc-sub">Záznam zmizí i z archivu a nejde vrátit.</div>',ok:'SMAZAT',danger:true,cancel:'ZRUŠIT'},go);
  else if(window.confirm('Smazat nadobro?'))go();
}

/* ── vykreslení ── */
function previewHtml(){
  var L=onDiscord();
  return 'Seznam uchazečů, kteří prošli prvním sítem a čekají na osobní setkání. Konkrétní čas ani místo se zde <b>neřeší</b>, domlouvá se až přímo žádosti.\n\n'+
    '<b>Vzor záznamu:</b>\n<code>Jméno Příjmení - tel. (444) 555-0000 - Čeká / Přijat</code>\n\n<b>Aktuální pořadí:</b>\n'+
    (L.length?L.map(function(x){return esc(lineOf(x).replace(/<#(\d+)>/g,'#ticket-$1').replace(/<@(\d+)>/g,'@$1')).replace(/<br>/g,'');}).join('\n'):'<i>Zatím nikdo v pořadí.</i>');
}
function rowHtml(x,n,A){
  var s=stOf(x),days=Math.floor((Date.now()-(x.ts||Date.now()))/864e5);
  var late=(s!=='ok'&&s!=='no'&&s!=='ghost'&&days>=7)?' <span class="late">čeká '+days+' dní</span>':'';
  var i=A.indexOf(x),up=A[i-1]&&rank(A[i-1])===rank(x),dn=A[i+1]&&rank(A[i+1])===rank(x);
  return '<div class="rq-row s-'+s+'"><span class="w"><b>'+n+'. '+esc(x.name)+'</b> — tel. '+esc(x.phone)+late+
    '<small>'+(x.ticket?'🎫 ticket ID '+esc(x.ticket)+' · ':'')+(x.dc?'DC ID '+esc(x.dc)+' · ':'')+esc(x.date)+' · '+esc(x.by||'')+(x.statusAt?' · stav změněn '+esc(x.statusAt):'')+'</small>'+
    '<span class="rq-ed"><input type="text" data-rqn="'+esc(x.id)+'" value="'+esc(x.note||'')+'" maxlength="200" placeholder="Poznámka…"/>'+
    '<input type="date" data-rqd="'+esc(x.id)+'" value="'+esc(x.contact||'')+'" title="Poslední kontakt"/></span></span>'+
    '<span class="rq-ctl"><select data-rqs="'+esc(x.id)+'">'+ST_ORD.map(function(k){return '<option value="'+k+'"'+(s===k?' selected':'')+'>'+ST[k][0]+'</option>';}).join('')+'</select>'+
    '<button type="button" class="btn-micro" data-rq="up" data-id="'+esc(x.id)+'"'+(up?'':' disabled')+' title="Posunout výš">▲</button>'+
    '<button type="button" class="btn-micro" data-rq="dn" data-id="'+esc(x.id)+'"'+(dn?'':' disabled')+' title="Posunout níž">▼</button>'+
    '<button type="button" class="btn-micro" data-rq="cp" data-ph="'+esc(x.phone)+'" title="Kopírovat číslo">📋</button>'+
    '<button type="button" class="btn-micro" data-rq="arch" data-id="'+esc(x.id)+'" title="Do archivu">📦</button></span></div>';
}
function paint(){
  paintNav();
  var m=getMember();if(!m)return;
  var Ael=$('at-nabor'),Mel=$('mt-recruitq');
  var target=(Ael&&Ael.classList.contains('active'))?$('recMountA'):(Mel&&Mel.classList.contains('active'))?$('recMountM'):null;
  if(!target)return;
  if(!canUse()){
    target.innerHTML='<div class="radio-info" style="margin:1.2rem">Do pořadí uchazečů nemáš přístup. Požádej vedení.</div>';
    return;
  }
  var p=build();
  if(p.parentNode!==target){target.innerHTML='';target.appendChild(p);}
  var c=$('rqCfg');
  if(isAdmin()){
    if(!c.contains(document.activeElement)){var ch=cfgHtml();if(c.dataset.h!==ch){c.dataset.h=ch;c.innerHTML=ch;}}
  }else if(c.innerHTML){c.innerHTML='';c.dataset.h='';}
  var el=$('rqList'),A=active();
  var h=A.length?A.map(function(x,i){return rowHtml(x,i+1,A);}).join(''):'<div class="empty-s">// Zatím nikdo v pořadí</div>';
  if(el.dataset.h!==h&&!el.contains(document.activeElement)){el.dataset.h=h;el.innerHTML=h;}
  var R=archived();$('rqArchN').textContent=R.length;
  var ar=$('rqArch'),ah=R.length?R.slice(0,60).map(function(x){
    return '<div class="rq-row s-'+stOf(x)+'"><span class="w"><b>'+esc(x.name)+'</b> — tel. '+esc(x.phone)+' · '+esc(ST[stOf(x)][0])+
      '<small>archivoval '+esc(x.archBy||'?')+', '+esc(x.archAt||'')+(x.note?' · '+esc(x.note):'')+'</small></span>'+
      '<span class="rq-ctl"><button type="button" class="btn-micro" data-rq="rest" data-id="'+esc(x.id)+'">↩ VRÁTIT</button>'+
      '<button type="button" class="btn-micro del" data-rq="del" data-id="'+esc(x.id)+'" title="Smazat nadobro">✕</button></span></div>';
  }).join(''):'<div class="empty-s">// Archiv je prázdný</div>';
  if(ar.dataset.h!==ah){ar.dataset.h=ah;ar.innerHTML=ah;}
  var pv=$('rqPrev'),ph=previewHtml();
  if(pv&&pv.dataset.h!==ph){pv.dataset.h=ph;pv.innerHTML=ph;}
}

if(typeof M_RENDER!=='undefined')M_RENDER.recruitq=paint;
if(typeof A_RENDER!=='undefined'){var _o=A_RENDER.nabor;A_RENDER.nabor=function(){if(_o)_o();paint();};}
var _mt=window.mTab;
window.mTab=function(tab){var r=_mt.apply(this,arguments);if(tab==='recruitq')paint();return r;};
var _at=window.aTab;
window.aTab=function(tab){var r=_at.apply(this,arguments);if(tab==='nabor')paint();return r;};
setInterval(function(){
  if(document.hidden||!getMember())return;
  try{paint();}catch(e){console.error('recruit',e);}
},1500);
})();