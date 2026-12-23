# Fase 3: DMX Lichtstudio

Vanaf 0.5.0 is er ook **Fixtures & scènes**, met meerdere RGBW-fixtures,
opgeslagen scènes en een chase-timeline. De master schaalt alle gepatchte
RGBW-fixtures; zie [studio.md](studio.md) voor de actuele werkwijze.

Open `http://dmx-controller.local/` of het LAN-IP van de controller.
De gebruiker blijft `admin`; de bestaande unieke setup-code blijft behouden.
Netwerkinstellingen staan voortaan op `/settings`, bereikbaar via Instellingen.

Vanaf versie 0.3.1 geeft één aanmelding een HttpOnly-sessiecookie voor de
hele controllerwebsite (`Path=/`, `SameSite=Strict`). Bediening,
instellingen, assets, API en WebSocket gebruiken dezelfde sessie, zodat
navigeren geen extra inlogvensters opent. Achtergrondverzoeken geven bij
een verlopen aanmelding geen browser-inlogpopup; ververs dan de hoofdpagina.
Een sessie geldt maximaal 24 uur en vervalt bij een controllerherstart.
Er zijn maximaal acht browsersessies. Gebruik steeds hetzelfde adres:
de hostname en het numerieke IP hebben elk hun eigen browsercookies.

## Bedieningsbronnen

- **Art-Net / QLC+**: expliciet te kiezen voor een externe zender. Alleen de ontvangen Art-Net-
  waarden sturen de output. Webfaders zijn alleen-lezen; de preview toont
  de actuele ontvangen kleur. De watchdog en bronselectie uit fase 2 blijven actief.
- **Webbediening**: bij overnemen worden alle 512 webwaarden eerst nul.
  RGBW, kanaalfaders en kleurpresets zijn daarna direct actief. Ontvangen
  Art-Net kan op de achtergrond worden gevolgd, maar overschrijft deze bron niet.
- **RGBW-rondgang**: de vier bekende Ayra-kanalen doorlopen rood, groen,
  blauw, wit en blackout. Tijd per stap 250..10000 ms. Alle andere kanalen
  blijven nul. De bron kan zonder laptop doorlopen nadat hij handmatig is gestart.
- **Tijdshow**: zichtbaar maar uitgeschakeld. Betrouwbare klok, NTP en
  daadwerkelijke kalenderplanning volgen in fase 6. Er wordt geen geplande
  show gestart zonder die voorzieningen.

Er is altijd precies één geselecteerde bron. **Blackout heeft voorrang op
alle bronnen en blijft actief bij nieuwe netwerkpakketten en bronwisselingen**.
Klik opnieuw om de gekozen bron bewust te hervatten. Een herstart kiest
vanaf 0.28.7 Manual en nulwaarden; eerdere webwaarden of een rondgang hervatten niet.

## Ayra Q-Par 6

De lamp moet fysiek in **4CH** staan. Het startadres is 1..509 en moet
overeenkomen met de instelling op de lamp. Wijzigen in de webinterface
programmeert het adres van de lamp niet via DMX/RDM.

Bij webbediening zijn de vier faders 0..255, aangevuld met een RGB-kleurkiezer
en acht vaste presets: rood, groen, blauw, wit, geel, cyaan, paars en oranje.
De RGB-kiezer laat de aparte witwaarde staan. De witpreset gebruikt het W-kanaal.
De kleurpreview is gebaseerd op de werkelijk verzonden kanalen.

De master begint op **25%** en schaalt alleen de vier Ayra-kanalen bij
Webbediening en RGBW-rondgang. Andere generieke kanalen worden niet
geschaald, omdat een generiek DMX-kanaal ook een andere functie kan hebben.
In Art-Net-modus blijft QLC+ eigenaar van de kanaalwaarden en dimming.

## Alle 512 kanalen

De kanaalpagina toont maximaal 32 kanalen tegelijk. Elke kaart heeft een
fader, numerieke invoer, kanaalnaam en individuele reset naar nul.
De fader/numerieke invoer toont de ruwe **webwaarde**. `Uit` toont de
daadwerkelijke output, inclusief Ayra-master, gekozen bron en blackout.

Maak maximaal acht groepen met een naam en een bereik binnen 1..512.
Groepen zijn filters voor de bediening; overlappende groepen zijn toegestaan.
Een lege groepsnaam wist het betreffende groepslot.

**Bewaar indeling** bewaart kanaalnamen en groepen in LittleFS. Het bestand
heeft een versie en checksum en wordt via een tijdelijk bestand vervangen.
Faderbewegingen, bronkeuze en DMX-waarden schrijven niet naar flash.
Er geldt minimaal tien seconden tussen twee daadwerkelijke indelingswrites.
Kanaal- en groepsnamen zijn maximaal 24 UTF-8-bytes.

LittleFS gebruikt de al bestaande data-partitie. Bij de eerste fase 3-start
wordt deze gemount en zo nodig geïnitialiseerd; wifi-instellingen blijven in
de afzonderlijke NVS-partitie behouden. Er is geen aparte filesystem-upload nodig.

## Dashboard en realtime

Het dashboard toont hostname, IP, wifi/RSSI, uptime, firmwareversie, vrij
heapgeheugen, universe, DMX-framerate, bron en Art-Net-status/pakketteller.
WebSockets leveren op dezelfde poort 80 maximaal vier statussnapshots per
seconde. DMX zelf blijft circa 30 Hz versturen vanuit zijn eigen taak.

Er zijn maximaal vier TCP-clients waarvan twee WebSocket-clients. Andere
browsertabs gebruiken automatisch HTTP-polling; instellingen en assets
blijven daardoor ook met actieve realtimeverbindingen bereikbaar.
De browser bundelt snelle faderbewegingen en verstuurt alleen de nieuwste
waarde. Na een verbindingsfout worden oude opdrachten niet automatisch herhaald.

Alle HTML, CSS en JavaScript staan in `data/` en worden bij het bouwen in
de firmware ingebed door `tools/embed_web.py`. Geen CDN, externe fonts of
cloudverbinding. Firmware en webbestanden worden samen geflasht.

## Authenticatie en grenzen

Pagina's, assets, API en WebSocket-handshake vereisen dezelfde authenticatie,
via sessiecookie of bestaande Basic-credentials voor testclients.
Schrijfopdrachten vereisen bovendien het sessie-CSRF-token. Een WebSocket
vereist een passende Origin/Host en CSRF-token. De WebSocket is alleen
voor status; wijzigingen gaan via begrensde, gevalideerde HTTP-POST's.
Trage clients en grote pakketten worden begrensd. Er zijn geen extra poorten.

De verbinding gebruikt HTTP op het vertrouwde LAN zoals in fase 2;
TLS/uitgebreider beheer en OTA horen bij fase 7. De toekomstige moving head
en laserfuncties blijven buiten deze test. Alleen de Ayra is fysiek bevestigd.

## Acceptatietest

1. Dashboard en live-status openen op desktop en telefoon.
2. Webbediening kiezen: nulwaarden; preset rood en master 25% testen.
3. R/G/B/W afzonderlijk bedienen en blackout tijdens faderwijzigingen testen.
4. QLC+ laten zenden: Web blijft eigenaar; bij Art-Net kiezen neemt QLC+ over.
5. Blackout activeren terwijl QLC+ zendt: de lamp blijft uit.
6. RGBW-rondgang en snelheid testen; terug naar Art-Net of Web schakelen.
7. Alle 512 kanalen bekijken; pagina's, numerieke invoer en reset testen.
8. Namen/groepen bewaren en na een herstart controleren.
9. Browserverbinding onderbreken: duidelijke verbindingsstatus; geen oude
   opdrachten bij herstel. Controleer DMX-framerate en foutteller onder belasting.


## Setup-tabs vanaf 0.20.1

Setup heeft dezelfde tabstijl als Program: **Overview**, **Network & account**,
**Fixtures & profiles** en **Backup & restore**. Alleen de inhoud onder dit menu
wisselt. De bestaande header, blackoutknop en infoknoppen blijven staan. Live
behoudt de compacte weergave voor de pads.

De app laadt ieder Setup-onderdeel één keer, bij de eerste keer openen. Daarna
blijven netwerk- en profielinvoer en een gekozen backupbestand behouden tijdens
het wisselen van tabs of hoofdonderdeel. Browser-terug en -vooruit werken ook.
Oude links /settings, /fixtures en /backup openen de bijbehorende tab binnen
hetzelfde hoofdscherm. Er is één liveverbinding; verborgen Setup-onderdelen
starten geen eigen statuspolling. Netwerk opslaan en het wijzigen van het admin-
wachtwoord blijven expliciete acties met respectievelijk herstart en opnieuw inloggen.


## Indeling vanaf 0.21.0

Setup heeft vier tabs: **Fixtures**, **Network**, **System** en **Backup**.
Overview met herhaalde navigatiekaarten is vervallen. Fixtures bevat patch en
profielen plus de bestaande Ayra RGBW-hulpmiddelen. Network bevat de huidige
verbinding, hotspot/client-wissel, wifi, IP en Art-Net. System bevat het admin-
wachtwoord, resetinstructies en diagnostiek; de 512-channel monitor staat onder
Diagnostics. Backup bevat configuratie downloaden en herstellen.

Alle primaire paginatitels gebruiken dezelfde opmaak (28 px desktop, 24 px mobiel,
gewicht 650). Subtabs hebben een transparante achtergrond in rust, hover en actieve
staat; de selectie is zichtbaar aan de paarsblauwe lijn en tekst. Toetsenbordfocus
blijft zichtbaar. Uitlegknoppen staan bij de bijbehorende kop. Gevolgen van een
actie, zoals blackout na patchwijzigingen, staan zichtbaar bij de actie.

Fixtures heeft één Save library-knop in de paginakop en één opslagstatus.
De bestaande Update → Save library-werkwijze blijft gelden. Network gebruikt
Save and restart; het adminwachtwoord heeft zijn eigen expliciete actie onder System.


## Gedeelde paginakop — 0.22.0

Program en Setup gebruiken dezelfde fysieke paginakop: titel en werkende ⓘ links,
opslagactie rechts, alles buiten de inhoudskaarten. Dit geldt ook voor Movement,
Pads, Color presets en Import show. De bibliotheekpagina’s gebruiken hetzelfde
Save library / Library saved-element. Schedule gebruikt Save schedule op die plek;
Network gebruikt Save and restart. System en Backup hebben geen bibliotheek-
opslagactie. Invoerkaarten hebben onderliggende sectiekoppen. De Live-pads behouden
hun compacte presentatie. Verborgen onafgemaakte profieldrafts blokkeren ook het
opslaan vanuit Program; werk ze eerst bij of kies Discard draft.


## Editoracties — 0.22.1

De editorvoeten delen één component: **Update/Add → Discard** links, daarna de
beschikbare uitvoer-/toewijzingsacties, vervolgens export en **Delete** rechts.
Update/Add is blauw, overige acties neutraal en verwijderen rood. Op smalle
schermen blijven de groepen in dezelfde volgorde onder elkaar. Fixture patch en
profiel-editor gebruiken dezelfde groepen. Acties zonder bijbehorende functie
worden niet als niet-werkende knoppen toegevoegd.

Bij Chases staat **+ Add scene** als inline actie direct onder de laatste stap.
Scene hernoemen zonder nieuwe waarden op te nemen staat als **Rename only** bij
het naamveld. De uitvoeracties houden hun eigen betekenis: **Send scene** stuurt
de opgenomen scene, **Start chase** start de opgeslagen chase, en **Preview on
lights · 10 s** test de movement-draft maximaal tien seconden. Dit zijn geen
onderling identieke tijdelijke previews. Playback-stop/pauze staan bij de chase.

**Assign to pad** staat bij scenes, chases en movements op dezelfde plek. Werk
editorwijzigingen eerst bij. De actie bereidt een lege pad in Program → Pads voor;
Update pad en Save library blijven expliciete stappen. Als alle pads bezet zijn,
selecteer je eerst de pad die je wilt vervangen. Selectie en voorbereiding sturen
geen commando, starten geen output en overschrijven geen toewijzing. Discard of
weggaan tijdens de selectie annuleert de pending keuze.


## Klok synchroniseren — 0.23.0

**Setup > System** en **Program > Schedule** hebben dezelfde Clock & time-bediening.
**Sync time with this device** gebruikt de browserklok, ook via de hotspot zonder
internet. De status toont **Synced from browser** of **Synced via NTP**. NTP is
alleen handmatig aan te vragen bij een clientverbinding. Beide handmatige acties
zijn geblokkeerd tijdens playback of een armed planning. Na herstart opnieuw
synchroniseren; controleer altijd de klok van het apparaat dat je hiervoor gebruikt.
Zie [scheduler.md](scheduler.md).


## Shows — 0.24.0

**Program → Shows** gebruikt dezelfde paginakop, uitlegknop, Save library en
editorvoet als de andere Program-editors. Add/Update + Discard, Start + Assign,
Export/Import en Delete hebben dezelfde groepen en kleuren. **+ Add step** staat
inline onder de laatste stap. Iedere stap kiest Scene/Chase, item en minuten/seconden;
de totale duur volgt automatisch. Pause/Stop staan onder de editoracties.
Show-pads zijn toggles en nemen alle output over. Schedule gebruikt automatisch
de som van de Show-stappen. Zie [shows.md](shows.md).


## Acties combineren — 0.25.0

Binnen een Show-stap staat **+ Add action** voor maximaal vier gelijktijdige
Scene/Chase/Movement-acties. De duur staat eenmaal boven de acties. Een melding
onderaan noemt overlappende DMX-kanalen; Add/Update show blijft dan uitgeschakeld.
De bestaande stapvolgorde, opslag, padtoewijzing en Schedule-bediening blijven gelijk.
De offline handleiding 0.25.0 bevat actuele screenshots en een volledig voorbeeld.
