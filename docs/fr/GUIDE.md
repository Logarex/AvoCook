# Guide de la cuisine

Les quatre onglets sont Recettes, Repas, Réserves et Courses. La Communauté est en haut de Recettes et la cave dans Réserves ; les deux peuvent avoir leur propre onglet dans Réglages › Apparence, où vous choisissez aussi la couleur de l’app. Les grands écrans peuvent afficher une navigation latérale et des vues en colonnes ; la taille du texte est prise en compte. Les iPhone compatibles utilisent les commandes natives Liquid Glass.

## Organiser une recette

Dans l'éditeur, saisissez la quantité à part, par exemple `250 g`. Donnez le même nom de groupe aux ingrédients qui vont ensemble, comme Pâte ou Sauce. Ajoutez vos ustensiles, puis touchez **Lier des ingrédients et des ustensiles** sous chaque étape. Les étiquettes s'affichent sur la fiche et en mode cuisine. Vous pouvez aussi ajouter un ingrédient ou un ustensile depuis l’étape elle-même. **Ajouter et lier** l’ajoute à la recette et l’associe à l’étape en cours.

Avec Nextcloud Cookbook, les quantités font partie du texte des ingrédients synchronisés. Les champs séparés, les groupes et les liens sont gardés sur votre appareil et inclus dans les exports JSON et les sauvegardes AvoCook.

## Markdown

Dans les textes des recettes, utilisez `**gras**`, `*italique*` et des liens comme `[https://example.com](https://example.com)`. Le Markdown reste facultatif : le texte simple fonctionne aussi.

## Gardez un œil sur vos réserves

Ouvrez Réserves et ajoutez un aliment au frigo, au placard ou au congélateur. Indiquez son nom, sa quantité et la date du paquet. Le code-barres peut remplir les informations produit disponibles. Activez les rappels de péremption si vous le souhaitez ; vous pouvez annuler une consommation enregistrée. Pour partager l’inventaire avec votre foyer, ouvrez les options en haut de la liste et choisissez Nextcloud Pantry : chaque rangement est associé à un inventaire Pantry et les changements passent dans les deux sens. Les produits utilisés restent dans Pantry à zéro, dans « Épuisés dans Pantry », pour les ajouter à la liste de courses.

## Préparez vos repas du jour et de la semaine

Ouvrez Repas pour voir Aujourd’hui ou choisir une semaine. Ajoutez une recette, un repas simple, des restes ou une sortie. Choisissez le jour, le déjeuner ou le dîner et les portions. Touchez un repas pour le modifier, ou maintenez-le pour le déplacer vers un jour visible. Marquez les repas mangés pour les retrouver dans l’historique.

Depuis le planning, relisez les ingrédients proposés et choisissez ceux à acheter. Vérifiez les quantités avec vos réserves réelles. Les restes et sorties n’ajoutent rien aux courses. En mode local, la mise à jour des courses de la semaine conserve les ajouts manuels et les autres semaines.

## Cuisinez étape par étape

Ouvrez une recette et lancez le mode cuisine. Suivez une étape à la fois, affichez les ingrédients au besoin et réglez un minuteur. Les minuteurs continuent en quittant l’écran. Activez les commandes vocales si vous le souhaitez ; elles demandent une autorisation et un moteur local compatible.

## Trouvez des idées pour le quotidien

Dans les idées de repas, cherchez avec vos ingrédients. Pour les produits de saison, choisissez une zone et un mois, puis des aliments pour trouver des recettes ou préparer les courses. Les conversions et substitutions de pâtisserie se trouvent dans les outils.

## Un assistant frigo facultatif

L’assistant frigo facultatif utilise votre fournisseur et votre clé API. Saisissez des ingrédients ou analysez une photo, corrigez la liste reconnue puis demandez un brouillon. Ouvrez-le dans l’éditeur pour le vérifier et l’enregistrer. Rien n’est ajouté automatiquement aux réserves ou aux courses.

## Votre livre de recettes illustré

Ouvrez l’outil de livre de recettes, saisissez un titre et choisissez jusqu’à 50 recettes. Validez la sélection et exportez le PDF. Les photos locales et Nextcloud disponibles sont incluses, sans les notes privées. Vous pouvez partager ou imprimer le fichier.

## Les courses, seul ou à plusieurs

Dans Courses, ouvrez le choix du mode. Gardez une liste locale, créez ou rejoignez une liste partagée AvoCook, ou choisissez une liste de foyer Nextcloud Pantry. Les articles sont repris lors du changement. Pour le partage AvoCook, activez les notifications afin de suivre les ajouts et retraits des autres participants. Rappels Apple reste facultatif sur iOS.

## Votre cave à vin

Ouvrez Réserves et choisissez Cave. Ajoutez un vin en scannant son étiquette, son code-barres ou une étiquette QR AvoCook, depuis une facture en photo ou en PDF, depuis un tableur enregistré en CSV, ou à la main. Étiquettes et factures sont lues sur votre téléphone ; vérifiez les champs marqués « à vérifier » avant d’enregistrer. AvoCook reconnaît l’appellation, remplit la région, les cépages et la fenêtre de garde depuis son catalogue intégré, et classe vos bouteilles par stade : à attendre, prêt, à l’apogée, à boire vite. Chaque chiffre peut être corrigé. Ouvrez une bouteille, ajoutez une note de dégustation, imprimez des étiquettes QR ou exportez la cave en tableur. Des rappels vous disent quelles bouteilles boire cette année et quand les vins atteignent leur apogée.

## Accords mets et vins

Sous chaque repas prévu, AvoCook propose une bouteille de votre cave avec la raison. Touchez-la pour voir les autres possibilités. Ces accords sont calculés sur votre téléphone, sans IA. Avec une clé d’IA, vous pouvez aussi poser vos propres questions au sommelier ; vous choisissez ce qu’il peut lire et voyez le texte exact avant l’envoi. Pour obtenir une clé gratuite, suivez [Ajouter une IA gratuite](AI_GUIDE.md).

## Vos données et vos connexions

Les recettes fonctionnent en local sans créer de compte. Connectez Nextcloud Cookbook pour synchroniser les recettes avec votre serveur. Par défaut, la liste des recettes est actualisée depuis Nextcloud toutes les minutes lorsque l’app est ouverte ; dans Réglages → Avancé → Stockage et maintenance, vous pouvez allonger cet intervalle ou désactiver l’actualisation automatique et utiliser le bouton d’actualisation ou le tirer-pour-actualiser. Le planning, les réserves et les notes privées sont séparés par compte. Ils restent sur l’appareil, sauf si vous activez la synchronisation de Ma cuisine avec votre serveur Nextcloud ou celle des inventaires avec Pantry. Exportez seulement les recettes ou créez une sauvegarde complète avec les photos disponibles et les données privées de votre cuisine.

Dans Sauvegardes, exportez vos recettes et Ma cuisine. Vous pouvez enregistrer le fichier JSON dans iCloud Drive ou le partager vers Google Drive si cette option est disponible. Chaque export crée une copie à restaurer plus tard, même si la synchronisation Nextcloud est activée.

Pour quitter Nextcloud en emportant vos recettes et leurs photos, choisissez **Réglages → Compte → Passer en mode local → Copier et passer en local**. Gardez la connexion jusqu’à la fin du téléchargement. Les recettes déjà présentes en local sont conservées. Vous pouvez ensuite activer iCloud sur iOS ou exporter une sauvegarde JSON vers Google Drive sur Android.

Sur iPhone et iPad, activez **Réglages → Compte → Synchroniser avec iCloud** sur chaque appareil connecté au même compte Apple. AvoCook synchronise vos recettes personnelles et leurs photos, vos catégories et favoris, le planning, les stocks, les notes, la cave, vos courses personnelles et vos préférences de rappel quand l’app est ouverte. Les changements sont aussi récupérés au retour dans l’app. Si vous passez à une bibliothèque Nextcloud Cookbook, iCloud se met en pause. Les listes partagées Firebase et Pantry continuent à se synchroniser avec leurs services respectifs.

La communauté et les listes partagées utilisent Firebase, avec une session anonyme au démarrage. Les imports web, la recherche de produits et l’assistant facultatif contactent leurs services respectifs. La reconnaissance vocale utilise un moteur local compatible, sans relais dans le cloud.

[README](README.md)
