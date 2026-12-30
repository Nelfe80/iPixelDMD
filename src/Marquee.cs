using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;

namespace IPixelDmd;

/// Only edit the DMD section. Never touch the existing tools/dmd or ZeDMD configuration files.
internal static class Marquee
{
    internal static void Setup(string? file,bool restore)
    {
        bool prompt=file==null;
        if(prompt)
        {
            using var dialog=new OpenFileDialog{Title=Lang.T("Close Marquee Manager, then select its config.ini"),Filter="Marquee Manager|config.ini"};
            if(dialog.ShowDialog()!=DialogResult.OK)return;
            file=dialog.FileName;
        }
        try
        {
            string path=Path.GetFullPath(file!);
            if(!Path.GetFileName(path).Equals("config.ini",StringComparison.OrdinalIgnoreCase) || !File.Exists(path))
                throw new IOException(Lang.T("Select the Marquee Manager config.ini file."));
            string engine=Path.Combine(AppContext.BaseDirectory,"iPixelDMD.exe");
            if(prompt && MessageBox.Show((restore?Lang.T("Restore the saved DMD section?"):Lang.T("Route the DMD section to iPixelDMD? A backup will be created."))+
                "\n\n"+path+Lang.T("\n\nClose Marquee Manager before continuing."),"iPixelDMD",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;
            Change(path,engine,restore);
            string result=restore?Lang.T("DMD section restored."):Lang.T("iPixelDMD configured. Restart Marquee Manager.");
            if(prompt)MessageBox.Show(result,"iPixelDMD");
            Console.WriteLine(result);
        }
        catch(Exception ex){if(prompt)MessageBox.Show(ex.Message,"iPixelDMD");throw;}
    }

    private static readonly Regex Section=new(@"(?im)^[ \t]*\[DMD\][^\n]*(?:\n(?![ \t]*\[)[^\n]*)*");
    internal static void Change(string path,string engine,bool restore)
    {
        string backup=path+".before-ipixel";
        byte[] source=File.ReadAllBytes(path);
        bool bom=source.AsSpan().StartsWith(Encoding.UTF8.Preamble);
        string text=new UTF8Encoding(false,true).GetString(source,bom?3:0,source.Length-(bom?3:0));
        var match=Section.Match(text);
        if(!match.Success || Section.Matches(text).Count!=1)throw new InvalidDataException(Lang.T("Expected exactly one [DMD] section. No changes were made."));
        string nl=text.Contains("\r\n")?"\r\n":"\n";
        string replacement;
        if(restore)
        {
            var original=Section.Match(File.ReadAllText(backup));
            if(!original.Success)throw new InvalidDataException(Lang.T("Incompatible backup."));
            replacement=original.Value;
        }
        else
        {
            bool local=Path.GetDirectoryName(path)!.Equals(Path.GetDirectoryName(engine),StringComparison.OrdinalIgnoreCase);
            if(local)throw new IOException(Lang.T("Keep the engine in a separate folder from the plugin."));
            if(!File.Exists(Path.Combine(Path.GetDirectoryName(engine)!,"DmdDevice64.dll")))throw new FileNotFoundException(Lang.T("Missing DmdDevice64.dll next to the engine."));
            var kv=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase)
            {
                [Lang.T("Enabled")]="true",["Model"]="ipixel",["Width"]="128",["Height"]="32",["OptimizeZeDmd"]="false",["ExePath"]=engine
            };
            var lines=match.Value.TrimEnd('\r','\n').Split('\n').Select(l=>l.TrimEnd('\r')).ToList();
            var updated=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for(int i=1;i<lines.Count;i++)
            {
                string key=lines[i].Split('=',2)[0].Trim();
                if(!kv.TryGetValue(key,out string? value))continue;
                lines[i]=key+"="+value;updated.Add(key);
            }
            foreach(var pair in kv)if(!updated.Contains(pair.Key))lines.Add(pair.Key+"="+pair.Value);
            replacement=string.Join(nl,lines)+nl.TrimEnd('\n');
            if(!File.Exists(backup)) File.Copy(path,backup,false);
            else if(!Regex.IsMatch(match.Value,@"(?im)^\s*Model\s*=\s*ipixel\s*$"))
                File.Copy(path,backup+"-"+DateTime.Now.ToString("yyyyMMdd-HHmmss"),false);
        }
        string output=text[..match.Index]+replacement+text[(match.Index+match.Length)..];
        string tmp=path+".ipixel-"+Guid.NewGuid().ToString("N");
        File.WriteAllText(tmp,output,new UTF8Encoding(bom));
        File.Replace(tmp,path,null);
    }
}
