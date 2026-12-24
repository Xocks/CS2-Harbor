using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using System.Drawing;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Security.AccessControl;
using System.Threading;
using System.Runtime.InteropServices;
class Private {
[DllImport("user32")]static extern bool SetProcessDPIAware();
static string Read(string k){return File.Exists(k)?Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(k),null,DataProtectionScope.CurrentUser)):"";}
static void Save(string k,string v){if(v!="")File.WriteAllBytes(k,ProtectedData.Protect(Encoding.UTF8.GetBytes(v),null,DataProtectionScope.CurrentUser));}
static string Local(string zh,string en){
var lang=Environment.GetEnvironmentVariable("HARBOR_LANG")??System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
return lang=="zh"?zh:en;
}
static void Secrets(){
SetProcessDPIAware();Application.EnableVisualStyles();
var f=new Form{Text=Local("CS2 私人服务器管理器   ·   本机凭据","CS2 Harbor · Local credentials"),StartPosition=FormStartPosition.CenterScreen,Font=new Font("Microsoft YaHei UI",10),BackColor=Color.White,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false};
float scale;using(var g=f.CreateGraphics())scale=g.DpiX/96;
f.ClientSize=new Size((int)(470*scale),(int)(310*scale));
Action<Control,int,int,int,int> add=(c,x,y,w,h)=>{c.SetBounds((int)(x*scale),(int)(y*scale),(int)(w*scale),(int)(h*scale));f.Controls.Add(c);};
add(new Label{Text="Steam GSLT   ·   App ID 730"+(File.Exists("steam.bin")?Local("   已保存","   Saved"):Local("   待填写","   Not set"))},24,20,420,28);
var a=new TextBox{UseSystemPasswordChar=true};add(a,24,52,420,30);
add(new Label{Text=Local("房间密码   ·   默认免密，无需填写","Room password (optional)")},24,99,420,28);
var b=new TextBox{UseSystemPasswordChar=true};add(b,24,130,420,30);
var l=new Label{Text=Local("留空保留原值。凭据通过当前 Windows 账户加密。开服时会短暂写入仅本人可读的配置。","Blank fields keep saved credentials. Windows protects them for your account. Startup uses a temporary private file.")};add(l,24,178,425,60);
var ok=new Button{Text=Local("加密保存","Save securely")};add(ok,306,244,140,42);
ok.Click+=(s,e)=>{
if(!Regex.IsMatch(a.Text.Trim(),@"\A(?:[a-fA-F0-9]{32})?\z")||!Regex.IsMatch(b.Text,@"\A(?:[a-zA-Z0-9_-]{8,32})?\z")){l.Text=Local("令牌为 32 位十六进制。可选密码为 8–32 位字母、数字、_ 或 -。","Token needs 32 hex digits. Password needs 8–32 letters, digits, _ or -.");return;}
Save("steam.bin",a.Text.Trim());Save("room.bin",b.Text);f.Close();};
f.AcceptButton=ok;Application.Run(f);}
static void Launch(string[] a){
var exe=a[1];var dir=Path.GetDirectoryName(exe);var name=a[2];var port=int.Parse(a[3]);var max=int.Parse(a[4]);var pw=a[5]=="1"?Read("room.bin"):"";var lan=a.Length>7&&a[7]=="lan";var key=lan?"":Read("steam.bin");
if((a[5]=="1"&&pw=="")||!Regex.IsMatch(name,@"\A[\p{L}\p{N} ._-]{1,48}\z"))throw new Exception();
string tag="csp_"+Guid.NewGuid().ToString("N"),file=Path.GetFullPath(Path.Combine(dir,@"..\..\csgo\cfg",tag+".cfg"));
var acl=new FileSecurity();acl.SetAccessRuleProtection(true,false);acl.AddAccessRule(new FileSystemAccessRule(WindowsIdentity.GetCurrent().User,FileSystemRights.FullControl,AccessControlType.Allow));
try{
using(var fs=new FileStream(file,FileMode.CreateNew,FileSystemRights.FullControl,FileShare.Read,4096,FileOptions.None,acl)){
string cfg="hostname \""+name+"\"\nsv_password \""+pw+"\"\nrcon_password \"\"\ntv_enable 0\nsv_cheats 0\n"+(key==""?"sv_lan 1\n":"sv_lan 0\nsv_setsteamaccount "+key+"\n");
var raw=Encoding.UTF8.GetBytes(cfg);fs.Write(raw,0,raw.Length);fs.Flush();fs.Close();
var vacArg=a.Length>6&&a[6]=="insecure"?"-insecure ":"";
var p=Process.Start(new ProcessStartInfo(exe,"-dedicated "+vacArg+"-console -port "+port+" -maxplayers "+max+" "+(key==""&&!lan?"-ip 127.0.0.1 ":"")+"+game_type 0 +game_mode 1 +exec "+tag+" +map de_dust2"){WorkingDirectory=dir,UseShellExecute=true,WindowStyle=ProcessWindowStyle.Hidden});
File.WriteAllText("stamp",p.StartTime.ToUniversalTime().Ticks.ToString());File.WriteAllText("server.pid",p.Id.ToString());for(int i=0;i<90&&!p.HasExited;i++){Thread.Sleep(500);if(File.Exists("loaded."+p.Id)){File.Delete("loaded."+p.Id);break;}}
}}finally{File.Delete(file);}
}
[STAThread]static int Main(string[] a){
Directory.SetCurrentDirectory(AppDomain.CurrentDomain.BaseDirectory);
try{

if(a.Length>0&&a[0]=="keys"){Secrets();return 0;}
if(a.Length>0&&a[0]=="run"){Launch(a);return 0;}
if(!GameSetup.Ensure())return 1;
Environment.SetEnvironmentVariable("HARBOR_WINDOWS_LANG",System.Globalization.CultureInfo.CurrentUICulture.Name);
Process.Start(new ProcessStartInfo(File.Exists("runtime/node.exe")?Path.GetFullPath("runtime/node.exe"):"node.exe","manager.js "+(a.Length>0&&a[0]=="stop"?"stop":a.Length>0&&a[0]=="start"?"start":"open")){UseShellExecute=false,CreateNoWindow=true});
return 0;
}catch{if(a.Length==0)MessageBox.Show(Local("无法启动，请检查游戏路径或重新安装管理器。","Check your game path or reinstall Harbor."));return 1;}
}
}
