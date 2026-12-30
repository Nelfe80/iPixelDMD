# Windows et ligne de commande

[Retour au guide](../README.md) · [Murs et associations](#associations) · [Marquee Manager](marquee.md)

L’installateur par utilisateur place la suite dans `%LOCALAPPDATA%\Programs\iPixelDMD` par défaut. Les exécutables et leurs bibliothèques résident dans `bin`. Gardez ce dossier entier. Dans la version ZIP, extrayez tous les fichiers avant de lancer une application. Aucune installation de Python ni de pilote USB spécifique n’est nécessaire.

## Studio

- **Mire** permet de vérifier la couleur et l’orientation. L’application montre un aperçu avant envoi.
- **Image ou GIF** accepte le glisser-déposer. *Ajuster* conserve toute l’image avec des marges noires. *Remplir* recadre au centre. *Étirer* couvre toute la surface. Les GIF de la taille du panneau et de 12 Kio maximum sont proposés en envoi direct. Les grands GIF, les GIF redimensionnés et les animations des murs sont lus en boucle par le moteur Windows. Le document est limité à 1 500 images et 6 millions de pixels au total.
- **Texte** accepte jusqu’à 120 caractères. Réglez la couleur, le sens et la vitesse. Avec une phrase longue, préférez le défilement au mode fixe.
- **Fichier lié** surveille un TXT UTF-8, un JSON ou un XML. Réglez d’abord la couleur et la vitesse dans Texte, puis choisissez le fichier, le champ éventuel et la période. Le texte défile vers la gauche sauf si le sens droite a été sélectionné. Une lecture identique ne redémarre pas l’animation. En cas d’erreur de lecture, la dernière valeur reste affichée. Un changement d’onglet ou la fermeture du Studio arrête la surveillance.
- **Guichet** propose OUVERT en vert et FERMÉ en rouge. Les boutons envoient directement le statut. Cochez la case pour obtenir OPEN et CLOSED.
- Le curseur de luminosité est une consigne. Il ne reflète pas une lecture de la valeur du firmware. Cliquez sur **Appliquer** pour transmettre la consigne. **Écran noir** envoie des pixels noirs sans effacer la liste des programmes. **Éteindre** et **Allumer** commandent le panneau.
- **Pause** suspend l’aperçu local. Un visuel déjà envoyé peut continuer à jouer. Une nouvelle image ou la commande `black` le remplace.

## Associations

Dans Studio, cliquez sur la flèche circulaire pour actualiser les appareils. **Associations** affiche les adresses. Nommez chaque panneau et utilisez **Sélectionner la cible**, puis **Connecter**. Pour identifier un panneau inconnu, laissez-le seul sous tension pendant la première association. Le programme mémorise la dernière connexion aboutie et ne choisit pas un appareil de remplacement selon la puissance radio.

Le menu permet aussi de placer plusieurs panneaux. X et Y sont mesurés en pixels à partir du bord supérieur gauche. Réglez la rotation du panneau en degrés, cliquez sur **Placer le panneau** pour chacun, puis **Créer le mur**. Vérifiez la taille après connexion. Les panneaux peuvent être de tailles différentes. Les trous entre les panneaux n’affichent rien. Un panneau peut être utilisé dans différents murs mais une seule fois dans chaque mur. Une session Windows contrôle une cible à la fois, panneau ou groupe.

| Surface | Coordonnées de chaque panneau 64 × 16 |
|---|---|
| 128 × 16 | (0,0) et (64,0) |
| 64 × 32 | (0,0) et (0,16) |
| 128 × 32 | (0,0), (64,0), (0,16), (64,16) |
| 16 × 64 | (0,0) avec rotation de 90° |

Le moteur découpe chaque image en rectangles et lance leurs transferts en parallèle. Le Bluetooth ne garantit pas la synchronisation à la milliseconde. L’adaptateur doit supporter les connexions simultanées. Les contrôles logiciels acceptent jusqu’à 16 tuiles dans 1024 × 256 pixels. Les deux limites sont des plafonds logiciels. La découpe a été testée en simulation. Un montage de plusieurs panneaux physiques reste à valider.

## CLI

Ouvrez PowerShell dans le dossier contenant `bin`. Remplacez les adresses d’exemple par celles du scan.

```powershell
$d = ".\bin\iPixelDMD.exe"
& $d scan
& $d pair Gauche --device AA:BB:CC:DD:EE:01
& $d pair Droite --device AA:BB:CC:DD:EE:02
& $d panels
& $d connect --device Gauche
& $d test
& $d wall Duo --layout "Gauche@0,0,0;Droite@64,0,0"
& $d connect --device Duo
& $d text "SCORE 100" --color FFBB22
& $d status
& $d stop
```

Le champ `--layout` suit la forme `Nom@X,Y,rotation`. La rotation vaut 0, 90, 180 ou 270. L’adresse BLE sert d’identité pour un panneau. `pair` ajoute un alias local. `connect --device` accepte aussi une adresse ou un nom BLE unique. Après `stop`, utilisez `forget Duo` pour oublier le mur avant d’oublier ses membres. Les noms et les identifiants sont locaux à l’utilisateur, dans `%LOCALAPPDATA%\iPixelDMD`. Ils restent sur le PC après désinstallation.

```powershell
& $d info
& $d on
& $d brightness 30
& $d counter open
& $d counter closed --en
& $d text "Bienvenue au tournoi !" --scroll left --speed 12 --color 62FABC
& $d play -f .\examples\comete.gif --stream
& $d clock
& $d black
& $d off
& $d stop
```

La vitesse est exprimée en pixels par seconde, de 2 à 40 dans la CLI. Les images trop lentes à transmettre peuvent être sautées. Les options de `play` incluent `--fit contain`, `--fit cover` et `--fit stretch`. `--stream` force la lecture par le PC. Les vidéos sont lues en boucle tant que le processus de lecture reste actif. La prise en charge MP4, MOV, WebM, AVI et MKV dépend des codecs de Windows.

## Fichier actualisé

Testez une commande à la fois. Modifiez la valeur dans un éditeur et enregistrez le fichier. Arrêtez la surveillance avec Ctrl+C.

```powershell
& $d watch -f .\examples\message.txt --every 2
& $d watch -f .\examples\score.json --field match.score --every 3 --speed 10
& $d watch -f .\examples\score.xml --field /match/score --every 5 --scroll right
```

Le moteur accepte les index JSON comme `items[0].name`. Pour XML, choisissez un élément ou un attribut par XPath. Les DTD sont désactivées. Taille maximale de fichier 2 Mo. La valeur est normalisée sur une ligne et tronquée à 120 caractères.

## Flux et diagnostics

`iPixelDMD rgb24 --width 128 --height 32` lit des images RVB24 brutes depuis l’entrée standard. Chaque pixel occupe trois octets R, V, B. Les lignes vont de haut en bas sans remplissage. Chaque image occupe exactement largeur × hauteur × 3 octets. Un producteur binaire peut ouvrir ce processus et alimenter son entrée standard.

`serve --trace` garde le moteur au premier plan et affiche les échanges. `serve --simulate` utilise un écran virtuel 64 × 16 pour des tests sans matériel. Utilisez `stop` avant de démarrer une autre instance et après les tests. `selftest` s’exécute lorsque le moteur est arrêté.

Si l’écran ne répond plus, fermez les autres clients Bluetooth, coupez puis rétablissez l’alimentation et relancez un scan. L’appairage dans les paramètres Windows n’est généralement pas nécessaire. Si Windows refuse les annonces BLE, vérifiez les autorisations Bluetooth et de localisation de cette machine. Évitez les sources concurrentes. La dernière trame reçue est prioritaire.
