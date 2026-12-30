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
            using var dialog=new OpenFileDialog{Title="Sélectionne le config.ini de Marquee Manager (application fermée)",Filter="Marquee Manager|config.ini"};
            if(dialog.ShowDialog()!=DialogResult.OK)return;
            file=dialog.FileName;
        }
        try
        {
            string path=Path.GetFullPath(file!);
            if(!Path.GetFileName(path).Equals("config.ini",StringComparison.OrdinalIgnoreCase) || !File.Exists(path))
                throw new IOException("Sélectionne le fichier config.ini de Marquee Manager.");
            string engine=Path.Combine(AppContext.BaseDirectory,"iPixelDMD.exe");
            if(prompt && MessageBox.Show((restore?"Restaurer la section DMD sauvegardée ?":"Rediriger la section DMD vers iPixelDMD ? Une sauvegarde sera créée.")+
                "\n\n"+path+"\n\nFerme Marquee Manager avant de continuer.","iPixelDMD",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;
            Change(path,engine,restore);
            string result=restore?"Section DMD restaurée.":"iPixelDMD configuré. Relance Marquee Manager.";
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
        if(!match.Success || Section.Matches(text).Count!=1)throw new InvalidDataException("Section [DMD] unique requise. Configuration inchangée.");
        string nl=text.Contains("\r\n")?"\r\n":"\n";
        string replacement;
        if(restore)
        {
            var original=Section.Match(File.ReadAllText(backup));
            if(!original.Success)throw new InvalidDataException("Sauvegarde incompatible.");
            replacement=original.Value;
        }
        else
        {
            bool local=Path.GetDirectoryName(path)!.Equals(Path.GetDirectoryName(engine),StringComparison.OrdinalIgnoreCase);
            if(local)throw new IOException("Le moteur doit être dans un dossier distinct du dossier du plugin.");
            if(!File.Exists(Path.Combine(Path.GetDirectoryName(engine)!,"DmdDevice64.dll")))throw new FileNotFoundException("DmdDevice64.dll absente près du moteur.");
            var kv=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase)
            {
                ["Enabled"]="true",["Model"]="ipixel",["Width"]="128",["Height"]="32",["OptimizeZeDmd"]="false",["ExePath"]=engine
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
