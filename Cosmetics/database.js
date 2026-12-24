'use strict'
const fs=require('fs'),path=require('path'),cp=require('child_process')
const root=path.join(__dirname,'LocalDB'),data=path.join(root,'data')
const base=path.join(__dirname,'mariadb-11.4.10-winx64')
const exe=name=>path.join(base,'bin',name+'.exe')
const admin=path.join(root,'admin.ini'),init=path.join(root,'setup.sql')
const sleep=n=>new Promise(r=>setTimeout(r,n))
const options={cwd:root,windowsHide:true,stdio:'ignore'}
const run=(name,args)=>new Promise((resolve,reject)=>{
 const p=cp.spawn(exe(name),args,options)
 p.once('error',()=>reject(Error('无法运行数据库组件 '+name)))
 p.once('exit',code=>code===0?resolve():reject(Error('数据库操作失败 '+name+' ('+code+')')))
})
let db
function living(){return db&&db.exitCode===null&&db.signalCode===null}
async function start(){
 if(living())return
 fs.mkdirSync(root,{recursive:true})
 const config=JSON.parse(fs.readFileSync(path.join(__dirname,'Server/game/csgo/addons/counterstrikesharp/configs/plugins/WeaponPaints/WeaponPaints.json'),'utf8'))
 if(!/^[a-f0-9]{60}$/i.test(config.DatabasePassword)||config.DatabasePort!==33739)throw Error('饰品数据库配置已变动')
 if(!fs.existsSync(path.join(data,'mysql'))){
  const password=require('crypto').randomBytes(32).toString('hex')
  fs.writeFileSync(admin,'[client]\nuser=root\npassword='+password+'\nhost=127.0.0.1\nport=33739\nprotocol=tcp\n')
  await run('mariadb-install-db',['--datadir='+data,'--password='+password,'--port=33739'])
 }
 if(!fs.existsSync(admin))throw Error('缺少本机数据库凭据，请保留原数据目录')
 const user="'weaponpaints'@'127.0.0.1'"
 const log=path.join(root,'server.err')
 fs.writeFileSync(init,[
  'CREATE DATABASE IF NOT EXISTS weaponpaints CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
  'CREATE USER IF NOT EXISTS '+user+" IDENTIFIED BY '"+config.DatabasePassword+"';",
  'GRANT ALL PRIVILEGES ON weaponpaints.* TO '+user+';',''
 ].join('\n'))
 const offset=fs.existsSync(log)?fs.statSync(log).size:0
 const p=cp.spawn(exe('mariadbd'),['--no-defaults','--basedir='+base,'--datadir='+data,'--bind-address=127.0.0.1','--port=33739','--skip-name-resolve','--character-set-server=utf8mb4','--innodb-buffer-pool-size=64M','--init-file='+init,'--log-error='+log],options)
 db=p
 p.once('error',()=>{if(db===p)db=null})
 try{
  for(let i=0;i<240&&living();i++){
   await sleep(250)
   if(fs.existsSync(log)&&/ready for connections/i.test(fs.readFileSync(log).subarray(offset).toString())&&living())return
  }
  throw Error('饰品数据库未能就绪，请查看 Cosmetics/LocalDB/server.err')
 }finally{fs.rmSync(init,{force:true})}
}
async function stop(){
 if(!living())return
 await run('mariadb-admin',['--defaults-file='+admin,'shutdown'])
 for(let n=0;n<60&&living();n++)await sleep(200)
 if(living())throw Error('数据库仍在退出，请稍后再试')
 db=null
}
const pluginData=path.join(__dirname,'Server/game/csgo/addons/counterstrikesharp/plugins/WeaponPaints/data')
function items(type,lang='zh'){
 const file=locale=>path.join(pluginData,type+'_'+locale+'.json')
 const source=[...(lang==='en'?['en','en-US']:[]),'zh-CN','en','en-US'].map(file).find(f=>fs.existsSync(f))
 if(!source)return []
 return JSON.parse(fs.readFileSync(source,'utf8').replace(/^﻿/,''))
}
function catalog(lang){
 const rows=items('skins',lang).map(x=>{
   const [name,...rest]=x.paint_name.split('|')
   return [x.weapon_name,name.trim(),+x.paint?rest.join('|').trim():(lang==='en'?'Stock':'原版'),Number(x.paint),x.image.split('/').pop()]
 })
 for(const g of items('gloves',lang)){
  if(!g.weapon_defindex)continue
  const [name,label]=g.paint_name.split('|')
  rows.push(['glove_'+g.weapon_defindex,name.trim(),label?.trim()||String(g.paint),Number(g.paint),g.image.split('/').pop()])
 }
 return rows
}
function query(sql){
 if(!living())throw Error('本机饰品数据库未就绪')
 return new Promise((resolve,reject)=>{
  const p=cp.execFile(exe('mariadb'),['--defaults-file='+admin,'--protocol=tcp','--host=127.0.0.1','--port=33739','--batch','--skip-column-names','weaponpaints'],
   {cwd:root,windowsHide:true,timeout:8000},(err,out)=>err?reject(Error('饰品数据库操作失败，请检查本机数据库状态')):resolve(out))
  p.stdin.on('error',()=>reject(Error('数据库连接中断')))
  p.stdin.end(sql+';\n')
 })
}
const validSteam=id=>typeof id==='string'&&/^7656119\d{10}$/.test(id)
async function equipped(steam){
 if(!validSteam(steam))throw Error('玩家身份无效')
 // Only the selected knife and gloves are equipped. Other models retain their last paint.
 const sql=[
  "SELECT weapon_team,'skin',weapon_defindex,weapon_paint_id FROM wp_player_skins",
  "SELECT weapon_team,'knife',knife,0 FROM wp_player_knife",
  "SELECT weapon_team,'glove',weapon_defindex,0 FROM wp_player_gloves"
 ].map(s=>s+" WHERE steamid='"+steam+"'").join(' UNION ALL ')
 const rows=(await query(sql)).trim().split(/\r?\n/).map(line=>line.split('\t'))
 const defs=new Map(items('skins').map(r=>[Number(r.weapon_defindex),r.weapon_name]))
 const result=[]
 for(const team of ['2','3']){
  const active=rows.filter(r=>r[0]===team)
  const knife=active.find(r=>r[1]==='knife')?.[2]
  const glove=Number(active.find(r=>r[1]==='glove')?.[2])
  const skins=new Map(active.filter(r=>r[1]==='skin').map(r=>[Number(r[2]),Number(r[3])]))
  for(const [def,id] of defs){
   if(def>=500?id!==knife:!skins.get(def))continue
   result.push({team,id,num:skins.get(def)||0})
  }
  if(glove>0)result.push({team,id:'glove_'+glove,num:skins.get(glove)||0})
 }
 return result
}
async function give({steam,side,id,num}){
 if(!validSteam(steam)||!['both','2','3'].includes(side)||typeof id!=='string'||!Number.isSafeInteger(num)||num<0)throw Error('请核对玩家 SteamID64、阵营和饰品')
 const glove=id.startsWith('glove_')
 const item=items(glove?'gloves':'skins').find(r=>(glove?'glove_'+r.weapon_defindex:r.weapon_name)===id&&Number(r.paint)===num)
 const def=Number(item?.weapon_defindex)
 if(!Number.isSafeInteger(def)||def<=0||!/^(weapon|glove)_[a-z0-9_]+$/.test(id))throw Error('当前插件目录不支持该饰品')
 const sql=['START TRANSACTION']
 for(const team of side==='both'?[2,3]:[Number(side)]){
  const key="'"+steam+"',"+team
  if(glove)sql.push('INSERT INTO wp_player_gloves (steamid,weapon_team,weapon_defindex) VALUES ('+key+','+def+') ON DUPLICATE KEY UPDATE weapon_defindex=VALUES(weapon_defindex)')
  else if(def>=500&&def<600)sql.push("INSERT INTO wp_player_knife (steamid,weapon_team,knife) VALUES ("+key+",'"+id+"') ON DUPLICATE KEY UPDATE knife=VALUES(knife)")
  sql.push('INSERT INTO wp_player_skins (steamid,weapon_team,weapon_defindex,weapon_paint_id) VALUES ('+key+','+def+','+num+') ON DUPLICATE KEY UPDATE weapon_paint_id=VALUES(weapon_paint_id)')
 }
 await query([...sql,'COMMIT'].join(';\n'))
}
module.exports={start,stop,catalog,equipped,give}
