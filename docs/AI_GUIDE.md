# Add a free AI to AvoCook

AvoCook works without AI: recipes, the cellar, food and wine pairings, label and invoice scans all run on your phone. An AI key adds two extras: importing a recipe from a dish photo or a free text, and asking the sommelier questions in your own words.

AvoCook has no AI account of its own: you use **your** key, from the provider you choose. Several providers have a free plan.

## Set up a key

1. Open **Settings › Recipe assistant** and expand **Set up the assistant**.
2. Choose a provider and tap **Create a key**. Sign in on the provider’s site.
3. Create an API key and copy it.
4. Back in AvoCook, tap the provider’s card (a check mark appears), then paste the key in **API key**. Leave **Model** on Automatic.
5. Try it: open **Stores › Cellar › Sommelier** and ask “Which bottle should I open tonight?”.

The key is stored in the phone’s secure storage (Keychain or Keystore). It is never synced, backed up or sent to AvoCook.

## Which provider?

| Provider | Free plan | Good to know |
| --- | --- | --- |
| [Google Gemini](https://aistudio.google.com/apikey) | Yes, in Google AI Studio | Create a key in Google AI Studio. Quotas depend on your account. Reads photos. |
| [Mistral](https://console.mistral.ai/api-keys) | Yes, “Experiment” plan | French provider, meant for trying things out. Phone verification may be asked. |
| [Groq](https://console.groq.com/keys) | Yes | Very fast open models. Some read photos. |

Free plans change often: the provider’s page is the reference for limits and conditions. If you see “quota exceeded”, wait a little or try another provider.

## Privacy

- On free plans, **providers may use your requests to improve their models**. Do not send anything you want to keep private.
- AvoCook only sends what the request needs. For the sommelier: the wines still in your cellar (name, colour, vintage, count, stage), the dish if there is one, and your question. Planned meals, notes and prices are sent only if you turn them on in **What the sommelier can read**.
- **See what is sent** shows the exact text before you ask.
- The sommelier can only recommend bottles from your cellar: any other bottle named by the AI is removed before you see the answer.

## Without a key

Pairings under your planned meals, the pairing list of the sommelier, the cellaring windows and reminders work offline, without AI. Recipe scans from a cookbook page or a PDF also run on the phone.

[Kitchen guide](GUIDE.md) · [Privacy](../PRIVACY.md) · [Cellar data](CELLAR.md)
