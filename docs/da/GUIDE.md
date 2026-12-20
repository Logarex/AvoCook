# Køkkenvejledning

De fire faner er Opskrifter, Måltider, Forråd og Indkøb. Fællesskab ligger øverst i Opskrifter og vinkælderen i Forråd; begge kan få deres egen fane under Indstillinger › Udseende, hvor du også vælger appens farve. Store skærme kan bruge sidenavigation og kolonnevisning, der tager hensyn til tekststørrelsen. Understøttede iPhones bruger native Liquid Glass-knapper.

## Organisér en opskrift

Skriv mængden i et separat felt, for eksempel `250 g`. Brug samme gruppenavn for ingredienser, der hører sammen, som Dej eller Sauce. Tilføj redskaber, og vælg, hvilke ingredienser og redskaber du skal bruge ved hvert trin. Mærkerne vises i opskriften og i tilberedningstilstand. Du kan også tilføje en ingrediens eller et redskab direkte fra trinnet. **Tilføj og tilknyt** gemmer det i opskriften og knytter det til det aktuelle trin.

Med Nextcloud Cookbook synkroniseres mængderne som en del af ingrediensteksten. Separate felter, grupper og tilknytninger gemmes på enheden og følger med AvoCooks JSON-eksporter og sikkerhedskopier.

## Markdown

I opskriftstekster kan du bruge `**fed**`, `*kursiv*` og links som `[https://example.com](https://example.com)`. Markdown er valgfrit; almindelig tekst fungerer også.

## Hold styr på dine madvarer

Åbn Forråd, og tilføj madvarer til køleskab, skab eller fryser. Angiv navn, mængde og datoen på pakken. En stregkode kan udfylde tilgængelige varedata. Slå påmindelser til, hvis du ønsker det; en vare markeret som brugt kan gendannes. For at dele lageret med din husstand skal du åbne indstillingerne øverst på listen og vælge Nextcloud Pantry: hvert sted knyttes til et Pantry-lager, og ændringer går begge veje. Brugte varer bliver i Pantry med nul under “Brugt op i Pantry”, så du kan føje dem til indkøbslisten.

## Planlæg i dag og resten af ugen

Åbn Måltider for at se I dag eller vælge en uge. Tilføj en opskrift, et enkelt måltid, rester eller et restaurantbesøg. Vælg dag, frokost eller aftensmad og portioner. Tryk for at redigere, eller hold og træk måltidet til en synlig dag. Marker spiste måltider for at gemme dem i historikken.

Gennemgå ingredienserne fra madplanen, og vælg, hvad du vil købe. Tjek mængder mod dit faktiske forråd. Rester og restaurantbesøg tilføjer ikke indkøb. I lokal tilstand bevares manuelle varer og andre uger ved opdatering.

## Lav mad trin for trin

Åbn en opskrift i madlavningstilstand, følg trinene, se ingredienser og indstil en timer. Timere fortsætter, når du forlader skærmen. Valgfrie stemmekommandoer kræver tilladelse og en understøttet lokal talemotor.

## Idéer til hverdagen

Søg efter idéer med de ingredienser, du har. Vælg område og måned for sæsonvarer, og marker varer til opskrifter eller indkøb. Omregninger og erstatninger til bagning findes blandt værktøjerne.

## Valgfri køleskabsassistent

Den valgfrie assistent bruger din valgte udbyder og API-nøgle. Indtast ingredienser eller analyser et foto, ret listen, og bed om et udkast. Åbn det i editoren for at tjekke og gemme. Forråd og indkøb ændres ikke automatisk.

## Din egen illustrerede kogebog

Åbn kogebogsværktøjet, angiv en titel, og vælg op til 50 opskrifter. Bekræft, og eksporter PDF-filen. Tilgængelige lokale fotos og Nextcloud-fotos medtages, men ikke private noter. Del eller udskriv filen.

## Indkøb alene eller sammen

Åbn valg af tilstand i Indkøb. Behold en lokal liste, opret eller tilslut en delt AvoCook-liste, eller vælg en husstandsliste fra Nextcloud Pantry. Varer følger med ved skift. Aktiver AvoCook-beskeder for at følge andres ændringer. Apple Påmindelser er valgfrit på iOS.

## Din vinkælder

Åbn Forråd, og vælg Vinkælder. Tilføj en vin ved at scanne etiketten, stregkoden eller en AvoCook-QR-mærkat, fra en faktura som billede eller PDF, fra et regneark gemt som CSV, eller ved at skrive den ind. Etiketter og fakturaer læses på din telefon; tjek felterne markeret “tjek venligst”, før du gemmer. AvoCook genkender appellationen, udfylder region, druer og lagringsvindue fra sit indbyggede katalog og sorterer dine flasker efter stadie: gem, klar, på sit højdepunkt, drik snart. Alle tal kan rettes. Åbn en flaske, skriv en smagsnote, udskriv QR-mærkater, eller eksportér kælderen som regneark. Påmindelser fortæller dig, hvilke flasker der skal drikkes i år, og hvornår vine når deres højdepunkt.

## Mad og vin

Under hvert planlagt måltid foreslår AvoCook en flaske fra din kælder med en begrundelse. Tryk på den for at se andre muligheder. Forslagene beregnes på din telefon, uden AI. Med en AI-nøgle kan du også stille sommelieren dine egne spørgsmål; du vælger, hvad den må læse, og ser den præcise tekst, før den sendes. Følg [Tilføj en gratis AI](AI_GUIDE.md) for at få en gratis nøgle.

## Dine data og forbindelser

Opskrifter fungerer lokalt uden at oprette en konto. Forbind Nextcloud Cookbook for at synkronisere dem med din server. Som standard opdateres opskriftslisten fra Nextcloud hvert minut, mens appen er åben; under Indstillinger → Avanceret → Lagring og vedligeholdelse kan du forlænge intervallet eller slå automatisk opdatering fra og i stedet bruge opdateringsknappen eller trække ned for at opdatere. Madplan, lager og private noter gemmes separat for hver konto. De bliver på enheden, medmindre du slår køkkensynkronisering med din Nextcloud-server eller lagersynkronisering med Pantry til. Eksporter kun opskrifter, eller lav en komplet sikkerhedskopi med tilgængelige fotos og private køkkendata.

Eksportér opskrifter og Mit køkken fra skærmen til sikkerhedskopiering. Gem JSON-filen i iCloud Drive, eller del den til Google Drive, hvis det er tilgængeligt. Hver eksport opretter en kopi, som du kan gendanne senere, også når Nextcloud-synkronisering er slået til.

Fællesskab og delte lister bruger Firebase med en anonym session ved opstart. Webimport, varesøgning og den valgfrie assistent bruger deres respektive tjenester. Talegenkendelse bruger en understøttet lokal motor uden cloud-reserve.

Kopiér dine Nextcloud-opskrifter og billeder, før du skifter til lokal tilstand. På iPhone og iPad kan du synkronisere opskrifter, madplaner, personlige indkøb og Mit køkken med iCloud.

[README](README.md)
