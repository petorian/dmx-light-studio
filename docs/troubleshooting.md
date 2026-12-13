# Troubleshooting en metingen

## Geen licht of verkeerde kleuren

Controleer voeding, gemeenschappelijke GND, lamp A001 en CHND 4CH,
DMX IN in plaats van OUT, connectorpinnummers en een werkelijke DMX-kabel.
Controleer DI/RO en A/B volgens `hardware.md`; leid de polariteit niet
uitsluitend af uit de kleurnaam of opdruk. Kanaalwaarden moeten afwisselend
64,0,0,0 / 0,64,0,0 / 0,0,64,0 / 0,0,0,64 / 0,0,0,0 zijn.
De 4CH-modus heeft geen afzonderlijke masterdimmer. Een andere kanaalmodus
kan daarom heel ander gedrag geven.

## Flikkeren

Meet markspanning onder belasting: AutoDirection vereist voldoende bias.
Controleer de terminator en eventuele extra afsluitweerstand op de adapter.
Test eerst één lamp met korte kabel. Een softwareteller met nul fouten
sluit slechte RS485-niveaus, kabelreflecties of UART-uitgangsjitter niet uit.

## Geen USB-monitor of upload

Gebruik een datakabel, controleer de werkelijke COM-poort en sluit andere
monitors. Activeer zo nodig M5Stack-downloadmodus (reset ongeveer 2 s
vasthouden tot groene indicatie). Controleer na reset de poort opnieuw.
Geen monitor nodig voor het starten van de test; de banner herhaalt elke 5 s.

## Logic analyzer / oscilloscoop

1. Meet GPIO1 t.o.v. GND met een 3,3V-compatibele analyzer. Decodeer UART
   250000 baud, 8 databits, geen pariteit, 2 stopbits, niet geïnverteerd,
   LSB eerst. Gebruik bijvoorbeeld minstens 10 MS/s.
2. Verwacht idle hoog, BREAK laag circa 176 us, MAB hoog circa 16 us.
   Controleer als transmittergrenzen minimaal 92 us BREAK en 12 us MAB.
3. Daarna startcode 0 en exact 512 dataslots. Eén bit = 4 us; één 8N2-slot
   = 44 us. Controleer kanaal 1..4 en dat 5..512 nul blijft.
4. BREAK-tot-BREAK ongeveer 33 ms; meet meerdere frames en de spreiding.
   Vergelijk de monitorframerate met de werkelijk gemeten busframes.
5. Meet vervolgens A-B met een geschikte differentiële probe. Bij twee
   gewone scopekanalen: beide massa's uitsluitend naar circuit-GND,
   probes op A en B, math CH_A - CH_B. Zet geen geaarde massaklem op A of B.
   Houd rekening met common-mode- en ingangsspanningslimieten.
6. Mark moet A-B positief zijn, BREAK negatief. Controleer het gehele MAB,
   de stopbits en de ~10 ms tussen frames op instorten of ruis. Doe dit met
   de uiteindelijke 120-ohm eindterminator en aangesloten lamp.

Sluit een gewone 3,3V-logic-analyzer nooit rechtstreeks aan op de 5V RO
of de differentiële RS485-lijnen. Gebruik daarvoor een passende ontvanger
of meetprobe. De elektrische en timingmetingen zijn nog niet uitgevoerd.
