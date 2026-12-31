using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace IPixelDmd;

/// Only the stream keys belong to this setup. Keep other displays, game
/// overrides, comments and subsequent edits in the user's INI intact.
internal static class PinballIni
{
    internal const string BackupSuffix=".before-ipixel-pinball";
    private static readonly StringComparer Keys=StringComparer.OrdinalIgnoreCase;
    private static string T(string en,string fr)=>Lang.French?fr:en;

    private sealed class Document
    {
        internal readonly List<string> Lines;
        internal readonly int Section,End;
        internal readonly Dictionary<string,int> Entries=new(Keys);
        internal readonly string Newline;
        private readonly byte[] _bom;
        private readonly Encoding _encoding;

        internal Document(byte[] bytes,string section,IEnumerable<string> keys)
        {
            // All keys and values we add are ASCII. Latin1 is byte-preserving
            // for legacy code pages and for UTF-8 without a signature.
            _encoding=new Encoding[]{Encoding.UTF8,Encoding.Unicode,Encoding.BigEndianUnicode}
                .FirstOrDefault(e=>bytes.AsSpan().StartsWith(e.Preamble))??Encoding.Latin1;
            _bom=_encoding.GetPreamble();
            string text=_encoding.GetString(bytes,_bom.Length,bytes.Length-_bom.Length);
            if(text.Contains('\0'))throw new InvalidDataException(T("Unsupported INI encoding.","Encodage INI non pris en charge."));
            Newline=text.Contains("\r\n")?"\r\n":"\n";
            Lines=Regex.Split(text,@"(?<=\n)").Where(l=>l.Length>0).ToList();
            Section=-1;End=Lines.Count;
            bool inside=false;
            for(int i=0;i<Lines.Count;i++)
            {
                string line=Lines[i].Trim();
                if(line.StartsWith('['))
                {
                    if(inside)End=i;
                    int close=line.IndexOf(']');
                    inside=close>0&&Keys.Equals(line[1..close].Trim(),section);
                    if(!inside)continue;
                    if(Section!=-1)throw Duplicate(section);
                    Section=i;
                    continue;
                }
                if(!inside || line.IndexOf('=')<=0)continue;
                string key=line[..line.IndexOf('=')].Trim();
                if(keys.Contains(key,Keys)&&!Entries.TryAdd(key,i))throw Duplicate(key);
            }
        }
        private static InvalidDataException Duplicate(string name)=>new(
            T("Duplicate INI section or key · ","Section ou clé INI en double · ")+name);

        internal string? Value(string key)
        {
            if(!Entries.TryGetValue(key,out int i))return null;
            return Lines[i].Split('=',2)[1].Split(';','#')[0].Trim();
        }

        internal byte[] Edit(string section,Dictionary<string,string> settings,Document? original)
        {
            var add=new List<string>();
            if(Section<0&&(original==null||original.Section>=0))add.Add("["+section+"]");
            foreach(var (key,value) in settings)
            {
                string? line=key+" = "+value;
                if(original!=null)line=original.Entries.TryGetValue(key,out int n)?original.Lines[n].TrimEnd('\r','\n'):null;
                if(!Entries.TryGetValue(key,out int index))
                {
                    if(line!=null)add.Add(line);
                    continue;
                }
                string old=Lines[index].TrimEnd('\r','\n');
                if(original==null)
                {
                    int eq=old.IndexOf('='),comment=old.IndexOfAny([';','#'],eq+1);
                    string rest=comment<0?"":old[comment..];
                    line=old[..(eq+1)]+" "+value+(rest.Length==0?"":" "+rest);
                }
                Lines[index]=line==null?"":line+Lines[index][old.Length..];
            }
            if(original?.Section<0 && Section>=0 && Lines.Skip(Section+1).Take(End-Section-1).All(string.IsNullOrWhiteSpace))
                Lines[Section]="";
            if(add.Count>0)
            {
                string prefix=End>0&&!Lines[End-1].EndsWith('\n')?Newline:"";
                Lines.Insert(End,prefix+string.Join(Newline,add)+Newline);
            }
            string text=string.Concat(Lines);
            if(original!=null && text==string.Concat(original.Lines)+Newline)text=text[..^Newline.Length];
            return [.._bom,.._encoding.GetBytes(text)];
        }
    }

    internal static void Change(string path,int port,bool restore,bool replace=false)
    {
        path=Path.GetFullPath(path);
        string file=Path.GetFileName(path);
        bool vpx=Keys.Equals(file,"VPinballX.ini");
        if(!File.Exists(path)||(!vpx&&!Keys.Equals(file,"DmdDevice.ini")))
            throw new IOException(T("Choose an existing DmdDevice.ini or VPinballX.ini.","Choisis un fichier DmdDevice.ini ou VPinballX.ini existant."));
        if(Keys.Equals(Path.GetDirectoryName(path),Path.TrimEndingDirectorySeparator(AppContext.BaseDirectory)))
            throw new IOException(T("Choose the simulator's INI file.","Choisis le fichier INI du simulateur."));
        string backup=path+BackupSuffix;
        if(restore && !File.Exists(backup))throw new IOException(T("Missing backup · ","Sauvegarde introuvable · ")+backup);
        byte[] source=File.ReadAllBytes(path);
        byte[] result=Render(vpx,source,port,restore?File.ReadAllBytes(backup):null,replace);
        if(source.AsSpan().SequenceEqual(result))return;
        if(!restore && !File.Exists(backup))File.Copy(path,backup,false);
        string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        try
        {
            File.WriteAllBytes(temp,result);
            if(!File.ReadAllBytes(path).AsSpan().SequenceEqual(source))
                throw new IOException(T("The INI changed. Try again.","Le fichier INI a changé. Réessaie."));
            File.Replace(temp,path,null);
        }
        finally{if(File.Exists(temp))File.Delete(temp);}
    }

    // The automatic setup builds the whole plan before changing any file.
    internal static byte[] Render(bool vpx,byte[] source,int port,byte[]? saved=null,bool replace=false)
    {
        string section=vpx?"Plugin.DMDUtil":"networkstream";
        string url=PinballReceiver.Url(port);
        var settings=vpx?new Dictionary<string,string>(Keys){
            ["Enable"]="1",["FindDisplays"]="1",["DMDExtStream"]="1",["DMDExtStreamUrl"]=url,
            ["DMDExtStreamRetry"]="1",["DMDExtStreamRetryInterval"]="3"
        }:new Dictionary<string,string>(Keys){
            ["enabled"]="true",["url"]=url,["retry"]="true",["retry-interval"]="3"
        };
        var current=new Document(source,section,settings.Keys);
        Document? original=null;
        if(saved!=null)
        {
            original=new Document(saved,section,settings.Keys);
        }
        else
        {
            string? existing=current.Value(vpx?"DMDExtStreamUrl":"url");
            string? active=current.Value(vpx?"DMDExtStream":"enabled")?.ToLowerInvariant();
            if(!replace && (active is "true" or "1" or "yes" or "on") && !Keys.Equals(existing,url))
                throw new IOException(T("Another DMD stream is enabled. Check its URL before using --replace.",
                    "Un autre flux DMD est actif. Vérifie son URL avant d’utiliser --replace."));
        }
        return current.Edit(section,settings,original);
    }
}
