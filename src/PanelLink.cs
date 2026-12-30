using System;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Threading;
using System.Threading.Tasks;
using Windows.Devices.Bluetooth;
using Windows.Devices.Bluetooth.GenericAttributeProfile;

namespace IPixelDmd;

internal interface IDisplay : IDisposable
{
    Matrix Size { get; }
    bool Connected { get; }
    Task<byte[]> CommandAsync(byte[] cmd, CancellationToken ct = default);
    Task ShowAsync(byte[] png, CancellationToken ct = default, bool gif = false);
    Task DrawAsync(Frame frame,CancellationToken ct)=>ShowAsync(frame.Png(),ct);
}

internal sealed class PanelLink : IDisplay
{
    private static readonly Guid WriteId = Guid.Parse("0000fa02-0000-1000-8000-00805f9b34fb");
    private static readonly Guid NotifyId = Guid.Parse("0000fa03-0000-1000-8000-00805f9b34fb");
    private readonly SemaphoreSlim _gate = new(1,1);
    private sealed record Pending(byte Low, byte High, TaskCompletionSource<byte[]> Completion);
    private volatile Pending? _pending;
    private readonly BluetoothLEDevice _device;
    private GattDeviceService? _service;
    private GattCharacteristic? _write, _notify;
    private bool _disposed;
    public Matrix Size { get; private set; }
    public int Code { get; private set; }
    public int ChunkSize => Math.Clamp((_service?.Session.MaxPduSize ?? 23)-3,20,244);
    public bool Connected => !_disposed && _device.ConnectionStatus == BluetoothConnectionStatus.Connected;
    public event Action? Lost;
    public Action<string>? Trace { get; set; }
    private PanelLink(BluetoothLEDevice device) => _device = device;

    public static async Task<PanelLink> ConnectAsync(Panel panel, CancellationToken token, Action<string>? trace = null)
    {
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(token);
        limit.CancelAfter(TimeSpan.FromSeconds(20));
        var ct = limit.Token;
        var device = await BluetoothLEDevice.FromBluetoothAddressAsync(panel.Address, panel.Type).AsTask(ct);
        if (device == null) throw new IOException(Lang.T("Panel unavailable. Scan again."));
        var link = new PanelLink(device) {Trace = trace};
        try
        {
            var services = await device.GetGattServicesForUuidAsync(Discovery.Service, BluetoothCacheMode.Uncached).AsTask(ct);
            Check(services.Status);
            link._service = services.Services.FirstOrDefault() ?? throw new IOException(Lang.T("iPixel service 00FA not found."));
            foreach (var other in services.Services.Skip(1)) other.Dispose();
            var chars = await link._service.GetCharacteristicsAsync(BluetoothCacheMode.Uncached).AsTask(ct);
            Check(chars.Status);
            link._write = chars.Characteristics.FirstOrDefault(c=>c.Uuid == WriteId)
                ?? throw new IOException(Lang.T("Characteristic FA02 not found."));
            var notify = link._notify = chars.Characteristics.FirstOrDefault(c=>c.Uuid == NotifyId)
                ?? throw new IOException(Lang.T("Characteristic FA03 not found."));
            link.Trace?.Invoke($"FA02 {link._write.CharacteristicProperties}, FA03 {notify.CharacteristicProperties}");
            notify.ValueChanged += link.OnValue;
            Check(await notify.WriteClientCharacteristicConfigurationDescriptorAsync(
                GattClientCharacteristicConfigurationDescriptorValue.Notify).AsTask(ct));
            var info = await link.CommandAsync(Protocol.Identify(DateTime.Now),ct);
            link.Code = info[4];
            link.Size = Matrix.FromCode(link.Code);
            device.ConnectionStatusChanged += link.StatusChanged;
            return link;
        }
        catch { link.Dispose(); throw; }
    }

    private void StatusChanged(BluetoothLEDevice sender, object args)
    {
        if (!_disposed && sender.ConnectionStatus == BluetoothConnectionStatus.Disconnected)
        {
            _pending?.Completion.TrySetException(new IOException(Lang.T("Bluetooth connection interrupted.")));
            Lost?.Invoke();
        }
    }

    private void OnValue(GattCharacteristic sender, GattValueChangedEventArgs args)
    {
        var data = args.CharacteristicValue.ToArray();
        Trace?.Invoke("RX " + Convert.ToHexString(data));
        var p = _pending;
        if (p != null && data.Length >= 5 && data[2]==p.Low && data[3]==p.High)
            p.Completion.TrySetResult(data);
    }

    private static void Check(GattCommunicationStatus status)
    {
        if (status != GattCommunicationStatus.Success)
            throw new IOException(Lang.French?$"Bluetooth {status}. Ferme l'appli mobile, vérifie l'alimentation et réessaie.":$"Bluetooth {status}. Close the mobile app, check power and retry.");
    }

    private async Task<byte[]> ExchangeAsync(byte[] packet, CancellationToken ct)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        var write = _write!;
        var option = write.CharacteristicProperties.HasFlag(GattCharacteristicProperties.WriteWithoutResponse)
            ? GattWriteOption.WriteWithoutResponse : GattWriteOption.WriteWithResponse;
        var pending = new Pending(packet[2],packet[3],new(TaskCreationOptions.RunContinuationsAsynchronously));
        _pending = pending;
        try
        {
            int chunk = ChunkSize;
            Trace?.Invoke($"TX {Convert.ToHexString(packet.AsSpan(0,Math.Min(15,packet.Length)))} ({packet.Length})");
            for (int start = 0; start < packet.Length; start += chunk)
            {
                ct.ThrowIfCancellationRequested();
                int size = Math.Min(chunk,packet.Length-start);
                Check(await write.WriteValueAsync(packet.AsBuffer(start,size),option).AsTask(ct)
                    .WaitAsync(TimeSpan.FromSeconds(4),ct));
            }
            var ack = await pending.Completion.Task.WaitAsync(TimeSpan.FromSeconds(3),ct);
            if (ack[4] == 0 && packet[2] != 1)
                throw new IOException(Lang.French?$"Commande refusée par le panneau ({Convert.ToHexString(ack)}).":$"Panel refused command ({Convert.ToHexString(ack)}).");
            return ack;
        }
        catch (TimeoutException) { throw new IOException(Lang.French?$"Aucune réponse du panneau à la commande {packet[3]:X2}{packet[2]:X2}.":$"No response to command {packet[3]:X2}{packet[2]:X2}."); }
        finally { _pending = null; }
    }

    public async Task<byte[]> CommandAsync(byte[] cmd, CancellationToken ct = default)
    {
        await _gate.WaitAsync(ct);
        try { return await ExchangeAsync(cmd, ct); }
        finally { _gate.Release(); }
    }

    public async Task ShowAsync(byte[] png, CancellationToken ct = default, bool gif = false)
    {
        await _gate.WaitAsync(ct);
        try
        {
            foreach (var packet in Protocol.Picture(png, gif))
                await ExchangeAsync(packet, ct);
        }
        finally { _gate.Release(); }
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        _pending?.Completion.TrySetCanceled();
        _device.ConnectionStatusChanged -= StatusChanged;
        if (_notify is not null) _notify.ValueChanged -= OnValue;
        _service?.Dispose();
        _device.Dispose();
    }
}
