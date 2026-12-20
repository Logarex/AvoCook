# Küchenanleitung

Die vier Tabs heißen Rezepte, Mahlzeiten, Vorräte und Einkauf. Die Community steht oben in Rezepte, der Weinkeller in Vorräte; beide können unter Einstellungen › Darstellung einen eigenen Tab bekommen, wo du auch die Farbe der App wählst. Große Bildschirme können eine seitliche Navigation und mehrspaltige Ansichten nutzen; die Schriftgröße wird berücksichtigt. Unterstützte iPhones verwenden native Liquid Glass-Bedienelemente.

## Ein Rezept organisieren

Gib die Menge im Rezepteditor separat ein, zum Beispiel `250 g`. Zutaten, die zusammengehören, erhalten denselben Gruppennamen, etwa Teig oder Soße. Füge Küchenutensilien hinzu und ordne Zutaten und Utensilien den einzelnen Schritten zu. Die Zuordnungen erscheinen im Rezept und im Kochmodus. Zutaten und Küchenutensilien lassen sich auch direkt im Schritt hinzufügen. **Hinzufügen und zuordnen** speichert sie im Rezept und verknüpft sie mit diesem Schritt.

Bei Nextcloud Cookbook werden Mengen als Teil des Zutatentexts synchronisiert. Die separaten Felder, Gruppen und Zuordnungen bleiben auf dem Gerät und sind in JSON-Exporten und AvoCook-Sicherungen enthalten.

## Markdown

Rezepttexte unterstützen `**fett**`, `*kursiv*` und Links wie `[https://example.com](https://example.com)`. Markdown ist optional; einfacher Text funktioniert ebenfalls.

## Vorräte im Blick behalten

In Vorräte Lebensmittel zum Kühlschrank, Vorratsschrank oder Gefrierfach hinzufügen. Name, Menge und Datum auf der Packung eintragen. Ein Strichcode kann verfügbare Produktdaten ergänzen. Ablauf-Erinnerungen sind optional; ein als verbraucht markierter Eintrag lässt sich wiederherstellen. Um den Vorrat mit deinem Haushalt zu teilen, öffne oben in der Liste die Vorratsoptionen und wähle Nextcloud Pantry: Jeder Ort wird einem Pantry-Inventar zugeordnet, Änderungen gehen in beide Richtungen. Verbrauchte Produkte bleiben in Pantry mit null unter „In Pantry aufgebraucht“, damit du sie auf die Einkaufsliste setzen kannst.

## Heute und die Woche planen

In Mahlzeiten Heute oder eine Woche wählen. Ein Rezept, eine einfache Mahlzeit, Reste oder einen Restaurantbesuch hinzufügen. Tag, Mittag- oder Abendessen und Portionen festlegen. Mahlzeiten antippen oder durch Halten auf einen sichtbaren Tag ziehen. Gegessene Mahlzeiten markieren, damit sie im Verlauf erscheinen.

Vom Plan aus die vorgeschlagenen Zutaten prüfen und den Einkauf auswählen. Mengen mit den tatsächlichen Vorräten vergleichen. Reste und Restaurantbesuche erzeugen keinen Einkauf. Im lokalen Modus bleiben manuelle Einträge und andere Wochen beim Aktualisieren erhalten.

## Schritt für Schritt kochen

Ein Rezept im Kochmodus öffnen, Schritte verfolgen, Zutaten einblenden und einen Timer stellen. Timer laufen beim Verlassen des Bildschirms weiter. Optionale Sprachbefehle benötigen Berechtigungen und eine unterstützte lokale Spracherkennung.

## Ideen für den Alltag

Mit vorhandenen Zutaten nach Essensideen suchen. Für Saisonprodukte Gebiet und Monat wählen, dann Lebensmittel für Rezeptideen oder Einkauf auswählen. Umrechnungen und Backalternativen sind in den Werkzeugen zu finden.

## Optionaler Kühlschrank-Assistent

Der optionale Kühlschrank-Assistent nutzt den eingestellten Anbieter und API-Schlüssel. Zutaten eingeben oder ein Foto analysieren, die erkannte Liste korrigieren und einen Entwurf anfordern. Zum Prüfen und Speichern im Rezepteditor öffnen. Vorräte und Einkauf werden nicht automatisch geändert.

## Das eigene bebilderte Kochbuch

Im Kochbuch-Werkzeug einen Titel eingeben und bis zu 50 Rezepte auswählen. Auswahl bestätigen und PDF exportieren. Verfügbare lokale und Nextcloud-Fotos werden übernommen, private Notizen nicht. Die Datei lässt sich teilen oder drucken.

## Allein oder gemeinsam einkaufen

Im Einkauf die Modusauswahl öffnen. Eine lokale Liste behalten, eine geteilte AvoCook-Liste erstellen oder beitreten oder eine Nextcloud Pantry-Haushaltsliste wählen. Artikel werden beim Wechsel übernommen. Für AvoCook-Mitteilungen über Änderungen anderer Teilnehmer die Benachrichtigungen aktivieren. Apple Erinnerungen ist unter iOS optional.

## Dein Weinkeller

Öffne Vorräte und wähle Weinkeller. Füge einen Wein hinzu, indem du sein Etikett, seinen Strichcode oder einen AvoCook-QR-Aufkleber scannst, aus einer Rechnung als Foto oder PDF, aus einer als CSV gespeicherten Tabelle oder von Hand. Etiketten und Rechnungen werden auf dem Telefon gelesen; prüfe die als „bitte prüfen“ markierten Felder vor dem Speichern. AvoCook erkennt die Herkunft, füllt Region, Rebsorten und Trinkfenster aus seinem eingebauten Katalog aus und sortiert deine Flaschen nach Stadium: lagern, trinkreif, auf dem Höhepunkt, bald trinken. Jede Angabe lässt sich korrigieren. Öffne eine Flasche, schreibe eine Verkostungsnotiz, drucke QR-Aufkleber oder exportiere den Keller als Tabelle. Erinnerungen sagen dir, welche Flaschen du dieses Jahr trinken solltest und wann Weine ihren Höhepunkt erreichen.

## Wein zum Essen

Unter jeder geplanten Mahlzeit schlägt AvoCook eine Flasche aus deinem Keller vor, mit Begründung. Tippe darauf, um weitere Möglichkeiten zu sehen. Diese Empfehlungen werden auf dem Telefon berechnet, ohne KI. Mit einem KI-Schlüssel kannst du dem Sommelier auch eigene Fragen stellen; du wählst, was er lesen darf, und siehst den genauen Text vor dem Senden. Für einen kostenlosen Schlüssel folge [Kostenlose KI hinzufügen](AI_GUIDE.md).

## Daten und Verbindungen

Rezepte funktionieren lokal ohne Konto. Nextcloud Cookbook verbindet die Rezeptsammlung mit dem eigenen Server. Standardmäßig wird die Rezeptliste jede Minute von Nextcloud aktualisiert, solange die App geöffnet ist; unter Einstellungen → Erweitert → Speicher und Wartung lässt sich dieser Abstand verlängern oder die automatische Aktualisierung ausschalten, um stattdessen die Aktualisieren-Taste oder Ziehen zum Aktualisieren zu verwenden. Planung, Vorräte und private Notizen werden nach Konto getrennt gespeichert. Sie bleiben auf dem Gerät, sofern du nicht die Küchensynchronisierung mit deinem Nextcloud-Server oder die Inventarsynchronisierung mit Pantry aktivierst. Nur Rezepte exportieren oder eine vollständige Küchensicherung mit verfügbaren Fotos und privaten Daten erstellen.

Exportieren Sie auf dem Sicherungsbildschirm Rezepte und Meine Küche. Speichern Sie die JSON-Datei in iCloud Drive oder teilen Sie sie mit Google Drive, falls verfügbar. Jeder Export erstellt eine Kopie, die Sie auch bei aktiver Nextcloud-Synchronisierung später wiederherstellen können.

Community und geteilte Listen nutzen Firebase, einschließlich einer anonymen Sitzung beim Start. Webimporte, Produktsuche und der optionale Assistent kontaktieren ihre jeweiligen Dienste. Die Spracherkennung verwendet eine unterstützte lokale Engine ohne Cloud-Ersatz.

Kopiere deine Nextcloud-Rezepte und Fotos vor dem Wechsel in den lokalen Modus. Auf iPhone und iPad kannst du Rezepte, Speisepläne, persönliche Einkäufe und Meine Küche mit iCloud synchronisieren.

[README](README.md)
