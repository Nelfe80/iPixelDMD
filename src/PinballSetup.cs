using System;
using System.IO;
using System.Linq;
using System.Net.WebSockets;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace IPixelDmd;

internal static class PinballSetup
{
    private static string T(string en,string fr)=>Lang.French?fr:en;
    private static string Preference=>Path.Combine(Path.GetDirectoryName(Control.SettingsFile)!,"pinball.port");

    internal static int Port(string? value)
    {
        if(value==null)return PinballReceiver.DefaultPort;
        if(!int.TryParse(value,out int n)||n is <1024 or >65535)
            throw new ArgumentException(T("Choose a port from 1024 to 65535.","Choisis un port entre 1024 et 65535."));
        return n;
    }

    internal static int PreferredPort()=>File.Exists(Preference)?Port(File.ReadAllText(Preference)):0;
    internal static void Remember(int port)
    {
        if(port==0){if(File.Exists(Preference))File.Delete(Preference);return;}
        Directory.CreateDirectory(Path.GetDirectoryName(Preference)!);
        File.WriteAllText(Preference,port.ToString());
    }

    internal static void PrintStatus(Reply reply)
    {
        if(reply.PinballError!=null)Console.WriteLine("Pinball · "+reply.PinballError);
        if(reply.PinballPort!=0)
            Console.WriteLine(PinballReceiver.Describe(reply.PinballPort,reply.PinballClients,reply.PinballFrames));
    }

    internal static async Task RunAsync(string[] args,string? file,string? portOption,CancellationToken ct)
    {
        const string title="iPixelDMD · Pinball";
        bool restore=args.Contains("--restore"),prompt=args.Contains("--setup")||restore&&file==null;
        bool enable=args.Contains("--enable")||prompt&&!restore,disable=args.Contains("--disable"),test=args.Contains("--test");
        bool show=prompt||args.Contains("--dialog");
        int port=Port(portOption);
        if(disable&&(file!=null||enable||test||restore)||restore&&(enable||test))
            throw new ArgumentException(T("Choose a single setup action.","Choisis une seule opération de configuration."));
        try
        {
            if(prompt && file==null)
            {
                using var dialog=new OpenFileDialog{
                    Title=T("Close the simulator, then select its INI file","Ferme le simulateur puis sélectionne son fichier INI"),
                    Filter="Freezy / VPX|DmdDevice.ini;VPinballX.ini"
                };
                if(dialog.ShowDialog()!=DialogResult.OK)return;
                file=dialog.FileName;
                string question=restore?
                    T("Restore the original streaming settings?","Restaurer les réglages de diffusion d’origine ?"):
                    T("Back up this INI and enable pinball input each time the engine starts?",
                      "Sauvegarder ce fichier INI et activer l’entrée flipper à chaque démarrage du moteur ?");
                if(MessageBox.Show(question+"\n\n"+file+"\n"+PinballReceiver.Url(port),title,MessageBoxButtons.OKCancel)!=DialogResult.OK)return;
            }
            if(file!=null)
            {
                PinballIni.Change(file,port,restore,args.Contains("--replace"));
                string message=restore?T("Stream settings restored.","Réglages du flux restaurés."):
                    T("DMD stream configured.","Flux DMD configuré.")+"  "+PinballReceiver.Url(port);
                Console.WriteLine(message);
                if(restore||!enable&&!test)
                {
                    if(prompt)MessageBox.Show(message,title);
                    return;
                }
            }
            var result=await Control.AskAsync(new("pinball",Value:portOption==null&&file==null?0:port,
                Label:disable?"disable":enable?"enable":"start"));
            if(disable){Console.WriteLine(result.Message);if(show)MessageBox.Show(result.Message,title);return;}
            if(result.PinballPort==0)throw new IOException(T("Restart the updated engine.","Redémarre le moteur mis à jour."));
            Console.WriteLine(result.Message);
            PrintStatus(result);
            string next=test?await TestAsync(result,ct):T(
                "Select the panel in Studio. Start the engine before the table. On classic VPX, enable the external DMD in RetroBat.",
                "Choisis le panneau dans Studio. Démarre le moteur avant la table. Sur VPX classique, active le DMD externe dans RetroBat.");
            if(test)Console.WriteLine(next);
            if(show)MessageBox.Show(result.Message+"\n"+PinballReceiver.Url(result.PinballPort)+"\n\n"+next,title);
        }
        catch(Exception ex){if(show)MessageBox.Show(ex.Message,title);throw;}
    }

    internal static async Task<string> TestAsync(Reply start,CancellationToken token)
    {
        using var limit=CancellationTokenSource.CreateLinkedTokenSource(token);
        limit.CancelAfter(TimeSpan.FromSeconds(8));
        using var client=new ClientWebSocket();
        client.Options.Proxy=null;
        await client.ConnectAsync(new Uri(PinballReceiver.Url(start.PinballPort)),limit.Token);
        byte[] image=Visuals.Text("123456",new(128,32),0xff8a15).Rgb;
        byte[] packet=[.."rgb24\0"u8,0,0,0,0,..image];
        await client.SendAsync(packet.AsMemory(),WebSocketMessageType.Binary,true,limit.Token);
        await client.CloseAsync(WebSocketCloseStatus.NormalClosure,"",limit.Token);
        var status=await Control.AskAsync(new("status"));
        if(status.PinballFrames<=start.PinballFrames)throw new IOException(T("No DMD frame received.","Aucune trame DMD reçue."));
        for(int i=0;i<20&&(!status.Connected||status.Source!="Pinball");i++)
        {
            await Task.Delay(150,token);
            status=await Control.AskAsync(new("status"));
        }
        if(!status.Connected)return T("The engine received the score. Connect the panel in Studio and try again.",
            "Le moteur a reçu le score. Connecte le panneau dans Studio puis réessaie.");
        if(status.Source!="Pinball")return T("The score arrived. Pause other sources and retry.",
            "Le score est arrivé. Mets les autres sources en pause et réessaie.");
        return T("Score 123456 reached the engine. Check the display.","Score 123456 reçu par le moteur. Vérifie l’affichage.");
    }
}
