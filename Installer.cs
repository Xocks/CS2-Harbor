using System;
using System.IO;
using System.IO.Compression;
using System.Windows.Forms;
using System.Reflection;
using System.Diagnostics;
using System.Net.NetworkInformation;
using System.Linq;
using System.Threading;
[assembly:AssemblyTitle("CS2 Harbor Setup")]
[assembly:AssemblyVersion("1.0.0.0")]

class Installer {
    static string L(string cn,string en){
        return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="zh"?cn:en;
    }
    const string Title="CS2 Harbor";
    static void Shortcut(string root){
        var type=Type.GetTypeFromProgID("WScript.Shell");
        if(type==null)return;
        dynamic shell=Activator.CreateInstance(type);
        string path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),Title+".lnk");
        dynamic link=shell.CreateShortcut(path);
        string exe=Path.Combine(root,"CS2Private.exe");
        if(File.Exists(path)&&!String.Equals(link.TargetPath,exe,StringComparison.OrdinalIgnoreCase))return;
        link.TargetPath=exe;
        link.WorkingDirectory=root;
        link.Description=Title;
        link.Save();
    }
    static void Extract(string root){
        string prefix=Path.GetFullPath(root)+Path.DirectorySeparatorChar;
        using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("Harbor.zip"))
        using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
            foreach(var entry in zip.Entries){
                string path=Path.GetFullPath(Path.Combine(root,entry.FullName));
                if(!path.StartsWith(prefix,StringComparison.OrdinalIgnoreCase)||entry.Name.Length==0)throw new InvalidDataException();
                string dir=Path.GetDirectoryName(path);
                Directory.CreateDirectory(dir);
                if((File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)throw new IOException();
                var tmp=path+"."+Guid.NewGuid().ToString("N");
                try{
                    using(var output=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write))
                    using(var input=entry.Open())input.CopyTo(output);
                    if(File.Exists(path))File.Replace(tmp,path,null);
                    else File.Move(tmp,path);
                }finally{if(File.Exists(tmp))File.Delete(tmp);}
            }
        }
    }
    [STAThread] static int Main(){
        Application.EnableVisualStyles();
        string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","CS2 Harbor");
        bool first;
        using(var guard=new Mutex(true,@"Local\CS2HarborInstaller",out first)){
            if(!first)return 1;
            try{
                if(!Environment.Is64BitOperatingSystem)throw new PlatformNotSupportedException();
                if(IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners().Any(x=>x.Port==32731)){
                    MessageBox.Show(L("请先停服并在设置里退出管理服务，确认 32731 端口空闲。","Stop the server, exit the manager service in Settings and make sure port 32731 is free."),Title);
                    return 1;
                }
                if(MessageBox.Show(L("为当前用户安装并打开 CS2 Harbor？\n会创建桌面快捷方式，不会自动开服。","Install CS2 Harbor for this user and open it?\nCreates a desktop shortcut. The game server stays off.")+"\n\n"+root,Title,MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return 0;
                using(var form=new Form{Text=Title,Width=390,Height=116,StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,ControlBox=false}){
                    form.Controls.Add(new Label{Text=L("正在安装，请稍候…","Installing CS2 Harbor…"),Dock=DockStyle.Fill,TextAlign=System.Drawing.ContentAlignment.MiddleCenter});
                    form.Controls.Add(new ProgressBar{Dock=DockStyle.Bottom,Style=ProgressBarStyle.Marquee});
                    form.Shown+=async(s,e)=>{
                        try{await System.Threading.Tasks.Task.Run(()=>Extract(root));form.DialogResult=DialogResult.OK;}
                        catch(Exception ex){MessageBox.Show(ex.Message,Title);form.DialogResult=DialogResult.Abort;}
                    };
                    if(form.ShowDialog()!=DialogResult.OK)return 1;
                }
                try{Shortcut(root);}catch{MessageBox.Show(L("请从此目录启动 CS2Private.exe","Open CS2Private.exe in this folder")+"\n"+root,Title);}
                Process.Start(new ProcessStartInfo(Path.Combine(root,"CS2Private.exe")){WorkingDirectory=root});
                return 0;
            }catch(Exception ex){MessageBox.Show(ex.Message,Title,MessageBoxButtons.OK,MessageBoxIcon.Error);return 1;}
        }
    }
}
