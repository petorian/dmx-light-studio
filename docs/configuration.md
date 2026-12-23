# Instellingen

## Eerste setup en herstel (0.8.0)

Nieuwe of geresette controllers starten zonder initieel adminwachtwoord. Het
open setupnetwerk biedt uitsluitend de verplichte wachtwoordwizard. Je kiest
zelf een wachtwoord; na herstart beschermt dit het setupnetwerk en adminaccount.
Bediening, Art-Net en planning zijn tijdens de open setup vergrendeld. De gewone
configuratie en eventueel bestaande admincredentials blijven bij updates behouden.
Zie [network.md](network.md) en de [gebruikershandleiding](../output/pdf/DMX-Light-Studio-Handleiding-NL-v0.8.0.pdf).

## Ayra 7CH

Firmware 0.6.1 ondersteunt Ayra-profiel 0 (4CH) en 2 (7CH); het onbekende
profiel 1 behoudt zijn ID. Modus en footprint worden via Bewaar studio opgeslagen.
Zie [ayra7.md](ayra7.md) voor kanaalindeling en omschakelen met bestaande scènes.

## Fase 6

Firmware 0.6.0 voegt een lokale Tijdshow-editor toe. Planning, showduur en
verbruikte starttijd staan los van de studio in `/schedule.bin` op LittleFS.
NTP gebruikt Amsterdamse zomer-/wintertijd. Automatische start inschakelen vereist verse tijd;
een uitgevoerde of gemiste start wordt niet hervat. Zie [scheduler.md](scheduler.md).

## Fase 4/5

Firmware 0.5.0 heeft acht fixtures, twaalf scènes en vier chases met zestien
stappen. Fixtures/scènes/chases staan apart van de kanaalindeling in
`/studio.bin` op LittleFS, met versie en checksum. Bewaar studio schrijft
expliciet, met een limiet van tien seconden. Zie [studio.md](studio.md).
De master schaalt nu alle gepatchte RGBW-fixtures in webbediening/rondgang;
bij playback zijn masterwaarden al in de opgenomen scènes verwerkt.

## Fase 3

De webbediening staat op `/`, netwerkconfiguratie op `/settings`.
Runtimekeuze: Art-Net, Web of eenvoudige RGBW-rondgang. Vanaf 0.28.7 start de
controller in Manual met nulwaarden; kies Art-Net expliciet voor een externe zender.
Een ingeschakelde toekomstige Schedule behoudt de bestaande wachtmodus na herstart.
De globale blackout heeft voorrang op alle bronnen.
De master begint op 64/255 en schaalt alleen de vier Ayra-kanalen bij Web
en rondgang. Startadres 1..509; rondgangduur per stap 250..10000 ms.
Deze bedieningswaarden worden niet automatisch opgeslagen of hervat.
Kanaalnamen en maximaal acht groepen worden alleen via Bewaar indeling
naar LittleFS geschreven. Alle webassets zitten in de firmware zelf.

## Fase 2

Netwerkinstellingen staan in één versiegebonden NVS-record. Wijzigen via
het AP-configuratieportaal: SSID, WPA2-passphrase, hostname, DHCP of statisch
IP/gateway/subnet/DNS, universe 0..32767, timeout 1000..30000 ms,
Blackout of Hold. Zie `network.md`. Ongeldige records worden verworpen.

Standaarden: hostname `dmx-controller`, DHCP, universe 0, timeout 2500 ms,
Blackout. Het unieke AP-wachtwoord wordt op het apparaat gegenereerd.
Een reboot herstelt nooit oude DMX-waarden. De kleurtest is alleen actief
bij bouwen van de omgeving `phase1-test`.

## Hardwaretest

Compileertijdinstellingen staan in `include/config.h`:

| Instelling | Waarde |
| --- | --- |
| Firmware | 0.6.1-ayra7 (of aparte hardwaretestbuild) |
| TX / statusled | GPIO1 / GPIO35 |
| UART | 1, 250000, 8N2 |
| BREAK / MAB | 176 us / 16 us |
| Frameperiode | 33 ms (~30,3 Hz) |
| Kleurduur | 2000 ms |
| DMX-helderheid | 64/255 |
| Startcode / kanalen | 0 / 512 |
| Fixture-adres en modus | A001 / 4CH |

Gebruik geen DMX-adres 0. Frame-index 0 is de startcode, index 1 is kanaal 1.
Alleen de Ayra op adres 1 is fysiek getest; de Art-Net-output omvat alle 512 kanalen.
Geen periodieke flashwrites. Netwerkconfiguratie wordt alleen expliciet opgeslagen.
esp_dmx initialiseert intern NVS voor zijn libraryfuncties; de testcyclus
schrijft geen presets of instellingen naar flash.
