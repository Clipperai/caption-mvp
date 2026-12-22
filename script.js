const $=id=>document.getElementById(id),vid=$('vid'),cap=$('cap');let cues=[],file,audioBlob;
const say=m=>{$('status').textContent=m;$('skel').style.display=/working|transcribing|analyzing|Extracting/.test(m)?'block':'none'},esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
['bold','karaoke','minimal','boxed','neon'].forEach(k=>{let b=document.createElement('button');
b.className='style s-'+k+(k=='bold'?' sel':'');b.innerHTML='<b>'+(k=='karaoke'?'word <mark>by</mark> word':'Your caption')+'</b><small>'+k+'</small>';
b.onclick=()=>{cap.className=k;document.querySelectorAll('.style').forEach(x=>x.classList.toggle('sel',x==b));style()};$('styles').append(b)});
const style=()=>{cap.style.cssText=`font-size:${$('size').value}px;bottom:${$('pos').value}%;color:${$('col').value}`};
['size','pos','col','hl'].forEach(i=>$(i).oninput=style);style();
const load=f=>{if(f){file=f;vid.src=URL.createObjectURL(f);$('drop').style.display='none';
$('burn').disabled=$('mp3').disabled=false;audioBlob=null;say('Loaded '+f.name)}};
$('drop').onclick=()=>{let i=document.createElement('input');i.type='file';i.accept='video/*';
i.onchange=()=>load(i.files[0]);i.click()};
stage.ondragover=e=>e.preventDefault();stage.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])};
const fmt=t=>new Date(Math.max(0,t)*1e3).toISOString().slice(11,23).replace('.',',');
function render(){$('count').textContent=cues.length||'';$('cues').innerHTML='';
if(!cues.length)$('cues').innerHTML='<p class=empty>No captions yet.</p>';tl();cues.forEach((c,i)=>{let d=document.createElement('p');d.className='cue';
d.innerHTML='<input><input><input><button class=alt>×</button>';
let[a,b,t,x]=d.children;a.value=c[0].toFixed(1);b.value=c[1].toFixed(1);t.value=c[2];
a.onchange=()=>c[0]=+a.value||0;b.onchange=()=>c[1]=+b.value||0;t.oninput=()=>c[2]=t.value;
x.onclick=()=>{cues.splice(i,1);render()};d.onclick=e=>{if(e.target!=x)vid.currentTime=c[0]};
$('cues').append(d)})}
const tl=()=>{let d=isFinite(vid.duration)&&vid.duration?vid.duration:Math.max(1,...cues.map(c=>c[1]));
document.querySelectorAll('#tl i').forEach(e=>e.remove());
cues.forEach((c,i)=>{let e=document.createElement('i');e.style.left=c[0]/d*100+'%';e.style.width=(c[1]-c[0])/d*100+'%';
e.title=c[2];e.onclick=()=>vid.currentTime=c[0];$('tl').append(e)})};
vid.onloadedmetadata=tl;$('tl').onclick=e=>{if(e.target.id=='tl'&&vid.duration)vid.currentTime=e.offsetX/$('tl').clientWidth*vid.duration};
$('add').onclick=()=>{cues.push([vid.currentTime,vid.currentTime+2,'New']);cues.sort((a,b)=>a[0]-b[0]);render()};
vid.ontimeupdate=()=>{let t=vid.currentTime,i=cues.findIndex(c=>t>=c[0]&&t<c[1]);
[...document.querySelectorAll('.cue')].forEach((e,j)=>e.classList.toggle('on',j==i));
[...document.querySelectorAll('#tl i')].forEach((e,j)=>e.classList.toggle('on',j==i));
if(vid.duration)$('play').style.left=t/vid.duration*100+'%';
if(i<0)return cap.innerHTML='';let c=cues[i],w=c[2].split(/\s+/),
k=Math.min(w.length-1,(t-c[0])/(c[1]-c[0]||1)*w.length|0);
cap.innerHTML=w.map((s,j)=>`<span${j==k?` style=color:${$('hl').value}`:''}>${esc(s)}</span>`).join(' ')};
$('make').onclick=()=>{let w=$('tx').value.trim().split(/\s+/).filter(Boolean);
if(!w.length)return say('Paste transcript first');
let d=isFinite(vid.duration)?vid.duration:Math.max(6,w.length/2.4),p=d/w.length;cues=[];
for(let i=0;i<w.length;i+=5)cues.push([i*p,Math.min(d,(i+5)*p),w.slice(i,i+5).join(' ')]);
render();say(cues.length+' lines')};
const pt=s=>s.trim().replace(',','.').split(':').reduce((a,v)=>a*60+ +v,0);
$('imp').onchange=async e=>{let f=e.target.files[0];if(!f)return;let x=await f.text();
if(!x.includes('-->')){$('tx').value=x;return $('make').click()}
cues=x.split(/\n\s*\n/).flatMap(b=>{let m=b.match(/([\d:,.]+)\s*-->\s*([\d:,.]+)/);
return m?[[pt(m[1]),pt(m[2]),b.split('\n').filter(l=>!l.includes('-->')&&!/^\d+$|^WEBVTT/.test(l.trim())).join(' ')]]:[]});
render();say(cues.length+' imported')};
const dl=(n,x)=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([x]));
a.download=n;a.click()};
$('srt').onclick=()=>dl('captions.srt',cues.map((c,i)=>`${i+1}\n${fmt(c[0])} --> ${fmt(c[1])}\n${c[2]}\n`).join('\n'));
$('vtt').onclick=()=>dl('captions.vtt','WEBVTT\n\n'+cues.map(c=>`${fmt(c[0]).replace(',','.')} --> ${fmt(c[1]).replace(',','.')}\n${c[2]}\n`).join('\n'));
$('burn').onclick=async()=>{let cv=document.createElement('canvas');cv.width=720;cv.height=1280;
let x=cv.getContext('2d'),s=cv.captureStream(30);
try{vid.captureStream().getAudioTracks().forEach(t=>s.addTrack(t))}catch{}
let mr=new MediaRecorder(s),ch=[];mr.ondataavailable=e=>ch.push(e.data);
mr.onstop=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(ch,{type:'video/webm'}));
a.download='captioned.webm';a.click();$('prog').textContent='Done'};
vid.currentTime=0;await vid.play();mr.start(250);
(function draw(){if(vid.ended)return mr.stop();
let k=Math.max(720/vid.videoWidth,1280/vid.videoHeight),w=vid.videoWidth*k,h=vid.videoHeight*k;
x.fillStyle='#000';x.fillRect(0,0,720,1280);x.drawImage(vid,(720-w)/2,(1280-h)/2,w,h);
let c=cues.find(c=>vid.currentTime>=c[0]&&vid.currentTime<c[1]);
if(c){x.font=`800 ${$('size').value*1.6}px system-ui`;x.textAlign='center';
x.shadowColor='#000';x.shadowBlur=12;x.fillStyle=$('col').value;
let line='',y=1280*(1-$('pos').value/100);
c[2].split(/\s+/).forEach(w=>{x.measureText(line+' '+w).width>620?(x.fillText(line,360,y),y+=58,line=w):line=line?line+' '+w:w});
x.fillText(line,360,y)}
$('prog').textContent=(vid.currentTime/vid.duration*100|0)+'%';requestAnimationFrame(draw)})()};

const b64=async blob=>{let u=new Uint8Array(await blob.arrayBuffer()),bin='';
 for(let i=0;i<u.length;i+=32768)bin+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(bin)};
let actx,asrc;
const audioOnly=()=>audioBlob?Promise.resolve(audioBlob):new Promise((res,rej)=>{ // ponytail: 32kbps opus, ~240KB/min, no size limit needed
 try{actx??=new AudioContext();asrc??=actx.createMediaElementSource(vid);
  let dst=actx.createMediaStreamDestination();asrc.disconnect();asrc.connect(dst);
  let mr=new MediaRecorder(dst.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:32000}),ch=[];
  mr.ondataavailable=e=>ch.push(e.data);
  mr.onstop=()=>{let b=new Blob(ch,{type:'audio/webm'});b.size>1000?res(audioBlob=b):rej(Error('no audio'))};
  mr.onerror=rej;vid.currentTime=0;vid.playbackRate=1;
  vid.onended=()=>mr.state!='inactive'&&mr.stop();
  actx.resume();vid.play().then(()=>mr.start(250)).catch(rej);
  say('Extracting audio… plays once, realtime')}catch(e){rej(e)}});
$('gem').onclick=async()=>{let body={};
 if(file){say('Gemini working…');
  try{let a=await audioOnly();body={data:await b64(a),mime:'audio/webm'};say('Gemini transcribing audio…')}
  catch{body={data:await b64(file),mime:file.type||'video/mp4'}}}
 else if($('tx').value.trim()){say('Gemini analyzing…');body={text:$('tx').value}}
 else return say('Upload video or paste transcript first');
 try{let r=await fetch('/.netlify/functions/gemini',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 let j=await r.json();if(!r.ok)throw Error(j.error||r.status);
 if(j.cues?.length){cues=j.cues;render()}
 $('analysis').textContent=j.analysis?Object.entries(j.analysis).map(([k,v])=>k+': '+v).join('\n'):'';
 say('Gemini done: '+cues.length+' lines')}catch(e){say('Gemini: '+e.message)}};

$('mp3').onclick=async()=>{if(!file)return say('Upload video first');
 try{let a=await audioOnly(),x=document.createElement('a');
 x.href=URL.createObjectURL(a);x.download=file.name.replace(/\.[^.]+$/,'')+'.webm';x.click();
 say('MP4 to MP3 converter: audio downloaded (.webm opus, Gemini uses same audio)')}
 catch(e){say('Converter: '+e.message)}};

$('fs').onclick=e=>{e.stopPropagation();document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen()};

$('q').oninput=e=>document.querySelectorAll('.cue').forEach(d=>d.style.display=d.children[2].value.toLowerCase().includes(e.target.value.toLowerCase())?'':'none');
