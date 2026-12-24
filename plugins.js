'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const exec=require('node:util').promisify(require('node:child_process').execFile)
const {join}=path,exists=fs.existsSync
const css=path.resolve(__dirname,'Cosmetics/Server/game/csgo/addons/counterstrikesharp')
const live=join(css,'plugins'),home=join(__dirname,'PluginCenter'),off=join(home,'disabled')
const history=join(__dirname,'backups','plugin-center'),marker='.cs2-manager.json'
const protectedNames=['movementmenu','menumanagercore','pmm_weaponpaints','weaponpaints','counterstrikesharp','metamod','multiaddonmanager']
const limit=32*1024*1024
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
// Labels for the existing custom builds only. Never reuse a label after DLL replacement.
const builds=new Map([['02278b1d40a71b73','1.3.01'],['49a604b5088bd5e1','1.2.4'],['2377f3bc3c7278c4','0.1.1-cn1'],['7150fdc8fb28cc79','build 484']])
const assert=(v,m)=>{if(!v)throw Error(m)}
const valid=n=>typeof n==='string'&&/^[a-z0-9_][a-z0-9_.+-]{0,90}$/i.test(n)&&!n.endsWith('.')&&!/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)
const isRepo=r=>typeof r==='string'&&/^[\w-]+\/[\w.-]+$/.test(r)&&!r.endsWith('.')&&r.length<150
const dirs=p=>exists(p)?fs.readdirSync(p,{withFileTypes:true}).filter(d=>d.isDirectory()&&valid(d.name)).map(d=>d.name):[]
const metadata=p=>{try{return JSON.parse(fs.readFileSync(join(p,marker),'utf8'))}catch{return null}}
function list(){
 const rows=[]
 for(const root of [live,off])for(const name of dirs(root)){
  const p=join(root,name),m=metadata(p)
  const locked=protectedNames.includes(name.toLowerCase())||!m||m.name!==name
  const dll=join(p,name+'.dll'),main=exists(dll)
  const label=locked&&main&&protectedNames.includes(name.toLowerCase())?builds.get(hash(fs.readFileSync(dll)).slice(0,16)):''
  rows.push({name,locked,enabled:root===live,main,
   repo:!locked&&isRepo(m.repo)?m.repo:'',version:locked?label:m.version,
   digest:locked?'':m.digest,config:exists(join(css,'configs/plugins',name))})
 }
 const backups=dirs(history).sort().reverse().flatMap(id=>{
  const m=metadata(join(history,id))
  return m&&valid(m.name)?[{id,name:m.name,version:m.version}]:[]
 })
 const frameworks={'Metamod':'metamod/bin/win64/metamod.2.cs2.dll','CounterStrikeSharp':'counterstrikesharp/api/CounterStrikeSharp.API.dll','MultiAddonManager':'multiaddonmanager/bin/multiaddonmanager.dll'}
 return {rows,backups,frameworks:Object.entries(frameworks).map(([name,file])=>({name,found:exists(join(css,'..',file))}))}
}
async function get(url,binary=false){
 const signal=AbortSignal.timeout(binary?90000:20000)
 for(let i=0;i<5;i++){
  const u=new URL(url)
  assert(u.protocol==='https:'&&['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(u.host),'下载地址不受支持')
  const r=await fetch(u,{signal,redirect:'manual',headers:{'User-Agent':'CS2-Plugin-Center'}})
  if([301,302,303,307,308].includes(r.status)){
   await r.body?.cancel()
   url=new URL(r.headers.get('location'),url).href
   continue
  }
  if(!r.ok){
   await r.body?.cancel()
   throw Error(r.status===404?'仓库不存在或没有正式发行版':r.status===403||r.status===429?'GitHub 限流或拒绝访问，稍后重试或导入 ZIP':'GitHub 请求失败 '+r.status)
  }
  let size=0,chunks=[]
  for await(const chunk of r.body){
   size+=chunk.length
   assert(size<=(binary?limit:5*1024*1024),'文件超过大小限制')
   chunks.push(chunk)
  }
  return binary?Buffer.concat(chunks):JSON.parse(Buffer.concat(chunks).toString())
 }
 throw Error('下载重定向过多')
}
// Only translate public descriptions obtained directly from the GitHub API.
const descriptions=new Map(),translations=new Map()
function remember(map,key,value){
 map.set(key,value)
 if(map.size>500)map.delete(map.keys().next().value)
}
async function translate(repo){
 const source=descriptions.get(repo)
 assert(source,'请重新搜索后再翻译')
 if(translations.has(source))return translations.get(source)
 const lang=/[ぁ-んァ-ヶ]/.test(source)?'ja':/[가-힣]/.test(source)?'ko':/[а-яё]/i.test(source)?'ru':'en'
 const parts=[]
 let part=''
 for(const ch of source){
  if(Buffer.byteLength(part+ch)>500){parts.push(part);part=''}
  part+=ch
 }
 if(part)parts.push(part)
 let text=''
 for(const q of parts){
  const url=new URL('https://api.mymemory.translated.net/get')
  url.search=new URLSearchParams({q,langpair:lang+'|zh-CN'}).toString()
  const res=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'})
  assert(res.ok,'翻译服务暂不可用')
  const result=await res.json(),t=result.responseData?.translatedText
  assert(+result.responseStatus===200&&typeof t==='string'&&t.trim()&&!result.quotaFinished,'翻译服务限额或暂不可用')
  text+=t
 }
 const value={source,text}
 remember(translations,source,value)
 return value
}
async function search(q){
 q=String(q||'').trim()
 assert(q.length<=100,'搜索内容过长')
 const repo=q.replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'')
 if(isRepo(repo))return [{repo,description:'指定的 GitHub 仓库'}]
 const terms={'管理':'admin','投票':'vote','换图':'map','练习':'practice','机器人':'bot','皮肤':'skins','身法':'kz','计时':'timer','复活':'respawn','聊天':'chat','音乐':'music','娱乐':'fun','热身':'warmup','武器':'weapon','比赛':'match'}
 const keyword=Object.hasOwn(terms,q)?terms[q]:q
 const query=(keyword+' CounterStrikeSharp in:name,description,readme language:C# archived:false').trim()
 const r=await get('https://api.github.com/search/repositories?per_page=20&q='+encodeURIComponent(query)+(q?'':'&sort=stars'))
 return r.items.filter(i=>isRepo(i.full_name)).map(i=>{
  if(i.description)remember(descriptions,i.full_name,i.description)
  return {repo:i.full_name,description:i.description,stars:i.stargazers_count}
 })
}
async function release(repo){
 assert(isRepo(repo),'仓库名无效')
 const r=await get('https://api.github.com/repos/'+repo+'/releases/latest')
 return {repo,version:r.tag_name,id:r.id,assets:r.assets.filter(a=>/\.zip$/i.test(a.name)&&!/linux/i.test(a.name)&&a.size<=limit&&a.state==='uploaded')
 .map(a=>({id:a.id,name:a.name,size:a.size,digest:a.digest,url:a.browser_download_url}))}
}
function files(root,sub='',out=new Map()){
 for(const entry of fs.readdirSync(join(root,sub),{withFileTypes:true})){
  const key=join(sub,entry.name)
  assert(!entry.isSymbolicLink(),'不支持链接文件')
  if(entry.isDirectory())files(root,key,out)
  else if(key!==marker)out.set(key.toLowerCase(),key)
 }
 return out
}
let pending
function discard(){
 if(!pending)return
 clearTimeout(pending.timer)
 const dir=pending.dir
 pending=null
 fs.rmSync(dir,{recursive:true,force:true})
}
async function prepare(x,buffer){
 discard()
 let repo='',version='',asset='',verified=false
 if(!buffer){
  const rel=await release(x.repo)
  const a=rel.assets.find(a=>a.id===x.asset)
  assert(a&&rel.id===x.release&&rel.version===x.version,'发行包已变化，请重新查询')
  repo=rel.repo;version=rel.version;asset=a.name
  buffer=await get(a.url,true)
  assert(buffer.length===a.size,'下载不完整')
  if(a.digest){assert(a.digest==='sha256:'+hash(buffer),'GitHub 文件摘要校验失败');verified=true}
 }
 assert(buffer.length&&buffer.length<=limit,'ZIP 不能为空或超过 32 MB')
 fs.mkdirSync(home,{recursive:true})
 const dir=fs.mkdtempSync(join(home,'stage-'))
 try{
  fs.writeFileSync(join(dir,'package.zip'),buffer)
  const {stdout}=await exec('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',join(__dirname,'plugin-unpack.ps1'),dir],{windowsHide:true,timeout:45000})
  const dll=JSON.parse(stdout.trim()),name=dll.name
  assert(valid(name)&&!protectedNames.includes(name.toLowerCase()),'名称无效或属于受保护插件')
  const {rows}=list(),old=rows.find(r=>r.name.toLowerCase()===name.toLowerCase())
  assert(!old||(!old.locked&&old.name===name),'已有同名插件受保护')
  assert(!x.target||old?.name===x.target,'更新包的插件名称不一致')
  assert(!old||!repo||old.repo.toLowerCase()===repo.toLowerCase(),'来源不一致，禁止覆盖')
  const digest=hash(buffer)
  assert(!old||old.digest!==digest,'相同的安装包已安装')
  const preview={name,version:version||dll.version,asset,repo,digest,verified,previous:old?.version,enabled:old?.enabled??true,count:files(join(dir,'new')).size,token:crypto.randomUUID()}
  pending={dir,preview,oldDigest:old?.digest,timer:setTimeout(()=>{try{discard()}catch{}},600000).unref()}
  return preview
 }catch(e){
  fs.rmSync(dir,{recursive:true,force:true})
  if(e.stdout!==undefined)throw Error(e.stdout.trim().slice(0,90)||'无法解析 ZIP 或主 DLL，请选择 Windows 版单插件包')
  throw e
 }
}
function move(from,to){
 assert(!exists(to),'目标目录已存在，未覆盖')
 fs.mkdirSync(path.dirname(to),{recursive:true})
 fs.renameSync(from,to)
}
function replace(src,dst){
 if(!exists(dst))return move(src,dst)
 const backup=join(history,Date.now()+'-'+crypto.randomUUID())
 move(dst,backup)
 try{move(src,dst)}catch(e){move(backup,dst);throw e}
}
function apply(x){
 const {rows,backups}=list()
 if(x.action==='install'){
  assert(pending&&pending.preview.token===x.token,'预览已过期，请重新选择安装包')
  const {dir,preview:m}=pending,src=join(dir,'new')
  const old=rows.find(r=>r.name===m.name),dst=join(m.enabled?live:off,m.name)
  assert(!exists(join(m.enabled?off:live,m.name))&&(!exists(dst)?!m.previous:old&&!old.locked&&old.version===m.previous&&old.digest===pending.oldDigest),'目录状态已改变，请重新预览')
  const bundle=files(src),manifest=[]
  for(const [k,file] of bundle)manifest.push([k,hash(fs.readFileSync(join(src,file)))])
  // Carry forward runtime data and edited settings. Drop obsolete unmodified package files.
  if(old){
   const prior=new Map(metadata(dst).manifest)
   for(const [k,file] of files(dst)){
    const input=join(dst,file),binary=/\.(dll|pdb|deps\.json|runtimeconfig\.json)$/i.test(k)
    if(prior.has(k)&&(binary||hash(fs.readFileSync(input))===prior.get(k)))continue
    if(binary&&bundle.has(k))continue
    const target=join(src,bundle.get(k)||file)
    fs.mkdirSync(path.dirname(target),{recursive:true})
    fs.copyFileSync(input,target)
   }
  }
  fs.writeFileSync(join(src,marker),JSON.stringify({...m,manifest,token:undefined}))
  replace(src,dst)
  discard()
 }else{
  const row=rows.find(r=>r.name===x.name)
  assert(valid(x.name)&&!protectedNames.includes(x.name.toLowerCase())&&!row?.locked,'插件受保护')
  const dst=join(row&&!row.enabled?off:live,x.name)
  if(x.action==='restore'){
   assert(backups.some(b=>b.id===x.id&&b.name===x.name)&&(!exists(dst)||row),'备份或目标异常')
   replace(join(history,x.id),dst)
  }else{
   assert(row,'未找到插件')
   if(x.action==='remove')move(dst,join(history,Date.now()+'-'+crypto.randomUUID()))
   else if(x.action===(row.enabled?'disable':'enable'))move(dst,join(row.enabled?off:live,x.name))
   else throw Error('状态已变化，请刷新')
  }
 }
 return list()
}
function folder(name){
 const row=list().rows.find(r=>r.name===name)
 assert(row&&valid(name),'未找到插件')
 const p=row.config?join(css,'configs/plugins',name):join(row.enabled?live:off,name)
 require('node:child_process').spawn('explorer.exe',[p],{windowsHide:true,detached:true,stdio:'ignore'}).unref()
}
module.exports={list,search,translate,release,prepare,apply,folder,discard,limit}
