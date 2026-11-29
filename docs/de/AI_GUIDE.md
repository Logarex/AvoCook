# Eine kostenlose KI zu AvoCook hinzufügen

AvoCook funktioniert ohne KI: Rezepte, Weinkeller, Wein zum Essen, das Lesen von Etiketten und Rechnungen laufen auf deinem Telefon. Ein KI-Schlüssel bringt zwei Extras: ein Rezept aus einem Gerichtsfoto oder freiem Text importieren und dem Sommelier eigene Fragen stellen.

AvoCook hat kein eigenes KI-Konto: Du nutzt **deinen** Schlüssel beim Anbieter deiner Wahl. Mehrere Anbieter haben einen kostenlosen Tarif.

## In 2 Minuten

1. Öffne **Einstellungen › Rezeptassistent** und klappe **Kostenlose KI in 2 Minuten hinzufügen** auf.
2. Wähle einen Anbieter und tippe auf **Schlüssel erstellen**. Melde dich auf der Seite des Anbieters an.
3. Erstelle einen API-Schlüssel und kopiere ihn.
4. Zurück in AvoCook tippst du auf die Karte des Anbieters (ein Häkchen erscheint) und fügst den Schlüssel unter **API-Schlüssel** ein. Lass **Modell** auf Automatisch.
5. Probiere es aus: Öffne **Vorräte › Weinkeller › Sommelier** und frage „Welche Flasche soll ich heute Abend öffnen?“.

Der Schlüssel liegt im sicheren Speicher des Telefons (Schlüsselbund oder Keystore). Er wird nie synchronisiert, gesichert oder an AvoCook gesendet.

## Welcher Anbieter?

| Anbieter | Kostenloser Tarif | Gut zu wissen |
| --- | --- | --- |
| [Google Gemini](https://aistudio.google.com/apikey) | Ja, in Google AI Studio | Schnell und großzügig. Deine Limits stehen in AI Studio. Liest Fotos. |
| [Mistral](https://console.mistral.ai/api-keys) | Ja, Tarif „Experiment“ | Französischer Anbieter, zum Ausprobieren gedacht. Eine Telefonbestätigung kann verlangt werden. |
| [Groq](https://console.groq.com/keys) | Ja | Sehr schnelle offene Modelle. Manche lesen Fotos. |

Kostenlose Tarife ändern sich oft: Maßgeblich für Limits und Bedingungen ist die Seite des Anbieters. Bei „Kontingent überschritten“ warte etwas oder probiere einen anderen Anbieter.

## Privatsphäre

- In kostenlosen Tarifen **dürfen Anbieter deine Anfragen nutzen, um ihre Modelle zu verbessern**. Sende nichts, was privat bleiben soll.
- AvoCook sendet nur, was die Anfrage braucht. Für den Sommelier: die Weine, die noch im Keller sind (Name, Farbe, Jahrgang, Anzahl, Stadium), das Gericht, falls vorhanden, und deine Frage. Geplante Mahlzeiten, Notizen und Preise werden nur gesendet, wenn du sie unter **Was der Sommelier lesen darf** einschaltest.
- **Ansehen, was gesendet wird** zeigt den genauen Text, bevor du fragst.
- Der Sommelier kann nur Flaschen aus deinem Keller empfehlen: Jede andere Flasche, die die KI nennt, wird entfernt, bevor du die Antwort siehst.

## Ohne Schlüssel

Die Empfehlungen unter deinen geplanten Mahlzeiten, die Liste des Sommeliers, die Trinkfenster und die Erinnerungen funktionieren offline, ohne KI. Das Scannen einer Kochbuchseite oder eines PDFs läuft ebenfalls auf dem Telefon.

[Küchen-Anleitung](GUIDE.md) · [Datenschutz](PRIVACY.md) · [Daten des Weinkellers](../CELLAR.md)
