'use strict'
// Identify this Edge app window unambiguously, even with multiple managers open.
if(/^#window-[a-f0-9]{8}$/.test(location.hash)){
 const title=document.title
 document.title=title+' · '+location.hash.slice(8)
 history.replaceState(null,'',location.pathname)
 setTimeout(()=>{document.title=title},4500)
}
const $=s=>document.querySelector(s),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let S,L,page=0,tab='全部',search='',historyCmd=[],timer,historyPos=0
const movement=['3355497176']
const names=['服务器总览','地图管理','娱乐模式','玩家管理','网络管理','控制台','设置']
const shapes=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21ZM9 3V18M15 6V21','M3 7H21M3 17H21M8 4V10M16 14V20','M3 21Q3 14 10 14T17 21M10 3A4 4 0 1 0 10 11A4 4 0 1 0 10 3M17 5Q23 8 17 11M18 14Q22 16 22 20','M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M3 12H21M12 3Q4 12 12 21Q20 12 12 3','M3 4H21V20H3ZM7 9L10 12L7 15M13 15H17','M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12']
const btn=(a,t,x='',cl='',off=false)=>'<button data-a="'+a+'" data-x="'+esc(x)+'" class="'+cl+'" '+(off?'disabled':'')+'>'+esc(t)+'</button>'
const bar=(...a)=>'<div class="bar">'+a.join('')+'</div>',grid=a=>'<div class="grid">'+a+'</div>',card=(title,body)=>'<article><h2>'+esc(title)+'</h2>'+body+'</article>',tile=(t,v,s)=>'<div class="tile"><small>'+esc(t)+'</small><strong>'+esc(v??'未知')+'</strong><small>'+esc(s)+'</small></div>'
const common=['status','bot_kick','bot_add_ct','bot_add_t','mp_restartgame 1','mp_warmup_end','sv_cheats 1','sv_cheats 0','ds_workshop_listmaps']
const saved=()=>JSON.parse(localStorage.getItem('cs2.shortcuts')||'[]')
const quick=()=>bar(...[...new Set([...saved(),...S.c.pins,...common])].map((v,i)=>btn('cmd',({'bot_kick':'清空 BOT','bot_add_ct':'加一名 CT','bot_add_t':'加一名 T','mp_restartgame 1':'重启回合','mp_warmup_end':'结束热身','sv_cheats 1':'开启作弊','sv_cheats 0':'关闭作弊','status':'玩家状态','ds_workshop_listmaps':'工坊列表'})[v]||v,v)))
const field=(id,title,value)=>'<label>'+esc(title)+'<input id="'+id+'" value="'+esc(value)+'"></label>'
const select=(id,title,opts,v)=>'<label>'+title+'<select id="'+id+'">'+Object.entries(opts).map(([k,n])=>'<option value="'+esc(k)+'" '+(String(v)===k?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'
const check=(k,n)=>'<label><input id="'+k+'" type="checkbox" '+(S.c[k]?'checked':'')+'> '+n+'</label>'
async function api(op,x){let r=await fetch('/api',{method:'POST',headers:{'X-CS2':'local'},body:JSON.stringify({op,x})});let b=await r.json();if(b.error)throw Error(b.error);return b.v}
function toast(t){clearTimeout(timer);$('#toast').textContent=t;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,4000)}
function join(){return ['127.0.0.1:'+S.c.port,S.c.remote].slice(0,S.c.lan?1:2).map((h,i)=>'<div class="row"><div><small>'+(i?'公网 · 私下分享':'本机直连')+'</small><h3>'+esc(h||'未设置')+'</h3></div>'+bar(btn('copy','复制指令','connect '+h,'',!h),btn('join','启动 CS2 并复制指令',i?'public':'local','primary',!h||!S.info||!!S.busy))+'</div>').join('<hr style="border:0;border-top:1px solid var(--line);margin:15px 0">')}
function trainingGroup(m){
const key=(m.levels?.length?m.levels:[m.map,m.title]).map(v=>String(v||'').split('/').pop().toLowerCase()).find(v=>/^(kz|surf|bhop)_/.test(v))
return key?({kz:'KZ',surf:'Surf',bhop:'Bhop'})[key.split('_')[0]]:''
}
function movementPanel(){
const q=S.info,group=q?trainingGroup({levels:[q.map]}):''
return card('中文身法菜单　·　'+(q?(group?group+' 地图':'当前地图不启用'):'按地图自动启用'),
'<p>KZ 首次出生只尝试打开进阶电台，不弹鼠标菜单。未弹出时在控制台输入 radio1。Surf 和 Bhop 保留原设置。聊天输入 !kz 可手动打开设置。每人每种玩法独立记住偏好，换图会清空存点。其他地图不启用身法功能。</p>'+
bar(...['KZ','Surf','Bhop'].map(g=>btn('training',g+' 地图',g)),...['!kz','!cp','!tp'].map(v=>btn('copy','复制 '+v,v)))+
'<h3>左侧快捷栏与中文电台</h3><p>聊天输入 !quick 打开左侧鼠标面板。原生电台独立使用，无需改键。控制台输入 radio1 打开进阶电台，输入 radio 打开简易电台。</p>'+
'<p>进阶电台　1 存点　2 传送　3 上一个　4 下一个　5 撤销传送　6 暂停或继续秒表　7 回起点</p>'+
'<p>简易电台　1 存点　2 传送　3 暂停或继续秒表　4 回起点。首次加载电台资源后如没有更新，重新连接一次。</p>'+
bar(btn('copy','复制 radio1','radio1','primary'),btn('copy','复制 radio','radio'),btn('copy','复制 !quick','!quick')))
}

function partyPanel(){
 const en=harborEnglish, enabled=S.c.lan
 const title=en?'Play with friends on LAN':'局域网开黑'
 const text=enabled?(en?'Start the server, then send the address on your shared LAN. Keep it private. To use Internet hosting, turn LAN off first.':'开服后，把同一局域网的连接指令发给朋友。请勿公开地址。跨网开房请先关闭局域网模式。'):(en?'On the same home network? Enable LAN before starting. No tunnel or token required for this mode.':'和朋友在同一个家庭网络？开服前开启局域网模式，这个模式不使用隧道或令牌。')
 const action=enabled?(en?'Turn off LAN':'关闭局域网模式'):(en?'Enable LAN':'开启局域网模式')
 return card(title,'<p translate="no">'+text+'</p>'+bar(btn('lan',action,enabled?'off':'on','',!!S.stats||!!S.busy||!!S.info))+
   (enabled?(S.lanIPs.length?S.lanIPs.map(h=>bar('<code>connect '+esc(h)+'</code>',btn('copy',en?'Copy for friends':'复制给朋友','connect '+h,'primary',!S.info))).join(''):'<p translate="no">'+(en?'No private IPv4 address found. Check your network.':'未找到内网 IPv4 地址，请检查网络。')+'</p>'):''))
}
function overview(){
let {c,stats:p,info:q}=S,m=q?L.list.find(x=>x.map===q.map||x.levels?.includes(q.map)):L.list.find(x=>x.id===c.map),online=!!p
return '<article class="hero">'+(m?.cover?'<img src="'+esc(m.cover)+'">':'')+'<div><p translate="no">'+esc(q?.name||c.name)+'</p><h2 translate="no">'+esc(q?(m?.title||q.map):(!p?m?.title||c.map:harborText('等待地图响应')))+'</h2><p>'+esc((c.profile==='panorama'?'饰品服 · !pws'+(q&&trainingGroup({levels:[q.map]})?' · 身法 !kz':''):p?S.active||'原生规则':c.mode)+'　·　'+S.steam+'　·　VAC '+(q?(q.vac?'开':'关'):(c.vacOff?'下次关闭':'下次开启')))+'</p>'+bar(online?btn('restart','重启服务器'):btn('start','启动服务器','','primary'),btn('go','选择地图',1),btn('capacity','调整人数'),online?btn('stop','停止','','danger'):'')+'</div></article>'+
grid(tile('真人在线',q?q.humans+' / '+q.max:null,q&&q.max!==c.max?'下次开服上限 '+c.max+' 人':q?q.bots+' 个 BOT':'下次开服上限 '+c.max+' 人')+tile('服务器 CPU',p?.cpu!=null?p.cpu+'%':null,p?p.mem+' MiB 工作集':'未运行')+tile('运行时间',p?Math.floor((Date.now()-p.since)/60000)+' 分钟':null,'管理服务 '+S.manager+' MiB')+tile('本地 UDP 查询',q?q.ms+' ms':null,'公网 '+(S.publicResult?S.publicResult.good+'/5 匹配':'未诊断')))+
partyPanel()+(c.profile==='panorama'?movementPanel():'')+card('联机地址',join()+'<p>点击启动会通过 Steam 请求加入所选地址。如提示打开 Steam，请允许。游戏已运行时若未切服，在 CS2 控制台粘贴并回车。免密地址请勿公开发布。</p>'+bar(btn('copy','复制朋友邀请',harborEnglish?'In the CS2 console, enter connect '+c.remote+'\n'+(c.locked?'Password sent separately.':'No password needed.'):'打开 CS2 控制台，输入 connect '+c.remote+(c.locked?'，密码另发。':'，无需密码。'),'primary',!c.remote||c.lan),btn('probe','公网诊断','','',c.lan)))+card('快捷命令',quick())}
function library(){return card('地图库 · '+L.list.length+' 项',bar('<input class="grow" id="link" placeholder="粘贴工坊地图、合集链接或数字 ID">',btn('add','导入','','primary'),btn('metadata','刷新资料'))+bar('<input id="search" class="grow" placeholder="搜索地图名称或 ID" value="'+esc(search)+'">',btn('random','随机地图'),btn('clear','清空队列'))+'<p>原生下载会切图。队列在无人时逐张加载，首次下载可能较慢。已订阅状态以 Steam 为准。</p><p id="queue"></p>')+bar(...['全部','KZ','Surf','Bhop','Movement Hub','官方地图','本机工坊','已导入','服务端已安装','收藏','最近'].map(n=>btn('tab',n,n,tab===n?'selected':'')))+(tab==='Movement Hub'?card('Movement Hub · 身法大厅','<p>原版中转图使用的 map_workshop 在独立服不存在。请直接选择子图，或返回 Dust II。子图不继承原版菜单。</p>'+bar(btn('map',S.stats?'返回 Dust II':'设为 Dust II','de_dust2','primary'),btn('copy','复制合集链接','https://steamcommunity.com/sharedfiles/filedetails/?id=3814620609'))):'')+'<div class="grid" id="maps"></div>'}
function filtered(){let c=S.c,a=L.list.filter(m=>({'全部':true,'KZ':trainingGroup(m)==='KZ','Surf':trainingGroup(m)==='Surf','Bhop':trainingGroup(m)==='Bhop','Movement Hub':movement.includes(m.id)||!!trainingGroup(m),'官方地图':m.official,'本机工坊':m.client,'服务端已安装':m.installed,'已导入':c.ids.includes(m.id),'收藏':c.fav.includes(m.id),'最近':c.recent.includes(m.id)})[tab]&&(m.id+' '+m.title+' '+m.map).toLowerCase().includes(search.toLowerCase()))
if(tab==='最近')a.sort((a,b)=>c.recent.indexOf(a.id)-c.recent.indexOf(b.id));return a}
function mapsView(){$('#maps').innerHTML=filtered().map(m=>'<div class="tile map">'+(m.cover?'<img loading="lazy" src="'+esc(m.cover)+'" alt="地图预览">':'<div class="art">'+esc(m.map||m.id)+'</div>')+'<h3 translate="no">'+esc(m.title)+'</h3><small>'+esc(S.failed[m.id]||(m.official?'本机地图文件':(m.installed?'服务端已安装':m.client?'本机工坊':'已导入')+' · '+m.id))+'</small>'+(m.official?'':'<small><a target="_blank" rel="noreferrer" href="https://steamcommunity.com/sharedfiles/filedetails/?id='+m.id+'">工坊详情</a>　'+(m.author?'<a target="_blank" rel="noreferrer" href="https://steamcommunity.com/profiles/'+esc(m.author)+'">作者资料</a>':'')+'</small>')+bar(m.blocked?btn('go','仅本地单人',1,'',true):btn('map',S.stats?S.failed[m.id]?'重试':'切换':'启动地图',m.id,'primary'),btn('fav',S.c.fav.includes(m.id)?'★':'☆',m.id),m.official||m.blocked?'':btn('queue','排队',m.id))+'</div>').join('')||'<p>没有匹配项目</p>';$('#queue').textContent='等待队列　'+(S.queue.join(' → ')||'空')}
let sourceValues=null,edits={},editing='',presetName='',unsaved=false
const switches=new Set('weapon_accuracy_nospread weapon_accuracy_shotgun_spread_patterns sv_cheats sv_autobunnyhopping sv_enablebunnyhopping mp_damage_headshot_only mp_friendlyfire mp_teammates_are_enemies mp_respawn_on_death_ct mp_respawn_on_death_t mp_ignore_round_win_conditions mp_autoteambalance sv_grenade_trajectory_prac_pipreview mp_weapons_allow_map_placed sv_hibernate_when_empty mp_give_player_c4'.split(' '))
function editorValues(){return sourceValues||L.defaults}
function openTemplate(name,values){
 editing=presetName=name
 sourceValues={...values}
 edits={};unsaved=false
}
let modeListSize=localStorage.getItem('cs2.modeListSize')||'short'
function presetTiles(items){
 const entries=Object.entries(items)
 const visible=modeListSize==='all'?entries:entries.slice(0,6)
 return '<div class="presetList">'+visible.map(([name,v])=>{
  const count=Object.keys(v).length,cheats=[1,'1','true'].includes(v.sv_cheats)
  const hint=(count?count+' 项参数':'本图初始参数')+(cheats?' · 允许作弊':'')
  return '<div class="presetRow '+(S.active===name?'selected':'')+'"><b title="'+esc(hint)+'">'+esc(name)+(cheats?' <small>作弊</small>':'')+'</b>'+bar(btn('mode','套用',name,'applyMode'),btn('editMode','编辑',name),btn('removeMode','删除',name,'danger'))+'</div>'
 }).join('')+'</div>'
}
function templateList(items){
 const count=Object.keys(items).length,closed=modeListSize==='closed'
 const toggle=closed?btn('listSize','展开 '+count+' 项','all'):bar(count>6?btn('listSize',modeListSize==='all'?'只看前 6 项':'展开全部 '+count+' 项',modeListSize==='all'?'short':'all'):'',btn('listSize','收起','closed'))
 return '<article class="builtin"><div class="row"><h2>娱乐模板</h2>'+toggle+'</div>'+
 bar(btn('newMode','新建模板','','primary'),btn('jumpEditor','继续编辑'),btn('mode','恢复本图初始参数','', '',!S.info),btn('cmd','重启回合','mp_restartgame 1'),'<small>当前 · '+esc(S.active||S.c.mode||'原生地图规则')+'</small>')+
 (closed?'':presetTiles(items)+'<small>套用会替换全部 '+L.keys.length+' 项参数。出生装备与经济可能下回合生效。</small>')+'</article>'
}
function weaponChoices(){
 const w=new Map([['','无装备'],['weapon_knife','默认刀'],['weapon_knife_t','T 默认刀'],['weapon_knife weapon_taser','刀 + 电击枪'],['weapon_hegrenade','高爆手雷'],['weapon_flashbang','闪光弹'],['weapon_smokegrenade','烟雾弹'],['weapon_molotov','燃烧瓶'],['weapon_incgrenade','燃烧弹'],['weapon_decoy','诱饵弹'],['weapon_c4','C4'],['weapon_healthshot','医疗针']])
 for(const name of 'ak47 m4a1 m4a1_silencer awp deagle glock hkp2000 usp_silencer p250 tec9 fiveseven cz75a elite revolver famas galilar aug sg556 ssg08 scar20 g3sg1 mac10 mp9 mp7 mp5sd ump45 p90 bizon nova xm1014 mag7 sawedoff m249 negev'.split(' '))w.set('weapon_'+name,name.toUpperCase())
 for(const [id,n] of paints)if(id.startsWith('weapon_')&&!w.has(id))w.set(id,n)
 return w
}
function parameter(k,i,w){
 if(k==='tv_enable')return ''
 const dirty=Object.hasOwn(edits,k),v=String(dirty?edits[k]:editorValues()[k])
 const attr=' data-k="'+k+'"',flag=dirty?' class="changed"':''
 let control='<input'+attr+' inputmode="decimal" placeholder="未读取" value="'+esc(v)+'">'
 if(switches.has(k)||/^(true|false)$/.test(L.defaults[k])){
  control='<input type="checkbox" role="switch"'+attr+(/^(true|1)$/.test(v)?' checked':'')+'><span class="switchText">'+(!v?'未读取':/^(true|1)$/.test(v)?'开':'关')+'</span>'
 }else if(k.includes('_default_')){
  const options=new Map(w)
  if(!options.has(v))options.set(v,v.split(' ').map(id=>w.get(id)||id).join(' + '))
  const unknown=!dirty&&editorValues()[k]==null
  control='<select'+attr+'>'+(unknown?'<option selected disabled>未读取</option>':'')+[...options].map(([id,n])=>'<option value="'+esc(id)+'" '+(!unknown&&v===id?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>'
  if(/_(grenades|melee)$/.test(k))control+='<select data-extra="'+k+'" aria-label="追加装备"><option value="">＋ 追加装备</option>'+[...w].filter(([id])=>id&&!id.includes(' ')).map(([id,n])=>'<option value="'+esc(id)+'">'+esc(n)+'</option>').join('')+'</select>'
 }
 return '<label title="'+k+'"'+flag+'>'+esc(L.labels[i])+'<div>'+control+'</div></label>'
}
function modesView(){
 if(L.editorVersion!==3)return card('娱乐模板已更新','<p>请在方便时停服，在设置中退出管理服务，再重新打开管理器，加载完整模板。</p>')
 const w=weaponChoices()
 const keys=L.keys.map((k,i)=>parameter(k,i,w))
 const groups=[['移动与伤害',0,12],['出生装备',12,20],['经济与回合',20,37],['练习与其他',37,51],['扩散、伤害与体力',51,keys.length]]
 return templateList(S.c.custom)+
 '<article id="editor"><h2>'+esc(editing?'编辑 · '+editing:'新建模板')+'</h2><p>蓝色标出手动修改。保存和应用都包含全部 '+L.keys.length+' 项。新建从固定默认值开始，也可读取当前服务器参数。</p>'+
 bar(btn('read','读取实时参数','','',!S.info),btn('resetEdits','撤销编辑'))+
 groups.map(([title,l,r])=>'<h3>'+title+'</h3>'+grid(keys.slice(l,r).join(''))).join('')+
 '<div class="bar sticky"><input class="grow" id="presetName" maxlength="32" placeholder="输入模板名称" value="'+esc(presetName)+'">'+btn('custom','保存模板','','primary')+btn('custom','另存为','new')+btn('patch','应用全部参数')+'<small id="editCount">'+Object.keys(edits).length+' 项已修改</small></div></article>'+
 card('个人指令',bar(...['sv_cheats','noclip','r_aoproxy_show 1','r_aoproxy_show 0'].map(x=>btn('copy',x,x))))
}
document.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.k
 if(el.id==='presetName')presetName=el.value
 if(el.dataset.extra&&el.value){
  const key=el.dataset.extra,old=edits[key]??editorValues()[key]??''
  if(old.split(' ').length>=8){el.value='';return toast('同一栏最多选择 8 件装备')}
  unsaved=true;edits[key]=[old,el.value].filter(Boolean).join(' ')
  render();return
 }
 if(!k)return
 const toggle=el.type==='checkbox'
 unsaved=true;edits[k]=toggle?String(el.checked):el.value.trim()
 if(toggle)el.nextElementSibling.textContent=el.checked?'开':'关'
 if(!toggle&&el.tagName==='INPUT'&&!edits[k])el.placeholder='请填写数值'
 el.closest('label').classList.toggle('changed',Object.hasOwn(edits,k))
 $('#editCount').textContent=Object.keys(edits).length+' 项已修改'
})

function playersView(){
 const panel=card('PlayerAbilities · 0.5.0',bar(btn('abilityPanel','打开技能面板','','primary'),
 '<a href="https://github.com/Xocks/CS2-PlayerAbilities/releases/tag/v0.5.0" target="_blank" rel="noopener noreferrer">下载服务端插件</a>')+
 '<p>仅用于饰品服。先停服，在插件中心导入 PlayerAbilities-0.5.0.zip，再开服使用面板。</p>')
 return panel+card('在线玩家',bar(btn('players','刷新玩家','','primary'),btn('cmd','加一名 T','bot_add_t'),btn('cmd','加一名 CT','bot_add_ct'),btn('cmd','清空 BOT','bot_kick'))+'<p>第一列是玩家编号，末尾是名称。操作前请刷新并核对玩家。</p>'+(S.players.length?'':'<p>点击「刷新玩家」读取在线名单，每名玩家下方可选择「踢出」或「封禁 30 分钟」。</p>')+S.players.map(l=>'<pre>'+esc(l)+'</pre>'+bar(btn('kick','踢出',l.trim().split(/\s+/)[0],'danger'),btn('ban','封禁 30 分钟',l.trim().split(/\s+/)[0],'danger'))).join('')+bar(btn('cmd','封禁列表','listid'),btn('unban','解除封禁')))}
let routes=null,routeGroup='area',routeFilter='全部',routeBusy=false
function routeBox(){
 const data=routes?.port===S.c.port?routes:null
 const stale=!data||!!data.error||Date.now()-data.at>125000,rows=data?.rows||[]
 const group=r=>routeGroup==='area'?r.area:routeGroup==='network'?r.network:r.online?'在线':'离线'
 const labels=[...new Set(rows.map(group))]
 if(!labels.includes(routeFilter))routeFilter='全部'
 const groups=labels.filter(k=>routeFilter==='全部'||k===routeFilter)
 const shown=rows.filter(r=>groups.includes(group(r)))
 const controls=bar(...[['area','按地区'],['network','按线路'],['online','按状态']].map(([key,v])=>btn('routeGroup',v,key,key===routeGroup?'primary':'')),
 data?.legacy?'':btn('routeRefresh','立即同步'),btn('routeCopy',data?.legacy?'复制所选分区指令':'复制在线连接指令','', '',(stale&&!data?.legacy)||!shown.some(r=>r.online)))
 const tags=bar(...['全部',...labels].map(k=>btn('routeFilter',k,k,k===routeFilter?'selected':'')))
 const nodes=groups.map(k=>'<h3>'+esc(k)+'</h3>'+grid(rows.filter(r=>group(r)===k).sort((a,b)=>Number(b.online)-Number(a.online)).map(r=>{
  const online=!stale&&r.online
  const status=data?.legacy?'读取时'+(r.online?'在线':'离线'):stale?'状态待更新':online?'在线':'离线'
  const name=esc(r.label),addr=esc(r.address)
  const extra=r.lines.length?'<details data-route="'+addr+'"><summary>指定运营商线路</summary><small>建议优先使用上方自动分流域名</small>'+r.lines.map((h,i)=>'<div class="routeLine">'+btn('copy',['电信','移动','联通'][i],'connect '+h)+'<code>'+esc(h)+'</code></div>').join('')+'</details>':''
  return '<div class="tile nodeRoute"><div class="routeHead"><b>'+name+'</b><span class="'+(online?'ok':'')+'">'+status+'</span></div><small>'+esc(r.name)+' · '+esc(r.area)+' · '+esc(r.network)+(r.address===S.c.remote?' · 默认地址':'')+'</small><code>'+addr+'</code><small>UDP → '+esc(r.local)+' · '+r.target+'</small>'+bar(btn('copy','复制连接指令','connect '+r.address,'primary'),btn('copy','复制地址',r.address))+extra+'</div>'
 }).join(''))).join('')
 const when=data?.at?new Date(data.at).toLocaleTimeString():'尚未同步'
 return card('樱花隧道　·　'+(data?.legacy?'上次读取 '+rows.length+' 条':stale?'待同步':rows.filter(r=>r.online).length+' / '+rows.length+' 在线'),
 '<p>游戏服 '+(S.info?'已响应 · '+esc(S.info.map):S.stats?'等待响应':'未运行')+'　｜　本机 UDP '+S.c.port+'　｜　'+esc(when)+(data?.legacy?'　旧版后台显示快照，重新启动管理后台后自动同步。':'　每分钟自动读取')+'</p>'+
 '<p>'+(data?.error?esc(data.error):data?.legacy?'地址可直接复制。为保留当前对局，未重启管理后台。':stale&&data?'当前显示上次读取的地址。':!data?'正在读取本机樱花隧道…':'所有入口指向同一局。在线状态来自樱花，不代表玩家已能连通。')+'</p>'+
 controls+(rows.length?tags+nodes:!stale?'<p>没有找到转到本机此端口的 UDP 隧道。</p>':''))
}
function drawRoutes(){
 const box=$('#routes')
 if(!box||page!==4)return
 const open=new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.route))
 box.innerHTML=routeBox()
 for(const d of box.querySelectorAll('details'))d.open=open.has(d.dataset.route)
}
async function syncRoutes(force=false){
 if(routeBusy)return
 routeBusy=true
 try{
  routes=await api('routes',force?'refresh':'')
 }catch{routes={...(routes||{rows:[],at:0,port:S.c.port}),error:'未能读取节点，保留上次结果。'}}
 finally{routeBusy=false;drawRoutes()}
}
setInterval(()=>{if(page===4&&!document.hidden)syncRoutes()},60000)
document.addEventListener('visibilitychange',()=>{if(page===4&&!document.hidden)syncRoutes()})

function network(){let r=S.publicResult;return '<div id="routes">'+routeBox()+'</div>'+card('UDP · '+S.c.port,join())+card('默认地址诊断 · '+(S.c.remote||'地址未配置'),'<p>只映射游戏 UDP。不要映射 TCP 管理端口。下方只诊断设置中的默认地址。查询响应与本机地图及服名比对，结果不代表游戏内延迟。</p>'+bar(btn('probe','执行 5 次公网查询','','primary'))+(r?'<h3>'+esc(r.time+'　匹配 '+r.good+'/5　响应 '+r.ms.join(' / ')+' ms')+'</h3>':'<p>尚未诊断</p>')+'<p>实时流量、实际游戏丢包与带宽余量未知。若使用代理，请核对 UDP 路由。</p>')}
function consoleView(){return card('服务器控制台',bar('<input class="grow" id="find" placeholder="筛选最近的控制台内容">',btn('export','导出可见日志'))+'<pre id="log"></pre>'+bar('<input autocomplete="off" id="cmd" class="grow" list="suggest" placeholder="输入命令，↑ ↓ 浏览历史"><datalist id="suggest">'+[...common,...L.keys].map(x=>'<option value="'+x+'"></option>').join('')+'</datalist>',btn('run','执行','','primary'),btn('pin','收藏 / 取消'))+'<p>填写 sv_gravity 350 等单条命令再点收藏，快捷键保存在本机浏览器。禁止输入密码与令牌。换图请使用地图页。日志保留最近约 240 行。</p>')+card('快捷命令',quick()+bar(...[...saved(),...S.c.pins].map(k=>btn('pin','移除 '+k,k))))}
function displayLog(){let l=$('#log'),follow=l.scrollTop+l.clientHeight>l.scrollHeight-40||!l.textContent;let s=S.log.split('\n').filter(x=>x.toLowerCase().includes($('#find').value.toLowerCase())).map(x=>/error|fail|unknown command/i.test(x)?'<span class="err">'+esc(x)+'</span>':esc(x)).join('\n');if(l.innerHTML!==s)l.innerHTML=s;if(follow)l.scrollTop=l.scrollHeight}
function settings(){let c=S.c;return card('开服配置',grid(field('name','服务器名称',c.name)+field('port','UDP 端口 · 停服后修改',c.port)+'<label>玩家上限 · 下次开服生效<input id="max" type="number" min="1" max="64" step="1" value="'+Number(c.max)+'"></label>'+field('remote','公网地址',c.remote)+select('theme','界面主题',{auto:'跟随系统',dark:'深色',light:'浅色'},c.theme)+select('rotate','按收藏顺序轮换',{0:'关闭',10:'每 10 分钟',20:'每 20 分钟',30:'每 30 分钟',60:'每小时'},c.rotate))+bar(check('locked','使用房间密码'),check('auto','异常退出自动重启'),check('restore','启动时恢复所选地图'))+'<p>选定地图 '+esc(L.list.find(m=>m.id===c.map)?.title||c.map)+'　默认模板 '+esc(c.mode||'原生地图规则')+'。工坊地图启动后需手动应用玩法。名称、人数和凭据重启后生效。</p>'+bar(btn('settings','保存设置','','primary'),btn('backup','备份配置'),btn('restore','恢复备份')))+card('本机凭据','<p>GSLT '+(S.token?'已保存':'未设置')+'　·　房间密码 '+(S.pw?'已保存':'未设置')+'。仅在本机 Windows 独立窗口输入。</p>'+bar(btn('keys','管理凭据')))+card('运行环境','<p translate="no">'+esc(c.exe)+'</p><p>关闭窗口会保留管理服务。停止游戏服务器后可以退出管理服务。</p>'+btn('exit','退出管理服务'))}
names.push('饰品与个性化')
shapes.push('M3 9L8 3H16L21 9L12 21ZM3 9H21M8 3L10 9L12 21L14 9L16 3')
let paints=[],gun='weapon_ak47',paintPage=0,paintSearch='',favorites=false
let recipient='',side='both',knownPlayers=[],wearing=[],wardrobeBusy=false,wardrobeNote='',rosterLoaded=false
const teamLabel=t=>({2:'T',3:'CT',both:'双方'})[t]||'观察'
const playerLabel=p=>(p.name||harborText('未命名'))+' · '+harborText(teamLabel(p.team))+' #'+p.uid
function recipientPanel(){
 if(!L.onlineWardrobe)return card('在线玩家饰品 · 后台待更新','<p>当前管理后台不支持读取饰品名单。等本局结束后，先停止服务器，再到「设置」点击「退出管理服务」，重新打开管理器并启动饰品服。只关闭窗口不会更新后台。</p>'+btn('go','前往设置',6))
 const options=knownPlayers.map(p=>'<option translate="no" value="'+esc(p.steam)+'" '+(p.steam===recipient?'selected':'')+'>'+esc(playerLabel(p))+'</option>').join('')
 const chooser='<select id="recipient" aria-label="在线玩家" class="grow" '+(wardrobeBusy||!options?'disabled':'')+'><option value="">'+(wardrobeBusy?'正在读取…':options?'选择在线玩家':rosterLoaded?'暂无在线玩家':'名单未获取')+'</option>'+options+'</select>'
 const loadout=['2','3'].map(team=>{
  const rows=wearing.filter(r=>r.team===team)
  return '<div class="tile loadout"><h3>'+teamLabel(team)+' · '+rows.length+' 件</h3>'+ (rows.map(r=>{
   const item=paints.find(a=>a[0]===r.id&&a[3]===r.num)
   const name=item?.[1]||paints.find(a=>a[0]===r.id)?.[1]||r.id
   return '<div class="row"><div><small>'+esc(name)+'</small><div>'+esc(item?.[2]||(r.num?'涂装 #'+r.num:'原版'))+'</div></div>'+btn('changePaint','修改',team+'|'+r.id)+'</div>'
  }).join('')||'<p>未设置自定义枪皮、刀或手套</p>')+'</div>'
 }).join('')
 return card('在线玩家饰品',bar(chooser,btn('paintPlayers','刷新名单','', '',wardrobeBusy),select('paintSide','修改阵营',{both:'双方',2:'T',3:'CT'},side))+
 (wardrobeNote?'<p>'+esc(wardrobeNote)+'</p>':recipient?'<p>私服保存的装备 · 点击修改会选中对应阵营和武器。下方目录也可直接换新款。</p>'+grid(loadout):'<p>选择游戏名查看装备。同名玩家可按编号区分。</p>'))
}
async function loadWardrobe(list){
 if(wardrobeBusy)return
 if(!L.onlineWardrobe){knownPlayers=[];recipient='';wearing=[];render();return}
 wardrobeBusy=true;wearing=[];wardrobeNote='正在读取…'
 if(page===7)render()
 try{
  if(list){
   rosterLoaded=false;knownPlayers=await api('onlinePaintPlayers');rosterLoaded=true
   if(!knownPlayers.some(p=>p.steam===recipient))recipient=''
  }
  if(recipient)wearing=await api('playerPaints',{steam:recipient})
  wardrobeNote=knownPlayers.length?'':'当前没有已登录的在线真人玩家。'
 }catch(err){
  wardrobeNote=err.message==='未知操作'?'当前后台不支持在线饰品，请停服后退出管理服务并重新打开。':err.message
  if(list){knownPlayers=[];recipient=''}
 }finally{wardrobeBusy=false;if(page===7)render()}
}
document.addEventListener('change',e=>{
 if(e.target.id==='recipient'){recipient=e.target.value;side='both';loadWardrobe(false)}
 if(e.target.id==='paintSide'){side=e.target.value;paintList()}
})
const draft=()=>JSON.parse(localStorage.getItem('cs2.wardrobe')||'{}')
function wardrobe(){
if(!paints.length)return card(harborEnglish?'Cosmetics':'饰品服',(S.c.profile==='panorama'?bar(btn('profile','切回原生版','native','',!!S.stats||!!S.busy)):'')+(harborEnglish?'Optional module. See the setup guide in README.md.':'可选组件，请参阅 README.zh-CN.md 安装说明。'))
let weapons=new Map(paints.map(([id,n])=>[id,n]))
const selected=S.c.profile==='panorama',locked=!!S.stats||!!S.busy
return card('Panorama 饰品服　·　'+(selected?'已选择':'未选择'),'<p>加入 T 或 CT 后在游戏聊天输入 !pws 或 !ws，直接点工坊图片选武器和皮肤，无需另开 !menu。工坊包 3823363089 随进服分发。每位玩家独立选择，换图沿用。身法菜单只在 KZ、Surf 和 Bhop 地图开启。</p>'+
bar(btn('profile',selected?'切回原生版':'选用饰品服',selected?'native':'panorama','primary',locked),btn('copy','复制 !pws','!pws'),btn('copy','复制 !menu','!menu'),btn('vacNext',S.c.vacOff?'恢复服务端 VAC':'关闭服务端 VAC',S.c.vacOff?'on':'off','',locked))+
'<p>下次启动服务端 VAC '+(S.c.vacOff?'关闭':'开启')+'。提供未拥有的饰品可能导致 GSLT 封禁，关闭 VAC 仍有风险。</p>')+
(selected?recipientPanel():'')+card('武器与手套　·　'+weapons.size+' 种', '<p>点选卡片保存到本机搭配。缩略图从 GitHub 加载。</p>'+
bar('<select id="weapon" aria-label="武器">'+[...weapons].map(([id,n])=>'<option value="'+esc(id)+'" '+(id===gun?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>',
'<input id="paintSearch" type="search" placeholder="搜索全部涂装或编号" aria-label="搜索全部涂装或编号" value="'+esc(paintSearch)+'">',btn('savedPaints',favorites?'返回目录':'我的搭配','',favorites?'primary':''))+
'<div id="paintGrid"></div>')+
card('安装配置',grid(tile('服务端 VAC',S.info?(S.info.vac?'已开启':'已关闭'):'未运行','实际状态以开服回读为准')+tile('WeaponPaints','WeaponPaints','独立数据库 · 首次启动初始化')+tile('界面','MenuManagerCore','PMM_WeaponPaints')))
}
function paintList(){
const saved=draft(),q=paintSearch.trim().toLowerCase()
const rows=paints.filter(([id,n,label,num])=>(!favorites||saved[id]===num)&&(q?(n+' '+label+' '+num).toLowerCase().includes(q):favorites||id===gun))
const last=Math.max(0,Math.ceil(rows.length/12)-1)
paintPage=Math.min(last,Math.max(0,paintPage))
$('#paintGrid').innerHTML=bar(btn('paintPage','上一页',-1,'',!paintPage),'<small>第 '+(paintPage+1)+' / '+(last+1)+' 页　共 '+rows.length+' 项</small>',btn('paintPage','下一页',1,'',paintPage===last))+
(rows.length?grid(rows.slice(paintPage*12,paintPage*12+12).map(item=>{
const [id,n,label,num,file]=item,on=saved[id]===num
return '<div class="paintItem"><button class="tile paint" aria-pressed="'+on+'" data-a="paint" data-x="'+paints.indexOf(item)+'"><small>'+esc(n)+'　#'+num+'</small><img alt="" loading="lazy" referrerpolicy="no-referrer" src="https://raw.githubusercontent.com/Nereziel/cs2-WeaponPaints/main/website/img/skins/'+encodeURIComponent(file)+'"><b>'+(on?'✓ ':'')+esc(label)+'</b></button>'+(S.c.profile==='panorama'&&L.onlineWardrobe?btn('givePaint','给此玩家 · '+teamLabel(side),paints.indexOf(item),'',wardrobeBusy||!recipient||!!wardrobeNote):'')+'</div>'
}).join('')):'<p>'+(favorites&&!q?'还没有搭配，请先从目录点选一款涂装。':'没有匹配的涂装。')+'</p>')
}
names.push('插件中心')
shapes.push('M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 17H20M17 14V20')
const pc={tab:0,q:'',data:null,hits:null,rel:null,target:'',wait:'',error:'',updates:new Map()}
const featured=[
 [1441,'ed0ard/CS2-Bot-Improver','训练','机器人增强','改善机器人瞄准、移动、投掷和战术配合，适合好友组队打电脑。'],
 [514,'shobhit-pathak/MatchZy','比赛','约战与训练','管理训练赛、组队约战和正式比赛，支持 Get5 接口。'],
 [421,'Nereziel/cs2-WeaponPaints','个性化','武器饰品','自定义武器皮肤等饰品。本服已有受保护版本。'],
 [322,'B3none/cs2-retakes','训练','回防训练','围绕下包后的守点与拆弹反复练习攻防。'],
 [190,'daffyyyy/CS2-SimpleAdmin','管理','管理员工具','用管理指令维护服务器和管理玩家。'],
 [151,'ianlucas/cs2-css-inventory-simulator','个性化','库存模拟器对接','连接 CS2 Inventory Simulator，与本服现有饰品功能有重叠。'],
 [137,'samyycX/CS2-PlayerModelChanger','个性化','玩家模型切换','在服务器内更换玩家角色模型。'],
 [136,'NockyCZ/CS2-Deathmatch','娱乐','死斗模式','支持自定义出生点、选枪、出生保护和多套配置。'],
 [123,'abnerfs/cs2-rockthevote','地图','投票换图','让玩家发起投票并选择接下来要玩的地图。'],
 [118,'lengran/OpenPrefirePrac','训练','预瞄练习','在竞技地图上练习预瞄和清点，支持多人同时训练。'],
 [98,'partiusfabaa/cs2-advertisement','管理','服务器公告','在游戏中向玩家展示自定义公告。'],
 [93,'NockyCZ/CS2-Discord-Utilities','管理','Discord 互通','连接游戏服和 Discord 服务器，方便跨平台沟通。'],
 [88,'CHR15cs/CS2-Practice-Plugin','训练','练习模式','为 CS2 私人服提供练习工具。'],
 [86,'killerbigpoint/cs2-anticheat','管理','反作弊','开发中的服务端反作弊项目。'],
 [85,'NiGHT757/AFKManager','管理','挂机管理','管理长时间无操作的玩家。注意核对本服免踢规则。'],
 [81,'partiusfabaa/cs2-VIPCore','管理','会员系统核心','为会员功能扩展提供基础支持。'],
 [78,'Cruze03/FortniteEmotesNDances','娱乐','表情和舞蹈','为玩家提供表情动作和舞蹈。'],
 [74,'nickj609/GameModeManager','地图','模式与地图轮换','管理自定义模式、参数和地图轮换，与管理器预设功能有重叠。'],
 [73,'oqyh/cs2-Game-Manager-GoldKingZ','管理','游戏提示管理','控制消息、电台和进退服提示等内容，注意保留身法电台。'],
 [71,'SharpTimer/SharpTimer','身法','身法计时器','为身法地图提供计时功能，注意与现有秒表的兼容性。'],
 [71,'B3none/cs2-instadefuse','娱乐','快速拆弹','确认拆弹无法被阻止时，直接完成拆弹。'],
 [61,'Lan2Play/PugSharp','比赛','组队约战','组织临时组队比赛，可与外部赛事管理系统配合。'],
 [61,'ssypchenko/GG1MapChooser','地图','地图选择','管理服务器切换地图的流程。'],
 [60,'daffyyyy/CS2-Tags','个性化','玩家标签','为玩家添加自定义标签。'],
 [55,'CS2Surf/Timer','身法','滑翔计时','为 Surf 滑翔服务器提供核心计时功能。'],
 [52,'justinnobledev/cs2-mapchooser','地图','下一张地图投票','让玩家投票决定下一张地图。'],
 [37,'ManifestManah/NoBlock','身法','玩家无碰撞','允许玩家互相穿过，保留射击和刀击判定。'],
 [37,'CS2Plugins/WeaponRestrict','管理','武器限制','按规则限制购买和拾取武器。'],
 [33,'rockCityMath/CS2-Multi-1v1','比赛','多人单挑','将玩家安排到多个竞技场进行一对一排位对决。'],
 [30,'ssypchenko/cs2-gungame','娱乐','枪械升级赛','让玩家通过击杀逐步更换武器，进行枪械升级比赛。'],
 [29,'Franc1sco/CS2-Parachute','身法','降落伞','让玩家在空中使用降落伞。'],
 [29,'ipsvn/ChaseMod','娱乐','躲猫猫追逐','支持冻结雷、防闪、连胜换队等追逐玩法。']
].map(([stars,repo,category,title,summary])=>({stars,repo,category,title,summary}))
const knownPlugins=new Map(featured.map(p=>[p.repo.toLowerCase(),p]))
const market={category:'全部',popular:featured,last:0,loading:false,status:'内置星标快照',online:localStorage.getItem('pc.translate')==='yes',cache:new Map(),sessions:new Map(),jobs:new Map()}
async function refreshPopular(force=false){
 if(market.loading||(!force&&Date.now()-market.last<1800000))return
 market.loading=true
 try{
  const fresh=await api('pluginSearch','')
  if(!Array.isArray(fresh)||!fresh.length)throw Error()
  const items=new Map(knownPlugins)
  for(const h of fresh)items.set(h.repo.toLowerCase(),{...items.get(h.repo.toLowerCase()),...h})
  market.popular=[...items.values()].sort((a,b)=>b.stars-a.stars)
  market.status='已刷新 GitHub 热门前 '+fresh.length+' 项，其余为内置快照'
  market.last=Date.now()
 }catch{market.status='GitHub 暂不可用，显示上次清单';market.last=Date.now()-1740000}
 finally{
  market.loading=false
  if(page===8&&pc.tab===1&&!pc.hits&&!pc.rel&&!pc.wait&&document.activeElement!==$('#pc-query'))render()
 }
}
function marketList(rows,button,link){
 const results=pc.hits
 const cats=['全部',...new Set(featured.map(p=>p.category))]
 const list=results||market.popular.filter(p=>market.category==='全部'||p.category===market.category)
 const controls=results?button('popular','返回热门'):bar(...cats.map(c=>button('category',c,c,c===market.category?'selected':'')),button('refreshHot','刷新热度'))
 const cards=list.map((item,i)=>{
  const h={...knownPlugins.get(item.repo.toLowerCase()),...item}
  const installed=rows.find(p=>p.repo?.toLowerCase()===h.repo.toLowerCase()||p.name==='WeaponPaints'&&h.repo.toLowerCase()==='nereziel/cs2-weaponpaints')
  const orig=h.description||'',cached=market.cache.get(orig)
  const needs=orig&&!/[ぁ-んァ-ヶ]/.test(orig)&&/[\u4e00-\u9fff]/.test(orig)?false:!!orig
  const live=!harborEnglish&&needs
  const desc=live?(cached||h.summary||orig):(h.summary||orig||'作者未提供简介，详情见项目仓库。')
  const msg=live&&!cached?'正在翻译…':live?'机器翻译':''
  return '<div class="pc-item"><div class="row"><small>'+esc(h.category||'社区项目')+'</small><small>'+(h.stars!=null?'★ '+esc(h.stars):'')+'</small></div><h3>'+esc(h.title||h.repo.split('/')[1])+'</h3>'+
   link(h.repo)+'<p '+(harborEnglish&&!h.summary?'translate="no" ':'')+(live?'data-desc="'+i+'"':'')+'>'+esc(desc)+'</p><div class="row"><small class="pc-note">'+msg+'</small>'+
   (installed?button('tab','已安装',0):button('release','查看发行版',h.repo))+'</div>'+
   (live?'<details><summary>原文</summary>'+esc(orig)+'</details>':'')+'</div>'
 }).join('')
 market.visible=list
 return card((results?'搜索结果':'热门插件')+' · '+list.length,controls+
  (results?'':'<p>按 GitHub 星标排序 · '+esc(market.status)+'</p>')+
  '<div class="pc-items">'+(cards||'<p>没有匹配项，请换个关键词。</p>')+'</div>')
}
async function translateIntro(h){
 const source=h.description
 if(market.cache.has(source))return market.cache.get(source)
 const key=market.online+'|'+source
 if(market.jobs.has(key))return market.jobs.get(key)
 const job=(async()=>{
  const from=/[ぁ-んァ-ヶ]/.test(source)?'ja':/[가-힣]/.test(source)?'ko':/[а-яё]/i.test(source)?'ru':'en'
  let text=''
  try{
   if(window.Translator){
    const opts={sourceLanguage:from,targetLanguage:'zh'}
    if(await Translator.availability(opts)==='available'){
     if(!market.sessions.has(from))market.sessions.set(from,Translator.create(opts))
     const session=await market.sessions.get(from)
     text=await session.translate(source)
    }
   }
  }catch{market.sessions.delete(from)}
  if(!text&&market.online&&L.pluginTranslate){
   const r=await api('pluginTranslate',h.repo)
   if(r.source===source)text=r.text
  }
  if(text){
   market.cache.set(source,text)
   if(market.cache.size>500)market.cache.delete(market.cache.keys().next().value)
  }
  return text
 })()
 market.jobs.set(key,job)
 try{return await job}finally{market.jobs.delete(key)}
}
function bindMarket(){
 if(!pc.hits&&!pc.rel&&!pc.wait)refreshPopular()
 const queue=[...document.querySelectorAll('[data-desc]')],items=market.visible
 async function worker(){
  while(queue.length){
   const el=queue.shift()
   if(!el.isConnected)return
   const h=items[+el.dataset.desc],note=el.parentElement.querySelector('.pc-note')
   try{
    const t=await translateIntro(h)
    if(t){el.textContent=t;note.textContent='机器翻译'}
    else note.textContent=knownPlugins.has(h.repo.toLowerCase())?'中文摘要':market.online?'翻译不可用':'可开启在线翻译'
   }catch{note.textContent=knownPlugins.has(h.repo.toLowerCase())?'中文摘要':'翻译暂不可用'}
  }
 }
 for(let i=0;i<3;i++)worker()
}
function pluginData(data){
 if(!Array.isArray(data?.rows))throw Error('未收到插件列表，请点击刷新列表重试')
 return {rows:data.rows,backups:Array.isArray(data.backups)?data.backups:[],frameworks:Array.isArray(data.frameworks)?data.frameworks:[]}
}
function pluginView(){
 if(!L.pluginCenter)return card('插件中心需要新版后台','<p>停服后到「设置」退出管理服务，再重新打开 CS2Private.exe。仅关闭窗口会保留旧后台。</p>')
 const {rows=[],backups=[]}=pc.data||{},blocked=!!(S.stats||S.info||S.busy)
 const button=(a,t,x='',cl='',disabled=false)=>btn('pc-'+a,t,x,cl,disabled||!!pc.wait)
 const tabBar=bar(...['已安装 · '+rows.length,'插件市场','备份 · '+backups.length].map((t,i)=>button('tab',t,i,pc.tab===i?'selected':'')))
 const title='<div class="row">'+tabBar+button('reload','刷新列表')+'</div>'
 const info='<p>仅管理饰品服的 CounterStrikeSharp 插件。启用状态按目录判断，实际加载结果请查看开服日志。'+(blocked?' 当前仅可浏览，修改前请停服。':' 修改后下次开服生效。')+'</p>'
 let body=title+info+(pc.wait?'<p role="status">'+esc(pc.wait)+'</p>':'')+(pc.error?'<p class="pc-error">'+esc(pc.error)+'</p>':'')
 const link=r=>'<a target="_blank" rel="noopener noreferrer" href="https://github.com/'+esc(r)+'">'+esc(r)+' ↗</a>'
 const row=(name,sub,actions)=>'<div class="row pc-row"><div class="pc-text"><h3>'+esc(name)+'</h3><small>'+sub+'</small></div>'+bar(...actions)+'</div>'
 const importZip='<input type="file" id="pc-zip" hidden accept=".zip">'+button('import','导入 ZIP','','',blocked)
 if(pc.tab===0){
  body+=card('本机插件',bar(button('tab','搜索插件',1,'primary'),importZip,button('check','检查更新','','',!rows.some(r=>r.repo)))+
  rows.map(r=>{
   const actions=[button('folder',r.config?'配置目录':'插件目录',r.name)]
   const latest=pc.updates.get(r.repo)
   let sub=(r.main?(r.enabled?'已启用':'已禁用'):'缺少主 DLL')+' · '+(r.locked?[esc(r.version),'本地保护'].filter(Boolean).join(' · '):esc(r.version)+' · '+(r.repo?link(r.repo):'本地 ZIP'))
   if(!r.locked){
    if(r.repo){
     if(latest)sub+=latest.error?' · 查询失败':latest.version===r.version?' · 已是最新版':' · 最新 '+esc(latest.version)
     actions.push(button('update',latest&&!latest.error&&latest.version!==r.version?'选择更新包':'查看发行版',r.name,'',latest?.version===r.version))
    }
    actions.push(button(r.enabled?'disable':'enable',r.enabled?'禁用':'启用',r.name,'',blocked),button('remove','卸载',r.name,'',blocked))
   }
   return row(r.name,sub,actions)
  }).join('')+'<p>已有本地插件受保护。通过本中心安装的插件可启停、卸载和回滚。手动导入的插件可再次导入同名 ZIP 更新。</p>')
  if(pc.data?.frameworks.length)body+=card('框架文件 · 只读',bar(...pc.data.frameworks.map(f=>'<span>'+esc(f.name)+(f.found?' ✓ 已找到':' · 未找到')+'</span>')))
 }else if(pc.tab===1){
  body+=card('发现插件',bar('<input id="pc-query" class="grow" maxlength="100" placeholder="插件名、关键词或 作者/仓库" value="'+esc(pc.q)+'">',button('search','搜索 GitHub','','primary'),importZip)+
   (harborEnglish?'':bar(button('translation',market.online?'在线翻译 · 开':'在线翻译 · 关','',market.online?'selected':''),'<small>优先使用 Edge 本机翻译。'+(!L.pluginTranslate?'在线翻译需退出管理服务后重新打开。':market.online?'本机不可用时由 MyMemory 翻译公开简介。':'开启后可自动翻译更多搜索结果。')+'</small>'))+
   '<p>搜索词发送至 GitHub。社区项目未经审核，请核对来源和依赖。仅支持单插件 ZIP，最大 32 MB。</p>')
  if(pc.rel){
   const r=pc.rel
   body+=card('正式版 · '+r.version,bar(link(r.repo),button('back','返回结果'))+
    (r.assets.map(a=>row(a.name,(a.size/1048576).toFixed(2)+' MB',[button('prepare','下载并预览',a.id,'primary',blocked)])).join('')||'<p>没有合适的 ZIP。请查看仓库说明，核对平台、大小和打包方式。</p>'))
  }else body+=marketList(rows,button,link)
 }else body+=card('历史版本', '<p>更新、卸载和回滚会保留原插件目录。恢复已卸载的插件时默认启用。独立配置目录和外部数据库不随版本回滚。</p>'+
  (backups.map(b=>row(b.name,esc(b.version)+' · '+esc(new Date(Number(b.id.split('-')[0])).toLocaleString()),[button('restore','恢复此版本',b.id,'',blocked)])).join('')||'<p>暂无备份。</p>'))
 return '<div class="pc">'+body+'</div>'
}
function pluginBind(){
 const q=$('#pc-query'),zip=$('#pc-zip')
 if(q){
  bindMarket()
  q.oninput=()=>pc.q=q.value
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)pluginAct('search')}
 }
 if(zip)zip.onchange=()=>{if(zip.files[0])pluginAct('upload',zip.files[0])}
}
async function pluginAct(a,x){
 if(pc.wait)return
 const draw=()=>{if(page===8)render()}
 pc.error=''
 if(a==='import')return $('#pc-zip').click()
 if(a==='translation'){
  if(!market.online&&!L.pluginTranslate){toast('请先在设置中退出管理服务，重新打开管理器后启用在线翻译');return}
  if(!market.online&&!harborConfirm('本机无法翻译时，自动将 GitHub 公开插件简介发送给 MyMemory 翻译。只发送简介，不发送搜索词或服务器配置。开启并记住选择？'))return
  market.online=!market.online
  localStorage.setItem('pc.translate',market.online?'yes':'no')
  draw();return
 }
 if(a==='refreshHot'){market.status='正在刷新…';refreshPopular(true);draw();return}
 if(a==='popular'||a==='category'||a==='search'&&!pc.q.trim()){
  pc.hits=pc.rel=null;pc.q='';market.category=a==='category'?x:'全部';draw();return
 }
 if(a==='tab'&&+x===1){pc.hits=null;market.category='全部';pc.q=''}
 if(a==='tab'||a==='back'){if(a==='tab')pc.tab=+x;pc.rel=null;draw();return}
 const rows=pc.data?.rows||[],r=rows.find(i=>i.name===x)
 pc.wait=({upload:'正在检查本地 ZIP…',prepare:'正在下载并检查 ZIP…',search:'正在搜索 GitHub…',term:'正在搜索 GitHub…',check:'正在查询正式版…'})[a]||'正在处理…'
 try{
  draw()
  if(a==='reload')pc.data=pluginData(await api('pluginList'))
  else if(a==='folder')await api('pluginFolder',x)
  else if(a==='check'){
   pc.updates.clear()
   for(const p of rows.filter(i=>i.repo)){
    try{pc.updates.set(p.repo,await api('pluginRelease',p.repo))}catch{pc.updates.set(p.repo,{error:true})}
   }
  }else if(a==='search'||a==='term'){
   if(a==='term')pc.q=x
   pc.hits=pc.rel=null
   pc.hits=await api('pluginSearch',pc.q)
  }else if(a==='release'||a==='update'){
   const rel=await api('pluginRelease',r?.repo||x)
   pc.updates.set(rel.repo,rel)
   if(r&&rel.version===r.version){toast('已是最新正式版');return}
   pc.target=r?.name||'';pc.rel=rel;pc.tab=1
  }else{
   let request
   if(a==='prepare'||a==='upload'){
    let m
    if(a==='upload'){
     if(!/\.zip$/i.test(x.name)||x.size>33554432)throw Error('请选择不超过 32 MB 的 ZIP')
     const res=await (await fetch('/plugin-zip',{method:'POST',headers:{'X-CS2':'local'},body:x})).json()
     if(res.error)throw Error(res.error)
     m=res.v
    }else{
     const rel=pc.rel
     m=await api('pluginPrepare',{repo:rel.repo,version:rel.version,release:rel.id,asset:Number(x),target:pc.target})
    }
    const question=[(m.previous?'更新 '+m.previous+' → ':'安装 ')+m.name+' '+m.version,m.repo||'本地 ZIP',m.asset||x.name,'目标 · 饰品服 / '+(m.enabled?'plugins':'disabled')+' / '+m.name+' （'+m.count+' 个文件）',(m.verified?'已核对 GitHub 摘要':'本地计算')+' SHA-256',m.digest,'插件将以服务端权限运行。请确认信任来源、已核对依赖后再继续。'].join('\n')
    if(page!==8||!harborConfirm(question)){await api('pluginDiscard');return}
    request={action:'install',token:m.token}
   }else{
    const backup=pc.data.backups.find(b=>b.id===x),name=backup?.name||x
    const verb=({enable:'启用',disable:'禁用',remove:'卸载并备份',restore:'恢复到 '+backup?.version})[a]
    if(!verb||!harborConfirm('确认'+verb+'「'+name+'」？下次开服生效。'))return
    request={action:a,name,id:x}
   }
   pc.data=pluginData(await api('pluginApply',request))
   pc.tab=0;pc.rel=null;toast('插件目录已更新，下次开服生效')
  }
 }catch(e){pc.error=e.message==='fetch failed'?'无法访问 GitHub，请检查网络或导入本地 ZIP':e.message}
 finally{pc.wait='';draw()}
}
function render(){
$('nav').innerHTML=names.map((n,i)=>'<button data-a="go" data-x="'+i+'" title="'+n+'" class="'+(page===i?'selected':'')+'"><svg viewBox="0 0 24 24"><path d="'+shapes[i]+'"/></svg>'+n+'</button>').join('')
$('h1').textContent=names[page];$('section').innerHTML=[overview,library,modesView,playersView,network,consoleView,settings,wardrobe,pluginView][page]()
if(page===8)pluginBind()
if(page===7&&paints.length){paintList();$('#weapon').onchange=e=>{gun=e.target.value;paintSearch='';favorites=false;paintPage=0;render()};$('#paintSearch').oninput=e=>{paintSearch=e.target.value;paintPage=0;paintList()}}
if(page===4)syncRoutes()
if(page===1){mapsView();$('#search').oninput=e=>{search=e.target.value;mapsView()}}
if(page===5){displayLog();$('#find').oninput=displayLog;$('#cmd').onkeydown=e=>{if(e.key==='Enter')act('run').catch(er=>toast(er.message));if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();historyPos=Math.min(historyCmd.length,Math.max(0,historyPos+(e.key==='ArrowUp'?-1:1)));e.target.value=historyCmd[historyPos]||''}}}}
async function update(full=false){
let prior=S;S=await api('state')
if(full||!L||prior?.info?.map!==S.info?.map)L=await api('library')
document.documentElement.classList.toggle('dark',S.c.theme==='dark'||S.c.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches)
$('#status').textContent=S.info?'● 运行中　'+S.info.map:S.stats?'等待 UDP 响应':'已停止'
$('#status').className=S.info?'ok':''
$('#hint').innerHTML=esc(S.busy||S.notice)+(S.loading?'　'+btn('cancel','取消等待'):S.info?.map==='movement_hub'?'　'+btn('map','切换到 Dust II','de_dust2','primary'):'');$('#foot').textContent='UDP '+S.c.port+' · '+(S.c.locked?'密码房':'免密')
if(full||!prior||page===4&&(prior.info?.map!==S.info?.map||!!prior.stats!==!!S.stats||!!prior.busy!==!!S.busy||!!prior.info!==!!S.info)||page===1&&prior?.busy&&!S.busy&&!$("#link")?.value||page===0&&!document.getSelection()?.toString())render()
else if(page===8&&!!(prior.stats||prior.info||prior.busy)!==!!(S.stats||S.info||S.busy))render()
else if(page===5)displayLog()
else if(page===1&&$('#queue'))$('#queue').textContent='等待队列　'+(S.queue.join(' → ')||'空')}
async function act(a,x=''){
if(a==='abilityPanel')return api('abilityPanel')
if(a==='lan'&&x==='on'&&!window.confirm(harborEnglish?'Allow LAN connections on the next start? Use only on trusted networks. Harbor does not change your firewall.':'下次开服允许局域网连接？请仅在可信网络开启。管理器不会修改防火墙。'))return
if(a.startsWith('pc-'))return pluginAct(a.slice(3),x)
if(a==='go'&&+x===8){
 page=8;window.scrollTo(0,0);render()
 if(!L.pluginCenter)L=await api('library')
 if(L.pluginCenter)await pluginAct('reload')
 return
}
if(a==='go'&&[2,7].includes(+x)&&!paints.length)paints=await api('wardrobe')
if(a==='paintPlayers')return loadWardrobe(true)
if(a==='changePaint'){
 const [team,id]=x.split('|')
 side=team;gun=id;paintSearch='';favorites=false;paintPage=0
 render();$('#weapon').scrollIntoView({block:'center'});$('#weapon').focus();return
}
if(a==='givePaint'){
 const [id,n,label,num]=paints[+x],player=knownPlayers.find(p=>p.steam===recipient)
 if(!player){$('#recipient').focus();return toast('请先选择在线玩家')}
 if(wardrobeBusy||wardrobeNote)return toast('请先刷新玩家装备')
 if(!window.confirm(harborEnglish?('Equip '+n+' | '+label+' for '+playerLabel(player)+' ('+harborText(teamLabel(side))+')?'):'给 '+playerLabel(player)+' 的 '+teamLabel(side)+' 装备「'+n+' | '+label+'」？'))return
 wardrobeBusy=true
 let sent
 try{render();sent=await api(a,{steam:player.steam,side,id,num})}
 finally{wardrobeBusy=false;if(page===7)render()}
 await loadWardrobe(false)
 toast(sent?'已保存并请求刷新，未生效时可输入 !wp':'已保存，请让玩家输入 !wp 刷新')
 return
}
if(a==='paintPage'){paintPage+=Number(x);paintList();return}
if(a==='savedPaints'){favorites=!favorites;paintPage=0;paintSearch='';render();return}
if(a==='paint'){const [id,,,num]=paints[+x],saved=draft();if(saved[id]===num)delete saved[id];else saved[id]=num;localStorage.setItem('cs2.wardrobe',JSON.stringify(saved));paintList();toast(saved[id]===num?'已保存到本机搭配':'已移出本机搭配');return}
if(a==='routeRefresh'){await syncRoutes(true);toast(routes?.error||'已读取最新节点列表');return}
if(a==='routeGroup'){routeGroup=x;routeFilter='全部';drawRoutes();return}
if(a==='routeFilter'){routeFilter=x;drawRoutes();return}
if(a==='routeCopy'){
 if(!routes||routes.error||(!routes.legacy&&Date.now()-routes.at>125000)||routes.port!==S.c.port)return toast('请先重新同步')
 const addresses=routes.rows.filter(r=>r.online&&(routeFilter==='全部'||routeFilter===(routeGroup==='online'?'在线':r[routeGroup]))).map(r=>r.area+' · '+r.label+'\nconnect '+r.address)
 await navigator.clipboard.writeText(addresses.join('\n\n'));toast('已复制 '+addresses.length+' 条在线线路');return
}

if(a==='go'){if(+x===1)L=await api('library');page=+x;window.scrollTo(0,0);if(page===3&&S.info&&!S.busy){S.players=[];render();S.players=await api('players');if(page!==3)return}if(page===7&&S.c.profile==='panorama'&&!wardrobeBusy)return loadWardrobe(true);render();return}
if(a==='training'){L=await api('library');page=1;tab=x;search='';render();window.scrollTo(0,0);return}
if(a==='tab'){tab=x;search='';render();return}
if(a==='copy'){await navigator.clipboard.writeText(x);toast(x.startsWith('connect ')?'已复制，请在 CS2 控制台粘贴并回车。':'已复制到剪贴板');return}
if(a==='join'){
 const dest=x==='public'?S.c.remote:'127.0.0.1:'+S.c.port
 const addr=/^([a-z0-9][a-z0-9.-]*):(\d{1,5})$/i.exec(dest)
 if(!addr||addr[0]!==dest||+addr[2]<1||+addr[2]>65535)throw Error('请检查联机地址')
 const copy=Promise.resolve(navigator.clipboard?.writeText('connect '+dest)).then(()=>!!navigator.clipboard,()=>false)
 let message
 try{
  if(L.joinCS2===2){
   await api('joinCS2',x)
  }else{
   // 旧后台没有加入接口。保留本次点击的用户手势，直接调起 Steam。
   location.href='steam://run/730//+connect%20'+dest+'/'
  }
  message='已请求 Steam 加入 '+dest+'。'
 }catch(err){message=err.message+'。'}
 toast(message+(await copy?'已复制指令，若未跳转请在 CS2 控制台粘贴回车。':'复制失败，可在 CS2 控制台输入 connect '+dest))
 return
}
if(a==='export'){let el=document.createElement('a');el.href=URL.createObjectURL(new Blob([$('#log').textContent],{type:'text/plain'}));el.download='CS2-console.txt';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000);return}

if(a==='capacity'){
const value=harborPrompt('设置玩家上限（1 至 64）。下次启动生效，实际可加入人数也受游戏和地图限制。',String(S.c.max))
if(value===null)return
let cap=await api('capacity',Number(value));await update(true);toast('已保存，下次开服上限 '+cap+' 人。当前对局不受影响。');return}
if(a==='random'){let list=filtered().filter(m=>!m.blocked);if(!list.length)return;x=list[Math.floor(Math.random()*list.length)].id;a='map'}
if(a==='add')x=$('#link').value
if(a==='pin'&&!x)x=$('#cmd').value.trim()
if(a==='pin'&&!S.c.pins.includes(x)){
let v=saved(),[k,...val]=x.split(' ')
if(!common.includes(x)&&!(L.keys.includes(k)&&k!=='tv_enable'&&(!val.length||/^(true|false|-?[0-9]{1,6}(\.[0-9]{1,8})?|weapon_[a-z0-9_]+)$/.test(val.join(' '))))) {
if(!/^(?:help|find) [a-z0-9_]{2,45}$/.test(x))throw Error('收藏支持常用命令、参数和数值，例如 sv_gravity 350')
}
localStorage.setItem('cs2.shortcuts',JSON.stringify(v.includes(x)?v.filter(i=>i!==x):[...v,x]));render();toast('已更新本机快捷命令');return}
if(['editMode','newMode','resetEdits','jumpEditor'].includes(a)){
 if(a!=='jumpEditor'){
  if(unsaved&&!harborConfirm('替换当前编辑内容？已保存的模板会保留。'))return
  if(a==='resetEdits'){edits={};unsaved=false;presetName=editing}
  else if(a==='editMode')openTemplate(x,S.c.custom[x])
  else openTemplate('',L.defaults)
  render()
 }
 $('#editor').scrollIntoView();return
}
if(a==='mode'&&unsaved&&!harborConfirm('套用后将替换未保存的编辑内容，继续吗？'))return
if(a==='listSize'){
 modeListSize=x;localStorage.setItem('cs2.modeListSize',x);render();return
}
if(a==='read'){
 if(unsaved&&!harborConfirm('用服务器实时参数替换所有编辑内容？'))return
 openTemplate('',await api('read'));render();toast('已载入全部实时参数');return
}
if(a==='removeMode'){
 if(!harborConfirm('删除模板「'+x+'」？当前对局不会改变。'))return
 await api(a,x)
 if(editing===x){editing=presetName=''}
 await update(true);toast('已删除模板');return
}
if(a==='custom'||a==='patch'){
 const saveAs=x==='new'
 x={...editorValues(),...edits}
 const invalid=L.keys.find(k=>x[k]==null||(!k.includes('_default_')&&x[k]===''))
 if(invalid)return toast('请填写'+L.labels[L.keys.indexOf(invalid)])
 if(a==='custom'){
  const name=(!saveAs&&presetName.trim())||harborPrompt('输入新模板名称')?.trim()
  if(!name)return
  if(Object.hasOwn(S.c.custom,name)&&!harborConfirm('覆盖模板「'+name+'」？输入新名称可以另存。'))return
  await api('custom',{name,v:x})
  openTemplate(name,x)
  modeListSize='all'
  await update(true);window.scrollTo(0,0);toast('已保存到模板列表 · '+name);return
 }
 if(S.info?.humans&&!harborConfirm('将修改当前对局的 '+Object.keys(x).length+' 项参数，确认应用？'))return
}


if(a==='run'){x=$('#cmd').value.trim();a='cmd'}
if(['kick','ban','unban'].includes(a)){if(a==='unban'){x=harborPrompt('输入完整 Steam ID');if(!x)return}x=a==='kick'?'kickid '+x:a==='ban'?'banid 30 '+x+' kick':'removeid '+x;a='cmd'}
if(a==='settings'){x={};for(let k of ['name','remote','theme'])x[k]=$('#'+k).value.trim();for(let k of ['max','port','rotate'])x[k]=Number($('#'+k).value);for(let k of ['locked','restore','auto'])x[k]=$('#'+k).checked}
if(['stop','restart','restore','exit'].includes(a)||a==='map'&&S.info?.humans||a==='cmd'&&/^(bot_kick|mp_restartgame|kickid|removeid|banid)/.test(x)||a==='mode'&&S.info?.humans||a==='settings'&&x.rotate!==S.c.rotate&&x.rotate){if(!harborConfirm('确认执行「'+(a==='cmd'?x:a==='mode'||a==='map'?x||'恢复本图初始参数':names[page]+' · '+({stop:'停止',restart:'重启',restore:'恢复配置',exit:'退出',settings:'开启轮换'})[a])+'」？这可能影响当前玩家。'))return}
toast('正在处理…')
let result=await api(a,x)
if(a==='mode'){
 openTemplate(x,x?S.c.custom[x]:(await api('state')).current)
}
if(a==='cmd'){historyCmd.push(x);historyPos=historyCmd.length}
if(a==='exit'){document.body.textContent='管理服务已关闭，可以关闭窗口。';clearInterval(poll);return}
toast(a==='add'?'已导入 '+result+' 项':a==='probe'?'匹配 '+result.good+'/5':a==='cmd'?'已发送，查看控制台回显' :a==='mode'&&!S.info?'已设为启动模板，工坊图需手动套用':'操作完成')
await update(true)}
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(!b)return;b.disabled=true;act(b.dataset.a,b.dataset.x).catch(e=>toast(e.message)).finally(()=>b.disabled=false)})
update(true).catch(e=>toast(e.message))
const poll=setInterval(()=>{if(!document.hidden)update().catch(()=>$('#status').textContent='管理服务失联')},3500)
