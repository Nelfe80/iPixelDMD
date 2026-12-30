# Compilation et validation

[Retour](../README.md)

Sur Windows x64, installez le SDK .NET 8, les outils de compilation Visual C++ avec le SDK Windows et Inno Setup 6 avec la langue française. Le script cherche Visual Studio avec vswhere. Ouvrez un terminal PowerShell dans le dépôt. Fermez les applications iPixel et arrêtez le moteur avant la construction.

```powershell
.\build.ps1
```

L’option `-SkipInstaller` génère les archives sans Inno Setup. La construction compile les DLL Win32 et x64, publie les cinq applications autonomes dans un répertoire partagé et exécute `selftest`. Les fichiers de distribution se trouvent dans `dist`. Le ZIP Chrome assemble `chrome/manifest.json` et `chrome/worker.js` avec les scripts, les styles et les exemples du dossier `docs`.

## Contrôles

```powershell
.\artifacts\standalone\iPixelDMD.exe selftest
.\artifacts\standalone\iPixelMaker.exe new game .\artifacts\jeu.json
.\artifacts\standalone\iPixelMaker.exe check .\artifacts\jeu.json
.\artifacts\standalone\iPixelMaker.exe simulate .\artifacts\jeu.json right
.\artifacts\standalone\iPixelArcade.exe selftest
.\artifacts\standalone\iPixelArcade.exe test-phone
node tests\web.cjs
node tests\arcade.cjs
node tests\cabinet.cjs
node tests\gif.cjs
```

Le test `cabinet.cjs` vérifie la rotation des 18 démos, le passage à une partie neuve, la préservation des records, les traînées et les 16 sons. Le test Windows `iPixelArcade.exe selftest` vérifie aussi le mixage sans envoyer de son aux haut-parleurs.

Le déplacement à droite fait passer le joueur de (32,8) à (33,8). Le test Arcade vérifie les dimensions, les couleurs, la reprise automatique et les collisions des deux jeux de raquette. Le test du moteur couvre le CRC32, le PNG RVB, les GIF, l’entête des paquets, les sources locales, les rotations du mur et le passage de 200 trames par la DLL native. Il n’ouvre pas le Bluetooth. Pour tester la communication interprocessus, lancez `iPixelDMD serve --simulate` puis dans un autre terminal `iPixelDMD test`, `iPixelDMD status` et `iPixelDMD stop`.

Le test `test-phone` ouvre uniquement une boucle locale sur le PC. Il vérifie le chargement de la manette, son code, un appui combiné et le relâchement des boutons. L’application utilise [QRCoder](https://github.com/Shane32/QRCoder) et ASP.NET Core pour cette fonction.

Pour tester les sources publiques, `iPixelLive.exe --probe resultats.txt` vérifie les quatre exemples et écrit un état par ligne. Prévoyez un accès Internet. Les applications graphiques acceptent `--preview capture.png` pour rendre une fenêtre d’essai hors écran.

La page statique se publie avec GitHub Pages depuis `main /docs`. Pour la développer localement, servez ce dossier sur localhost. Les navigateurs exigent un contexte sécurisé et une action humaine pour autoriser le Bluetooth.

Arcade incorpore le module `docs/arcade.js` et la banque sonore `docs/arcade.wav` à la compilation et utilise [Jint](https://github.com/sebastienros/jint) et [Acornima](https://github.com/adams85/acornima). [NAudio.WinMM](https://github.com/naudio/NAudio) assure la sortie audio sous Windows. Les projets JSON restent des données sans accès à cet interpréteur. Relancez la compilation après avoir modifié les jeux. Les archives Windows incluent le runtime .NET et les notices disponibles dans ses paquets. [Licence SDK Windows](https://aka.ms/WinSDKLicenseURL). L’installateur n’est pas signé. Vérifiez l’origine et les empreintes des fichiers depuis la release avant de l’utiliser.
