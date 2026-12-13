# Art-Net-IP-filter en kleurpresets (0.11.0)

## Eén toegestane Art-Net-zender

Onder **Settings → Network settings** staat **Allowed Art-Net source IP**.
Leeg betekent: Art-Net-zenders blijven toegestaan zoals voorheen. Vul één IPv4-adres
in om uitsluitend ArtDMX van die computer te accepteren. Gebruik het adres van
de QLC+-computer, niet dat van de ESP32. CIDR, hostnames en meerdere adressen worden
niet ondersteund. Reserveer het computeradres in DHCP om onverwacht wisselen te
voorkomen. **Save and restart** bewaart en activeert de instelling.

De regel geldt voor zowel unicast als broadcast ArtDMX. ArtPoll/discovery blijft
werken voor andere computers. Geblokkeerde pakketten kunnen geen bron claimen en
verversen de signaalverlies-timer niet. Het bestaande Blackout/Hold-gedrag blijft
gelden wanneer de toegestane zender stopt. **Controller status & diagnostics**
toont een teller **IP-filtered**. IP-filtering voegt geen encryptie aan Art-Net toe.

Een update bewaart bestaande netwerkinstellingen. De oude NVS-recordversie wordt
met controle van magic/checksum ingelezen; de nieuwe filterinstelling begint uit.
Een oude back-up begint eveneens zonder filter. Factory reset wist de instelling.

## Acht bewerkbare kleurpresets

Open **Controls → RGBW → Color & presets → Edit color presets**.

1. Kies een slot en geef het een naam.
2. Vul de vier RGBW-waarden in, of kies **Use current faders** om de actuele
   handmatige RGBW-waarden over te nemen.
3. **Apply preset** wijzigt de kleurknop in het werkgeheugen. Dit speelt de kleur
   niet automatisch af en verandert geen scene.
4. **Save studio** bewaart presets samen met de studio, zodat ze een herstart
   overleven. De knop toont een ster zolang er niet-opgeslagen bibliotheekwijzigingen zijn.
5. In Manual activeert een kleurknop de preset voor de geselecteerde Ayra-fixture.
   De huidige master blijft gelden; presetwaarden zijn niet met master vermenigvuldigd.

**Delete preset** maakt een slot leeg. **Restore default presets** zet na bevestiging
de acht oorspronkelijke kleuren terug. **Export presets** downloadt alle acht slots
als JSON. Importeren vraagt bevestiging en valideert alle slots voordat iets wordt
vervangen. Naamgrens: 24 UTF-8-bytes; iedere RGBW-waarde is een geheel getal 0–255.

Dit zijn snelle kleurinstellingen voor de bestaande Ayra RGBW-bediening. Scenes
blijven complete lichtbeelden van alle ondersteunde fixtures. Een scene legt
de helderheid vast; een kleurpreset gebruikt de master die op het moment van
afspelen geldt. Presets kunnen niet tijdens een chase of Armed-planning worden bewerkt.

## Back-up en compatibiliteit

Configuratieback-up schema **3** bevat kleurpresets en het toegestane bron-IP.
Schema 1 en 2 blijven leesbaar; ontbrekende presets krijgen de acht standaardkleuren
en het filter blijft uit. Studio-opslag schema 3 bevat de presets. De bestaande
binaire studio en JSON-schema 2 worden met behoud van fixtures/scenes/chases ingelezen.
Oudere firmware kan schema-3-back-ups niet terugzetten.

## Controles

De native tests controleren bronvergelijking, IP-/formuliergrenzen, presetvalidatie,
verwijderde slots en back-upcompatibiliteit. `tools/check-quickwins.py` bewaart eerst
een lokale configuratiesnapshot in de genegeerde tmp-map. Daarna kan het op een
bijgewerkt apparaat presetopslag en de netwerkfilter testen met uitsluitend nulframes.
De oorspronkelijke filterinstelling en presets worden teruggezet; een aanwezige
Ayra RGBW-cyclus kan met dezelfde fixture/master/snelheid terug worden gezet.
Het script hervat geen willekeurige chase of uitvoer van generieke apparaten.
