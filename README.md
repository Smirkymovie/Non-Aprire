# 00:01 — React + TypeScript

Conversione della build UI37 del gioco **00:01 / Non Aprire** a React + TypeScript con Vite.

## Avvio locale

```bash
npm install
npm run dev
```

## Build produzione

```bash
npm run build
```

I file pronti da pubblicare vengono creati nella cartella `dist/`.

## GitHub Pages

Il sito pubblico usa GitHub Pages dalla radice di `main`. I file `index.html` e `avvio.html` sono copie della stessa versione autonoma, con il motore JavaScript integrato, generata dai sorgenti React/TypeScript. Il file `engine.browser.js` è conservato come output separato. Dopo modifiche a `App.tsx` o `engine.ts`, eseguire `npm run build:pages` e includere i tre file generati nel commit. La UI pubblica mantiene gli stessi elementi statici e lo stesso motore; la build Vite e lo sviluppo locale continuano a usare React.

La configurazione Vite usa `base: './'` per una pubblicazione alternativa della cartella `dist/`.

La conversione mantiene gli stessi ID DOM, le stesse chiavi `localStorage`, gli asset, la galleria, il Capitolo 1, `CAPITOLO II — LA SOGLIA`, i checkpoint e le morti della UI37.

La revisione `0.14.38-react-ts` interviene soltanto sul Capitolo 2: memoria della causa di morte tra i loop, prove visive/fisiche/audio da incrociare, registrazione contraddittoria, contaminazioni al ricongiungimento e audit dei quattro profili narrativi. Il Capitolo 1 e la UI restano congelati.

## Audit narrativo

```bash
npm run audit:story
```

Controlla i profili obbediente, scettico, esplorativo e secondo tentativo, oltre ai vincoli strutturali (cinque finali, countdown da 15 secondi e assenza delle rivelazioni riservate al finale vero nel Capitolo 2).

### Struttura

- `App.tsx` — interfaccia React
- `engine.ts` — motore narrativo TypeScript compatibile con la logica UI37
- Radice — immagini, audio, CSS, manifest e service worker
