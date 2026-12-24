const $=id=>document.getElementById(id),cap=$('cap');let art=null,vid=$('vid');
// ArtPlayer (MIT) premium player — same native video element flow: captions/timeline/export vid par hi chalte hain
try{if(window.Artplayer){art=new Artplayer({container:'#art',url:'',theme:'#ff8a00',lang:'en',volume:1,muted:false,autoplay:false,pip:true,screenshot:false,setting:true,playbackRate:false,aspectRatio:false,fullscreen:false,fullscreenWeb:false,miniProgressBar:true,mutex:true,backdrop:true,playsinline:true,airplay:false,hotkey:false,fastForward:true,autoOrientation:true});vid.remove();vid=art.video;vid.id='vid';$('player').classList.add('art-on')}}catch(e){art=null}
// Caption/effect defaults — alag sections nahi, sab timeline toolbar se add hota hai
const cfg={size:30,pos:14,x:0,col:'#ffffff',hl:'#facc15',fx:'auto',wps:3,zoom:'auto',trans:'fade',sfx:'pop',voice:0};
try{['zoom','trans','sfx'].forEach(k=>{let v=localStorage.getItem('cap_'+k);if(v)cfg[k]=v});let px=+localStorage.getItem('cap_posx'),py=+localStorage.getItem('cap_posy');if(isFinite(px))cfg.x=Math.max(-35,Math.min(35,px));if(isFinite(py)&&py)cfg.pos=Math.max(2,Math.min(85,py))}catch{}let cues=[],words=[],file,audioBlob,manual=[],selClip=null,tlZoom=1,aiBeats=null,sceneBeats=[],sceneScan=null;
const shortErr=e=>{let m=String(e&&e.message||e||'');
 if(/high demand|overload|unavailable|quota|rate.?limit|429|503|resource_exhausted/i.test(m))return 'Model limit hit. Try again later.';
 if(/api.?key|invalid.*key|permission|unauthor|401|403/i.test(m))return 'Invalid API key. Settings check karo.';
 if(/network|fetch|internet|offline/i.test(m))return 'Network fail. Internet check karo.';
 if(/no captions|returned no/i.test(m))return 'No captions mile. Dobara try karo.';
 if(/bada hai|too large|25MB|inline limit|413/i.test(m))return 'Clip bada hai. Chhoti clip try karo.';
 if(/no audio/i.test(m))return 'Audio nahi mila is video me.';
 if(/cdn|load fail|engine/i.test(m))return 'Engine load fail. Dobara try karo.';
 if(/json|mismatch|valid/i.test(m))return 'Result gadbad. Dobara try karo.';
 if(/encode|khaali|record|webm|mp4|support nahi/i.test(m))return 'Video nahi bana. Dobara try karo.';
 if(/add your|settings me add/i.test(m))return 'API key Settings me add karo.';
 return m.length>60||/[{}]|https?:/.test(m)?'Kuch fail hua. Dobara try karo.':m};
const say=m=>{if(typeof liveTimer!='undefined'){clearInterval(liveTimer);liveProg=null}let k=/fail|error|nahi|add your|upload video first|blocked|invalid|limit hit/i.test(m)?'err':/loaded|done|ready|saved|✅|complete|exported|download/i.test(m)?'ok':/working|transcribing|analyzing|extracting|loading|generating|burning/i.test(m)?'work':'info';
// Error sirf ek jagah: popup toast. Status lines par duplicate nahi.
for(let id of['status','status2']){let e=$(id);if(e){e.textContent=k=='err'?'':m;e.dataset.k=k}}
$('skel').style.display=k=='work'?'block':'none';
if(k=='work')return; // progress bar hi dikhayega, duplicate popup nahi
let t=$('toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','alert');document.body.append(t)}
if(t._m==m&&t.classList.contains('show'))return; // duplicate error ek hi baar
t._m=m;t.className='show '+k;
t.innerHTML='<b>'+({ok:'✓',err:'✕',info:'ℹ'}[k])+'</b><span></span><button aria-label="Close">×</button><i></i>';
t.querySelector('span').textContent=m.replace(/^[✅❌]\s*/,'');
t.querySelector('button').onclick=()=>{clearTimeout(t._h);t.className=k;t._m=''};
clearTimeout(t._h);t._h=setTimeout(()=>{t.className=k;t._m=''},3500)},esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const style=()=>{let z=cfg.size;cap.style.cssText=`font-size:${z}px;font-size:${z/2.6}cqw;bottom:${cfg.pos}%;left:calc(6% + ${cfg.x}%);right:calc(6% - ${cfg.x}%);color:${cfg.col};--hl:${cfg.hl}`;cap.dataset.fx=capSpec().fx||'none'};
// Ek hi spec preview + ASS (MP4) + canvas (WebM): style, size, colors, highlight sab same
const CAPSTYLES={boldyellow:{upper:1,weight:900,stroke:.08,fx:'pop'},hormozi:{upper:1,weight:900,stroke:.1,activeScale:1.15,fx:'pop'},bold:{upper:1,fx:'pop'},karaoke:{fx:'glow'},minimal:{weight:600,fx:'fade'},boxed:{block:1,fx:'slide'},neon:{fx:'glow'},
kinetic:{upper:1,activeScale:1.18,fx:'pop'},mega:{upper:1,weight:900,stroke:.1,fx:'bounce'},turbo:{upper:1,italic:1,fx:'slide'},
glow:{glow:1,fx:'glow'},editorial:{font:'Georgia,serif',underline:1,fx:'fade'},phantom:{alpha:.45,fx:'blur'},
chroma:{chroma:1,fx:'shake'},filament:{upper:1,weight:300,spacing:.12,fx:'fade'},
// Top 10 (50+ research se): X-Ray, Beast, Color Pop, Pop Snap, Block Drop, Blur Slide, Lumen, Halation, Voltage, Hero
xray:{upper:1,weight:300,spacing:.18,glow:1,fx:'blur'},beast:{upper:1,weight:900,stroke:.12,activeScale:1.15,fx:'pop'},
colorpop:{upper:1,weight:900,fx:'pop'},popsnap:{upper:1,activeScale:1.2,fx:'bounce'},
blockdrop:{upper:1,block:1,fx:'bounce'},blurslide:{fx:'blurslide'},
lumen:{upper:1,weight:300,spacing:.3,glow:1,fx:'fade'},halation:{italic:1,glow:1,fx:'glow'},
voltage:{upper:1,italic:1,stroke:.06,fx:'shake'},hero:{upper:1,weight:900,spacing:.05,alpha:.85,fx:'pop'}};
const styleAt=t=>{let f=manual.filter(x=>x.kind=='style'&&x.full).at(-1);if(f)return f.val;let m=manual.filter(x=>x.kind=='style'&&x.t<=t+.001).sort((a,b)=>b.t-a.t)[0];return m?m.val:(cap.dataset.base||cap.className||'bold')};
const capSpec=st0=>{let st=st0||styleAt(vid.currentTime||0);return{st,size:cfg.size*720/260,weight:800,
font:'system-ui',col:cfg.col,hl:cfg.hl,pos:cfg.pos,x:cfg.x,...CAPSTYLES[st],fx:cfg.fx!='auto'?cfg.fx:(CAPSTYLES[st]||{}).fx}};
// PDF 5 ready templates: ek click = style+color+highlight+size+words+position, poori timeline, preview=export
const READY5={boldyellow:{label:'Bold Yellow',col:'#facc15',hl:'#ffffff',size:34,wps:3,pos:14},
hormozi:{label:'Hormozi',col:'#ffffff',hl:'#facc15',size:34,wps:3,pos:28},
minimal:{label:'Minimal',col:'#ffffff',hl:'#facc15',size:26,wps:5,pos:14},
neon:{label:'Neon',col:'#a5f3fc',hl:'#22d3ee',size:32,wps:3,pos:14},
karaoke:{label:'Karaoke',col:'#ffffff',hl:'#ec4899',size:32,wps:3,pos:14}};
const applyReady=(key,quiet)=>{let p=READY5[key];if(!p)return false;
 Object.assign(cfg,{col:p.col,hl:p.hl,size:p.size,wps:p.wps,pos:p.pos,x:0,fx:'auto',ready:key});capPosSave();
 manual=manual.filter(m=>m.kind!='style');manual.push({t:0,kind:'style',val:key,full:1});
 cap.dataset.base=key;cap.className=key;lastCap='';
 let sel=$('tlstyle');if(sel)sel.value=key;let w=$('tlwps');if(w)w.value=String(p.wps);
 document.querySelectorAll('[data-ready]').forEach(b=>{let on=b.dataset.ready==key;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 if(cues.length||words.length)regroup();else render();
 style();if(!quiet)say('✅ '+p.label+' ready template poori timeline par laga — preview = export');return true};
const capWords=c=>{let w=c[2].split(/\s+/).filter(Boolean);return capSpec(styleAt(c[0])).upper?w.map(x=>x.toUpperCase()):w};
const cueWordTimes=(c,w)=>{let real=words.filter(x=>x[0]>=c[0]-.05&&x[0]<c[1]);return real.length==w.length?real.map(x=>[Math.max(c[0],x[0]),Math.min(c[1],Math.max(x[1],x[0]+.05))]):w.map((_,i)=>[c[0]+i*(c[1]-c[0])/w.length,c[0]+(i+1)*(c[1]-c[0])/w.length])};
const activeWord=(c,t,w)=>{let ts=cueWordTimes(c,w),k=ts.findIndex(x=>t>=x[0]&&t<x[1]);return k<0?(t<c[0]?0:w.length-1):k};
style();
// Caption drag position: preview me jahan rakho, export (ASS \pos + WebM canvas) me wahi jagah
cap.tabIndex=0;cap.setAttribute('role','slider');cap.setAttribute('aria-label','Caption position — drag karo, double-tap reset');cap.title='Caption drag karo — position badlo · double-click reset';
const capPosSave=()=>{try{localStorage.setItem('cap_posx',cfg.x);localStorage.setItem('cap_posy',cfg.pos)}catch{}};
let capDrag=null;
cap.addEventListener('pointerdown',e=>{if(!cap.textContent.trim())return;e.preventDefault();e.stopPropagation();
 let r=$('stage').getBoundingClientRect();capDrag={x0:e.clientX,y0:e.clientY,cx:cfg.x,cy:cfg.pos,w:r.width,h:r.height};
 cap.classList.add('dragging');cap.setPointerCapture(e.pointerId)});
cap.addEventListener('pointermove',e=>{if(!capDrag)return;if(Math.abs(e.clientX-capDrag.x0)+Math.abs(e.clientY-capDrag.y0)>4)capDrag.moved=1;
 cfg.x=Math.max(-35,Math.min(35,capDrag.cx+(e.clientX-capDrag.x0)/capDrag.w*100));
 cfg.pos=Math.max(2,Math.min(85,capDrag.cy-(e.clientY-capDrag.y0)/capDrag.h*100));
 if(Math.abs(cfg.x)<1.5)cfg.x=0; // center snap
 if(Math.abs(cfg.pos-14)<1.5)cfg.pos=14; // default snap
 cap.dataset.pos='↕ '+Math.round(cfg.pos)+'%'+(cfg.x?' · ↔ '+(cfg.x>0?'+':'')+Math.round(cfg.x)+'%':' · center');
 style()});
const capDragEnd=()=>{if(!capDrag)return;let moved=capDrag.moved;capDrag=null;cap.classList.remove('dragging');
 if(moved){capPosSave();say('✅ Caption position saved — export me bhi yahi jagah aayegi')}};
cap.addEventListener('pointerup',capDragEnd);cap.addEventListener('pointercancel',capDragEnd);
cap.addEventListener('dblclick',e=>{e.preventDefault();cfg.x=0;cfg.pos=14;style();capPosSave();say('✅ Caption position reset — center')});
cap.addEventListener('keydown',e=>{let k=e.key;if(!k.startsWith('Arrow'))return;e.preventDefault();e.stopPropagation();
 let st=e.shiftKey?5:1;if(k=='ArrowLeft')cfg.x=Math.max(-35,cfg.x-st);if(k=='ArrowRight')cfg.x=Math.min(35,cfg.x+st);
 if(k=='ArrowUp')cfg.pos=Math.min(85,cfg.pos+st);if(k=='ArrowDown')cfg.pos=Math.max(2,cfg.pos-st);
 style();capPosSave()});
let objUrl,lastCap='';
const load=f=>{if(!f)return;
 if(f.type&&/^(image|audio|text|application\/(pdf|zip))/.test(f.type))return say('Video file select karo — MP4 / MOV / WebM');
 file=f;audioBlob=null;decoded=null;words=[];manual=[];aiBeats=null;sceneBeats=[];sceneScan=null;selClip=null;cues=[];cap.innerHTML='';$('analysis').hidden=true;$('q').value='';render();
 $('final').disabled=$('transcribe').disabled=false;let oc=$('oneclick');if(oc){oc.disabled=false;oc.classList.add('ready');let oh=$('ochint');if(oh)oh.textContent='Transcribe → Enhance → Hormozi → Effects → Auto download';$('choose').after(oc);document.body.classList.remove('oc-running');$('ocpop').hidden=true;$('ocsummary').hidden=true;$('ocsteps').innerHTML=''}document.querySelectorAll('#bar button').forEach(b=>b.disabled=false);let cb=$('choose').querySelector('b');if(cb)cb.textContent='✅ '+f.name;
 document.body.classList.add('editing');$('player').hidden=false;$('drop').style.display='none';
 say('✅ Loaded '+f.name+' — ab transcribe dabao');
 try{if(objUrl)URL.revokeObjectURL(objUrl);objUrl=URL.createObjectURL(f);if(art&&art.switchUrl)art.switchUrl(objUrl).then(()=>vid.pause()).catch(()=>{vid.src=objUrl;vid.load()});else{vid.src=objUrl;vid.load()}}catch(e){say('✅ Loaded '+f.name+' — preview fail, transcribe phir bhi chalega')}
 window.scrollTo({top:0,behavior:'smooth'});setTimeout(()=>detectScenes(),600);
 setTimeout(()=>{try{if(!navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType||'')&&!(hwMp4()&&(vid.duration||0)>45))ensureFF().catch(()=>{})}catch{}},2500)}; // engine background preload: export turant start
const pick=()=>$('vfile').click();
let lastPick='';const picked=e=>{let f=e.target.files&&e.target.files[0];if(!f)return;let k=f.name+f.size+f.lastModified;if(k==lastPick)return;lastPick=k;load(f);setTimeout(()=>{e.target.value='';lastPick=''},500)};
$('vfile').addEventListener('change',picked);$('vfile').addEventListener('input',picked);
['dragover','drop'].forEach(ev=>addEventListener(ev,e=>e.preventDefault()));
addEventListener('drop',e=>{let f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)load(f)});
const fmt=t=>new Date(Math.max(0,t)*1e3).toISOString().slice(11,23).replace('.',',');
function render(){$('enhance').disabled=!cues.length;$('srt').disabled=!cues.length;document.querySelectorAll('#bar button')[0].disabled=!cues.length;$('count').textContent=cues.length||'';$('cues').innerHTML='';
if(!cues.length)$('cues').innerHTML='<p class=empty>No captions yet.</p>';tl();cues.forEach((c,i)=>{let d=document.createElement('p');d.className='cue';
d.innerHTML='<input aria-label="Start seconds" inputmode=decimal><input aria-label="End seconds" inputmode=decimal><input aria-label="Caption text"><button type=button class=alt aria-label="Delete caption line">×</button>';
let[a,b,t,x]=d.children;a.value=c[0].toFixed(1);b.value=c[1].toFixed(1);t.value=c[2];
a.onchange=()=>{c[0]=Math.max(0,+a.value||0);if(c[1]<=c[0])c[1]=c[0]+.5;a.value=c[0].toFixed(1);b.value=c[1].toFixed(1);tl()};b.onchange=()=>{c[1]=Math.max(c[0]+.1,+b.value||c[0]+.5);b.value=c[1].toFixed(1);tl()};t.oninput=()=>c[2]=t.value;
x.onclick=()=>{cues.splice(i,1);render()};d.onclick=e=>{if(!/INPUT|BUTTON/.test(e.target.tagName))vid.currentTime=c[0]};
$('cues').append(d)})}
const tlDur=()=>isFinite(vid.duration)&&vid.duration?vid.duration:Math.max(1,...cues.map(c=>c[1]),...manual.map(m=>m.t+1));
const tl=()=>{let box=$('tl');if(!box)return;let d=tlDur(),bs=beats();
 if(!box.dataset.built){box.dataset.built=1;box.innerHTML=`<div class=tlbar>
  <b>🎬 Studio</b><span id=tltime>0.0s</span>
  <button type=button data-add=caption>+ Caption</button>
  <select id=tlstyle aria-label="Caption template">${Object.keys(CAPSTYLES).map(k=>`<option ${k=='editorial'?'selected':''}>${k}</option>`).join('')}</select><button type=button data-add=style>+ Template</button>
  <select id=tleffect aria-label="Video effect"><option value=auto>Auto zoom</option><option value=crash>Crash zoom</option><option value=punch>Punch zoom</option><option value=fade>Fade</option><option value=flash>Flash</option><option value=slide>Slide</option></select><button type=button data-add=effect>+ Effect</button>
  <select id=tlsfx aria-label="SFX"><option>pop</option><option>whoosh</option><option>click</option><option>ding</option></select><button type=button data-add=sfx>+ SFX</button>
  <button type=button id=tldel>🗑 Delete</button><label>Words <select id=tlwps aria-label="Words on screen">${[1,2,3,4,5,6,8].map(n=>`<option ${n==cfg.wps?'selected':''}>${n}</option>`).join('')}</select></label><label>Zoom <input id=tlzoom type=range min=1 max=6 step=.5 value=1 aria-label="Timeline zoom"></label>
  <span class=ready5 role=group aria-label="Ready templates — ek click apply"><b>Ready:</b>${Object.entries(READY5).map(([k,p])=>`<button type=button data-ready=${k} style="--rc:${p.col};--rh:${p.hl}" aria-pressed=${cfg.ready==k} class=${cfg.ready==k?'on':''} title="${p.label} — ek click, poori timeline">${p.label}</button>`).join('')}</span></div>
  <div class=tlscroll><div class=tlinner><div class=tlruler></div><div class=tllanes><div id=play></div></div></div></div>
  <small class=tlhint>Caption / Template / Effect = poori timeline · SFX = playhead par · clip drag = move</small>`;
  box.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>addClip(b.dataset.add));
  box.querySelectorAll('[data-ready]').forEach(b=>b.onclick=()=>applyReady(b.dataset.ready));
  box.querySelector('#tldel').onclick=delClip;
  box.querySelector('#tlzoom').oninput=e=>{tlZoom=+e.target.value;tl()};
  box.querySelector('#tlwps').onchange=e=>{cfg.wps=+e.target.value;regroup()};
  box.querySelector('#tlsfx').onchange=e=>{try{sfxCtx??=new AudioContext();sfxCtx.resume();playSfx(e.target.value,sfxCtx)}catch{}};
 }
 let inner=box.querySelector('.tlinner'),lanes=box.querySelector('.tllanes'),ruler=box.querySelector('.tlruler');
 inner.style.width=(tlZoom*100)+'%';
 ruler.innerHTML='';let step=d>60?10:d>25?5:d>10?2:1;
 for(let t=0;t<=d;t+=step){let m=document.createElement('span');m.style.left=t/d*100+'%';m.textContent=t+'s';ruler.append(m)}
 ruler.onclick=e=>{let r=ruler.getBoundingClientRect();vid.currentTime=Math.min(d,Math.max(0,(e.clientX-r.left)/r.width*d))};
 lanes.querySelectorAll('.track').forEach(e=>e.remove());
 const track=(name,cls)=>{let r=document.createElement('div');r.className='track '+cls;
  r.innerHTML=`<span class=tlabel>${name}</span><div class=lane></div>`;lanes.append(r);return r.querySelector('.lane')};
 const clip=(lane,t,w,label,cls,sel,onmove)=>{let e=document.createElement('div');e.className='clip '+cls+(sel?' sel':'');
  e.style.left=t/d*100+'%';e.style.width=Math.max(1.2,w/d*100)+'%';e.textContent=label;e.title=label+' · '+t.toFixed(1)+'s';
  e.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();selClip=sel;vid.currentTime=t;
   lanes.querySelectorAll('.clip').forEach(x=>x.classList.toggle('sel',x==e));
   if(!onmove)return;let x0=ev.clientX,t0=t,lw=lane.clientWidth;
   const mv=e2=>{let nt=Math.min(d-.1,Math.max(0,t0+(e2.clientX-x0)/lw*d));onmove(nt);
    e.style.left=nt/d*100+'%';e.title=label+' · '+nt.toFixed(1)+'s';vid.currentTime=nt};
   const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);render()};
   addEventListener('pointermove',mv);addEventListener('pointerup',up)};
  lane.append(e);return e};
 let lv=track('🎞 Video','tv');
 clip(lv,0,d,file?file.name:'Video','vidclip',null,null);
 let lc=track('💬 Captions','tc');
 cues.forEach((c,i)=>clip(lc,c[0],c[1]-c[0],c[2],'capclip',{type:'cue',i},nt=>{let w=c[1]-c[0];c[0]=nt;c[1]=nt+w}));
 let le=track('✨ Effects','te'),ls=track('🔊 SFX','ts');
 if(cfg.voice){let lv2=track('🎙 Voice','tv2');cues.forEach(c=>clip(lv2,c[0],c[1]-c[0],'🎙 '+c[2],'voiceclip',null,null))}
 bs.forEach(b=>{let mf=manual.some(m=>m.kind=='effect'&&Math.abs(m.t-b.t)<.05),ms=manual.some(m=>m.kind=='sfx'&&Math.abs(m.t-b.t)<.05);
  if(b.zoom&&!mf)clip(le,b.t,1.1,(b.zoom=='crash'?'⚡ Crash zoom':'🔍 Auto zoom')+(b.why?' · AI':' · auto'),'fxclip',null,null);
  if(b.tr&&!mf)clip(le,b.t,.5,'🎬 '+b.tr+(b.why?' · AI':' · auto'),'trclip',null,null);
  if(b.sfx&&!ms)clip(ls,b.t,.5,'♪ '+b.sfx+(b.why?' · AI':' · auto'),'sfxclip',null,null)});
 manual.forEach((m,i)=>{let sel={type:'manual',i};
  if(m.kind=='style')clip(le,m.full?0:m.t,m.full?d:1.4,'🎨 '+m.val+(m.full?' · full timeline':''),'styleclip',sel,m.full?null:nt=>m.t=nt);
  else if(m.kind=='effect')clip(le,m.full?0:m.t,m.full?d:1.1,'✦ '+m.val+(m.full?' · full timeline':''),'fxclip man',sel,m.full?null:nt=>m.t=nt);
  else clip(ls,m.t,.6,'♪ '+m.val,'sfxclip man',sel,nt=>m.t=nt)});
 let tt=$('tltime');if(tt)tt.textContent=(vid.currentTime||0).toFixed(1)+'s / '+d.toFixed(1)+'s';
 let ph=$('play');if(ph&&d)ph.style.left='calc(var(--tlabel) + (100% - var(--tlabel)) * '+(vid.currentTime||0)/d+')'};
const addClip=kind=>{let t=vid.currentTime||0;
 // Caption = real transcription, poori timeline. Fake 2s clip nahi.
 if(kind=='caption'){if(!file)return say('Pehle video upload karo');
  if(!cues.length){say('Real captions ke liye transcribe ho raha hai — poori timeline par aayenge');$('transcribe').click();return}
  render();return say('✅ Real captions poori timeline par hain — '+cues.length+' lines')}
 let val=kind=='style'?$('tlstyle').value:kind=='effect'?$('tleffect').value:$('tlsfx').value;
 if(kind=='sfx'){manual.push({t,kind,val});manual.sort((a,b)=>a.t-b.t);
  selClip={type:'manual',i:manual.indexOf(manual.find(m=>m.t==t&&m.kind==kind))};
  render();return say('✅ SFX playhead par add — '+t.toFixed(1)+'s')}
 // Template / Effect = poori timeline (purana full hata kar naya full)
 manual=manual.filter(m=>m.kind!=kind);
 if(kind=='style'){cfg.ready='';document.querySelectorAll('[data-ready]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed',false)});cap.dataset.base=val;cap.className=val;lastCap=''}
 else if(val=='fade'||val=='flash'||val=='slide')cfg.trans=val;else cfg.zoom=val;
 manual.push({t:0,kind,val,full:1});selClip={type:'manual',i:manual.length-1};
 render();style();say('✅ '+(kind=='style'?'Template':'Effect')+' poori timeline par laga — '+val)};
const delClip=()=>{if(!selClip)return say('Pehle timeline clip select karo');
 if(selClip.type=='cue')cues.splice(selClip.i,1);else manual.splice(selClip.i,1);
 selClip=null;render();say('🗑 Clip delete ho gaya')};
addEventListener('keydown',e=>{if((e.key=='Delete'||e.key=='Backspace')&&selClip&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))delClip()});
const ocEta=()=>{let e=$('oceta');if(!e)return;let dur=vid.duration;if(!file||!isFinite(dur)||!dur){e.textContent='⏱ Estimated time: video upload ke baad yahan dikhega.';return}let lo=Math.max(20,Math.round(dur*.7+15)),hi=Math.max(lo+15,Math.round(dur*1.4+35));let f=x=>x<60?x+' sec':'~'+(x/60).toFixed(x<180?1:0)+' min';e.textContent='⏱ Estimated time: '+f(lo)+'–'+f(hi)+' lagega ('+Math.round(dur)+'s video · transcribe + enhance + export)'};
vid.onloadedmetadata=()=>{tl();ocEta();if(file)say('✅ Ready '+file.name+(vid.duration?' · '+Math.round(vid.duration)+'s':'')+' — ab transcribe dabao')};
vid.onerror=()=>{if(file)say('✅ Loaded '+file.name+' — preview nahi chala, transcribe dabao')};
const regroup=()=>{let n=cfg.wps||3;
 if(!words.length&&cues.length)cues.forEach(c=>{let w=c[2].split(/\s+/).filter(Boolean),p=(c[1]-c[0])/Math.max(1,w.length);
  w.forEach((x,i)=>words.push([c[0]+i*p,c[0]+(i+1)*p,x]))});
 if(!words.length)return;cues=[];
 for(let i=0;i<words.length;i+=n){let w=words.slice(i,i+n);
  cues.push([w[0][0],w[w.length-1][1],w.map(x=>x[2]).join(' ')])}
 render();say('Words on screen: '+n+' — '+cues.length+' lines')};
// Video effects — editor-style placement: same effect pure video nahi, sirf beats par.
// Hook=crash+flash+whoosh, emphasis=punch+pop, topic=slide/fade+whoosh, payoff=ding.
// Ek hi beats() spec preview + WebM + MP4. SFX original synth (free/commercial), max ~1/2sec.
const vfx=()=>({zoom:cfg.zoom,tr:cfg.trans,sfx:cfg.sfx});
const EMPH=/\d|!|\?|\b(stop|never|always|secret|important|best|free|galti|dhyaan|dekho|suno|samjho|yaad|asli|badi|galat|sahi|trick|hack|warning|mat|nahi|kyun|kaise)\b/i;const CAPS=/\b[A-Z]{3,}\b/;
const beats=()=>{let{zoom,tr,sfx}=vfx(),cs=[...cues].sort((a,b)=>a[0]-b[0]);
 let out=[],last=-9,topicN=0;
 if(aiBeats&&aiBeats.length)out=aiBeats.map(b=>({t:b.t,kind:b.kind,why:b.why||'',
  zoom:zoom=='none'?null:b.zoom,tr:tr=='none'?null:b.tr,sfx:sfx=='none'?null:b.sfx}));
 else{
 const add=(t,kind)=>{if(t-last<2)return;last=t;
  out.push({t,kind,
   zoom:zoom=='none'||kind=='payoff'?null:kind=='hook'?'crash':'punch',
   tr:tr=='none'||kind=='emphasis'||kind=='payoff'?null:kind=='hook'?'flash':(tr=='slide'||tr=='fade'?tr:(topicN++%2?'fade':'slide')),
   sfx:sfx=='none'?null:kind=='hook'||kind=='topic'?'whoosh':kind=='payoff'?'ding':sfx})};
 if(cs.length)add(cs[0][0],'hook');
 for(let i=1;i<cs.length;i++){let c=cs[i],prev=cs[i-1],gap=c[0]-prev[1];
  if(i==cs.length-1&&c[0]-cs[0][0]>=4){add(c[0],'payoff');continue}
  if(gap>=.7||/[.?!]\s*$/.test(prev[2]))add(c[0],'topic');
  else if(EMPH.test(c[2])||CAPS.test(c[2]))add(c[0],'emphasis');
  else if(c[0]-last>=7)add(c[0],'emphasis')}} // lamba flat hissa: ek punch, har caption par nahi
 // Scene/screen change = auto whoosh + slide/fade, preview=export (ek hi beats())
 sceneBeats.forEach((t,i)=>{if(out.some(b=>Math.abs(b.t-t)<1.8))return;
  out.push({t,kind:'scene',why:'scene change',zoom:null,tr:tr=='none'?null:(i%2?'fade':'slide'),sfx:sfx=='none'?null:'whoosh'})});
 // AI/auto SFX sirf ~3 jagah, alag-alag: hook/scene=whoosh, emphasis=pop/click, payoff=ding
 out.sort((a,b)=>a.t-b.t);
 let cand=out.filter(b=>b.sfx),keep=new Set();
 if(cand.length){keep.add(cand[0]);
  let mid=cand.find(b=>['scene','emphasis','topic'].includes(b.kind)&&b!==cand[0])||cand[Math.floor(cand.length/2)];
  if(mid)keep.add(mid);
  let end=[...cand].reverse().find(b=>b.kind=='payoff')||cand[cand.length-1];keep.add(end)}
 let types=['whoosh','pop','ding'],ki=0;
 out.forEach(b=>{if(!b.sfx)return;
  if(!keep.has(b)){b.sfx=null;return}
  b.sfx=b.kind=='payoff'?'ding':b.kind=='emphasis'?(ki++%2?'click':'pop'):types[Math.min(ki++,2)]});
 manual.forEach(m=>{if(m.kind=='style'||m.full)return;let b=out.find(x=>Math.abs(x.t-m.t)<.05);
  if(!b){b={t:m.t,kind:'manual',zoom:null,tr:null,sfx:null};out.push(b)}
  if(m.kind=='sfx')b.sfx=m.val;
  else if(m.val=='crash'||m.val=='punch'||m.val=='auto')b.zoom=m.val=='auto'?'punch':m.val;
  else b.tr=m.val});
 return out.sort((a,b)=>a.t-b.t)};
// Local scene-change scan: frame luma diff, koi API/key nahi. Upload par background, One Click await karega.
const detectScenes=()=>{if(sceneScan)return sceneScan;if(!objUrl)return Promise.resolve([]);
 sceneScan=(async()=>{let v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=objUrl;
  try{await new Promise((res,rej)=>{v.onloadedmetadata=res;v.onerror=rej;setTimeout(rej,5000)});
   let d=v.duration;if(!isFinite(d)||d<3)return[];
   let step=Math.max(.5,d/120),c=document.createElement('canvas');c.width=48;c.height=27;
   let x=c.getContext('2d',{willReadFrequently:true}),prev=null,out=[],last=-9;
   for(let t=step;t<d-.2;t+=step){
    await new Promise(res=>{let done=()=>{v.removeEventListener('seeked',done);res()};
     v.addEventListener('seeked',done);v.currentTime=t;setTimeout(done,1200)});
    x.drawImage(v,0,0,48,27);let px=x.getImageData(0,0,48,27).data,cur=new Float32Array(48*27);
    for(let i=0,j=0;i<px.length;i+=4,j++)cur[j]=(px[i]*.3+px[i+1]*.59+px[i+2]*.11)/255;
    if(prev){let diff=0;for(let j=0;j<cur.length;j++)diff+=Math.abs(cur[j]-prev[j]);diff/=cur.length;
     if(diff>.22&&t-last>=2){out.push(+t.toFixed(2));last=t}}
    prev=cur}
   sceneBeats=out.slice(0,16);if(sceneBeats.length)tl();return sceneBeats}
  catch{return[]}finally{v.removeAttribute('src');v.load()}})();
 return sceneScan};
const beatAt=t=>beats().filter(b=>t>=b.t&&t<b.t+1.1).at(-1);
const zoomAt=t=>{let b=beatAt(t);if(!b||!b.zoom)return 1;let l=t-b.t;
 return b.zoom=='crash'?1+.25*Math.min(1,l/.12)*(1-Math.min(1,Math.max(0,l-.35)/.65))
  :1+.12*Math.min(1,l/.25)*(1-Math.min(1,Math.max(0,l-.45)/.6))};
const transAt=t=>{let b=beatAt(t);return b&&b.tr?Math.max(0,1-(t-b.t)/.28):0};
const transTypeAt=t=>beatAt(t)?.tr;
let sfxCtx;
const playSfx=(type,ctx,dest,when)=>{if(!type||type=='none')return;let t=when||ctx.currentTime,g=ctx.createGain();
 g.gain.value=.18;g.connect(dest||ctx.destination);
 const tone=(f0,f1,dur,ty='sine',vol=1)=>{let o=ctx.createOscillator(),og=ctx.createGain();o.type=ty;
  o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur);
  og.gain.setValueAtTime(vol,t);og.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(og);og.connect(g);o.start(t);o.stop(t+dur+.02)};
 const noise=(dur,f0,f1)=>{let b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate),dd=b.getChannelData(0);
  for(let i=0;i<dd.length;i++)dd[i]=Math.random()*2-1;let src=ctx.createBufferSource();src.buffer=b;
  let f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1.2;
  f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  let ng=ctx.createGain();ng.gain.setValueAtTime(.001,t);
  ng.gain.exponentialRampToValueAtTime(1,t+dur*.4);ng.gain.exponentialRampToValueAtTime(.001,t+dur);
  src.connect(f);f.connect(ng);ng.connect(g);src.start(t)};
 if(type=='pop')tone(520,140,.16);
 else if(type=='click'){tone(1800,900,.05,'square',.5);noise(.04,3000,2000)}
 else if(type=='ding'){tone(1318,1318,.5);tone(1975,1975,.35,'sine',.4)}
 else if(type=='whoosh')noise(.38,400,2400)};
// Beat cross hote hi SFX (seek par purana beat dobara nahi bajta)
const fireBeats=(from,to,ctx,dest)=>beats().forEach(b=>{if(b.sfx&&from<b.t&&to>=b.t)playSfx(b.sfx,ctx,dest)});
let lastT=0,vfxRaf;
const vfxFrame=()=>{let t=vid.currentTime,tr=transTypeAt(t),p=transAt(t);
 vid.style.transform=`scale(${zoomAt(t)}) translateX(${tr=='slide'?p*8:0}%)`;
 let o=$('vfxo');o.style.background=tr=='flash'?'#fff':'#000';
 o.style.opacity=(tr=='fade'||tr=='flash')?p*.85:0;
 if(!vid.paused){if(t>lastT&&t-lastT<.5)try{sfxCtx??=new AudioContext();sfxCtx.resume();fireBeats(lastT,t,sfxCtx)}catch{}
  lastT=t;vfxRaf=requestAnimationFrame(vfxFrame)}};
vid.addEventListener('play',()=>{cancelAnimationFrame(vfxRaf);lastT=vid.currentTime-.01;vfxFrame()});
vid.addEventListener('pause',()=>{cancelAnimationFrame(vfxRaf);vid.style.transform='';$('vfxo').style.opacity=0});
vid.addEventListener('seeked',()=>{lastT=vid.currentTime;if(vid.paused)vfxFrame()});

$('add').onclick=()=>addClip('caption');
vid.ontimeupdate=()=>{let t=vid.currentTime;if(window.voiceTick)voiceTick(t);st=styleAt(t);if(cap.className!=st){cap.className=st;style();lastCap=''}i=cues.findIndex(c=>t>=c[0]&&t<c[1]);
[...document.querySelectorAll('.cue')].forEach((e,j)=>e.classList.toggle('on',j==i));
[...document.querySelectorAll('#tl .clip.capclip')].forEach((e,j)=>e.classList.toggle('on',j==i));
if(vid.duration&&$('play'))$('play').style.left='calc(var(--tlabel) + (100% - var(--tlabel)) * '+t/vid.duration+')';let tt=$('tltime');if(tt&&vid.duration)tt.textContent=t.toFixed(1)+'s / '+vid.duration.toFixed(1)+'s';
if(i<0){lastCap='';return cap.innerHTML=''}let c=cues[i],w=c[2].split(/\s+/),
k=activeWord(c,t,w),key=i+':'+k+':'+cap.className+':'+cap.dataset.fx+':'+c[2];
if(key==lastCap)return;lastCap=key;
cap.innerHTML=w.map((s,j)=>`<span${j==k?` class=on style=color:${cfg.hl}`:''}>${esc(s)}</span>`).join(' ')};
$('make').onclick=()=>{let w=$('tx').value.trim().split(/\s+/).filter(Boolean);
if(!w.length)return say('Paste transcript first');
let d=isFinite(vid.duration)?vid.duration:Math.max(6,w.length/2.4),p=d/w.length;
words=w.map((x,i)=>[i*p,(i+1)*p,x]);cues=[];regroup()};
const pt=s=>s.trim().replace(',','.').split(':').reduce((a,v)=>a*60+ +v,0);
$('imp').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;let x;try{x=await f.text()}catch{return say('File read fail. Dobara try karo')}if(!x.trim())return say('File khaali hai');
if(!x.includes('-->')){$('tx').value=x;return $('make').click()}
cues=x.split(/\n\s*\n/).flatMap(b=>{let m=b.match(/([\d:,.]+)\s*-->\s*([\d:,.]+)/);
return m?[[pt(m[1]),pt(m[2]),b.split('\n').filter(l=>!l.includes('-->')&&!/^\d+$|^WEBVTT/.test(l.trim())).join(' ')]]:[]});
if(!cues.length)return say('Captions nahi mile is file me');words=[];regroup();say('✅ '+cues.length+' captions imported')};
const dl=(n,x)=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([x]));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
$('srt').onclick=()=>{if(!cues.length)return say('Captions abhi nahi hain — pehle transcribe karo');dl('captions.srt',cues.map((c,i)=>`${i+1}\n${fmt(c[0])} --> ${fmt(c[1])}\n${c[2]}\n`).join('\n'))};
const drawCap=(x,c,t)=>{let s=capSpec(styleAt(c[0])),w=capWords(c);if(!w.length)return;x.save();
let fontOf=z=>`${s.italic?'italic ':''}${s.weight} ${z}px ${s.font}`;
x.font=fontOf(s.size);try{x.letterSpacing=(s.size*(s.spacing||0))+'px'}catch{}
x.textAlign='left';x.textBaseline='alphabetic';let k0=activeWord(c,t,w);
let padX=s.block?s.size*.27:0,padY=s.block?s.size*.07:0,wt=cueWordTimes(c,w)[k0]||[c[0],c[1]],wp=Math.min(1,Math.max(0,(t-wt[0])/((wt[1]-wt[0])||1))),
gap=x.measureText(' ').width,maxW=720*.88,lines=[[]],widths=[0];
w.forEach((word,i)=>{x.font=fontOf(s.size*(i==k0?(s.activeScale||1.12):1));
let ww=x.measureText(word).width+padX*2,li=lines.length-1,add=(lines[li].length?gap:0)+ww;
 if(lines[li].length&&widths[li]+add>maxW){lines.push([]);widths.push(0);li++;add=ww}
 lines[li].push([word,i,ww]);widths[li]+=add});
let lh=s.size*1.25,base=1280*(1-s.pos/100)-(lines.length-1)*lh-s.size*.22,k=k0;
lines.forEach((line,li)=>{let cx=(720-widths[li])/2+720*(s.x||0)/100,y=base+li*lh;
 line.forEach(([word,i,ww])=>{
  let dx=0,dy=0,sc=1; // effect sirf active word par, preview jaisa
  if(i==k){let p=wp,e=1-p;
   if(s.fx=='pop')sc=1+.35*e*e;else if(s.fx=='bounce')dy=-Math.sin(p*Math.PI)*s.size*.22;
   else if(s.fx=='slide')dx=e*s.size*.6;else if(s.fx=='blurslide')dx=e*s.size*.6;
   else if(s.fx=='shake')dx=Math.sin(p*25)*s.size*.05*e}
  if(s.block){x.shadowColor='transparent';x.shadowBlur=0;x.fillStyle='rgba(0,0,0,.8)';
   x.beginPath();x.roundRect?x.roundRect(cx+dx,y+dy-s.size-padY,ww,s.size*1.18+padY*2,s.size*.27):x.rect(cx+dx,y+dy-s.size-padY,ww,s.size*1.18+padY*2);x.fill()}
  x.font=fontOf(s.size*(i==k?(s.activeScale||1.12)*sc:1));
  x.globalAlpha=(s.alpha&&i!=k?s.alpha:1)*(i==k&&(s.fx=='blur'||s.fx=='blurslide'||s.fx=='fade')?.35+.65*wp:1);
  if(s.st=='neon'){x.shadowColor='#ffd166';x.shadowBlur=s.size*.47;x.shadowOffsetX=0;x.shadowOffsetY=0}
  else if(s.glow){x.shadowColor=s.hl;x.shadowBlur=s.size*.47;x.shadowOffsetX=0;x.shadowOffsetY=0}
  else if(s.chroma){x.shadowColor=s.hl;x.shadowBlur=0;x.shadowOffsetX=s.size*.09;x.shadowOffsetY=s.size*.09}
  else{x.shadowColor='#000';x.shadowBlur=s.size*.33;x.shadowOffsetX=0;x.shadowOffsetY=s.size*.07}
  if(i==k&&(s.fx=='blur'||s.fx=='blurslide')){x.shadowColor=s.hl;x.shadowBlur=s.size*.6*(1-wp)}
  if(s.stroke){x.strokeStyle='#000';x.lineWidth=s.size*s.stroke;x.lineJoin='round';x.strokeText(word,cx+padX+dx,y+dy)}
  x.fillStyle=i==k?s.hl:s.col;x.fillText(word,cx+padX+dx,y+dy);
  if(s.underline&&i==k){x.shadowColor='transparent';x.fillStyle=s.hl;x.fillRect(cx+padX+dx,y+dy+s.size*.14,ww-padX*2,s.size*.06)}
  cx+=ww+gap})});x.restore()};
// Aw Snap fix: export halka rakho — tablet/low-memory par 720x1280+zoompan 1440x2560 renderer crash karta tha
let EW=540,EH=960,EFPS=24;
const pickExport=()=>{let dur=vid.duration||0,mb=file?file.size/1048576:0,mem=navigator.deviceMemory||4;
 let big=dur<=30&&mb<=25&&mem>=8; // default kam res (540p fast), 720p sirf strong device + chhoti video
 EW=big?720:540;EH=big?1280:960;EFPS=big?30:24;
 if(dur>90||mb>70){EW=480;EH=854;EFPS=24}
 return EW+'x'+EH};
const hwMp4=()=>window.MediaRecorder&&['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));
const burnWebM=mp4Mime=>new Promise(async(res,rej)=>{try{let ext=mp4Mime?'mp4':'webm',label=mp4Mime?'MP4 (native encoder)':'WebM';
let cv=document.createElement('canvas');cv.width=EW;cv.height=EH;
let x=cv.getContext('2d'),s=cv.captureStream(EFPS);
try{vid.captureStream().getAudioTracks().forEach(t=>s.addTrack(t))}catch{}
let sfxDest,sfxAC,lastSfxT=-.01;
if(vfx().sfx!='none'){try{sfxAC=new AudioContext();sfxDest=sfxAC.createMediaStreamDestination();
 sfxDest.stream.getAudioTracks().forEach(t=>s.addTrack(t))}catch{}}
let mime=mp4Mime||['video/webm;codecs=vp8,opus','video/webm','video/webm;codecs=vp9,opus'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
if(!mime)return rej(Error('is browser me video record support nahi hai'));
let mr=new MediaRecorder(s,{mimeType:mime,videoBitsPerSecond:2500000}),ch=[],done=false;
const cleanup=()=>{try{s.getTracks().forEach(t=>t.stop())}catch{} try{sfxAC&&sfxAC.close()}catch{}
 cv.width=cv.height=0;ch=[]};
const finish=()=>{if(done)return;done=true;let blob=new Blob(ch,{type:ext=='mp4'?'video/mp4':'video/webm'});cleanup();
 if(blob.size<1000)return rej(Error('WebM file khaali bani — video dobara try karo'));
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='captioned.'+ext;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 $('prog').textContent='✅ Downloaded captioned.'+ext+' ('+(blob.size/1048576).toFixed(1)+' MB)';
 eprog(100,'✓ Downloaded','captioned.'+ext+' ('+(blob.size/1048576).toFixed(1)+' MB) ready hai','done');
 fok=true;say('✅ Final video downloaded — captioned.'+ext+' ('+(blob.size/1048576).toFixed(1)+' MB)'+(ext=='webm'?'. MP4 ke badle WebM diya hai.':''));res(blob)};
mr.ondataavailable=e=>e.data.size&&ch.push(e.data);mr.onstop=finish;
mr.onerror=()=>{cleanup();rej(Error('WebM recording ruk gayi'))};
vid.pause();vid.loop=false;$('ploop').classList.remove('on');vid.playbackRate=1;vid.currentTime=0;
await new Promise(r=>{vid.onseeked=r;setTimeout(r,800)});
await vid.play();mr.start(250);
(function draw(){if(vid.ended||vid.paused&&vid.currentTime>=(vid.duration||0)-.1){if(mr.state!='inactive')mr.stop();return}
let k=Math.max(720/(vid.videoWidth||720),1280/(vid.videoHeight||1280)),w=(vid.videoWidth||720)*k,h=(vid.videoHeight||1280)*k;
let sc=zoomAt(vid.currentTime),tp=transAt(vid.currentTime),tr=transTypeAt(vid.currentTime);
x.setTransform(EW/720,0,0,EH/1280,0,0);
x.fillStyle='#000';x.fillRect(0,0,720,1280);x.save();
x.translate(360+(tr=='slide'?tp*58:0),640);x.scale(sc,sc);x.drawImage(vid,-w/2,-h/2,w,h);x.restore();
if(tr=='fade'||tr=='flash'){x.fillStyle=tr=='flash'?`rgba(255,255,255,${tp*.85})`:`rgba(0,0,0,${tp*.85})`;x.fillRect(0,0,720,1280)}
if(sfxDest&&vid.currentTime>lastSfxT)fireBeats(lastSfxT,vid.currentTime,sfxAC,sfxDest);lastSfxT=vid.currentTime;
let c=cues.find(c=>vid.currentTime>=c[0]&&vid.currentTime<c[1]);
if(c)drawCap(x,c,vid.currentTime)
let wp=vid.duration?Math.min(95,10+vid.currentTime/vid.duration*85|0):10;
$('prog').textContent=label+' final video ban raha hai… '+wp+'%';
eprog(wp,label+' render ho raha hai…','Captions burn ho rahe hain, tab band mat karo');
requestAnimationFrame(draw)})()}catch(e){rej(e)}});

const b64=async blob=>{let u=new Uint8Array(await blob.arrayBuffer()),bin='';
 for(let i=0;i<u.length;i+=32768)bin+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(bin)};
let actx,asrc,decoded;
// Direct decode from file — NO realtime playback (that was the failure: muted/disconnected, realtime wait, Safari MediaRecorder)
const decodeAudio=async()=>{if(decoded)return decoded;
 let AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('WebAudio not supported');
 let ctx=new AC();try{decoded=await ctx.decodeAudioData(await file.arrayBuffer())}finally{ctx.close()}
 return decoded};
const wavBlob=async buf=>{ // 16kHz mono PCM16 WAV: Gemini/Groq/Whisper-ready, ~1.9MB/min
 let off=new OfflineAudioContext(1,Math.max(1,Math.ceil(buf.duration*16000)),16000),
 src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start();
 let d=(await off.startRendering()).getChannelData(0),b=new ArrayBuffer(44+d.length*2),v=new DataView(b),
 ws=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
 ws(0,'RIFF');v.setUint32(4,36+d.length*2,true);ws(8,'WAVEfmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);
 v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,d.length*2,true);
 for(let i=0;i<d.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]))*32767,true);
 return new Blob([b],{type:'audio/wav'})};
const captureAudio=()=>new Promise((res,rej)=>{ // last-resort fallback only
 let mime=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
 if(!mime)return rej(Error('audio extract fail — doosra format try karo (MP4/WebM)'));
 try{actx??=new AudioContext();asrc??=actx.createMediaElementSource(vid);
  let dst=actx.createMediaStreamDestination();asrc.disconnect();asrc.connect(dst);asrc.connect(actx.destination);
  let mr=new MediaRecorder(dst.stream,{mimeType:mime,audioBitsPerSecond:32000}),ch=[],old=vid.onended;
  mr.ondataavailable=e=>ch.push(e.data);
  mr.onstop=()=>{vid.onended=old;let b=new Blob(ch,{type:mime.split(';')[0]});b.size>1000?res(audioBlob=b):rej(Error('no audio track mila'))};
  mr.onerror=rej;vid.currentTime=0;vid.playbackRate=1;vid.muted=true;
  vid.onended=()=>{vid.muted=false;mr.state!='inactive'&&mr.stop()};
  actx.resume();mr.start(250);vid.play().catch(rej);
  say('Extracting audio… fallback realtime play')}catch(e){rej(e)}});
const audioOnly=async()=>{if(audioBlob)return audioBlob;
 say('Extracting audio direct file se… (no realtime play)');
 try{let b=await wavBlob(await decodeAudio());
  if(b.size<=1000)throw Error('no audio track mila');return audioBlob=b}
 catch(e){if(/no audio/.test(e.message))throw e;return captureAudio()}};
const GMODELS=['gemini-2.5-flash','gemini-3.5-flash-lite','gemini-2.0-flash','gemini-2.5-pro'];
const gModel=(k,d)=>{try{let v=localStorage.getItem(k);return GMODELS.includes(v)?v:d}catch{return d}};
const geminiCall=async(key,model,parts)=>{let r;
 try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',
  {method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},
   body:JSON.stringify({contents:[{parts}],generationConfig:{responseMimeType:'application/json'}})})}
 catch(e){e.retry=true;throw e}
 let j=await r.json().catch(()=>({}));
 if(!r.ok){let e=Error(j.error?.message||('Gemini '+r.status));e.retry=[408,429,500,502,503,504].includes(r.status)||/high demand|overload|unavailable|quota|rate|try again/i.test(e.message);throw e}
 let t=j.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';
 try{return JSON.parse(t.replace(/^```json\s*|\s*```$/g,''))}catch{let e=Error('Gemini ne valid JSON nahi diya');e.retry=true;throw e}};
const geminiDirect=async(key,body)=>{ // GitHub Pages pe Netlify function nahi hota — user key se direct
 const prompt=body.prompt||`Return ONLY JSON: {"analysis":{"hook":"score+tip","fillers":"filler words found","silences":"cut suggestions","tip":"one improvement"}}
Analyze this transcript (Hinglish as spoken), do NOT re-transcribe: ${body.text}`;
 const parts=[{text:prompt},...(body.parts||[])];
 const main=gModel('cap_gemini_model','gemini-2.5-flash'),fb=gModel('cap_gemini_fallback','gemini-3.5-flash-lite');
 try{return await geminiCall(key,main,parts)}
 catch(e){if(!e.retry||fb==main)throw e;
  say('Model limit hit. Using fallback.');
  try{let j=await geminiCall(key,fb,parts);say('✅ Fallback se ho gaya');return j}
  catch(e2){console.warn('Gemini both fail:',e,e2);let x=Error(shortErr(e2));x.retry=false;throw x}}};
const geminiAnalyze=async text=>{ // Pipeline: Groq timings rakho, Gemini sirf analyze kare
 let key=store.get();
 if(key)return geminiDirect(key,{text,analyze:true});
 let r=await fetch('/.netlify/functions/gemini',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text})});
 let j=await r.json().catch(()=>null);
 if(!r.ok||!j||j.error)throw Error('API key Settings me add karo.');
 return j};
// One Click Gemini edit plan: transcript pauses + video frames dekhkar beats.
// Fail/no-key -> aiBeats=null, purane rule beats (fallback) chalte hain.
const grabFrames=async()=>{let d=isFinite(vid.duration)?vid.duration:0;
 if(!d||!objUrl)return[];
 let n=Math.max(4,Math.min(6,Math.round(d/5))),v=document.createElement('video');
 v.muted=true;v.playsInline=true;v.preload='auto';v.src=objUrl;
 try{await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=rej;setTimeout(rej,4000)});
  let c=document.createElement('canvas'),w=256,h=Math.max(144,Math.round(256*(v.videoHeight||1280)/(v.videoWidth||720)));
  c.width=w;c.height=Math.min(456,h);let x=c.getContext('2d'),out=[];
  for(let i=0;i<n;i++){let t=Math.min(d-.1,(i+.5)*d/n);
   await new Promise(res=>{let done=()=>{v.removeEventListener('seeked',done);res()};
    v.addEventListener('seeked',done);v.currentTime=t;setTimeout(done,2000)});
   x.drawImage(v,0,0,c.width,c.height);
   out.push({t:+t.toFixed(1),data:c.toDataURL('image/jpeg',.6).split(',')[1]})}
  return out}
 catch{return[]}finally{v.removeAttribute('src');v.load()}};
const geminiEditPlan=async()=>{aiBeats=null;let key=store.get();
 if(!key||!cues.length)return false;
 try{let cs=[...cues].sort((a,b)=>a[0]-b[0]),d=tlDur(),frames=await grabFrames();
  let pauses=[];for(let i=1;i<cs.length;i++){let g=cs[i][0]-cs[i-1][1];
   if(g>=.45)pauses.push(cs[i][0].toFixed(1)+'s (gap '+g.toFixed(1)+'s)')}
  let prompt=`You are a short-form video editor. Plan effect beats for a ${d.toFixed(1)}s vertical video.
Transcript cues [start-end text]:\n`+cs.map(c=>'['+c[0].toFixed(1)+'-'+c[1].toFixed(1)+' '+c[2]+']').join('\n')+
`\nPauses (speech gap, next line starts at): ${pauses.join(', ')||'none'}
Frames below are labelled with their timestamp — use them to spot scene/shot changes, face/gesture emphasis, new on-screen object/text.
Rules: hook beat near first line (crash+flash+whoosh). At a pause/topic shift use fade or slide + whoosh (alternate, no zoom or punch). Scene change in frames -> slide/fade+whoosh. Emphasis word/face/gesture -> punch+pop or click. Last line -> ding payoff. Max 1 beat per 2 seconds, max ${Math.max(3,Math.min(12,Math.round(d/4)))} beats, never same effect everywhere.
Return ONLY JSON {"beats":[{"t":seconds,"kind":"hook|pause|scene|emphasis|topic|payoff","zoom":"crash|punch|null","tr":"fade|slide|flash|null","sfx":"whoosh|pop|click|ding|null","why":"3-5 words"}]}`;
  let parts=[];frames.forEach(f=>{parts.push({text:'Frame at '+f.t+'s:'},
   {inlineData:{mimeType:'image/jpeg',data:f.data}})});
  let j=await geminiDirect(key,{prompt,parts});
  let Z=['crash','punch'],T=['fade','slide','flash'],S=['whoosh','pop','click','ding'],
   K=['hook','pause','scene','emphasis','topic','payoff'],out=[],last=-9;
  (Array.isArray(j.beats)?j.beats:[]).map(b=>({t:+b.t,kind:K.includes(b.kind)?b.kind:'emphasis',
    zoom:Z.includes(b.zoom)?b.zoom:null,tr:T.includes(b.tr)?b.tr:null,
    sfx:S.includes(b.sfx)?b.sfx:null,why:String(b.why||'AI beat').slice(0,40)}))
   .filter(b=>isFinite(b.t)&&b.t>=0&&b.t<d&&(b.zoom||b.tr||b.sfx))
   .sort((a,b)=>a.t-b.t).forEach(b=>{if(b.t-last>=1.8&&out.length<12){out.push(b);last=b.t}});
  if(out.length<2)return false;
  aiBeats=out;return true}
 catch(e){console.warn('Gemini edit plan fail, rule fallback:',e);aiBeats=null;return false}};


// --- Editor player (CapCut-style): play/seek/frame/caption-jump/volume/speed/loop/guides/fullscreen ---
const pfmt=t=>{t=isFinite(t)&&t>0?t:0;let m=t/60|0;return m+':'+String(t%60|0).padStart(2,'0')+'.'+(t%1*10|0)},
ptcFmt=t=>{t=Math.max(0,t||0);let f=Math.round(t*30);return [f/108000|0,f/1800%60|0,f/30%60|0,f%30].map(n=>String(n).padStart(2,'0')).join(':')};
let pScrub=false;
const pSync=()=>{let d=isFinite(vid.duration)?vid.duration:0,t=vid.currentTime||0;
 if(!pScrub)$('pseek').value=d?t/d*1000:0;
 let buf=0;try{if(vid.buffered.length)buf=vid.buffered.end(vid.buffered.length-1)}catch{}
 $('pseek').style.setProperty('--p',(d?t/d*100:0)+'%');$('pseek').style.setProperty('--buf',(d?buf/d*100:0)+'%');
 $('pcur').textContent=pfmt(t);$('pdur').textContent=pfmt(d);$('ptc').textContent=ptcFmt(t);
 let pp=$('pplay');pp.textContent=vid.paused?'▶':'⏸';pp.setAttribute('aria-label',vid.paused?'Play':'Pause');
 $('pmute').textContent=vid.muted||!vid.volume?'🔇':vid.volume<.5?'🔉':'🔊';
 if(document.activeElement!=$('pvol'))$('pvol').value=vid.muted?0:vid.volume*100;
 if(document.activeElement!=$('pspeed'))$('pspeed').value=String(vid.playbackRate)};
const pFlash=ic=>{let f=$('pflash');f.textContent=ic;f.classList.remove('show');void f.offsetWidth;f.classList.add('show')};
const pToggle=()=>{if(!file)return;vid.paused?vid.play().catch(()=>{}):vid.pause()};
const pSeekTo=t=>{let d=isFinite(vid.duration)?vid.duration:0;vid.currentTime=Math.min(d||t,Math.max(0,t));pSync()};
const pFrame=n=>{vid.pause();pSeekTo((vid.currentTime||0)+n/30);pFlash(n>0?'|▸':'◂|')};
const pCue=n=>{if(!cues.length)return;let t=vid.currentTime||0,
 c=n>0?cues.find(c=>c[0]>t+.05):[...cues].reverse().find(c=>c[0]<t-.05);
 if(c){pSeekTo(c[0]);pFlash(n>0?'⏭':'⏮')}};
$('pplay').onclick=pToggle;
$('pback').onclick=()=>{pSeekTo(vid.currentTime-5);pFlash('↺5')};
$('pfwd').onclick=()=>{pSeekTo(vid.currentTime+5);pFlash('5↻')};
$('pfprev').onclick=()=>pFrame(-1);$('pfnext').onclick=()=>pFrame(1);
$('pprev').onclick=()=>pCue(-1);$('pnext').onclick=()=>pCue(1);
$('pseek').addEventListener('pointerdown',()=>pScrub=true);
addEventListener('pointerup',()=>{if(pScrub){pScrub=false;pSync()}});
$('pseek').oninput=e=>{let d=isFinite(vid.duration)?vid.duration:0;if(d){vid.currentTime=e.target.value/1000*d;$('pcur').textContent=pfmt(vid.currentTime);$('ptc').textContent=ptcFmt(vid.currentTime);e.target.style.setProperty('--p',e.target.value/10+'%')}};
$('pmute').onclick=()=>{vid.muted=!vid.muted;pSync()};
$('pvol').oninput=e=>{vid.volume=e.target.value/100;vid.muted=!vid.volume;try{localStorage.setItem('cap_vol',vid.volume)}catch{}pSync()};
$('pspeed').onchange=e=>{vid.playbackRate=+e.target.value;try{localStorage.setItem('cap_speed',vid.playbackRate)}catch{}pFlash(e.target.value+'×')};
$('ploop').onclick=e=>{vid.loop=!vid.loop;e.currentTarget.classList.toggle('on',vid.loop);e.currentTarget.setAttribute('aria-pressed',vid.loop);pFlash('🔁')};
$('pguides').onclick=e=>{let g=$('guides');g.hidden=!g.hidden;e.currentTarget.classList.toggle('on',!g.hidden);e.currentTarget.setAttribute('aria-pressed',!g.hidden)};
$('fs').onclick=e=>{e.stopPropagation();document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen().catch(()=>{})};
if(!art){vid.addEventListener('click',()=>{pToggle()});
vid.addEventListener('dblclick',e=>{let r=vid.getBoundingClientRect(),fwd=e.clientX>r.left+r.width/2;pSeekTo(vid.currentTime+(fwd?5:-5));pFlash(fwd?'5↻':'↺5')})}
['play','pause','ended','loadedmetadata','durationchange','seeked','volumechange','ratechange','progress'].forEach(ev=>vid.addEventListener(ev,pSync));
if(!art){vid.addEventListener('play',()=>pFlash('▶'));vid.addEventListener('pause',()=>{if(file)pFlash('⏸')})}
vid.addEventListener('timeupdate',pSync);
vid.addEventListener('volumechange',()=>{try{localStorage.setItem('cap_vol',vid.volume)}catch{}});
vid.addEventListener('ratechange',()=>{try{localStorage.setItem('cap_speed',vid.playbackRate)}catch{}});
try{let v=localStorage.getItem('cap_vol'),sp=localStorage.getItem('cap_speed');
 if(v!==null)vid.volume=Math.min(1,Math.max(0,+v));if(sp)vid.playbackRate=+sp}catch{}
addEventListener('keydown',e=>{if(!file||$('player').hidden||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.activeElement.isContentEditable)return;
 let k=e.key.toLowerCase();
 if(k==' '||k=='k'){e.preventDefault();pToggle()}
 else if(k=='j')pSeekTo(vid.currentTime-5);else if(k=='l')pSeekTo(vid.currentTime+5);
 else if(k==',')pFrame(-1);else if(k=='.')pFrame(1);
 else if(k=='arrowleft'){e.preventDefault();e.shiftKey?pSeekTo(vid.currentTime-1):pFrame(-1)}
 else if(k=='arrowright'){e.preventDefault();e.shiftKey?pSeekTo(vid.currentTime+1):pFrame(1)}
 else if(k=='arrowup'){e.preventDefault();pCue(-1)}else if(k=='arrowdown'){e.preventDefault();pCue(1)}
 else if(k=='m')$('pmute').click();else if(k=='f')$('fs').click()});
pSync();

$('q').oninput=e=>document.querySelectorAll('.cue').forEach(d=>d.style.display=d.children[2].value.toLowerCase().includes(e.target.value.toLowerCase())?'':'none');

// --- Whisper + ASS + FFmpeg pipeline (browser-side, lazy CDN loads) ---
const at=t=>{t=Math.max(0,t);let h=t/3600|0,m=t/60%60|0,s=t%60;return `${h}:${String(m).padStart(2,'0')}:${s.toFixed(2).padStart(5,'0')}`},
ac=h=>'&H00'+h.slice(5,7)+h.slice(3,5)+h.slice(1,3); // #rrggbb -> ASS &HAABBGGRR
function makeASS(){let used=[...new Set([cap.dataset.base||cap.className||'bold',...manual.filter(m=>m.kind=='style').map(m=>m.val),...cues.map(c=>styleAt(c[0]))])];
const styleLine=st=>{let s=capSpec(st),fs=Math.round(s.size),box=s.block?3:1,
out=s.st=='neon'?'&H0066D1FF':s.glow?ac(s.hl):s.block?'&H33000000':'&H00000000',
ow=s.st=='neon'||s.glow?Math.max(3,Math.round(fs*.14)):s.block?Math.max(4,Math.round(fs*.18)):s.stroke?Math.max(3,Math.round(fs*.09)):Math.max(2,Math.round(fs*.06)),
shadow=s.st=='neon'||s.glow||s.block?0:s.chroma?Math.max(2,Math.round(fs*.09)):Math.max(1,Math.round(fs*.05)),
back=s.chroma?ac(s.hl):'&H33000000',font=s.font.startsWith('Georgia')?'Georgia':'Arial',
mv=Math.round(1280*s.pos/100),ml=Math.round(720*.06);
return `Style: Cap_${st},${font},${fs},${ac(s.col)},${ac(s.col)},${out},${back},${s.weight>=700?-1:0},${s.italic?-1:0},0,0,100,100,${Math.round(fs*(s.spacing||0))},0,${box},${ow},${shadow},2,${ml},${ml},${mv},1`};
return `[Script Info]\nTitle: Caption MVP\nScriptType: v4.00+\nPlayResX: 720\nPlayResY: 1280\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n`+used.map(styleLine).join('\n')+`\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`+
cues.flatMap(c=>{let st=styleAt(c[0]),s=capSpec(st),fs=Math.round(s.size),w=capWords(c).map(x=>x.replace(/[\\{}]/g,''));if(!w.length)return[];
let wt=cueWordTimes(c,w);
let fxTag={pop:'\\fscx70\\fscy70\\t(0,180,\\fscx120\\fscy120)',bounce:'\\fscy65\\t(0,150,\\fscy118)\\t(150,300,\\fscy100)',
blur:'\\blur9\\t(0,260,\\blur0)',blurslide:'\\blur9\\fsp24\\t(0,260,\\blur0\\fsp0)',slide:'\\fsp28\\t(0,220,\\fsp0)',
glow:'\\blur7',shake:'\\frz-4\\t(0,80,\\frz4)\\t(80,170,\\frz0)',fade:'\\fad(220,0)'}[s.fx]||'';
return w.map((_,k)=>`Dialogue: 0,${at(wt[k][0])},${at(k==w.length-1?c[1]:wt[k][1])},Cap_${st},,0,0,0,,{\\pos(${Math.round(360+720*(s.x||0)/100)},${Math.round(1280*(1-s.pos/100))})}`+
w.map((x,i)=>i==k?`{\\alpha&H00&\\1c${ac(s.hl)}&${s.activeScale?'\\fscx118\\fscy118':'\\fscx112\\fscy112'}${s.underline?'\\u1':''}${fxTag}}${x}{\\alpha&H${s.alpha?'8C':'00'}&\\1c${ac(s.col)}&\\fscx100\\fscy100\\u0\\blur0\\frz0\\fsp${Math.round(fs*(s.spacing||0))}}`:(s.alpha?'{\\alpha&H8C&}':'')+x).join(' '))}).join('\n')+'\n'}

const loadJS=src=>new Promise((res,rej)=>{let s=document.createElement('script');
s.src=src;s.onload=res;s.onerror=()=>rej(Error('Engine load fail. Dobara try karo.'));document.head.append(s)});

// MP4 effects: piecewise ffmpeg expr sirf beats par (T = time token), beech me scale 1 / koi transition nahi
const ffPiece=(list,fn,fb)=>{let e=fb;for(let i=list.length-1;i>=0;i--){
 let a=list[i].t.toFixed(2),b=(list[i].t+1.1).toFixed(2);
 e=`if(between(T,${a},${b}),${fn(a,list[i])},${e})`}return e};
const ffVf=()=>{let bs=beats(),zb=bs.filter(b=>b.zoom),tb=bs.filter(b=>b.tr),vf,W=EW,H=EH,F=EFPS;
 if(!zb.length)vf=`scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=${F}`;
 else{let z=ffPiece(zb,(a,b)=>b.zoom=='crash'
   ?`1+0.25*min(1,(T-${a})/0.12)*(1-min(1,max(0,T-${a}-0.35)/0.65))`
   :`1+0.12*min(1,(T-${a})/0.25)*(1-min(1,max(0,T-${a}-0.45)/0.6))`,'1').replace(/T/g,'(on/'+F+')');
  // zoom ke liye sirf 1.5x pre-scale (pehle 2x=1440x2560, wahi memory spike tha)
  vf=`scale=${W*3/2|0}:${H*3/2|0}:force_original_aspect_ratio=increase,crop=${W*3/2|0}:${H*3/2|0},setsar=1,fps=${F},zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${F}`}
 let fb=tb.filter(b=>b.tr=='fade'||b.tr=='flash'),sb=tb.filter(b=>b.tr=='slide');
 if(fb.length){let br=ffPiece(fb,(a,b)=>`${b.tr=='flash'?'':'-'}0.85*max(0,1-(T-${a})/0.28)`,'0').replace(/T/g,'t');
  vf+=`,eq=brightness='${br}':eval=frame`}
 if(sb.length){let cx=ffPiece(sb,a=>`36+58*max(0,1-(T-${a})/0.28)`,'36').replace(/T/g,'t');
  vf+=`,pad=${EW+72}:${EH}:36:0:black,crop=${EW}:${EH}:x='${cx}':y=0`}
 return vf+',subtitles=caps.ass'};
const geminiVoiceBuf=async(off)=>{let key=store.get();if(!key||!cues.length)return null;
 let r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent',{method:'POST',
  headers:{'content-type':'application/json','x-goog-api-key':key},
  body:JSON.stringify({contents:[{parts:[{text:'Say clearly: '+cues.map(c=>c[2]).join('. ')}]}],
   generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Kore'}}}}})});
 if(!r.ok)throw Error('TTS '+r.status);let j=await r.json();
 let b64=j.candidates?.[0]?.content?.parts?.find(x=>x.inlineData)?.inlineData?.data;if(!b64)throw Error('TTS khaali');
 let bin=atob(b64),n=bin.length/2,buf=off.createBuffer(1,n,24000),d=buf.getChannelData(0);
 for(let i=0;i<n;i++){let v=bin.charCodeAt(i*2)|(bin.charCodeAt(i*2+1)<<8);d[i]=(v>32767?v-65536:v)/32768}return buf};
const makeSfxWav=async()=>{let dur=vid.duration||Math.max(...cues.map(c=>c[1])),SR=22050,
 off=new OfflineAudioContext(1,Math.ceil(SR*dur),SR); // sirf SFX track, mono — original audio ffmpeg amix karega
 beats().forEach(b=>{if(b.sfx)playSfx(b.sfx,off,off.destination,b.t+.01)});
 if(cfg.voice){try{let vb=await geminiVoiceBuf(off);
   if(vb){let src=off.createBufferSource();src.buffer=vb;let g=off.createGain();g.gain.value=.9;
    src.connect(g);g.connect(off.destination);src.start(cues[0]?cues[0][0]:0);say('🎙 Voice export me mix ho raha hai (Gemini TTS)')}
   else say('🎙 Voice preview me hai — export voice ke liye Settings me Gemini key chahiye')}
  catch(e){console.warn('voice TTS fail',e);say('🎙 Voice export nahi hua — video bina voiceover banega, preview voice on hai')}}
 let r=await off.startRendering(),n=r.length,b=new ArrayBuffer(44+n*2),v=new DataView(b),
 ws=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
 ws(0,'RIFF');v.setUint32(4,36+n*2,true);ws(8,'WAVEfmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,SR,true);v.setUint32(28,SR*2,true);
 v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,n*2,true);
 let L=r.getChannelData(0);
 for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,L[i]))*32767,true);
 return new Uint8Array(b)};
let ffm,fflog='',ffLoading=null;
const ensureFF=async()=>{if(ffm)return;if(ffLoading)return ffLoading;
 ffLoading=(async()=>{await loadJS('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/ffmpeg.js');
 await loadJS('https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/umd/index.js');
 let f=new FFmpegWASM.FFmpeg();
 f.on('log',({message})=>fflog=(fflog+'\n'+message).slice(-3000));
 f.on('progress',({progress})=>{if(progress>=0&&progress<=1){$('prog').textContent='MP4 ban raha hai… '+(progress*100|0)+'%';eprog(35+progress*55,'MP4 render ho raha hai…','Captions burn ho rahe hain, tab band mat karo')}});
 let tb=FFmpegUtil.toBlobURL,core='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';
 await f.load({classWorkerURL:await tb('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/814.ffmpeg.js','text/javascript'),
  coreURL:await tb(core+'/ffmpeg-core.js','text/javascript'),
  wasmURL:await tb(core+'/ffmpeg-core.wasm','application/wasm')});
 ffm=f})();
 try{await ffLoading}catch(e){ffLoading=null;throw e}};
$('final').onclick=async()=>{if(!file)return say('Pehle video upload karo');
if(!cues.length)return say('Captions abhi nahi hain — pehle transcribe karo');
$('final').disabled=true;fflog='';epT0=Date.now();epShown=epTarget=0;let fok=false;
vid.pause();decoded=null;audioBlob=null; // transcribe ke bade buffers export se pehle free
let esize=pickExport();
eprog(5,'Final video shuru…','Chosen style me captions burn honge · '+esize);
let hw=hwMp4();
if(hw&&(vid.duration||0)>45){ // lambi clip: native/hardware encoder realtime, WASM se fast
 try{say('MP4 native encoder se ban raha hai… tab band mat karo');
  eprog(10,'MP4 native encoder…','Hardware try ho raha hai · '+esize);
  await burnWebM(hw);$('final').disabled=false;return true}
 catch(e){console.warn('native mp4 fail, ffmpeg fallback:',e);epShown=epTarget=5}}
try{if(!ffm){say('Final video engine loading… pehli baar ~31MB, thoda wait karo');
 $('prog').textContent='Loading…';eprog(12,'Engine loading…','Pehli baar ~31MB load hoga')}
 await ensureFF();
 say('MP4 final video ban raha hai… tab band mat karo');
 eprog(28,'Video taiyaar kar raha hai…','Chosen caption style apply ho raha hai · '+esize);
 let ext=(file.name.match(/\.(mp4|mov|webm|mkv|avi|m4v)$/i)||['','.mp4'])[0].toLowerCase()||'.mp4';
 for(let f of['in'+ext,'caps.ass','sfx.wav','out.mp4'])try{await ffm.deleteFile(f)}catch{}
 await ffm.writeFile('in'+ext,await FFmpegUtil.fetchFile(file));
 await ffm.writeFile('caps.ass',new TextEncoder().encode(makeASS()));
 let hasSfx=beats().some(b=>b.sfx)||cfg.voice;
 if(hasSfx)await ffm.writeFile('sfx.wav',await makeSfxWav());
 let vf=ffVf(),args=['-y','-i','in'+ext,...(hasSfx?['-i','sfx.wav']:[])];
 if(hasSfx)args.push('-filter_complex',`[0:v]${vf}[v];[0:a][1:a]amix=inputs=2:duration=first:dropout_transition=0[a]`,
  '-map','[v]','-map','[a]');
 else args.push('-map','0:v:0','-map','0:a?','-vf',vf);
 args.push('-c:v','libx264','-preset','ultrafast','-crf','28','-pix_fmt','yuv420p',
  '-tune','zerolatency','-g','48','-bf','0','-x264-params','threads='+Math.min(4,Math.max(2,navigator.hardwareConcurrency||2))+':rc-lookahead=0:sync-lookahead=0','-c:a','aac','-b:a','80k','out.mp4');
 let code=await ffm.exec(args);
 if(code&&hasSfx){ // original audio track na ho to amix fail — sirf SFX audio se retry
  code=await ffm.exec(['-y','-i','in'+ext,'-i','sfx.wav','-map','0:v:0','-map','1:a','-vf',vf,
   '-c:v','libx264','-preset','ultrafast','-crf','28','-pix_fmt','yuv420p',
   '-tune','zerolatency','-g','48','-bf','0','-x264-params','threads='+Math.min(4,Math.max(2,navigator.hardwareConcurrency||2))+':rc-lookahead=0:sync-lookahead=0','-c:a','aac','-b:a','80k','-shortest','out.mp4'])}
 if(code)throw Error('Video nahi bana. Dobara try karo.');
 for(let f of['in'+ext,'caps.ass','sfx.wav'])try{await ffm.deleteFile(f)}catch{} // out copy se pehle FS free
 let data=await ffm.readFile('out.mp4');
 if(!data||data.byteLength<1000)throw Error('Video nahi bana. Dobara try karo.');
 let blob=new Blob([data.buffer],{type:'video/mp4'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='captioned.mp4';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 $('prog').textContent='✅ Downloaded captioned.mp4 ('+(blob.size/1048576).toFixed(1)+' MB)';
 eprog(100,'✓ Downloaded','captioned.mp4 ('+(blob.size/1048576).toFixed(1)+' MB) ready hai','done');
 fok=true;say('✅ Final video downloaded — captioned.mp4 ('+(blob.size/1048576).toFixed(1)+' MB)')}
catch(e){console.warn('MP4 export:',e,fflog);
 if(ffm){try{ffm.terminate()}catch{} ffm=null;ffLoading=null} // WebM fallback se pehle WASM memory free, warna do heavy ek saath
 say('MP4 skip — WebM final video bana raha hai…');
 $('prog').textContent='WebM final video ban raha hai…';
 eprog(10,'WebM render shuru…','MP4 nahi bana, WebM me wahi chosen style milega');
 try{await burnWebM();fok=true}
 catch(e2){$('prog').textContent='❌ Final video nahi bana';
  eprog(100,'✕ Final video fail','','err');
  say('❌ '+shortErr(e2)+' .srt download kar lo.')}}
if(ffm){try{ffm.terminate()}catch{} ffm=null;ffLoading=null}
$('final').disabled=false;return fok};


// Settings: user Gemini key, localStorage only (like CareerMatch)
const store={get(){try{return localStorage.getItem('cap_gemini_key')}catch{return null}},
 set(v){try{localStorage.setItem('cap_gemini_key',v);return true}catch{return false}},
 del(){try{localStorage.removeItem('cap_gemini_key')}catch{}}};
const keyState=()=>$('keystate').textContent=store.get()?'✅ Key saved in this browser.':'No key saved — Gemini transcribe/enhance ke liye key add karo.';
$('gear').onclick=()=>{let s=$('settings');s.hidden=!s.hidden;$('gear').setAttribute('aria-expanded',!s.hidden);if(!s.hidden)$('apikey').focus();keyState()};
$('savekey').onclick=()=>{const k=$('apikey').value.trim();
 if(!k)return $('keystate').textContent='Paste a key first.';
 if(!store.set(k))return $('keystate').textContent='Browser blocked storage — key not saved.';
 $('apikey').value='';keyState()};
$('apikey').onkeydown=e=>{if(e.key==='Enter')$('savekey').click()};
$('clearkey').onclick=()=>{store.del();$('apikey').value='';keyState()};
const modelState=()=>$('modelstate').textContent='Model: '+$('gmodel').value+' · Fallback: '+$('gfallback').value+' — high demand/fail par fallback auto try hoga.';
$('gmodel').value=gModel('cap_gemini_model','gemini-2.5-flash');
$('gfallback').value=gModel('cap_gemini_fallback','gemini-3.5-flash-lite');try{localStorage.setItem('cap_gemini_model',$('gmodel').value);localStorage.setItem('cap_gemini_fallback',$('gfallback').value)}catch{}modelState(); // purana 2.5-flash-lite saved -> 3.5 migrate
$('gmodel').onchange=e=>{try{localStorage.setItem('cap_gemini_model',e.target.value)}catch{}modelState();say('✅ Gemini model saved: '+e.target.value)};
$('gfallback').onchange=e=>{try{localStorage.setItem('cap_gemini_fallback',e.target.value)}catch{}modelState();say('✅ Fallback model saved: '+e.target.value)};

// Groq Whisper: user key localStorage only, audio extracted in browser, direct to Groq
const gstore={get(){try{return localStorage.getItem('cap_groq_key')}catch{return null}},
 set(v){try{localStorage.setItem('cap_groq_key',v);return true}catch{return false}},
 del(){try{localStorage.removeItem('cap_groq_key')}catch{}}};
const groqState=()=>$('groqstate').textContent=gstore.get()?'✅ Groq key saved in this browser.':'No Groq key saved — add one to use Groq Whisper.';
$('gear').addEventListener('click',groqState);
$('savegroq').onclick=()=>{const k=$('groqkey').value.trim();
 if(!k)return $('groqstate').textContent='Paste a Groq key first.';
 if(!gstore.set(k))return $('groqstate').textContent='Browser blocked storage — key not saved.';
 $('groqkey').value='';groqState()};
$('groqkey').onkeydown=e=>{if(e.key==='Enter')$('savegroq').click()};
$('cleargroq').onclick=()=>{gstore.del();$('groqkey').value='';groqState()};
let gpTimer,gpT0;
let epT0;
let liveProg,liveTimer;
// Player ke neeche wali status line hamesha live: jo ho raha hai wahi dikhe
const liveLine=()=>{if(!liveProg)return;let{pre,t0,pct,label,step,cls}=liveProg;
 let what=/enhance/i.test(label)?'Transcription':pre=='e'?'Final video':'Caption';
 let state=cls=='done'?what+' is done ✓':cls=='err'?what+' fail ✕':what+' is generating…';
 let el=t0?' · '+((Date.now()-t0)/1e3).toFixed(0)+'s':'';
 let m=state+' — '+label+' '+pct+'%'+(step?' · '+step:'')+el;
 let k=cls=='done'?'ok':cls=='err'?'err':'work';
 for(let id of['status','status2']){let e=$(id);if(e){e.textContent=m;e.dataset.k=k}}
 $('skel').style.display=k=='work'?'block':'none'};
const progBar=(pre,t0,pct,label,step,cls='')=>{let p=$(pre+'prog');if(!p)return;p.hidden=false;p.className=cls;
 pct=Math.max(0,Math.min(100,Math.round(pct)));p.setAttribute('aria-valuenow',pct);
 $(pre+'pfill').style.width=pct+'%';$(pre+'ppct').textContent=pct+'%';
 $(pre+'plabel').textContent=label;$(pre+'pstep').textContent=step+(t0?' · '+((Date.now()-t0)/1e3).toFixed(0)+'s':'');
 liveProg={pre,t0,pct,label,step,cls};liveLine();if(typeof ocSync=='function')ocSync(pre,pct,cls);
 clearInterval(liveTimer);
 if(cls!='done'&&cls!='err')liveTimer=setInterval(liveLine,500)}; // elapsed har 0.5s tick
const gprog=(pct,label,step,cls='')=>progBar('g',gpT0,pct,label,step,cls);
let epShown=0,epTarget=0,epTimer,epLabel='',epStep='';
const eprog=(pct,label,step,cls='')=>{epLabel=label;epStep=step;
 if(cls){clearInterval(epTimer);epShown=epTarget=pct;return progBar('e',epT0,pct,label,step,cls)}
 epTarget=Math.max(epTarget,pct); // kabhi peeche nahi
 clearInterval(epTimer);epTimer=setInterval(()=>{ // jumpy encoder % ko smooth glide karo
  epShown+=Math.max(.4,(epTarget-epShown)*.25);if(epShown>=epTarget){epShown=epTarget;clearInterval(epTimer)}
  progBar('e',epT0,epShown,epLabel,epStep)},120);
 progBar('e',epT0,epShown,epLabel,epStep)};
const groqUpload=(fd,key)=>new Promise((res,rej)=>{let x=new XMLHttpRequest();
 x.open('POST','https://api.groq.com/openai/v1/audio/transcriptions');
 x.setRequestHeader('Authorization','Bearer '+key);
 x.upload.onprogress=e=>{if(e.lengthComputable)gprog(20+40*e.loaded/e.total,'Groq uploading…','Audio Groq ko bhej raha hai')};
 x.onload=()=>{clearInterval(gpTimer);let j;try{j=JSON.parse(x.responseText)}catch{j={}}
  x.status>=200&&x.status<300?res(j):rej(Error(j.error?.message||j.error||('Groq '+x.status)))};
 x.onerror=()=>{clearInterval(gpTimer);rej(Error('Network fail. Internet check karo.'))};
 x.send(fd);let p=60;gpTimer=setInterval(()=>{p=Math.min(90,p+1);
  gprog(p,'Groq transcribing…','Natural language me likh raha hai, translate nahi')},700)});
const renderAnalysis=a=>{let box=$('analysis');if(!a)return;
 if(typeof a=='string')a={tip:a};
 let meta=[['hook','🎯','Hook'],['fillers','🗣','Filler words'],['silences','✂️','Silences / cuts'],['tip','💡','Tip']];
 box.innerHTML='<h4 class=sub>Gemini analysis</h4><div class=acards>'+meta.filter(([k])=>a[k]).map(([k,ic,label])=>{
  let v=String(a[k]),score=k=='hook'?(v.match(/\d+(?:\.\d+)?\s*\/\s*10|\d+\s*%/)||[])[0]:'';
  return `<div class="acard a-${k}"><small>${ic} ${label}</small>${score?`<b class=ascore>${esc(score)}</b>`:''}<p>${esc(v)}</p></div>`}).join('')+'</div>';
 box.hidden=false};
const engineName=()=>$('engine').value=='groq'?'Groq':'Gemini';
$('engine').onchange=()=>$('transcribe').textContent='✦ '+engineName()+' transcribe — natural language, word timestamps';
const fakeProg=(from,to,label,step)=>{let p=from;clearInterval(gpTimer);
 gpTimer=setInterval(()=>{p=Math.min(to,p+1);gprog(p,label,step)},700)};
const geminiFlow=async()=>{const key=store.get();
 if(!key){$('settings').hidden=false;keyState();$('apikey').focus();say('Add your Gemini API key in Settings first');return false}
 $('transcribe').disabled=true;gpT0=Date.now();
 try{gprog(5,'Gemini shuru…','Audio extract kar raha hai (no realtime play)');
  let a;try{a=await audioOnly()}catch{a=file}
  if(a.size>18e6)throw Error('Clip bada hai. Chhoti clip try karo.');
  gprog(20,'Gemini uploading…','Audio Gemini ko bhej raha hai');say('Gemini transcribing…');
  fakeProg(20,90,'Gemini transcribing…','Natural language me likh raha hai, translate nahi');
  let lang=$('glang').value,langTxt=lang=='en'?'English me, jaise bola gaya hai':lang=='hi'?'Hindi/Hinglish natural language me, jaise bola gaya hai, English me translate mat karo, English words English me rakho':'original natural language me, translate mat karo';
  let j=await geminiDirect(key,{parts:[{inlineData:{mimeType:a.type||'audio/wav',data:await b64(a)}}],
   prompt:`Transcribe this audio ${langTxt}. Return ONLY JSON: {"cues":[[startSeconds,endSeconds,"text"],...],"analysis":{"hook":"score+tip","fillers":"filler words found","silences":"cut suggestions","tip":"one improvement"}}. Short cues, accurate start/end seconds, exact spoken words.`});
  clearInterval(gpTimer);gprog(92,'Gemini done','Captions bana raha hai');
  cues=(j.cues||[]).map(c=>[+c[0]||0,+c[1]||(+c[0]||0)+2,String(c[2]||'').trim()]).filter(c=>c[2]&&c[1]>c[0]);
  if(!cues.length)throw Error('No captions mile. Dobara try karo.');
  words=[];regroup();
  renderAnalysis(j.analysis);
  gprog(100,'✓ Done','Gemini transcription complete','done');
  say('Gemini done: '+cues.length+' lines'+(j.analysis?' + analysis':''));$('transcribe').disabled=false;return true}
 catch(e){clearInterval(gpTimer);gprog(100,'✕ Gemini fail','','err');say('❌ '+shortErr(e))}
 $('transcribe').disabled=false;return false};
const enhanceFlow=async()=>{if(!cues.length){say('Pehle transcribe karo');return false}
 const key=store.get();
 if(!key){$('settings').hidden=false;keyState();$('apikey').focus();say('Add your Gemini API key in Settings first');return false}
 $('enhance').disabled=true;gpT0=Date.now();
 try{gprog(10,'Gemini enhance…','Spelling, punctuation, clean kar raha hai');say('Gemini enhancing transcription…');
  fakeProg(10,90,'Gemini enhance…','Natural language same, timings preserve');
  let j=await geminiDirect(key,{prompt:`Enhance these caption lines: fix spelling and punctuation, clean filler spacing, keep the SAME natural language (Hinglish stays Hinglish, do NOT translate), keep meaning and roughly same words. Return ONLY JSON {"lines":["..."]} with EXACTLY ${cues.length} lines in same order. Lines:\n`+cues.map((c,i)=>i+': '+c[2]).join('\n')});
  clearInterval(gpTimer);
  if(!Array.isArray(j.lines)||j.lines.length!=cues.length)throw Error('Result gadbad. Dobara try karo.');
  let oldWt=cues.map(c=>cueWordTimes(c,c[2].split(/\s+/).filter(Boolean)));
  cues=cues.map((c,i)=>[c[0],c[1],String(j.lines[i]).trim()||c[2]]);
  // Word highlight ke real timestamps enhance ke baad bhi rakho (word count same ho to)
  let nw=[],wOk=true;cues.forEach((c,i)=>{let ws=c[2].split(/\s+/).filter(Boolean);
   if(ws.length!=oldWt[i].length)wOk=false;
   ws.forEach((x,k)=>nw.push([oldWt[i][k]?oldWt[i][k][0]:c[0],oldWt[i][k]?oldWt[i][k][1]:c[1],x]))});
  words=wOk?nw:[];render();
  gprog(100,'✓ Enhanced','Transcription enhanced by Gemini, timings same','done');
  say('✅ Transcription enhanced by Gemini — '+cues.length+' lines, timings same');$('enhance').disabled=false;return true}
 catch(e){clearInterval(gpTimer);gprog(100,'✕ Enhance fail','','err');say('❌ '+shortErr(e))}
 $('enhance').disabled=!cues.length;return false};
$('enhance').onclick=enhanceFlow;
const groqFlow=async()=>{if(!file){say('Upload video first');return false}
 const key=gstore.get();
 if(!key){$('settings').hidden=false;groqState();$('groqkey').focus();say('Add your Groq API key in Settings first');return false}
 $('transcribe').disabled=true;gpT0=Date.now();
 try{gprog(5,'Groq shuru…','Audio extract kar raha hai (no realtime play)');
  let a;try{a=await audioOnly()}catch{a=file}
  gprog(20,'Groq ready','Audio ready — upload shuru');
  say('Groq Whisper transcribing…');
  let fd=new FormData();
  if(a.size>25e6)throw Error('Clip bada hai. Chhoti clip try karo.');
  fd.append('file',a,a===file?file.name:'audio.'+(a.type.includes('wav')?'wav':a.type.includes('mp4')?'m4a':'webm'));
  fd.append('model','whisper-large-v3-turbo');
  fd.append('response_format','verbose_json');
  fd.append('temperature','0');
  // Natural original language: language force (default hi) + anti-translate prompt.
  // Bina iske Whisper Hinglish ko English me translate kar deta hai.
  let lang=$('glang').value;if(lang)fd.append('language',lang);
  fd.append('prompt',lang=='en'
   ?'Transcribe the speech exactly as spoken in English. Do not translate.'
   :'Ye audio Hindi Hinglish me hai, usi natural language me transcribe karo, English me translate mat karo. Jaise bola gaya hai waise hi likho: aaj hum is topic par baat karenge, ye bahut important hai, samajh aa raha hai na. English words English me hi rakho, jaise video, content, caption.');
  fd.append('timestamp_granularities[]','word');
  fd.append('timestamp_granularities[]','segment');
  let j=await groqUpload(fd,key);
  gprog(92,'Groq done','Captions bana raha hai');
  cues=[];words=[];
  if(j.words?.length){words=j.words.map(w=>[w.start,w.end,w.word.trim()]).filter(w=>w[2]);regroup()}
  else if(j.segments?.length){cues=j.segments.map(s=>[s.start,s.end,(s.text||'').trim()]).filter(c=>c[2]);regroup()}
  else if(j.text){$('tx').value=j.text;$('make').click()}
  if(!cues.length)throw Error('No captions mile. Dobara try karo.');
  gprog(96,'Gemini analyze…','Groq transcript par analysis');
  say('Groq done: '+cues.length+' lines — Gemini analyze kar raha…');
  try{let j=await geminiAnalyze(cues.map(c=>c[2]).join(' '));
   renderAnalysis(j.analysis);
   gprog(100,'✓ Done','Groq transcription + Gemini analysis complete','done');
   say('Groq + Gemini done: '+cues.length+' lines + analysis')}
  catch(e){gprog(100,'✓ Groq done','Captions ready — analysis skip','done');
   say('Groq done: '+cues.length+' lines. Analysis skip.')}
  $('transcribe').disabled=false;return true}
 catch(e){clearInterval(gpTimer);gprog(100,'✕ Groq fail','','err');say('❌ '+shortErr(e))}
 $('transcribe').disabled=false;return false};
const engLabel=()=>$('transcribe').textContent='✦ '+($('engine').value=='groq'?'Groq':'Gemini')+' transcribe — natural language, word timestamps';$('engine').onchange=engLabel;engLabel();
$('transcribe').onclick=()=>$('engine').value=='groq'?groqFlow():geminiFlow();

// One Click AI Edit: live checklist, har step ek-ek tick
let ocTimer;
const OCSTEPS=['Transcribing…','Enhancing transcription…','Caption template lag raha hai — Hormozi ready template','Gemini edit plan — pauses + frames dekh raha hai…','Timeline captions ready kar rahe hain…','Exporting final video…','Ready to download'];
const ocRender=()=>{$('ocsteps').innerHTML=OCSTEPS.map((t,i)=>'<li data-i='+i+'><i>○</i><span>'+(i+1)+'/7 '+t+'</span></li>').join('')};
const ocStep=(i,state)=>{let li=$('ocsteps').children[i];if(!li)return;li.className=state;
 li.querySelector('i').textContent=state=='done'?'✓':state=='err'?'✕':state=='skip'?'◌':'';
 if(state=='active')$('oclabel').textContent=(i+1)+'/7 '+OCSTEPS[i]};
let ocActive=false,ocRange=null,ocShown=0;
const ocProg=(pct,label,cls='')=>{let p=$('ocpop');p.hidden=false;p.className='show '+cls;
 pct=Math.max(0,Math.min(100,Math.round(pct)));ocShown=Math.max(cls?0:ocShown,pct);if(cls)ocShown=pct;
 $('ocfill').style.width=ocShown+'%';$('ocpct').textContent=ocShown+'%';$('octrack').setAttribute('aria-valuenow',ocShown);
 if(label)$('oclabel').textContent=label;clearInterval(ocTimer)};
// Real %: transcribe/enhance (gprog) aur export (eprog) ke asli pct ko overall me map karo, fake timer nahi
const ocSync=(pre,pct,cls)=>{if(!ocActive||!ocRange||ocRange[2]!=pre)return;
 let[from,to]=ocRange;ocProg(from+(to-from)*Math.min(100,pct)/100)};
const ocWait=(from,to,pre='g')=>{ocRange=[from,to,pre];ocProg(from)};
addEventListener('beforeunload',e=>{if(ocActive){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(ocActive&&document.hidden)$('ocpop').classList.add('warnflash')});
const ocPause=ms=>new Promise(r=>setTimeout(r,ms));
// Snake mini game (One Click wait ke time, ChatGPT-style): chhota canvas,
// 150ms tick sirf running me, stop par interval clear — export slow nahi hoga
let ocgScore=0,ocgTimer=null;
const ocgStart=()=>{ocgScore=0;$('ocgscore').textContent=0;$('ocgame').hidden=false;
 const cv=$('ocsnake'),ctx=cv.getContext('2d'),W=24,H=10,C=cv.width/W;
 let sn=[{x:8,y:5},{x:7,y:5},{x:6,y:5}],dir={x:1,y:0},next=dir,food={x:16,y:5};
 const place=()=>{do{food={x:Math.random()*W|0,y:Math.random()*H|0}}while(sn.some(p=>p.x==food.x&&p.y==food.y))};
 const draw=()=>{ctx.fillStyle='#0b0b14';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.strokeStyle='#ffffff1f';ctx.beginPath();for(let i=1;i<W;i++){ctx.moveTo(i*C,0);ctx.lineTo(i*C,cv.height)}for(let i=1;i<H;i++){ctx.moveTo(0,i*C);ctx.lineTo(cv.width,i*C)}ctx.stroke();
  ctx.fillStyle='#ff3d68';ctx.beginPath();ctx.arc((food.x+.5)*C,(food.y+.5)*C,C*.36,0,7);ctx.fill();
  sn.forEach((p,i)=>{ctx.fillStyle=i?'#22c55e':'#facc15';ctx.fillRect(p.x*C+1,p.y*C+1,C-2,C-2)})};
 const turn=(x,y)=>{if(dir.x!=-x||dir.y!=-y)next={x,y}};
 cv.onpointerdown=e=>{cv._x=e.clientX;cv._y=e.clientY};
 cv.onpointerup=e=>{let dx=e.clientX-cv._x,dy=e.clientY-cv._y;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;
  Math.abs(dx)>Math.abs(dy)?turn(dx>0?1:-1,0):turn(0,dy>0?1:-1)};
 cv._turn=turn;place();draw();clearInterval(ocgTimer);
 ocgTimer=setInterval(()=>{dir=next;let head={x:sn[0].x+dir.x,y:sn[0].y+dir.y};
  if(head.x<0||head.y<0||head.x>=W||head.y>=H||sn.some(p=>p.x==head.x&&p.y==head.y)){
   sn=[{x:8,y:5},{x:7,y:5},{x:6,y:5}];dir=next={x:1,y:0};place();draw();return}
  sn.unshift(head);
  if(head.x==food.x&&head.y==food.y){ocgScore++;$('ocgscore').textContent=ocgScore;place()}else sn.pop();
  draw()},150)};
const ocgStop=()=>{clearInterval(ocgTimer);ocgTimer=null;$('ocgame').hidden=true};
addEventListener('keydown',e=>{if($('ocgame').hidden)return;
 let k=e.key.toLowerCase(),m={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}[k];
 if(m&&$('ocsnake')._turn){e.preventDefault();e.stopPropagation();$('ocsnake')._turn(m[0],m[1])}},true);
$('occlose').onclick=$('ocok').onclick=()=>{$('ocsummary').hidden=true;$('oneclick').focus()};addEventListener('keydown',e=>{if(e.key!='Escape')return;if(!$('ocsummary').hidden)$('ocok').click();else if(!$('settings').hidden)$('gear').click()});
$('oneclick').onclick=async()=>{if(!file)return say('Pehle video upload karo');
 let btn=$('oneclick');btn.disabled=true;ocActive=true;document.body.classList.add('oc-running');ocShown=0;ocRender();$('ocsummary').hidden=true;
 // Sab auto defaults: purane manual clips/position/words setting carry nahi hogi —
 // full timeline real captions, drag default center position, 3 words, word highlight, fast export
 manual=[];aiBeats=null;selClip=null;cfg.wps=3;cfg.x=0;cfg.pos=14;cfg.fx='auto';capPosSave();style();
 let wpsEl=$('tlwps');if(wpsEl)wpsEl.value='3';ocgStart();
 try{ocStep(0,'active');ocWait(5,40);
  let ok=await($('engine').value=='groq'?groqFlow():geminiFlow());
  if(!ok||!cues.length){ocStep(0,'err');ocProg(100,'1/7 ✕ Transcribe fail — Settings/API key check karo','err');
   ocActive=false;ocRange=null;setTimeout(()=>{$('ocpop').hidden=true;ocgStop();document.body.classList.remove('oc-running')},3500);btn.disabled=false;return}
  ocStep(0,'done');
  ocStep(1,'active');ocWait(45,65);
  let enh=store.get()?await enhanceFlow():false;
  ocStep(1,enh?'done':'skip');
  ocStep(2,'active');ocProg(72);
  applyReady('hormozi',1); // One Click auto: ready template khud lagega
  await ocPause(450);ocStep(2,'done');
  ocStep(3,'active');ocProg(80);
  cfg.zoom='auto';cfg.trans='fade';cfg.sfx='pop';manual=manual.filter(m=>m.kind!='effect');manual.push({t:0,kind:'effect',val:'auto',full:1});
  ['zoom','trans','sfx'].forEach(k=>{try{localStorage.setItem('cap_'+k,cfg[k])}catch{}});
  let aiPlan=await geminiEditPlan();await detectScenes(); // scene change whoosh sync // fail -> rule beats fallback, rukta nahi
  if(vid.paused)vfxFrame();
  ocStep(3,'done');
  ocStep(4,'active');ocProg(86);render();
  let tl=$('cues').closest('details');if(tl)tl.open=true;
  await ocPause(450);ocStep(4,'done');
  $('final').disabled=false;$('final').classList.add('ready');
  let ex=$('exportCard');if(ex)ex.open=true;
  ocStep(5,'active');ocWait(86,99,'e');
  let fok=await $('final').onclick();
  ocStep(5,fok?'done':'err');
  ocStep(6,fok?'active':'err');ocProg(100);
  await ocPause(350);
  ocStep(6,fok?'done':'err');
  ocProg(100,fok?'7/7 ✓ Ready to download — auto download ho gaya':'7/7 ✕ Download fail — .srt try karo',fok?'done':'err');
  if(fok)say('✅ One Click AI Edit done — Final video auto download ho gaya');
  $('occhecks').innerHTML=['✓ Transcribe done — '+cues.length+' caption lines',enh?'✓ Gemini enhance done':'◌ Enhance skip (key nahi)','✓ Hormozi ready template + word highlight — poori timeline auto',aiPlan?'✓ Gemini edit plan — pauses + frames se '+aiBeats.length+' beats (fade/slide/zoom/SFX)':'◌ Gemini plan nahi bana — rule beats fallback lage',sceneBeats.length?'✓ Scene-change SFX sync — ~3 jagah alag SFX whoosh/pop/ding (preview = export)':'◌ Scene change nahi mila — caption beats par pop/click','✓ Timeline captions ready — real captions poori timeline, '+cues.length+' lines',fok?'✓ Fast export done':'✕ Export fail',fok?'✓ Ready to download — auto download ho gaya':'✕ Download fail — .srt try karo',...(ocgScore?['🐍 Snake game score: '+ocgScore]:[])].map(x=>'<li>'+x+'</li>').join('');
  ocActive=false;ocRange=null;setTimeout(()=>{$('ocpop').hidden=true;ocgStop();document.body.classList.remove('oc-running');$('ocsummary').hidden=false;$('ocok').focus()},900)}
 catch(e){ocActive=false;ocRange=null;ocProg(100,'✕ '+shortErr(e),'err');setTimeout(()=>{$('ocpop').hidden=true;ocgStop();document.body.classList.remove('oc-running')},3500)}
 btn.disabled=false};


// --- Video AI Agent chatbot: prompt bolo, agent template/effect/SFX/words/position khud apply kare.
// Gemini key (Settings, localStorage) ho to Gemini plan banata hai; bina key / fail par local Hinglish parser.
const AG_COLORS={yellow:'#facc15',peela:'#facc15',white:'#ffffff',safed:'#ffffff',red:'#ef4444',laal:'#ef4444',green:'#22c55e',hara:'#22c55e',blue:'#38bdf8',neela:'#38bdf8',pink:'#ec4899',orange:'#fb923c',purple:'#a855f7',black:'#111111',kala:'#111111'};
const agHex=v=>typeof v=='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:(AG_COLORS[String(v||'').toLowerCase()]||null);
const applyAgentPlan=p=>{let done=[];if(!p||typeof p!='object')return done;
 if(READY5[p.template]){applyReady(p.template,1);done.push('🎨 Ready template: '+READY5[p.template].label+' (full timeline)')}
 else if(CAPSTYLES[p.template]){cfg.ready='';manual=manual.filter(m=>m.kind!='style');manual.push({t:0,kind:'style',val:p.template,full:1});
  cap.dataset.base=p.template;cap.className=p.template;lastCap='';let sel=$('tlstyle');if(sel)sel.value=p.template;done.push('🎨 Template: '+p.template+' (full timeline)')}
 if(['crash','punch','auto'].includes(p.effect)){cfg.zoom=p.effect;manual=manual.filter(m=>m.kind!='effect');
  manual.push({t:0,kind:'effect',val:p.effect,full:1});done.push('✦ Effect: '+p.effect+' zoom')}
 if(['fade','flash','slide'].includes(p.effect)){cfg.trans=p.effect;manual=manual.filter(m=>m.kind!='effect');
  manual.push({t:0,kind:'effect',val:p.effect,full:1});done.push('🎬 Transition: '+p.effect)}
 if(['pop','whoosh','click','ding','none'].includes(p.sfx)){cfg.sfx=p.sfx;
  manual=manual.filter(m=>m.kind!='sfx');
  if(p.sfx!='none'){let ts=cues.length?beats().map(b=>b.t):[vid.currentTime||0];
   if(!ts.length)ts=[cues[0][0]];
   ts.slice(0,24).forEach(t=>manual.push({t,kind:'sfx',val:p.sfx}));
   try{sfxCtx??=new AudioContext();sfxCtx.resume();playSfx(p.sfx,sfxCtx)}catch{}}
  done.push('♪ SFX: '+p.sfx+(p.sfx=='none'?' (timeline se hataya)':' — '+manual.filter(m=>m.kind=='sfx').length+' clips timeline par, preview me suno, export me mix hoga'))}
 ['zoom','trans','sfx'].forEach(k=>{try{localStorage.setItem('cap_'+k,cfg[k])}catch{}});
 if(['pop','bounce','blur','blurslide','slide','glow','shake','fade','auto','none'].includes(p.fx)){cfg.fx=p.fx;done.push('💬 Caption effect: '+p.fx)}
 let col=agHex(p.color);if(col){cfg.col=col;done.push('🎨 Caption color: '+col)}
 let hl=agHex(p.highlight);if(hl){cfg.hl=hl;done.push('🖍 Highlight: '+hl)}
 let pos={top:78,upar:78,upper:78,center:42,beech:42,middle:42,bottom:14,neeche:14,lower:14}[String(p.position||'').toLowerCase()];
 if(pos==null&&isFinite(+p.position)&&p.position!=null&&p.position!=='')pos=Math.max(2,Math.min(85,+p.position));
 if(pos!=null){cfg.pos=pos;done.push('↕ Position: '+(pos>60?'upar':pos>25?'center':'neeche'))}
 let x={left:-22,right:22,center:0}[String(p.align||'').toLowerCase()];
 if(x!=null){cfg.x=x;done.push('↔ Align: '+p.align)}
 let sz={small:22,chhota:22,medium:30,normal:30,big:38,bada:38,large:38}[String(p.size||'').toLowerCase()];
 if(sz==null&&isFinite(+p.size)&&p.size!=null&&p.size!=='')sz=Math.max(16,Math.min(48,+p.size));
 if(sz!=null){cfg.size=sz;done.push('🔠 Size: '+sz)}
 if(pos!=null||x!=null)capPosSave();
 if(p.voice=='on'||p.voice===1||p.voice===true){cfg.voice=1;done.push(cues.length?'🎙 Voice dala — '+cues.length+' voice clips timeline par, play karne par caption bolega':'🎙 Voice on — transcribe ke baad play par caption bolega')}
 if(p.voice=='off'||p.voice===0){cfg.voice=0;try{speechSynthesis.cancel()}catch{}done.push('🎙 Voice band')}
 let w=+p.words;
 if(w>=1&&w<=8){cfg.wps=w;let el=$('tlwps');if(el)el.value=String(w);done.push('🔤 Words on screen: '+w);
  if(words.length||cues.length)regroup()}
 style();render();if(vid.paused&&file)vfxFrame();
 return done};
const agLocalParse=q=>{let s=' '+q.toLowerCase()+' ',p={};
 let alias={hormozi:'hormozi','bold yellow':'boldyellow',yellow:'boldyellow',peela:'boldyellow','pop snap':'popsnap','color pop':'colorpop','block drop':'blockdrop','blur slide':'blurslide'};
 for(let k in alias)if(s.includes(k)){p.template=alias[k];break}
 if(!p.template)for(let k in CAPSTYLES)if(s.includes(k)){p.template=k;break}
 if(/crash/.test(s))p.effect='crash';else if(/punch/.test(s))p.effect='punch';
 else if(/fade/.test(s))p.effect='fade';else if(/flash/.test(s))p.effect='flash';
 else if(/slide/.test(s))p.effect='slide';else if(/zoom/.test(s))p.effect='auto';
 for(let k of['whoosh','ding','click','pop'])if(s.includes(k)&&!(k=='click'&&/one ?click/.test(s))){p.sfx=k;break}
 if(/sound (band|off|nahi)|no sfx|sfx (band|off)/.test(s))p.sfx='none';
 let m=s.match(/(\d)\s*(words?|shabd)/)||s.match(/words?\s*(\d)/);
 if(m)p.words=+m[1];else if(/ek word|one word|1 word/.test(s))p.words=1;
 if(/upar|top|upper/.test(s))p.position='top';else if(/neeche|bottom|lower/.test(s))p.position='bottom';
 else if(/center|beech|middle/.test(s))p.position='center';
 if(/left|baayein|bayein/.test(s))p.align='left';else if(/right|daayein|dayein/.test(s))p.align='right';
 if(/bada|big|large|bade/.test(s))p.size='big';else if(/chhota|chota|small/.test(s))p.size='small';
 for(let k in AG_COLORS)if(new RegExp('\\b'+k+'\\b').test(s)){if(/highlight/.test(s))p.highlight=k;else if(k=='yellow'||k=='peela')p.highlight=k;else p.color=k;break}
 if(/one ?click|auto edit|ai edit|sab auto/.test(s))p.action='oneclick';
 else if(/transcribe|caption banao|captions banao/.test(s))p.action='transcribe';
 else if(/enhance|clean karo|theek karo/.test(s))p.action='enhance';
 else if(/\.srt|srt/.test(s))p.action='srt';
 else if(/download|export|final video/.test(s))p.action='export';
 if(!p.sfx&&/sfx|sound effect|sound dal|awaaz dal|awaz dal/.test(s)&&!/band|off|hata/.test(s))p.sfx='pop';
 if(!p.effect&&/effect dal|effects dal|effect lagao|zoom dal/.test(s))p.effect='crash';
 if(!p.effect&&/transition/.test(s))p.effect='fade';
 if(!p.template&&/template dal|template lagao|style dal|style lagao/.test(s))p.template='editorial';
 if(/voice|voiceover|voice over|bolna|narration|dub/.test(s))p.voice=/band|off|hata|nahi/.test(s)?'off':'on';
 if(/viral|energetic|dhamaka/.test(s)){p.template??='hormozi';p.effect??='crash';p.sfx??='pop';p.words??=2}
 if(/clean|minimal|simple|saaf/.test(s)){p.template??='minimal';p.effect??='fade'}
 if(/pro |professional|premium/.test(s)){p.template??='editorial';p.effect??='punch';p.sfx??='whoosh'}
 return p};
const agRunAction=a=>{
 if(a=='oneclick'){if(!file)return '⚠ Pehle video upload karo, phir One Click chalega.';$('oneclick').click();return '▶ One Click AI Edit chala diya — snake game khelo wait me 🐍'}
 if(a=='transcribe'){if(!file)return '⚠ Pehle video upload karo.';$('transcribe').click();return '▶ Transcribe chala diya.'}
 if(a=='enhance'){if(!cues.length)return '⚠ Pehle transcribe karo.';$('enhance').click();return '▶ Enhance chala diya.'}
 if(a=='srt'){if(!cues.length)return '⚠ Captions nahi hain — pehle transcribe karo.';$('srt').click();return '⬇ .srt download ho gaya.'}
 if(a=='export'){if(!file)return '⚠ Pehle video upload karo.';if(!cues.length)return '⚠ Pehle transcribe karo, phir export.';$('final').click();return '▶ Final video export chala diya.'}
 return ''};
const agMsg=(t,who)=>{let d=document.createElement('p');d.className='agmsg '+who;d.textContent=t;
 $('agentmsgs').append(d);$('agentmsgs').scrollTop=1e9;return d};
const agAsk=async q=>{let key=store.get(),plan=null,via='local';
 if(key){try{let cur=cap.dataset.base||cap.className||'bold';
   let prompt=`You are a video-editing agent inside a caption editor. User command (Hinglish/English): "${q}"
Current state: template=${cur}, wordsOnScreen=${cfg.wps}, captionPosition=${cfg.pos>60?'top':cfg.pos>25?'center':'bottom'}, captions=${cues.length} lines, video=${file?file.name+' '+Math.round(vid.duration||0)+'s':'not uploaded'}.
Transcript start: ${cues.slice(0,8).map(c=>c[2]).join(' ').slice(0,400)||'none yet'}
Pick ONLY from allowed values, omit fields user did not ask for. If user asks a vibe (e.g. viral, pro, clean, energetic), choose fitting template/effect/sfx/words/position yourself.
Return ONLY JSON {"reply":"1 short Hinglish line, kya kiya","template":"${Object.keys(CAPSTYLES).join('|')}","effect":"crash|punch|auto|fade|flash|slide","sfx":"pop|whoosh|click|ding|none","fx":"pop|bounce|blur|blurslide|slide|glow|shake|fade|auto","words":1-8,"position":"top|center|bottom","align":"left|center|right","size":"small|medium|big","color":"#rrggbb or color name","highlight":"#rrggbb or color name","voice":"on|off","action":"oneclick|transcribe|enhance|export|srt|none"}`;
   plan=await geminiDirect(key,{prompt});via='Gemini'}catch(e){console.warn('Agent Gemini fail, local fallback:',e);plan=null}}
 plan={...(plan||{}),...agLocalParse(q)}; // explicit command hamesha jeetega, Gemini sirf vibe/reply bharega
 let done=applyAgentPlan(plan),act=agRunAction(plan.action);
 if(!done.length&&!act)return 'Samajh nahi aaya 🤔 Aise bolo: “Neon template, crash zoom, pop, 2 words, caption upar” ya “One Click chalao”.'+(key?'':' (Gemini key Settings me add karoge to main vibe bhi samjhunga.)');
 let ver=[];if(plan.sfx&&plan.sfx!='none')ver.push('✓ Verify: SFX track par '+manual.filter(m=>m.kind=='sfx').length+' clips');
 if(plan.template)ver.push('✓ Verify: template '+styleAt(vid.currentTime||0)+' full timeline');
 if(plan.voice=='on')ver.push('✓ Verify: voice '+(cfg.voice?'on':'off')+', '+cues.length+' caption lines');
 return [(plan.reply&&via=='Gemini'&&done.length)?plan.reply:'Ho gaya ✅',...done,...ver,act].filter(Boolean).join('\n')};
let voiceLast=-1;window.voiceTick=t=>{if(!cfg.voice||vid.paused||!('speechSynthesis' in window))return;
 let i=cues.findIndex(c=>t>=c[0]&&t<c[1]);if(i<0||i==voiceLast)return;voiceLast=i;
 try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(cues[i][2]);u.rate=1.05;u.lang=/[\u0900-\u097F]/.test(cues[i][2])?'hi-IN':'en-IN';speechSynthesis.speak(u)}catch{}};
vid.addEventListener('pause',()=>{voiceLast=-1;try{speechSynthesis.cancel()}catch{}});
vid.addEventListener('seeked',()=>voiceLast=-1);
$('agentbtn').onclick=()=>{let a=$('agent'),open=a.hidden;a.hidden=!open;
 $('agentbtn').setAttribute('aria-expanded',open);if(open)$('agentin').focus()};
$('agentclose').onclick=()=>{$('agent').hidden=true;$('agentbtn').setAttribute('aria-expanded',false);$('agentbtn').focus()};
document.querySelectorAll('.agchips button').forEach(b=>b.onclick=()=>{$('agentin').value=b.textContent;$('agentform').requestSubmit()});
$('agentform').onsubmit=async e=>{e.preventDefault();let q=$('agentin').value.trim();if(!q)return;
 $('agentin').value='';agMsg(q,'me');let btn=e.target.querySelector('button');btn.disabled=true;
 let wait=agMsg('Soch raha hu… ✦','bot');
 try{wait.textContent=await agAsk(q)}catch(err){wait.textContent='✕ '+shortErr(err)}
 btn.disabled=false;$('agentmsgs').scrollTop=1e9;$('agentin').focus()};
