# Tijdshow en oud-en-nieuwmodus

Open **Program > Schedule**. De controller gebruikt de tijdzone Europe/Amsterdam,
inclusief zomer- en wintertijd. De countdown gebruikt de controllerklok.

## Tijd instellen via de hotspot

1. Controleer of datum en tijd van je telefoon of computer kloppen.
2. Verbind met de hotspot en open **Setup > System > Clock & time**,
   of **Program > Schedule**.
3. Druk op **Sync time with this device**. De controller neemt de huidige
   UTC-tijd van de browser over. Internet is hiervoor niet nodig.
4. Controleer de weergegeven lokale tijd en **Synced from browser**.

De browser hoeft daarna niet open te blijven: de klok loopt in de controller door.
Er wordt niet automatisch gesynchroniseerd bij openen van een pagina; andere
browsers kunnen daardoor de klok niet ongemerkt overschrijven. Na iedere herstart
is een nieuwe synchronisatie nodig. Een synchronisatie blijft maximaal zes uur
bruikbaar voor automatisch starten; daarna toont de app **Clock sync expired**.

Bij een verbinding met een bestaand netwerk kan NTP de tijd leveren. **Sync via
NTP** vraagt een nieuwe poging aan; **Synced via NTP** verschijnt pas na een
ontvangen antwoord. De knop is in hotspotmodus uitgeschakeld. Een ontvangen
NTP-antwoord vervangt de browser als zichtbare tijdbron.

Beide handmatige synchronisatieknoppen zijn geblokkeerd zolang een planning
**Armed** is of playback/tijdshow actief is. Kies eerst **Disarm** en stop playback.
Bij een na herstart nog armed planning: Disarm, tijd synchroniseren, opnieuw Arm.
Automatische NTP-vernieuwing door de SDK blijft werken zoals voorheen.
Tijd synchroniseren wijzigt geen scenes, chases, pads of opgeslagen bibliotheek,
en schakelt een planning niet vanzelf in.

## Planning instellen

1. Maak een chase bij **Program > Chases** of een [Show](shows.md) bij **Program > Shows** en kies **Save library**.
2. Kies het item bij **Chase / Show**, een lokale startdatum/tijd en (bij een chase) een showduur van
   1..3600 seconden. **Use next New Year** vult het volgende nieuwjaar in.
   Voor een Show wordt de totale duur automatisch uit de stappen overgenomen.
3. **Save schedule** bewaart alleen de instelling; er start niets automatisch.
4. Kies **Arm** om de automatische start in te schakelen.

Automatische start inschakelen vereist een gesynchroniseerde klok, een opgeslagen chase en een
nog niet uitgevoerde tijd minimaal vijf seconden in de toekomst. Het kiest
Tijdshow als exclusieve bedieningsbron en zet de output op nul tot de start.
Art-Net kan blijven ontvangen, maar overschrijft de tijdshow niet.

Een ingeschakelde planning blijft na herstart bestaan. De klok moet na iedere
herstart opnieuw via NTP of de browser worden gesynchroniseerd. Zonder die synchronisatie is een
eventueel achtergebleven RTC-tijd nooit genoeg om automatisch te starten.

## Start, stoppen en test

**Nu starten** speelt de geselecteerde chase meteen voor de ingevulde duur.
**Test over 5 seconden** telt eerst vijf seconden af en speelt daarna die
chase voor dezelfde duur. Beide gebruiken een monotone timer, werken ook
zonder NTP en veranderen of verbruiken de kalenderplanning niet. Een reeds
ingeschakelde planning moet je eerst uitschakelen.

De eerste fade begint bij nul, snelheid is 100%. Een chase die eerder klaar
is houdt zijn laatste scène tot de ingestelde showduur om is. Daarna stopt
de output op nul in Webbediening. Een klokcorrectie of netwerkverlies tijdens
afspelen verandert de showduur niet. Er is geen hervatting na reboot.

**Stop tijdshow** stopt de show op nul en zet een eventuele planning op Disarmed.
Een bronwissel naar Web, Art-Net of rondgang doet hetzelfde vóór de nieuwe
bron wordt ingeschakeld. **Disarm** maakt de kalenderplanning inactief.
Blackout heeft altijd voorrang; de monotone showtijd loopt daarbij door.
Als blackout al actief is op de geplande start, wordt die start overgeslagen.

## Eenmalige uitvoering en gemiste start

Vóór de eerste lichtoutput wordt de starttijd als verbruikt naar flash
geschreven en wordt de planning uitgeschakeld. Na stroomverlies of een
teruggezette klok wordt die planning daarom niet opnieuw afgespeeld.
Ook inschakelen op of vóór de hoogst verbruikte starttijd is geblokkeerd.
Een volgende planning moet een nieuwe toekomstige tijd hebben.

De start wordt alleen binnen de eerste seconde van het geplande tijdstip
geaccepteerd. Bij een te late synchronisatie of een verlopen klok wordt de start
als gemist/onbetrouwbaar opgeslagen en overgeslagen. Er is geen inhaalshow.
Dit is een netwerkgestuurde start met loop-/flash-/frametiming; geen claim
van harde realtime of exact gelijktijdige optische output.

Bij een opslagfout tijdens het verbruiken wordt niet gestart. De fout wordt
vergrendeld zonder een snelle schrijf-/startretrylus. Expliciet Stop of een
bronwissel probeert de planning veilig uit te schakelen; mislukt ook die opslag,
dan wordt de bronwissel geweigerd. De status meldt de opslagfout.

De bibliotheek is vergrendeld zolang de planning Armed is of een tijdshow speelt.
Schakel de automatische start uit of stop de tijdshow voordat je een fixture, scène of chase wijzigt. De planning
kan daardoor niet stilzwijgend naar een inmiddels andere chase verwijzen.

## Klok en grenzen

- NTP-servers: `pool.ntp.org`, `time.cloudflare.com`, `time.google.com`.
- Automatische NTP-vernieuwing volgens de vastgelegde SDK (standaard ieder uur).
- Laatste succesvolle synchronisatie maximaal zes uur oud. Kort internetverlies
  onderbreekt dus geen bruikbare klok; na zes uur is automatisch starten geblokkeerd.
- **Sync via NTP** vraagt een nieuwe poging aan, maximaal eens per vijftien seconden.
- **Sync time with this device** accepteert UTC-milliseconden uit de browser,
  maximaal eens per twee seconden. Er is geen nieuwe flash-write of achtergrondpoll.
- Lokale datums 2024..2037, passend bij `time_t` in Arduino-ESP32 2.0.17.
- POSIX-regel `CET-1CEST,M3.5.0,M10.5.0/3`. De ontbrekende 02:00..02:59 bij
  de voorjaarswissel en dubbele 02:00..02:59 bij de najaarswissel worden geweigerd.
- Alleen de bekende RGBW-scènes zijn toegestaan. Het onbekende moving-headprofiel
  blijft uitgesloten; softwareplanning is geen laserbeveiliging.

De [officiële ESP-IDF 4.4.7-tijddocumentatie](https://docs.espressif.com/projects/esp-idf/en/v4.4.7/esp32s3/api-reference/system/system_time.html)
beschrijft de SNTP-callback, periodieke synchronisatie en POSIX-tijdzone.
De applicatie wacht nergens blokkerend op NTP.

## Modules en opslag

`scheduler_model.h` bevat kalender-/zomertijdvalidatie, klokgeldigheid,
startvenster en monotone test-/duurtimer, onafhankelijk van de hardware.
`scheduler.cpp` koppelt NTP, de studio-speler en LittleFS-opslag aan elkaar.
`/schedule.bin` heeft een versiemarker en checksum en wordt via tijdelijk
bestand plus rename vervangen. Alleen configureren, uitschakelen en verbruiken
schrijven flash; er zijn geen countdown-writes. Opslaan/inschakelen is begrensd
tot eens per tien seconden; stoppen blijft altijd beschikbaar.

`POST /api/schedule` gebruikt bestaande authenticatie en `X-CSRF-Token`.
Acties: `save`, `arm`, `disarm`, `start`, `test`, `stop`, `sync`, `syncBrowser`. De laatste neemt `utcMs` als geheel JSON-getal
(in UTC-milliseconden binnen het ondersteunde datumbereik); ongeldige invoer geeft 400,
een playback-/planningvergrendeling 409, te snel herhalen 429. Tijdbron
`clockSource` is `none`, `ntp` of `browser`; `canSyncClock` bestuurt beide knoppen.
Save/arm nemen
`date` als `YYYY-MM-DDTHH:MM:SS`, `show` als slotindex 0..7 voor een chase, of 8..11 voor een Show en `duration` als
gehele seconden 1..3600 voor chases; voor Shows wordt de totale duur server-side afgeleid (maximaal 57600). Start/test gebruiken show en duration. Status staat
onder `schedule` in HTTP/WebSocket-snapshots. De handmatige testmodus verandert
de systeemklok niet en kan de eenmalige uitvoeringsregistratie niet resetten.

Gebruik `tools/check-scheduler.py` uitsluitend met de bekende gedimde demo-chase.
De test plant een start enkele seconden vooruit, controleert output en stopt,
en laat een bewaarde **uitgeschakelde** nieuwjaarsplanning achter. `--verify`
controleert klok en uitvoeringsregistratie na een herstart.
