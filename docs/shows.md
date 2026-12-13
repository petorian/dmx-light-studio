# Shows

Een **Scene** bewaart kanaalwaarden. Een **Chase** speelt scenes achter elkaar met
Fade en Hold. Een **Show** speelt stappen achter elkaar. Elke stap heeft één duur en maximaal
vier gelijktijdige scenes, chases of Movements. **Schedule** bepaalt wanneer een opgeslagen chase of Show begint.

## Een Show bouwen

1. Maak eerst de scenes en chases die je wilt gebruiken.
2. Open **Program → Shows**, kies een leeg Show slot en geef de show een naam.
3. Druk op **+ Add step**. Kies het type en item voor de eerste actie en
   de speelduur van de stap in **Minutes** en **Seconds**. Met **+ Add action**
   voeg je binnen dezelfde stap bijvoorbeeld een bewegingschase toe.
4. Voeg de volgende stappen toe. De pijlen verplaatsen een stap; × verwijdert hem.
   **Total duration** telt de stappen op.
5. Kies **Add show** of **Update show** en daarna **Save library** rechts naast
   de paginatitel. Update past de editor toe; Save library bewaart alles na herstart.
   **Discard draft** herstelt de laatst toegepaste versie van deze show.

Bijvoorbeeld:

| Stap | Gelijktijdige acties | Minutes | Seconds |
| --- | --- | --- | --- |
| 1 | Color cycle + Slow move (twee chases) | 2 | 0 |
| 2 | Blue (scene) + New wave (Movement) | 1 | 0 |
| 3 | Eindscene | 1 | 0 |

Deze Show duurt vier minuten. Er zijn vier Show-slots, met maximaal zestien
stappen per Show. Een stap duurt 1 seconde tot 60 minuten.

## Wat speelt er precies?

Alle acties in een stap beginnen tegelijk. Een Scene blijft gedurende de stap staan. Een Chase herhaalt op 100% snelheid
zolang zijn stap duurt, ook wanneer de chase zelf Loops = 1 heeft. Bij de volgende
stap begint de nieuwe scene/chase direct. Fade en Hold binnen een chase blijven
werken; er is in deze eerste versie geen afzonderlijke overgangsfade tussen Shows-stappen.

Een Show neemt de volledige output over en vervangt actieve Live pads. Iedere
stap begint met alle overige kanalen op nul. Combineer de benodigde kleur-, dimmer- en bewegingsacties voor je gewenste resultaat: een scene die alleen beweging bevat,
levert zelf geen kleur of dimmerwaarde. Je kunt maximaal vier acties combineren, mits hun kanalen niet overlappen.
Een Movement gebruikt de positie- en fine-kanalen uit zijn profiel. Chases en
Movements beginnen bij iedere volgende stap opnieuw; acties die daar niet
voorkomen stoppen. Overige kanalen gaan naar nul.

Na de laatste stap gaat alle output naar nul. De Show herhaalt niet automatisch.
Blackout blijft onafhankelijk: de tijd loopt door terwijl blackout de output op nul houdt.

## Kanaaloverlap

De melding onder de stap toont welke acties en DMX-kanalen overlappen.
Update show blijft dan uitgeschakeld. Kies andere acties of pas de aangevinkte
Record channels in Scenes aan. Ook opgenomen nulwaarden tellen mee; een complete
scene met alle kanalen kan niet naast een andere actie spelen. De controller
controleert dit ook zelf, bij import en bij wijzigingen aan gebruikte onderdelen.

## Starten en Live pads

**Start show** speelt de toegepaste versie af; werk een draft eerst bij.
**Pause/Resume** bevriest/hervat de tijdlijn. Interne rotatie- of strobeprogramma’s
in een fixture kunnen tijdens pauze blijven bewegen. **Stop output** zet alles op nul.

**Assign to pad** opent dezelfde Pads-editor als bij scenes en chases. Kies daar
**Update pad** en **Save library**. Bij volle pads kies je eerst welke pad wordt
vervangen. In Live start de Show-pad met één druk en stopt hij met een tweede druk.
De pad toont SHOW en een actieve, pulserende status. Andere scene/chase/movement-
pads zijn tijdens een Show uitgeschakeld. Een andere Show-pad vervangt de Show.
Pause all en Restart all werken ook voor een Show.

## Plannen

1. Bewaar de Show met **Save library**.
2. Open **Program → Schedule** en kies de Show bij **Chase / Show**.
3. De duur volgt automatisch uit de Show-stappen en is hier niet aan te passen.
4. Kies startdatum en -tijd. Synchroniseer de klok indien nodig en kies **Arm**.

De bestaande opties om een chase voor een zelfgekozen duur te plannen blijven werken.
Een Show kan ook via **Start now** of de vijfsecondentest in Schedule worden gestart.
De algemene regels voor blackout, klokgeldigheid, gemiste starts en herstarten
staan in [scheduler.md](scheduler.md).

## Afhankelijkheden en bestanden

Een Show verwijst naar de huidige scenes en chases. Wijzigingen daaraan veranderen
ook de Show. Je kunt een gebruikte scene of chase pas verwijderen nadat je hem uit
alle Show-/chase-stappen hebt gehaald. Een Show die nog in Schedule geselecteerd is
kan pas worden verwijderd nadat je daar een andere planning hebt opgeslagen.

**Export show** en **Import show** in de Shows-editor exporteren/importeren de
stappen en verwijzingen naar scene-/chase-/Movement-slots. De fixture patch moet overeenkomen;
controleer na import of die slots de bedoelde scenes/chases bevatten. Deze export
bevat de onderliggende scenes/chases niet. Gebruik **Setup → Backup** voor een
volledige overdracht, inclusief Shows, scenes, chases, pads en planning.

De bestaande AI-showpakketten onder **Program → Import show** blijven ondersteund.
Dat is een ander bestandsformaat waarmee scenes, chases en padtoewijzingen aan
lege bibliotheekposities worden toegevoegd.
