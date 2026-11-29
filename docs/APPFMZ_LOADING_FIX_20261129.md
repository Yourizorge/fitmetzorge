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

Productiecontrole en definitieve commit volgen na daadwerkelijke uitrol. Geen staging, JARVIS of bedrijfswebsite aangeraakt.
