using System;
using System.Runtime.InteropServices;
using System.Text;
using System.IO;
class Bridge{
[DllImport("kernel32")]static extern bool FreeConsole();
[DllImport("kernel32",SetLastError=true)]static extern bool AttachConsole(int id);
[DllImport("kernel32")]static extern IntPtr GetStdHandle(int n);
[DllImport("kernel32")]static extern bool GetConsoleScreenBufferInfo(IntPtr h,[Out]short[] info);
[DllImport("kernel32")]static extern bool ReadConsoleOutputCharacterW(IntPtr h,[Out]ushort[] buf,int len,int pos,out int n);
[DllImport("kernel32")]static extern bool WriteConsoleInputW(IntPtr h,Key[] buf,int len,out int n);
[StructLayout(LayoutKind.Sequential)]struct Key{public int type,down;public ushort rep,vk,scan,ch;public int state;}
[DllImport("kernel32",CharSet=CharSet.Unicode)] static extern IntPtr CreateFile(string f,uint a,int sh,IntPtr sa,int mode,int flags,IntPtr template);
static IntPtr Handle(string f){return CreateFile(f,0xc0000000,3,IntPtr.Zero,3,0,IntPtr.Zero);}
static void Main(string[] args){
var o=Console.OpenStandardOutput();
try{
var p=System.Diagnostics.Process.GetProcessById(int.Parse(args[0]));
if(p.ProcessName!="cs2"||p.StartTime.ToUniversalTime().Ticks.ToString()!=File.ReadAllText("stamp"))Environment.Exit(3);
if(args.Length>1&&args[1]=="stats"){Console.WriteLine(p.TotalProcessorTime.Ticks+" "+p.WorkingSet64+" "+new DateTimeOffset(p.StartTime).ToUnixTimeMilliseconds());return;}
}catch{Environment.Exit(3);}
FreeConsole();
string s="";
if(!AttachConsole(int.Parse(args[0])))s="attach error "+Marshal.GetLastWin32Error();
else{
int n;
if(args.Length>1){
var a=Encoding.UTF8.GetString(Convert.FromBase64String(args[1]))+"\r";
var k=new Key[a.Length];for(int j=0;j<a.Length;j++)k[j]=new Key{type=1,down=1,rep=1,ch=a[j],vk=(ushort)(a[j]=='\r'?13:0)};
if(!WriteConsoleInputW(Handle("CONIN$"),k,k.Length,out n))s="write error";
}else{
var h=Handle("CONOUT$");short[] info=new short[16];GetConsoleScreenBufferInfo(h,info);
int start=Math.Max(0,info[3]-240),w=info[0];
var b=new ushort[w];
for(int j=start;j<=info[3];j++)if(ReadConsoleOutputCharacterW(h,b,w,j<<16,out n))s+=new string(Array.ConvertAll(b,x=>(char)x),0,n).TrimEnd()+"\n";
}
FreeConsole();}
var bytes=Encoding.UTF8.GetBytes(s);o.Write(bytes,0,bytes.Length);
}}
