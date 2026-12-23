const $=id=>document.getElementById(id)
const voices='Puck:Upbeat Fenrir:Excitable Charon:Informative Orus:Firm Sadachbia:Lively Zephyr:Bright Kore:Firm Leda:Youthful Aoede:Breezy Callirrhoe:Easy-going Autonoe:Bright Enceladus:Breathy Iapetus:Clear Umbriel:Easy-going Algieba:Smooth Despina:Smooth Erinome:Clear Algenib:Gravelly Rasalgethi:Informative Laomedeia:Upbeat Achernar:Soft Alnilam:Firm Schedar:Even Gacrux:Mature Pulcherrima:Forward Achird:Friendly Zubenelgenubi:Casual Vindemiatrix:Gentle Sadaltager:Knowledgeable Sulafat:Warm'.split(' ')
for(let v of voices){let [name,tone]=v.split(':');$('voice').add(new Option(name+' · '+tone,name))}
$('voice').add(new Option('Custom voice ID','custom'))
const emotions={Curious:'Curious and inviting, lift the question naturally',Joy:'Joyful with a warm audible smile',Excited:'Sudden excitement, punch the surprising word',Suspense:'Drop pitch, pause just before the reveal',Playful:'Playful comic timing, slightly stretch the funny word',Serious:'Calm, direct and serious',Fear:'Nervous, tense with a slightly shaky breath',Sad:'Soft and sad with restrained emotion',Sarcastic:'Dry, teasing sarcasm',Relieved:'Relax into a relieved smile',Natural:'Conversational, clear, unforced'}
function scene(text=''){
 let emotion=text.includes('?')?'Curious':/happy|love|joy|won\b/i.test(text)?'Joy':/scared|terrified/i.test(text)?'Fear':/but |suddenly|\.\.\.|…/i.test(text)?'Suspense':text.includes('!')?'Excited':'Natural'
 return {text,emotion}
}
let settings=['voice','custom','model','pace','style','gap'],draft=JSON.parse(localStorage.getItem('take1')||'{}')
for(let id of settings)if(draft[id]!=null)$(id).value=draft[id]
let scenes=draft.scenes||[scene()],saved=false,busy=false,timer,player=new Audio(),link,ctx
function persist(){
 const d={scenes:scenes.map(({text,emotion})=>({text,emotion}))}
 for(let id of settings)d[id]=$(id).value
 localStorage.setItem('take1',JSON.stringify(d))
}
function say(text){clearTimeout(timer);$('msg').hidden=!text;$('msg').textContent=text;timer=setTimeout(()=>$('msg').hidden=true,7500)}
async function api(path,body={}){
 const res=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await res.json();if(data.error)throw Error(data.error);return data
}
function state(d){
 saved=d.saved;$('keys').textContent=saved?'●  Manage API key':'+  Add API key'
 $('keyState').textContent=saved?'A key is saved. Leave the box empty to test it, or paste a replacement.':'No key saved yet.'
 $('remove').hidden=!saved;$('save').textContent=saved?'Replace key':'Save key'
}
api('status').then(state).catch(e=>say(e.message))
$('keys').onclick=()=>{$('result').textContent='';$('keyDialog').showModal()}
$('keyDialog').onclose=()=>$('key').value=''
for(let b of document.querySelectorAll('.close'))b.onclick=()=>b.closest('dialog').close()
for(let id of ['test','save','remove'])$(id).onclick=async()=>{
 const key=$('key').value.trim()
 if(id==='remove'&&!confirm('Remove the saved key from this PC?'))return
 const buttons=$('keyDialog').querySelectorAll('button,input')
 buttons.forEach(b=>b.disabled=true);$('result').textContent='Working…'
 try{
 const d=await api(id,{key,model:$('model').value})
 if(id!=='test'){state(d);$('key').value=''}
 $('result').textContent=d.message||(saved?'Key saved on this PC.':'Key removed.')
 }catch(e){$('result').textContent=e.message}
 finally{buttons.forEach(b=>b.disabled=false)}
}
function stop(){player.pause();player.removeAttribute('src');if(link)URL.revokeObjectURL(link);link=null;$('now').textContent='Full mix';$('seek').value=0;$('time').textContent='0:00';$('play').textContent='▶'}
function valid(s){return s.audio&&s.signature===signature(s)}
function voice(){return $('voice').value==='custom'?$('custom').value.trim():$('voice').value}
function payload(s){return {text:s.text.trim(),voice:voice(),model:$('model').value,style:[$('style').value,emotions[s.emotion],$('pace').value+' pace'].join('. ')}}
function signature(s){return JSON.stringify(payload(s))}
function refresh(){
 $('customBox').hidden=$('voice').value!=='custom'
 let pending=scenes.filter(s=>s.text.trim()&&!valid(s))
 $('generate').textContent=busy?'Stop after take':pending.length?'Generate ('+pending.length+')':'Generate all'
 $('export').disabled=busy||!scenes.some(valid)||!!pending.length
 $('count').textContent=scenes.length
 scenes.forEach((s,i)=>{
 const a=$('list').children[i];if(!a)return
 a.querySelector('.hint').textContent=valid(s)?'✓ Ready · '+s.audio.duration.toFixed(1)+'s':s.audio?'Changed · redo':s.text.trim()?s.text.trim().split(/\s+/).length+' words':'Draft'
 a.querySelector('.take').textContent=valid(s)?'Regenerate':'Generate'
 a.querySelector('.hear').disabled=!valid(s)
 a.querySelector('.wav').disabled=!valid(s)
 })
 persist()
}
function draw(){
 $('list').replaceChildren()
 scenes.forEach((s,i)=>{
 let a=document.createElement('article')
 a.innerHTML='<div class="row"><span class="num"></span><select aria-label="Emotion"></select><button class="push quiet up" title="Move up">↑</button><button class="quiet down" title="Move down">↓</button><button class="quiet del" title="Delete scene">×</button></div><textarea rows="2" aria-label="Scene narration" placeholder="Write a line or paste a script above…"></textarea><div class="row"><span class="hint"></span><button class="push hear">▷ Listen</button><button class="wav">↓ WAV</button><button class="take">Generate</button></div>'
 const q=sel=>a.querySelector(sel)
 q('.num').textContent=String(i+1).padStart(2,'0')
 for(let e in emotions)q('select').add(new Option(e,e))
 q('select').value=s.emotion;q('textarea').value=s.text
 q('select').onchange=e=>{s.emotion=e.target.value;stop();refresh()}
 q('textarea').oninput=e=>{s.text=e.target.value;stop();refresh()}
 q('.up').disabled=!i;q('.down').disabled=i===scenes.length-1
 function move(j){scenes.splice(i,1);scenes.splice(j,0,s);stop();draw()}
 q('.up').onclick=()=>move(i-1);q('.down').onclick=()=>move(i+1)
 q('.del').onclick=()=>{if((s.text||s.audio)&&!confirm('Delete this scene and its take?'))return;scenes.splice(i,1);if(!scenes.length)scenes.push(scene());stop();draw()}
 q('.take').onclick=()=>run([s])
 q('.hear').onclick=()=>play([s.audio],'Scene '+(i+1))
 q('.wav').onclick=()=>download([s.audio],'scene-'+(i+1))
 $('list').append(a)
 });refresh()
}
for(let id of settings)$(id).oninput=()=>{stop();refresh()}
$('add').onclick=()=>{scenes.push(scene());stop();draw();$('list').lastChild.querySelector('textarea').focus()}
$('script').onclick=()=>$('importDialog').showModal()
function load(items,append=false){
 if(!items.length)return
 if(!append&&scenes.some(s=>s.text||s.audio)&&!confirm('Replace the current script and all its takes?'))return
 scenes=append?scenes.filter(s=>s.text.trim()).concat(items):items
 stop();draw();$('importDialog').close()
}
for(let id of ['append','replace'])$(id).onclick=()=>{
 const lines=$('source').value.split(/\r?\n/).flatMap(t=>$('auto').checked?Array.from(new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(t),x=>x.segment):[t])
 load(lines.map(t=>t.trim()).filter(Boolean).map(scene),id==='append')
}
$('sample').onclick=()=>load([scene('Ever seen anyone actually win at a claw machine?'),scene('He had one coin left. But then…'),scene('The claw grabbed THREE toys!'),{text:'Look at that smile!',emotion:'Joy'},{text:'Yeah. He’s never getting that lucky again.',emotion:'Sarcastic'}])
function wave(buffers){
 const gap=Math.round(Math.max(0,Math.min(5000,+$('gap').value||0))*24)
 const n=buffers.reduce((sum,b)=>sum+b.length,0)+gap*(buffers.length-1)
 let buf=new ArrayBuffer(44+n*2),d=new DataView(buf)
 function tag(i,t){for(let c of t)d.setUint8(i++,c.charCodeAt(0))}
 tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data')
 for(let [i,v] of [[4,36+n*2],[16,16],[24,24000],[28,48000],[40,n*2]])d.setUint32(i,v,true)
 for(let [i,v] of [[20,1],[22,1],[32,2],[34,16]])d.setUint16(i,v,true)
 let p=44
 for(let b of buffers){
 const samples=b.getChannelData(0)
 for(let x of samples){d.setInt16(p,Math.round(Math.max(-1,Math.min(1,x))*32767),true);p+=2}
 p+=gap*2
 }
 return new Blob([buf],{type:'audio/wav'})
}
function download(buf,name){const a=document.createElement('a');a.href=URL.createObjectURL(wave(buf));a.download=name+'.wav';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function mix(){return scenes.filter(valid).map(s=>s.audio)}
$('export').onclick=()=>download(mix(),'take-mix')
function play(buffers,title){stop();link=URL.createObjectURL(wave(buffers));player.src=link;$('now').textContent=title;player.play().catch(()=>say('Press play to listen.'))}
player.onplay=()=>$('play').textContent='Ⅱ'
player.onpause=()=>$('play').textContent='▶'
player.onended=stop
player.ontimeupdate=()=>{if(player.duration&&link){$('seek').value=1000*player.currentTime/player.duration;let t=Math.round(player.duration-player.currentTime);$('time').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}}
$('seek').oninput=()=>{if(player.duration)player.currentTime=player.duration*$('seek').value/1000}
$('play').onclick=()=>{if(link)return player.paused?player.play():player.pause();if($('export').disabled)return say('Generate all nonempty scenes first.');play(mix(),'Full mix')}
let cancel=false
async function run(list,preview=false){
 if(busy)return
 if(!saved)return $('keys').click()
 if(!voice())return say('Enter the voice ID.')
 if(!list.length||!list[0].text.trim())return say('Write a scene first.')
 stop();busy=true;cancel=false
 for(let el of document.querySelectorAll('main,header'))el.inert=true
 refresh()
 try{
 for(let [i,s] of list.entries()){
 if(cancel)break
 $('now').textContent='Generating '+(i+1)+' / '+list.length
 const {audio}=await api('speak',payload(s))
 ctx??=new OfflineAudioContext(1,1,24000)
 const bytes=Uint8Array.from(atob(audio),c=>c.charCodeAt(0))
 s.audio=await ctx.decodeAudioData(bytes.buffer);s.signature=signature(s);refresh()
 }
 if(list.length===1&&valid(list[0]))play([list[0].audio],preview?'Voice preview':'Scene '+(scenes.indexOf(list[0])+1))
 else say(cancel?'Stopped. Finished takes kept.':'Mix ready. Press play or export WAV.')
 }catch(e){say(e.message)}
 finally{busy=false;for(let el of document.querySelectorAll('main,header'))el.inert=false
 if(!link)$('now').textContent='Full mix';refresh()}
}
$('preview').onclick=()=>run([{text:'Wait, did you see that? He actually won all three!',emotion:'Playful'}],true)
$('generate').onclick=()=>{
 if(busy){cancel=true;return say('Stopping after this request.')}
 const all=scenes.filter(s=>s.text.trim()),missing=all.filter(s=>!valid(s))
 if(!missing.length&&all.length&&!confirm('Regenerate every take using your quota?'))return
 run(missing.length?missing:all)
}
window.onbeforeunload=e=>{if(busy||scenes.some(s=>s.audio)){e.preventDefault();e.returnValue=true}}
draw()
