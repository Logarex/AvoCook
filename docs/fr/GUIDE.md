# Guide de la cuisine

Les cinq onglets sont Recettes, Ma cuisine, Planning, Communauté et Courses. Les grands écrans peuvent afficher une navigation latérale et des vues en colonnes ; la taille du texte est prise en compte. Les iPhone compatibles utilisent les commandes natives Liquid Glass.

## Markdown

Dans les textes des recettes, utilisez `**gras**`, `*italique*` et des liens comme `[https://example.com](https://example.com)`. Le Markdown reste facultatif : le texte simple fonctionne aussi.

## Gardez un œil sur vos réserves

Ouvrez Ma cuisine et ajoutez un aliment au frigo, au placard ou au congélateur. Indiquez son nom, sa quantité et la date du paquet. Le code-barres peut remplir les informations produit disponibles. Activez les rappels de péremption si vous le souhaitez ; vous pouvez annuler une consommation enregistrée. Pour partager l’inventaire avec votre foyer, ouvrez les options en haut de la liste et choisissez Nextcloud Pantry : chaque rangement est associé à un inventaire Pantry et les changements passent dans les deux sens. Les produits utilisés restent dans Pantry à zéro, dans « Épuisés dans Pantry », pour les ajouter à la liste de courses.

## Préparez vos repas du jour et de la semaine

Ouvrez Planning pour voir Aujourd’hui ou choisir une semaine. Ajoutez une recette, un repas simple, des restes ou une sortie. Choisissez le jour, le déjeuner ou le dîner et les portions. Touchez un repas pour le modifier, ou maintenez-le pour le déplacer vers un jour visible. Marquez les repas mangés pour les retrouver dans l’historique.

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

## Vos données et vos connexions

Les recettes fonctionnent en local sans créer de compte. Connectez Nextcloud Cookbook pour synchroniser les recettes avec votre serveur. Par défaut, la liste des recettes est actualisée depuis Nextcloud toutes les minutes lorsque l’app est ouverte ; dans Réglages → Avancé → Stockage et maintenance, vous pouvez allonger cet intervalle ou désactiver l’actualisation automatique et utiliser le bouton d’actualisation ou le tirer-pour-actualiser. Le planning, les réserves et les notes privées sont séparés par compte. Ils restent sur l’appareil, sauf si vous activez la synchronisation de Ma cuisine avec votre serveur Nextcloud ou celle des inventaires avec Pantry. Exportez seulement les recettes ou créez une sauvegarde complète avec les photos disponibles et les données privées de votre cuisine.

La communauté et les listes partagées utilisent Firebase, avec une session anonyme au démarrage. Les imports web, la recherche de produits et l’assistant facultatif contactent leurs services respectifs. La reconnaissance vocale utilise un moteur local compatible, sans relais dans le cloud.

[README](README.md)
