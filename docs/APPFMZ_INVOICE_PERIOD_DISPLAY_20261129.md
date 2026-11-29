# Bevestigde factuurperiode in maandoverzicht — 29 november 2026

De bestaande expliciet goedgekeurde novembertoewijzing werd al bewaard, maar Administratie → Overzicht selecteerde uitsluitend op de originele factuurdatum. Daardoor bleef de toegewezen factuur zichtbaar in december.

De factuurtegels en bijbehorende doorkliklijsten gebruiken nu een geldige, goedgekeurde `period_correction` wanneer aanwezig; alle andere facturen behouden hun bestaande selectie op factuurdatum. Het overzicht noemt deze selectiewijze expliciet. Bij de gecorrigeerde factuur staan de toegewezen periode en originele factuurdatum beide zichtbaar. Er zijn geen klantnamen of echte factuurgegevens hardcoded.

Dit is uitsluitend een frontendcorrectie: geen productiegegevens, PDF's, factuurnummers, betalingen, boekdatums, omzet- of btw-boekingen gewijzigd. De €380-maandafspraak vanaf december blijft behouden. Geen migration, Auth, Edge, Storage, staging, bedrijfswebsite of JARVIS gewijzigd.

Gerichte synthetische regressie: echte SQL-periodecorrectie + Edge-scherm met november/december, geen dubbeltelling, oorspronkelijke factuur/PDF-snapshot/ledger behouden, maandvoorstel en retry idempotent. Twee bestaande financiële regressies slagen voor geldstromen, deelbetalingen en btw-perioden. Ook de bestaande actuele betaalstanden zijn gecontroleerd. De oude UI-test verwachtte nog dat HEAD de eerdere fout bevatte; deze is omgezet naar een blijvende regressiecontrole van laptop/telefoon, herladen en opnieuw aanmelden. Historische screenshots blijven behouden.

Herstelpunt: `9768f11d7674828d686d1640a4d24fc3d707fa15`. Terugval is uitsluitend frontendrevert; geen databaseherstel nodig. Na publicatie worden de gewijzigde runtimebestanden rechtstreeks vergeleken met de commit.
