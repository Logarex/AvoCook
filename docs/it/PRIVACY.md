# Privacy e dati

Aggiornamento: 6 dicembre 2026. AvoCook non contiene pubblicità né strumenti di analisi. Alcune funzioni usano i servizi di rete descritti qui sotto.

## La mia cucina, voce e promemoria locali

Piani pasti, scorte, date, voti, note personali, etichette alimentari, menu e cronologia sono salvati localmente e separati per account di ricette. Le note private non sono pubblicate né incluse nei libri PDF. Il backup completo della cucina include questi dati e le ricette; il normale backup delle ricette non include i dati della cucina.

I comandi di cucina facoltativi richiedono permessi per microfono e riconoscimento vocale. Si usa solo un riconoscitore locale supportato, senza alternativa di rete. AvoCook non salva audio né trascrizioni. L’ascolto termina uscendo dalla modalità cucina o passando in background.

I promemoria delle scorte facoltativi sono programmati sul dispositivo. I nomi dei prodotti possono apparire sullo schermo bloccato secondo le impostazioni. Gli ingredienti generati usano la modalità spesa scelta, inclusa la condivisione o la sincronizzazione con Promemoria Apple attivate.

I backup automatici conservano fino a sette copie giornaliere delle ricette e di La mia cucina nello spazio dell’app sul dispositivo; non vengono caricati online e seguono le impostazioni di backup del dispositivo. Sono incluse le foto salvate solo sul dispositivo; le immagini online restano link. Puoi disattivarli in La mia cucina > Backup.

Con un account Nextcloud, la sincronizzazione facoltativa di La mia cucina salva pasti, dispensa, note del diario, menu e preferenze alimentari in `AvoCook/kitchen.json` nei tuoi file Nextcloud, scambiato direttamente con il server come le ricette. Timer in corso, impostazioni dei promemoria e identificativi del gruppo della spesa restano su ogni dispositivo. Disattivandola, il file resta sul server finché non lo elimini.

Su iPhone il widget Oggi legge un breve riepilogo (pasti del giorno, alcuni prodotti da consumare e numero di articoli da comprare) dallo spazio condiviso dell’App Group sul dispositivo. Titoli, descrizioni e parole chiave delle ricette salvate vengono indicizzati localmente da Spotlight; l’indice viene cancellato alla disconnessione. I timer possono comparire come Attività in tempo reale nella schermata di blocco e nella Dynamic Island; sono avviati localmente, senza servizio push.

## Ricette, Nextcloud e backup

Le ricette e le foto locali restano sul dispositivo. Vengono trasmesse quando scegli di sincronizzarle, condividerle, esportarle o pubblicarle. Nextcloud Cookbook e Pantry scambiano dati direttamente con il server scelto. Le copie Pantry e i trasferimenti in corso sono separati per account Nextcloud. La disconnessione non copia automaticamente gli articoli Pantry nella lista locale. Con la sincronizzazione dell’inventario Pantry, l’inventario (nomi, quantità, date, codici a barre e posti) viene scambiato con gli inventari Pantry scelti ed è visibile a quella famiglia; i dati nutrizionali di Open Food Facts restano sul dispositivo.

Le credenziali Nextcloud e le chiavi API IA sono conservate nella memoria sicura del sistema tramite Expo SecureStore. Ricette, foto e preferenze ordinarie usano SQLite, file o la memoria dell’app. L’intervallo di aggiornamento delle ricette viene salvato localmente con le altre preferenze e non viene trasmesso. iOS può conservare i dati sicuri dopo una reinstallazione; anche i backup del dispositivo possono ripristinare dati. Esporta le ricette prima di disinstallare.

HTTPS è l’impostazione predefinita. Un server configurato esplicitamente con HTTP trasmette credenziali, ricette e immagini senza cifratura del trasporto. L’app mostra un avviso alla connessione. I file esportati possono contenere foto e dati personali: scegli dove condividerli.

## Firebase, community e liste condivise

AvoCook avvia una sessione Firebase anonima all’apertura, anche in modalità locale. Firebase riceve l’identificatore e le informazioni di rete necessarie alla connessione. Non servono e-mail o password per questa sessione.

Ricette della community, nomi degli autori, profili, valutazioni, segnalazioni e liste condivise usano Firebase. Le ricette pubblicate sono visibili agli altri utenti. Chi possiede il codice di una lista può unirsi. Evita di pubblicare informazioni private. Le regole di accesso e conservazione Firebase sono gestite separatamente dall’app. Disconnettersi o cancellare dati locali non elimina i contenuti remoti.

In Impostazioni > Account, «Elimina i miei dati della community» cancella le ricette pubblicate, le relative foto caricate, lo pseudonimo riservato e lo stesso account anonimo Firebase. Voti e segnalazioni restano come dati anonimi di valutazione e moderazione, senza legame con un’identità. Se userai di nuovo la community verrà creata una nuova identità anonima indipendente. Gli autori bloccati sono salvati solo sul dispositivo e le loro ricette vengono nascoste nella tua community.

## Importazione, IA e traduzione

La scansione di una foto o di un PDF di ricetta avviene sul dispositivo: il testo viene letto dal sistema (Apple Vision su iOS, ML Kit su Android) e, se il dispositivo lo offre, impaginato dalla sua IA integrata (Apple Intelligence o Gemini Nano). Non viene inviato nulla, non servono account né chiavi API e le foto non vengono conservate. La bozza viene salvata solo se scegli Salva.

L’importazione da URL scarica la pagina scelta direttamente dal sito. Il sito riceve le normali informazioni di una richiesta di rete.

L’importazione e la generazione con IA sono facoltative e inviano la foto selezionata o il testo inserito al fornitore configurato nelle Impostazioni, usando la tua chiave API. Fotocamera e libreria foto consentono anche di aggiungere immagini locali. Le immagini delle ricette sincronizzate, condivise o pubblicate possono lasciare il dispositivo.

La traduzione automatica delle ricette della community invia il testo a Google Translate e, in caso di errore, a MyMemory. Non usa la tua chiave API IA. Le ricette caricate e le traduzioni riuscite vengono salvate per la lettura offline. I fornitori elaborano le richieste secondo le proprie condizioni e informative sulla privacy.

L’assistente frigo facoltativo invia una foto solo scegliendo Analizza, poi gli ingredienti confermati e le preferenze visibili solo scegliendo Genera. La foto non viene allegata alla ricetta né salvata nei dati di La mia cucina. Salvare la bozza modificabile è un’azione separata che segue le normali impostazioni di archiviazione e sincronizzazione. Il tuo fornitore può addebitare queste richieste.

## Cantina e sommelier

I tuoi vini, il registro di cantina, le degustazioni, i prezzi e le finestre di invecchiamento sono salvati in La mia cucina sul dispositivo, inclusi nei backup di La mia cucina e nella sincronizzazione facoltativa di La mia cucina con il tuo Nextcloud. Le foto di etichette e fatture vengono lette sul dispositivo e non sono conservate. La ricerca per codice a barre invia solo il codice a Open Food Facts. I promemoria della cantina sono notifiche locali.

Il sommelier facoltativo invia un breve riassunto dei vini ancora in cantina, il piatto di cui chiedi e la tua domanda al fornitore di IA configurato nelle Impostazioni, con la tua chiave. Pasti previsti, note e prezzi vengono inviati solo se lo consenti, e puoi leggere il testo esatto prima dell'invio. Con i piani gratuiti i fornitori possono usare le richieste per migliorare i loro modelli.

## iCloud

Se attivi la sincronizzazione con iCloud su iOS, AvoCook salva le tue ricette personali e le foto, le categorie e i preferiti, i menu, le scorte, le note, la cantina, la lista della spesa personale e le preferenze dei promemoria nel database CloudKit privato del tuo Apple Account. Questi dati sono ospitati da Apple. Le autorizzazioni, i token delle notifiche e i timer in corso rimangono sul dispositivo. Disattivando la sincronizzazione interrompi gli scambi da quel dispositivo. La copia in iCloud rimane disponibile sugli altri dispositivi con lo stesso account.

## Promemoria Apple, aggiornamenti e diagnostica

Se attivata, la sincronizzazione della spesa legge e scrive in Promemoria. Apple può sincronizzare gli articoli tramite il tuo account, comprese le liste iCloud condivise, secondo le impostazioni.

Le installazioni Android tramite APK cercano le versioni su GitHub. Quelle da uno store ricevono gli aggiornamenti dallo store. Aprire un link di ricetta, assistenza o fornitore contatta la relativa destinazione.

La diagnosi conserva fino a 500 voci in memoria per la sessione attuale. I segreti noti sono nascosti. La privacy avanzata nasconde anche URL e indirizzi, ma il testo libero può contenere dati personali. Controlla prima di condividere. Nulla viene inviato automaticamente.

## Ricerca tramite codice a barre

La ricerca per codice a barre invia codice e lingua a Open Food Facts. Immagini della fotocamera, scorte e date non vengono trasmesse. Nomi, quantità, valori nutrizionali e punteggi disponibili sono salvati localmente con attribuzione sotto ODbL.

## Notifiche delle liste condivise

Attivando le notifiche di una lista AvoCook, un relè Cloudflare Workers riceve il token push del dispositivo e verifica identità Firebase e accesso alla lista. Le liste restano in Firebase. Cloudflare D1 conserva identificatori tecnici degli articoli, versioni, lingua, identificatori di installazione e token push, senza nomi dei prodotti. Un processo cerca modifiche non segnalate con un account di servizio Google in sola lettura. Non vengono inviate credenziali Nextcloud.

I messaggi generici passano tramite Expo Push e Apple o Google, anche con l’app chiusa, senza nomi dei prodotti. Disattivare le notifiche o lasciare la lista rimuove la registrazione alla connessione successiva. Le registrazioni scadono dopo 90 giorni senza rinnovo; i dati degli invii vengono eliminati dopo due giorni. Timer e promemoria di scadenza sono programmati sul dispositivo.

## Contatti

Usa [il repository GitHub](https://github.com/Logarex/AvoCook) o il pulsante di contatto nell’app.

## Visite al sito e commenti

Il sito usa GoatCounter su stats.nephoos.com per misurare le visite. I dati raccolti sono descritti nella sua [informativa sulla privacy](https://www.goatcounter.com/help/privacy). Il contatore riguarda solo il sito; l'app non include statistiche di utilizzo.

Lascia un commento nelle impostazioni apre un'email o una issue GitHub con il tuo messaggio e le versioni dell'app e del sistema. Puoi controllarlo prima di inviarlo. Le issue di GitHub sono pubbliche. La diagnosi non viene allegata automaticamente.
