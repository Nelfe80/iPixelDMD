# iPixel Live

[Home](../README.md) · [Select a panel or wall](windows.md#panels-and-walls)

![Sample values for weather, time, Bitcoin and stock](img/live.gif)

Live cycles through sources in the order you choose. The animation uses illustrative values. The first configuration includes a clock, Paris weather, Bitcoin in euros and MSFT. Open Studio first to select your display.

![Live source list and editor](img/live.png)

## Add a source

1. Click **Add** or select an existing entry. Pick a source type and a short label.
2. Enter the location, symbol, format, URL or file path. Add a field and suffix if needed.
3. Set the six-digit RGB color. **Refresh (s)** controls caching and **Display (s)** controls time on screen.
4. Click **Test source** to preview locally, then **Save**. Clear **Enabled** to skip an entry temporarily.
5. Reorder entries with the arrows and choose **Start on panel**. Stop rotation before playing a game or sending another source.

| Type | Input | Field or setting |
| --- | --- | --- |
| Time | `HH:mm` | .NET time and date formats |
| Weather | `Lyon` | Defaults to temperature. Try `current.wind_speed_10m`, `current.relative_humidity_2m` or `current.weather_code`. Set a matching suffix. |
| Crypto | `BTC-EUR` or `ETH-USD` | Spot price. Choose a currency suffix. |
| Stocks | `MSFT`, `AIR.PA` or `^FCHI` | Quote, currency and latest available market time in the PC time zone |
| JSON URL | `https://api.coinbase.com/v2/prices/BTC-EUR/spot` | `data.amount` |
| XML URL | An RSS feed | `/rss/channel/item[1]/title` |
| Text URL | A public text file | Normalized text |
| File | Choose **File…** | Same [field syntax](windows.md#watch-a-file) as file monitoring |
| Message | `Welcome to the tournament` | Long messages scroll |

A source is read on its next turn once its cache expires. Minimum refresh times in rotation are ten minutes for weather, one minute for quotes and ten seconds for custom URLs. Allow enough screen time for scrolling. A failed feed shows **N/A** or **N/D**. A tilde marks a potentially delayed price or the previous close. Figures are for display only.

Live sends HTTP GET requests from the PC to [Open-Meteo](https://open-meteo.com/en/docs), [Coinbase](https://docs.cdp.coinbase.com/coinbase-app/track-apis/prices), the unofficial [Yahoo Finance](https://finance.yahoo.com/) quote endpoint or your configured URLs. Providers receive the requested locations or symbols. Keep secrets out of URLs. The configuration is plain text in `%LOCALAPPDATA%\iPixelDMD\live.json`.
