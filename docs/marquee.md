# Utiliser iPixelDMD avec RetroBat Marquee Manager

[Retour](../README.md) · [Contrat du moteur DMD](https://github.com/Nelfe80/RetroBat-Marquee-Manager/blob/main/src/RetroBatMarqueeManager/Application/Services/DmdService.cs) · [Chargement des DLL](https://github.com/Nelfe80/RetroBat-Marquee-Manager/blob/main/src/RetroBatMarqueeManager/Infrastructure/Native/DmdDeviceWrapper.cs)

## Configuration recommandée

1. Vérifiez la mire dans Studio et mémorisez le bon panneau ou le bon mur. Le moteur pourra retrouver cette cible sans sélectionner un autre panneau de la pièce.
2. Fermez Marquee Manager et son assistant de configuration.
3. Dans le menu Démarrer, ouvrez **iPixelDMD → Configurer Marquee Manager**. Sélectionnez `RetroBat\plugins\MarqueeManager\config.ini`. L’installateur propose la même opération en option.
4. Confirmez le chemin. L’utilitaire conserve une copie `config.ini.before-ipixel` lors de la première modification. Il modifie six clés de la section DMD et laisse les autres sections en place.
5. Relancez Marquee Manager. Changez de jeu pour vérifier la roue, le logo ou le nom du jeu.

La commande PowerShell équivalente, à lancer depuis la racine d’iPixelDMD, est donnée ci-dessous. Remplacez le chemin par celui de votre installation.

```powershell
.\bin\iPixelDMD.exe marquee --config "D:\RetroBat\plugins\MarqueeManager\config.ini"
```

## Configuration manuelle

Le dossier indiqué par `ExePath` doit contenir les deux DLL fournies et les dépendances de la suite. Utilisez un chemin absolu. Le fichier suivant illustre une installation ZIP dans `D:\iPixelDMD`.

```ini
[DMD]
Enabled=true
Model=ipixel
Width=128
Height=32
OptimizeZeDmd=false
ExePath=D:\iPixelDMD\bin\iPixelDMD.exe
```

Conservez uniquement une section `[DMD]`. Avec un panneau 64 × 16, les médias 128 × 32 sont réduits par blocs 2 × 2. Pour un mur d’un rapport différent, ajustez Width et Height à sa géométrie après installation. Utilisez `iPixelDMD mode smooth` pour lisser les couleurs et `iPixelDMD mode sharp` pour renforcer les traits fins.

Marquee Manager reconstruit son propre `DmdDevice.ini` dans le dossier de l’exécutable choisi. L’adaptateur iPixel reçoit directement les appels `Open`, `Render_RGB24` et `Close`. Il transmet les pixels par mémoire partagée locale à iPixelDMD. Les vidéos passent par `play -f "film.mp4" -d ipixel`. Le moteur peut rester actif quand Marquee Manager libère son entrée pour un jeu de flipper. Pour donner le Bluetooth à une autre application, arrêtez aussi le moteur.

**Conservez les DLL de cette suite dans leur propre dossier.** Elles implémentent les trois fonctions utilisées ici. N’écrasez pas les DLL de VPinMAME, de Freezy ou du dossier d’origine `tools\dmd`. Le modèle `ipixel` n’est pas dans la liste de l’assistant de Marquee Manager à la révision testée. Si vous réenregistrez ses réglages DMD, vérifiez la valeur de Model.

## Revenir en arrière

Fermez Marquee Manager. Utilisez **Restaurer la configuration DMD** avant de déplacer ou désinstaller iPixelDMD, ou lancez la commande suivante.

```powershell
.\bin\iPixelDMD.exe marquee --restore --config "D:\RetroBat\plugins\MarqueeManager\config.ini"
```

La restauration remet la section DMD d’origine depuis `.before-ipixel`. Les modifications ultérieures dans les autres sections sont conservées. Les sauvegardes suivantes peuvent être horodatées. Conservez une copie des modifications DMD si vous souhaitez les reprendre.

Les essais d’intégration ont utilisé les classes DmdService, DmdDeviceWrapper et DmdFrameRenderer de la révision [42bf4c1](https://github.com/Nelfe80/RetroBat-Marquee-Manager/tree/42bf4c19797df946800f04f47953e695b4cc9c5c) avec une configuration d’essai et un écran simulé. Une installation RetroBat complète et les codecs vidéo de chaque machine restent à valider.
