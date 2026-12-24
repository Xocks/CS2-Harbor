'use strict'
const fs=require('node:fs'),path=require('node:path')
const readline=require('node:readline/promises')
process.chdir(__dirname)
const zh=/^zh/i.test(process.env.HARBOR_WINDOWS_LANG||Intl.DateTimeFormat().resolvedOptions().locale)
const local=(cn,en)=>zh?cn:en
async function setup(){
  if(fs.existsSync('settings.json')){
    console.log(local('保留已有配置。','Keeping existing settings.'))
    return
  }
  const input=readline.createInterface({input:process.stdin,output:process.stdout})
  const defaultPath=path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','Steam','steamapps','common','Counter-Strike Global Offensive','game','bin','win64','cs2.exe')
  try{
    const answer=await input.question(local('输入 cs2.exe 完整路径，回车使用默认值','Full path to cs2.exe, Enter for default')+' ['+defaultPath+']\n> ')
    const exe=path.resolve(answer.trim().replace(/^"|"$/g,'')||defaultPath)
    if(path.basename(exe).toLowerCase()!=='cs2.exe'||!fs.statSync(exe,{throwIfNoEntry:false})?.isFile()||
       !fs.existsSync(path.resolve(path.dirname(exe),'../../csgo/steam.inf')))
      throw Error(local('找不到游戏。请检查路径并重试。','Game not found. Check the path and try again.'))
    const config={exe,name:'CS2 Harbor',port:27015,max:10,locked:false,remote:'',theme:'auto',
      auto:false,restore:false,ids:[],fav:[],recent:[],custom:{},mode:'',map:'de_dust2',
      pins:[],rotate:0,profile:'native',vacOff:false}
    fs.writeFileSync('settings.json',JSON.stringify(config,null,2),{flag:'wx'})
    console.log(local('配置已保存。请运行 CS2Private.exe。','Settings saved. Open CS2Private.exe.'))
  }finally{input.close()}
}
setup().catch(e=>{console.error(e.message);process.exitCode=1})
