using System;
using System.Diagnostics;
using System.IO;
using System.IO.Pipes;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace IPixelDmd;

internal sealed record Request(string Action, Panel? Device = null, int Value = 0, Frame[]? Frames = null, byte[]? Gif = null, string? Label = null, ulong Expected=0);
internal sealed record Reply(bool Ok, string Message, Panel? Device = null, Matrix Size = default, bool Connected = false, string Source = "", long Count = 0,
    int PinballPort=0, long PinballFrames=0, int PinballClients=0, string? PinballError=null);

internal static class Control
{
    internal const string Pipe = "iPixelDMD.ctrl.1";
    public static string SettingsFile => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"iPixelDMD","panel.json");
    public static Panel? LastPanel()
    {
        try { return JsonSerializer.Deserialize<Panel>(File.ReadAllBytes(SettingsFile)); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or JsonException) { return null; }
    }

    public static async Task<T> ReadAsync<T>(Stream stream, CancellationToken ct)
    {
        byte[] prefix = new byte[4];
        await stream.ReadExactlyAsync(prefix,ct);
        int length = BitConverter.ToInt32(prefix);
        if (length is <=0 or > 32*1024*1024) throw new InvalidDataException(Lang.T("Invalid message size."));
        byte[] data = new byte[length];
        await stream.ReadExactlyAsync(data,ct);
        return JsonSerializer.Deserialize<T>(data) ?? throw new InvalidDataException(Lang.T("Empty message."));
    }

    public static async Task WriteAsync<T>(Stream stream, T value, CancellationToken ct)
    {
        byte[] data=JsonSerializer.SerializeToUtf8Bytes(value);
        await stream.WriteAsync(BitConverter.GetBytes(data.Length),ct);
        await stream.WriteAsync(data,ct);
        await stream.FlushAsync(ct);
    }

    public static void Start()
    {
        if (FrameBus.Running) return;
        string exe=Path.Combine(AppContext.BaseDirectory,"iPixelDMD.exe");
        if (!File.Exists(exe)) throw new FileNotFoundException(Lang.T("Keep iPixelDMD.exe in the same folder as Studio."));
        using var child=Process.Start(new ProcessStartInfo(exe,"serve --background --wait")
            { UseShellExecute=false, CreateNoWindow=true, WorkingDirectory=AppContext.BaseDirectory });
    }

    public static async Task<Reply> AskAsync(Request request)
    {
        if (!FrameBus.Running && request.Action is "status" or "stop")
            return new(true,Lang.T("Engine stopped."));
        Start();
        using var ct = new CancellationTokenSource(TimeSpan.FromSeconds(45));
        await using var pipe = new NamedPipeClientStream(".",Pipe,PipeDirection.InOut,PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
        await pipe.ConnectAsync(12000,ct.Token);
        await WriteAsync(pipe,request,ct.Token);
        var result=await ReadAsync<Reply>(pipe,ct.Token);
        if (!result.Ok) throw new IOException(result.Message);
        return result;
    }
}
