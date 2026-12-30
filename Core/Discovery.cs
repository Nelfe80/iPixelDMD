using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Windows.Devices.Bluetooth;
using Windows.Devices.Bluetooth.Advertisement;
using Windows.Devices.Radios;

namespace IPixelDmd;

internal sealed record Panel(ulong Address, BluetoothAddressType Type, string Name, int Signal, Tile[]? Tiles=null)
{
    public string Mac => string.Join(":", Enumerable.Range(0,6).Select(i => ((Address >> (8*(5-i))) & 255).ToString("X2")));
    public override string ToString() => Tiles!=null?$"{Name}   ·   {Tiles.Length} {Lang.T("panels")}":$"{Name}    ·    {Mac}    ·    {Signal} dBm";
}

internal static class Discovery
{
    internal static readonly Guid Service = Guid.Parse("000000fa-0000-1000-8000-00805f9b34fb");
    public static async Task<Panel[]> ScanAsync(int seconds, CancellationToken token = default)
    {
        var adapter = await BluetoothAdapter.GetDefaultAsync();
        if (adapter is null || !adapter.IsLowEnergySupported)
            throw new InvalidOperationException(Lang.T("No Bluetooth LE adapter available on this PC."));
        var radio = await adapter.GetRadioAsync();
        if (radio != null && radio.State == RadioState.Off)
            throw new InvalidOperationException(Lang.T("Enable Bluetooth in Windows Settings."));
        var found = new Dictionary<ulong,Panel>();
        var watcher = new BluetoothLEAdvertisementWatcher { ScanningMode = BluetoothLEScanningMode.Active };
        var stopped = new TaskCompletionSource<BluetoothError>(TaskCreationOptions.RunContinuationsAsynchronously);
        watcher.Stopped += (_, e) => stopped.TrySetResult(e.Error);
        watcher.Received += (_, e) =>
        {
            string name = e.Advertisement.LocalName;
            bool match = name.StartsWith("LED_BLE", StringComparison.OrdinalIgnoreCase)
                || name.Contains("iPixel", StringComparison.OrdinalIgnoreCase)
                || e.Advertisement.ServiceUuids.Contains(Service);
            lock (found)
            {
                if (!match && !found.ContainsKey(e.BluetoothAddress)) return;
                if (string.IsNullOrEmpty(name))
                    name = found.GetValueOrDefault(e.BluetoothAddress)?.Name ?? "LED (00FA)";
                found[e.BluetoothAddress] = new(e.BluetoothAddress, e.BluetoothAddressType, name, e.RawSignalStrengthInDBm);
            }
        };
        watcher.Start();
        try
        {
            if (await Task.WhenAny(Task.Delay(TimeSpan.FromSeconds(seconds), token), stopped.Task) == stopped.Task)
                throw new InvalidOperationException($"Recherche interrompue ({await stopped.Task}). Vérifie le Bluetooth et les autorisations Windows.");
            token.ThrowIfCancellationRequested();
            lock (found) return found.Values.OrderByDescending(x=>x.Signal).ToArray();
        }
        finally { watcher.Stop(); }
    }
}
