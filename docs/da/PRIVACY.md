# Privatliv og data

Opdateret: 6. december 2026. AvoCook indeholder ikke reklamer eller analyseværktøjer. Nogle funktioner bruger de netværkstjenester, der er beskrevet her.

## Mit køkken, stemme og lokale påmindelser

Madplaner, lager, datoer, personlige vurderinger, noter, kostmærker, menuer og historik gemmes lokalt og adskilt efter opskriftskonto. Private noter offentliggøres ikke og indgår ikke i PDF-kogebøger. Den fulde køkkensikkerhedskopi indeholder disse oplysninger og opskrifter; den normale opskriftssikkerhedskopi indeholder ikke køkkendata.

Valgfrie madlavningskommandoer kræver tilladelser til mikrofon og talegenkendelse. Der bruges kun understøttet lokal genkendelse uden netværksalternativ. AvoCook gemmer hverken lyd eller transskriptioner. Lytning stopper, når madlavningstilstanden lukkes, eller appen går i baggrunden.

Valgfrie lagerpåmindelser planlægges på enheden. Varenavne kan vises på låseskærmen efter systemindstillingerne. Genererede ingredienser bruger den valgte indkøbstilstand, herunder aktiveret deling eller synkronisering med Apple-påmindelser.

Automatiske sikkerhedskopier gemmer op til syv daglige kopier af dine opskrifter og Mit køkken i appens eget lager på enheden; de uploades ikke og følger enhedens indstillinger for sikkerhedskopiering. Billeder, der kun ligger på enheden, kommer med; onlinebilleder forbliver links. Du kan slå dem fra under Mit køkken > Sikkerhedskopi.

Med en Nextcloud-konto gemmer den valgfri synkronisering af Mit køkken måltider, lager, dagbogsnoter, menuer og madpræferencer i `AvoCook/kitchen.json` i dine Nextcloud-filer og udveksles direkte med din server ligesom opskrifter. Kørende timere, påmindelsesindstillinger og id’er for indkøbsgrupper bliver på hver enhed. Når du slår den fra, bliver filen på serveren, indtil du sletter den.

På iPhone læser I dag-widgetten et kort resumé (dagens måltider, nogle varer der skal bruges snart og antal varer at købe) fra appgruppens delte lager på enheden. Titler, beskrivelser og nøgleord for gemte opskrifter indekseres lokalt i Spotlight; indekset slettes, når du logger ud. Madlavningstimere kan vises som Live Activities på låseskærmen og i Dynamic Island; de startes lokalt uden pushtjeneste.

## Opskrifter, Nextcloud og sikkerhedskopier

Lokale opskrifter og billeder gemmes på enheden. De overføres, når du vælger at synkronisere, dele, eksportere eller udgive dem. Nextcloud Cookbook og Pantry udveksler data direkte med den valgte server. Pantry-kopier og igangværende overførsler gemmes separat for hver Nextcloud-konto. Når du logger ud, kopieres Pantry-varer ikke automatisk til den lokale liste. Med Pantry-lagersynkronisering udveksles dit lager (navne, mængder, datoer, stregkoder og steder) med de valgte Pantry-lagre og er synligt for den husstand; ernæringsoplysninger fra Open Food Facts bliver på enheden.

Nextcloud-loginoplysninger og AI-API-nøgler gemmes i systemets sikre lager via Expo SecureStore. Opskrifter, billeder og almindelige indstillinger bruger SQLite, filer eller appens lager. Dit opdateringsinterval for opskrifter gemmes lokalt sammen med dine andre indstillinger og bliver ikke sendt. iOS kan bevare sikre data efter geninstallation; sikkerhedskopier af enheden kan også gendanne data. Eksportér dine opskrifter, før du afinstallerer.

HTTPS er standard. En server, der udtrykkeligt er sat op med HTTP, overfører loginoplysninger, opskrifter og billeder uden transportkryptering. Appen viser en advarsel ved tilslutning. Eksportfiler kan indeholde billeder og personlige oplysninger: Vælg, hvor du deler dem.

## Firebase, fællesskab og delte lister

AvoCook starter en anonym Firebase-session ved åbning, også i lokal tilstand. Firebase modtager ID’et og de netværksoplysninger, som forbindelsen kræver. Der kræves ikke e-mail eller adgangskode til sessionen.

Fællesskabsopskrifter, forfatternavne, profiler, bedømmelser, anmeldelser og delte indkøbslister bruger Firebase. Udgivne opskrifter er synlige for andre brugere. Alle med en listes kode kan tilmelde sig. Undgå at udgive private oplysninger. Firebase-adgangsregler og opbevaring styres separat fra appen. Udlogning eller lokal sletning fjerner ikke indhold på serveren.

Under Indstillinger > Konto sletter “Slet mine fællesskabsdata” dine udgivne opskrifter, deres uploadede billeder, dit reserverede pseudonym og selve den anonyme Firebase-konto. Dine bedømmelser og anmeldelser forbliver som anonyme bedømmelses- og moderationsdata uden kobling til en identitet. Bruger du fællesskabet igen, oprettes en ny, uafhængig anonym identitet. Forfattere, du blokerer, gemmes kun på din enhed, og deres opskrifter skjules i din visning af fællesskabet.

## Import, AI og oversættelse

Scanning af et opskriftsbillede eller en PDF sker på enheden: Teksten læses af systemet (Apple Vision på iOS, ML Kit på Android) og sættes, hvis enheden tilbyder det, op af dens indbyggede AI (Apple Intelligence eller Gemini Nano). Intet sendes, der kræves ingen konto eller API-nøgle, og billederne gemmes ikke. Kladden gemmes kun, hvis du vælger Gem.

URL-import henter den valgte side direkte fra webstedet. Webstedet modtager sædvanlige oplysninger om netværksanmodningen.

Valgfri AI-import og opskriftsgenerering sender det valgte billede eller den indtastede tekst til udbyderen i Indstillinger med din API-nøgle. Kamera og billedbibliotek kan også bruges til at tilføje lokale billeder. Billeder fra synkroniserede, delte eller udgivne opskrifter kan forlade enheden.

Automatisk oversættelse af fællesskabsopskrifter sender teksten til Google Translate og ved fejl til MyMemory. Din AI-API-nøgle bruges ikke. Hentede opskrifter og vellykkede oversættelser gemmes til læsning offline. Udbyderne behandler anmodninger efter deres egne vilkår og privatlivspolitikker.

Den valgfrie køleskabsassistent sender kun et foto, når du vælger Analysér, og kun de bekræftede ingredienser og synlige ønsker, når du vælger Generér. Fotoet vedhæftes ikke opskriften og gemmes ikke i dataene for Mit køkken. At gemme det redigerbare opskriftsudkast er en separat handling og følger dine normale lager- og synkroniseringsindstillinger. Din udbyder kan opkræve betaling for disse anmodninger.

## Vinkælder og sommelier

Dine vine, kælderbog, smagninger, priser og lagringsvinduer gemmes i Mit køkken på enheden og indgår i sikkerhedskopierne af Mit køkken og i den valgfri synkronisering af Mit køkken med din Nextcloud. Billeder af etiketter og fakturaer læses på enheden og gemmes ikke. Stregkodeopslag sender kun stregkoden til Open Food Facts. Påmindelser fra kælderen er lokale notifikationer.

Den valgfri sommelier sender et kort resumé af vinene, der stadig er i kælderen, den ret, du spørger om, og dit spørgsmål til den AI-udbyder, der er valgt i Indstillinger, med din nøgle. Planlagte måltider, noter og priser sendes kun, hvis du tillader det, og du kan læse den præcise tekst, før den sendes. På gratis planer må udbyderne bruge forespørgsler til at forbedre deres modeller.

## iCloud

Hvis du slår iCloud-synkronisering til på iOS, gemmer AvoCook dine personlige opskrifter og billeder, kategorier og favoritter, madplaner, lager, noter, vinkælder, din personlige indkøbsliste og indstillinger for påmindelser i den private CloudKit-database på din Apple-konto. Apple opbevarer disse data. Tilladelser, push-tokens og igangværende timere bliver på enheden. Når du slår synkroniseringen fra, stopper udvekslingen fra den pågældende enhed. Kopien i iCloud er stadig tilgængelig på andre enheder med den samme konto.

## Apple Påmindelser, opdateringer og diagnostik

Hvis du aktiverer indkøbssynkronisering, læser og skriver den i Apple Påmindelser. Apple kan synkronisere varerne via din konto, også i delte iCloud-lister, afhængigt af dine indstillinger.

Android-installationer via APK tjekker GitHub for nye versioner. Installationer fra en appbutik opdateres via butikken. Åbning af opskrifts-, support- eller udbyderlinks kontakter den valgte destination.

Diagnosen gemmer op til 500 poster i hukommelsen under den aktuelle session. Kendte hemmeligheder skjules. Udvidet privatliv skjuler også URL’er og adresser, men fritekst kan stadig indeholde personlige oplysninger. Læs før deling. Intet sendes automatisk.

## Stregkodesøgning

Stregkodesøgning sender kode og sprog til Open Food Facts. Kamerabilleder, forråd og datoer sendes ikke. Tilgængelige varenavne, mængder, næringsindhold og vurderinger gemmes lokalt med kildeangivelse under ODbL.

## Beskeder om delte indkøbslister

Ved aktiverede beskeder modtager en Cloudflare Workers-relætjeneste enhedens pushtoken og kontrollerer Firebase-identitet og listeadgang. Listerne bliver i Firebase. Cloudflare D1 gemmer tekniske vare-id’er, listeversioner, sprog, installations-id’er og pushtokens, men ikke varenavne. En serveropgave søger efter oversete ændringer med en Google-tjenestekonto med læseadgang. Nextcloud-loginoplysninger sendes ikke.

Generelle beskeder sendes gennem Expo Push og Apple eller Google, også når appen er lukket, uden varenavne. Deaktivering eller udmeldelse af listen fjerner registreringen ved næste forbindelse. Registreringer udløber efter 90 dage uden fornyelse, og leveringsposter slettes efter to dage. Timere og udløbspåmindelser planlægges på enheden.

## Kontakt

Brug [GitHub-projektet](https://github.com/Logarex/AvoCook) eller kontaktknappen i appen.

## Webstedsbesøg og feedback

Webstedet bruger GoatCounter på stats.nephoos.com til at måle besøg. De indsamlede data er beskrevet i dets [privatlivspolitik](https://www.goatcounter.com/help/privacy). Tælleren gælder kun webstedet; appen indeholder ikke brugsstatistik.

Giv feedback i indstillingerne åbner en e-mail eller GitHub-sag med din besked og app- og systemversioner. Du kan læse den før afsendelse. GitHub-sager er offentlige. Diagnoser vedhæftes ikke automatisk.
