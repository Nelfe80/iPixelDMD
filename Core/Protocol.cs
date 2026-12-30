using System;
using System.Buffers.Binary;
using System.Collections.Generic;
using System.IO;

namespace IPixelDmd;

internal readonly record struct Matrix(int Width, int Height)
{
    public override string ToString() => $"{Width} × {Height}";
    public int Pixels => Width * Height;
    // The device type, not the physical size in centimetres, identifies the matrix.
    public static Matrix FromCode(int type) => type switch
    {
        0 or 0x80 or 0x95 => new(64,64), 0x81 => new(32,32), 0x82 => new(32,16),
        0x83 => new(64,16), 0x84 => new(96,16), 0x85 => new(64,20),
        0x86 or 0x8c => new(128,32), 0x87 => new(144,16), 0x88 => new(192,16),
        0x89 => new(48,24), 0x8a => new(64,32), 0x8b or 0x8d => new(96,32),
        0x8e => new(160,32), >= 0x8f and <= 0x93 => new(192 + 64*(type-0x8f),32),
        0x94 => new(16,16), 0x96 => new(96,64), 0x97 => new(128,64), 0x98 => new(160,64),
        >= 0x99 and <= 0xa0 => new(192+64*(type-0x99),64),
        _ => throw new InvalidDataException(Lang.French?$"Type iPixel 0x{type:X2} inconnu. Envoi interrompu.":$"Unknown iPixel type 0x{type:X2}. Transfer stopped.")
    };
}

internal static class Protocol
{
    internal static byte[] Identify(DateTime t) => [8,0,1,128,(byte)t.Hour,(byte)t.Minute,(byte)t.Second,0];
    internal static byte[] Power(bool on) => [5,0,7,1,(byte)(on ? 1 : 0)];
    internal static byte[] Brightness(int percent) => [5,0,4,128,(byte)Math.Clamp(percent,0,100)];
    internal static byte[] Clock(DateTime t) => [11,0,6,1,1,1,0,(byte)(t.Year % 100),(byte)t.Month,(byte)t.Day,(byte)(((int)t.DayOfWeek+6)%7+1)];

    internal static uint Crc32(ReadOnlySpan<byte> pixels)
    {
        uint crc = uint.MaxValue;
        foreach (byte value in pixels)
        {
            crc ^= value;
            for (int i = 0; i < 8; i++)
                crc = (crc >> 1) ^ ((crc & 1) == 1 ? 0xedb88320u : 0);
        }
        return ~crc;
    }

    // Slot 0 displays the content immediately, independently of the stored playlist.
    internal static IEnumerable<byte[]> Picture(byte[] png, bool gif = false)
    {
        uint crc = Crc32(png);
        const int window = 12288;
        for (int i = 0; i < png.Length; i += window)
        {
            int length = Math.Min(window, png.Length - i);
            var packet = new byte[15+length];
            BinaryPrimitives.WriteUInt16LittleEndian(packet, (ushort)packet.Length);
            packet[2] = gif ? (byte)3 : (byte)2;
            packet[13] = gif ? (byte)2 : (byte)0;
            packet[4] = i == 0 ? (byte)0 : (byte)2;
            BinaryPrimitives.WriteInt32LittleEndian(packet.AsSpan(5), png.Length);
            BinaryPrimitives.WriteUInt32LittleEndian(packet.AsSpan(9), crc);
            Buffer.BlockCopy(png, i, packet, 15, length);
            yield return packet;
        }
    }
}
