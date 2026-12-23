# Plan en architectuur

## Fase 6

`scheduler_model.h` bevat pure kalender-/startvalidatie en monotone timers.
`scheduler.cpp` gebruikt een SNTP-callback met beschermd tijdstempel; zonder
een ontvangen antwoord na boot is de klok nooit betrouwbaar voor een start.
Automatische start inschakelen kiest de exclusieve Scheduled-bron; deze gebruikt de studio-speler
vanaf een nulframe op 100% snelheid. De centrale `control.cpp` blijft de enige
DMX-publisher. De duur/testcountdown gebruikt 64-bit `esp_timer`, onafhankelijk
van NTP-klokcorrecties en millis-overflow. Het starten wordt eerst persistent
verbruikt; bij mislukte opslag blijft de lichtoutput nul. Zie [scheduler.md](scheduler.md).

## Fase 4/5

`studio_model.h` bevat de fixturepatch, scènes en non-blocking chase-speler
in vaste arrays. `studio_json.h` valideert JSON naar een tijdelijk object vóór
een mutatie; `studio.cpp` verzorgt expliciete LittleFS-opslag en playback.
`control.cpp` blijft de enige publisher naar DMX, met een exclusieve Playback-bron
en blackout erboven. Er zijn geen heapallocaties in de chaseberekening.
De RGBW-master schaalt de bekende RGBW-footprints; scènes slaan de berekende
output op en playback schaalt die niet nogmaals. Zie [studio.md](studio.md).

JSON-POST's op `/api/studio` hebben maximaal 4096 bytes en CSRF in een header.
Iedere client heeft een requestbuffer van 6145 bytes; de vier bestaande
clients en twee WebSocket-limiet blijven behouden. Verzendtimeout: drie
seconden zonder voortgang, maximaal vijftien seconden totaal.

## Fase 3

Vanaf 0.3.1 bewaart `auth_session.h` maximaal acht willekeurige 128-bit
sessietokens in RAM met een maximumduur van 24 uur. Tokens worden niet
in flash opgeslagen en vervallen bij herstart. Een HttpOnly-cookie op `/`
maakt de aanmelding gedeeld tussen pagina's en realtimeverkeer. Alleen
hoofdpagina en instellingen mogen een HTTP Basic-inlogvenster openen;
achtergrondverzoeken krijgen een gewone HTTP401 zonder challenge.

`controller.h` bevat de platformonafhankelijke outputkeuze: Art-Net, Manual
of Automatic, met een latched blackout boven alle bronnen. `control.cpp`
is de enige applicatiemodule die complete frames aan de DMX-driver publiceert.
Art-Net schrijft uitsluitend de externe bronbuffer; HTTP-opdrachten wijzigen
uitsluitend expliciete webinstellingen. Dit voorkomt bron-races.

`web_api.cpp` maakt statussnapshots en valideert schrijfopdrachten. `portal.cpp`
behoudt non-blocking sockets op poort 80 en multiplexeert vier clients,
waarvan maximaal twee WebSockets. Status wordt maximaal 4 Hz verzonden;
DMX blijft 30 Hz. De begrensde WebSocket-parser staat in
`websocket_protocol.h`; schrijfopdrachten gaan via HTTP met CSRF-validatie.
Frontendassets uit `data/` worden samen met de firmware ingebed.

Kanaalnamen en groepsfilters staan in RAM, met expliciete opslag naar
LittleFS via tijdelijk bestand/rename en versie/checksum. Zo passen alle
512 namen zonder het kleine NVS-partition voor wifi vol te schrijven.
De originele hardwaretest wordt afzonderlijk zonder netwerkmodules gebouwd.

## Fase 2

Na bevestiging van de fysieke RGBW-test is fase 2 toegevoegd. De DMX-driver
blijft zelfstandig op core 1 met een complete buffersnapshot werken.
De applicatie publiceert standaard een nulframe. Vanaf 0.28.7 is de standaardbron
Manual; een externe Art-Net-zender bestuurt de uitgang pas na expliciete bronkeuze.
De kleurcyclus is beschikbaar via de aparte buildomgeving `phase1-test`.

- `settings.h/.cpp`: begrensde configuratie, IPv4/hostname-validatie en een
  versiegebonden NVS-record met checksum; alleen expliciet opslaan schrijft flash.
- `network.h/.cpp`: DHCP/statisch IP, mDNS, reconnect, fallback-AP en de
  fysieke configuratieknop. Wifi-wachtwoorden staan niet in de broncode.
- `artnet_protocol.h`: platformonafhankelijke parser, discovery-antwoord,
  bronselectie, sequentiecontrole en watchdog.
- `artnet.cpp`: non-blocking UDP6454; maximaal acht datagrammen per loop,
  vaste ontvangbuffer van 531 bytes; oversized datagrammen worden verworpen.
- `portal_protocol.h`: begrensde HTTP/form-parser en configuratievalidatie.
- `portal.cpp`: één non-blocking TCP-client op LAN en AP, vaste requestbuffer,
  maximaal drie seconden per request/response, Basic-auth en een CSRF-token.

Versie 0.2.1 zet de DHCP-hostname vóór `WiFi.mode`, houdt de instellingenserver
ook na sluiten van het setup-AP open en migreert lange setup-codes naar tien
eenvoudig te typen willekeurige tekens. De netwerkconfiguratie blijft behouden.

Er is één outputeigenaar: de eerste geldige ArtDMX-bron (IP én Physical).
Andere bronnen worden geteld en genegeerd tot de eigenaar verloopt.
Er is geen onbedoelde mix tussen de kleurtest en externe DMX-waarden.
Bij boot altijd blackout; bij timeout blackout of expliciet ingestelde hold.
De outputtaak blijft ook tijdens ontvangst, wifi-reconnect en portalverkeer lopen.

De parser zelf alloceert niet in het Art-Net-pad. HTTP/form-verwerking mag
begrensde strings alloceren buiten de tijdkritische DMX-taak. Wifi/lwIP en
de frameworkdrivers hebben hun eigen interne allocaties. De aanvullende
netwerkfuncties gebruiken alleen libraries uit de vastgelegde Arduino-core.

Art-Net-ondersteuning is bewust beperkt tot ArtPoll/ArtPollReply en ArtDMX.
ArtSync, merging, RDM, remote ArtAddress en een claim van volledige
Art-Net-productcertificering vallen buiten deze fase. De OEM-code 0xFFFF
identificeert dit als ongeregistreerd prototype; geen bestaande fabrikant
wordt nagebootst. Universe 0 blijft beschikbaar voor de gevraagde QLC+-compatibiliteit.

Zie `network.md` voor configuratie, beperkingen en de fysieke acceptatietest.

## Fase 1 implementatieplan

1. Lege projectmap vaststellen en officiële documentatie controleren.
2. PlatformIO/Arduino-versies en kleine libraries vastleggen.
3. Startcode-0-frame met 512 kanalen en gecontroleerde kanaalgrenzen maken.
4. UART1/esp_dmx op GPIO1, automatische zendrichting zonder RTS/DE configureren.
5. Eigen FreeRTOS-taak voor circa 30 Hz output en consistente buffersnapshot.
6. Non-blocking 2-seconden kleurcyclus, RGB-statusled en USB-logging toevoegen.
7. Compileren, grens/frame/cyclustests controleren en fysieke test documenteren.
8. Stoppen voor de fysieke bevestiging. Niet uploaden zonder toestemming.

## Modules

`dmx_frame.h` bevat platformonafhankelijke frameopbouw en grenscontrole.
`dmx.cpp` bezit de hardwaredriver. `main.cpp` verzorgt uitsluitend de
Ayra-testcyclus, statusled en logging. Instellingen staan in `config.h`.

De applicatie publiceert één compleet 513-byte frame onder een ESP32 spinlock.
De outputtaak kopieert het onder dezelfde lock naar een eigen snapshot.
Alleen deze taak schrijft naar de librarybuffer; na iedere verzending wacht
de taak maximaal 100 ms op voltooiing voordat die buffer weer wordt gewijzigd.
Er zijn geen heapallocaties per frame. Driver en taak alloceren eenmalig
bij opstarten. Nulframe is de initiële output.

UART doet de 250000-baud 8N2-serialisatie; esp_dmx verzorgt BREAK en MAB
met UART/interrupts/hardwaretimer. Dit is geen GPIO-bitbanging. De taak
wordt op core 1 met prioriteit 4 ingepland; de Arduino-loop heeft lagere
prioriteit. Relatieve kleurplanning gebruikt millis met unsigned aftrekken.
De cyclus loopt na de millis-overflow opnieuw in fase; dat is voor deze test
acceptabel en geen kalender-/showplanner.

`vTaskDelayUntil` plant frames elke 33 ms (~30,3 Hz). Het 513-slot frame
duurt 22,572 ms, plus 176 us BREAK en 16 us MAB (~22,764 ms totaal),
zodat ruim 10 ms mark tussen frames resteert. Taakplanning kan jitter toevoegen;
de ingestelde golfvorm moet nog worden gemeten. Toekomstig netwerkverkeer
is nog niet getest. De code heeft geen lange delay-calls of drukke wachtlussen.

Bij driverfalen telt de taak een fout en schort zichzelf op om niet in een
mogelijk actieve buffer te schrijven. Logging en foutled blijven werken.
Dit garandeert geen blackout op de lamp: gedrag bij signaalverlies is
fixture-afhankelijk. Geen automatische restart na een fatale driverfout.

Na de geslaagde hardwaretest zijn de fase 2-modules hierboven toegevoegd.
Fasen 3-7 volgen afzonderlijk; er zijn geen lege API's die ongeïmplementeerde
bedienings-, show- of beveiligingsfuncties suggereren.

## Netwerk en eerste authenticatie — 0.17.0

De wifi-radio gebruikt exclusief STA óf AP. Een kleine statusmachine begrenst
iedere expliciete clientpoging op 30 seconden. Terugval naar AP is vergrendeld
tot FRONT/modusknop of herstart; er zijn geen achtergrondscans. De DHCP-server
krijgt een expliciete leasepool en zijn status wordt gecontroleerd. Interfacewissels
ruimen oude clients op en openen de HTTP-listener opnieuw zonder sessies,
configuratie of lokale playbacks te resetten.

De DMX-outputtaak blijft op core 1 met prioriteit 4; de applicatielus heeft
lagere prioriteit. Wifi-systeemtaken gebruiken core 0. De eerste HTTP Basic-
wachtwoordcontrole draait nu eveneens op core 0 in één slapende achtergrondtaak
met prioriteit 1 en 6144-byte stack. Verificatie gebruikt dezelfde PBKDF2-HMAC-SHA256
met 20.000 rondes; het credentialformaat is ongewijzigd. Normale requests gebruiken
de bestaande sessiecookie en starten geen nieuwe afleiding.

Er bestaat maximaal één verificatiejob. De vier bestaande HTTP-clientplaatsen
begrenzen de wachtrij; wachtende requests hebben een begrensde timeout. Tickets
voorkomen dat een gesloten of hergebruikte client een oud resultaat krijgt.
Wachtwoordwijzigingen verhogen de credentialgeneratie, zodat een resultaat voor
een oud wachtwoord niet later kan worden geaccepteerd. Bij annuleren worden
resultaat en tijdelijke wachtwoordbuffers opgeruimd. Korte critical sections
beschermen alleen deze kleine jobadministratie; de cryptoberekening gebeurt
erbuiten. Sessies, library, playback-engine en DMX-framebuffers worden niet door
de verificatietaak gewijzigd. Tussen verificaties wacht de taak minimaal één
scheduler-tick, zodat ook bij een aanmeldburst de idle/watchdog-taak kan draaien.

De playbackberekening zelf blijft in de applicatielus. Een onafhankelijke DMX-
framerate bewijst op zichzelf niet dat nieuwe bewegingswaarden worden berekend;
daarom omvat de hardwaretest ook API-/browserrespons tijdens nieuwe aanmeldingen
naast de framerate en fouttellers. Opslag- en accountwijzigingen blijven aparte
beheerhandelingen; dit is geen claim van harde realtime voor alle webacties.


## Generieke fixturebediening (0.18)

Profielkanalen bevatten optioneel `group` (kleursectie) en
`position: {min,max,fine?}`. `fine` is het 1-based kanaalnummer binnen de footprint.
Functies `position` en `colorwheel` vullen Pan/Tilt en RGBW aan. De parser valideert
bereiken, unieke kleurcomponenten en unieke fine-links, en bewaart alleen de
bekende velden. Kerngegevens zitten na het laden in vaste kanaalarrays; de
playbacklus parseert geen profiel-JSON en alloceert geen geheugen.

De browser en firmware delen dezelfde indeling: expliciete groepsnamen hebben
voorrang; onbenoemde RGBW-componenten worden op volgnummer gekoppeld. De nieuwe
form-command `fixtureColor` bevat fixture-index, groeps-ID (0 = alle groepen),
componentmasker en libraryrevision. De firmware valideert alles vóór een atomaire
wijziging van de geselecteerde kleurkanalen. Kleuren veranderen geen positie,
effect, control source of opgeslagen library. Alleen Manual is toegestaan.

Een movement kan per gekozen as eigen byte-eindpunten in `limits` bewaren.
Ontbrekende of null-items gebruiken de bestaande algemene eindpunten. Het
integer-golfmodel berekent een gekoppelde as als één 16-bits positie; maskers en
Live-overlap omvatten beide bytes. De overname van een halve seconde interpoleert
beide bytes samen en begrenst een ongeldige uitgangspositie tot het profielbereik,
ook direct bij starten. Dit voorkomt een aanloop door een macrogebied.

De canonieke tekst van oude profielen blijft identiek, zodat bestaande patchkeys
behouden blijven. Alleen de lezer herkent oude Beam 1–6 rotation-labels voor
compatibiliteit; de editor/generator gebruikt geen lampmodel om kanalen te kiezen.
In-use profielupdates mogen alleen capabilities uitbreiden zonder de fysieke
layout te wijzigen, en worden teruggedraaid als bestaande movements/scenes ongeldig
worden. De bestaande expliciete library-opslag blijft gelden.


## Zelfstandige light engine en grotere bibliotheek (0.19)

De applicatietaak blijft eigenaar van configuratie, editing en netwerk. Zij
bereidt een vast, trivially-copyable renderplan voor met basisframe, actieve
lagen, timing, masks, fade-maskers en positie/fine-gegevens. Eén mailbox bevat
steeds het nieuwste volledige plan. Een aparte taak op core 1 (prioriteit 3,
6144-byte stack) berekent iedere 25 ms het actuele lichtbeeld en publiceert naar
de DMX-taak (prioriteit 4). Ook DMX verstuurt nu iedere 25 ms: 40 Hz.

De render-taak gebruikt geen sockets, JSON, flash of heapallocaties. Chase-scenes
worden via const-referenties gelezen; vóór wijziging van de library wordt een
bevestigde retire-barrière doorlopen. De render-taak verwijdert dan haar
referenties en houdt het laatste frame vast. Een edit vindt pas plaats na de
bevestiging. Hierna publiceert de applicatie een nieuw plan. Buiten deze korte
overname berekent de taak ook tijdens trage webacties zelfstandig door.

De applicatie houdt het bedieningsmodel bij voor commands en status. Dat model
wordt nu op maximaal 40 Hz bijgewerkt in plaats van bij iedere hoofdloop; bij een
bedieningsactie gebeurt dit direct. Chase-duur en fade-maskers worden bij starten
vastgelegd. Preview heeft ook in het renderplan een tienseconden-eindpunt;
scheduled playback krijgt een eigen deadline. Beide blijven begrensd wanneer de
applicatietaak tijdelijk bezig is. Blackout verandert alleen het verstuurde frame;
de bronberekening en tijd blijven lopen.

De scene-capaciteit is 32, chase-capaciteit 8. Het oude binaire LegacyLibrary-
formaat blijft expliciet 12/4, onafhankelijk van de nieuwe constanten. Schema 7
schrijft de nieuwe aantallen; schemas 1–6 met 12/4 worden aangevuld met lege slots.
De padindeling blijft zestien knoppen, met behoud van oude indices 12–15 voor
legacy-chasepads. Referenties kunnen nu scene 31/chase 7 (0-based) bevatten.

Backups schrijven rechtstreeks vanuit de bestaande objecten naar een tijdelijk
bestand; geen volledige Snapshot-kopie en geen tweede grote HTTP-responsebuffer.
De downloader verstuurt het bestand in stukken van 1024 bytes. Er is maximaal één
backupdownload tegelijk. Herstel filtert eerst metadata en indexeert de root,
waarna arrays item voor item worden gelezen. Geheugencapaciteiten gebruiken waar
nodig ArduinoJson-slotgroottes zodat native tests en ESP32 dezelfde grenzen dekken.
Maximaal 96 KiB backup, met behoud van de bestaande journalprocedure voor herstel.

WebSocket verstuurt een gedeelde status viermaal per seconde. Zijn de manual-
waarden gelijk aan de output, dan vervalt de dubbele array; de browser reconstrueert
haar. De HTTP-state blijft volledig voor andere clients. Metingen omvatten
render-ticks, werkelijk gewijzigde bronframes (ook tijdens blackout), maximale
pauze/rekentijd, late ticks, DMX-pauzes en minimum/grootste vrije heapblok.

Dit maakt lokale playback onafhankelijk van webverwerking. Art-Net-ontvangst en
schedule-startbeslissingen blijven in de applicatielus. Flash/NVS-schrijfacties
kunnen beide cores kort ophouden door flash-cacheblokkering; het is geen harde
realtimegarantie tijdens beheer of opslag. Lopende schedules hebben wel een
onafhankelijk berekende stopdeadline in het renderplan.


## Shows — 0.24.0

De bibliotheek bevat vier `sequences`, elk met maximaal zestien scene-/chase-cues.
De bestaande `shows` in C++ blijven de acht chases; die naam blijft intern bestaan
voor bestandscompatibiliteit. Pad-kind 4 verwijst naar een nieuwe Show. Scheduler-
selecties 0..7 blijven chases; 8..11 verwijzen naar Shows. De binaire planningsstructuur
blijft gelijk. Oudere bibliotheken/backups migreren met vier lege Show-slots.

De Show-runner gebruikt een monotone klok; pausestatus en verstreken tijd gaan
mee in het renderplan. De renderer kiest zelf de huidige cue en chasefase bij
ieder frame, zonder JSON, flash of heapallocatie. Daardoor hangt een lopende Show
niet af van het tempo van webverzoeken. Totale duur is begrensd tot zestien uur.
Shows nemen exclusief de output over, herhalen chase-cues voor de opgegeven duur
en leveren na het einde een nulframe, ook wanneer de applicatielus later bijwerkt.
Een retirement-barrier wist zowel laagverwijzingen als de Show-bibliotheekpointer
voordat de bibliotheek mag veranderen. Bronwisselen annuleert de Show.

Bibliotheek lezen/schrijven gebruikt per-item JSON-buffers van 16 KiB, inclusief
Shows. Backup-export schrijft eerst alleen metadata (32 KiB-buffer), geeft die
buffer vrij en schrijft vervolgens bibliotheekitems. Er is geen volledige 96 KiB
JSON-boom meer nodig voor export. Tijdelijk bestand + rename en de bestaande
herstelintentie blijven behouden. Backup/bibliotheek-schema is nu 8.


## Gelijktijdige Show-acties — 0.25.0

Elke cue heeft nu één duur en maximaal vier compacte `CueAction`-verwijzingen.
De renderer schrijft onafhankelijke scene-/chase-/Movement-acties op hetzelfde
nulframe en gebruikt voor alle acties dezelfde pauzeerbare cueklok. Er zijn geen
nieuwe taken, polls, sockets of allocaties per frame. Movement gebruikt de bestaande
integergenerator en gekoppelde fine-kanalen. Elke nieuwe cue begint zijn acties opnieuw.

Bij opslaan/import en starten wordt de union van kanaalmaskers gecontroleerd:
lege of overlappende acties worden geweigerd. Scene-/chase-/Movement-wijzigingen
worden teruggedraaid wanneer ze een bestaande Show ongeldig maken. De editor
gebruikt dezelfde maskers voor uitleg; de backend blijft doorslaggevend.
Schema 9 schrijft `steps[].actions`; oude `kind`/`target`-stappen migreren naar één
actie. Catalogue-JSON heeft 48 KiB tijdelijke capaciteit voor maximaal gevulde
Show-metadata. De bibliotheek groeit statisch met 512 bytes, zonder extra framebuffers.


### Profile-based blackout (0.26.0)
`studio::blackoutPolicy` builds a fixed 513-bit keep mask and 513-byte forced-value frame when the patch/profile changes. Engine fallback, prepared render plans and the pinned light engine use the same policy. Effects render continuously, then blackout filters their output; it does not pause clocks or clear source state. The realtime loop performs no JSON parsing or allocation. Position/fine pairs are always preserved; other motion/control channels require an explicit keep rule. Unpatched/unspecified channels retain the conservative zero fallback.
