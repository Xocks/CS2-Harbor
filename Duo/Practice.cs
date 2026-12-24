using System;
using System.Collections.Generic;
using System.Numerics;
namespace DuoPractice;

public readonly record struct Spot(Vector3 Origin,Vector3 View) {
    public bool Valid => float.IsFinite(Origin.LengthSquared())&&float.IsFinite(View.LengthSquared())
        && Math.Abs(Origin.X)<32768 && Math.Abs(Origin.Y)<32768 && Math.Abs(Origin.Z)<32768;
    public bool Overlaps(Vector3 other) => Math.Abs(Origin.X-other.X)<33 &&
        Math.Abs(Origin.Y-other.Y)<33 && Math.Abs(Origin.Z-other.Z)<74;
}
public class Stage {
    public readonly ulong Owner;
    public readonly int Team;
    public bool Menu;
    public int Choice;
    public bool Tab=true;
    bool keyHeld;
    long lastToggle=-1000;
    public bool HandleTab(bool down,bool up,long now){
        if(down)keyHeld=true;
        if(!up||!keyHeld)return false;
        keyHeld=false;
        if(!Tab||now-lastToggle<300)return false;
        lastToggle=now;
        return true;
    }
    public bool Expired(long now)=>!Menu||now>=MenuUntil;
    public long LastAction=-1000;
    public long MenuUntil;
    public Spot? Start;
    readonly List<Spot> history=new();
    public int Count=>history.Count;
    public int Selected {get;private set;}=-1;
    public Spot? Current=>Selected<0?null:history[Selected];
    public Stage(ulong owner,int team){Owner=owner;Team=team;}
    public bool Save(Spot point,bool standing){
        if(!standing||!point.Valid)return false;
        if(history.Count==8)history.RemoveAt(0);
        history.Add(point); Selected=history.Count-1;return true;
    }
    public void Select(int step){
        if(Count>0) Selected=(Selected+step+Count)%Count;
    }
    public bool Ready(long now){
        if(now-LastAction<300)return false;
        LastAction=now;return true;
    }
    public void Clear(){history.Clear();Selected=-1;}
}
public sealed class Sessions {
    readonly Dictionary<int,Stage> slots=new();
    public Stage Get(int slot,ulong steam,int team){
        if(!slots.TryGetValue(slot,out var stage)||stage.Owner!=steam||stage.Team!=team)
            slots[slot]=stage=new Stage(steam,team);
        return stage;
    }
    public void Leave(int slot)=>slots.Remove(slot);
    public void Reset()=>slots.Clear();
}
