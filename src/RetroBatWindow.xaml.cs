using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Documents;
using Microsoft.Win32;
using static IPixelDmd.RetroBatInstall;

namespace IPixelDmd;

internal partial class RetroBatWindow:Window
{
    private readonly int _port;
    private RetroBatPlan? _plan;
    private string? Folder=>Locations.SelectedItem as string;

    internal RetroBatWindow(string[] paths,int port)
    {
        InitializeComponent();
        _port=port;
        Heading.Text=T("RetroBat pinball","Flippers RetroBat");
        Intro.Text=T("Close RetroBat and any open table. Choose the installation to configure.",
            "Ferme RetroBat et toute table ouverte. Choisis l’installation à configurer.");
        Browse.Content=T("Browse…","Parcourir…");
        Rescan.Content=T("Rescan","Détecter");
        Restore.Content=T("Restore","Restaurer");
        Test.Content=T("Test 123456","Tester 123456");
        Apply.Content=T("Configure all","Tout configurer");
        Closing+=(_,e)=>e.Cancel=!Pane.IsEnabled;
        LoadPaths(paths,null);
    }

    private void LoadPaths(string[] paths,string? chosen)
    {
        Locations.ItemsSource=paths;
        Locations.SelectedItem=chosen??(paths.Length==1?paths[0]:null);
        Scan();
    }
    private void BrowseClick(object sender,RoutedEventArgs e)
    {
        var dialog=new OpenFolderDialog{Title=T("Select the folder containing RetroBat.exe","Choisis le dossier contenant RetroBat.exe")};
        if(dialog.ShowDialog(this)!=true)return;
        var found=Candidates([dialog.FolderName]);
        if(found.Length==0){Note(dialog.Title,true);return;}
        LoadPaths(found.Concat(Locations.Items.Cast<string>()).Distinct(Paths).ToArray(),found[0]);
    }
    private void RescanClick(object sender,RoutedEventArgs e)
    {
        string? selected=Folder;
        var paths=Candidates(Detect().Append(selected));
        LoadPaths(paths,paths.FirstOrDefault(p=>Paths.Equals(p,selected)));
    }
    private void LocationChange(object sender,SelectionChangedEventArgs e)=>Scan();
    private void Note(string message,bool error=false)
    {
        Status.Foreground=new SolidColorBrush(error?Color.FromRgb(255,160,144):Color.FromRgb(191,203,220));
        Status.Text=message;
    }

    private void Scan()
    {
        Locations.ToolTip=Folder;
        _plan=null;
        Items.Children.Clear();
        Apply.IsEnabled=Restore.IsEnabled=false;
        if(Folder==null)
        {
            Summary.Text=Locations.Items.Count==0?T("RetroBat not found","RetroBat introuvable"):T("Several installations","Plusieurs installations");
            Note(T("Choose a folder containing RetroBat.exe to preview the changes.",
                "Sélectionne le dossier contenant RetroBat.exe pour voir les changements prévus."));
            return;
        }
        try
        {
            Restore.IsEnabled=File.Exists(Path.Combine(Folder,RetroBatPlan.Backup));
            var plan=RetroBatSetup.Preview(Folder,_port);
            Summary.Text=plan.Ready+(plan.Ready==1?T(" compatible output"," sortie compatible"):T(" compatible outputs"," sorties compatibles"))+
                "    ·    "+plan.Count+(plan.Count==1?T(" file to change"," fichier à modifier"):T(" files to change"," fichiers à modifier"));
            foreach(string item in plan.Details)
            {
                string[] lines=item.Split('\n',2);
                Items.Children.Add(new TextBlock{Text=lines[0],TextWrapping=TextWrapping.Wrap,Margin=new Thickness(0,7,10,2)});
                if(lines.Length>1)Items.Children.Add(new TextBlock{Text=lines[1],TextWrapping=TextWrapping.Wrap,
                    FontSize=13,Foreground=new SolidColorBrush(Color.FromRgb(170,186,206)),Margin=new Thickness(0,0,10,6)});
            }
            Note(plan.Available?T("The wizard backs up changes and enables the receiver on each engine start.",
                "L’assistant sauvegarde les réglages et active le récepteur à chaque démarrage du moteur.")+"\n"+PinballReceiver.Url(_port):
                T("Install the missing simulator or DMD driver, then rescan.","Installe le simulateur ou le pilote DMD manquant puis relance la détection."));
            _plan=plan;
            Apply.IsEnabled=plan.Available;
        }
        catch(Exception ex){Summary.Text=T("Check settings","Vérifie les réglages");Note(ex.Message,true);}
    }

    private async Task Run(Func<Task<string>> action)
    {
        Pane.IsEnabled=false;
        Note(T("Working…","Opération en cours…"));
        try
        {
            string result=await action();
            Scan();
            Note(result);
        }
        catch(Exception ex){Note(ex.Message,true);}
        finally{Pane.IsEnabled=true;}
    }

    private async void ApplyClick(object sender,RoutedEventArgs e)
    {
        if(_plan!=null)await Run(()=>RetroBatSetup.ApplyAsync(_plan,_port));
    }
    private async void RestoreClick(object sender,RoutedEventArgs e)
    {
        if(Folder==null)return;
        if(MessageBox.Show(this,T("Restore pinball settings for this installation?","Restaurer les réglages de flipper de cette installation ?")+
            "\n\n"+Folder,Title,MessageBoxButton.OKCancel,MessageBoxImage.Question)!=MessageBoxResult.OK)return;
        await Run(()=>RetroBatSetup.ApplyAsync(RetroBatSetup.Preview(Folder,_port,true),_port));
    }
    private async void TestClick(object sender,RoutedEventArgs e)
    {
        await Run(async()=>{
            var start=await Control.AskAsync(new("pinball",Value:_port,Label:"start"));
            if(start.PinballPort!=_port)throw new IOException(T("Restart the updated engine.","Redémarre le moteur mis à jour."));
            return await PinballSetup.TestAsync(start,CancellationToken.None);
        });
    }

    internal void Snapshot(string path)
    {
        Content=null;
        Pane.Resources=Resources;
        TextElement.SetForeground(Pane,Foreground);
        TextElement.SetFontFamily(Pane,FontFamily);
        TextElement.SetFontSize(Pane,FontSize);
        Leds.Snapshot(Pane,path,714,596);
    }
}
