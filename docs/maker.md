# Maker, GIF et petits jeux

[Retour au guide](../README.md) · [Jouer dans le navigateur](browser.md)

## Dessiner une animation

1. Lancez **iPixel Maker**, cliquez sur **Nouveau GIF** ou ouvrez un GIF, une image ou un projet JSON. L’éditeur utilise une grille de 64 × 16 et une palette de seize couleurs. Pour conserver toutes les couleurs d’un visuel, envoyez-le directement avec Studio.
2. Choisissez une couleur. Dessinez avec le bouton gauche, effacez avec le bouton droit et utilisez **Annuler le trait** pour corriger le dernier geste.
3. Réglez la durée de l’image dans **Pas (ms)**, puis cliquez sur **Dupliquer** ou **Nouvelle image**. Cliquez sur les miniatures pour revenir à une image.
4. Cliquez sur **Jouer** pour l’aperçu. **Sur le DMD** active la diffusion pendant la lecture. **Envoyer** transmet l’animation. Sur une matrice 64 × 16, les courtes animations exportées par Maker, jusqu’à 16 images, peuvent être transférées sous forme de GIF direct. Les autres sont lues par le moteur.
5. Conservez un projet JSON pour le rééditer. **Exporter GIF** produit un GIF 64 × 16 en boucle. Un GIF de plateau de jeu ne contient que son image. Conservez le JSON pour garder les règles.

## Construire un jeu

Choisissez **Nouveau jeu**. Le plateau initial contient un seul personnage au centre et des règles pour les mouvements, la collecte et les pièges. Ajoutez une étoile et le bloc **Plus d’étoiles → Gagner** pour donner un objectif. Chaque jeu utilise un plateau et une pile de règles. Placez le joueur vert, les murs bleus, les étoiles jaunes et les pièges rouges. Chaque clic avec la couleur du joueur le déplace, il n’y a qu’un seul joueur.

- Ajoutez un bloc violet avec un clic ou déposez-le sur une règle. Le menu orangé choisit le déclencheur et le bleu choisit l’action.
- Réordonnez les règles avec leur poignée de déplacement ou les deux flèches. Retirez une ligne avec ×.
- Réglez le pas du jeu entre 50 et 5 000 ms. Cliquez sur **Jouer**, dirigez-vous avec les flèches et utilisez Échap pour arrêter. La coche **Sur le DMD** envoie les images pendant que le PC calcule la partie.
- Les règles sont parcourues dans l’ordre à chaque touche ou pas du minuteur. Placez les mouvements avant les collisions, puis la condition de victoire après la collecte. Après une victoire ou une défaite, la partie repart au bout de 2,5 secondes. Échap arrête la boucle.

| Événement JSON | Déclenchement |
|---|---|
| `left`, `right`, `up`, `down` | Touche directionnelle |
| `tick` | Pas du minuteur |
| `star`, `danger` | Le joueur se trouve sur une étoile ou un piège au moment de ce bloc |
| `empty` | Le plateau ne contient plus d’étoile |

| Action JSON | Effet |
|---|---|
| `left`, `right`, `up`, `down` | Avancer d’une case, sauf obstacle ou bord |
| `fall` | Faire descendre les objets, avec retour en haut |
| `collect` | Retirer l’étoile courante et ajouter un point |
| `score` | Ajouter un point |
| `reset` | Replacer le joueur à son départ |
| `win`, `lose` | Terminer la partie |

## CLI et automatisation par une IA

Depuis la racine d’iPixelDMD, essayez le parcours suivant. Aucune connexion au panneau n’est nécessaire avant `send`.

```powershell
$m = ".\bin\iPixelMaker.exe"
& $m schema
& $m new game jeu.json
& $m check jeu.json
& $m simulate jeu.json right,down,tick
& $m render jeu.json apercu.png right,down
& $m edit jeu.json
& $m new demo animation.json
& $m export animation.json sortie.gif
& $m import sortie.gif copie.json
& $m send copie.json
```

`new` accepte `game`, `demo` et `gif`. Sans chemin de sortie, il écrit le projet en JSON. Un tiret en entrée lit le JSON sur l’entrée standard. `add-block jeu.json tick right` ajoute une règle et réenregistre le fichier. `simulate` renvoie état, coordonnées, score et plateau. `render` produit un PNG. `send` transmet une animation ou le plateau initial. Pour jouer, ouvrez le projet dans Maker ou dans le navigateur.

Les commandes machine écrivent du JSON sur la sortie standard et renvoient le code 0 en cas de succès. Une erreur renvoie le code 1 et un objet sur la sortie d’erreur. Le moteur interprète une liste fermée de blocs. Les projets ne peuvent pas lancer de scripts ou de commandes système.

### Contrat JSON

- `ipixel` vaut 1. `name` contient le titre. `mode` vaut `game` ou `animation`.
- `frames` contient 1 à 600 objets avec une durée `ms` entre 20 et 60 000 et exactement 16 lignes `rows` de 64 caractères. Un jeu utilise une seule image.
- Les symboles de palette sont `.@#*!abcdefghijk`. Le point est noir, `@` représente le joueur, `#` un mur, `*` une étoile et `!` un piège. La commande `schema` donne les couleurs exactes.
- `tickMs` règle la cadence du jeu. `blocks` accepte jusqu’à 64 objets comportant `when` et `do`.
- Le navigateur accepte jusqu’à six boutons optionnels dans `controls`, par exemple `[{"dir":"right","key":"d","label":"Avancer","color":"#205090"}]`. Maker conserve ces paramètres dans le JSON. Sur Windows, il utilise les flèches.

L’[animation Comète](samples/demo.json) sert d’exemple complet. Les jeux PixelH s’ouvrent dans [Arcade](arcade.md). Ils possèdent leur propre logique et ne sont pas des projets à blocs. Pour automatiser une création, demandez à l’IA d’utiliser `schema`, de produire le projet puis d’exécuter `check` et `simulate` avant un envoi.
