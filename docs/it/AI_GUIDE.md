# Aggiungere un'IA gratuita ad AvoCook

AvoCook funziona senza IA: ricette, cantina, abbinamenti cibo e vino, lettura di etichette e fatture avvengono sul telefono. Una chiave IA aggiunge due cose: importare una ricetta dalla foto di un piatto o da un testo libero, e fare domande tue al sommelier.

AvoCook non ha un proprio account IA: usi **la tua** chiave, del fornitore che preferisci. Diversi fornitori offrono un piano gratuito.

## Configurare una chiave

1. Apri **Impostazioni › Assistente ricette** ed espandi **Configura l'assistente**.
2. Scegli un fornitore e tocca **Crea una chiave**. Accedi al sito del fornitore.
3. Crea una chiave API e copiala.
4. Tornato in AvoCook, tocca la scheda del fornitore (compare un segno di spunta) e incolla la chiave in **Chiave API**. Lascia **Modello** su Automatico.
5. Provala: apri **Scorte › Cantina › Sommelier** e chiedi «Quale bottiglia apro stasera?».

La chiave è conservata nell'archivio sicuro del telefono (Portachiavi o Keystore). Non viene mai sincronizzata, salvata nei backup né inviata ad AvoCook.

## Quale fornitore?

| Fornitore | Piano gratuito | Da sapere |
| --- | --- | --- |
| [Google Gemini](https://aistudio.google.com/apikey) | Sì, in Google AI Studio | Crea una chiave in Google AI Studio. Le quote dipendono dal tuo account. Legge le foto. |
| [Mistral](https://console.mistral.ai/api-keys) | Sì, piano «Experiment» | Fornitore francese, pensato per provare. Può essere richiesta una verifica telefonica. |
| [Groq](https://console.groq.com/keys) | Sì | Modelli aperti molto veloci. Alcuni leggono le foto. |

I piani gratuiti cambiano spesso: la pagina del fornitore fa fede per limiti e condizioni. Se vedi «quota superata», aspetta un po' o prova un altro fornitore.

## Privacy

- Con i piani gratuiti **i fornitori possono usare le tue richieste per migliorare i loro modelli**. Non inviare nulla che vuoi tenere privato.
- AvoCook invia solo ciò che serve alla richiesta. Per il sommelier: i vini ancora in cantina (nome, colore, annata, numero, fase), il piatto se c'è, e la tua domanda. Pasti previsti, note e prezzi vengono inviati solo se li attivi in **Cosa può leggere il sommelier**.
- **Vedi cosa viene inviato** mostra il testo esatto prima di chiedere.
- Il sommelier può consigliare solo bottiglie della tua cantina: qualsiasi altra bottiglia citata dall'IA viene rimossa prima che tu veda la risposta.

## Senza chiave

Gli abbinamenti sotto i pasti previsti, l'elenco del sommelier, le finestre di invecchiamento e i promemoria funzionano offline, senza IA. Anche la scansione di una pagina di libro o di un PDF avviene sul telefono.

[Guida alla cucina](GUIDE.md) · [Privacy](PRIVACY.md) · [Dati della cantina](../CELLAR.md)
