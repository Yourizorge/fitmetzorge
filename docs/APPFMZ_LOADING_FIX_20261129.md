# APPFMZ laadreparatie — 29 november 2026

Scope: uitsluitend APPFMZ (`Yourizorge/fitmetzorge`, `hgoygcviutmynaihcvpd`, appfmz.nl).

## Oorzaak en correctie

Het ledenprofiel las `FMZAccounting.snapshot.records` terwijl de administratie nog niet geladen was. Dit is lokaal gereproduceerd; het profiel opent nu onafhankelijk en toont ontbrekende factuurinformatie eerlijk, zonder een onjuist nulsaldo. Invoer en focus blijven behouden bij een late reactie.

Productielogs toonden daarnaast vijf HTTP 500-antwoorden op `fmz_accounting_read`, met maximaal 20.681 ms origin-tijd en database-time-outs (57014). Andere leden- en agenda-aanvragen antwoordden wel. De oude leessnapshot bevatte circa 17,6 MB auditdetails naast circa 6,2 MB administratiegegevens, onder meer herhaalde ingesloten factuurlogo’s.

Migration `20261129095039_appfmz_lazy_audit_read.sql` wijzigt uitsluitend de leesroute. Alle auditmetadata blijft direct zichtbaar. Details laden op aanvraag; de volledige export haalt alle oorspronkelijke details op in begrensde pagina’s met volledigheidscontrole. Geen record, factuur, document, betaling of auditregel wordt gewijzigd of verwijderd. Het oorspronkelijke volledige snapshot blijft behouden. Ownercontrole en sessiecontrole blijven verplicht; anon en leden krijgen geen audittoegang.

De equivalente compacte productiequery is read-only gemeten: 6.316.382 bytes en 72,732 ms database-uitvoering. Dit is geen bewijs van end-to-end snelheid op de telefoon. Er is geen productiegebruiker nagebootst en er zijn geen testaccounts of financiële testboekingen in productie aangemaakt.

## Controles

- Profiel openen bij vertraagde, geweigerde en mislukte administratie; geen null-fout, geen vals factuurstatusbericht, focus/invoer behouden.
- Volledige paginering en ZIP-export zijn inhoudelijk identiek aan de oorspronkelijke auditdetails; laden van individuele details getest in Edge.
- Lokale SQL-rechten: lid geweigerd, ongeldige paginagrootte geweigerd, migration herhaalbaar in geïsoleerde database.
- Bestaande factuurtests: beide schermen, conceptwaarden, late antwoorden, verloren antwoord, PT409, PDF opnieuw downloaden, sessieprivacy.
- Bestaande pakketwijziging en opnieuw aanmelden getest.
- Productiepreservatie: privé nulmeting van 23 tabellen vóór wijzigingen; vergelijking na uitrol wordt hieronder vastgelegd.

## Herstel en publicatie

Herstelpunt frontend: `88426edbbb3034c56b74245dbb08a3c09154c84c`.
Privé herstelbewijs: `C:\Users\Fitme\.codex\backups\appfmz-loading-fix-20261129`, inclusief nulmeting en oorspronkelijke read-functiedefinitie. Geen klantinhoud of geheimen in Git. Terugval mag geen gegevens terugzetten over nieuwe invoer; behoud bij frontendterugval de snellere beveiligde leesroute en kies een gerichte voorwaartse correctie.

## Uitrolbewijs

Runtimecommit: 2da9dacd3e8880bfedb51add37bfb09f15050119. GitHub Pages heeft deze commit gebouwd; alle 56 gecontroleerde live runtimebestanden zijn byte-identiek. De openbare Edge-smoketest slaagt, zonder aanmelden of schrijven. Zie [live bestanden](examples/loading-fix-20261129/live-files.json) en [smoketest](examples/loading-fix-20261129/live-smoke.json).

Migration 20261129095039 is transactioneel toegepast. Local/remote migrationlijst gelijk; dry-run: Remote database is up to date. Anon heeft geen uitvoerrechten op de nieuwe functies; interne functies blijven owner-gated en de publieke wrappers SECURITY INVOKER. Security advisor meldt geen probleem met deze nieuwe wrappers; bestaande meldingen betreffen pg_net, password-status en gelekte-wachtwoordcontrole en zijn niet gewijzigd.

Negen gerichte regressietests geslaagd (vier profiel/audit/factuur/pakkettests plus vijf bestaande boekhoudtests). De eerste nieuwe audit-UI-test zocht in Overzichten in plaats van de bestaande Instellingen; dat testpad is gecorrigeerd en de hele test slaagt. Geen applicatiefout verborgen.

De 23 gecontroleerde tabellen hebben na de migration exact dezelfde aantallen en inhoudshashes als vóór de wijziging. Storage-objectmetadata en Auth zijn meegenomen; bestandsinhoud is tijdens deze reparatie niet geschreven of vervangen. De schemawijziging bestaat uitsluitend uit functies en hun uitvoerrechten.

Na uitrol was nog geen nieuwe ingelogde owner-aanvraag voor de administratie in de onderzochte logs zichtbaar. De werkelijke snelheid in de bestaande ownersessie is daarom nog niet bevestigd. Open de app opnieuw / ververs en controleer Ledenprofiel en Administratie. Wis geen browsergegevens. Een fysieke telefoontest is niet geclaimd.

Herstelbranch op GitHub: codex/restore-before-loading-fix-20261129. Geen staging, JARVIS of bedrijfswebsite aangeraakt.
