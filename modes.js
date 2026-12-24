const keys='sv_cheats sv_gravity sv_airaccelerate sv_autobunnyhopping sv_enablebunnyhopping sv_maxspeed sv_maxvelocity sv_infinite_ammo mp_damage_headshot_only mp_weapon_self_inflict_amount mp_taser_recharge_time mp_weapons_allow_zeus mp_ct_default_primary mp_t_default_primary mp_ct_default_secondary mp_t_default_secondary mp_ct_default_melee mp_t_default_melee mp_ct_default_grenades mp_t_default_grenades mp_buytime mp_buy_anywhere mp_death_drop_gun mp_death_drop_grenade mp_startmoney mp_maxmoney mp_roundtime mp_roundtime_defuse mp_freezetime mp_friendlyfire mp_teammates_are_enemies mp_respawn_on_death_ct mp_respawn_on_death_t mp_randomspawn mp_ignore_round_win_conditions mp_autoteambalance mp_limitteams mp_maxrounds sv_grenade_trajectory_prac_pipreview sv_grenade_trajectory_prac_trailtime sv_showimpacts bot_quota bot_difficulty bot_stop mp_weapons_allow_typecount mp_weapons_allow_map_placed mp_warmuptime sv_hibernate_when_empty mp_solid_teammates mp_free_armor mp_give_player_c4'.split(' ')
const labels='作弊权限 重力 空中加速度 自动连跳 解除连跳限速 最大移动速度 最大速度 无限弹药0关1弹匣2备用 只限爆头 空枪自伤比例 电击充能秒 允许电击枪 CT主武器 T主武器 CT副武器 T副武器 CT近战 T近战 CT投掷物 T投掷物 购买秒数 全图购买 死亡掉枪 死亡掉雷 初始金钱 金钱上限 回合分钟 爆破分钟 冻结秒数 友伤 队友视为敌人 CT复活 T复活 随机出生 忽略胜负 自动平衡 队伍人数差 最大回合 预览落点 轨迹秒数 弹着点 BOT数量 BOT难度 BOT静止 同类限购 地图武器 热身秒数 空服休眠 队友碰撞 免费护甲 给予C4'.split(' ')
const duel={mp_autoteambalance:0,mp_limitteams:0,mp_freezetime:2,bot_quota:0}
const resp={mp_respawn_on_death_ct:1,mp_respawn_on_death_t:1,mp_ignore_round_win_conditions:1}
const low={sv_gravity:350},cheat={sv_cheats:1},ammo={...cheat,sv_infinite_ammo:1}
function equip(primary='',secondary='',grenades='',melee='weapon_knife'){
let x={mp_buytime:0,mp_death_drop_gun:0,mp_weapons_allow_map_placed:0,mp_give_player_c4:0}
for(let team of ['ct','t'])for(let [k,v] of Object.entries({primary,secondary,grenades,melee}))x['mp_'+team+'_default_'+k]=v
return x}
const z={...equip('','','','weapon_knife weapon_taser'),mp_weapons_allow_zeus:1,mp_taser_recharge_time:1}
const modes={'正常竞技':{},'1v1 单挑':{...duel,mp_maxrounds:16},'2v2 对抗':{...duel,mp_maxrounds:24,mp_startmoney:1000},'爆头限定':{mp_damage_headshot_only:1},'空枪反伤':{mp_weapon_self_inflict_amount:0.2},'低重力':low,'月球引力':{sv_gravity:133},'超级自动连跳':{sv_airaccelerate:1000,sv_autobunnyhopping:1,sv_enablebunnyhopping:1},'电击枪大战':z,'低重力电击枪':{...low,...z},'无限手雷':{...ammo,...equip('','','weapon_hegrenade')},'无限闪光':{...ammo,...equip('','','weapon_flashbang')},'刀战':equip(),'自由混战':{...duel,...resp,mp_teammates_are_enemies:1,mp_randomspawn:1},'无限复活':resp,'跑图练习':{...ammo,...resp,...duel,mp_startmoney:16000,mp_buytime:9999,mp_buy_anywhere:1,sv_grenade_trajectory_prac_pipreview:1,sv_grenade_trajectory_prac_trailtime:8,sv_showimpacts:1},'AWP 大战':equip('weapon_awp'),'沙鹰大战':equip('','weapon_deagle'),'视觉辅助 · 仅开放作弊权限':cheat}
modes['Surf 练习']={...resp,mp_limitteams:0,mp_autoteambalance:0,bot_quota:0,mp_freezetime:0,sv_airaccelerate:150,sv_maxvelocity:4000,sv_gravity:800,sv_enablebunnyhopping:1,sv_autobunnyhopping:1}
// Stable values for new templates and migration. Never inherit a live match.
const defaults={
  "sv_cheats": "false",
  "sv_gravity": "800",
  "sv_airaccelerate": "12",
  "sv_autobunnyhopping": "false",
  "sv_enablebunnyhopping": "false",
  "sv_maxspeed": "320",
  "sv_maxvelocity": "3500",
  "sv_infinite_ammo": "0",
  "mp_damage_headshot_only": "false",
  "mp_weapon_self_inflict_amount": "0",
  "mp_taser_recharge_time": "30",
  "mp_weapons_allow_zeus": "1",
  "mp_ct_default_primary": "",
  "mp_t_default_primary": "",
  "mp_ct_default_secondary": "weapon_hkp2000",
  "mp_t_default_secondary": "weapon_glock",
  "mp_ct_default_melee": "weapon_knife",
  "mp_t_default_melee": "weapon_knife",
  "mp_ct_default_grenades": "",
  "mp_t_default_grenades": "",
  "mp_buytime": "90",
  "mp_buy_anywhere": "0",
  "mp_death_drop_gun": "1",
  "mp_death_drop_grenade": "2",
  "mp_startmoney": "800",
  "mp_maxmoney": "16000",
  "mp_roundtime": "5",
  "mp_roundtime_defuse": "0",
  "mp_freezetime": "6",
  "mp_friendlyfire": "false",
  "mp_teammates_are_enemies": "false",
  "mp_respawn_on_death_ct": "false",
  "mp_respawn_on_death_t": "false",
  "mp_randomspawn": "0",
  "mp_ignore_round_win_conditions": "false",
  "mp_autoteambalance": "true",
  "mp_limitteams": "2",
  "mp_maxrounds": "0",
  "sv_grenade_trajectory_prac_pipreview": "false",
  "sv_grenade_trajectory_prac_trailtime": "0",
  "sv_showimpacts": "0",
  "bot_quota": "0",
  "bot_difficulty": "1",
  "bot_stop": "0",
  "mp_weapons_allow_typecount": "5",
  "mp_weapons_allow_map_placed": "true",
  "mp_warmuptime": "30",
  "sv_hibernate_when_empty": "true",
  "mp_solid_teammates": "1",
  "mp_free_armor": "0",
  "mp_give_player_c4": "true"
}
const extra=[
 ['weapon_accuracy_nospread','无扩散','false'],
 ['weapon_air_spread_scale','空中扩散倍率','1'],
 ['weapon_accuracy_forcespread','强制扩散值（0 关闭）','0'],
 ['weapon_accuracy_shotgun_spread_patterns','霰弹枪固定弹道','true'],
 ['sv_falldamage_scale','摔落伤害倍率','1'],
 ['mp_respawn_immunitytime','复活保护秒数','4'],
 ['sv_showimpacts_time','弹着点显示秒数','4'],
 ['sv_staminamax','体力惩罚上限','80'],
 ['sv_staminajumpcost','跳跃体力消耗','0.08'],
 ['sv_staminalandcost','落地体力消耗','0.05']
]
for(const [key,label,value] of extra){keys.push(key);labels.push(label);defaults[key]=value}
function snapshot(v){
 return Object.fromEntries(keys.map(k=>[k,String(v[k]??defaults[k])]))
}
function migratePresets(c){
 const old=c.custom||{}
 if(!c.fullPresets){
  for(const [name,v] of Object.entries(modes)){
   if(!Object.hasOwn(old,name)&&!c.hiddenModes?.includes(name))old[name]=v
  }
  if(c.mode==='正常竞技')c.mode=''
  c.fullPresets=true
 }
 c.custom=Object.fromEntries(Object.entries(old).map(([name,v])=>[name,snapshot(v)]))
 if(!Object.hasOwn(c.custom,c.mode))c.mode=''
 delete c.hiddenModes
}
module.exports={keys,labels,defaults,migratePresets}
