# Back-up en restore (0.11.0)

Open **Setup → Backup**. Download configuration bewaart de actuele
fixturepatch, scenes, chases, Shows inclusief hun stappen, kanaalnamen/groepen,
planning en netwerkinstellingen. Ook onopgeslagen wijzigingen worden opgenomen.
Live DMX-waarden, afspeelpositie, sessies en Armed-status worden niet meegenomen.
De drie ingebouwde profielen horen bij de firmware. Schema 3 bevat ook de vier
custom-profielslots, de acht kleurpresets en het toegestane Art-Net-bron-IP.
Oude schema-1/2-back-ups blijven leesbaar; oudere firmware kan een schema-3-bestand
niet terugzetten. Zie [eigen fixtures](fixtures.md) en [presets/IP-filter](presets-filter.md).

Het JSON-bestand bevat het wachtwoord van het gewone wifi-netwerk en moet privé
worden bewaard. Admin- en setup-AP-wachtwoord worden bewust niet geëxporteerd.
Bij terugzetten blijven de toegangsgegevens van de doelcontroller geldig.

1. Download eerst een back-up van de huidige configuratie.
2. Stop een actieve chase en zet de planning op Disarmed.
3. Kies het te herstellen bestand en klik **Check backup**. Tot dit moment
   verandert de actieve configuratie niet.
4. Controleer het overzicht. Bevestig dat je de huidige configuratie hebt
   geback-upt en klik **Restore and restart**.
5. Verbind na herstart met het herstelde netwerk en de herstelde hostname/IP.
   Bij mislukte wifi-verbinding komt het bestaande beveiligde setup-AP terug.
6. Controleer de patch en de planning. Blackout blijft aan totdat je deze zelf
   uitzet. De planning staat altijd Disarmed en wordt niet automatisch hervat.

## Grenzen en herstel bij stroomuitval

Een bestand is maximaal 48 KiB. Upload gaat via kleine, geordende JSON-chunks
binnen de bestaande HTTP-bodygrens van 4 KiB, gebonden aan de browsersessie.
Een voorbereide upload vervalt na vijf minuten zonder activiteit. Een tweede
browser kan de upload niet overnemen. Check/Cancel schrijven uitsluitend het
tijdelijke uploadbestand; Restore is de enige commitactie.

De parser controleert schema, alle veldtypen, netwerkwaarden, labels, kanaalgrenzen,
profiel-IDs, overlappen, scene-waarden, chaseverwijzingen en planningswaarden.
Scenes gebruiken 1024 hextekens voor de 512 kanaalwaarden om het RAM-gebruik te
begrenzen. Onbekende nieuwere schema's worden geweigerd.

Restore bewaart vóór de herstart een NVS-intentie en een blijvende blackoutmarkering.
Bij boot wordt het gevalideerde bestand een hersteljournal. Pas nadat layout,
studio, planning en netwerk succesvol zijn geschreven wordt de intentie verwijderd.
Alle bestandswrites gebruiken een tijdelijk bestand en rename. Onderbroken werk
wordt vóór normale startup opnieuw uitgevoerd. De scheduler blijft Disarmed.
Bij een mislukte herstelactie start de normale applicatie niet en blijft DMX nul.
Opnieuw voeden probeert herstel opnieuw; de fysieke factory reset blijft beschikbaar.
De blackoutmarkering verdwijnt pas wanneer blackout expliciet wordt uitgezet.

## Validatie

Hosttests dekken round-trip, maximaal gevulde labels/scenes/chases, ongeldige
gegevens en fouten op iedere schrijf-/afsluitstap, gevolgd door herhaling.
`tools/check-backup.py` controleert export, toegang, CSRF, uploads, volledige en
maximale validatie, sessiebinding, bevestigingscontrole en annuleren zonder een
restore uit te voeren. Een echte restore met herstart en onderbroken voeding
is een afzonderlijke fysieke acceptatietest en wordt niet door die checks bewezen.


Vanaf 0.24.0 bevat schema 8 ook de vier Shows en hun padtoewijzingen.
De export wordt per onderdeel naar een tijdelijk bestand geschreven; er hoeft geen
volledige JSON-boom tegelijk in het geheugen te passen. Restore en normaal laden
lezen eveneens per item. Backups met schema 1..7 blijven leesbaar en leveren lege
Show-slots op. Oudere firmware kan een schema-8-backup niet terugzetten.


Vanaf 0.25.0 bewaart schema 9 meerdere acties per Show-stap, inclusief Movements.
Schema 1..8 blijft leesbaar; oude Show-stappen krijgen één actie. Firmware ouder
dan 0.25.0 kan schema 9 niet herstellen. De per-item lees-/schrijfprocedure blijft gelijk.
