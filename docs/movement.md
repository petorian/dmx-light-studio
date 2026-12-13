# Bewegingsgenerator — 0.18.0

Open **Program → Movement**. Je kunt vier bewegingen bewaren, onafhankelijk van
je twaalf scene-slots. Een beweging stuurt alleen de gekozen positiekanalen;
kleur, dimmer en strobe kun je met andere Live-pads toevoegen.

## Een golf voor de zes Donkey Kong-armen

1. Kies een leeg **Movement slot**, geef het de naam **DK Wave** en kies je
   Donkey Kong bij **Fixture**. Open **Channels & advanced**, vink de zes
   armkanalen aan en vink Pan uit. De app biedt alle positiekanalen uit het profiel
   aan; zij kiest geen kanalen op basis van het lampmodel.
2. Kies **Wave** en vul bij **From (DMX)** `87` en bij **To (DMX)** `127` in.
   Op deze lamp is 127 recht omhoog; 0 en 255 zijn horizontaal aan weerszijden.
   De schermpreview toont een genormaliseerde halve cirkel; de fysieke richting
   wordt door de lamp bepaald. Dit bereik blijft aan één kant van de
   bovenste stand. Met 127–167 gebruik je de andere kant; 87–167 beweegt door
   recht omhoog heen naar de andere kant. Eindpunten mogen in beide volgordes.
3. Zet **Cycle time** op `4` seconden: één volledige beweging van From naar To
   en terug. Voor een bereik dat door 127 heen gaat passeert de arm de bovenste
   stand dus tweemaal per cyclus. **Direction** keert de volgorde van de golf om.
4. Bekijk **Position preview**. Dit is een schematische weergave van de
   berekende DMX-posities, geen terugmelding van de fysieke armen. De schermpreview
   stuurt geen lichtcommando's en is niet gesynchroniseerd met een actieve pad.
5. Open **Channels & advanced** als de golf niet in de juiste fysieke volgorde
   loopt. Met de pijlen zet je de kanalen in de volgorde rondom de lamp.
   Vink ongewenste kanalen uit. Er kunnen maximaal zestien positiekanalen van
   één fixture in één beweging zitten. **Spread** bepaalt de onderlinge
   verschuiving; 100% verdeelt één golf gelijkmatig over de geselecteerde kanalen.
6. Met **Preview on lights · 10 s** start je de huidige draft op de lampen.
   Overlappende playbacks kunnen hierdoor vervangen worden. **Stop preview**
   stopt eerder. Na tien seconden stopt deze test automatisch, ook bij
   verbindingsverlies, en blijven de laatste posities staan. Kleur/dimmer moeten
   apart aan staan om het effect te zien. Blackout blijft onafhankelijk.
7. Kies **Update movement**. Hiermee pas je de beweging toe in het geheugen.
   Kies daarna apart **Save library** om alle toegepaste bibliotheekwijzigingen
   na een herstart te behouden. Bij een opslagfout blijft de bibliotheek onbewaard;
   wacht zo nodig tien seconden en klik opnieuw Save library. De toegepaste
   beweging hoef je niet opnieuw bij te werken.
8. Kies **Assign to pad →**. De bestaande pad-editor opent op een lege pad, met
   **Movement** en jouw effect geselecteerd. Kies **Update pad** en **Save library**.
   Zijn alle pads bezet, vervang dan zelf een toewijzing onder **Program → Pads**.

Verwijderen met **Delete movement** past de bibliotheek eveneens alleen in het
geheugen aan. Gebruik daarna Save library om de verwijdering te bewaren.

## Patronen

| Patroon | Beweging |
| --- | --- |
| Wave | De armen volgen elkaar in de geselecteerde kanaalvolgorde. |
| Together | Alle gekozen kanalen bewegen tegelijk tussen de eindpunten. |
| Alternating | Afwisselende kanalen lopen een halve cyclus uit elkaar. |

Direction en Spread hebben alleen bij Wave betekenis. De cyclusduur kan van
0,5 tot 120 seconden worden ingesteld. Een nieuwe beweging neemt de actuele
posities in ongeveer een halve seconde over bij 100% playback-snelheid.

## In Live gebruiken

Start eerst een kleurpad en daarna **DK Wave**. De bewegingspad toont **MOVEMENT**,
**ON** en zijn cyclusduur. Opnieuw drukken stopt de beweging en houdt de laatste
posities vast. Dit verschilt van een scene/chase-pad: die zet zijn opgenomen
kanalen bij uitschakelen op nul. **Pause all** pauzeert bewegingen en chases;
**Restart all** begint opnieuw met snelheid 100%.

Er zijn samen maximaal vier actieve playbacks. Een pad met overlappende kanalen
vervangt de hele overlappende playback. Gebruik voor kleur/strobe dus eigen
kanaalselecties. **Stop output** en **BLACKOUT ACTIVE** blijven alle 512
DMX-kanalen op nul zetten, ook de positiekanalen. Een normale bewegingspad blijft
zonder browser draaien; alleen de tijdelijke preview stopt automatisch.

Twee Donkey Kongs op hetzelfde startadres krijgen dezelfde posities. Voor
verschillende bewegingen tussen de lampen gebruik je aparte startadressen en
aparte bewegingsdefinities. De werkelijke motorbeweging hangt af van de lamp en
haar ingestelde snelheid.

## Bewaren en compatibiliteit

- Bewegingen en hun padtoewijzingen zitten in volledige configuratiebackups
  (schema 6). Oudere backups blijven importeerbaar en beginnen zonder bewegingen.
- Showbestanden in het bestaande schema 1 bevatten scenes, chases en pads voor
  die scenes/chases. Bewegingen gaan in deze eerste versie via de volledige backup.
- Een fixture verplaatsen naar een ander adres neemt de beweging mee. Verwijder
  zijn opgeslagen bewegingen voordat je die fixture verwijdert of zijn profiel wijzigt.
- Alleen gereviewde profielen met pan/tilt of expliciet benoemde
  `Beam 1 rotation` t/m `Beam 6 rotation` worden aangeboden. De geïmporteerde
  QLC+-benaming met functie `generic` wordt ondersteund.

De controller berekent de bewegingen met een vaste tabel en integerrekenen,
zonder geheugenallocaties in de playbacklus. De extra schermanimatie draait in
je browser en wordt alleen getekend zolang Movement zichtbaar is.

## Andere fixtures en eigen eindposities

Dezelfde generator werkt met ieder gecontroleerd profiel met positiekanalen.
Definieer ontbrekende kanalen en hun bereik onder **Setup → Fixtures & profiles**.
Een nieuwe beweging gebruikt het gemeenschappelijke bereik van de gekozen assen.
Als hun bereiken niet overlappen, krijgt elke as automatisch eigen eindpunten.

Onder **Channels & advanced** kies je de kanalen en hun volgorde. Met **Own endpoints**
krijgt een kanaal afwijkende From/To-waarden. Van 200 naar 20 loopt tegengesteld aan
20 naar 200. Kanaalspecifieke grenzen staan ook na opnieuw openen zichtbaar aangevinkt.
Deze instellingen worden met Update movement / Save library opgeslagen en gaan mee
in backups en showbestanden. Zonder eigen eindpunten gelden de twee hoofdvelden.

Een gekoppeld fine-kanaal verschijnt bij de as; je selecteert het niet apart.
De 0–255-eindpunten beschrijven het bereik, terwijl de output beide bytes samen
berekent voor vloeiende 16-bits beweging. Profielgegevens worden bij laden verwerkt;
de playbacklus parseert geen JSON en doet geen netwerk- of flashoperaties.

Maximaal zestien assen van één fixture per movement en vier gelijktijdige Live-
playbacks blijven gelden. Meerdere fixtures in één movement en een aparte Pan/Tilt-
figuur zoals een cirkel vallen buiten deze versie. Twee identieke fixtures op
hetzelfde DMX-adres ontvangen vanzelf dezelfde beweging.
