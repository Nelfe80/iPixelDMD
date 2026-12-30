using System;
using System.Windows;
namespace IPixelDmd;

public partial class StudioApp:Application
{
    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var studio=new MainWindow();
        if(e.Args is ["--preview",var path])
        {
            studio.Snapshot(path);
            Shutdown();
            return;
        }
        studio.Show();
    }
}
