# Scenes en chases

De bibliotheek biedt **32 scenes**, **8 chases** met maximaal **16 stappen** per
chase, **4 movements**, **16 Live pads** en **8 fixtures**. Maximaal vier Live-
playbacks kunnen tegelijk actief zijn. Extra scenes en chases nemen geen extra
padplaatsen in: kies zelf welke items je aan de zestien pads koppelt.

## Een scene bewaren

1. Kies **Operate**, de juiste fixture en eventueel de kleurgroep. Stel de
   gewenste waarden in Manual in.
2. Open **Program → Scenes** en kies een leeg **Scene slot**.
3. Kies bij **Record channels** welke kanalen deze scene gaat bedienen. Met
   Color, Movement en Strobe kun je snel een selectie maken; controleer die
   onder Choose channels. Niet geselecteerde kanalen blijven bij afspelen ongemoeid.
4. Geef de scene een naam en kies **Capture / replace scene**. Blackout moet
   hiervoor uit staan. De scene bewaart de resulterende DMX-waarden.
5. Kies **Save library** om de wijziging na een herstart te behouden.

Een bestaande scene toont haar kanaalselectie en opgeslagen waarden. Capture
vervangt die door de huidige output; het kiezen van een scene verandert de lampen
niet vanzelf. Een scene die door een chase gebruikt wordt kan niet zomaar een
andere kanaalselectie krijgen: alle stappen van die chase moeten dezelfde kanalen bevatten.

## Een chase bouwen

Open **Program → Chases**, kies een leeg **Chase slot** en geef hem een naam.
Voeg met **Add scene** maximaal zestien stappen toe. Iedere stap bevat een scene,
**Fade** (overgangstijd) en **Hold** (tijd op die scene). Alle stappen moeten
precies dezelfde kanalen bedienen. Loops 0 herhaalt de chase onbeperkt.

**Update chase** past de bibliotheek in het geheugen aan; **Save library** bewaart
haar. Een chase kan ook scene 32 gebruiken en chase 8 kan aan een pad of schedule
worden gekoppeld. De fade gebruikt vooraf bepaalde kleur-/dimmerkanalen; overige
kanalen schakelen aan het einde van de overgang. Voor vloeiende positiebewegingen
gebruik je [Movement](movement.md), inclusief gekoppelde fine-kanalen.

## In Live afspelen

Koppel scenes, chases en movements onder **Program → Pads** aan knoppen. Pads
werken als toggles. Playbacks met verschillende kanalen kunnen naast elkaar
lopen; een nieuwe playback vervangt bestaande playbacks met overlappende kanalen.
Een complete scene gebruikt alle kanalen en vervangt daardoor de andere lagen.
Zie [Live-bediening](live.md) voor stoppen, pauzeren, blackout en kanaalselecties.

## Migratie en backups

Bij de upgrade blijven de bestaande twaalf scene-slots en vier chase-slots op
hun plek staan. De extra slots zijn leeg. Namen, waarden, kanaalselecties,
chaseverwijzingen, padtoewijzingen en fixtureprofielen blijven behouden.

De nieuwe bibliotheek/backup gebruikt schema 7; oudere schemas 1–6 en het oude
binaire studioformaat blijven leesbaar. Backupbestanden mogen maximaal 96 KiB
zijn. Een backup wordt als bestand verstuurd en bij herstel per onderdeel
gelezen, zodat niet het hele bestand plus een tweede bibliotheekboom in RAM staat.
Herstel herstart de controller met blackout aan en de schedule disarmed.

De light engine rekent zelfstandig op 40 Hz en gebruikt vooraf voorbereide
playbackgegevens. Onder **Setup → Controller status & diagnostics** staan de
langste rekenpauze, maximale rekentijd en geheugenmarges. Flashschrijfacties blijven
beheerhandelingen en kunnen korte cachepauzes veroorzaken; die worden gemeten.


## Opslaan vanaf 0.20

Scenes, chases, movements, presets, padtoewijzingen, fixtures en profielen volgen
hetzelfde patroon: bewerk een draft, kies **Add scene / Update …**, en daarna
**Save library**. Update past toe in het werkgeheugen; Save library bewaart alle
bibliotheekwijzigingen voor na een herstart. Een showimport werkt hetzelfde.
**Library saved** betekent dat er geen toegepaste bibliotheekwijzigingen meer
opgeslagen hoeven te worden. Een onafgemaakte draft moet eerst bijgewerkt of met
**Discard draft** verworpen worden voordat Save library beschikbaar is.

Bij scenes legt Update scene de huidige output en de aangevinkte kanalen vast.
**Update name** wijzigt alleen de naam van een bestaande scene. Discard draft
herstelt de eerder toegepaste naam en kanaalselectie; het wijzigt geen DMX-output.
Wisselen tussen de hoofdonderdelen bewaart editorinvoer. De browser waarschuwt
bij het verlaten van de pagina met onopgeslagen invoer of bibliotheekwijzigingen.
Netwerkinstellingen gebruiken apart **Save and restart**; de planning heeft
**Save schedule**, omdat deze geen onderdeel van de showbibliotheek is.

## Meerdere scenes, chases of Shows dupliceren of verwijderen (0.28.7)

Open **Browse** in de betreffende Program-editor. Zet vinkjes naast de slots.
**Select all** selecteert de zichtbare zoekresultaten; **Clear selection** maakt
alle vinkjes leeg. De teller vermeldt geselecteerde slots buiten het zoekfilter.
**Delete selected** toont de namen ter bevestiging. Deze bediening is in alle drie
editors gelijk. Stop playback, kies Manual, disarm Schedule en werk concepten bij
of verwerp ze. De hele selectie wordt vooraf gecontroleerd: een gebruikte scene
of chase of een Show die in Schedule staat blokkeert alles, zonder gedeeltelijk
te wissen. Verwijder eerst die verwijzing. Bij succes verdwijnen ook de bijbehorende
padtoewijzingen. **Duplicate selected** maakt kopieën in lege slots met het achtervoegsel copy;
padtoewijzingen worden niet gekopieerd en verwijzingen blijven gelijk. Bij te
weinig vrije slots wordt niets gedupliceerd. Klik daarna één keer **Save library**
om de wijzigingen te bewaren.
