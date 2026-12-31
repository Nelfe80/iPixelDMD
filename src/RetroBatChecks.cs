using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Xml.Linq;
using static IPixelDmd.RetroBatSettings;

namespace IPixelDmd;

internal static class RetroBatChecks
{
    internal static void Run(Action<bool,string> check)
    {
        const int port=18999;
        var temp=Directory.CreateTempSubdirectory("iPixel-RetroBat-");
        string root=temp.FullName;
        string PathOf(string name)=>Path.Combine(root,name);
        string Put(string name,string contents="")
        {
            string path=PathOf(name);
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            File.WriteAllText(path,contents,new UTF8Encoding(false));
            return path;
        }
        RetroBatPlan Plan(bool undo=false)=>new(root,port,undo);
        string backup=PathOf(RetroBatPlan.Backup);
        try
        {
            string launcher=Put("RetroBat.exe");
            string cfg=Put(@"emulationstation\emulatorLauncher.cfg","home=.\\.emulationstation\n");
            string settings=Put(@"emulationstation\.emulationstation\es_settings.cfg","<config><!-- Key --><string name=\"language\" value=\"fr\"/></config>");
            string oldSettings=File.ReadAllText(settings);
            Put(@"emulators\vpinball\VPinballX64.exe");
            string vpm=Put(@"emulators\vpinball\VPinMAME\DmdDevice.ini","[virtualdmd]\nenabled=true\n");
            string vpmInitial=File.ReadAllText(vpm);
            Put(@"emulators\fpinball\Future Pinball.exe");
            string future=PathOf(@"emulators\fpinball\DmdDevice.ini");
            check(RetroBatInstall.Candidates([null,root,launcher,PathOf("missing"),root+"\\"]).SequenceEqual([root]) &&
                !Plan().Available && !File.Exists(backup),"RetroBat · deduplication, missing drivers, read-only scan");
            Put(@"emulators\vpinball\VPinMAME\DmdDevice64.dll");
            Put(@"emulators\fpinball\dmdext.exe");
            var first=Plan();
            check(first.Ready==2 && first.Count==3 && !File.Exists(future) && File.ReadAllText(settings)==oldSettings,
                "RetroBat · preview two simulators");
            first.Commit();
            var legacy=XDocument.Load(settings);
            bool Option(string key)=>legacy.Descendants().Any(n=>(string?)n.Attribute("name")==key&&(string?)n.Attribute("value")=="1");
            check(Option("vpinball.vpmame_dmd")&&Option("fpinball.fpinball_dmdext")&&
                new[]{future,vpm}.All(path=>File.ReadAllText(path).Contains(PinballReceiver.Url(port)))&&File.Exists(backup),
                "RetroBat · both external DMD options, new INI");
            var repeat=Plan();
            repeat.Commit();
            check(repeat.Count==0,"RetroBat · idempotent");
            File.AppendAllText(vpm,"\n[Extra]\nKeep=yes\n");
            Plan(true).Commit();
            check(!File.Exists(backup)&&!File.Exists(future)&&File.ReadAllText(settings)==oldSettings&&
                File.ReadAllText(vpm).Contains("Keep=yes")&&!File.ReadAllText(vpm).Contains("networkstream"),
                "RetroBat · selective undo, remove generated INI");

            Plan().Commit();
            File.WriteAllText(settings,oldSettings);
            string modern=Put(@"emulationstation\.emulationstation\es_gamesettings.cfg",
                "<systemSettings><system name=\"vpinball\"><setting name=\"vpmame_dmd\" value=\"1\"/>"+
                "<setting name=\"other\" value=\"1\"/></system></systemSettings>");
            Plan(true).Commit();
            check(!File.ReadAllText(modern).Contains("vpmame_dmd") && File.ReadAllText(modern).Contains("other"),
                "RetroBat · restore after EmulationStation migration");

            File.WriteAllText(modern,
                "<systemSettings><system name=\"fpinball\"><game name=\"A\"><setting name=\"fpinball_dmdext\" value=\"0\"/></game>"+
                "<setting name=\"fpinball_dmdext\" game=\"B\" value=\"0\"/></system></systemSettings>");
            string initial=File.ReadAllText(modern);
            File.WriteAllText(settings,"<config><string name=\"fpinball.fpinball_dmdext\" value=\"0\"/></config>");
            Put(@"system\emulators\VP test\winevbs64.dll");
            Put(@"system\emulators\VP test\VPinballX_BGFX64.exe");
            File.AppendAllText(cfg,"vpinball=\"VP test\"\n");
            string plugin=PathOf(@"system\emulators\VP test\VPinballX.ini");
            Plan().Commit();
            check(File.ReadAllText(plugin).Contains("DMDExtStream = 1") && !File.ReadAllText(vpm).Contains("networkstream") &&
                XDocument.Load(modern).Descendants("setting").Count(n=>(string?)n.Attribute("value")=="0")==2 &&
                File.ReadAllText(settings).Contains("value=\"1\""),"RetroBat · VPX 10.9, custom paths, legacy override and per-table settings");
            Plan(true).Commit();
            check(File.ReadAllText(modern)==initial&&!File.Exists(plugin),"RetroBat · restore both XML layouts");

            string conflict="[networkstream]\nenabled=true\nurl=ws://localhost:3333/dmd\n";
            File.WriteAllText(future,conflict);
            var partial=Plan();
            partial.Commit();
            check(partial.Ready==1 && File.ReadAllText(future)==conflict && File.ReadAllText(modern)==initial,
                "RetroBat · skip an existing stream and its frontend option");
            Plan(true).Commit();
            File.Delete(future);
            var stale=Plan();
            File.WriteAllText(plugin,"[Other]\nKeep=yes");
            try{stale.Commit();throw new Exception("Stale plan accepted");}
            catch(IOException){}
            check(!File.Exists(backup)&&!File.Exists(future)&&File.ReadAllText(modern)==initial&&File.ReadAllText(plugin).EndsWith("Keep=yes"),
                "RetroBat · concurrent edit rolls back previous files");

            File.WriteAllText(cfg,"vpinball=..\\..\\outside\nfpinball=..\\..\\outside");
            check(!Plan().Available,"RetroBat · refuse paths outside selected installation");
            File.WriteAllText(cfg,"");
            File.WriteAllText(settings,"<config><string>");
            try{Plan();throw new Exception("Malformed settings accepted");}
            catch(System.Xml.XmlException){}
            check(!File.Exists(backup)&&!File.Exists(future)&&File.ReadAllText(vpm).StartsWith(vpmInitial),"RetroBat · malformed XML writes nothing");
        }
        finally
        {
            if(temp.Parent!=null && Path.TrimEndingDirectorySeparator(temp.Parent.FullName)==Path.TrimEndingDirectorySeparator(Path.GetTempPath())
                && temp.Name.StartsWith("iPixel-RetroBat-",StringComparison.Ordinal))temp.Delete(true);
        }
    }
}
