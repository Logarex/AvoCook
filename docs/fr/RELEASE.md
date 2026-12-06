# Préparer une publication

## Préparer la version

Gardez app.json, package.json, package-lock.json et store/release.json cohérents. Vérifiez le numéro de build iOS et le code de version Android. Actualisez les nouveautés dans les six langues ; les descriptions permanentes présentent l’application sans annonce de version.

## Contrôles automatiques

```sh
npm ci
npm ci --prefix notification-relay
npm run typecheck
npm run lint -- --max-warnings=0
npm test
npm test --prefix notification-relay
npm run store:check
node tools/scripts/build-site.mjs
npx expo export --platform ios --platform android --output-dir dist/app
```

## Vérifications sur appareil

Testez les recettes locales hors ligne, les imports web, la synchronisation et les images Nextcloud Cookbook, les trois modes de courses, Rappels Apple, les notifications partagées avec un destinataire verrouillé, les codes-barres, les rappels de péremption, les autorisations vocales, la restauration des minuteurs, les photos des PDF et les sauvegardes. Vérifiez petits écrans, tablettes, grands textes et les deux thèmes.

Depuis la 6.0, vérifiez aussi : les quatre onglets par défaut, les palettes dans les deux thèmes, le choix et le masquage des onglets (les balayages suivent la barre), la Communauté depuis Recettes ; la cave avec une photo d’étiquette (droite et de biais), un code-barres de vin, une facture en photo et en PDF, un CSV d’Excel et d’une autre appli de cave, des étiquettes QR imprimées puis scannées ; l’ouverture d’une bouteille sur deux appareils avec la synchro de Ma cuisine ; l’accord sous un repas prévu ; le sommelier avec des clés gratuites Gemini, Mistral et Groq, avec et sans repas, notes et prix ; les rappels de la cave.

## Compiler et envoyer

Recompilez après un changement de dépendance native ou d’autorisation. Les textes des boutiques sont préparés séparément des binaires. Suivez le guide des boutiques pour leur envoi et vérifiez la destination et la version.

```sh
npm run store:prepare
npx eas build --platform all --profile production
```

[Store / Fastlane](../../store/README.md) · [Privacy](PRIVACY.md) · [Notifications](../../docs/NOTIFICATIONS.md)
