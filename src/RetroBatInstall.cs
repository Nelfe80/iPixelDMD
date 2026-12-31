using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Security;
using Microsoft.Win32;

namespace IPixelDmd;

/// Resolve the active RetroBat installation, not the template folders in system.
internal sealed class RetroBatInstall
{
    internal static readonly StringComparer Paths=StringComparer.OrdinalIgnoreCase;
    internal static string T(string en,string fr)=>Lang.French?fr:en;
    internal string Root {get;}
    private readonly Dictionary<string,string> _paths=new(Paths);
    private string Launcher=>Path.Combine(Root,"emulationstation");

    internal static bool IsRoot(string folder)=>File.Exists(Path.Combine(folder,"retrobat.exe")) &&
        (Directory.Exists(Path.Combine(folder,"emulationstation")) || Directory.Exists(Path.Combine(folder,"emulators")));

    internal static string[] Candidates(IEnumerable<string?> hints)
    {
        var roots=new List<string>();
        foreach(string? hint in hints)
        {
            if(string.IsNullOrWhiteSpace(hint))continue;
            try
            {
                string folder=Path.TrimEndingDirectorySeparator(Path.GetFullPath(hint.Trim().Trim('"')));
                if(Path.GetFileName(folder).Equals("retrobat.exe",StringComparison.OrdinalIgnoreCase))folder=Path.GetDirectoryName(folder)!;
                if(!folder.StartsWith(@"\\") && IsRoot(folder) && !roots.Contains(folder,Paths))roots.Add(folder);
            }
            catch(Exception e) when(e is IOException or ArgumentException or UnauthorizedAccessException or NotSupportedException){}
        }
        return roots.ToArray();
    }

    internal static string[] Detect()
    {
        var hints=new List<string?>();
        try
        {
            using var key=Registry.CurrentUser.OpenSubKey(@"SOFTWARE\RetroBat");
            hints.Add(key?.GetValue("LatestKnownInstallPath") as string);
        }
        catch(Exception e) when(e is SecurityException or IOException or UnauthorizedAccessException){}
        hints.Add(Environment.GetEnvironmentVariable("RETROBAT_HOME"));
        foreach(string dir in new[]{AppContext.BaseDirectory,Environment.CurrentDirectory})
            for(DirectoryInfo? here=new(dir);here!=null;here=here.Parent)hints.Add(here.FullName);
        foreach(var location in new[]{Environment.SpecialFolder.DesktopDirectory,Environment.SpecialFolder.MyDocuments,
            Environment.SpecialFolder.LocalApplicationData,Environment.SpecialFolder.UserProfile,
            Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.ProgramFilesX86})
        {
            string folder=Environment.GetFolderPath(location);
            if(!string.IsNullOrEmpty(folder))hints.Add(Path.Combine(folder,"RetroBat"));
        }
        foreach(var drive in DriveInfo.GetDrives())
        {
            try
            {
                if(drive.DriveType is not (DriveType.Fixed or DriveType.Removable) || !drive.IsReady)continue;
                foreach(string parent in new[]{"","Games","Jeux","Emulators","Emulateurs"})
                    hints.Add(Path.Combine(drive.Name,parent,"RetroBat"));
                hints.AddRange(Directory.EnumerateDirectories(drive.Name,"RetroBat*",SearchOption.TopDirectoryOnly).Take(32));
            }
            catch(Exception e) when(e is IOException or UnauthorizedAccessException){}
        }
        return Candidates(hints);
    }

    internal RetroBatInstall(string folder)
    {
        Root=Path.TrimEndingDirectorySeparator(Path.GetFullPath(folder));
        if(!IsRoot(Root))throw new DirectoryNotFoundException(T("Choose the folder containing RetroBat.exe.","Choisis le dossier contenant RetroBat.exe.")+"  "+Root);
        string file=Local(Path.Combine(Launcher,"emulatorLauncher.cfg"));
        if(!File.Exists(file))return;
        foreach(string line in File.ReadLines(file))
        {
            string item=line.Trim();
            if(item.StartsWith('#')||item.StartsWith(';')||item.IndexOf('=')<=0)continue;
            string[] parts=item.Split('=',2);
            _paths[parts[0].Trim()]=parts[1].Trim().Trim('"');
        }
    }

    internal string Local(string path)
    {
        string full=Path.GetFullPath(path,Root);
        string relative=Path.GetRelativePath(Root,full);
        if(relative=="." || relative.StartsWith(".."+Path.DirectorySeparatorChar) || relative==".." ||
           Path.IsPathRooted(relative)||relative.Contains(':')||full.StartsWith(@"\\"))
            throw new IOException(T("Outside RetroBat. Use manual setup for ","Hors de RetroBat. Utilise la configuration manuelle pour ")+full);
        string part=Root;
        foreach(string name in relative.Split(Path.DirectorySeparatorChar))
        {
            if(name.EndsWith(' ')||name.EndsWith('.'))throw new IOException(name);
            part=Path.Combine(part,name);
            try
            {
                if((File.GetAttributes(part)&FileAttributes.ReparsePoint)!=0)
                    throw new IOException(T("Linked path. Use manual setup for ","Chemin lié. Utilise la configuration manuelle pour ")+part);
            }
            catch(FileNotFoundException){}
            catch(DirectoryNotFoundException){}
        }
        return full;
    }

    // Same priority as emulatorLauncher.cfg and ConfigFile.GetFullPath.
    internal string Resolve(string system)
    {
        string? value=_paths.GetValueOrDefault(system);
        if(string.IsNullOrWhiteSpace(value))value=system=="home"?".emulationstation":system;
        if(Path.IsPathRooted(value))return Local(value);
        var bases=new[]{Launcher,Path.Combine(Root,"emulators"),Path.Combine(Root,"system","emulators"),Path.Combine(Root,"system")};
        foreach(string parent in bases)
        {
            string path=Local(Path.Combine(parent,value));
            if(Directory.Exists(path))return path;
        }
        return Local(Path.Combine(system=="home"?Launcher:Path.Combine(Root,"emulators"),value));
    }

    internal void CheckClosed()
    {
        foreach(string name in new[]{"retrobat","emulationstation","emulatorLauncher","VPinballX","VPinballX64",
            "VPinballX_BGFX","VPinballX_BGFX64","Future Pinball","FuturePinball","FPLoader","dmdext"})
        foreach(var process in Process.GetProcessesByName(name))
        using(process)
        {
            try
            {
                string? path=process.MainModule?.FileName;
                if(path!=null && !path.StartsWith(Root+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))continue;
            }
            catch(InvalidOperationException){continue;}
            catch(System.ComponentModel.Win32Exception){}
            throw new IOException(T("Close RetroBat and the table before applying changes.","Ferme RetroBat et la table avant d’appliquer les réglages.")+"  "+name);
        }
    }
}
