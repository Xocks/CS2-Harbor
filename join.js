'use strict'
const cp=require('node:child_process'),fs=require('node:fs'),net=require('node:net')
const run=require('node:util').promisify(cp.execFile)
const steam=require('node:path').join(process.env['ProgramFiles(x86)']||'C:/Program Files (x86)','Steam','steam.exe')
const known=new Map()
function same(a,b){
 return !!(a&&b&&a.name===b.name&&a.map===b.map&&a.max===b.max&&a.vac===b.vac&&(!a.sid||!b.sid||a.sid===b.sid))}
async function prepare(c,way,pid,query){
 if(!['public','local'].includes(way))throw Error('加入方式不正确')
 if(!pid)throw Error('服务器尚未启动')
 const address=way==='local'?'127.0.0.1:'+c.port:c.remote
 if(!/^[a-z0-9.-]+:\d{1,5}$/i.test(address))throw Error('请检查联机地址')
 let [host,port]=address.toLowerCase().split(':')
 if(+port<1||+port>65535)throw Error('端口无效')
 const local=await query('127.0.0.1',c.port,1600)
 if(!local)throw Error('服务器暂未响应，请等地图加载完成')
 let ip=known.get(address.toLowerCase())||host
 if(way==='public'){
 const remote=await query(host,+port,2600)
 if(!same(local,remote))throw Error('公网 UDP 没有匹配当前地图，请检查隧道后重试')
 if(ip!==host&&(!net.isIPv4(ip)||!same(local,await query(ip,+port,2200))))ip=host}
 if(!fs.existsSync(steam))return {url:'steam://run/730//+connect%20'+ip+':'+port+'/',target:ip+':'+port,active:null,map:local.map}
 let active=null
 try{let {stdout}=await run('tasklist.exe',['/FI','IMAGENAME eq cs2.exe','/FO','CSV','/NH'],{windowsHide:true,timeout:4000})
 let pids=[...stdout.matchAll(/^"cs2\.exe","(\d+)"/gim)].map(m=>+m[1])
 if(pids.includes(pid))active=pids.some(p=>p!==pid)}catch{}
 const target=ip+':'+port
 const args=active===false?['-applaunch','730','+connect',target]:['--','steam://run/730//+connect%20'+target+'/']
 return {args,active,target,map:local.map}
}
async function join(c,way,pid,query){
 const plan=await prepare(c,way,pid,query)

 const child=cp.spawn(plan.url?require('node:path').join(process.env.SystemRoot,'explorer.exe'):steam,plan.url?[plan.url]:plan.args,{windowsHide:true,stdio:'ignore',detached:true})
 await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',()=>reject(Error('无法启动 Steam')))})
 child.unref()
 return {active:plan.active,target:plan.target,map:plan.map}
}
module.exports={prepare,join,same}
