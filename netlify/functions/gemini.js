// Ponytail: one function, native fetch, key only from env.
exports.handler=async e=>{
 if(e.httpMethod!=='POST')return{statusCode:405,body:'POST only'};
 const key=process.env.GEMINI_API_KEY;
 if(!key)return{statusCode:500,body:JSON.stringify({error:'Set GEMINI_API_KEY in Netlify env vars'})};
 let{data,mime,text}=JSON.parse(e.body||'{}');
 if(!data&&!text)return{statusCode:400,body:JSON.stringify({error:'Send video or transcript'})};
 if(data&&data.length>20e6)return{statusCode:413,body:JSON.stringify({error:'Video too big, max ~15MB'})};
 const prompt=`Return ONLY JSON: {"cues":[[startSec,endSec,"line"],...],"analysis":{"hook":"score+tip","fillers":"filler words found","silences":"cut suggestions","tip":"one improvement"}}
Transcribe speech with accurate timings (Hinglish as spoken), short caption lines max 5 words.${text?' Transcript: '+text:''}`;
 const parts=[{text:prompt}];if(data)parts.push({inline_data:{mime_type:mime||'video/mp4',data}});
 const model=process.env.GEMINI_MODEL||'gemini-2.5-flash';
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{
  method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},
  body:JSON.stringify({contents:[{parts}],generationConfig:{responseMimeType:'application/json'}})});
 const j=await r.json();
 if(!r.ok)return{statusCode:r.status,body:JSON.stringify({error:j.error?.message||'Gemini error'})};
 try{return{statusCode:200,headers:{'content-type':'application/json'},
  body:j.candidates[0].content.parts.map(p=>p.text||'').join('')}}
 catch{return{statusCode:502,body:JSON.stringify({error:'Bad Gemini reply'})}}
};
