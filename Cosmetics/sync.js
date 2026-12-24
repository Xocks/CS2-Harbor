'use strict'
// Copy binaries, never overwrite existing linked assets. Only static game VPKs share storage.
const path=require('path'),fs=require('fs')
const cfg=require('../settings.json')
const src=path.resolve(path.dirname(cfg.exe),'../..'),dest=path.join(__dirname,'Server/game')
if(path.parse(src).root!==path.parse(dest).root||src===dest||dest.startsWith(src+path.sep))throw Error('隔离目录不正确')
const record=path.join(__dirname,'assets.json')
let count=0,linked=0
const assets=[]
function copy(dir){
 for(let f of fs.readdirSync(path.join(src,dir),{withFileTypes:true})){
 const rel=dir+'/'+f.name,from=path.join(src,rel),to=path.join(dest,rel)
 if(f.isSymbolicLink())continue
 if(f.isDirectory()){
 if(/^(bin\/win64\/steamapps|csgo\/(addons|save|replays|demos|rpt|_iconcache|overrides))$/i.test(rel))continue
 copy(rel);continue}
 if(!f.isFile())continue
 const link=f.name.endsWith('.vpk')
 if(!link){
 if(dir==='csgo/cfg'){if(!/^(gamemode_[a-z0-9_]+|server_default)\.cfg$|^(boot|machine_convars_default|user_keys_default|user_keys_dev_default)\.vcfg$/.test(f.name))continue}
 else if(dir==='core/cfg'&&f.name.endsWith('.vcfg')||dir==='csgo/resource'&&f.name.endsWith('.txt')||dir==='bin'&&f.name.endsWith('built_from_cl.txt')){}
 else if(dir.startsWith('csgo/cfg/'))continue
 else if(!/\.(dll|exe|gi|inf|signatures|vdata_c|vxml_c|vcss_c|vtex_c|vmat_c|vmdl_c|vsnd_c|vjs_c|vfont|vphys_c|vpcf_c|vagrp_c|vpost_c|vmap_c|vman_c|vwrld_c|vpk_c)$/i.test(f.name)&&f.name!=='steam_appid.txt'&&!/^gamemodes.*\.txt$/i.test(f.name))continue
 }
 fs.mkdirSync(path.dirname(to),{recursive:true})
 if(link){
 assets.push(rel)
 if(fs.existsSync(to)){
 if(fs.statSync(to,{bigint:true}).ino===fs.statSync(from,{bigint:true}).ino)continue
 fs.unlinkSync(to)}
 fs.linkSync(from,to);linked++
 }else{
 if(fs.existsSync(to)&&fs.statSync(to).nlink>1)throw Error('Unexpected linked program: '+rel)
 if(rel==='csgo/gameinfo.gi'){
 const t=fs.readFileSync(from,'utf8').replace(/^([ \t]*)Game[ \t]+csgo[ \t]*\r?$/m,'$1Game\tcsgo/addons/metamod\n$1Game\tcsgo')
 if(!t.includes('Game\tcsgo/addons/metamod'))throw Error('gameinfo.gi search path format changed')
 fs.writeFileSync(to,t)
 }else fs.copyFileSync(from,to)
 count++
 }
 }}
for(let d of ['bin','core','csgo','csgo_core','csgo_imported','csgo_lv','csgo_community_addons'])copy(d)
fs.mkdirSync(path.join(dest,'csgo_addons'),{recursive:true})
if(fs.existsSync(record))for(let rel of JSON.parse(fs.readFileSync(record,'utf8'))){
 if(assets.includes(rel)||!/^([a-z0-9_-]+\/)+[a-zA-Z0-9_.-]+\.vpk$/.test(rel))continue
 const file=path.resolve(dest,rel)
 if(file.startsWith(dest+path.sep)&&fs.existsSync(file)&&!fs.existsSync(path.join(src,rel)))fs.unlinkSync(file)
}
fs.writeFileSync(record,JSON.stringify(assets))
console.log('Isolated files',count,'linked archives',linked,'total archives',assets.length)
