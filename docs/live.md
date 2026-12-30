# iPixel Live

[Retour au guide](../README.md)

![Liste de sources et formulaire](img/live.png)

La première ouverture propose l’heure, la météo de Paris, le Bitcoin en euros et le symbole MSFT. Ce sont des exemples modifiables. Ouvrez d’abord Studio pour choisir le panneau ou le mur à utiliser.

1. Cliquez sur **Ajouter** ou sur une source existante. Choisissez son type.
2. Donnez-lui un libellé court. Renseignez la ville, le symbole, l’adresse ou le chemin du fichier.
3. Réglez la couleur en hexadécimal, la durée de passage à l’écran et la durée minimale du cache en secondes.
4. **Tester la source** affiche la valeur localement. Cliquez sur **Enregistrer** pour conserver les réglages. La case **Source active** permet de sortir temporairement une source de la liste.
5. Déplacez les sources avec les flèches. Cliquez sur **Démarrer sur le DMD**. Pour céder la main à une autre application, arrêtez la rotation.

| Type | Valeur | Champ ou remarque |
|---|---|---|
| Heure | `HH:mm` | Les formats de date et heure .NET sont acceptés |
| Météo | `Lyon` | Température par défaut, suffixe °C. Autres champs possibles `current.wind_speed_10m`, `current.relative_humidity_2m`, `current.weather_code` |
| Crypto | `BTC-EUR` ou `ETH-USD` | Montant au comptant. Ajustez le suffixe à la devise |
| Bourse | `MSFT`, `AIR.PA` ou `^FCHI` | Cours, devise et dernière heure de marché disponible, heure locale du PC |
| JSON | `https://api.coinbase.com/v2/prices/BTC-EUR/spot` | `data.amount` |
| XML | URL d’un flux RSS | `/rss/channel/item[1]/title` |
| Texte par URL | URL publique d’un document texte | Premier texte normalisé |
| Fichier | Bouton Fichier | Expressions identiques au [suivi de fichiers](windows.md#fichier-actualisé) |
| Message | `Bienvenue au tournoi` | Texte fixe ou défilant selon la longueur |

La lecture a lieu au prochain passage de la source à l’écran, lorsque le cache est expiré. Délais minimaux en mode rotation : 10 minutes pour la météo, une minute pour les cours et 10 secondes pour les URL personnalisées. Un texte long peut être interrompu si la durée d’affichage est trop courte. En cas d’échec, la source affiche **N/D**. Le symbole **~** signale un cours potentiellement différé ou celui de la dernière clôture. L’affichage est indicatif.

Les données proviennent de [Open-Meteo](https://open-meteo.com/en/docs), [Coinbase](https://docs.cdp.coinbase.com/coinbase-app/track-apis/prices) et de l’interface de cotations de [Yahoo Finance](https://finance.yahoo.com/). Cette dernière est non officielle et peut changer. Le programme effectue des requêtes HTTP GET depuis votre PC. Les villes et symboles sont transmis aux services correspondants. Évitez les secrets dans les URL, car la configuration est conservée en clair dans `%LOCALAPPDATA%\iPixelDMD\live.json`.
