# Guida alla cucina

Le quattro schede sono Ricette, Pasti, Scorte e Spesa. La Community è in cima a Ricette e la cantina in Scorte; entrambe possono avere una scheda propria in Impostazioni › Aspetto, dove scegli anche il colore dell'app. Gli schermi grandi possono usare navigazione laterale e viste a colonne, tenendo conto della dimensione del testo. Gli iPhone compatibili usano controlli Liquid Glass nativi.

## Organizza una ricetta

Nell'editor, inserisci la quantità a parte, per esempio `250 g`. Usa lo stesso nome di gruppo per gli ingredienti che vanno insieme, come Impasto o Salsa. Aggiungi gli utensili e collega a ogni passaggio ciò che serve. Le etichette compaiono nella ricetta e nella modalità di cottura. Puoi aggiungere un ingrediente o un utensile direttamente dal passaggio. **Aggiungi e collega** lo salva nella ricetta e lo associa al passaggio corrente.

Con Nextcloud Cookbook, le quantità si sincronizzano come parte del testo degli ingredienti. I campi separati, i gruppi e i collegamenti restano sul dispositivo e sono inclusi nelle esportazioni JSON e nei backup di AvoCook.

## Markdown

Nei testi delle ricette puoi usare `**grassetto**`, `*corsivo*` e link come `[https://example.com](https://example.com)`. Markdown è facoltativo: puoi anche scrivere testo normale.

## Tieni d’occhio le scorte

Apri Scorte e aggiungi alimenti a frigo, dispensa o congelatore. Inserisci nome, quantità e data sulla confezione. Un codice a barre può completare i dati disponibili. Attiva i promemoria se vuoi; puoi annullare un alimento segnato come consumato. Per condividere l’inventario con la famiglia, apri le opzioni in cima all’elenco e scegli Nextcloud Pantry: ogni posto viene associato a un inventario di Pantry e le modifiche passano in entrambe le direzioni. I prodotti utilizzati restano in Pantry a zero, in «Finiti in Pantry», per aggiungerli alla lista della spesa.

## Pianifica oggi e la settimana

Apri Pasti per vedere Oggi o scegliere una settimana. Aggiungi ricetta, pasto semplice, avanzi o uscita. Scegli giorno, pranzo o cena e porzioni. Tocca un pasto per modificarlo o tienilo premuto per trascinarlo su un giorno visibile. Segna i pasti consumati per conservarli nella cronologia.

Dal piano, controlla gli ingredienti proposti e scegli cosa comprare. Confronta le quantità con le scorte effettive. Avanzi e uscite non aggiungono acquisti. In locale, aggiornare la settimana conserva le aggiunte manuali e le altre settimane.

## Cucina passo dopo passo

Apri una ricetta in modalità cucina, segui i passaggi, consulta gli ingredienti e imposta un timer. I timer continuano lasciando la schermata. I comandi vocali facoltativi richiedono permessi e un motore locale compatibile.

## Idee per tutti i giorni

Cerca idee con gli ingredienti disponibili. Per i prodotti stagionali scegli zona e mese, poi alimenti per cercare ricette o fare la spesa. Conversioni e sostituzioni per dolci sono negli strumenti.

## Assistente frigo facoltativo

L’assistente facoltativo usa il fornitore e la chiave API configurati. Inserisci ingredienti o analizza una foto, correggi la lista e richiedi una bozza. Aprila nell’editor per controllarla e salvarla. Scorte e spesa non vengono modificate automaticamente.

## Il tuo ricettario illustrato

Apri lo strumento del ricettario, inserisci un titolo e scegli fino a 50 ricette. Conferma ed esporta il PDF. Include foto locali e Nextcloud disponibili, senza note private. Puoi condividere o stampare il file.

## La spesa, da soli o insieme

In Spesa, apri il selettore della modalità. Mantieni una lista locale, crea o raggiungi una lista AvoCook o scegli una lista domestica Nextcloud Pantry. Gli articoli vengono trasferiti al cambio. Attiva le notifiche AvoCook per seguire i cambiamenti degli altri partecipanti. Promemoria Apple è facoltativo su iOS.

## La tua cantina

Apri Scorte e scegli Cantina. Aggiungi un vino scansionando l'etichetta, il codice a barre o un adesivo QR di AvoCook, da una fattura in foto o PDF, da un foglio di calcolo salvato in CSV, oppure a mano. Etichette e fatture vengono lette sul telefono; controlla i campi segnalati «controlla» prima di salvare. AvoCook riconosce la denominazione, compila regione, vitigni e finestra di invecchiamento dal suo catalogo integrato e ordina le bottiglie per fase: da conservare, pronto, all'apice, da bere presto. Ogni dato si può correggere. Apri una bottiglia, aggiungi una nota di degustazione, stampa adesivi QR o esporta la cantina come foglio di calcolo. I promemoria ti dicono quali bottiglie bere quest'anno e quando i vini raggiungono l'apice.

## Abbinamenti cibo e vino

Sotto ogni pasto previsto, AvoCook propone una bottiglia della tua cantina con il motivo. Toccala per vedere le altre possibilità. Questi abbinamenti sono calcolati sul telefono, senza IA. Con una chiave IA puoi anche fare domande tue al sommelier; scegli cosa può leggere e vedi il testo esatto prima dell'invio. Per una chiave gratuita, segui [Aggiungere un'IA gratuita](AI_GUIDE.md).

## Dati e connessioni

Le ricette funzionano in locale senza creare un account. Collega Nextcloud Cookbook per sincronizzarle con il tuo server. Per impostazione predefinita l’elenco delle ricette viene aggiornato da Nextcloud ogni minuto mentre l’app è aperta; in Impostazioni → Avanzate → Archiviazione e manutenzione puoi allungare l’intervallo o disattivare l’aggiornamento automatico e usare il pulsante di aggiornamento o trascinare per aggiornare. Piano dei pasti, scorte e note private sono separati per account. Restano sul dispositivo, a meno che tu non attivi la sincronizzazione della cucina con il tuo server Nextcloud o degli inventari con Pantry. Esporta solo le ricette o crea un backup completo con foto disponibili e dati privati della cucina.

Dalla schermata dei backup, esporta le ricette e La mia cucina. Salva il file JSON su iCloud Drive o condividilo su Google Drive, se disponibile. Ogni esportazione crea una copia da ripristinare in seguito, anche con la sincronizzazione Nextcloud attiva.

Comunità e liste condivise usano Firebase, con una sessione anonima all’avvio. Importazione web, ricerca prodotti e assistente facoltativo contattano i rispettivi servizi. La voce usa un motore locale compatibile, senza passare al cloud.

Copia ricette e foto di Nextcloud prima di passare alla modalità locale. Su iPhone e iPad puoi sincronizzare ricette, menu, spesa personale e La mia cucina con iCloud.

[README](README.md)
