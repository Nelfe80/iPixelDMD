using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace IPixelDmd;

internal static class Ui
{
    internal static SolidColorBrush Paint(int rgb)=>new(Color.FromRgb((byte)(rgb>>16),(byte)(rgb>>8),(byte)rgb));
    internal static TextBlock Label(string s,double font=14,int color=0xE9EEF6,bool bold=false)
    {
        var label=new TextBlock{FontSize=font,Foreground=Paint(color),VerticalAlignment=VerticalAlignment.Center,
        FontWeight=bold?FontWeights.SemiBold:FontWeights.Normal,Margin=new Thickness(4,3,6,3),TextTrimming=TextTrimming.CharacterEllipsis};
        Lang.Bind(label,TextBlock.TextProperty,s);
        return label;
    }
    internal static Button Btn(string s,Action click,int bg=0x303644,double width=double.NaN)
    {
        var b=new Button{Foreground=Paint(bg==0x63F0C0?0x0B2821:0xF5F7FF),Background=Paint(bg),Width=width,
            Margin=new Thickness(3),Padding=new Thickness(10,0,10,0),FontSize=13,Height=33};
        Lang.Bind(b,ContentControl.ContentProperty,s);
        b.Click+=(_,_)=>click();
        return b;
    }
    internal static TextBox Entry(string s,double width=double.NaN)=>new()
    {
        Text=s,Width=width,Height=33,Padding=new Thickness(8,0,6,0),Margin=new Thickness(3),VerticalContentAlignment=VerticalAlignment.Center,
        Foreground=Brushes.White,Background=Paint(0x11151E),CaretBrush=Brushes.White,BorderBrush=Paint(0x424B5E)
    };
    internal static Border Card(UIElement content,double pad=12)=>new(){Child=content,Padding=new Thickness(pad),CornerRadius=new CornerRadius(12),Background=Paint(0x1B1F29),Margin=new Thickness(4)};
    internal static StackPanel Row(params UIElement[] elements)
    {
        var p=new StackPanel{Orientation=Orientation.Horizontal};
        foreach(var e in elements)p.Children.Add(e);
        return p;
    }
    internal static StackPanel Col(params UIElement[] elements)
    {
        var p=new StackPanel();
        foreach(var e in elements)p.Children.Add(e);
        return p;
    }
    internal static void Dock(DockPanel host,UIElement child,Dock side=System.Windows.Controls.Dock.Top)
    {
        DockPanel.SetDock(child,side);
        host.Children.Add(child);
    }
    internal static void Init(Window w,string title,int width,int height)
    {
        w.Title=title;w.Width=width;w.Height=height;w.MinWidth=width-24;w.MinHeight=height-80;
        w.WindowStartupLocation=WindowStartupLocation.CenterScreen;w.FontFamily=new FontFamily("Segoe UI"); w.FontSize=14;
        w.Background=Paint(0x11141C);w.Foreground=Paint(0xF2F4F8);w.UseLayoutRounding=true;
        TextOptions.SetTextFormattingMode(w,TextFormattingMode.Display);
    }
}
