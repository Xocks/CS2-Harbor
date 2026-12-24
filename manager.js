'use strict'
const fs=require('fs'),http=require('http'),os=require('os'),cp=require('child_process'),path=require('path'),dgram=require('dgram')
process.chdir(__dirname)
const wardrobeDB=require('./Cosmetics/database')
const plugins=require('./plugins')
const menuRoot=path.resolve('Cosmetics/Server/game')
const menuExe=path.join(menuRoot,'bin/win64/cs2.exe')
function menuCurrent(){
const v=read(path.join(menuRoot,'csgo/steam.inf'))
return !!v&&v===read(path.resolve(path.dirname(c.exe),'../../csgo/steam.inf'))&&exists(menuExe)&&exists(path.join(menuRoot,'csgo/addons/counterstrikesharp/plugins/MenuManagerCore/MenuManagerCore.dll'))
}
const {keys,labels,defaults,migratePresets}=require('./modes'),maps=require('./maps')
const read=f=>{try{return fs.readFileSync(f,'utf8').trim()}catch{return ''}},load=f=>JSON.parse(read(f)||'{}')
let c=load('settings.json'),list=maps.library(c),pid=+read('server.pid'),base={},current={},log='',info=null,stats=null,steam='未知',notice='',active='',prev='',queue=[],busy='',failed={},lastTick=0,until=0,attempts=0,playing=false,players=[],publicResult=null,watch=false,failCount=0
const wait=t=>new Promise(r=>setTimeout(r,t)),exists=fs.existsSync,check=(x,msg)=>{if(!x)throw Error(msg)}
const save=()=>{fs.writeFileSync('settings.tmp',JSON.stringify(c,null,2));fs.renameSync('settings.tmp','settings.json')}
function language(){
 const choice=read('language.txt')
 const system=process.env.HARBOR_WINDOWS_LANG||Intl.DateTimeFormat().resolvedOptions().locale
 return ['en','zh'].includes(choice)?choice:/^zh/i.test(system)?'zh':'en'
}
function lanAddresses(){
 return [...new Set(Object.values(os.networkInterfaces()).flat().filter(x=>x&&!x.internal&&x.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address)).map(x=>x.address+':'+c.port))]
}
function refresh(){list=maps.library(c)}
function launch(exe,args,hidden=true){let p=cp.spawn(exe,args,{env:{...process.env,HARBOR_LANG:language()},windowsHide:hidden,detached:true,stdio:'ignore'});p.on('error',()=>notice='无法启动 '+path.basename(exe));p.unref();return p}
function bridge(cmd){
if(!pid)return null
let a=[String(pid)]
if(cmd)a.push(cmd==='stats'?cmd:Buffer.from(cmd).toString('base64'))
let r=cp.spawnSync('Bridge.exe',a,{windowsHide:true,timeout:2500,encoding:'utf8'})
if(r.status!==0||/^(attach|write) error/.test(r.stdout))return null
return r.stdout}
function alive(){return !!bridge('stats')}
function send(cmd){check(pid&&bridge(cmd)==='','没有连接到本管理器启动的服务器')}
function applyKickRules(){
send('mp_autokick 0;mp_tkpunish 0;mp_spawnprotectiontime 0;mp_td_spawndmgthreshold 999999')
send('mp_td_dmgtokick 999999;mp_td_dmgtowarn 999999;sv_vote_issue_kick_allowed 0;sv_auto_cstrafe_kick 0')
send('sv_kick_players_with_cooldown 0;sv_reserve_slots_for_reconnecting_players_kick_prior 0;sv_banid_enabled 1')
}
function query(host,port,timeout=1200){
return new Promise(resolve=>{
const s=dgram.createSocket('udp4'),q=Buffer.from('\xff\xff\xff\xffTSource Engine Query\0','latin1'),t=performance.now()
let rounds=0,done=false
function finish(data){if(done)return;done=true;clearTimeout(timer);try{s.close()}catch{}resolve(data)}
let timer=setTimeout(()=>finish(null),timeout)
s.on('error',()=>finish(null));s.on('message',b=>{
if(b[4]===65&&rounds++<2&&b.length===9)return s.send(Buffer.concat([q,b.subarray(5)]))
if(b[4]!==73)return
let i=6;function str(){let j=b.indexOf(0,i);if(j<0)throw Error();let v=b.toString('utf8',i,j);i=j+1;return v}
try{let name=str(),map=str();str();str();i+=2;if(i+7>b.length)return
let sid=null,versionEnd=b.indexOf(0,i+7)
if(versionEnd>0&&versionEnd+1<b.length){let edf=b[versionEnd+1],at=versionEnd+2+((edf&128)?2:0);if((edf&16)&&at+8<=b.length)sid=String(b.readBigUInt64LE(at))}
finish({name,map,sid,humans:Math.max(0,b[i]-b[i+2]),max:b[i+1],bots:b[i+2],private:b[i+5],vac:b[i+6],ms:Math.round(performance.now()-t)})}catch{}
});s.connect(port,host,()=>{if(!done)s.send(q)})})}
function scrub(s){return s.split('\n').filter(x=>!/(password|token|account|authkey|secret|login|rcon|csp_|gslt|[a-f0-9]{24})/i.test(x)).map(x=>x.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g,'[地址]')).join('\n')}
function capture(){
let s=bridge()||''
if(/logged on.*\[G:|steamid\s*:\s*\[G:|assigned persistent gameserver/i.test(s))steam='持久服务器 ID 已识别'
else if(/anonymous gameserver|steamid\s*:\s*\[A:/i.test(s))steam='匿名登录'
if(/failed to log on|invalid token|account logon denied|invalid login/i.test(s))steam='登录失败'
log=scrub(s)
return log}
async function block(cmd){
const tag='CSPX'+Date.now()
send('echo '+tag)
for(let i=0;i<cmd.length;i+=6)send(cmd.slice(i,i+6).join(';'))
send('echo END'+tag)
for(let i=0;i<16;i++){await wait(150);let s=capture();if(s.includes('END'+tag))return s.split(tag)[2]||''}
throw Error('服务器未及时回显，请稍后重试')}
async function values(){
const v={}
let missing=keys
for(let pass=0;pass<2&&missing.length;pass++){
 const output=await block(missing)
 for(const line of output.split('\n')){
  const a=line.trim().match(/^(\w+) =\s*(.*)$/)
  if(a&&keys.includes(a[1])&&safeVal(a[1],a[2]))v[a[1]]=a[2]
 }
 missing=keys.filter(k=>!Object.hasOwn(v,k))
}
check(!missing.length,'参数读取不完整，请重试 · '+missing.join('、'))
current=v;return v}
const safeVal=(k,v)=>keys.includes(k)&&k!=='tv_enable'&&(/^(-?\d{1,6}(\.\d{1,8})?|true|false)$/.test(v)||(/_default_/.test(k)&&/^(weapon_[a-z0-9_]+( weapon_[a-z0-9_]+)*)?$/.test(v)))
function clean(x){let v={};for(let [k,a] of Object.entries(x)){check(safeVal(k,String(a)),'参数不可用 '+k);v[k]=String(a)}return v}
function matches(k,a){
 const b=current[k]
 if(k.includes('_default_'))return b===a
 const num=x=>x==='true'?1:x==='false'?0:Number(x)
 return Math.abs(num(a)-num(b))<0.000001
}
async function setVars(v){
 const target=clean(v)
 for(let attempt=0;attempt<2;attempt++){
 const cmds=Object.entries(target).filter(([k,a])=>!matches(k,a)).map(([k,a])=>k+' "'+a+'"')
 if(!cmds.length)break
 {
  const cheats=target.sv_cheats??current.sv_cheats
  await block([...(['1','true'].includes(cheats)?['sv_cheats 1']:[]),...cmds.filter(x=>!x.startsWith('sv_cheats ')),'sv_cheats '+cheats])
  await values()
 }
 }
 return Object.keys(target).filter(k=>!matches(k,target[k])).map(k=>labels[keys.indexOf(k)])
}
async function mode(name,patch){
 const reset=name===''
 check(patch||reset||Object.hasOwn(c.custom,name),'找不到模板')
 if(!info){check(!patch&&!reset&&!alive(),'请等待服务器就绪');c.mode=name;save();return}
 const v=await values()
 if(!Object.keys(base).length){
  base={...v}
  fs.writeFileSync('baseline.json',JSON.stringify({pid,stamp:read('stamp'),map:info.map,base},null,2))
 }
 const target=patch||(reset?base:c.custom[name])
 if(!patch)check(keys.every(k=>Object.hasOwn(target,k)),'模板参数不完整')
 active='正在应用'
 try{
  const failed=await setVars(target)
  applyKickRules()
  check(!failed.length,'下列参数未生效 · '+failed.join('、'))
 }catch(e){active='应用未确认';throw e}
 active=patch?'手动调节':name||'本图初始参数';c.mode=patch?'':name;save()
 notice='已核对 '+Object.keys(target).length+' 项参数，出生装备与经济可能下回合生效。'}
async function start(){
check(!alive(),'服务器已运行')
check(!c.locked||exists('room.bin'),'请先设置房间密码')
check(exists(c.exe),'找不到 CS2')
const useMenu=c.profile==='panorama'
if(useMenu)check(menuCurrent(),'请先同步饰品服版本或检查鼠标菜单文件')
await new Promise((resolve,reject)=>{let s=dgram.createSocket('udp4');s.on('error',()=>reject(Error('UDP 端口已占用')));s.bind(c.port,()=>{s.close();resolve()})})
if(useMenu)await wardrobeDB.start()
steam=c.lan?'LAN':exists('steam.bin')?'等待认证':'未填 GSLT · 本地测试';base={};current={};active='';prev='';info=null;log='';watch=false
let old=read('stamp')
let p=launch('CS2Private.exe',['run',useMenu?menuExe:c.exe,c.name,String(c.port),String(c.max),c.locked?'1':'0',c.vacOff?'insecure':'secure',c.lan?'lan':'default'])
for(let i=0;i<180;i++){
await wait(500)
if(old!==read('stamp'))pid=+read('server.pid')
if(old===read('stamp')||!alive()){if(p.exitCode!==null)break;continue}
capture()
let q=await query('127.0.0.1',c.port,650)
if(q&&q.name===c.name){
info=q;prev=q.map;watch=true;players=[]
applyKickRules()
if(p.exitCode===null)fs.writeFileSync('loaded.'+pid,'')
send('bot_kick;sv_cheats 0;status')
await wait(550);capture()
let preset=c.mode
if(c.restore&&c.map!=='de_dust2')await change(c.map)
if(preset&&!maps.valid(c.map))await mode(preset).catch(e=>{notice=e.message})
else active='原生地图规则'
return}}
if(old!==read('stamp')&&alive())send('quit')
throw Error('启动失败或核验服名超时，已请求停止，请检查游戏更新、配置和端口')}
async function stop(){
watch=false;queue=[];attempts=0
if(alive()){send('quit');for(let i=0;i<40&&alive();i++)await wait(400);check(!alive(),'退出超时，未强杀进程')}
pid=0;info=null;stats=null;players=[];current={};active='';steam='离线'
await wardrobeDB.stop()
}
const hubId='3355497176',hubReason='Movement Hub 原版中转图不支持独立服，请选择配套子图或官方地图。'
let loading=null
function normalizeStartup(){
migratePresets(c)
if(c.map===hubId){c.map='de_dust2';save()}
}
const pendingMigration=!c.fullPresets
normalizeStartup()
async function cancelLoad(){
if(!loading)return
loading.cancelled=true;queue=[]
for(let n=0;n<75&&busy;n++)await wait(50)
check(!busy,'操作即将结束，请稍后重试')
}
async function change(id){
check(id!==hubId,hubReason)

let m=list.find(x=>x.id===id);check(m,'请先添加地图')
if(!alive()){c.map=id;c.restore=true;save();return}
let workshop=maps.valid(id),before=info?.map
busy='加载 '+m.title;delete failed[id]
send(workshop?'host_workshop_map '+id:'map '+id)
let job=loading={id,cancelled:false},saw=false,unmatched=0
const guard=()=>check(!job.cancelled,'已取消等待，原生下载仍可能继续')
const deadline=Date.now()+(workshop?120000:35000)
for(let i=0;Date.now()<deadline;i++){
await wait(750);guard()
check(alive(),'服务进程已退出')
let q=await query('127.0.0.1',c.port,600)
guard();info=q
if(!q){saw=true;continue}
if(workshop&&(!i||i%4===0)){refresh();m=list.find(x=>x.id===id)||m}
if(q.map==='movement_hub')check(before===q.map,hubReason)
if(maps.matches(m,q.map)&&(before!==q.map||saw||i>6)){
info=q;prev=q.map;current={};base={};active='原生地图规则';players=[]
applyKickRules()
send('sv_cheats 0;sv_cheats')
await wait(450);guard();capture()
c.map=id;c.recent=[id,...c.recent.filter(x=>x!==id)].slice(0,30);save();refresh();lastTick=Date.now()
notice='地图已响应，已请求关闭作弊权限。工坊脚本可能再次改写规则。'
return}
if(before&&q.map!==before&&++unmatched>=5){
failed[id]='服务器实际载入 '+q.map+'，工坊名称未匹配。已解除等待。'
throw Error(failed[id])}
if(i%4===0&&/failed to download|download failed|failed to get workshop/i.test(capture().split('host_workshop_map '+id).pop()))break
}
failed[id]='未确认载入，检查控制台后重试';throw Error(failed[id])}
async function run(task,title){
check(!busy,'正在'+busy);busy=title;notice=''
try{return await task()}catch(e){notice=e.message;throw e}finally{loading=null;busy=''}}
let last=null,running=false
async function tick(){
if(running)return;running=true
try{
let p=bridge('stats')
if(!p){if(++failCount<3)return
stats=null;info=null;players=[]
if(!busy&&watch&&c.auto&&attempts<3&&Date.now()>until){attempts++;until=Date.now()+60000;run(start,'恢复服务').catch(()=>{watch=true})}
return}
failCount=0
let [cpu,mem,since]=p.split(' ').map(Number),now=Date.now()
stats={pid,mem:Math.round(mem/1048576),since,cpu:last&&last.pid===pid?Math.max(0,(cpu-last.cpu)/100/(now-last.now)/os.cpus().length).toFixed(2):null}
last={cpu,now,pid}
let q=await query('127.0.0.1',c.port)
info=q;capture();
if(!busy){

if(q&&q.vac&&['等待认证','未知','认证未确认'].includes(steam)){steam='VAC 已开启，凭据状态待确认';send('status')}
if(q&&!q.vac&&steam==='未知')steam='认证未确认'
if(q&&q.map!==prev){applyKickRules();players=[];base={};current={};prev=q.map;active='原生地图规则';lastTick=now}
if(q&&!q.humans&&queue.length)run(()=>change(queue.shift()),'队列').catch(()=>{queue=[]})
else if(q&&c.rotate&&c.fav.length>1&&now-lastTick>c.rotate*60000){lastTick=now;run(()=>change(c.fav[(c.fav.indexOf(c.map)+1)%c.fav.length]),'轮换').catch(()=>{})}
}
}finally{running=false}}
async function diagnose(){
check(c.remote,'先填写公网地址')
let [h,p]=c.remote.split(':'),a=[],good=0
for(let i=0;i<5;i++){
let q=await query(h,+p,2200)
if(q){a.push(q.ms);if(info&&q.name===info.name&&q.map===info.map)good++}
await wait(300)}
publicResult={time:new Date().toLocaleTimeString(),good,ms:a,host:c.remote}
return publicResult}
const cmdOk=/^(?:status|stats|bot_kick|bot_add(?:_ct|_t)?|mp_restartgame [1-9]|mp_warmup_end|mp_warmup_start|ds_workshop_listmaps|listid|sv_cheats|say [\p{L}\p{N} .,!?，。！？_-]{1,90}|(?:help|find) [a-z0-9_]{2,45})$/u
async function onlineWardrobe(){
 const file=path.join(menuRoot,'csgo/addons/counterstrikesharp/plugins/MovementMenu/online.json')
 const key=require('crypto').randomUUID().replaceAll('-','')
 send('private_wardrobe_list '+key)
 for(let i=0;i<40;i++){
  await wait(60)
  const data=load(file)
  if(data.key!==key)continue
  try{fs.unlinkSync(file)}catch{}
  return data.rows.filter(p=>/^7656119\d{10}$/.test(p.steam)&&Number.isInteger(p.uid)&&Number.isInteger(p.slot))
 }
 throw Error('未收到在线名单，请确认已重启饰品服加载新版插件')
}
async function playerWardrobe(op,x){
 const rows=await onlineWardrobe()
 if(op==='onlinePaintPlayers')return rows
 const p=rows.find(p=>p.steam===x.steam)
 if(!p)throw Error('玩家已离线，请刷新名单')
 if(op==='playerPaints')return wardrobeDB.equipped(p.steam)
 await wardrobeDB.give(x)
 try{send('private_wardrobe_refresh '+p.slot+' '+p.uid);return true}catch{return false}
}
async function api(op,x){
if(['stop','restart','map'].includes(op)&&loading)await cancelLoad()
switch(op){
case 'cancel':return cancelLoad()
case 'language':check(['auto','zh','en'].includes(x),'无效选项');fs.writeFileSync('language.txt',x);return
case 'lan':check(!busy&&!alive(),'请先停服');c.lan=x==='on';save();return
case 'state':return {lanIPs:c.lan?lanAddresses():[],c,stats,info,steam,active,notice:info?.map==='movement_hub'?hubReason:notice,busy,loading:loading?.id,current,queue,failed,publicResult,players,log,token:exists('steam.bin'),pw:exists('room.bin'),manager:Math.round(process.memoryUsage().rss/1048576)}
case 'library':return {list,keys,labels,defaults,editorVersion:3,onlineWardrobe:true,joinCS2:2,pluginCenter:1,pluginTranslate:true}
case 'abilityPanel':{
 const exe=path.join(__dirname,'PlayerAbilitiesManager.exe')
 const dir=path.join(menuRoot,'csgo/addons/counterstrikesharp/plugins/PlayerAbilities')
 check(exists(exe),'未找到技能面板，请更新管理器')
 launch(exe,[dir],false)
 return
}
case 'pluginList':return plugins.list()
case 'pluginSearch':return plugins.search(x)
case 'pluginTranslate':return plugins.translate(x)
case 'pluginRelease':return plugins.release(x)
case 'pluginFolder':return plugins.folder(x)
case 'pluginDiscard':check(!busy,'请等待当前操作完成');return plugins.discard()
case 'pluginPrepare':
case 'pluginApply':
check(!stats&&!info&&!alive(),'请先停服再修改插件')
return run(()=>op==='pluginPrepare'?plugins.prepare(x):plugins.apply(x),'处理饰品服插件')
case 'onlinePaintPlayers':
case 'playerPaints':
case 'givePaint':
check(c.profile==='panorama'&&info,'请在饰品服运行时操作')
return run(()=>playerWardrobe(op,x),'访问玩家饰品')
case 'routes':return require('./sakura').list(c.port,x==='refresh')
case 'wardrobe':return wardrobeDB.catalog(language())
case 'start':return run(start,'启动')
case 'stop':return run(stop,'关闭')
case 'restart':return run(async()=>{await stop();await start()},'重启')
case 'capacity':{
check(Number.isInteger(x)&&x>=1&&x<=64,'请填写 1 到 64 的整数。')
c.max=x;save();return c.max}
case 'profile':{
check(!busy&&!alive(),'请先关闭当前服务器后再切换')
check(['native','panorama'].includes(x),'无效环境')
if(x==='panorama')check(menuCurrent(),'请先同步饰品服版本')
c.profile=x;queue=[];active='';info=null;current={};base={};prev='';notice='已恢复原生环境。'
if(x==='panorama')notice='已选择鼠标菜单服，开服后对所有地图使用该环境。'
save();refresh();return}
case 'vacNext':check(!busy&&!alive(),'停服后才可修改 VAC');check(['on','off'].includes(x),'无效选项');c.vacOff=x==='off';save();return
case 'keys':launch('CS2Private.exe',['keys'],false);return
case 'settings':{
check(/^[\p{L}\p{N} ._-]{1,48}$/u.test(x.name)&&Number.isInteger(x.port)&&x.port>1024&&x.port<65536&&Number.isInteger(x.max)&&x.max>=1&&x.max<=64,'检查名称、端口和人数')
check(!x.remote||(/^[a-z0-9.-]+:\d{1,5}$/i.test(x.remote)&&+x.remote.split(':')[1]>0&&+x.remote.split(':')[1]<65536),'公网格式为 域名:端口')
check(!x.locked||exists('room.bin'),'请先在本机凭据窗口设置密码')
check(!alive()||x.port===c.port,'修改端口前先停服')
check([0,10,20,30,60].includes(x.rotate)&&['dark','light','auto'].includes(x.theme),'选项错误')
for(let k of ['name','port','max','remote','locked','auto','restore','theme','rotate'])c[k]=x[k]
publicResult=null;save();return}
case 'joinCS2':
case 'join':check(!busy,'请等当前操作完成');return require('./join').join(c,x,stats?.pid,query)
case 'probe':return diagnose()
case 'add':{let a=await maps.add(x);c.ids=[...new Set([...c.ids,...a])];save();refresh();return a.length}
case 'metadata':refresh();await maps.details(list.filter(m=>!m.official).map(m=>m.id).slice(0,100));refresh();return
case 'fav':check(list.some(m=>m.id===x),'无此地图');c.fav=c.fav.includes(x)?c.fav.filter(i=>i!==x):[...c.fav,x];save();return
case 'queue':check(x!==hubId,hubReason);check(info&&maps.valid(x)&&list.some(m=>m.id===x),'先开启服务器');if(!queue.includes(x))queue.push(x);return
case 'clear':queue=[];return
case 'map':return run(()=>change(x),'切图')
case 'mode':return run(()=>mode(x),'应用预设')
case 'read':return run(values,'回读参数')
case 'patch':check(keys.every(k=>Object.hasOwn(x,k)),'请刷新管理器后应用全部参数');return run(()=>mode(null,clean(x)),'调整参数')
case 'custom':{
check(!busy,'请等待当前操作完成')
check(/^[\p{L}\p{N} _·-]{1,32}$/u.test(x.name)&&x.name.trim()===x.name&&!(x.name in Object.prototype),'请换个名称，最多 32 字')
const v=clean(x.v)
check(keys.every(k=>Object.hasOwn(v,k)),'请刷新管理器后保存全部参数')
delete c.custom[x.name]
c.custom={[x.name]:v,...c.custom}
save();return}
case 'removeMode':
check(!busy,'请等待当前操作完成')
check(Object.hasOwn(c.custom,x),'模板已删除')
delete c.custom[x]
if(c.mode===x)c.mode=''
if(active===x)active='已移除的模板'
save();return
case 'players':return run(async()=>{let s=await block(['status']);players=s.split('\n').filter(l=>/^\s*\d+\s+(BOT|[\d:]+)\s+/.test(l));return players},'读取玩家')
case 'pin':check(cmdOk.test(x),'只能收藏常用命令');c.pins=c.pins.includes(x)?c.pins.filter(i=>i!==x):[...c.pins,x];save();return
case 'cmd':{
check(!busy,'请等待当前操作完成')
check(typeof x==='string'&&!/[\r\n;\\]|password|token|account|authkey|secret|login|rcon|gslt|[a-f0-9]{24}/i.test(x),'禁止输入敏感内容或复合命令')
if(cmdOk.test(x)||/^(kickid \d{1,5}|banid \d{1,5} \d{1,5} kick|removeid (STEAM_[01]:[01]:\d+|\[U:1:\d+\]))$/.test(x)||keys.includes(x)){send(x);return}
let [k,...a]=x.split(' ');return run(()=>mode(null,clean({[k]:a.join(' ')})),'调整参数')}
case 'backup':fs.copyFileSync('settings.json','backup.json');return
case 'restore':check(!alive(),'恢复前先停服');check(exists('backup.json'),'没有备份');c=load('backup.json');normalizeStartup();save();refresh();return
case 'exit':check(!busy&&!alive(),'请先停止服务器');await wardrobeDB.stop();setTimeout(()=>process.exit(),500);return
default:throw Error('未知操作')}}
const addr='127.0.0.1:32731',url='http://'+addr
function open(){
 const id=require('crypto').randomUUID().slice(0,8)
 const helper=path.join(__dirname,'WindowPlacement.exe')
 const track=exists(helper)
 if(track)launch(helper,[id],false)
 const edge=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean).map(dir=>path.join(dir,'Microsoft/Edge/Application/msedge.exe')).find(f=>exists(f))
 if(!edge)return launch(path.join(process.env.SystemRoot,'explorer.exe'),[url],false)
 launch(edge,['--app='+url+(track?'/#window-'+id:'')],false)
}
let action=process.argv[2]||'open'
const server=http.createServer(async(req,res)=>{
res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src https: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
try{
check(req.headers.host===addr,'仅本机访问')
if(req.method==='GET'&&['/','/ui.js','/ui.css','/en.js','/language.js'].includes(req.url)){
let file=req.url==='/'?'index.html':req.url.slice(1)
res.setHeader('Content-Type',({'en.js':'application/javascript','language.js':'application/javascript','ui.js':'application/javascript','ui.css':'text/css','index.html':'text/html'})[file]+'; charset=utf-8');if(file==='index.html')return res.end(read(file).replace('LANGUAGE_CODE',language()).replace('LANGUAGE_CHOICE',['zh','en'].includes(read('language.txt'))?read('language.txt'):'auto'))
res.end(fs.readFileSync(file));return}
check(req.method==='POST'&&['/api','/plugin-zip'].includes(req.url)&&req.headers['x-cs2']==='local'&&(!req.headers.origin||req.headers.origin===url),'拒绝跨站访问')
if(req.url==='/plugin-zip'){
 check(!busy&&!stats&&!info&&!alive(),'请先停服再导入插件')
 let chunks=[],size=0
 for await(const chunk of req){size+=chunk.length;check(size<=plugins.limit,'ZIP 最大 32 MB');chunks.push(chunk)}
 check(!stats&&!info&&!alive(),'请先停服')
 const v=await run(()=>plugins.prepare({},Buffer.concat(chunks)),'检查插件包')
 res.end(JSON.stringify({v}));return
}
let raw='';req.setEncoding('utf8')
for await(let s of req){raw+=s;check(raw.length<64000,'请求过长')}
let {op,x}=JSON.parse(raw)
res.setHeader('Content-Type','application/json');res.end(JSON.stringify({v:await api(op,x)}))
}catch(e){res.end(JSON.stringify({error:e.message.slice(0,150)}))}})
server.on('error',async e=>{
if(e.code!=='EADDRINUSE')return process.exit(1)
if(action==='open')open()
else await fetch(url+'/api',{method:'POST',headers:{'x-cs2':'local'},body:JSON.stringify({op:action})}).catch(()=>{})
process.exit()})
server.listen(32731,'127.0.0.1',async()=>{
if(pendingMigration)save()
lastTick=Date.now()
if(alive()){
watch=true;await tick()
let b=load('baseline.json');if(b.pid===pid&&b.stamp===read('stamp')&&b.map===info?.map&&keys.every(k=>Object.hasOwn(b.base||{},k)))base=b.base
}else pid=0
setInterval(()=>tick().catch(()=>{}),3500)
if(action==='open')open()
if(['start','stop'].includes(action))api(action).catch(e=>notice=e.message)
})
