using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text.Json;
using static IPixelDmd.RetroBatInstall;
using static IPixelDmd.RetroBatSettings;

namespace IPixelDmd;

/// Preview and commit use the same byte snapshots. The undo file is scoped
/// to this RetroBat tree, including only files actually changed by this wizard.
internal sealed class RetroBatPlan
{
    internal const string Backup="iPixelDMD.pinball-backup.json";
    private sealed record Saved(byte[]? Original,string[] Systems,int Port,bool LegacyOnly=false);
    private sealed record Edit(string Path,byte[]? Before,byte[]? After);
    private readonly Dictionary<string,Saved> _undo;
    private readonly List<Edit> _edits=[];
    private readonly List<string> _systems=[];
    private readonly RetroBatInstall _install;
    private readonly string _backup;
    private readonly int _port;
    private readonly byte[]? _previous;
    internal readonly List<string> Details=[];
    internal bool Restore {get;}
    internal int Count=>_edits.Count(e=>!Paths.Equals(e.Path,_backup));
    internal bool Available=>Restore?Count>0||_previous!=null:Ready>0;
    internal int Ready {get;private set;}
    internal string Root=>_install.Root;
    private string Rel(string file)=>Path.GetRelativePath(Root,file);

    internal RetroBatPlan(string root,int port,bool restore,string? freezyConfig=null)
    {
        _install=new(root);
        _port=port;
        Restore=restore;
        _backup=_install.Local(Backup);
        _previous=Read(_backup);
        _undo=_previous==null?new(Paths):new(JsonSerializer.Deserialize<Dictionary<string,Saved>>(_previous)
            ?? throw new InvalidDataException(Backup),Paths);
        if(restore)
        {
            foreach(var pair in _undo)Undo(pair.Key,pair.Value);
            if(_previous==null)Details.Add(T("No backup for this installation.","Aucune sauvegarde pour cette installation."));
            return;
        }

        Scan(Visual,()=>VisualPinball(freezyConfig));
        Scan(Future,FuturePinball);
        if(_systems.Count>0)Frontend();
        foreach(var (other,title) in new[]{("pinballfx","Pinball FX"),("pinballm","Pinball M"),("pinballfx2","Pinball FX2"),
            ("pinballfx3","Pinball FX3"),("zaccariapinball","Zaccaria Pinball")})
        {
            if(!HasFiles("emulators",other) && !HasFiles("roms",other))continue;
            Details.Add(title+"  ·  "+(other is "pinballfx2" or "pinballfx3"
                ? T("Run DmdExt mirror separately.","Lance DmdExt en mode miroir séparément.")
                : T("Check the game's own cabinet options.","Vérifie les options de borne dans le jeu.")));
        }
        if(_edits.Count>0)_edits.Add(new(_backup,_previous,JsonSerializer.SerializeToUtf8Bytes(_undo)));
    }

    private bool HasFiles(string parent,string folder)
    {
        try
        {
            string path=_install.Local(Path.Combine(Root,parent,folder));
            return Directory.Exists(path)&&Directory.EnumerateFiles(path).Any(f=>Path.GetExtension(f).ToLowerInvariant()
                is not (".txt" or ".xml" or ".md" or ".ini"));
        }
        catch(Exception e) when(e is IOException or UnauthorizedAccessException){return false;}
    }

    private static byte[]? Read(string path)=>File.Exists(path)?File.ReadAllBytes(path):null;

    private void Scan(string system,Action scan)
    {
        try{scan();}
        catch(Exception ex) when(ex is IOException or InvalidDataException or UnauthorizedAccessException)
        {
            Details.Add(system+"  ·  "+T("Skipped","Ignoré")+"  ·  "+ex.Message);
        }
    }

    private void VisualPinball(string? freezyConfig)
    {
        string folder=_install.Resolve(Visual);
        string? Find(params string[] names)=>names.Select(n=>Path.Combine(folder,n)).FirstOrDefault(File.Exists);
        string? exe=Find("VPinballX64.exe","VPinballX.exe");
        string? bgfx=Find("VPinballX_BGFX64.exe","VPinballX_BGFX.exe");
        bool modern=Find("winevbs64.dll")!=null;
        if(bgfx!=null && (modern||NewVpx(bgfx)||exe==null))exe=bgfx;
        if(exe==null){Missing("Visual Pinball X",Path.Combine(folder,"VPinballX*.exe"));return;}
        string ini=_install.Local(Path.Combine(folder,"VPinballX.ini"));
        string pin=Path.Combine(folder,"VPinMAME");
        bool plugin=Find(@"plugins\DMDUtil\DMDUtil.dll",@"plugins\DMDUtil\DMDUtil64.dll",@"plugins\DMDUtil.dll",
            @"plugins\DMDUtil\plugin.cfg",@"plugins\DMDUtil\plugin.ini")!=null;
        bool hasSection=File.Exists(ini) && File.ReadLines(ini).Any(l=>l.Trim().Equals("[Plugin.DMDUtil]",StringComparison.OrdinalIgnoreCase));
        if(modern||NewVpx(exe)||plugin||hasSection)
        {
            Configure("VPX 10.9+ · DMDUtil",ini,true,null);
            if(!plugin && !hasSection)Details.Add(T("Check that this VPX build includes DMDExt Stream.","Vérifie que cette version de VPX propose DMDExt Stream."));
            return;
        }
        string dll=Path.Combine(pin,Path.GetFileNameWithoutExtension(exe).EndsWith("64",StringComparison.OrdinalIgnoreCase)?"DmdDevice64.dll":"DmdDevice.dll");
        if(!File.Exists(dll)){Missing("VPinMAME · Freezy",dll);return;}
        string selected=string.IsNullOrWhiteSpace(freezyConfig)?Path.Combine(pin,"DmdDevice.ini"):freezyConfig.Trim('"');
        if(!Path.IsPathFullyQualified(selected)||!Path.GetFileName(selected).Equals("DmdDevice.ini",StringComparison.OrdinalIgnoreCase))
            throw new IOException("DMDDEVICE_CONFIG · "+selected);
        if(!string.IsNullOrWhiteSpace(freezyConfig)&&!File.Exists(selected)){Missing("DMDDEVICE_CONFIG",selected);return;}
        Configure("Visual Pinball X · Freezy",selected,false,Visual);
    }

    private static bool NewVpx(string exe)
    {
        var info=FileVersionInfo.GetVersionInfo(exe);
        return info.FileMajorPart>10 || info.FileMajorPart==10 && info.FileMinorPart>=9;
    }

    private void FuturePinball()
    {
        string dir=_install.Resolve(Future);
        if(!File.Exists(Path.Combine(dir,"Future Pinball.exe"))&&!File.Exists(Path.Combine(dir,"FuturePinball.exe")))
        {Missing("Future Pinball",Path.Combine(dir,"Future Pinball.exe"));return;}
        string ext=Path.Combine(dir,"dmdext.exe");
        if(!File.Exists(ext)){Missing("Future Pinball",ext);return;}
        Configure("Future Pinball · DmdExt",Path.Combine(dir,"DmdDevice.ini"),false,Future);
    }

    private void Missing(string name,string file)=>Details.Add(name+"  ·  "+T("Missing","Absent")+"  ·  "+Rel(file));

    private void Configure(string title,string file,bool vpx,string? system)
    {
        file=_install.Local(file);
        byte[]? before=Read(file);
        byte[] after=PinballIni.Render(vpx,before??[],_port);
        bool edit=Add(file,before,after,[]);
        Ready++;
        if(system!=null)_systems.Add(system);
        Details.Add(title+"  ·  "+(edit?before==null?T("Create","Créer"):T("Configure","Configurer"):T("Ready","Prêt"))+"\n"+Rel(file));
    }

    private void Frontend()
    {
        string home=_install.Resolve("home");
        string games=_install.Local(Path.Combine(home,Games)),legacy=_install.Local(Path.Combine(home,Legacy));
        if(!File.Exists(games)&&!File.Exists(legacy))
            throw new IOException(T("Launch RetroBat once, then close it to create the settings in ",
                "Lance RetroBat une fois puis ferme-le pour créer les réglages dans ")+home);
        foreach(string path in new[]{games,legacy})
        {
            if(!File.Exists(path))continue;
            byte[] before=File.ReadAllBytes(path);
            var xml=new RetroBatSettings(path,before);
            var keys=new List<string>();
            foreach(string system in _systems)
            {
                int overrides=xml.Overrides(system);
                if(overrides>0)Details.Add((system==Visual?"Visual Pinball":"Future Pinball")+"  ·  "+overrides+" "+
                    (overrides==1?T("table override kept","réglage de table conservé"):T("table overrides kept","réglages de tables conservés")));
                if(path==legacy&&File.Exists(games)&&!xml.Has(system))continue;
                if(xml.Set(system))keys.Add(system);
            }
            if(keys.Count!=0 && Add(path,before,xml.Bytes(),keys.ToArray()))
                Details.Add("RetroBat  ·  "+T("Enable external DMD","Activer le DMD externe")+"\n"+Rel(path));
        }
    }

    private bool Add(string path,byte[]? before,byte[] after,string[] systems)
    {
        if(before!=null && before.AsSpan().SequenceEqual(after))return false;
        if(_edits.Any(e=>Paths.Equals(e.Path,path)))return true;
        string rel=Rel(path);
        if(_undo.TryGetValue(rel,out var saved))
        {
            systems=systems.Union(saved.Systems).ToArray();
            _undo[rel]=new(saved.Original,systems,_port,saved.LegacyOnly);
        }
        else _undo[rel]=new(before,systems,_port,Paths.Equals(Path.GetFileName(path),Legacy) &&
            !File.Exists(Path.Combine(Path.GetDirectoryName(path)!,Games)));
        _edits.Add(new(path,before,after));
        return true;
    }

    private void Undo(string rel,Saved saved)
    {
        string file=_install.Local(rel);
        if(Path.IsPathRooted(rel)||!Paths.Equals(rel,Rel(file))||saved==null||saved.Systems==null)
            throw new InvalidDataException(Backup);
        string name=Path.GetFileName(file);
        byte[]? current=Read(file);
        if(current==null && saved.Original==null)return;
        if(current==null)throw new FileNotFoundException(file);
        byte[]? result;
        if(Paths.Equals(name,Games)||Paths.Equals(name,Legacy))
        {
            var original=new RetroBatSettings(file,saved.Original??throw new InvalidDataException(Backup));
            var now=new RetroBatSettings(file,current);
            // Newer RetroBat can migrate the two defaults out of es_settings.cfg on first launch.
            if(saved.LegacyOnly && Paths.Equals(name,Legacy))
            {
                string games=_install.Local(Path.Combine(Path.GetDirectoryName(file)!,Games));
                if(!_undo.ContainsKey(Rel(games)) && Read(games) is byte[] updated)
                {
                    var migrated=new RetroBatSettings(games,updated);
                    foreach(string system in saved.Systems)
                        if(!now.Has(system))migrated.Set(system,original);
                    byte[] output=migrated.Bytes();
                    if(!updated.AsSpan().SequenceEqual(output))_edits.Add(new(games,updated,output));
                }
            }
            foreach(string system in saved.Systems)now.Set(system,original);
            foreach(string system in saved.Systems)original.Set(system);
            result=original.Bytes().AsSpan().SequenceEqual(current)?saved.Original:now.Bytes();
        }
        else if(Paths.Equals(name,"DmdDevice.ini")||Paths.Equals(name,"VPinballX.ini"))
        {
            bool vpx=Paths.Equals(name,"VPinballX.ini");
            byte[] initial=saved.Original??[];
            byte[] configured=PinballIni.Render(vpx,initial,saved.Port);
            // Refuse to redirect an output switched to another server since setup.
            PinballIni.Render(vpx,current,saved.Port);
            result=configured.AsSpan().SequenceEqual(current)?saved.Original:PinballIni.Render(vpx,current,saved.Port,initial);
        }
        else throw new InvalidDataException(Backup);
        if(result==null || !result.AsSpan().SequenceEqual(current))_edits.Add(new(file,current,result));
        Details.Add(T("Restore","Restaurer")+"  ·  "+rel);
    }

    private static void Replace(string path,byte[]? expected,byte[]? next)
    {
        byte[]? current=Read(path);
        if((current==null)!=(expected==null) || current!=null && !current.AsSpan().SequenceEqual(expected))
            throw new IOException(T("File changed. Rescan · ","Fichier modifié. Relance la détection · ")+path);
        if(next==null){File.Delete(path);return;}
        string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        try
        {
            File.WriteAllBytes(temp,next);
            if(expected==null)File.Move(temp,path);
            else File.Replace(temp,path,null);
        }
        finally{if(File.Exists(temp))File.Delete(temp);}
    }

    internal void Commit()
    {
        if(!Available)throw new InvalidOperationException(T("No compatible configuration.","Aucune configuration compatible."));
        if(_edits.Count!=0)_install.CheckClosed();
        var pending=_edits.ToList();
        if(Restore)pending.Add(new(_backup,_previous,null));
        else pending.Reverse(); // Commit the recovery data first.
        var done=new Stack<Edit>();
        try
        {
            foreach(var edit in pending)
            {
                Replace(_install.Local(edit.Path),edit.Before,edit.After);
                done.Push(edit);
            }
        }
        catch(Exception first)
        {
            var errors=new List<Exception>{first};
            foreach(var edit in done)
            {
                if(errors.Count>1 && Paths.Equals(edit.Path,_backup))continue;
                try{Replace(_install.Local(edit.Path),edit.After,edit.Before);}
                catch(Exception e){errors.Add(e);}
            }
            if(errors.Count>1)throw new AggregateException(errors);
            throw;
        }
    }
}
