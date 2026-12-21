# Notarizare de documente — Tema 28

Proiect individual pentru materia Blockchain.

Aplicația înregistrează pe blockchain hash-ul unui document, adresa utilizatorului și momentul înregistrării. Ulterior, existența înregistrării poate fi verificată după hash.

Hash-ul este introdus manual în interfață. Conținutul documentului nu este încărcat sau stocat de aplicație. Înregistrarea nu certifică autoratul ori valoarea juridică a documentului.

## Tehnologii

- Solidity 0.8.28, EVM Cancun
- Foundry: Forge, Cast și Anvil
- forge-std v1.17.0
- React 19.2.0
- ethers.js 6.15.0
- Vite 7.2.2
- MetaMask

Implementarea folosește modelele din cursurile și laboratoarele furnizate la disciplină.

## Funcționalități

- Conectarea MetaMask la rețeaua locală Anvil.
- Afișarea adresei și a soldului contului la conectare.
- Înregistrarea unui hash cu plata unei taxe de 0,001 ETH.
- Verificarea unui hash și afișarea adresei și momentului înregistrării.
- Respingerea înregistrărilor duplicate.
- Retragerea taxelor de către administrator, prin Withdrawal Pattern.
- Afișarea stărilor tranzacției și tratarea erorilor.

## Cerințe implementate

### Obligatorii — smart contracte

- Tipuri Solidity: mapping, address, struct, bytes32 și uint256.
- Events pentru înregistrare, configurarea serviciului, plată și retragere.
- Modifiers pentru autorizare și verificarea duplicatelor.
- Funcții external, public, internal, private, view, pure și payable.
- Transfer ETH pentru plata și retragerea taxelor.
- Interacțiune între două contracte.
- Deploy pe rețea locală Ethereum, folosind Anvil.

### Obligatorii — aplicația web3

- ethers.js și provider MetaMask pentru accesarea adresei și soldului.
- Inițierea tranzacțiilor de înregistrare din interfața web.

### Opționale

- 19 teste automate Foundry.
- Interfața IDocumentRegistry și implementarea explicită a acesteia.
- Withdrawal Pattern, cu evidența sumelor datorate și actualizarea acesteia înaintea transferului ETH.
- Controlul stărilor tranzacției și tratarea excepțiilor în aplicația web.

## Structura proiectului

```text
contracts/
  src/
    IDocumentRegistry.sol
    DocumentRegistry.sol
    RegistrationService.sol
  test/
    Notarization.t.sol
  lib/
    forge-std/
  foundry.toml
  foundry.lock

src/
  components/
    VerifyDocument.jsx
  contracts/
    addresses.json
    DocumentRegistry.json
    RegistrationService.json
  utils/
    EthersUtils.js
  App.jsx
  App.css
  main.jsx
```

## Rolul contractelor

### DocumentRegistry

Păstrează pentru fiecare hash adresa utilizatorului și timestamp-ul înregistrării.

Administratorul configurează serviciul autorizat. Numai acest serviciu poate înregistra documente. Hash-urile existente nu pot fi suprascrise.

### IDocumentRegistry

Declară funcția de înregistrare pe care o utilizează RegistrationService. DocumentRegistry implementează această interfață.

### RegistrationService

Încasează taxa și apelează registrul, transmițând adresa utilizatorului.

Taxele sunt acumulate în pendingWithdrawals pentru administrator. La retragere, suma datorată este pusă la zero înainte de transfer. Dacă transferul eșuează, apelul face revert și contabilitatea este restaurată.

## Pregătirea mediului

Sunt necesare Git, Node.js, npm, Foundry și extensia MetaMask.

Repository-ul este privat; clonarea necesită acces acordat contului GitHub.

```bash
git clone --recurse-submodules https://github.com/diiiana23/notarizare-documente.git
cd notarizare-documente
npm ci
```

Dacă repository-ul a fost clonat fără submodule:

```bash
git submodule update --init --recursive
```

## Rularea testelor

Din rădăcina proiectului:

```bash
cd contracts
forge test --match-contract NotarizationTest -vv
```

Rezultat verificat: 19 teste trecute, 0 eșuate.

Testele folosesc un mediu separat, creat de Foundry. Nu necesită pornirea Anvil și nu modifică datele aplicației.

Acoperă configurarea, hash-urile, înregistrarea, evenimentele, duplicatele, taxa, autorizarea, acumularea și retragerea taxelor.

## Pornirea rețelei locale

Într-un terminal separat:

```bash
anvil
```

Terminalul trebuie să rămână pornit.

- RPC URL: http://127.0.0.1:8545
- Chain ID: 31337
- Monedă: ETH

Conturile Anvil și cheile lor sunt publice și se folosesc numai pentru dezvoltare locală.

## Publicarea contractelor

În alt terminal, din rădăcina proiectului:

```bash
cd contracts
forge build
```

Setează cheia primului cont implicit Anvil:

```bash
ANVIL_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

### 1. Publică registrul

```bash
forge create src/DocumentRegistry.sol:DocumentRegistry \
  --rpc-url http://127.0.0.1:8545 \
  --private-key "$ANVIL_KEY" \
  --broadcast
```

Copiază adresa din `Deployed to`.

În comanda următoare, înlocuiește `ADRESA_REGISTRULUI` cu acea adresă:

```bash
REGISTRY_ADDRESS="ADRESA_REGISTRULUI"
```

### 2. Publică serviciul

```bash
forge create src/RegistrationService.sol:RegistrationService \
  --rpc-url http://127.0.0.1:8545 \
  --private-key "$ANVIL_KEY" \
  --broadcast \
  --constructor-args "$REGISTRY_ADDRESS" 1000000000000000
```

Al doilea argument reprezintă taxa de 0,001 ETH, în wei.

Înlocuiește `ADRESA_SERVICIULUI` cu noua adresă din `Deployed to`:

```bash
SERVICE_ADDRESS="ADRESA_SERVICIULUI"
```

### 3. Autorizează serviciul

```bash
cast send "$REGISTRY_ADDRESS" \
  "setRegistrationService(address)" "$SERVICE_ADDRESS" \
  --rpc-url http://127.0.0.1:8545 \
  --private-key "$ANVIL_KEY"
```

Verifică adresa configurată:

```bash
cast call "$REGISTRY_ADDRESS" \
  "registrationService()(address)" \
  --rpc-url http://127.0.0.1:8545
```

Rezultatul trebuie să coincidă cu SERVICE_ADDRESS.

## Actualizarea configurației web

În `src/contracts/addresses.json`, completează adresele obținute la deploy:

```json
{
  "chainId": 31337,
  "documentRegistry": "ADRESA_REGISTRULUI",
  "registrationService": "ADRESA_SERVICIULUI"
}
```

Înlocuiește cele două valori demonstrative cu adresele reale, inclusiv prefixul `0x`.

Din directorul `contracts`, copiază artefactele actualizate:

```bash
cp out/DocumentRegistry.sol/DocumentRegistry.json ../src/contracts/DocumentRegistry.json
cp out/RegistrationService.sol/RegistrationService.json ../src/contracts/RegistrationService.json
```

Fișierele conțin ABI-urile folosite de ethers.js.

Adresele salvate în repository provin din sesiunea locală de dezvoltare. Nu înlocuiesc deploy-ul pe o rețea nouă.

## Configurarea MetaMask

Adaugă o rețea personalizată:

- Nume: Anvil
- RPC URL: http://127.0.0.1:8545
- Chain ID: 31337
- Simbol: ETH

Importă un cont local folosind una dintre cheile afișate de Anvil.

Primul cont implicit, folosit ca administrator în pașii de mai sus, are adresa:

```text
0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

Selectează rețeaua Anvil și contul local importat.

## Pornirea aplicației web

Într-un terminal separat, din rădăcina proiectului:

```bash
npm run dev
```

Deschide în browserul cu MetaMask adresa afișată în terminal și apasă „Conectează MetaMask”.

## Exemplu de utilizare

Generează hash-ul unui conținut de probă:

```bash
cast keccak "Document demonstrativ"
```

1. Copiază hash-ul complet în formularul de înregistrare.
2. Apasă „Înregistrează”.
3. Confirmă în MetaMask taxa de 0,001 ETH și costul gazului.
4. Așteaptă confirmarea în bloc.
5. Introdu același hash în formularul de verificare.

Pagina afișează existența înregistrării, adresa utilizatorului și data.

Reînregistrarea aceluiași hash este respinsă. Un hash valid, dar neînregistrat, produce mesajul „Documentul nu este înregistrat”.

## Verificarea retragerii taxelor

Din terminalul în care sunt definite SERVICE_ADDRESS și ANVIL_KEY:

```bash
cast call "$SERVICE_ADDRESS" \
  "pendingWithdrawals(address)(uint256)" \
  0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 \
  --rpc-url http://127.0.0.1:8545
```

Retragerea se face de administrator:

```bash
cast send "$SERVICE_ADDRESS" \
  "withdrawFees()" \
  --rpc-url http://127.0.0.1:8545 \
  --private-key "$ANVIL_KEY"
```

După retragere, suma datorată administratorului trebuie să fie zero. Retragerea este disponibilă prin contract/terminal, fără un formular dedicat în pagina web.

## Verificarea build-ului web

Din rădăcina proiectului:

```bash
npm run build
```

## Repornirea Anvil

În configurația utilizată, repornirea Anvil pierde starea locală.

După repornire:
1. Republică ambele contracte.
2. Autorizează serviciul în registru.
3. Actualizează adresele și ABI-urile pentru pagina web.
4. Reîncarcă pagina și reconectează MetaMask.
5. Înregistrările trebuie create din nou.

Dacă MetaMask raportează un nonce prea mare după resetarea rețelei, șterge istoricul local de activitate/nonce pentru contul de dezvoltare, conform procedurii din laboratorul 7.