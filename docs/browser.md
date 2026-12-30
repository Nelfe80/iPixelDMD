# ChatGPT, Codex et Chrome

[Ouvrir iPixel Web](https://nelfe80.github.io/iPixelDMD/) · [Pixong](https://nelfe80.github.io/iPixelDMD/#game=pixong) · [Extension Chrome](https://github.com/Nelfe80/iPixelDMD/releases/latest/download/iPixel-Chrome.zip)

## Depuis un autre appareil à portée Bluetooth

1. Laissez le panneau alimenté. Sur le PC qui utilisait le DMD, cliquez sur **Déconnecter** dans Studio ou lancez `iPixelDMD stop`. Fermez l’appli mobile et toute autre fenêtre connectée.
2. Ouvrez la [console HTTPS](https://nelfe80.github.io/iPixelDMD/) dans un navigateur compatible Web Bluetooth, par exemple Chrome sur Windows, macOS ou Android. Sur iPhone et iPad, ne comptez pas sur Web Bluetooth. Le sélecteur dépend de l’appareil, du navigateur et des autorisations locales.
3. Cliquez sur **Connecter**, sélectionnez le bon `LED_BLE_…` dans le dialogue du navigateur et autorisez-le. Cette page cible le modèle `0x83`, 64 × 16. Les murs multi-panneaux sont gérés par la suite Windows.
4. Pour plusieurs panneaux dans la même pièce, ouvrez **Mes panneaux**, saisissez un nom puis **Mémoriser**. Choisissez la cible avant la connexion suivante. Une différence d’identifiant arrête la connexion. Les associations sont propres au navigateur et au site. La page HTTPS et l’extension ont des espaces séparés.
5. Ouvrez **Arcade**, choisissez un [jeu PixelH](arcade.md) et cliquez sur **Play on panel**, puis **Start**. Gardez cet onglet ouvert pour le jeu. Les flèches et les boutons tactiles fonctionnent en aperçu local même sans matériel. Cliquez sur **Arrêter** pour interrompre la lecture, puis **Déconnecter** pour rendre le Bluetooth disponible.

L’ordinateur du parent n’est pas requis comme relais. Le navigateur dialogue avec le panneau. Le panneau ne télécharge pas les programmes de jeu. Comme Chrome peut ralentir un onglet en arrière-plan, gardez la console au premier plan pendant les jeux.

## Envoyer un GIF

Choisissez **Image ou GIF**, ouvrez le fichier puis cliquez sur **Envoyer au panneau**. L’aperçu local permet de vérifier l’animation avant l’envoi. Un message de confirmation indique que le panneau a répondu. L’original reste sur votre appareil.

- **GIF compact** regroupe les animations de 2 à 9 images en un seul GIF de 64 × 16. Le navigateur conserve les délais de lecture et utilise une palette commune de 256 couleurs au maximum. Certaines nuances peuvent changer. Le panneau peut lire la boucle de façon autonome. **Télécharger le GIF compact** permet de conserver cette version.
- **Image par image · RVB** envoie chaque image en PNG sans transparence. Le navigateur attend la réponse du panneau avant d’envoyer la suivante. Laissez l’onglet ouvert. Si le Bluetooth est lent, la lecture peut ralentir. Ce mode est automatique au-delà de neuf images et en cas de refus explicite du GIF compact.

Si l’aperçu bouge et que le panneau reste figé, sélectionnez **Image par image · RVB** puis cliquez à nouveau sur **Envoyer au panneau**. En cas de perte de connexion, reconnectez le panneau avant de réessayer.

## Passer du chat au panneau

**Sans extension**, ouvrez le volet **Créer avec ChatGPT ou Codex**. Copiez la consigne animation ou jeu, ajoutez votre idée et envoyez-la dans le chat. Copiez le bloc JSON de la réponse dans **Texte ou JSON**, puis cliquez sur **Aperçu**. Vous pouvez aussi télécharger le fichier et le déposer sur la page. Pour un message court, un [lien prérempli](https://nelfe80.github.io/iPixelDMD/#text=Bonjour&color=63F0C0) suffit. Ne mettez pas d’information privée dans un lien.

**Avec l’extension sur Chrome de bureau**, décompressez l’archive `iPixel-Chrome.zip` dans un répertoire permanent. Ouvrez `chrome://extensions`, activez le mode développeur, puis **Charger l’extension non empaquetée** et choisissez le dossier contenant `manifest.json`. L’extension est distribuée par ce dépôt, sans publication dans le Chrome Web Store.

- Cliquez sur son icône pour ouvrir la console intégrée à l’extension. Connectez le panneau dans **cet onglet**. Si la page GitHub Pages détient le Bluetooth, déconnectez-la d’abord.
- Dans `chatgpt.com`, sélectionnez un texte ou un bloc JSON. Utilisez le clic droit **Envoyer la sélection à iPixel**. L’extension ouvre l’aperçu. Confirmez l’envoi à l’écran.
- Pour automatiser, dans l’onglet du chat choisi, utilisez le menu contextuel **iPixel · Activer Auto pour ce chat (30 min)**. Vérifiez le badge **AUTO**. L’extension cherche dans les nouvelles réponses de l’assistant un bloc JSON valide marqué `"ipixel":1`. Demandez un seul bloc par réponse. Aucun envoi de messages à ChatGPT n’est effectué.
- Pour arrêter, utilisez **Désactiver Auto** dans la console ou le menu contextuel. Fermer l’onglet source ou celui de la console arrête la liaison. Après un changement de conversation ou un rechargement, réactivez-la si nécessaire.
- Auto se base sur la structure de la page ChatGPT. Si celle-ci change, utilisez la sélection manuelle ou le collage. Les nouveaux blocs marqués sont transmis sans confirmation supplémentaire. Réservez ce mode à une conversation dédiée. La limite est de 150 000 caractères par réponse.

## Essais à demander à ChatGPT

Commencez par demander une réponse constituée uniquement de l’un des objets JSON suivants.

```json
{"ipixel":1,"type":"text","text":"SALUT !","color":"#6EF5B2"}
```

```json
{"ipixel":1,"type":"arcade","name":"pixong"}
```

Pour une création originale, utilisez le [format de jeu Maker](maker.md#contrat-json). Un assistant peut choisir les boutons de l’interface et les touches associées avec `controls`. Les flèches restent disponibles. Les projets sont des données. Le moteur ignore les scripts et vérifie les symboles, la taille du plateau, les événements et les actions. Il ne lance pas un jeu HTML ou JavaScript arbitraire.

## Fonctionnement local

La console utilise Web Bluetooth et la mémoire locale du navigateur. Les images et projets sont décodés sur l’appareil. Les exemples intégrés sont chargés depuis le site ou l’extension. Le code de l’extension demande les permissions `activeTab`, `scripting`, `contextMenus` et `storage`. La liaison automatique est limitée au chat activé et expire après 30 minutes. Une sélection manuelle en attente de chargement peut transiter par le stockage de session de Chrome. Aucun serveur iPixel ne reçoit les conversations.

[Web Bluetooth dans Chrome](https://developer.chrome.com/docs/capabilities/bluetooth) · [Menus contextuels des extensions](https://developer.chrome.com/docs/extensions/reference/api/contextMenus) · [Jouer à Pixout](https://nelfe80.github.io/iPixelDMD/#game=pixout)
