# Tilføj en gratis AI til AvoCook

AvoCook virker uden AI: Opskrifter, vinkælder, mad og vin samt læsning af etiketter og fakturaer kører på din telefon. En AI-nøgle giver to ekstra ting: import af en opskrift fra et billede af en ret eller en fri tekst, og dine egne spørgsmål til sommelieren.

AvoCook har ingen egen AI-konto: Du bruger **din** nøgle hos den udbyder, du vælger. Flere udbydere har en gratis plan.

## Opsæt en nøgle

1. Åbn **Indstillinger › Opskriftsassistent**, og fold **Opsæt assistenten** ud.
2. Vælg en udbyder, og tryk på **Opret en nøgle**. Log ind på udbyderens side.
3. Opret en API-nøgle, og kopiér den.
4. Tilbage i AvoCook trykker du på udbyderens kort (et flueben vises) og indsætter nøglen i **API-nøgle**. Lad **Model** stå på Automatisk.
5. Prøv det: Åbn **Forråd › Vinkælder › Sommelier**, og spørg “Hvilken flaske skal jeg åbne i aften?”.

Nøglen gemmes i telefonens sikre lager (Nøglering eller Keystore). Den synkroniseres, sikkerhedskopieres eller sendes aldrig til AvoCook.

## Hvilken udbyder?

| Udbyder | Gratis plan | Godt at vide |
| --- | --- | --- |
| [Google Gemini](https://aistudio.google.com/apikey) | Ja, i Google AI Studio | Opret en nøgle i Google AI Studio. Kvoterne afhænger af din konto. Læser billeder. |
| [Mistral](https://console.mistral.ai/api-keys) | Ja, planen “Experiment” | Fransk udbyder, beregnet til at prøve ting af. Telefonbekræftelse kan kræves. |
| [Groq](https://console.groq.com/keys) | Ja | Meget hurtige åbne modeller. Nogle læser billeder. |

Gratis planer ændrer sig ofte: Udbyderens side er referencen for grænser og vilkår. Ser du “kvote overskredet”, så vent lidt, eller prøv en anden udbyder.

## Privatliv

- På gratis planer **må udbyderne bruge dine forespørgsler til at forbedre deres modeller**. Send ikke noget, du vil holde privat.
- AvoCook sender kun det, forespørgslen kræver. Til sommelieren: vinene, der stadig er i kælderen (navn, farve, årgang, antal, stadie), retten hvis der er en, og dit spørgsmål. Planlagte måltider, noter og priser sendes kun, hvis du slår dem til under **Hvad sommelieren må læse**.
- **Se, hvad der sendes** viser den præcise tekst, før du spørger.
- Sommelieren kan kun anbefale flasker fra din kælder: Enhver anden flaske, som AI’en nævner, fjernes, før du ser svaret.

## Uden nøgle

Forslagene under dine planlagte måltider, sommelierens liste, lagringsvinduerne og påmindelserne virker offline, uden AI. Scanning af en kogebogsside eller en PDF sker også på telefonen.

[Køkkenguide](GUIDE.md) · [Privatliv](PRIVACY.md) · [Data om vinkælderen](../CELLAR.md)
