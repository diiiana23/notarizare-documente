# Notarizare de documente — tema 28

Proiect individual pentru materia Blockchain. Etapa curentă: setup.

## Organizare

- `contracts/src/`: contractele Solidity (vor fi scrise în pasul următor).
- `contracts/script/`: scripturile de deploy.
- `contracts/test/`: rezervat pentru teste, dacă le adăugăm ulterior.
- `src/`: aplicația React.
- `src/contracts/`: ABI și adrese după deploy.
- `src/utils/`: interacțiunile ethers.js, după modelul laboratorului 7.

Folosim Foundry/Anvil și Solidity 0.8.28, ca în laboratoare, plus React, Vite, ethers.js și MetaMask după exemplul L7. Dependențele web sunt fixate la versiunile declarate în acel exemplu. Nu sunt incluse funcționalități opționale în această etapă.

## Pornirea interfeței

Din acest director, la prima pregătire:

```bash
npm install
```

La fiecare sesiune:

```bash
npm run dev
```

Deschide adresa locală afișată în terminal. Deocamdată se afișează numai pagina de pornire.

## Rețeaua locală

Într-un alt terminal:

```bash
anvil
```

Configurația pentru MetaMask, după laboratorul 7:

- Nume: Anvil
- RPC: http://127.0.0.1:8545
- Chain ID: 31337
- Monedă: ETH

Conturile și cheile afișate de Anvil sunt publice și se folosesc numai pentru rețeaua locală de dezvoltare. Starea rețelei se pierde la repornire în configurația folosită aici. MetaMask se configurează manual în browser; aplicația nu cere încă o conectare.

## Contracte

Din `contracts/`, după ce scriem contractele:

```bash
forge build
```

Prima compilare poate descărca versiunea Solidity configurată. În etapa de setup, directorul sursă este gol, deci nu există încă un contract de compilat sau publicat. Nu este necesar să instalăm acum forge-std: testele sunt o etapă ulterioară.

## Verificarea interfeței

```bash
npm run build
```

## Sfera primei implementări

Registru de documente și serviciu de înregistrare cu taxă ETH, evenimente, modifiers, tipurile de funcții cerute, interacțiune între contracte și deploy local; interfață pentru adresă/sold și tranzacții. Opționalele vor fi evaluate după realizarea cerințelor obligatorii.
