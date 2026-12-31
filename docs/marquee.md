# RetroBat Marquee Manager

[Home](../README.md) · [DMD service](https://github.com/Nelfe80/RetroBat-Marquee-Manager/blob/main/src/RetroBatMarqueeManager/Application/Services/DmdService.cs) · [Native wrapper](https://github.com/Nelfe80/RetroBat-Marquee-Manager/blob/main/src/RetroBatMarqueeManager/Infrastructure/Native/DmdDeviceWrapper.cs)

For the score and animations **during a table**, also [set up the pinball input](pinball.md). This page covers the frontend artwork and the handover at game launch.

## Guided setup

1. Verify the test pattern in [Studio](windows.md#studio) and save the correct panel or wall. This keeps the engine pointed at that target in a room with multiple panels.
2. Close Marquee Manager and its setup wizard.
3. Choose **iPixelDMD → Set up Marquee Manager** from Start. Select `RetroBat\plugins\MarqueeManager\config.ini`. The installer also offers this step.
4. Confirm the path. The utility saves `config.ini.before-ipixel` on the first change. It updates six DMD keys and preserves other sections.
5. Restart Marquee Manager and change games to test the wheel, logo or title.

From the iPixelDMD root you can also run the command below. Substitute your actual path.

```powershell
.\bin\iPixelDMD.exe marquee --config "D:\RetroBat\plugins\MarqueeManager\config.ini"
```

## Manual setup

Use an absolute `ExePath`. Its folder must contain both supplied DLLs and the suite dependencies. A ZIP installation in `D:\iPixelDMD` would use these settings.

```ini
[DMD]
Enabled=true
Model=ipixel
Width=128
Height=32
OptimizeZeDmd=false
ExePath=D:\iPixelDMD\bin\iPixelDMD.exe
```

Keep only one `[DMD]` section. On a 64 × 16 panel the adapter scales 128 × 32 sources using 2 × 2 blocks. Adjust Width and Height for walls with a different aspect ratio. Use `iPixelDMD mode smooth` to blend colors and `iPixelDMD mode sharp` for fine lines.

Marquee Manager rebuilds its `DmdDevice.ini` beside the selected executable. The adapter receives `Open`, `Render_RGB24` and `Close` calls, then passes pixels to the engine through local shared memory. Videos go through `play -f "movie.mp4" -d ipixel`. Keep the shared engine running during pinball. Check that the selected system appears under [ActiveSystemsDMD](https://github.com/Nelfe80/RetroBat-Marquee-Manager/blob/main/wiki/dmd.en.md). Marquee Manager releases the display during the table and resumes after the game exits. Stop the engine only when another app needs direct Bluetooth access.

**Keep the adapter DLLs in their own folder.** They implement the three calls used here. Do not overwrite VPinMAME, Freezy or the original `tools\dmd` libraries. The Marquee Manager wizard in the tested revision does not list `ipixel`. Check Model again after saving DMD settings there.

## Restore previous settings

Close Marquee Manager and select **Restore DMD settings** before moving or uninstalling iPixelDMD, or run the command below.

```powershell
.\bin\iPixelDMD.exe marquee --restore --config "D:\RetroBat\plugins\MarqueeManager\config.ini"
```

Restoration recovers the original DMD section from `.before-ipixel` and preserves later changes elsewhere. Later backups may have timestamps. Save any DMD edits you want to reuse.

Integration tests used DmdService, DmdDeviceWrapper and DmdFrameRenderer from [revision 42bf4c1](https://github.com/Nelfe80/RetroBat-Marquee-Manager/tree/42bf4c19797df946800f04f47953e695b4cc9c5c) with a test configuration and simulated panel. A full RetroBat installation and video codecs still need local validation.
