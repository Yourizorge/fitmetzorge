# Factuurlogo en pakketwijziging — 29 november 2026

Scope: uitsluitend Yourizorge/fitmetzorge, appfmz.nl en hgoygcviutmynaihcvpd. Eén agent. Geen productiefixtures, e-mails of automatische facturen. Staging, bedrijfswebsite en JARVIS onaangeraakt.

## Wijziging

- Exact aangeleverd logo, centraal in `assets/brand/invoice-official-20261102.png`. SHA-256 `f60fd1fd2d34c02cfae5a7cb833e2cfc32c4c1284e200880cb0f68a0d05b315a`. Bronbytes, verhouding en alpha ongewijzigd.
- Nieuwe concepten/PDF's gebruiken dit logo. Bij oudere documenten maakt bekijken/downloaden/delen een presentatiekopie uit de vastgelegde factuurgegevens met uitsluitend het huidige logo. De oorspronkelijke private PDF blijft byte-identiek onder Boekingen en betalingen → Originele bestanden. Er wordt geen historische document-snapshot aangepast of nieuw bestand over het archief geschreven. Dezelfde presentatiebytes gaan naar het native deelmenu; geen externe PDF-dienst of echte verzending.
- Ledenprofiel → Profiel bewerken → Pakket: huidige en geplande afspraak, catalogus, datum, reden, oud→nieuw en expliciete bevestiging. Maandafspraken behouden maandfrequentie. Vierwekenafspraken houden hun cyclus. Nieuwe terugkerende afspraken standaard vier weken; zonder betrouwbare basisdatum moet een datum bewust worden gekozen. Mid-periodwijzigingen worden server-side geweigerd.
- Nieuwe, immutable betaalafspraakversie via bestaande factuurketen; ownercontrole, klantbinding, catalogusversie, optimistische versiecontrole en idempotente request. Geen factureerhandeling door typen of pakketwijziging. Historie zichtbaar in profiel en afspraakdialoog. Een aanwezige ondertekende overeenkomst blokkeert deze route totdat contractaanvulling afzonderlijk is beoordeeld.
- Nieuwe cataloguskeuzes volgen de bestaande actieve servercatalogus; Duo Progressie/Transformatie €500/€660. Historische prijssnapshots behouden. Benvitaal blijft kosteloos en zonder facturatie.

## Expliciet goedgekeurde individuele correctie

De eigenaar heeft één bestaande definitieve factuur administratief aan november toegewezen, met behoud van bedrag, nummer, originele omschrijving/PDF, boekdatum, betalingen en een andere bestaande factuur. Daarnaast is een nieuwe maandafspraak per 1 december goedgekeurd. De uitvoering staat apart van de schema-migration en is begrensd door de exacte vooraf gelezen rijhash en vorige afspraak-ID. Audit bewaart voor/na, reden en uitvoering namens de eigenaar; een requestreceipt voorkomt dubbele uitvoering.

Dit is een administratieve periodetoewijzing, geen herschreven formele factuur of fiscale herboeking. Een eventuele formele documentcorrectie blijft afzonderlijk. Klant-ID's, factuurnummers en backups staan uitsluitend in de private operator-map buiten Git.

## Migration en herstel

`20261129090624_appfmz_profile_package_change.sql`: actieve cataloguslookup; owner-bound private functies met publieke security-invoker wrappers; ledenprofiel leest ingegane afspraken; een reeds definitieve historische factuur blijft opvraagbaar na een expliciet vastgelegde periodecorrectie. Nieuwe periodeoverlap blijft geblokkeerd. Geen tabelverwijdering, Auth-, Edge- of Storage-configuratiewijziging.

Vooraf: 23 tabellen met aantallen/SHA-256, aanvullende leden-/centrale tabellen, volledige te corrigeren rij, alle accountingrecords, oude afspraak en betrokken functiedefinities privé opgeslagen en teruggelezen. Git-herstelpunt `f7c5093d45d45cb551220159c4c2ed142e8a9fde`, branch `backup/appfmz-pre-logo-package-20261129`.

Frontendrollback: publiceer een gecontroleerde revert van uitsluitend deze runtimewijzigingen op de actuele main; geen force-push. De additive schema-update is compatibel met de vorige frontend. Draai de bevestigde klantcorrectie niet blind terug: voor/na staat in audit en het privé-herstelpunt; een noodzakelijke financiële vervolgcorrectie blijft expliciet en met historie. Geen migratiereplay, history-repair of databasereset.

## Geteste ketens

14 unieke geslaagde regressietests in 11 bestanden:

- `profile-package.test.cjs`: gerenderd profiel in Edge en portable Google Chrome for Testing; licht/donker; selectie, annuleren, ontbrekende/ongeldige datum, bevestiging, verloren antwoord met gelijk request-ID, herladen, opnieuw aanmelden, historie, catalogusconflict, versieconflict, andere klant, lid geweigerd; boekingen/documenten onveranderd. Migration tweemaal toegepast in geïsoleerde database.
- `approved-period-correction.test.cjs`: daadwerkelijke SQL-correctie op fictieve facturen, herhaling zonder duplicaat, geen automatische factuur, dezelfde oorspronkelijke documenten/ledger, maandvoorstel €380 en idempotente expliciete conceptvoorbereiding.
- `invoice-logo.test.cjs`: exacte logo-SHA, volledige afbeeldingsresolutie en PDF-SMask/alpha, één A4, oud archief byte-identiek, hergeneratie zonder writes, identieke deelbijlage.
- `invoice-layout-ui.test.cjs`: A4-preview en vergroten, 320/390/768/1400 px, licht/donker, focus, private sessie en herdownload.
- `billing-ui.test.cjs`, `billing-periods.test.cjs` (2), `central-billing-database.test.cjs`: maand/28 dagen, centen, periodeduplicaten, verloren antwoorden en rechten.
- `invoices.test.cjs`: beide factuurschermen, trage bevestigingen, conflict, behoud invoer, PDF-retry en sessieverlies.
- `accounting-model.test.cjs` (3): btw/boekingen, import en centen.
- `member-notes.test.cjs`, `members-production-gate.test.cjs`: bestaande notities, privacy/rechten en inschrijfgate behouden.

Poppler-render visueel bekeken; pypdf bevestigt één A4 en €380 − €30 = €350. Dit zijn browser-/technische controles, geen fysieke telefoontest.

Voorbeelden: [A4](images/logo-package-20261129/invoice-a4.png), [licht profiel](images/logo-package-20261129/package-light.png), [donker profiel](images/logo-package-20261129/package-dark.png), [synthetische PDF](examples/logo-package-20261129/synthetic-invoice.pdf).

## Publicatie

Releasecontrole en livebewijs worden na uitrol hieronder aangevuld. Vooraf toonde de dry-run uitsluitend bovenstaande migration; actuele remote main stond op het herstelpunt.

Ownercontrole: open een lid → Profiel bewerken → Pakket; controleer gepland bedrag en datum. Open een factuur/PDF en controleer het nieuwe logo. Controleer de specifiek afgesproken november-toewijzing en maandafspraak vanaf december.

