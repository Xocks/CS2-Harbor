using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using Microsoft.Win32;
using System.Web.Script.Serialization;

static class GameSetup {
    static IEnumerable<string> SteamFolders(){
        var roots=new List<string>();
        try {
            var store=Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam","SteamPath",null) as string;
            if(!string.IsNullOrEmpty(store))roots.Add(store);
        }catch{}
        roots.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),"Steam"));
        foreach(var drive in DriveInfo.GetDrives()){
            if(drive.DriveType!=DriveType.Fixed)continue;
            roots.Add(Path.Combine(drive.Name,"Steam"));
            roots.Add(Path.Combine(drive.Name,"SteamLibrary"));
        }
        foreach(string root in roots.Distinct(StringComparer.OrdinalIgnoreCase)){
            if(!Directory.Exists(root))continue;
            yield return root;
            string text;
            try{text=File.ReadAllText(Path.Combine(root,"steamapps","libraryfolders.vdf"));}catch{continue;}
            foreach(Match m in Regex.Matches(text,@"""path""\s+""([^""]+)""",RegexOptions.IgnoreCase)){
                var folder=m.Groups[1].Value.Replace(@"\\",@"\");
                if(Regex.IsMatch(folder,@"^[A-Za-z]:[\\/]"))yield return folder;
            }
        }
    }
    static bool Valid(string file){
        return !String.IsNullOrEmpty(file)&&File.Exists(file)&&
            String.Equals(Path.GetFileName(file),"cs2.exe",StringComparison.OrdinalIgnoreCase)&&
            File.Exists(Path.Combine(Path.GetDirectoryName(file),@"..\..\csgo\steam.inf"));
    }
    public static bool Ensure(){
        const string config="settings.json";
        var json=new JavaScriptSerializer{MaxJsonLength=16777216};
        var settings=File.Exists(config)?json.Deserialize<Dictionary<string,object>>(File.ReadAllText(config)):
           new Dictionary<string,object>{
              {"name","CS2 Harbor"},{"port",27015},{"max",10},{"locked",false},{"remote",""},{"theme","auto"},
              {"auto",false},{"restore",false},{"ids",new string[0]},{"fav",new string[0]},{"recent",new string[0]},
              {"custom",new Dictionary<string,string>()},{"mode",""},{"map","de_dust2"},{"pins",new string[0]},
              {"rotate",0},{"profile","native"},{"vacOff",false},{"lan",false}
           };
        if(settings.ContainsKey("exe")&&Valid(settings["exe"] as string))return true;
        string game=null;
        foreach(string folder in SteamFolders()){
            var app=Path.Combine(folder,"steamapps");
            var install="Counter-Strike Global Offensive";
            try{
                var match=Regex.Match(File.ReadAllText(Path.Combine(app,"appmanifest_730.acf")),@"""installdir""\s+""([^""\\/]+)""");
                if(match.Success)install=match.Groups[1].Value;
            }catch{}
            var candidate=Path.Combine(app,"common",install,@"game\bin\win64\cs2.exe");
            if(Valid(candidate)){game=Path.GetFullPath(candidate);break;}
        }
        if(game==null){
            var zh=System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="zh";
            using(var picker=new OpenFileDialog{Filter="CS2|cs2.exe",Title=zh?"请从 Steam 游戏目录选择 cs2.exe":"Choose cs2.exe from your Steam library"}){
                if(picker.ShowDialog()!=DialogResult.OK)return false;
                if(!Valid(picker.FileName)){
                    MessageBox.Show(zh?"请安装或更新 CS2 后重新打开。":"Install or update CS2, then reopen Harbor.");
                    return false;
                }
                game=picker.FileName;
            }
        }
        settings["exe"]=game;
        var temp=config+"."+Guid.NewGuid().ToString("N");
        File.WriteAllText(temp,json.Serialize(settings),new UTF8Encoding(false));
        if(File.Exists(config))File.Replace(temp,config,null);
        else File.Move(temp,config);
        return true;
    }
}
