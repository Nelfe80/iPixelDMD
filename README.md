# iPixelDMD

Pilotez un panneau **iPixel Color** depuis Windows, RetroBat Marquee Manager ou un navigateur compatible Web Bluetooth. Le modèle de référence est un 64 × 16 alimenté en USB. Les commandes et les images passent par Bluetooth LE.

[**Installer sous Windows x64**](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-Setup.exe) · [Version portable](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixelDMD-win-x64.zip) · [**Ouvrir iPixel Web**](https://nelfe80.github.io/iPixelDMD/) · [Extension Chrome](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixel-Chrome.zip)

![iPixel Studio et sa mire sur 64 × 16](docs/img/studio.png)

## Premier affichage

1. Branchez le panneau en USB et activez le Bluetooth. Fermez l’application mobile. Un seul appareil peut détenir la connexion.
2. Installez la suite ou décompressez l’archive complète. Le runtime .NET est inclus. Sous Windows 10 version 2004 ou plus récente et Windows 11 x64, ouvrez **iPixel Studio** dans le menu Démarrer ou lancez `bin\iPixelStudio.exe`.
3. Choisissez le panneau `LED_BLE_…`, cliquez sur **Connecter**, puis sur **Envoyer à l’écran** pour afficher la mire. La connexion synchronise l’heure du panneau.
4. Cliquez sur **Déconnecter** avant de passer à un téléphone ou au navigateur. Fermer le Studio laisse le moteur disponible pour Marquee Manager.

| Outil | Fonction |
| --- | --- |
| [iPixelDMD](docs/windows.md) | CLI, moteur Bluetooth, texte défilant, suivi de fichiers, trames RVB et vidéos |
| [iPixel Studio](docs/windows.md#studio) | Images, GIF, textes, guichet ouvert ou fermé, horloge et luminosité |
| [iPixel Maker](docs/maker.md) | Éditeur de pixels, animations GIF, petits jeux à blocs, simulation et CLI JSON |
| [iPixel Arcade](docs/arcade.md) | 18 jeux PixelH en anglais, redémarrage automatique et records locaux |
| [iPixel Live](docs/live.md) | Sources météo, crypto, bourse, heure, fichiers et API personnalisées |
| [Marquee Manager](docs/marquee.md) | DLL 32 et 64 bits, rendu logique 128 × 32, installation réversible |
| [iPixel Web et Chrome](docs/browser.md) | Jouer et afficher les créations d’un assistant depuis le navigateur, sans moteur Windows |
| [Compilation et tests](docs/build.md) | Générer les exécutables, les archives et l’installateur |

## Essai en ligne de commande

Dans PowerShell, depuis le dossier contenant `bin` et `examples`, exécutez les commandes suivantes.

```powershell
.\bin\iPixelDMD.exe scan
.\bin\iPixelDMD.exe test
.\bin\iPixelDMD.exe text "Bonjour !" --scroll left --speed 12 --color 63F0C0
.\bin\iPixelDMD.exe play -f .\examples\comete.gif
.\bin\iPixelDMD.exe stop
```

## Une création depuis ChatGPT

Dans [iPixel Web](https://nelfe80.github.io/iPixelDMD/), ouvrez **Créer avec ChatGPT ou Codex**, copiez une consigne puis ajoutez votre idée. Collez le JSON retourné dans la page et cliquez sur **Aperçu**. Pour jouer, utilisez les flèches ou les touches tactiles. L’extension Chrome peut transférer les nouveaux blocs marqués `"ipixel": 1` avec l’accord de l’utilisateur.

Le navigateur ou le PC exécute le jeu. Le panneau reçoit les images. Pour essayer sans compte, ouvrez [Speed Pix](https://nelfe80.github.io/iPixelDMD/#game=speed), [Pixong](https://nelfe80.github.io/iPixelDMD/#game=pixong) ou [Pixout](https://nelfe80.github.io/iPixelDMD/#game=pixout).

![Éditeur et blocs de jeu](docs/img/maker.png)

## PixelH Arcade

[**Lancer le mode Attract**](https://nelfe80.github.io/iPixelDMD/?v=0.1.6#game=attract) pour voir les 18 jeux défiler en boucle. Appuyez sur **Start** pour jouer au titre en cours. Les démonstrations démarrent en silence. **Muted** active le son et **Trails+** prolonge les traînées sur les LED. [Réglages et commandes](docs/arcade.md#mode-attract).

[Manette, téléphone et luminosité](docs/arcade.md#manette-et-téléphone) · [Jouer directement sur mobile](docs/arcade.md#jouer-directement-sur-mobile) · [Utiliser le téléphone comme manette du PC](docs/arcade.md#utiliser-le-téléphone-comme-manette-du-pc)

![Les dix-huit jeux PixelH dans iPixel Arcade](docs/img/arcade.png)

Les trois derniers jeux sont [Pix Fight](https://nelfe80.github.io/iPixelDMD/#game=pixfight), [Pixcus](https://nelfe80.github.io/iPixelDMD/#game=pixcus) et [Pixramble](https://nelfe80.github.io/iPixelDMD/#game=pixramble).

Sous Windows, lancez **iPixel Arcade** depuis le menu Démarrer. Dans [iPixel Web](https://nelfe80.github.io/iPixelDMD/#game=pixman) ou dans l’extension, ouvrez **Arcade**. Choisissez un jeu, puis **Play on panel** pour l’afficher aussi sur le panneau connecté. La première touche ou **Start** lance la partie. **P** suspend ou reprend le jeu. Après les trois vies, la partie suivante démarre toute seule. [Catalogue, commandes et automatisation](docs/arcade.md).

## Compatibilité et références

Arcade utilise [NAudio](https://github.com/naudio/NAudio) sous Windows ([licence MIT](https://github.com/Nelfe80/iPixelDMD/blob/main/arcade/NAudio-LICENSE.txt)) et Web Audio dans le navigateur. Les bruitages et les courts thèmes musicaux ont été créés pour ces jeux avec Sound.

La version 0.1 cible le type BLE `0x83`. Les autres tailles reconnues dans le moteur Windows restent à valider sur matériel. Le débit dépend des images et de la liaison radio. Le protocole ne garantit pas la cadence d’un DMD câblé.

Ce projet indépendant s’appuie sur les observations du protocole publiées par [pypixelcolor](https://github.com/lucagoc/pypixelcolor), la [documentation de DonKracho](https://github.com/DonKracho/ESPHome-component-iPixel-ble/blob/main/docs/IPIXEL_COMMANDS_DEMYSTIFIED.md) et les [mesures d’akandr](https://github.com/akandr/ble-led-panel). Le projet [iPixel Bridge for Visual Pinball](https://github.com/Dcnigma/iPixel-Bridge-for-Visual-Pinball) documente une autre intégration DMD. Les interfaces natives ici correspondent à [RetroBat Marquee Manager](https://github.com/Nelfe80/RetroBat-Marquee-Manager).
