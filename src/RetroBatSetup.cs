using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using static IPixelDmd.RetroBatInstall;

namespace IPixelDmd;

internal static class RetroBatSetup
{
    internal static RetroBatPlan Preview(string root,int port,bool restore=false)=>
        new(root,port,restore,Environment.GetEnvironmentVariable("DMDDEVICE_CONFIG"));

    internal static async Task<string> ApplyAsync(RetroBatPlan plan,int port)
    {
        if(!plan.Available)throw new InvalidOperationException(T("No compatible configuration.","Aucune configuration compatible."));
        if(plan.Restore)
        {
            plan.Commit();
            return T("RetroBat settings restored. The receiver is unchanged.","Réglages RetroBat restaurés. Le récepteur reste inchangé.");
        }

        // Test the local listener before pointing any emulator at it.
        if(plan.Count>0)new RetroBatInstall(plan.Root).CheckClosed();
        var start=await Control.AskAsync(new("pinball",Value:port,Label:"start"));
        if(start.PinballPort!=port)throw new IOException(T("Restart the updated engine.","Redémarre le moteur mis à jour."));
        plan.Commit();
        await Control.AskAsync(new("pinball",Value:port,Label:"enable"));
        return T("Ready. Start a table with a DMD.","Prêt. Lance une table avec un DMD.")+"  "+PinballReceiver.Url(port);
    }

    internal static async Task RunAsync(string[] args,string? root,string? portOption,CancellationToken ct)
    {
        bool detect=args.Contains("--detect"),apply=args.Contains("--apply"),restore=args.Contains("--restore");
        if(new[]{detect,apply,restore}.Count(x=>x)>1 || args.Intersect(new[]{"--setup","--config","--enable","--disable","--test","--replace"}).Any())
            throw new ArgumentException(T("Choose a single RetroBat action.","Choisis une seule opération RetroBat."));
        int port=portOption==null?PinballSetup.PreferredPort():PinballSetup.Port(portOption);
        if(port==0)port=PinballReceiver.DefaultPort;
        string[] roots=root==null?Detect():Candidates([root]);
        if(!detect&&!apply&&!restore)
        {
            var window=new RetroBatWindow(roots,port);
            int capture=Array.IndexOf(args,"--preview");
            if(capture>=0 && capture+1<args.Length)window.Snapshot(args[capture+1]);
            else window.ShowDialog();
            return;
        }
        if(roots.Length==0)throw new DirectoryNotFoundException(T(
            "RetroBat not found. Use --root with the folder containing RetroBat.exe.",
            "RetroBat introuvable. Utilise --root avec le dossier contenant RetroBat.exe."));
        if(!detect&&roots.Length>1)throw new ArgumentException(T(
            "Multiple installations. Select one with --root.","Plusieurs installations. Précise le dossier avec --root."));
        foreach(string path in roots)
        {
            ct.ThrowIfCancellationRequested();
            Console.WriteLine(path);
            var plan=Preview(path,port,restore);
            foreach(string item in plan.Details)Console.WriteLine(item);
            Console.WriteLine($"{plan.Count} "+T("file(s) to change","fichier(s) à modifier"));
            if(!detect)Console.WriteLine(await ApplyAsync(plan,port));
        }
    }
}
