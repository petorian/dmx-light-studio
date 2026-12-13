# Show files

Vanaf 0.15.0 kun je onder **Program → Import show** scenes, chases en Live-pads
in één keer toevoegen. Kies het JSON-bestand, druk op **Check show**, bekijk de
inhoud en kies **Import show**. De import vult lege slots in het werkgeheugen. Kies daarna
**Save library** om de bibliotheek na een herstart te behouden. Bestaande scenes, chases, pads, profielen, patch, presets,
netwerk en account worden behouden. De import start geen licht of beweging.

Een showbestand past bij één fixturepatch en profieldefinitie. Bij een andere
patch, onvoldoende vrije slots of ongeldige kanalen weigert de controller het
hele bestand. De nieuwe bibliotheek wordt eerst volledig gecontroleerd en daarna als geheel
in het werkgeheugen geplaatst. Save library schrijft deze naar permanente opslag.
Een gewijzigde bibliotheek na Check show vereist een nieuwe controle.

## Donkey Kong Live Starter

Bestand: [Donkey-Kong-Live-Starter.show.json](../output/shows/Donkey-Kong-Live-Starter.show.json).
Voor PAR 7CH op adres 1 en Donkey Kong 26CH op adres 8. Twee fysieke Donkey Kongs
op hetzelfde adres krijgen identieke waarden. Een ingebouwde motorfunctie kan
op beide lampen een andere beginfase hebben; DMX heeft hier geen fasefeedback.

Het pakket gebruikt zes scene-slots, twee chase-slots en acht pad-slots:

| Pad | Werking |
| --- | --- |
| DK Blue / DK Amber / DK Magenta | Kleur en dimmer voor Bee Eye, zijarmen en PAR |
| DK Slow Move | Wisselt elke vijf seconden tussen Up en Fan; Bee Eye draait rustig |
| DK Color Cycle | Blue → Amber → Magenta; één seconde fade, drie seconden hold |
| DK Strobe | Bee Eye/Beam-strobe; witte/gouden strobe en PAR-strobe blijven uit |
| DK Move Up / DK Move Fan | Afzonderlijke bewegingsinstellingen, inclusief rustige Bee Eye-rotatie |

Na import:

1. Open Live en kies **Take manual control** als Art-Net actief is.
2. Gebruik eerst **Stop output**. Dit zet ook eventuele oude macro-, laser- en
   strobewaarden op nul. Blackout blijft onafhankelijk: zet hem uit wanneer je
   wilt beginnen.
3. Start **DK Blue** en daarna **DK Slow Move**. Beide pads blijven actief.
4. Kies DK Amber of DK Magenta: de kleur verandert, Slow Move blijft lopen.
5. Kies eventueel DK Color Cycle in plaats van een vaste kleur; ook deze kan naast
   Slow Move lopen.
6. Gebruik DK Strobe kort als accent. Druk opnieuw op **DK Strobe** om hem uit te zetten. Alleen de
   strobekanalen worden dan nul.
7. Stop output zet het hele DMX-universe nul. Bij een bewegingspad zet
   uit toggelen zijn kanalen nul; dat kan de motoren naar positie nul laten bewegen.

Kleur, beweging en strobe gebruiken verschillende kanaalselecties. Start geen
oude complete scene tegelijk: die omvat alle kanalen en vervangt de losse pads.
De motorbeweging tussen posities wordt hier geregeld door het snelheidskanaal
van de lamp. De controller interpoleert pan/armkanalen niet als kleur-faders.
De beweging is niet aan het muziektempo gekoppeld.

Lasers, LED-stripmacro's, automatische programma's en resetcommando's zitten niet
in dit pakket. Het oorspronkelijke profiel blijft onaangetast. De Bee Eye krijgt
waarde 140 voor langzame continue rotatie volgens de door de gebruiker opgegeven
werking; de zes armen gebruiken 127 als middenpositie.

## Een volgend bestand laten maken

Beschrijf de fixturepatch, gewenste kleuren/bewegingen en het aantal vrije slots.
Een AI kan dan dit tekstformaat invullen. De ESP32 voert alleen gevalideerde DMX-
waarden en verwijzingen uit; het bestand bevat geen uitvoerbare code.

```json
{
  "format": "dmx-light-show",
  "schema": 1,
  "name": "My show",
  "patch": "<exact patch key>",
  "scenes": [{"id":"blue","name":"Blue","channels":{"17":150,"19":0,"21":255}}],
  "chases": [],
  "pads": [{"name":"Blue","kind":"scene","target":"blue","color":5}]
}
```

`channels` gebruikt absolute DMX-kanalen, inclusief aangevinkte waarden nul.
Niet genoemde kanalen worden niet aangestuurd. Scene-/chase-id's zijn lokaal aan
het bestand; de import koppelt ze aan vrije controller-slots. Alle stappen van
één chase moeten dezelfde kanalen bevatten. `fade` en `hold` zijn milliseconden;
`loops: 0` herhaalt. Padkleuren zijn 0–7: Coral, Amber, Lime, Mint, Cyan, Blue,
Violet, Pink. Namen/id's zijn maximaal 24 UTF-8-bytes.

Maximaal 12 scenes, 4 chases en 16 pads per bibliotheek. De compacte importrequest
mag maximaal 4096 bytes zijn; de browser controleert dat vóór verzending. Dit
starterbestand gebruikt circa 2 KiB. Er wordt geen grote handleiding of permanente
extra importbuffer in het RAM van de ESP32 geladen.
