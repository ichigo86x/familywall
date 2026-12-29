# Familywall — contesto per agenti AI

## Scopo e stato

Familywall è un'app di organizzazione familiare, distribuita come add-on di Home Assistant. Include calendario, menu, liste, turni, note, scuola, account provider e dashboard.

## Stack e struttura

- `apps/api`: NestJS, TypeScript, SQLite tramite `node:sqlite`; API, provider e servizi.
- `apps/web`: React, Vite, Fluent UI; le chiamate HTTP sono in `src/api/client.ts`.
- `packages/shared`: tipi, schemi Zod e permessi condivisi.
- `apps/api/python/icloud_bridge.py`: ponte Python locale per Promemoria iCloud via pyicloud.
- `familywall/`, `Dockerfile`, `scripts/`: add-on Home Assistant e packaging.
- `docs/DEVELOPMENT.md`: guida di sviluppo, test, configurazione e rilascio; consultarla prima di cambiare infrastruttura.

## Comandi

Prerequisiti: Node.js 24+, Python 3.10+.

```bash
npm install
npm run python:setup
npm run dev:api
npm run dev:web
npm test
npm run typecheck
npm run build
```

Il setup Python installa Radicale 3.8.1 e pyicloud 2.7.0; la stessa versione di pyicloud deve restare allineata in `scripts/python-setup.mjs`, `Dockerfile` e `docs/DEVELOPMENT.md`. I test non devono contattare servizi reali (Apple, Google, Cookidoo).

## Convenzioni di implementazione

- Segui i moduli Nest esistenti: controller sottile, logica nel service, persistenza nel repository.
- Aggiorna tipi/schemi condivisi in `packages/shared` se cambia il contratto API.
- Mantieni UI localizzata in italiano e riusa i componenti Fluent UI esistenti.
- Aggiungi test mirati accanto al modulo interessato e lancia la verifica minima, quindi typecheck/build se appropriato.
- Non registrare segreti; dati locali stanno in `DATA_DIR`, esclusi dal repository.
- Le sessioni iCloud sono in `DATA_DIR/icloud`; il bridge ascolta solo su localhost e usa un token interno.

## Flusso di verifica iCloud

`ProvidersController` → `ProvidersService` → `IcloudBridge` (API Nest) → `apps/api/python/icloud_bridge.py` (pyicloud). Le credenziali sono cifrate dal repository degli account.

- Lo stato `verify` indica che Apple richiede un codice.
- Il riconoscimento/riconnessione non deve inviare automaticamente OTP.
- L'invio iniziale o nuovo del codice deve derivare dall'azione esplicita "Invia codice" in Admin; il codice si inserisce separatamente.
- Considerare scadenza, reinvio e riavvio del processo bridge; mantenere i retry limitati per evitare tentativi continui verso Apple.
