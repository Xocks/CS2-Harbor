using System;
using System.IO;
using Microsoft.Extensions.Logging;
using System.Collections.Generic;
using System.Text.Json;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Core.Capabilities;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Menu;
using CounterStrikeSharp.API.Modules.Utils;
using MenuManager;
using DuoPractice;
using V3=System.Numerics.Vector3;
using Player=CounterStrikeSharp.API.Core.CCSPlayerController;
using TimerFlags=CounterStrikeSharp.API.Modules.Timers.TimerFlags;

namespace PrivateMovement;
public sealed class MovementMenu:BasePlugin {
    static readonly Dictionary<string,string> English=new(){
        {"请站稳存点，个人设置中可开启空中存点","Stand still or enable air saves"},
        {"本次调整已生效，写入个人设置失败","Applied but could not save preferences"},
        {"传送。未弹出时在控制台输入","Teleport. If hidden, enter"},
        {"目标点被挡住，请换一个存点","Blocked. Choose another checkpoint"},
        {"请先加入队伍，等待出生和","Join a team, spawn and finish"},
        {"鼠标菜单未加载，可使用","Menu unavailable. Use"},
        {"没有可用位置，请先存点","Save a checkpoint first"},
        {"目标点有人，请稍后再试","Occupied. Retry"},
        {"首次出生尝试打开电台","Try radio on first spawn"},
        {"清空自己的全部存点","Clear my checkpoints"},
        {"出生优先用鼠标面板","Prefer panel on spawn"},
        {"鼠标面板与快捷电台","Panel and radio"},
        {"传送。控制台输入","Teleport. Enter"},
        {"打开左侧鼠标面板","Open quick panel"},
        {"首次出生自动打开","Open on first spawn"},
        {"设当前位置为起点","Set start here"},
        {"个人秒表开始计时","Timer started"},
        {"无法读取当前位置","Position unavailable"},
        {"也可用游戏电台","Radio also available"},
        {"设置或返回起点","Set or return to start"},
        {"停止并查看用时","Stop and show time"},
        {"已恢复出生起点","Spawn restored"},
        {"已设置个人起点","Start set"},
        {"已返回个人起点","At personal start"},
        {"暂停或继续秒表","Pause or resume timer"},
        {"个人身法练习","Movement practice"},
        {"保存当前位置","Save position"},
        {"打开进阶电台","for advanced radio"},
        {"左侧鼠标面板","Quick panel"},
        {"电台操作说明","Radio controls"},
        {"显示水平速度","Show speed"},
        {"传送恢复视角","Restore view"},
        {"允许空中存点","Allow air saves"},
        {"聊天操作提示","Chat tips"},
        {"返回我的起点","Return to my start"},
        {"开始个人计时","Start timer"},
        {"请先保存位置","Save first"},
        {"请先松开蹲键","Release crouch"},
        {"已传送到存点","Teleported to checkpoint"},
        {"传送至存点","Teleport"},
        {"上一个存点","Previous checkpoint"},
        {"下一个存点","Next checkpoint"},
        {"存点与起点","Checkpoints and start"},
        {"秒表已暂停","Timer paused"},
        {"已撤销传送","Teleport undone"},
        {"身法练习","Movement practice"},
        {"皮肤菜单","Skins"},
        {"身法菜单","Movement menu"},
        {"登录完成","sign-in"},
        {"快捷练习","Quick practice"},
        {"返回起点","Return to start"},
        {"身法设置","Movement settings"},
        {"个人设置","Preferences"},
        {"我的存点","My checkpoints"},
        {"个人秒表","Stopwatch"},
        {"个人起点","My start"},
        {"打开电台","Open radio"},
        {"秒表暂停","Pause timer"},
        {"传送到第","Teleport to"},
        {"清空存点","Clear checkpoints"},
        {"确认清空","Confirm clear"},
        {"本次用时","Elapsed"},
        {"上次用时","Previous time"},
        {"重置秒表","Reset timer"},
        {"暂无存点","No checkpoints"},
        {"保存模板","Save preset"},
        {"手动调节","Manual settings"},
        {"个人指令","Personal commands"},
        {"选择地图","Choose map"},
        {"撤销传送","Undo teleport"},
        {"快捷命令","Quick commands"},
        {"计时中","Running"},
        {"已存点","Saved"},
        {"控制台","Console"},
        {"下一个","Next"},
        {"上一个","Previous"},
        {"回起点","Return to start"},
        {"已开启","Enabled"},
        {"已关闭","Disabled"},
        {"未设置","Unset"},
        {"未运行","Stopped"},
        {"已保存","Saved"},
        {"指令","Commands"},
        {"电台","Radio"},
        {"撤销","Undo"},
        {"起点","Start"},
        {"个点","checkpoint"},
        {"已选","Selected"},
        {"身法","Movement"},
        {"存点","Save checkpoint"},
        {"传送","Teleport"},
        {"练习","practice"},
        {"取消","Cancel"},
        {"关闭","Off"},
        {"开启","On"},
        {"返回","Back to"},
        {"删除","Delete"},
        {"当前","Current"},
        {"全部","All"},
        {"地图","Maps"},
        {"分钟","min"},
        {"确认","Confirm"},
        {"刷新","Refresh"},
        {"设置","Settings"},
        {"清空","Remove all"},
        {"复制","Copy"},
        {"启用","Enable"},
        {"禁用","Disable"},
        {"和","and"},
        {"开","On"},
        {"关","Off"},
        {"第","Page"},
        {"个","×"},
        {"或","or"},
    };
    static string Local(string value){
        if(Environment.GetEnvironmentVariable("HARBOR_LANG")!="en")return value;
        foreach(var item in English)value=value.Replace(item.Key,item.Value);
        return value.Replace("。",". ").Replace("，",", ").Replace("、",", ").Replace("：",": ").Replace("（"," (").Replace("）",")");
    }
    public override string ModuleName=>"身法练习 · Panorama";
    public override string ModuleVersion=>"1.2.4";
    public override string ModuleAuthor=>"Private Server";
    readonly PluginCapability<IMenuApi?> capability=new("menu:nfcore");
    IMenuApi? api;
    string kind="",map="";
    int generation;
    readonly Dictionary<int,Run> runs=new();
    readonly Dictionary<string,CommandInfo.CommandCallback> commands=new();
    public sealed class Prefs {
        public bool Auto {get;set;}=true;
        public bool AutoRadio {get;set;}=true;
        public bool Quick {get;set;}
        public bool Face {get;set;}=true;
        public bool Speed {get;set;}
        public bool Hints {get;set;}=true;
        public bool Air {get;set;}
    }
    sealed class Run {
        public readonly Stage Points;
        public readonly Prefs Options;
        public bool Entered;
        public long Started;
        public long Elapsed;
        public Spot? SpawnPoint, Undo;
        public bool Paused;
        public Run(Player p,Prefs prefs){Points=new Stage(p.SteamID,p.TeamNum);Options=prefs;}
    }
    static string Name(string level)=>Path.GetFileNameWithoutExtension(level.Replace((char)92,'/')).ToLowerInvariant();
    static string Kind(string level)=>level.StartsWith("kz_")?"KZ":level.StartsWith("surf_")?"Surf":level.StartsWith("bhop_")?"Bhop":"";
    bool Active=>kind!=""&&Name(Server.MapName)==map;
    static bool Live(Player p)=>p.IsValid&&!p.IsBot&&!p.IsHLTV&&p.TeamNum is 2 or 3&&p.PawnIsAlive&&p.PlayerPawn.Value is {IsValid:true};
    bool Valid(Player p,Run r)=>Active&&Live(p)&&p.SteamID==r.Points.Owner&&p.TeamNum==r.Points.Team&&runs.TryGetValue(p.Slot,out var current)&&current==r;
    string FileFor(ulong steam)=>Path.Combine(ModuleDirectory,"preferences",steam+"-"+kind+".json");
    Prefs LoadPrefs(ulong steam){
        try{var path=FileFor(steam);if(File.Exists(path))return JsonSerializer.Deserialize<Prefs>(File.ReadAllText(path))??new();}
        catch(Exception ex){Console.WriteLine("[MovementMenu] "+ex.Message);}
        return new();
    }
    void Store(Player p,Run r){
        try{
            var file=FileFor(r.Points.Owner);
            Directory.CreateDirectory(Path.GetDirectoryName(file)!);
            File.WriteAllText(file+".tmp",JsonSerializer.Serialize(r.Options));
            File.Move(file+".tmp",file,true);
        }catch(Exception ex){Console.WriteLine("[MovementMenu] "+ex.Message);Tell(p,"本次调整已生效，写入个人设置失败。");}
    }
    Run State(Player p){
        if(!runs.TryGetValue(p.Slot,out var r)||r.Points.Owner!=p.SteamID||r.Points.Team!=p.TeamNum)
            runs[p.Slot]=r=new Run(p,LoadPrefs(p.SteamID));
        return r;
    }
    static void Tell(Player p,string text)=>p.PrintToChat(Local(" \x04[身法]\x01 "+text));
    public override void OnAllPluginsLoaded(bool hotReload){
        try{api=capability.Get();}catch(Exception e){Console.WriteLine("[MovementMenu] "+e.Message);}
        if(api==null)Console.WriteLine("[MovementMenu] MenuManagerCore unavailable");
    }
    // Local manager only. Keep names and account IDs out of console output.
    void WardrobeRoster(Player? caller,CommandInfo cmd){
        if(caller!=null||cmd.ArgCount!=2||!Guid.TryParseExact(cmd.GetArg(1),"N",out var key))return;
        try{
            var rows=new List<object>();
            foreach(var p in Utilities.GetPlayers()){
                if(!p.IsValid||p.IsBot||p.IsHLTV||p.UserId is not int uid||p.SteamID==0||
                   p.Connected!=PlayerConnectedState.Connected)continue;
                rows.Add(new {steam=p.SteamID.ToString(),name=p.PlayerName,team=p.TeamNum,uid,slot=p.Slot});
            }
            var file=Path.Combine(ModuleDirectory,"online.json");
            File.WriteAllText(file+".tmp",JsonSerializer.Serialize(new {key=key.ToString("N"),rows}));
            File.Move(file+".tmp",file,true);
        }catch(Exception){Console.WriteLine("[MovementMenu] Cannot publish player list");}
    }
    void WardrobeReload(Player? caller,CommandInfo cmd){
        if(caller!=null||cmd.ArgCount!=3||!int.TryParse(cmd.GetArg(1),out int slot)||
           !int.TryParse(cmd.GetArg(2),out int uid)||slot<0||slot>=64)return;
        var p=Utilities.GetPlayerFromSlot(slot);
        if(p!=null&&p.IsValid&&!p.IsBot&&!p.IsHLTV&&p.UserId==uid&&p.Connected==PlayerConnectedState.Connected)
            p.ExecuteClientCommandFromServer("css_wp");
    }
    public override void Load(bool hotReload){
        AddCommand("private_wardrobe_list","Local wardrobe roster",WardrobeRoster);
        AddCommand("private_wardrobe_refresh","Reload player paints",WardrobeReload);
        AddTimer(120f,RemindCommands,TimerFlags.REPEAT);
        AddCommandListener("say",OnRadioChat,HookMode.Pre);
        RegisterEventHandler<EventPlayerConnectFull>((ev,_)=>{
            var p=ev.Userid;
            if(p==null||!p.IsValid||p.IsBot||p.IsHLTV)return HookResult.Continue;
            int slot=p.Slot;
            var userId=p.UserId;
            AddTimer(1f,()=>{
                var player=Utilities.GetPlayerFromSlot(slot);
                if(player!=null&&player.IsValid&&player.UserId==userId&&!player.IsBot&&!player.IsHLTV)
                    player.PrintToChat(Local(CommandReminder()));
            },TimerFlags.STOP_ON_MAPCHANGE);
            return HookResult.Continue;
        });
        RegisterListener<Listeners.OnMapStart>(Begin);
        RegisterListener<Listeners.OnMapEnd>(End);
        RegisterListener<Listeners.OnClientDisconnect>(slot=>runs.Remove(slot));
        RegisterEventHandler<EventPlayerSpawn>((ev,_)=>{
            var p=ev.Userid;
            if(kind!=""&&p!=null&&p.IsValid&&!p.IsBot&&!p.IsHLTV)Spawn(p.Slot,p.UserId, generation,0);
            return HookResult.Continue;
        });
        if(!string.IsNullOrEmpty(Server.MapName))Begin(Server.MapName);
    }
    int inputLogs;
    HookResult OnRadioChat(Player? p,CommandInfo info){
        if(p==null||!p.IsValid||p.IsBot||p.IsHLTV||info.ArgCount<2)return HookResult.Continue;
        var text=info.ArgString.Trim().Trim('"').Trim().ToLowerInvariant();
        if(text is not ("/cp" or "/tp" or "/prevcp" or "/nextcp" or "/undo" or "/pause" or "/r" or "/ssp" or "/csp"))
            return HookResult.Continue;
        if(!Active||!commands.TryGetValue(text[1..],out var callback))return HookResult.Continue;
        callback(p,info);
        return HookResult.Handled;
    }
    void RemindCommands(){
        if(!string.IsNullOrEmpty(Server.MapName))Server.PrintToChatAll(Local(CommandReminder()));
    }
    string CommandReminder(){
        const string skins="\x04!pws\x01 皮肤菜单";
        return " \x04[指令]\x01 "+(Active?(kind=="KZ"?"":"\x04!kz\x01 身法菜单　")+"控制台 \x04radio1\x01（1 存点，2 传送）　":"")+skins;
    }
    public override void Unload(bool hotReload)=>End();
    CounterStrikeSharp.API.Modules.Timers.Timer? ticker;
    const string RadioAddon="3469737125";
    bool radioAdded;
    void End(){
        if(radioAdded){Server.ExecuteCommand("mm_remove_client_addon "+RadioAddon);radioAdded=false;}
        kind="";map="";generation++;
        ticker?.Kill();ticker=null;
        foreach(var pair in commands)RemoveCommand("css_"+pair.Key,pair.Value);
        commands.Clear();runs.Clear();
    }
    void Begin(string level){
        End();
        map=Name(level);kind=Kind(map);inputLogs=0;
        if(kind=="")return;
        Logger.LogInformation("Movement input enabled on {Map}",map);
        Server.ExecuteCommand("mm_add_client_addon "+RadioAddon);
        radioAdded=true;
        var epoch=generation;
        foreach(string key in new[]{"quick","kz","kj","mh","cp","tp","prev","next","back","prevcp","nextcp","undo","pause","r","ssp","csp"}){
            CommandInfo.CommandCallback callback=(p,info)=>{
                if(epoch!=generation||!Active||p==null||!p.IsValid||p.IsBot||p.IsHLTV)return;
                if(inputLogs<24){
                    inputLogs++;
                    Logger.LogInformation("Movement input {Key} via {Route}, live={Live}",key,
                        info.GetArg(0)=="say"?"say":"command",Live(p));
                }
                if(!Live(p)||p.SteamID==0){Tell(p,"请先加入队伍，等待出生和 Steam 登录完成。");return;}
                var r=State(p);
                if(key=="quick"){r.Entered=true;Quick(p,r);}
                else if(key=="kz"||key=="kj"||key=="mh"){r.Entered=true;Open(p,r);}
                else {
                    if(api?.HasOpenedMenu(p)==true)api.CloseMenu(p);
                    var action=key switch{"r"=>"back","ssp"=>"setstart",_=>key};
                    Server.NextFrame(()=>{if(Valid(p,r))Act(p,r,action);});
                }
            };
            commands[key]=callback;
            AddCommand("css_"+key,"个人身法练习",callback);
        }
        ticker=AddTimer(0.35f,Display,TimerFlags.REPEAT);
    }
    void Spawn(int slot,int? userid,int epoch,int attempt){
        AddTimer(attempt==0?1.3f:1f,()=>{
            if(epoch!=generation||!Active)return;
            var p=Utilities.GetPlayerFromSlot(slot);
            if(p==null||!p.IsValid||p.UserId!=userid||!Live(p))return;
            if(p.SteamID==0){if(attempt<10)Spawn(slot,userid,epoch,attempt+1);return;}
            var r=State(p);
            if(r.SpawnPoint==null&&Position(p,out var spot)){r.SpawnPoint=spot;r.Points.Start??=spot;}
            if(r.Entered)return;
            r.Entered=true;
            if(kind=="KZ"){
                if(r.Options.Hints)Tell(p,"电台 1 存点、2 传送。未弹出时在控制台输入 radio1。");
                if(r.Options.AutoRadio&&api?.HasOpenedMenu(p)!=true)p.ExecuteClientCommand("radio1");
                return;
            }
            if(r.Options.Hints)Tell(p,kind+" 练习　电台 1 存点、2 传送");
            if(r.Options.Auto&&api!=null&&!api.HasOpenedMenu(p)){
                if(r.Options.Quick)Quick(p,r);else Open(p,r);
            }
        },TimerFlags.STOP_ON_MAPCHANGE);
    }
    static bool Position(Player p,out Spot point){
        point=default;
        var pawn=p.PlayerPawn.Value!;
        if(pawn.AbsOrigin is not {} o)return false;
        var a=pawn.EyeAngles;
        point=new Spot(new V3(o.X,o.Y,o.Z),new V3(a.X,a.Y,0));
        return point.Valid;
    }
    static string Time(long ms)=>TimeSpan.FromMilliseconds(ms).ToString(@"hh\:mm\:ss\.ff");
    void Display(){
        if(!Active)return;
        foreach(var pair in runs){
            var r=pair.Value;
            if(!r.Options.Speed&&r.Started==0)continue;
            var p=Utilities.GetPlayerFromSlot(pair.Key);
            if(p==null||!Valid(p,r)||api?.HasOpenedMenu(p)==true)continue;
            var v=p.PlayerPawn.Value!.AbsVelocity;
            var speed=r.Options.Speed?Math.Sqrt(v.X*v.X+v.Y*v.Y).ToString("0")+" u/s":"";
            p.PrintToCenter(speed+(r.Started!=0?"   "+Time(Environment.TickCount64-r.Started):""));
        }
    }
    void Quick(Player p,Run r){
        if(!Valid(p,r)||api==null)return;
        api.CloseMenu(p);
        var menu=api.GetMenuForcetype(Local(kind+" · 快捷练习"),MenuManager.MenuType.PanoramaMenu);
        void Item(string label,string action){
            menu.AddMenuOption(Local(label),(who,_)=>{
                if(!Valid(who,r))return;
                api.CloseMenu(who);
                Server.NextFrame(()=>{
                    if(!Valid(who,r))return;
                    if(action=="main")Open(who,r);else Act(who,r,action);
                });
            });
        }
        Item("保存当前位置","cp");
        Item("传送至存点","tp");
        Item("返回起点","back");
        Item("上一个存点","prevcp");
        Item("下一个存点","nextcp");
        Item("身法设置","main");
        menu.Open(p);
        if(r.Options.Hints)Tell(p,"也可用游戏电台：1 存点，2 传送。控制台输入 radio1 打开进阶电台。");
    }
    void Open(Player p,Run r,string page="main"){
        if(!Valid(p,r))return;
        if(api==null){Tell(p,"鼠标菜单未加载，可使用 !cp 和 !tp。");return;}
        var s=r.Points;
        var opt=r.Options;
        string title=page switch{
            "quick"=>"左侧鼠标面板","options"=>kind+" · 个人设置","points"=>"我的存点 · "+(s.Selected+1)+"/"+s.Count,
            "clear"=>"清空自己的全部存点？","timer"=>"个人秒表","start"=>"个人起点",
            _=>kind+" · 身法练习  "+(s.Selected+1)+"/"+s.Count
        };
        Action<Player>? back=page=="main"?null:q=>{if(Valid(q,r))Open(q,r);};
        if(page=="main" && api.HasOpenedMenu(p))api.CloseMenu(p);
        var menu=api.GetMenuForcetype(Local(title),MenuManager.MenuType.PanoramaMenu,back);
        void Button(string label,Action<Player> act,bool disabled=false){
            menu.AddMenuOption(Local(label),(q,_)=>{if(Valid(q,r))act(q);},disabled);
        }
        void Toggle(string label,bool on,Action flip){
            api.AddToggle(menu,label,on,(q,_)=>{
                if(!Valid(q,r))return;
                flip();Store(q,r);Open(q,r,"options");
            });
        }
        void Do(Player q,string command){
            api.CloseMenu(q);
            Server.NextFrame(()=>{if(Valid(q,r))Act(q,r,command);});
        }
        switch(page){
        case "quick":
            if(kind!="KZ")api.AddToggle(menu,"出生优先用鼠标面板",opt.Quick,(q,_)=>{
                if(!Valid(q,r))return;
                opt.Quick=!opt.Quick;if(opt.Quick)opt.Auto=true;Store(q,r);Open(q,r,"quick");
            });
            Button("打开左侧鼠标面板",q=>Quick(q,r));
            Button("电台操作说明",q=>Tell(q,"控制台 radio1 打开电台，1 存点 · 2 传送 · 3 上一个 · 4 下一个 · 5 撤销 · 6 秒表暂停 · 7 起点。"));
            break;
        case "options":
            if(kind=="KZ")Toggle("首次出生尝试打开电台",opt.AutoRadio,()=>opt.AutoRadio=!opt.AutoRadio);
            else Toggle("首次出生自动打开",opt.Auto,()=>opt.Auto=!opt.Auto);
            Toggle("显示水平速度",opt.Speed,()=>opt.Speed=!opt.Speed);
            Toggle("传送恢复视角",opt.Face,()=>opt.Face=!opt.Face);
            Toggle("允许空中存点",opt.Air,()=>opt.Air=!opt.Air);
            Toggle("聊天操作提示",opt.Hints,()=>opt.Hints=!opt.Hints);
            break;
        case "points":
            Button("上一个存点",q=>{s.Select(-1);Open(q,r,"points");},s.Count<2);
            Button("下一个存点",q=>{s.Select(1);Open(q,r,"points");},s.Count<2);
            Button("传送到第 "+(s.Selected+1)+" 个点",q=>Do(q,"tp"),s.Count==0);
            Button("设置或返回起点",q=>Open(q,r,"start"));
            Button("清空存点…",q=>Open(q,r,"clear"),s.Count==0);
            break;
        case "start":
            Button("返回我的起点",q=>Do(q,"back"),s.Start==null);
            Button("设当前位置为起点",q=>Do(q,"setstart"));
            break;
        case "clear":
            Button("取消",q=>Open(q,r,"points"));
            Button("确认清空",q=>{s.Clear();Open(q,r);});
            break;
        case "timer":
            Button(r.Started!=0?"停止并查看用时":"开始个人计时",q=>{
                if(r.Started!=0){
                    r.Elapsed=Environment.TickCount64-r.Started;r.Started=0;r.Paused=false;
                    Tell(q,"本次用时 "+Time(r.Elapsed));Open(q,r,"timer");
                }else{api.CloseMenu(q);r.Paused=false;r.Started=Environment.TickCount64;}
            });
            Button("上次用时  "+Time(r.Elapsed),q=>{},true);
            Button("重置秒表",q=>{r.Paused=false;r.Started=r.Elapsed=0;Open(q,r,"timer");});
            break;
        default:
            Button("保存当前位置",q=>Do(q,"cp"));
            Button(s.Count==0?"传送 · 暂无存点":"传送至存点 "+(s.Selected+1),q=>Do(q,"tp"),s.Count==0);
            Button("存点与起点",q=>Open(q,r,"points"));
            Button(r.Started!=0?"个人秒表 · 计时中":"个人秒表",q=>Open(q,r,"timer"));
            Button("个人设置",q=>Open(q,r,"options"));
            Button("鼠标面板与快捷电台",q=>Open(q,r,"quick"));
            break;
        }
        menu.Open(p);
    }
    void Act(Player p,Run r,string cmd){
        var s=r.Points;
        if(!s.Ready(Environment.TickCount64))return;
        void Hint(string msg){if(r.Options.Hints)Tell(p,msg);}
                if(cmd=="pause"){
            long now=Environment.TickCount64;
            if(r.Started!=0){r.Elapsed=now-r.Started;r.Started=0;r.Paused=true;Tell(p,"秒表已暂停 "+Time(r.Elapsed));}
            else {r.Started=now-(r.Paused?r.Elapsed:0);r.Paused=false;Tell(p,"个人秒表开始计时。");}
            return;
        }
        if(cmd=="csp"){s.Start=r.SpawnPoint;Hint("已恢复出生起点。");return;}
        if(cmd is "prevcp" or "nextcp"){
            if(s.Count==0){Tell(p,"请先保存位置。");return;}
            s.Select(cmd=="prevcp"?-1:1);cmd="tp";
        }
        if(cmd is "prev" or "next"){
            if(s.Count==0){Tell(p,"请先保存位置。");return;}
            s.Select(cmd=="prev"?-1:1);Hint("已选 "+(s.Selected+1)+"/"+s.Count);return;
        }
        var pawn=p.PlayerPawn.Value!;
        if(cmd is "cp" or "setstart"){
            if(!Position(p,out var point)){Tell(p,"无法读取当前位置。");return;}
            if((pawn.Flags&2u)!=0||(!r.Options.Air&&(pawn.Flags&1u)==0)){
                Tell(p,r.Options.Air?"请先松开蹲键。":"请站稳存点，个人设置中可开启空中存点。");return;
            }
            if(cmd=="setstart"){s.Start=point;Hint("已设置个人起点。");return;}
            if(s.Save(point,true)){s.Start??=point;Hint("已存点 "+s.Count+"/8");}
            return;
        }
        if((cmd=="undo"?r.Undo:cmd=="back"?s.Start:s.Current) is not Spot dest){Tell(p,"没有可用位置，请先存点。");return;}
        foreach(var other in Utilities.GetPlayers()){
            if(!other.IsValid||other.Slot==p.Slot||!other.PawnIsAlive||other.PlayerPawn.Value?.AbsOrigin is not {} o)continue;
            if(dest.Overlaps(new V3(o.X,o.Y,o.Z))){Tell(p,"目标点有人，请稍后再试。");return;}
        }
        var pos=dest.Origin;
        var trace=Trace.TraceHullShape(new Vector(pos.X,pos.Y,pos.Z+1),new Vector(pos.X,pos.Y,pos.Z+2),
            new Vector(-15,-15,0),new Vector(15,15,70),pawn,
            new TraceOptions{InteractsWith=Contents.Solid|Contents.PlayerClip|Contents.Window|Contents.WorldGeometry|Contents.PhysicsProp});
        if(trace.IsAllSolid||trace.DidHit()){Tell(p,"目标点被挡住，请换一个存点。");return;}
        var view=pawn.EyeAngles;
        if(Position(p,out var old))r.Undo=old;
        pawn.Teleport(pos+V3.UnitZ,r.Options.Face?dest.View:new V3(view.X,view.Y,0),V3.Zero);
        Hint(cmd=="undo"?"已撤销传送":cmd=="back"?"已返回个人起点":"已传送到存点 "+(s.Selected+1));
    }
}
