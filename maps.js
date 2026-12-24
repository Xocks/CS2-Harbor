const fs=require('fs'),path=require('path')
const read=f=>{try{return fs.readFileSync(f,'utf8')}catch{return ''}}
let meta=JSON.parse(read('metadata.json')||'{}')
const dirs=d=>{try{return fs.readdirSync(d)}catch{return []}}
const valid=id=>/^\d{6,12}$/.test(id)
// Workshop UI and shared assets cannot be used as a level.
const addonOnly=new Set(['3469155349','3801628903','3804620612','3823363089','3543075867','3790436041','3819585733','3824983507','3849423707'])
// Read only the VPK index. The published folder can differ from the level name.
function mapNames(dir){
let file=dirs(dir).find(f=>f.endsWith('_dir.vpk'))||dirs(dir).find(f=>f.endsWith('.vpk'))
if(!file)return []
let fd,names=[]
try{
fd=fs.openSync(path.join(dir,file),'r')
let h=Buffer.alloc(28);fs.readSync(fd,h,0,28,0)
if(h.readUInt32LE(0)!==0x55aa1234)return []
let len=h.readUInt32LE(8)
if(!len||len>4194304)return []
let tree=Buffer.alloc(len);fs.readSync(fd,tree,0,len,h.readUInt32LE(4)===2?28:12)
let p=0;function word(){let j=tree.indexOf(0,p);if(j<0)throw Error();let v=tree.toString('utf8',p,j);p=j+1;return v}
for(let ext;ext=word();)for(let folder;folder=word();)for(let name;name=word();){
if(ext==='vpk'&&folder==='maps'&&/^[a-z0-9_-]+$/i.test(name))names.push(name)
p+=18+tree.readUInt16LE(p+4)}
}catch{}finally{if(fd!==undefined)fs.closeSync(fd)}
return names}
function matches(m,name){
return [m.id,m.map,...(m.levels||[])].some(v=>v&&v.toLowerCase()===name.toLowerCase())}
function library(c){
const bin=path.dirname(c.exe),game=path.resolve(bin,'../..'),lib=path.resolve(game,'../../..')
const serverGame=c.profile==='panorama'?path.join(__dirname,'Cosmetics/Server/game'):game
const client=path.join(lib,'workshop/content/730'),server=path.join(serverGame,'bin/win64/steamapps/workshop/content/730')
const maps=dirs(path.join(serverGame,'csgo/maps')).filter(x=>/^(de|cs|ar)_[a-z0-9_]+\.vpk$/.test(x)&&!x.includes('vanity')).map(x=>({id:x.slice(0,-4),title:x.slice(0,-4),official:true}))
for(let id of new Set([...dirs(client),...dirs(server),...c.ids])){
if(!valid(id)||addonOnly.has(id))continue
let m={id,title:id,...meta[id]}
for(let [d,k] of [[client,'client'],[server,'installed']]){
const dir=path.join(d,id)
m[k]=dirs(dir).some(x=>x.endsWith('.vpk'))
let txt=read(path.join(dir,'publish_data.txt'))
m.title=txt.match(/"title"\s+"([^"]+)"/)?.[1]||m.title
m.map=txt.match(/"source_folder"\s+"([^"]+)"/)?.[1]||m.map
}
m.levels=mapNames(path.join(m.installed?server:client,id));if(id==='3355497176'){m.map='movement_hub';m.blocked=true}
if(m.client||m.installed||c.ids.includes(id))maps.push(m)
}
return maps}
async function post(api,ids,collection=false){
let body=new URLSearchParams({[collection?'collectioncount':'itemcount']:ids.length})
ids.forEach((id,i)=>body.set('publishedfileids['+i+']',id))
let r=await fetch('https://api.steampowered.com/ISteamRemoteStorage/'+api+'/v1/',{method:'POST',body,signal:AbortSignal.timeout(12000)})
return (await r.json()).response}
async function details(ids){
let items=(await post('GetPublishedFileDetails',ids)).publishedfiledetails
for(let m of items)if(m.result===1&&m.consumer_app_id==730)meta[m.publishedfileid]={title:m.title,author:m.creator,cover:m.preview_url,updated:m.time_updated}
fs.writeFileSync('metadata.json',JSON.stringify(meta))
return ids.filter(id=>meta[id])}
async function add(raw){
let id=String(raw).trim()
if(!valid(id))id=id.match(/[?&]id=(\d{6,12})(?:&|$)/)?.[1]
if(!id)throw Error('请输入工坊 ID 或分享链接')
let ids
try{ids=(await post('GetCollectionDetails',[id],true)).collectiondetails[0].children?.map(x=>x.publishedfileid)}catch{}
if(!ids?.length)ids=[id]
let ok=[]
for(let i=0;i<ids.length;i+=50)ok.push(...await details(ids.slice(i,i+50)))
if(!ok.length)throw Error('未获取到公开的 CS2 项目')
return ok}
module.exports={matches,library,details,add,valid}
