Zie [kanaalselecties en combineren](layers.md) voor de wijzigingen vanaf 0.14.0.

# Live pads

Open **Live** voor zestien pads waarmee je scenes, chases en bewegingen start. Op een breed
scherm staan ze vier bij vier. Vanaf 520 px zijn er vier kolommen, bij 390–519 px
drie, daaronder twee. Live heeft een compacte vaste statusbalk en transportknoppen
zonder grote Ready-kaart; de padmatrix krijgt de meeste ruimte. **Control** blijft
de plek voor handmatige fixturebediening. Navigeren verandert de uitgang niet.

## Pads gebruiken

1. Staat de bron op Art-Net, RGBW test of Scheduled? Kies eerst **Take manual
   control**. Het overnemen van een chase of schedule vraagt bevestiging.
2. Druk op een scene-pad om de opgeslagen waarden van de aangevinkte kanalen toe te
   passen. Een gevulde, oplichtende pad is actief.
3. Druk op een chase-pad om de reeks scenes te starten. Een langzaam pulserende
   rand geeft aan dat de chase loopt. Open het effectenoverzicht voor details.
4. Druk op een andere pad om een extra playback toe te voegen. Overlappende
   playbacks worden vervangen. Er zijn maximaal vier actieve playbacks. Een tweede tik op dezelfde actieve pad zet alleen die pad uit.

**Pause all / Resume all** pauzeert of hervat alle actieve chases en bewegingen. De pad toont een pauzeteken en stopt
met pulseren. **Restart all** start alle actieve playbacks opnieuw. Effecten die
**Follow Live** gebruiken, starten op het ingestelde Live-tempo.
Druk opnieuw op een actieve scene/chase-pad om zijn geselecteerde kanalen op nul te zetten.
Een Movement-pad houdt bij uitschakelen zijn laatste posities vast. Zie [bewegingen](movement.md).
De losse regels met individuele Stop-knoppen zijn verwijderd.
Een afgelopen chase houdt zijn laatste scene vast en de pad blijft verlicht.
**Stop output** stopt de playback en zet alle DMX-waarden op nul.
Deze knop verwijdert geen scenes, chases of padinstellingen.

De puls is een activiteitssignaal van 1,4 seconde, geen synchronisatie met muziek
of chase-stappen. Bij de toegankelijkheidsvoorkeur voor minder animatie blijft
de rand vast verlicht. De tekststatus blijft altijd zichtbaar.

Blackout blijft onafhankelijk. Bij **BLACKOUT ACTIVE** wordt licht onderdrukt
volgens de fixtureprofielen. Bewegingen en de tijd van een chase lopen door. Een
andere pad kiezen of Stop output heft blackout niet op. Bij verbindingsverlies worden de pads
geblokkeerd en verdwijnen de actieve verlichting en puls; de controller kan
zelf wel blijven afspelen. Opnieuw verbinden haalt de actuele status op.

Een scene-pad is niet langer actief wanneer je daarna de handmatige waarden
of de bijbehorende intensity wijzigt. De status komt van de ESP32, zodat twee
browsers dezelfde actieve pad zien.

## Live-tempo

1. Open in **Program** een opgeslagen chase of Movement. Kies bij **Live tempo**
   hoeveel beats één volledige cyclus duurt. Kies **Own speed** voor de
   geprogrammeerde timing.
2. Start het pad in **Live**. De knop links van **Pause all** toont het actieve BPM
   of snelheidspercentage. Klik erop om de tempobediening te openen.
3. Kies **Tap tempo**, gebruik de BPM-slider of typ een waarde. Onder
   **Playback speed (%)** versnel of vertraag je ten opzichte van de
   geprogrammeerde timing. Het effect loopt door terwijl je het tempo wijzigt.

Vier even lange chase-stappen met vier beats per cyclus geven één stap per beat.
Een Movement met vier beats per cyclus maakt één golf per maat bij vierkwartsmaat.
Scenes, volledige Shows en geplande playbacks houden hun eigen timing.

De ESP32 onthoudt Live-tempo en de keuzes per effect. Wacht op **Tempo saved**
voordat je de stroom uitzet. Gebruik **Save library** voor nieuw gemaakte of
gewijzigde effecten. De browserdemo zet de voorbeeldbibliotheek en Follow
Live-keuzes terug na herladen.

## Pads instellen

1. Open **Program → Pads** of **Configure pads** in Live.
2. Kies een pad in de kleine matrix. Deze matrix start geen playback.
3. Kies **Scene**, **Chase**, **Movement**, **Show** of **Empty**, en daarna het opgeslagen item.
4. Geef eventueel een eigen naam en kies een kleur. Zonder eigen naam gebruikt
   de pad de naam van de scene of chase. De padkleur is een herkenningskleur;
   hij voorspelt niet de kleuren van alle lampen.
5. Kies **Update pad**. De toewijzing is nu beschikbaar in Live.
6. Kies **Save library** om alle toegepaste bibliotheekwijzigingen te bewaren
   voor een herstart. Werk openstaande editor-drafts eerst bij of verwerp ze.

Tijdens chase-playback en een armed schedule is het bewerken van toewijzingen
geblokkeerd. Navigeren bewaart een nog niet toegepaste pad-draft. Bij het kiezen
van een andere pad vraagt de editor of hij deze draft mag weggooien.

Pads verwijzen naar scene-, chase- en bewegingsslots. Vervangen van een scene of chase
verandert dus wat de bijbehorende pad speelt. Verwijderen maakt de betreffende
pads leeg. Een verwijzing uit een backup naar een leeg slot is niet afspeelbaar.

## Bestaande bibliotheken en backups

Bij het laden van een bibliotheek van vóór 0.13 worden bestaande scenes aan
pads 1–12 en bestaande chases aan pads 13–16 gekoppeld. De overige pads blijven
leeg. Je kunt deze indeling daarna wijzigen. Opstarten start nooit een pad.

De padindeling en kanaalselecties zijn onderdeel van backupschema 5. Oudere
backups (schema 1–4) blijven importeerbaar. Schema 4 behoudt de padindeling;
eerdere versies krijgen de beginindeling. Alle oude scenes behouden alle kanalen.
Een schema-5-backup vereist firmware 0.14.0 of nieuwer.

## Technische werking

`launchPad` valideert en vervangt de playback in één controllercommando.
Bij een chase-wissel begint de eerste fade bij de huidige DMX-output; er wordt
geen afzonderlijk stopcommando of nulframe tussengevoegd. De header en pads
veranderen hun bevestigde toestand pas na een antwoord van de controller.
De Live-interface schakelt een actieve pad uit via `stopLayer` met slot en instance.
Een herhaald rauw `launchPad`-commando blijft een no-op; `restart: true` herstart hem.

Toewijzingen zijn persistent; actieve pad, pauze en voortgang zijn tijdelijk.
De bestaande cookie- en CSRF-controles beschermen ook deze commando's.

## Alle padtoewijzingen leegmaken — 0.17.0

Stop eerst de actieve pads. Open **Program → Pads** en kies **Clear all pads**.
Bevestig het wissen van alle zestien toewijzingen. Scenes, chases en opgeslagen
bewegingen blijven behouden. De actie verandert geen kanaalwaarden en start of
stopt geen playback. Kies daarna **Save library** om de lege matrix na een
herstart te behouden. Bij een open editor-draft of actieve playback is de knop
geblokkeerd. Een ondertussen gewijzigde bibliotheek wordt door de controller
geweigerd; bekijk de bijgewerkte toewijzingen voordat je opnieuw bevestigt.
