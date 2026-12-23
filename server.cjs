const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{spawnSync,spawn}=require('node:child_process')
const host='127.0.0.1:47827', url='http://'+host
const file=path.join(process.env.LOCALAPPDATA,'TakeVoice','key.bin')
function crypt(input,protect){
 const op=protect?'Protect':'Unprotect'
 const script="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::ReadLine()); [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::"+op+"($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser))"
 const p=spawnSync(path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,input:Buffer.from(input).toString('base64')+'\n',encoding:'utf8'})
 if(p.status!==0) throw Error('Windows key protection failed. Try saving the key again.')
 return Buffer.from(p.stdout.trim(),'base64')
}
function keyValue(k){
 if(!k && fs.existsSync(file)) k=crypt(fs.readFileSync(file),false).toString()
 if(!k || !/^[\x21-\x7e]{8,512}$/.test(k))throw Error('Enter a valid Gemini API key.')
 return k
}
async function google(k,body){
 let r
 try{
 r=await fetch('https://generativelanguage.googleapis.com/v1beta/'+(body?'interactions':'models?pageSize=1000'),{
 method:body?'POST':'GET',headers:{'x-goog-api-key':k,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(120000),body:body?JSON.stringify(body):undefined})
 }catch{throw Error('Cannot reach Google. Check your connection and try again.')}
 if(!r.ok)throw Error('Google '+r.status+' · '+({400:'Check your key, voice, model and input.',401:'Invalid API key.',403:'Access denied. Check key restrictions and project permissions.',404:'Model or endpoint unavailable.',429:'Quota reached. Check your rate limits before retrying.',503:'Service busy. Try later.'}[r.status]||'Request failed.'))
 return r.json()
}
async function api(route,b){
 if(route==='/status')return {saved:fs.existsSync(file)}
 if(route==='/remove'){fs.rmSync(file,{force:true});return {saved:false}}
 if(route==='/save'){
 const value=crypt(keyValue(b.key||' '),true)
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.new',value);fs.renameSync(file+'.new',file)
 return {saved:true}
 }
 if(route==='/test'){
 const data=await google(keyValue(b.key))
 return {message:'Key accepted by Google. '+(data.models?.some(m=>m.name==='models/'+b.model)?'Selected model listed.':'Selected model not found in list.')+' Speech quota untested.'}
 }
 if(route!=='/speak'||!b.text?.trim()||!b.voice||!['gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts'].includes(b.model))throw Error('Check scene text and model.')
 const data=await google(keyValue(),{model:b.model,store:false,input:[{type:'user_input',content:[{type:'text',text:b.text,annotations:[{type:'speech_metadata',style:b.style}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice:b.voice}]}})
 const clip=data.steps?.filter(s=>s.type==='model_output').flatMap(s=>s.content||[]).find(c=>c.type==='audio')||data.output_audio
 if(!clip?.data)throw Error('Google returned no sound. Try a shorter line or check the model.')
 return {audio:clip.data}
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
 if(req.headers.host!==host)return res.writeHead(403).end()
 if(req.method==='GET'&&['/','/app.js','/style.css'].includes(req.url)){
 const name=req.url==='/'?'index.html':req.url.slice(1)
 return res.writeHead(200,{'Content-Type':({'index.html':'text/html','app.js':'text/javascript','style.css':'text/css'})[name]+'; charset=utf-8'}).end(fs.readFileSync(path.join(__dirname,name)))
 }
 if(req.method!=='POST'||req.headers.origin!==url||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
 res.setHeader('Content-Type','application/json')
 try{
 let raw='';req.setEncoding('utf8')
 for await(const block of req){raw+=block;if(raw.length>50000)throw Error('Scene too long. Split it into shorter lines.')}
 res.end(JSON.stringify(await api(req.url,JSON.parse(raw))))
 }catch(e){res.writeHead(400).end(JSON.stringify({error:e instanceof SyntaxError?'Invalid response.':e.message}))}
})
if(require.main===module){
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port already in use. If Take is running, open '+url:e.message);process.exitCode=1})
 server.listen(47827,'127.0.0.1',()=>{
 console.log('Take Voice Studio   '+url+'\nKeep this window open. Press Ctrl+C to stop.')
 if(!process.argv.includes('--quiet'))spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true})
 })
}
module.exports={server,api,crypt}
