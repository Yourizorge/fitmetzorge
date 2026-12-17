# Fjord-huisstijl in de app (17 december 2026)

Alleen uiterlijk. Er zijn geen functies, rekenregels, facturatieregels, opslag of Supabase-aanroepen veranderd. Alles is lokaal gebouwd en gecontroleerd met nepgegevens. Niets is gepusht of live gezet.

## Wat is er veranderd
- **Kleuren** (`production-theme.js`): het fjordpalet van www.fitmetzorge.com.
  - Fjord `#30566A` voor knoppen, koppen en de zijbalk.
  - Diep fjord `#23414F` voor het donkere thema.
  - Fjordnevel `#C9DAE1` als accent.
  - Sneeuw `#F7F8F6` als achtergrond.
  - Elke tekstkleur haalt WCAG AA. De test controleert dat.
- **Opbouw** (`fjord.css`, de laatste stylesheet):
  - Koppen in Zilla Slab, tekst in Figtree.
  - Bovenaan elke pagina een fjordblauwe kop met de schuine lichte "piste"-band, zoals op de website. Dat geldt voor de trainer en voor leden.
  - Een fjordblauwe zijbalk met het witte logo.
  - Ronde hoofdknoppen en rustige witte kaarten.
- **Oude goudtinten** in de oudere stylesheets zijn omgezet naar dezelfde lichtheid in fjordtint. Tekst op die vlakken gebruikt `--gold-ink`, zodat hij leesbaar blijft.
- **Logo**: het herstelde logo van 17 december uit `_huisstijl/fjord-2026-12-16/drukwerk-logo/`.
  - Webformaten: `assets/brand/fjord-20261217-*`.
  - App-iconen: `assets/pwa/fjord-20261217-*`, met herkomst en hashes in `assets/pwa/fjord-20261217-provenance.json`.
  - Ook aangepast: manifest, favicon, Apple-icoon, pushmelding, installatiehulp en de onderhoudspagina.
- **Factuurlogo** (op verzoek van Youri): nieuwe facturen gebruiken `assets/brand/invoice-fjord-20261217.png`.
  - Al vastgelegde PDF's in het archief blijven byte-identiek.
  - Een eerder opgeslagen standaard-logo-URL toont nu het nieuwe logo. Een eigen logo-URL blijft zoals die is.
  - Het factuursjabloon zelf is ook fjord (wit papier, op verzoek van Youri). Het woord FACTUUR, het streepje bij het adres, de korting en het totaal "Te betalen" zijn fjordblauw. Het IBAN-vak is lichte fjordnevel. Bedragen en berekeningen zijn niet aangepast.
- **Ledenschermen**: Training, Voeding en Trackers hebben nu ook de fjordkop, net als Start en Agenda.
- **Lettertypes**: zelf gehost in `fonts/`, onder de SIL Open Font License (de licentiebestanden staan erbij). De app haalt niets bij Google op.

## Controle
- **Contrast**: alle zichtbare tekst gemeten op 12 schermen, als trainer en als lid, in licht en donker, op 390 en 1440 px breed. Resultaat: 0 te lage waarden.
- **Tests**: de volledige suite gedraaid op de oude en op de nieuwe versie.
  - Elke test die faalt, faalt op precies dezelfde manier in de oude versie.
  - Oorzaken: WebKit is niet geïnstalleerd op deze pc, en een paar oudere tests waren al kapot.
  - Tests die alleen onder zware belasting faalden, slagen als ze los draaien.
- **Voor-en-na-beelden**: `docs/images/fjord-20261217/`.
