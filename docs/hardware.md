# Hardwarecontrole

## Officiële bronnen (geraadpleegd 8 december 2026)

- [M5Stack AtomS3-Lite](https://docs.m5stack.com/en/core/AtomS3-Lite):
  ESP32-S3FN8, 8MB; Grove GND/5V/G2/G1; USB-downloadprocedure.
- [M5Unified officiële pin-tabellen](https://github.com/m5stack/M5Unified/blob/master/src/M5Unified.inl):
  Lite RGB-led GPIO35. De frontknop is GPIO41; deze wordt in fase 1 niet gebruikt.
- [PlatformIO AtomS3 board](https://docs.platformio.org/en/latest/boards/espressif32/m5stack-atoms3.html):
  board-ID `m5stack-atoms3`, ESP32-S3, 8MB. De Lite heeft geen LCD;
  er wordt geen M5-schermlibrary gebruikt.
- [MAX13487E/MAX13488E datasheet, Rev 3](https://www.analog.com/media/en/technical-documentation/data-sheets/MAX13487E-MAX13488E.pdf):
  pinbeschrijving en AutoDirection, pagina 11-12; elektrische grenzen pagina 2-3.
- [Ayra Q-Par 4/6 officiële handleiding via Bax](https://www.bax-shop.nl/downloads/products/9000-0031-9641/ayra_q-par_4_6_led_spot_user_manual_en.pdf):
  pagina 7 menukeuze en pagina 10 de 4CH RGBW-tabel, alle waarden 0..255.
- [esp_dmx 4.1.0 documentatie](https://github.com/someweisguy/esp_dmx/tree/v4.1.0):
  UART/interrupts/timers, vaste 8N2, pinselectie en BREAK/MAB-configuratie.

## TTL485-opdruk is nog niet fysiek bevestigd

TTL485 V2.0 is geen uniek, herleidbaar fabrikantmodel. Er zijn varianten en
tegenstrijdige TXD/RXD-benamingen. Een
[leverancierspagina](https://www.nznelectronics.co.nz/products/max13487-ttl-rs485-autodirection-module)
noemt TXD als ingang, maar vormt geen bewijs voor jouw exemplaar.
De code gebruikt jouw opgegeven GPIO1 naar de **functionele TTL-ingang**.

Controleer spanningsloos de verbinding van de aangesloten modulepin naar
**DI, pin 4** van een daadwerkelijk als MAX13487E gemarkeerde chip.
**RO, pin 1**, is de ontvangstuitgang en moet los blijven. Wissel TXD/RXD
niet op goed geluk: RO kan 5 V leveren aan de niet-5V-tolerante ESP32.
Verifieer ook eventuele tussencomponenten en de chipmarkering.
Een foto/schema van jouw exacte module ontbreekt; de opdruk is dus onbevestigd.

Bij de MAX13487E is **A (pin 6) niet-inverterend**, **B (pin 7) inverterend**.
Daarmee past A naar XLR3/Data+ en B naar XLR2/Data-. Controleer of de
modulelabels inderdaad op die chippinnen uitkomen. Andere transceivers kunnen
een andere A/B-benamingsconventie gebruiken.

## AutoDirection en DMX

De MAX13487E ondersteunt 500 kbit/s en is qua datasnelheid geschikt voor
250 kbit/s. DI laag houdt de bus actief laag, dus een lange BREAK wordt niet
door een eenvoudige zendtijdtimeout afgebroken. Na een stijgende DI-flank
geeft de driver de bus vrij zodra de differentiële spanning de interne
drempel passeert. Externe bias houdt vervolgens de mark vast.

Dit betreft zowel MAB, stopbits als de pauze tussen frames. Correcte DMX
met deze module is daarom **voorwaardelijk**, niet gegarandeerd door alleen
de baudrate. Meet met de werkelijke kabel, lamp en 120-ohm eindafsluiting
of de mark stabiel positief blijft. Bias moet A-B boven +200 mV houden,
met praktische marge en voldoende snelle flanken. Slechte bias kan een
perfecte TTL-golfvorm op de RS485-zijde onbruikbaar maken.

Een globale berekening is Vdiff = 5V * Rt / (Rpullup + Rt + Rpulldown),
zonder ontvangerbelasting en toleranties. Twee parallelle terminators
maken Rt ongeveer 60 ohm en verlagen deze spanning verder.
De biaswaarden en een mogelijk ingeschakelde moduleterminator zijn onbekend.
Pas componenten pas aan na identificatie/meting; geen vaste weerstandwaarde
is hier als bewezen oplossing opgegeven.

Deze adapter is niet als DMX-zender gecertificeerd en heeft geen aangetoonde
galvanische isolatie. Bij instabiele mark/busniveaus is een geschikte
DMX-transceiver met expliciete enable een mogelijke hardwarevervolgstap.
Deze fase test alleen de Ayra LED-PAR. De moving head en lasers blijven los.
