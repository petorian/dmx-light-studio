# Netwerk: wifi-client en zelfstandige hotspot — 0.17.0

De controller gebruikt één netwerkmodus tegelijk. De huidige modus staat altijd
bovenaan de app, naast de verbindingsstatus. **Live connected** beschrijft de
verbinding van de browser met de app; **Wi-Fi client / Hotspot** beschrijft hoe
de ESP32 zelf met het netwerk verbonden is. Meer details staan onder **Setup → Network**.

## Starten en automatische terugval

1. Na inschakelen probeert een ingestelde controller maximaal **30 seconden**
   verbinding te maken met het opgeslagen 2,4GHz-wifi-netwerk en een IP-adres
   te krijgen. De statusled knippert blauw; de appstatus is **Connecting…**.
2. Lukt dat, dan wordt de led continu blauw en is de modus **Wi-Fi client**.
   De router deelt het IP-adres uit, tenzij je zelf een statisch adres hebt ingesteld.
3. Lukt verbinding of adresverkrijging niet binnen die tijd, dan start de
   zelfstandige hotspot. De led wordt continu oranje. Zonder opgeslagen
   wifi-netwerk start deze hotspot meteen.
4. In hotspotmodus staat de wifi-clientfunctie uit. De controller blijft
   daar en zoekt niet meer naar het opgeslagen netwerk. Er zijn geen periodieke
   reconnects en de hotspot wordt niet na enkele minuten gesloten.
5. Valt een werkende clientverbinding later weg, dan volgt één nieuwe poging
   van maximaal 30 seconden. Daarna blijft de controller eveneens in hotspotmodus.

Lokale scenes, chases en bewegingen blijven bij een netwerkmoduswissel draaien.
Een Art-Net-zender raakt zijn netwerkverbinding kwijt en moet opnieuw met de
controller verbonden worden; de ingestelde regeling voor signaalverlies blijft gelden.

## Led en FRONT-knop

| Led | Betekenis |
| --- | --- |
| Blauw knipperend | Probeert het opgeslagen wifi-netwerk; maximaal 30 seconden. |
| Blauw continu | Verbonden als wifi-client. |
| Oranje continu | Zelfstandige hotspot. |
| Kort groen bovenop blauw/oranje | Art-Net-verkeer; de hoofdkleur blijft de netwerkmodus aangeven. |
| Rood knipperend | Controller-/DMX-fout; dit is geen normale netwerkmodus. |

Houd **FRONT drie seconden ingedrukt terwijl de controller draait** en laat los:

- Vanuit clientmodus of een verbindingspoging: schakel direct naar de hotspot.
- Vanuit hotspotmodus: sluit de hotspot en probeer het opgeslagen netwerk
  opnieuw, maximaal 30 seconden. Zonder opgeslagen netwerk blijft de hotspot aan.
- Mislukt die poging, dan keert de hotspot terug en blijft hij aan.

De led geeft het resultaat aan. Laat de knop los vóór je nogmaals schakelt;
blijven vasthouden schakelt niet herhaaldelijk. **Een gewone herstart probeert
ook opnieuw het opgeslagen netwerk.** Onder **Setup → Network** doen
**Use hotspot** en **Try saved Wi-Fi** hetzelfde, na bevestiging. Hierdoor kan
je huidige browserverbinding wegvallen; verbind daarna met het gekozen netwerk.

Er worden geen instellingen gewist. Factory reset is een aparte, bevestigde
procedure tijdens inschakelen; zie de accountuitleg of `/recovery`.

## Verbinden met de hotspot

1. Zoek **DMX-Light-Studio-xxxxxx** in de wifi-lijst. Het achtervoegsel maakt
   meerdere controllers herkenbaar. Dit vervangt de oude naam DMX-Setup-….
2. Verbind met het bestaande hotspotwachtwoord. De naamswijziging verandert
   het wachtwoord niet. Oudere controllers gebruiken hun oorspronkelijke setupcode;
   na een eerste installatie is dit het daar gekozen wachtwoord.
3. Laat IP-adres en DNS op **automatisch / DHCP** staan. De ESP32 heeft
   **192.168.4.1/24** en deelt clientadressen vanaf **192.168.4.2** uit.
   Er kunnen maximaal vier wifi-apparaten verbinden. Setup toont of DHCP draait
   en hoeveel apparaten verbonden zijn.
4. Open **http://192.168.4.1**. Gebruik dit vaste adres als `.local` op je apparaat
   niet wordt gevonden. Log in als **admin** met je huidige adminwachtwoord.
5. Kies op je telefoon zo nodig **verbonden blijven zonder internet**.
   De hotspot levert geen internettoegang; dat is normaal.

De volledige app werkt lokaal: Live, Operate, Program en Setup. Kleur, beweging
of strobe bedienen vereist geen internet. Een automatische kalenderstart vereist
wel een betrouwbare, recent gesynchroniseerde klok; zonder internet bij opstarten
is die niet beschikbaar. Handmatig starten blijft mogelijk.

QLC+ kan op een verbonden laptop unicast Art-Net naar **192.168.4.1** sturen.
Kies de hotspot-wifi-interface en controleer een eventueel bron-IP-filter: het
adres van je laptop is in dit netwerk anders dan op het gewone LAN.

**Change admin password verandert het hotspotwachtwoord niet.**

## Eerste installatie

Een nieuwe of geresette controller zonder adminwachtwoord start direct een
**tijdelijk open** DMX-Light-Studio-…-hotspot. Verbind zonder wifi-wachtwoord,
open http://192.168.4.1 en kies eerst een eigen wachtwoord van 8–63
wifi-compatibele tekens. Bediening, Art-Net en planning blijven tot de herstart
geblokkeerd. Verbind na de herstart met je gekozen wachtwoord en log in als admin.
Tijdens deze eerste installatie kan één apparaat tegelijk verbinden.

Vul onder **Setup → Network** eventueel je bestaande 2,4GHz-netwerk in.
Opslaan herstart de controller. mDNS gebruikt de ingestelde hostname, bijvoorbeeld
http://dmx-controller.local; bij problemen gebruik je het numerieke IP-adres.

## Optioneel statisch IP

Kies 'Statisch' en vul adres, gateway, subnetmasker en DNS in.
Gebruik een vrij adres in hetzelfde subnet als de gateway en houd het
buiten de DHCP-pool of reserveer het in de router. Ongeldige maskers,
netwerk-/broadcastadressen, multicast en ontbrekende velden worden geweigerd.
Het configuratie-AP reserveert 192.168.4.0/24; overlappende statische netwerken
worden geweigerd. Client en hotspot zijn nooit tegelijk actief; bij een
moduswissel sluit de oude interface voordat de nieuwe wordt gestart.

## QLC+

De Ayra blijft op **A001 / 4CH**. Sluit uitsluitend deze bevestigde LED-PAR aan.

1. Verbind QLC+-pc en controller met hetzelfde LAN. Schakel client/AP-isolatie
   uit voor dit netwerk als de apparaten daardoor niet met elkaar kunnen praten.
2. Selecteer in QLC+ bij Inputs/Outputs de juiste netwerkinterface en ArtNet
   als output voor het eerste QLC+-universe.
3. Controleer in de plugininstellingen de mapping: **QLC+ universe 1 →
   Art-Net universe 0** (Net 0 / Sub-Net 0 / Universe 0).
4. Kies bij voorkeur unicast naar het IP-adres van de controller. Ontvangst
   van oudere broadcast-output wordt ook ondersteund.
5. ArtPoll/ArtPollReply zorgt voor discovery; het antwoord vermeldt één
   fysieke DMX-output en het gekozen universe. Een router/firewall of VLAN
   kan broadcastdiscovery tegenhouden; gebruik dan unicast.
6. Stuur kanaal 1 rood, 2 groen, 3 blauw en 4 wit. Begin met waarde 64.
   Er is in 4CH geen apart masterdimmerkanaal op de lamp.
7. De controllerled wordt groen bij geldige ArtDMX. USB toont accepted,
   invalid, conflicts, sequenceDrop, polls, replies en de DMX-framerate.

De menu-indeling verschilt per QLC+-versie. Referentie:
[QLC+ ArtNet plugin](https://qlcplus.org/old/docs/html_en_EN/artnetplugin.html).

## Pakketgedrag en watchdog

- UDP6454, één configureerbaar 15-bit Port-Address (0..32767).
- Geldige Art-Net-ID inclusief nulbyte, protocolversie minimaal 14,
  valide opcode/header en even payloadlengte 2..512 zijn vereist.
- Kortere geldige payloads wissen de resterende kanalen van dat frame.
- Een niet-passend universe, andere packettypen en ongeldige pakketten
  veranderen de output niet en verversen de watchdog niet.
- De eerste geldige combinatie van bron-IP en Physical bestuurt de output.
  Andere bronnen worden genegeerd en als conflict geteld; er is geen merging.
- Sequence 0 schakelt volgordecontrole uit; 1..255 ondersteunt omloop.
  Duplicaten en oudere nummers worden genegeerd en verversen de watchdog niet.
- Bij timeout (1000..30000 ms, standaard 2500) wordt de bron vrijgegeven.
  Blackout maakt alle kanalen nul; Hold houdt de laatst ontvangen waarden.
  Nieuwe geldige ArtDMX kan daarna de output overnemen.
- Bij reboot begint de output altijd op nul, ook wanneer Hold is ingesteld.
  De autonome kleurcyclus start niet in de normale netwerkbuild.
- ArtPoll krijgt een vertraagd unicastantwoord met een willekeurige wachttijd
  tot één seconde; discovery-verzoeken worden begrensd. Gerichte ArtPoll
  buiten het ingestelde universe wordt genegeerd.

Dit is een beperkte Art-Net-implementatie, geen gecertificeerd product.
ArtSync, merging, ArtAddress en RDM zijn niet geïmplementeerd.
De gebruikte [officiële protocolreferentie](https://art-net.org.uk/downloads/art-net.pdf)
is Art-Net 4, revisie 1.4dp. De legacywaarde universe 0 is behouden zoals gevraagd.

## Beveiligingsgrenzen

De instellingenserver blijft op TCP80 bereikbaar via LAN en het actieve setup-AP.
Het gebruikt een uniek wachtwoord, HTTP Basic-auth, een willekeurig
CSRF-token per portaalstart, uitvoerescaping, geen CORS en begrensde requests.
Alle HTML/CSS staat lokaal in de firmware. Geen externe CDN of cloudservice.

HTTP heeft geen aparte TLS-laag. Gebruik deze instellingenserver op een
vertrouwd privé-LAN of het privé-WPA2-accesspoint. Basic-auth is geen
versleuteling van de HTTP-inhoud. Deel het setup-wachtwoord niet en gebruik voor
dit AP geen open wifi. Sla wifi-credentials niet in broncode op. NVS is met
deze standaardbuild niet versleuteld; fysieke flashtoegang kan gegevens lezen.

Art-Net is zelf niet geauthenticeerd of versleuteld. De bronlock is geen
beveiligingsgrens. Gebruik een vertrouwd licht-/IoT-VLAN en laat UDP6454
alleen vanaf de bedieningscomputer toe op de netwerkfirewall. Configureerbare
bron-IP-filtering op het apparaat volgt in fase 7. Geen OTA of extra beheerpoort.
Open sockets: UDP6454, mDNS UDP5353 op LAN, TCP80 op LAN en het actieve setup-AP.

## Fysieke acceptatie fase 2

1. First-use AP zichtbaar en beveiligd; fout wachtwoord geeft geen toegang.
2. Configuratieopslaan, reboot, DHCP/statisch IP en mDNS controleren.
3. Verkeerde wifi instellen: fallback-AP na circa 30 seconden testen.
4. ArtPoll-discovery en unicast én broadcast ArtDMX vanuit QLC+ testen.
5. RGBW via kanaal 1..4 testen; outputframerate blijft circa 30 Hz.
6. Output stoppen: standaard na 2,5 s blackout; herhalen met Hold.
7. Wifi tijdelijk onderbreken: failsafe, reconnect en ontvangstherstel testen.
8. Frontknop drie seconden: portaal terug, instellingen blijven aanwezig.
9. USB-monitor en, indien beschikbaar, scope gebruiken om DMX onder
   netwerkverkeer te controleren. Een softwareteller is geen golfvormmeting.


## Netwerkinstellingen vanaf 0.20

Open **Setup → Network**. De volgorde is Wi-Fi connection, IP address,
Art-Net input. Admin account staat onder Setup → System. Dezelfde hoofd- en Setup-navigatie staat ook op
Fixtures & profiles en Backup & restore.

**Find networks** opent een lijst met nabijgelegen 2,4GHz-netwerken, met
signaalsterkte en beveiliging. Kies een netwerk; vul vervolgens het bijbehorende
wachtwoord in. Handmatig invoeren blijft mogelijk, ook voor een verborgen SSID.
Het opgeslagen wifiwachtwoord wordt nooit naar de browser gestuurd. Bij hetzelfde
SSID toont de app **Saved password will be used**; vink **Change Wi-Fi password**
aan om dit te vervangen. Een nieuw SSID vereist een nieuw wachtwoord.

Bij **Automatic (DHCP)** verdwijnen de velden voor IP, subnetmasker, gateway en
DNS uit het formulier. Eerdere vaste adreswaarden blijven bewaard voor wanneer
je weer Fixed IP address kiest. Art-Net heeft een apart onderdeel; onder
Sender filter & signal loss staan de bronfilter, timeout en reactie op signaalverlies.
**Save and restart** past deze instellingen toe en herstart de controller.

Een wifizoekopdracht start alleen op verzoek. Tijdens playback, een armed schedule,
actieve Art-Net-invoer of een netwerkovergang is zoeken geblokkeerd. In hotspotmodus
schakelt de radio tijdelijk naar AP+STA voor de scan, zonder ergens mee te verbinden;
na de scan keert hij terug naar AP-only. De scan is asynchroon, heeft een timeout en
15 seconden wachttijd tussen opdrachten. Er zijn geen periodieke achtergrondscans.
Een scan deelt kort de wifi-radio; gebruik dit bij het opbouwen van de show.


## Tijd zonder internet

Verbind met de hotspot en open **Setup > System**. Met **Sync time with this
device** neemt de controller de klok van je telefoon/computer over. Dat kan ook
via **Program > Schedule**. Controleer vooraf de apparaatklok en synchroniseer
opnieuw na een controllerherstart. De browser mag daarna worden gesloten.
Zie [Schedule en klok](scheduler.md) voor de geldigheidsduur en planning.
