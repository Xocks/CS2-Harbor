'use strict'
const fs=require('node:fs'),path=require('node:path')
const config=path.join(process.env.ProgramData||'C:/ProgramData','SakuraFrpService','config.json')
const regions=[
 ['东北','辽宁|吉林|黑龙江|沈阳|大连|长春|哈尔滨|鞍山'],
 ['华北','北京|天津|河北|山西|内蒙古|石家庄|太原|廊坊|唐山|保定|呼和浩特'],
 ['华东','山东|济南|青岛|枣庄|潍坊|烟台|临沂|江苏|南京|常州|徐州|镇江|苏州|上海|浙江|宁波|杭州|温州|安徽|合肥|江西|南昌|福建|厦门|福州'],
 ['华中','湖南|长沙|湖北|武汉|河南|郑州|洛阳'],
 ['华南','广东|广州|东莞|佛山|深圳|珠海|广西|南宁|海南|海口'],
 ['西南','重庆|四川|成都|云南|昆明|贵州|贵阳|西藏'],
 ['西北','陕西|西安|新疆|甘肃|青海|宁夏|兰州|银川']
].map(([name,match])=>[name,new RegExp(match)])
let previous,flight,last=0
function classify(t,nodes){
 const n=nodes[t.node],port=Number(t.remote),target=Number(t.local_port)
 if(!n||t.type!=='udp'||!['localhost','127.0.0.1','::1'].includes(t.local_ip)||!Number.isInteger(port)||port<1||port>65535||!Number.isInteger(target))return []
 const host=String(n.host||'').trim().toLowerCase()
 if(!/^[a-z0-9.-]+$/.test(host))return []
 const label=String(n.name||'节点 '+t.node).slice(0,64),area=regions.find(([_,re])=>re.test(label))?.[0]||'其他'
 const network=label.match(/三线|多线|双线|联通|电信|移动/)?.[0]||'其他'
 const address=host+':'+port
 return [{name:String(t.name).slice(0,64),label,area,network,address,target,local:t.local_ip,online:t.online===true,
  lines:network==='三线'&&/三网.*DNS/i.test(n.description||'')&&!/^\d+\./.test(host)?['dx','yd','lt'].map(x=>x+'.'+address):[]}]
}
async function refresh(){
 try{
  const token=JSON.parse(fs.readFileSync(config,'utf8').replace(/^\uFEFF/,'')).token
  if(!token)throw Error()
  const get=async route=>{
   const res=await fetch('https://api.natfrp.com/v4/'+route,{redirect:'error',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8500)})
   if(!res.ok)throw Error()
   return res.json()
  }
  const [tunnels,nodes]=await Promise.all([get('tunnels'),get('nodes')])
  if(!Array.isArray(tunnels)||!nodes||!Object.keys(nodes).length)throw Error()
  const rows=tunnels.flatMap(t=>classify(t,nodes))
  return previous={at:Date.now(),rows}
 }catch{return {...(previous||{at:0,rows:[]}),error:'樱花同步失败，请确认客户端已登录且网络正常。'}}
}
async function list(port,force=false){
 if(!flight||Date.now()-last>(force?10000:60000)){last=Date.now();flight=refresh()}
 const data=await flight
 return {...data,port,rows:data.rows.filter(x=>x.target===Number(port))}
}
module.exports={list}
