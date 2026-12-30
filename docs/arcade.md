# PixelH Arcade

[Guide de la suite](../README.md) · [Jouer en ligne](https://nelfe80.github.io/iPixelDMD/#game=speed) · [Télécharger la version Windows](https://github.com/Nelfe80/iPixelDMD/releases/latest) · [Extension Chrome et ChatGPT](browser.md)

![Aperçu de la console Windows avec Speed Pix](img/arcade.png)

## Lancer une partie

- **Sous Windows**, ouvrez **iPixel Arcade** dans le menu Démarrer ou lancez `bin\iPixelArcade.exe`. Vous pouvez jouer sans Bluetooth. Pour diffuser, choisissez un alias ou **Current Studio display**, puis cliquez sur **Play on panel**. Créez vos [associations et murs](windows.md#associations) dans Studio avant d’ouvrir Arcade. **Local preview** arrête la diffusion du jeu. **Déconnecter** dans Studio ou `iPixelDMD stop` libère la connexion du moteur.
- **Dans le navigateur ou l’extension**, ouvrez **Arcade**. Les liens du tableau ouvrent directement l’aperçu. Pour jouer sur un panneau, cliquez sur **Connecter**, sélectionnez le bon appareil, puis utilisez **Play on panel**. La console Web s’adresse à un panneau 64 × 16 à la fois. Elle fonctionne sans application Windows.
- **Start** ou une commande de jeu lance la boucle. Utilisez les flèches ou les touches à l’écran, **Espace** pour tirer, **P** pour suspendre ou reprendre et **R** pour revenir au départ. En quittant la fenêtre active, la partie se met en pause. Revenez et appuyez sur **P**.
- Le texte des jeux est en anglais. Le joueur dispose de trois vies. Chaque jeu enchaîne les niveaux ou augmente la difficulté. Après **GAME OVER**, le panneau montre le score environ 2,5 secondes puis une nouvelle partie commence sur le même affichage. La meilleure marque **Best** reste dans le profil du navigateur, de l’extension ou dans `%LOCALAPPDATA%\iPixelDMD\scores` sous Windows. Ces trois espaces sont indépendants.

## Mode Attract

[**Lancer les démos dans le navigateur**](https://nelfe80.github.io/iPixelDMD/?v=0.1.6#game=attract)

1. Dans **Arcade**, choisissez le premier jeu puis **Attract**. Sur la manette, utilisez **Back / View**. La télécommande du téléphone propose également **Attract**.
2. Pour diffuser sur les LED, connectez le panneau puis activez **Play on panel**. Chaque jeu affiche son titre et **PRESS START** pendant environ 1,6 seconde. La machine joue ensuite toute seule. Elle change de jeu au bout de 14,5 secondes au maximum et recommence après les 18 jeux. Les démos ne modifient aucun record.
3. Quand un jeu vous plaît, appuyez sur **Start**, **Entrée** ou une commande de jeu. Vous commencez une nouvelle partie avec trois vies et un score à zéro. **Exit demo** revient à l’écran de départ. Pour relancer le défilement, choisissez **Attract**.

![Lancement de Speed Pix en mode Attract](img/attract.png)

## Traînées et son

**LED** affiche les pixels bruts. **Glow** ajoute un halo dans les aperçus sur PC et téléphone. **Trails**, sélectionné par défaut, ajoute aussi des traînées sur le panneau. **Trails+** les laisse visibles plus longtemps. Les points du radar de Pix War restent nets. Ces effets ne changent ni les collisions ni le réglage de luminosité du panneau.

Les démos commencent en silence. Cliquez sur **Muted** pour les écouter et sur **Sound** pour couper le son. En partie, le volume initial est de 32 %. Le curseur règle uniquement Arcade. Le son sort de l’appareil qui exécute le jeu. Si le téléphone sert de manette au PC, c’est le PC qui joue les sons. Le panneau reçoit les images par Bluetooth.

Les 16 sons originaux comprennent le sonar de Sea Pix, le radar de Pix War, le moteur de Speed Pix qui suit l’accélération, les turbines, les tirs et les explosions. Douze jeux ont aussi un court thème de départ et de fin de partie. Le thème de départ ne se répète pas à chaque redémarrage automatique.

## Manette et téléphone

Avec une manette XInput sous Windows ou une [manette standard reconnue par le navigateur](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API), appuyez sur une touche pour l’activer. Utilisez la première manette détectée. La croix et le stick gauche donnent les directions. **A** ou la gâchette droite déclenche l’action principale. Dans Pixramble, utilisez **X** ou la gâchette gauche pour les bombes. Les deux armes peuvent servir en même temps. **Start** lance la partie, la suspend ou la reprend. **B** revient au début, **Y** choisit le jeu suivant. Dans Pixotron, le stick droit vise indépendamment de la marche. Les projets à blocs acceptent les directions de la manette pendant la lecture.

### Jouer directement sur mobile

Sur Android, ouvrez [la console](https://nelfe80.github.io/iPixelDMD/#game=pixong) dans Chrome et maintenez les boutons tactiles pour jouer. Pour afficher la partie sur le DMD, libérez d’abord la connexion de l’application précédente. Utilisez **Connecter**, choisissez le panneau puis **Play on panel**. [Chrome pour Android prend en charge Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth). Sur iPhone et iPad, [Safari ne propose pas cette liaison](https://caniuse.com/web-bluetooth). L’aperçu local reste jouable. Pour contrôler le DMD avec ces appareils, utilisez le mode suivant.

### Utiliser le téléphone comme manette du PC

1. Connectez le téléphone et le PC à votre réseau privé de confiance. Lancez **iPixel Arcade** sur le PC. Vous pouvez d’abord sélectionner le DMD ou le mur avec **Play on panel**.
2. Cliquez sur **Phone**. Si plusieurs interfaces réseau apparaissent, sélectionnez celle du réseau du téléphone et cliquez sur **Use network**.
3. Dans les deux minutes, scannez le QR code avec le téléphone ou saisissez dans son navigateur l’adresse HTTP du PC indiquée sous le code puis le PIN à six chiffres. Gardez le QR et le PIN privés. Un seul téléphone peut rejoindre la partie. Le téléphone montre aussi une copie de la matrice.
4. Touchez **Start**. Les flèches servent à se déplacer. **Fire** tire, **Flip** inverse la bascule de Pixcus et **Bomb** largue une bombe dans Pixramble. La croix rose vise dans Pixotron. **Next** passe au jeu suivant. La manette du téléphone reste active quand Arcade perd le premier plan.
5. **Stop phone** ferme la connexion et le serveur local. La fermeture de l’application ou la perte de la connexion met aussi fin à la session. Si le téléphone se verrouille, ouvrez à nouveau **Phone** pour obtenir un nouveau code.

Le serveur écoute uniquement pendant le jumelage et la session, sur une adresse IPv4 privée et un port temporaire. HTTP et WebSocket ne sont pas chiffrés. Évitez les réseaux publics. Sous Windows, si le pare-feu demande un accès, limitez-le au réseau privé de confiance. N’ouvrez aucun port sur le routeur. Un réseau invité qui isole les appareils empêche cette connexion.

### Luminosité

Pour régler les LED dans Arcade, activez **Play on panel**, déplacez le curseur et choisissez **Set brightness**. Dans le navigateur, le curseur apparaît après connexion. Cliquez sur **Apply** ou **Appliquer**. Les deux curseurs proposent 20 % au départ. Seul un clic applique cette consigne au panneau. La luminosité réelle n’est pas lue au démarrage.

## Jeux

| Jeu | Commande et principe |
| --- | --- |
| [Speed Pix](https://nelfe80.github.io/iPixelDMD/#game=speed) | Évitez les voitures avec ← → et visez les losanges. Vous démarrez en deuxième. Appuyez sur ↑ ou ↓ pour monter ou descendre un rapport. À rapport et distance identiques, la route défile environ 48 % plus vite depuis la version 0.1.4. |
| [Night Pixer](https://nelfe80.github.io/iPixelDMD/#game=night) | Suivez les poteaux en perspective. Maintenez ↑ pour accélérer et ↓ pour freiner dans les courbes. |
| [Pixong](https://nelfe80.github.io/iPixelDMD/#game=pixong) | Défendez le côté gauche avec ↑ ↓. La balle accélère à chaque renvoi. L’angle dépend de l’arrivée de la balle, du point de contact et du déplacement de la raquette. |
| [Pixout](https://nelfe80.github.io/iPixelDMD/#game=pixout) | Déplacez la raquette avec ↑ ↓. Le mur de droite compte neuf colonnes de trois briques verticales de 2 × 4 LED, soit 27 briques. La dernière brique cassée déclenche le mur suivant. |
| [Pixteroids](https://nelfe80.github.io/iPixelDMD/#game=pixteroids) | Tournez avec ← → et poussez avec ↑. Tirez sur les roches puis sur les fragments. Les bords communiquent. |
| [Pix War](https://nelfe80.github.io/iPixelDMD/#game=pixwar) | Sur le plan de 14 × 14 cases à gauche, vous êtes le point vert et votre adversaire le point rouge. Tournez avec ← →, avancez ou reculez avec ↑ ↓ et tirez avec Espace. |
| [Pix Invaders](https://nelfe80.github.io/iPixelDMD/#game=invaders) | Déplacez-vous avec ↑ ↓ et tirez avec Espace. Les abris verts bloquent vos tirs et ceux de la flotte. Chaque abri disparaît au troisième impact. Visez entre les abris pour les préserver. |
| [Lunar Pixer](https://nelfe80.github.io/iPixelDMD/#game=lunar) | Inclinez le module avec ← →. Poussez avec ↑ et redressez-le avec ↓. Posez-vous à la verticale sur la zone verte. |
| [Pix-Man](https://nelfe80.github.io/iPixelDMD/#game=pixman) | Un seul appui lance le pilote jaune dans les couloirs. Anticipez les virages et ramassez tous les points blancs. Une batterie permet de renverser la poursuite pendant quatre secondes. |
| [Sea Pix](https://nelfe80.github.io/iPixelDMD/#game=seapix) | Déplacez le sous-marin avec ← →. Visez devant les navires. Évitez les mines et anticipez le rechargement après quatre torpilles. |
| [Pixade](https://nelfe80.github.io/iPixelDMD/#game=pixade) | Pilotez la trace vert clair avec les flèches pour enfermer le rival sans toucher un mur. |
| [Pixlaga](https://nelfe80.github.io/iPixelDMD/#game=pixlaga) | Esquivez les piqués avec ↑ ↓, touchez deux fois le chef vert et récupérez l’allié bleu pour doubler le tir. |
| [Pixotron](https://nelfe80.github.io/iPixelDMD/#game=pixotron) | Marchez avec les flèches, visez avec ZQSD ou WASD et sauvez les silhouettes roses. Sans visée manuelle, le tir cible le robot le plus proche. |
| [Pixix](https://nelfe80.github.io/iPixelDMD/#game=pixix) | Partez du bord avec les flèches. Refermez le trait blanc pour prendre la zone sans tourbillon. Atteignez 75 % pour passer au terrain suivant. |
| [Pixile Command](https://nelfe80.github.io/iPixelDMD/#game=pixile) | Déplacez le viseur turquoise avec les flèches. Tirez avec Espace ou le bouton **Fire** en anticipant les trajectoires rouges. Défendez les six villes bleues. |
| [Pix Fight](https://nelfe80.github.io/iPixelDMD/#game=pixfight) | Esquivez avec ↑ ↓. Réglez l’angle avec ← →, puis tirez avec Espace. |
| [Pixcus](https://nelfe80.github.io/iPixelDMD/#game=pixcus) | Déplacez la bascule avec ← → et retournez-la avec Espace. Faites éclater 16 ballons par niveau. |
| [Pixramble](https://nelfe80.github.io/iPixelDMD/#game=pixramble) | Pilotez avec les flèches. Espace tire devant, X largue une bombe. Détruisez les réservoirs jaunes pour refaire le plein. |

### Duel, cirque et canyon

**Pix Fight** se joue en jaune sur fond noir. Vous êtes à gauche. Orientez le bras sur sept positions avec ← →. Visez un bord pour faire ricocher un tir ou creusez un passage dans les cactus. Surveillez les six points en haut à gauche. Après six tirs, le revolver se recharge tout seul. À partir du troisième duel, un chariot mobile intercepte les tirs.

![Pix Fight avec les deux tireurs, les munitions et le cactus](img/pixfight.png)

Dans **Pixcus**, les acrobates vert et rose se relaient pour faire éclater les ballons rouges, jaunes et turquoise. Placez le bout blanc de la bascule violette sous l’acrobate qui retombe. Plus vous le rattrapez près du bout, plus son partenaire montera haut. Appuyez brièvement sur **Espace** pour changer de côté. Chaque série de 16 ballons ouvre une nouvelle piste.

![Pixcus avec ses trois rangées de ballons et sa bascule](img/pixcus.png)

Dans **Pixramble**, la jauge en haut à gauche devient rouge sous 20 % de carburant. Tirez sur les fusées rouges et larguez une bombe un peu avant de survoler un réservoir jaune. Chaque réservoir détruit rapporte 100 points et rend 26 points de carburant dans la limite de 100. Le canyon change de couleur tous les 120 pixels parcourus.

![Le vaisseau, les réservoirs et une fusée dans le canyon de Pixramble](img/pixramble.png)

### Le mur de Pixout

![Les neuf colonnes de briques de Pixout](img/pixout.png)

### Se repérer dans Pix War

Chaque LED du plan représente une case. Le point blanc sur le bord indique la direction de votre regard. Les 93 cases praticables communiquent et les 18 intersections permettent de contourner l’adversaire.

![Pix War avec le labyrinthe de 14 × 14 cases et la vue en perspective](img/pixwar.png)

La vue de droite montre le couloir devant vous. Vous pouvez atteindre la cible même au bout d’un long couloir. Un mur bloque le tir. Quand la séparation verticale devient rouge, tirez ou quittez la ligne de vue de votre adversaire.

### Diriger le pilote de Pix-Man

Le pilote est un carré jaune de 3 × 3 LED. Une seule LED s’éteint au milieu du côté où il se dirige. Elle se rallume pour fermer la bouche, puis s’éteint à nouveau tant qu’il avance. Après avoir relâché la touche, il continue jusqu’au mur. Appuyez sur la direction voulue avant un carrefour pour tourner dès le prochain passage disponible. Une nouvelle consigne remplace celle en attente. La direction opposée permet de faire immédiatement demi-tour.

Les points blancs jalonnent tous les couloirs, y compris les passages verticaux. Le premier niveau en compte 78. Le score augmente de 10 à chaque ramassage. Ramassez le dernier pour gagner un bonus de 200 points et passer au labyrinthe suivant. Le tunnel du couloir médian relie les bords gauche et droit dans les deux sens. Les poursuivants peuvent aussi l’emprunter.

Les quatre croix clignotantes, une par coin, sont facultatives. Chacune donne quatre secondes pour capturer les poursuivants bleus. Ils ralentissent puis clignotent avant de retrouver leur couleur.

Les fantômes mesurent 3 × 3 LED, avec deux rangées pleines et une LED éteinte entre les pieds. Ils avancent de 5 LED par seconde au premier niveau et gagnent une LED par seconde tous les deux niveaux, jusqu’à 8. Le pilote avance à 10 LED par seconde. Une batterie ralentit les fantômes à 3 LED par seconde pendant quatre secondes.

Pendant **Patrol**, chacun vise son coin. Pendant **Chase**, le rouge vous suit, le rose anticipe votre progression, le turquoise essaie de couper votre route selon la position du rouge et l’orange s’éloigne quand vous êtes proche.

La case centrale de 3 × 3 LED accueille un seul poursuivant. Les quatre poursuivants sortent à tour de rôle par la porte du haut. Seuls les poursuivants peuvent la franchir. Touchez un poursuivant bleu pour gagner 75 points. Deux points blancs signalent son retour jusqu’à la porte. Il entre dès que la case se libère et y reste au moins 2,5 secondes avant de repartir.

![Pix-Man sur une grille de 64 × 16 LED avec les points blancs et la case centrale](img/pixman.png)

### Renvoyer la balle dans Pixong

L’indicateur **Speed** passe de 100 % à 106 % au premier renvoi, puis augmente de six points par contact, jusqu’à 220 %. Après un point, le service repart à une vitesse adaptée au niveau. Pour un renvoi tendu, visez le centre de la raquette. Pour fermer l’angle, touchez la balle avec une extrémité et déplacez la raquette au moment du contact.

### Prendre le terrain dans Pixix

La pointe jaune se déplace sur les bords et les zones conquises. Le tourbillon coupe les tracés encore ouverts. Évitez de vous arrêter près de deux secondes pendant un tracé et surveillez l’étincelle rouge qui suit le périmètre. Une coupure efface le trait en cours et coûte une vie. Les zones déjà prises restent acquises. Il n’y a pas de limite de temps pour le niveau.

![Pixix sur la matrice de 64 × 16 LED](img/pixix.png)

### Protéger les villes dans Pixile Command

Les trois silos disposent chacun de cinq tirs par vague. Le silo chargé le plus proche répond automatiquement. Visez quelques LED devant la pointe blanche du tir ennemi. L’explosion reste active un instant et peut déclencher une réaction en chaîne. Les villes et le stock de tirs sont rétablis au début de la vague suivante.

![Pixile Command avec ses trois silos et six villes](img/pixile.png)

### Piloter Lunar Pixer

Chaque pas de rotation ajoute 15° à gauche ou à droite, jusqu’à 60°. Relâchez la touche pour conserver l’inclinaison. Le repère en haut au centre indique l’angle. Seule la poussée consomme du carburant. Pour freiner une dérive vers la droite, inclinez le module vers la gauche, donnez une brève impulsion avec ↑ puis redressez le module avec ↓. L’inertie persiste. Le voyant en haut à droite devient vert quand l’angle, la dérive et la vitesse de descente permettent de se poser. Les deux pieds doivent atteindre la piste verte.

### Affichage

Le format logique commun est de 64 colonnes sur 16 lignes. Les raquettes de Pixong et Pixout mesurent 2 × 6 LED et leur balle 2 × 2. La suite Windows redimensionne ce plateau à la surface du mur avant la découpe. Un mur 128 × 32 double les deux axes. Un rapport différent étire le dessin. Les cases absentes d’un mur irrégulier créent des zones invisibles. Le débit réel et la latence dépendent du Bluetooth. La dernière image disponible remplace les images en attente.

Les programmes tournent sur l’appareil de jeu, qui doit rester allumé et à portée du panneau. Les règles et graphismes de ces adaptations LED sont intégrés dans `docs/arcade.js`. Les jeux utilisent les couleurs et les principes visuels de PixelH, notamment le tracé blanc des jeux vectoriels, les couloirs verts et le bleu de Sea Pix.

## Commandes pour une IA

Depuis le dossier où se trouvent `bin` et `docs`, essayez les commandes suivantes.

```powershell
$a = ".\bin\iPixelArcade.exe"
& $a list
& $a play pixout
& $a play attract
& $a simulate pixout "tick*14" Trails
& $a simulate pixix "up*15,right*16,down*15,tick*10"
& $a simulate pixile "right*3,action,tick*5"
& $a simulate pixfight "action*48"
& $a simulate pixcus "left*5,action,tick*5"
& $a simulate pixramble "action+bomb*13"
& $a simulate pixong "up*3,tick*12,down*4"
& $a simulate pixotron "left+aimRight*20,up*3"
& $a send speed "right*2,up,tick*4"
```

`list` indique le nom court `id`, le pas en millisecondes `ms` et les commandes disponibles. `play` ouvre la console. `simulate` renvoie les lignes du plateau, l’état, le score, les vies, le niveau et le numéro de partie. `send` envoie une seule image du résultat à la cible Windows active. Les commandes acceptent `left`, `right`, `up`, `down`, `action` et `tick` pour un pas sans touche. Dans Pixcus, `action` retourne la bascule. Dans Pixramble, `action` tire et `bomb` largue une bombe. Dans Pixotron, ajoutez `aimLeft`, `aimRight`, `aimUp` ou `aimDown`. Le signe `+` combine deux commandes, `*` répète la combinaison.

Après la séquence de commandes, `simulate` et `send` acceptent en option `LED`, `Glow`, `Trails` ou `Trails+`. Avec cette option, `simulate` ajoute les champs `cue`, `music`, `motor` et `tail`. Cette dernière liste contient des triplets consécutifs donnant la position `y * 64 + x`, le code du caractère de la palette et l’intensité de 0 à 255. Les lignes `rows` restent celles du jeu. Sans option, le format JSON habituel est conservé.

Dans la console Web ou via le mode Auto de l’extension, faites produire à ChatGPT un seul bloc JSON comme celui-ci. Le nom est la valeur placée après `#game=` dans les liens du tableau.

```json
{"ipixel":1,"type":"arcade","name":"pixlaga"}
```

Pour lancer la rotation automatique des démos, envoyez à la place `{"ipixel":1,"type":"arcade","name":"attract"}`.

Avec un nom de jeu, le jeu s’ouvre prêt à jouer. Une première touche lance la partie. Le mode Auto exige une autorisation dans une conversation déterminée. Pour programmer un autre jeu, utilisez le [format de projets à blocs](maker.md) et ses contrôles personnalisés.
