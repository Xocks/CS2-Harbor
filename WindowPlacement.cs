using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

internal static class WindowPlacement {
    [StructLayout(LayoutKind.Sequential)]
    struct Placement {
        public int length,flags,show,minX,minY,maxX,maxY,left,top,right,bottom;
    }
    delegate bool Visitor(IntPtr hwnd, IntPtr data);
    [DllImport("user32.dll")] static extern bool EnumWindows(Visitor visitor,IntPtr data);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd,StringBuilder text,int size);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool GetWindowPlacement(IntPtr hwnd,ref Placement p);
    [StructLayout(LayoutKind.Sequential)]
    struct Rect { public int left,top,right,bottom; }
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd,out Rect r);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hwnd,IntPtr after,int x,int y,int width,int height,uint flags);
    [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr hwnd,int cmd);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);
    const string FileName="window-placement.txt";
    static bool Read(IntPtr hwnd,out Placement p){
        p=new Placement{length=Marshal.SizeOf(typeof(Placement))};
        return GetWindowPlacement(hwnd,ref p);
    }
    static void Restore(IntPtr hwnd,uint owner){
        Placement p;
        uint id;
        if(!File.Exists(FileName)||GetWindowThreadProcessId(hwnd,out id)==0||id!=owner||
           !IsWindowVisible(hwnd)||!Read(hwnd,out p)||IsIconic(hwnd))return;
        try{
            int[] a=Array.ConvertAll(File.ReadAllText(FileName).Trim().Split(','),int.Parse);
            if(a.Length!=5||Array.Exists(a,v=>v < -100000||v>100000)||
               a[2]-a[0]<100||a[3]-a[1]<80||(a[4]!=1&&a[4]!=3))return;
            if(p.show==3){
                if(a[4]==3)return;
                ShowWindowAsync(hwnd,9);
                Thread.Sleep(200);
            }
            Rect r;
            if(GetWindowThreadProcessId(hwnd,out id)==0||id!=owner||!IsWindowVisible(hwnd)||
               !Read(hwnd,out p)||p.show!=1||!GetWindowRect(hwnd,out r))return;
            // Convert workspace coordinates to screen coordinates without changing visibility.
            int x=a[0]+r.left-p.left,y=a[1]+r.top-p.top,w=a[2]-a[0],h=a[3]-a[1];
            Rect caption=new Rect{left=x,top=y,right=x+w,bottom=y+40};
            if(MonitorFromRect(ref caption,0)!=IntPtr.Zero)
                SetWindowPos(hwnd,IntPtr.Zero,x,y,w,h,0x0004|0x0010|0x0200);
            if(a[4]==3&&IsWindowVisible(hwnd)&&!IsIconic(hwnd))ShowWindowAsync(hwnd,3);
        }catch(Exception){}
    }
    [DllImport("user32.dll")] static extern IntPtr MonitorFromRect(ref Rect rect,uint flags);
    static bool Save(string value){
        string tmp=FileName+"."+Process.GetCurrentProcess().Id+".tmp";
        try{
            File.WriteAllText(tmp,value);
            if(File.Exists(FileName))File.Replace(tmp,FileName,null);
            else File.Move(tmp,FileName);
            return true;
        }catch(Exception){return false;}
    }
    static void Main(string[] args){
        if(args.Length!=1||!System.Text.RegularExpressions.Regex.IsMatch(args[0],"^[a-f0-9]{8}$"))return;
        Directory.SetCurrentDirectory(AppDomain.CurrentDomain.BaseDirectory);
        try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch(EntryPointNotFoundException){}
        string key="CS2 Harbor · "+args[0];
        IntPtr window=IntPtr.Zero;
        uint owner=0;
        var title=new StringBuilder(256);
        for(int i=0;i<240&&window==IntPtr.Zero;i++){
            EnumWindows(delegate(IntPtr h,IntPtr unused){
                if(!IsWindowVisible(h)||GetWindowText(h,title,title.Capacity)==0||!title.ToString().Contains(key))return true;
                uint id;
                GetWindowThreadProcessId(h,out id);
                try{
                    using(var proc=Process.GetProcessById((int)id)){
                        if(proc.ProcessName!="msedge")return true;
                    }
                }catch(Exception){return true;}
                owner=id;window=h;return false;
            },IntPtr.Zero);
            if(window==IntPtr.Zero)Thread.Sleep(100);
        }
        if(window==IntPtr.Zero)return;
        Thread.Sleep(450);
        Restore(window,owner);
        string saved=null,last=null;
        while(true){
            Thread.Sleep(200);
            uint id;
            Placement p;
            if(GetWindowThreadProcessId(window,out id)==0||id!=owner||!Read(window,out p))break;
            if(IsIconic(window)||!IsWindowVisible(window)||(p.show!=1&&p.show!=3))continue;
            string value=String.Join(",",new int[]{p.left,p.top,p.right,p.bottom,p.show});
            if(value==last&&value!=saved&&Save(value))saved=value;
            last=value;
        }
        if(last!=null&&last!=saved)Save(last);
    }
}
