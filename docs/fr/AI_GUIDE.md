# Ajouter une IA gratuite à AvoCook

AvoCook fonctionne sans IA : recettes, cave, accords mets et vins, lecture d’étiquettes et de factures se font sur votre téléphone. Une clé d’IA ajoute deux choses : importer une recette depuis la photo d’un plat ou un texte libre, et poser vos propres questions au sommelier.

AvoCook n’a pas de compte d’IA : vous utilisez **votre** clé, chez le fournisseur de votre choix. Plusieurs fournisseurs proposent une offre gratuite.

## Configurer une clé

1. Ouvrez **Réglages › Assistant de recettes** et dépliez **Configurer l'assistant**.
2. Choisissez un fournisseur et touchez **Créer une clé**. Connectez-vous sur le site du fournisseur.
3. Créez une clé d’API et copiez-la.
4. De retour dans AvoCook, touchez la carte du fournisseur (une coche apparaît), puis collez la clé dans **Clé API**. Laissez **Modèle** sur Automatique.
5. Essayez : ouvrez **Réserves › Cave › Sommelier** et demandez « Quelle bouteille ouvrir ce soir ? ».

La clé est gardée dans le stockage sécurisé du téléphone (Trousseau ou Keystore). Elle n’est jamais synchronisée, sauvegardée ni envoyée à AvoCook.

## Quel fournisseur ?

| Fournisseur | Offre gratuite | Bon à savoir |
| --- | --- | --- |
| [Google Gemini](https://aistudio.google.com/apikey) | Oui, dans Google AI Studio | Créez une clé dans Google AI Studio. Les quotas dépendent de votre compte. Lit les photos. |
| [Mistral](https://console.mistral.ai/api-keys) | Oui, offre « Experiment » | Fournisseur français, offre faite pour essayer. Une vérification par téléphone peut être demandée. |
| [Groq](https://console.groq.com/keys) | Oui | Modèles ouverts très rapides. Certains lisent les photos. |

Les offres gratuites changent souvent : la page du fournisseur fait foi pour les limites et les conditions. Si vous voyez « quota dépassé », patientez un peu ou essayez un autre fournisseur.

## Vie privée

- Avec les offres gratuites, **les fournisseurs peuvent utiliser vos requêtes pour améliorer leurs modèles**. N’envoyez rien que vous voulez garder privé.
- AvoCook n’envoie que ce dont la demande a besoin. Pour le sommelier : les vins encore dans votre cave (nom, couleur, millésime, nombre, stade), le plat s’il y en a un, et votre question. Les repas prévus, les notes et les prix ne sont envoyés que si vous les activez dans **Ce que le sommelier peut lire**.
- **Voir ce qui est envoyé** affiche le texte exact avant de demander.
- Le sommelier ne peut recommander que des bouteilles de votre cave : toute autre bouteille citée par l’IA est retirée avant que vous voyiez la réponse.

## Sans clé

Les accords sous vos repas prévus, la liste d’accords du sommelier, les fenêtres de garde et les rappels fonctionnent sans connexion, sans IA. Le scan d’une page de livre ou d’un PDF se fait aussi sur le téléphone.

[Guide de la cuisine](GUIDE.md) · [Confidentialité](PRIVACY.md) · [Données de la cave](../CELLAR.md)
