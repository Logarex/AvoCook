# Confidentialité et données

Mise à jour : 6 décembre 2026. AvoCook ne contient ni publicité ni outil d’analyse. Certaines fonctions utilisent les services réseau décrits ci-dessous.

## Ma cuisine, voix et rappels locaux

Planning, stocks, dates, notes personnelles, indications alimentaires, menus et historique sont conservés localement, séparément pour chaque compte de recettes. Les notes privées sont exclues des publications communautaires et des livres PDF. La sauvegarde complète de Ma cuisine contient ces informations et les recettes ; la sauvegarde habituelle des recettes ne contient pas les données de Ma cuisine.

Les commandes vocales facultatives demandent les autorisations de microphone et de reconnaissance vocale. La reconnaissance utilise uniquement un moteur local compatible, sans relais réseau. AvoCook ne conserve ni son ni transcription. L’écoute cesse en quittant le mode cuisine ou lorsque l’app passe en arrière-plan.

Les sauvegardes automatiques conservent jusqu’à sept copies quotidiennes de vos recettes et de Ma cuisine dans le stockage propre de l’application, sur l’appareil ; elles ne sont pas envoyées en ligne et suivent les réglages de sauvegarde de l’appareil. Les photos stockées uniquement sur l’appareil sont incluses ; les images en ligne restent des liens. Vous pouvez les désactiver dans Ma cuisine > Sauvegarde.

Avec un compte Nextcloud, la synchronisation facultative de Ma cuisine enregistre repas, stock, notes du carnet, menus et préférences alimentaires dans `AvoCook/kitchen.json` de vos fichiers Nextcloud, échangé directement avec votre serveur comme les recettes. Les minuteurs en cours, les réglages de rappels et les identifiants de groupe de courses restent propres à chaque appareil. Désactiver la synchronisation arrête les échanges suivants ; le fichier reste sur votre serveur jusqu’à ce que vous le supprimiez.

Sur iPhone, le widget Aujourd’hui lit un court résumé (repas du jour, quelques produits à consommer et nombre d’articles restant à acheter) dans le stockage partagé de l’App Group, sur l’appareil. Les titres, descriptions et mots-clés des recettes enregistrées sont indexés localement par Spotlight pour la recherche ; l’index est effacé à la déconnexion. Les minuteurs peuvent s’afficher en Live Activities sur l’écran verrouillé et dans la Dynamic Island ; ils sont lancés localement, sans service de notification push.

Les rappels de stocks facultatifs sont programmés sur l’appareil. Les noms des produits peuvent apparaître sur l’écran verrouillé selon les réglages système. Les ingrédients générés utilisent le mode de courses choisi, y compris le partage ou la synchronisation avec Rappels Apple activés.

## Recettes, Nextcloud et sauvegardes

Les recettes et photos locales sont conservées sur votre appareil. Elles sont transmises lorsque vous choisissez de les synchroniser, partager, exporter ou publier. Avec Nextcloud Cookbook ou Pantry, les échanges se font directement avec le serveur choisi. Les copies Pantry et les transferts en cours sont séparés par compte Nextcloud. La déconnexion ne copie pas automatiquement les articles Pantry dans la liste locale. Avec la synchronisation d’inventaire Pantry, votre inventaire (noms, quantités, dates, codes-barres et rangements) est échangé avec les inventaires Pantry choisis et visible par ce foyer ; les informations nutritionnelles d’Open Food Facts restent sur l’appareil.

Les identifiants Nextcloud et les clés API d’IA sont conservés dans le stockage sécurisé du système via Expo SecureStore. Les recettes, photos et préférences ordinaires utilisent SQLite, des fichiers ou le stockage de l’application. Votre intervalle d’actualisation des recettes est stocké localement avec vos autres préférences et n’est pas transmis. iOS peut conserver le stockage sécurisé après une réinstallation ; une sauvegarde de l’appareil peut aussi restaurer des données. Exportez vos recettes avant de désinstaller l’application.

HTTPS est utilisé par défaut. Un serveur configuré explicitement en HTTP transmet identifiants, recettes et images sans chiffrement du transport. L’application affiche un avertissement à la connexion. Les fichiers exportés peuvent contenir des photos et des informations personnelles : choisissez où vous les partagez.

## Firebase, communauté et listes partagées

AvoCook ouvre une session Firebase anonyme au démarrage, y compris en mode local. Firebase reçoit cet identifiant et les informations réseau nécessaires à la connexion. Aucun e-mail ni mot de passe n’est demandé pour cette session.

Les recettes communautaires, noms d’auteurs, profils, notes, signalements et listes partagées utilisent Firebase. Les recettes publiées sont visibles par les autres utilisateurs. Toute personne disposant du code d’une liste peut la rejoindre. Évitez de publier des informations privées. Les règles d’accès et la conservation côté Firebase sont gérées séparément de l’application. Une déconnexion ne supprime pas les contenus distants.

Dans Réglages > Compte, « Supprimer mes données communautaires » efface vos recettes publiées, leurs photos téléversées, votre pseudonyme réservé et le compte Firebase anonyme lui-même. Vos notes et signalements restent comme données anonymes de notation et de modération, sans lien avec une identité. Une nouvelle identité anonyme, sans rapport avec la précédente, est créée si vous revenez dans la communauté. Les auteurs que vous bloquez sont enregistrés uniquement sur votre appareil et leurs recettes sont masquées de votre communauté.

## Importation, IA et traduction

Le scan d’une photo ou d’un PDF de recette se fait sur l’appareil : le texte est lu par le système (Apple Vision sur iOS, ML Kit sur Android) puis, si l’appareil le propose, mis en forme par son IA intégrée (Apple Intelligence ou Gemini Nano). Rien n’est envoyé, aucun compte ni clé API n’est nécessaire, et les photos ne sont pas conservées. Le brouillon n’est enregistré que si vous choisissez Enregistrer.

L’importation par URL télécharge directement la page choisie. Le site reçoit les informations habituelles d’une requête réseau.

L’analyse et la génération par IA, facultatives, transmettent la photo sélectionnée ou le texte saisi au fournisseur configuré dans les Réglages, avec votre clé API. L’accès à l’appareil photo et à la photothèque permet aussi d’ajouter des images locales. Les images de recettes synchronisées, partagées ou publiées peuvent quitter l’appareil.

La traduction automatique des recettes communautaires transmet leur texte à Google Translate, puis à MyMemory en cas d’échec. Elle n’utilise pas votre clé API d’IA. Les recettes déjà chargées et les traductions réussies sont conservées sur l’appareil pour une lecture hors ligne. Ces fournisseurs traitent les requêtes selon leurs propres conditions et politiques de confidentialité.

L’assistant frigo facultatif transmet une photo uniquement avec l’action Analyser, puis les ingrédients confirmés et les contraintes visibles uniquement avec l’action Générer. La photo n’est pas jointe à la recette ni enregistrée dans les données de Ma cuisine. Enregistrer le brouillon modifiable est une action distincte, suivant vos réglages habituels de stockage et de synchronisation. Votre fournisseur peut facturer ces requêtes.

## Cave à vin et sommelier

Vos vins, livre de cave, dégustations, prix et fenêtres de garde sont enregistrés dans Ma cuisine sur l’appareil, inclus dans les sauvegardes de Ma cuisine et dans la synchronisation facultative de Ma cuisine avec votre Nextcloud. Les photos d’étiquettes et de factures sont lues sur l’appareil et ne sont pas conservées. La recherche par code-barres n’envoie que le code-barres à Open Food Facts. Les rappels de la cave sont des notifications locales.

Le sommelier facultatif envoie un court résumé des vins encore dans votre cave, le plat concerné et votre question au fournisseur d’IA configuré dans les Réglages, avec votre clé. Les repas prévus, les notes et les prix ne sont envoyés que si vous l’autorisez, et vous pouvez lire le texte exact avant l’envoi. Avec les offres gratuites, les fournisseurs peuvent utiliser les requêtes pour améliorer leurs modèles.

## iCloud

Si vous activez la synchronisation iCloud sur iOS, AvoCook envoie vos recettes personnelles et leurs photos, catégories et favoris, planning, stocks, notes, cave, liste de courses personnelle et préférences de rappel dans la base CloudKit privée de votre compte Apple. Ces données sont hébergées par Apple. Les autorisations, les jetons de notification et les minuteurs en cours restent sur l’appareil. Désactiver la synchronisation arrête les échanges depuis cet appareil. La copie iCloud reste accessible aux autres appareils connectés au même compte.

## Rappels Apple, mises à jour et diagnostic

Si vous l’activez, la synchronisation des courses lit et écrit dans Rappels. Apple peut synchroniser ces articles via votre compte, notamment les listes iCloud partagées, selon vos réglages.

Les installations Android par APK recherchent les versions sur GitHub. Les installations issues d’une boutique utilisent cette boutique pour les mises à jour. Ouvrir un lien de recette, d’assistance ou de fournisseur contacte le site concerné.

Les diagnostics gardent jusqu'à 500 entrées en mémoire pour la session en cours. Les secrets connus sont masqués. La confidentialité renforcée masque aussi les URL et les adresses, mais du texte libre peut contenir des informations personnelles. Relisez le rapport avant de le partager. Rien n'est envoyé automatiquement.

## Recherche par code-barres

La recherche facultative par code-barres transmet uniquement le code scanné ou saisi et la langue de l’application à Open Food Facts, qui reçoit aussi les informations réseau habituelles comme votre adresse IP. Les images de la caméra restent sur l’appareil. Votre réserve, les lieux de rangement et les dates de péremption ne sont pas transmis. Les noms, quantités, valeurs nutritionnelles et scores provenant d’Open Food Facts sont conservés localement avec attribution sous ODbL ; les scores absents restent vides.

## Notifications de courses partagées

Si vous activez les notifications d’une liste partagée AvoCook, un relais Cloudflare Workers reçoit le jeton push du téléphone et vérifie votre identité Firebase et votre accès à la liste. Les listes restent dans Firebase. Cloudflare D1 conserve les identifiants techniques des éléments, versions de liste, langue, identifiants d’installation et jetons push ; les noms des produits ne sont pas conservés. Une tâche serveur recherche les changements manqués avec un compte Google en lecture seule. Aucun identifiant Nextcloud n’est transmis.

Les messages génériques passent par Expo Push puis Apple ou Google, même lorsque l’application est fermée, sans noms de produits. Désactiver les notifications ou quitter la liste supprime l’inscription lors de la prochaine connexion. Les inscriptions expirent après 90 jours sans renouvellement et les envois sont supprimés après deux jours. Les minuteurs et rappels de péremption sont programmés sur l’appareil.

## Contact

Utilisez [le dépôt GitHub](https://github.com/Logarex/AvoCook) ou le bouton de contact dans l’application.

## Visites du site et retours

Le site utilise GoatCounter sur stats.nephoos.com pour mesurer les visites. Les données collectées sont décrites dans sa [politique de confidentialité](https://www.goatcounter.com/help/privacy). Ce compteur concerne le site ; aucune statistique d'utilisation n'est intégrée à l'application.

Donner mon avis, dans les réglages, ouvre un e-mail ou une issue GitHub avec votre message et les versions de l'app et du système. Vous relisez avant d'envoyer. Les issues GitHub sont publiques. Aucun diagnostic n'est joint automatiquement.
