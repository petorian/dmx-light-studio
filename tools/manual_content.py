"""Task-oriented guide: concepts, setup, programming, playback and reference."""
VERSION = '0.28.7'
EDITION = '16 december 2026'
PARTS = {1: 'Starten', 6: 'Programmeren', 10: 'Afspelen', 12: 'Bestanden en beheer'}
CHAPTERS = [['Scenes, chases, Movements en Shows',
  [['p',
    'DMX Light Studio kan lampen direct bedienen, losse effecten via Live-pads starten en een '
    'complete Show afspelen. Een Show kan handmatig beginnen of op een gepland tijdstip. Je bouwt '
    'die bediening op uit de onderdelen hieronder.'],
   ['table',
    [['Onderdeel', 'Functie'],
     [['Fixture en profiel',
       'Een fixture is een fysieke lamp in je opstelling. Het profiel beschrijft wat haar '
       'DMX-kanalen doen.'],
      ['Scene',
       'Opgeslagen waarden van gekozen kanalen. Bijvoorbeeld blauw met een bepaalde helderheid, of '
       'zes vaste armposities.'],
      ['Chase',
       'Een reeks scenes met Fade- en Hold-tijden. Bijvoorbeeld afwisselend blauw en amber.'],
      ['Movement',
       'Een berekende, doorlopende beweging op gekozen positiekanalen. Hiervoor hoef je geen reeks '
       'scenes te maken.'],
      ['Show',
       'Een tijdlijn met stappen. Binnen één stap kunnen scenes, chases en Movements tegelijk '
       'spelen, voor dezelfde stapduur.'],
      ['Live-pad', 'Een start/stopknop voor een scene, chase, Movement of complete Show.'],
      ['Schedule',
       'Een kalenderstart voor een opgeslagen Show of chase. Bepaalt wanneer de playback begint.'],
      ['Kleurpreset',
       'Een snelle kleurkeuze voor de gekozen fixturegroep in Control. Dit is geen scene of '
       'tijdlijn.']]]],
   ['h', 'Hoe de onderdelen samenwerken'],
   ['diagram', 'show-structure'],
   ['p',
    'Een chase gebruikt scenes. Een Movement berekent zijn posities zelf. Een Show kan scenes, '
    'chases en Movements combineren. Live-pads starten elk van deze vier onderdelen rechtstreeks; '
    'een Show is daarvoor niet nodig. Schedule start een chase of Show op een ingestelde datum en '
    'tijd.'],
   ['h', 'Een volledige Show als voorbeeld'],
   ['table',
    [['Stap', 'Gelijktijdige acties', 'Duur'],
     [['1', 'Color cycle + Slow move: twee chases', '2 minuten'],
      ['2', 'Blue: een scene + New wave: een Movement', '1 minuut'],
      ['3', 'Een vaste eindscene', '1 minuut']]]],
   ['p',
    'Deze Show duurt vier minuten. Kleur en beweging gebruiken eigen kanalen, zodat ze elkaar niet '
    'overschrijven. Na de laatste stap gaat de output naar nul. Je kunt deze Show aan een Live-pad '
    'koppelen of met Schedule laten beginnen.'],
   ['p',
    'Deze handleiding volgt die opbouw: aansluiten, fixtures instellen, licht handmatig '
    'controleren, scenes/chases/Movements maken en daarmee een Show samenstellen. Daarna volgen '
    'Live, Schedule en het beheer van bestanden en instellingen.']]],
 ['Aansluiten en inloggen',
  [['steps',
    ['Verbind de controller met voeding en sluit de DMX-uitgang aan op de eerste lamp. Verbind DMX '
     'OUT van die lamp met DMX IN van de volgende. Gebruik een afsluitweerstand aan het einde van '
     'een langere DMX-lijn.',
     'Kies op iedere lamp de juiste DMX-kanaalmodus en het startadres. Gebruik voor de eerste '
     'controle de kanaaltabel van de lamp.',
     'Verbind je telefoon of computer met hetzelfde wifi-netwerk als de controller, of '
     'rechtstreeks met diens hotspot.',
     'Open het IP-adres van de controller in de browser. Bij de eigen hotspot is dat '
     'http://192.168.4.1. Blijf verbonden als je apparaat meldt dat dit netwerk geen internet '
     'heeft.']],
   ['h', 'Eerste aanmelding'],
   ['p',
    'Bij een nieuwe of geresette controller is DMX-Light-Studio-xxxxxx eerst een open hotspot. '
    'Kies op http://192.168.4.1 een wachtwoord van 8–63 tekens en bevestig met Save password and '
    'restart. Verbind na de herstart opnieuw met dezelfde hotspot, nu met dat wachtwoord. Open de '
    'pagina opnieuw en log in als admin. Bij deze eerste setup krijgen admin en hotspot hetzelfde '
    'wachtwoord. Een latere wijziging van het adminwachtwoord verandert het hotspotwachtwoord '
    'niet.'],
   ['h', 'Bestaand netwerk of eigen hotspot'],
   ['p',
    'De controller probeert bij inschakelen het opgeslagen wifi-netwerk maximaal dertig seconden. '
    'Hij vergelijkt alle gevonden accesspoints met die naam en probeert bij tijdelijke fouten '
    'automatisch opnieuw. Zonder verbinding of DHCP-adres start hij de eigen hotspot '
    'DMX-Light-Studio-xxxxxx. Hij blijft daar totdat je opnieuw verbinden kiest of de controller '
    'herstart. Gebruik het hotspotwachtwoord van jouw controller.'],
   ['p',
    'De app en lokale playback werken ook zonder internet. Voor Schedule kun je de klok dan met de '
    'browser synchroniseren. Netwerk wisselen, wachtwoorden en de boord-led worden uitgelegd onder '
    'Netwerk en systeembeheer.'],
   ['h', 'Controle vóór bediening'],
   ['p',
    'Controleer de verbindingsstatus, Control source en de blackoutknop. Neem bewust Manual over '
    'voordat je handmatig gaat instellen. Een aanmelding in de browser betekent niet dat de '
    'fixturepatch al overeenkomt met de aangesloten lampen.'],
   ['h', 'Firmware installeren via USB'],
   ['p',
    'Open https://petorian.github.io/dmx-light-studio/ in Chrome of Edge op een computer en kies '
    'Webflasher. Gebruik een USB-datakabel en bevestig dat je een M5Stack ATOM S3 Lite gebruikt. '
    'De installer is een preview. De update is op ATOM S3 Lite getest met behoud van de opgeslagen '
    'configuratie; een eerste installatie op een lege controller is nog niet gevalideerd.'],
   ['steps',
    ['Kies First installation voor een nieuwe controller of herstel. Deze route wist de bestaande '
     'instellingen en shows. Maak vooraf een backup als er al gegevens op staan.',
     'Kies Update firmware alleen voor een bestaande DMX Light Studio-controller met de huidige 8 '
     'MB-partitie-indeling. Sla de library op en download een backup via Setup. Laat Erase device uitgevinkt in '
     'het installatievenster.',
     'Selecteer de USB-poort, bevestig de installatie en wacht tot de controller opnieuw is '
     'gestart. Sluit andere programma’s die de USB-poort gebruiken eerst af.',
     'Na een eerste installatie verbind je met DMX-Light-Studio-xxxxxx en open je '
     'http://192.168.4.1 om een wachtwoord te kiezen. Na een update gebruik je het bestaande '
     'netwerk en account.']],
   ['note',
    'Verschijnt geen USB-poort? Gebruik een andere datakabel. Houd zo nodig RESET ongeveer twee '
    'seconden ingedrukt tot de interne groene led brandt en laat los om de downloadmodus te '
    'starten. USB-installatie is geen update via wifi.'],
   ['p',
    'Als Connecting blijft staan, probeert de app mislukte opstartverzoeken automatisch opnieuw. '
    'Wacht enkele seconden. Blijft de verbinding uit, laad dan de pagina opnieuw met Ctrl+F5 en '
    'controleer of je het huidige IP-adres via http:// opent. Een factory reset is hiervoor niet '
    'nodig.']]],
 ['De app en de basisbediening',
  [['table',
    [['Hoofdtab', 'Waarvoor gebruik je hem?'],
     [['Live',
       'Tijdens het gebruik: start en stop pads of een complete Show, pauzeer playback of stop '
       'alle output.'],
      ['Control', 'Kies een fixture en stel haar kleuren en kanalen handmatig in.'],
      ['Program',
       'Maak scenes, chases, Movements en Shows. Stel pads in of plan een start met Schedule.'],
      ['Setup', 'Beheer fixtures/profielen, Network, System en Backup.']]]],
   ['figure', 'live-header'],
   ['p',
    'De bovenbalk blijft zichtbaar en heeft in Live, Control, Program en Setup dezelfde compacte '
    'afmetingen. De geselecteerde tab en het geselecteerde submenu hebben een lichtgroene '
    'onderstreping. Program en Setup gebruiken dezelfde menustijl; alleen de inhoud eronder '
    'wisselt. Een andere tab openen verandert de outputbron niet en stopt geen lopende Show.'],
   ['h', 'Control source: wie stuurt de lampen aan?'],
   ['table',
    [['Bron', 'Werking'],
     [['Manual', 'De app stuurt de handmatige waarden en losse scene-pads.'],
      ['Art-Net', 'De controller stuurt de ontvangen netwerkwaarden door.'],
      ['Live playback / Live · … active',
       'Een actieve chase, Movement of Show verzorgt de playback.'],
      ['Scheduled show',
       'Schedule houdt de uitgang in afwachting of speelt de gekozen chase/Show af.'],
      ['RGBW test', 'Een eenvoudige testcyclus op een geschikte RGBW-fixture.']]]],
   ['p',
    'Take manual control staat in alle vier secties rechts in dezelfde rij onder de '
    'hoofdnavigatie. De knop neemt de output over en stopt een actieve playback of planning. '
    'Handmatige kleurwaarden kunnen daarbij op nul beginnen. Een bronwissel is dus iets anders dan '
    'tussen de hoofdtabbladen navigeren.'],
   ['h', 'Blackout en outputpreview'],
   ['p',
    'BLACKOUT ACTIVE onderdrukt het licht volgens de fixtureprofielen. Positiekanalen en '
    'gekoppelde fine-kanalen blijven doorlopen; de klok van scenes, chases, Movements en Shows '
    'pauzeert niet. Blackout = Off geeft de actuele bron weer vrij. Een gloed pulseert rond de '
    'actieve knop, behalve bij verminderde beweging. Andere bewegingskanalen, zoals snelheid of '
    'continue rotatie, kun je in het profiel op Keep output updating zetten. Niet-gepatchte '
    'kanalen gaan naar nul.'],
   ['figure', 'blackout-control'],
   ['p',
    'Het kleine kleurvierkantje in de bovenbalk is de outputpreview. Het blijft in alle vier '
    'secties zichtbaar, ook op een telefoon. Het toont de verzonden waarden van de gekozen '
    'fixture, na dimmen en blackout. '
    'Het is geen terugmelding van de fysieke lamp. Klik op de preview voor details.'],
   ['h', 'Wijzigen en bewaren'],
   ['p',
    'Add of Update past een editorformulier toe in het geheugen. Save library rechts naast de '
    'paginatitel bewaart alle toegepaste bibliotheekwijzigingen na herstart. Openstaande drafts '
    'blijven behouden en blokkeren het opslaan niet. De melding naast de knop noemt welke editors '
    'nog niet toegepaste invoer hebben. Discard draft verwerpt alleen de invoer in die editor. Dit '
    'werkt hetzelfde voor scenes, chases, Movements, Shows en pads.'],
   ['p',
    'De informatieknop naast een titel opent uitleg bij die pagina. Close of Escape sluit de '
    'uitleg.']]],
 ['Fixtures en profielen instellen',
  [('p',
    'De app moet weten welke lampen op welke DMX-kanalen zitten. Dat vastleggen heet patchen. Een '
    'profiel beschrijft de kanalen van een type lamp; een fixture koppelt dat profiel aan een naam '
    'en startadres. Een DMX-universe heeft 512 kanalen met waarden van 0 tot 255. Een lamp '
    'gebruikt meerdere kanalen, bijvoorbeeld voor dimmer, rood en een motorpositie. Het startadres '
    'bepaalt waar haar kanaalbereik begint.'),
   ['h', 'Een fixture toevoegen'],
   ['steps',
    ['Kies in Setup → Fixtures → Fixture patch de knop + Add fixture naast het aantal gebruikte plekken. De app kiest een vrije plek. Geef de lamp een herkenbare naam.',
     'Kies het profiel én de kanaalmodus die op de fysieke lamp zijn ingesteld. Een 4CH-profiel '
     'past niet bij dezelfde lamp in 7CH.',
     'Controleer het voorgestelde Start address of vul zelf een adres in. Bij overlap zie je onder Start address welke bereiken botsen. Met Use next free address kies je een vrije reeks.',
     'Kies Add fixture voor een nieuwe lamp of Update fixture voor een bestaande lamp, daarna Save library. Patchwijzigingen schakelen blackout in; '
     'controleer de opstelling voordat je die weer vrijgeeft.']],
   ['figure', 'fixtures'],
   ['table',
    [['Voorbeeld', 'Modus en startadres', 'Gebruikte kanalen'],
     [['PAR', '7CH op adres 1', '1–7'],
      ['Donkey Kong 1', '26CH op adres 8', '8–33'],
      ['Donkey Kong 2, onafhankelijk', '26CH op adres 34', '34–59']]]],
   ['p',
    'Twee identieke Donkey Kongs die altijd synchroon moeten reageren kun je beide fysiek op 26CH '
    'en adres 8 zetten. In de app volstaat één fixture: beide lampen ontvangen dezelfde waarden. '
    'Wil je ze onafhankelijk bedienen, gebruik dan aparte adresbereiken en twee fixtures. De app '
    'accepteert geen overlappende fixturepatches.'],
   ['h', 'Een profiel maken, kopiëren of importeren'],
   ['steps',
    ['Open Setup → Fixtures → Profiles. Kies bij Existing profile een profiel. Editable betekent dat je het kunt bewerken. In use toont de gekoppelde fixtures. Bij Legacy · Read-only kun je met Create copy een aparte versie maken als er plek is. Een nieuwe of geresette controller bevat drie '
     'bewerkbare voorbeelden: Ayra Q-Par 6 in 4CH en 7CH en Donkey Kong 26CH. Kies Edit profile om '
     'een profiel te bewerken; Delete profile verwijdert een ongebruikt profiel. Verwijder eerst '
     'de bijbehorende fixtures als het profiel in gebruik is. Create profile begint leeg; Create '
     'copy maakt een aparte versie. Controleer altijd de kanaalindeling met je lamp. Bestaande '
     'installaties worden bij een update niet opnieuw gevuld met voorbeelden. Oudere ingebouwde '
     'profielen blijven leesbaar zolang ze in gebruik zijn; Create copy maakt ze bewerkbaar.',
     'Importeer eventueel een profiel-JSON of QLC+ .qxf-bestand. Kies bij QLC+ exact de '
     'kanaalmodus en gebruik Review selected mode. Dit vult eerst alleen de editor.',
     'Manufacturer is het merk, Model de modelnaam en Mode name de DMX-kanaalmodus, bijvoorbeeld '
     '4CH of 26CH. Deze velden blijven behouden wanneer je kanaalfuncties wijzigt. '
     'Controleer kanaalvolgorde, functies, defaults en waardebereiken met de apparaathandleiding. '
     'Position bevat eindpunten en eventueel een fine-kanaal; RGB/W-groepen houden verschillende '
     'kleursecties gescheiden.',
     'Vink de reviewbevestiging pas na controle aan. Add profile of Update profile past toe. Save '
     'library bewaart. Met Add a fixture with this profile maak je daarna de fysieke fixture '
     'aan.']],
   ['figure', 'fixtures-import'],
   ['p',
    'Er zijn acht fixtureposities en vijf bewerkbare profielposities, met maximaal 32 kanalen per '
    'profiel. De vier voorbeelden gebruiken bij een nieuwe controller vier van die '
    'profielposities. Verwijder ongebruikte voorbeelden om ruimte te maken. Ondersteunde '
    'Pan/Tilt-fineparen kunnen uit QLC+ worden overgenomen. Conditionele Alias en '
    'ActsOn-afhankelijkheden zijn niet ondersteund. Een profielimport start geen lichtoutput.'],
   ['h', 'Kleurgroepen in het profiel'],
   ['p',
    'Open bij Profiles het eigen profiel met Edit profile. Open ieder rood, groen, blauw of wit '
    'kanaal en vul Color group in. Geef bij elkaar horende RGB/W-kanalen dezelfde groepsnaam, '
    'bijvoorbeeld Main of Ring. Update profile past toe; Save library bewaart. Alle fixtures die '
    'dit profiel gebruiken delen deze groepsindeling. In Control kies je daarna één groep of All '
    'color groups. Zonder groepsnamen koppelt de app componenten op volgorde en noemt de groepen '
    'Color 1, Color 2 enzovoort.'],
   ['figure', 'fixture-color-groups'],
   ['h', 'Blackout per kanaal instellen'],
   ['p',
    'Open een kanaal in Edit profile en kies During blackout. Positiekanalen en hun gekoppelde '
    'fine-kanalen blijven automatisch doorlopen. Voor andere kanalen betekent Automatic output 0. '
    'Kies Keep output updating voor bijvoorbeeld bewegingssnelheid of continue rotatie. Met Set '
    'DMX value geef je de uitstand op voor een dimmer, shutter, laser of lichtmacro; die waarde '
    'hoeft niet nul te zijn. Dit is een aparte instelling en verandert de gewone Default value '
    'niet.'],
   ['figure', 'fixture-blackout'],
   ['p',
    'Controleer de uitstanden met de apparaathandleiding en test de fixture. Een onbekend kanaal '
    'of een niet-gepatcht adres wordt tijdens blackout nul. Een interne macro die licht en '
    'beweging op hetzelfde kanaal combineert kan niet altijd onafhankelijk worden verduisterd; '
    'gebruik dan losse licht- en bewegingskanalen. Update profile en Save library bewaren de '
    'instellingen. De meegeleverde Donkey Kong-voorbeeldfile bewaart snelheid en rotatie en '
    'schakelt laser- en lichtmacrokanalen uit. Bij een bestaand eigen profiel stel je die '
    'kanaalkeuzes zelf in.']]],
 ['Kleuren en kanalen bedienen',
  [['steps',
    ['Open Control en kies Take manual control wanneer een andere bron actief is.',
     'Kies de fixture die je wilt controleren. Zet de fysieke lamp in dezelfde DMX-modus als het '
     'gekozen profiel.',
     'Kies bij een lamp met meerdere kleursecties de gewenste RGB/RGBW-groep. All color groups '
     'wijzigt die groepen samen.',
     'Stel een kleur in met de picker, kleurknoppen of faders. Geef blackout vrij om de output te '
     'bekijken.']],
   ['figure', 'fixture-choice'],
   ['figure', 'color-buttons'],
   ['h', 'Kleur, helderheid en andere functies'],
   ['p',
    'De kleurpicker verandert de beschikbare kleurkanalen van de gekozen groep. Wit is bij RGBW '
    'een apart kanaal. Manual intensity schaalt geschikte dimmer- of kleurkanalen van gepatchte '
    'fixtures in Manual; het is geen universele grand master voor Art-Net of playback.'],
   ['figure', 'rgbw'],
   ['figure', 'manual-intensity'],
   ('p',
    'De betekenis van 0–255 hangt af van de functie. Nul kan een kleur uitschakelen, maar bij een '
    'motor een bepaalde positie betekenen. Kijk bij macro’s en effecten naar de waardebereiken in '
    'het profiel.'),
   ['p',
    'Andere functies bedien je met de benoemde kanalen van de fixture. Een rookmachine kan '
    'bijvoorbeeld één kanaal voor de hoeveelheid rook hebben. Dit kanaal is geen RGB-kleur of '
    'dimmer.'],
   ['figure', 'fog'],
   ['h', 'Kleurpresets bewaren'],
   ['steps',
    ['Open Program → Color presets. Zoek een preset op naam of kies Browse. Met + New preset kies je de eerste vrije plek.',
     'Voer een naam en RGBW-waarden in, of kopieer de huidige kleur met Use current faders.',
     'Kies Update preset en Save library. Update preset wordt beschikbaar zodra je de naam of kleurwaarden wijzigt. De presetknop in Control gebruikt daarna deze naam en '
     'kleur.']],
   ['figure', 'tabs-presets'],
   ['figure', 'presets'],
   ['p',
    'Een preset is een snelle handmatige kleurkeuze voor de gekozen fixturegroep. Wil je die kleur '
    'als onderdeel van een chase of Show gebruiken, neem hem dan op in een scene.'],
   ['h', 'Ayra in 7CH'],
   ['p',
    'Fixture dimmer regelt de lamphelderheid. Strobe en interne programma’s kunnen losse '
    'RGBW-waarden beïnvloeden. Controleer hun standen als je gekozen kleur niet zichtbaar is. Kies '
    'bij het patchen de juiste kanaalmodus en stel dezelfde modus op de lamp in. De algemene '
    'fixture-editor zet bestaande scenes niet automatisch om naar een andere kanaalindeling.'],
   ['figure', 'effects7']]],
 ['Scenes opnemen en kanalen kiezen',
  [['p',
    'Een scene bewaart waarden van de kanalen die je aanvinkt. De selectie is even belangrijk als '
    'de waarde: ook een opgenomen nulwaarde bestuurt dat kanaal. Ongekozen kanalen blijven bij een '
    'losse scene ongemoeid.'],
   ['h', 'Een vaste scene opnemen'],
   ['steps',
    ['Stel de gewenste waarden in Control in. Gebruik Manual en geef blackout vrij voordat je de '
     'scene opneemt.',
     'Kies in Program → Scenes de knop + New scene naast het aantal gebruikte plekken en vul een naam in. Je kunt ook zelf een leeg Scene slot kiezen. Zoek bestaande scenes op naam of slotnummer. Browse toont de kanaalaantallen en gekoppelde pads. Draft markeert je concept. Kies de scene om die te bewerken.',
     'Kies bij Record channels welke kanalen bij deze scene horen. All channels maakt een complete '
     'scene; None maakt de selectie leeg. Een lege selectie kun je niet opnemen.',
     'Kies Add scene. Gebruik Record current values om de actuele uitgang voor de gekozen kanalen in een bestaande scene opnieuw op te nemen.',
     'Kies Save library om de scene na herstart te behouden.']],
   ['figure', 'tabs-scenes'],
   ['figure', 'scenes'],
   ['h', 'Wat bewaar je samen?'],
   ['diagram', 'two-scenes'],
   ['p',
    'In deze twee complete scenes zijn beide lampen opgenomen. Links rood bewaart links rood en '
    'rechts uit; Rechts blauw bewaart links uit en rechts blauw. Voor de volgende voorbeelden gaan '
    'we juist kleur en beweging apart opnemen.'],
   ['h', 'Een opgeslagen scene controleren of wijzigen'],
   ('p',
    'Open de kanalen van de scene. Saved toont de opname en Live de actuele uitgang. Vink een kanaal aan en typ de gewenste waarde in het invoerveld. Zero all scene values zet alle conceptwaarden op nul en behoudt je vinkjes. Update scene past de waarden toe zonder de lampen aan te sturen. Send scene speelt het resultaat af. Met Record current values neem je in Manual de actuele uitgang voor de geselecteerde kanalen opnieuw op. Discard draft verwerpt je invoer. '
    'Wijzigingen werken door in gekoppelde chases en Shows. De app weigert wijzigingen die een '
    'chase ongelijksoortige kanaalselecties geven of acties in een Show laten overlappen. Maak dan '
    'een nieuwe scene in een vrij slot en pas eerst de gekoppelde chase of Show aan.'),
   ['h', 'Kleur, beweging en strobe scheiden'],
   ('table',
    (['Scene voor', 'Neem op', 'Laat buiten de selectie'],
     [['Kleur', 'RGB/RGBW + fixture-dimmer', 'Posities; strobe'],
      ['Beweging', 'Posities + fine-kanalen', 'Kleur; dimmer; strobe; macro'],
      ['Strobe', 'Strobekanalen', 'Kleur; dimmer; posities']])),
   ('p',
    'Gebruik Color, Movement of Strobe als begin en controleer de vinkjes per fixture. Snelheid en '
    'continue rotatie zijn geen vaste posities. All channels overlapt iedere andere Show-actie.'),
   ['figure', 'layers-selection']]],
 ['Chases samenstellen',
  [['p',
    'Een chase speelt scenes achter elkaar met Fade en Hold. Maak eerst de scenes die je wilt '
    'afwisselen. Alle stappen van één chase moeten dezelfde kanalen bevatten; anders is niet '
    'duidelijk wat een overgang moet besturen.'],
   ['h', 'Een kleur-chase maken'],
   ['steps',
    ['Maak bijvoorbeeld een blauwe en een amberkleurige scene. Neem in beide exact dezelfde kleur- '
     'en dimmerkanalen op.',
     'Open Program → Chases. Kies + New chase en geef een naam, bijvoorbeeld Color cycle.',
     'Kies + Add scene onder de laatste stap. Selecteer de eerste scene en vul Fade en Hold in. '
     'Voeg daarna de volgende scene toe. In de compacte kop zie je de scene, starttijd binnen '
     'de ronde en de duur van Fade en Hold samen. De strook boven de stappen toont één ronde op schaal. Blauw geeft de overgang aan, groen de tijd dat de scene blijft staan. Gebruik View om alle stappen dicht of open '
     'te zetten, of kies Accordion om ze afzonderlijk te openen. Met Insert step voeg je '
     'een stap tussen bestaande stappen in. Het kopieericoon dupliceert de scene en beide tijden.',
     'Vul Name in voordat je de chase opslaat. Stel Loops in. 0 herhaalt onbeperkt; een positief aantal speelt zoveel rondes.',
     'Kies Add chase voor een nieuwe chase of Update chase nadat je een bestaande chase hebt gewijzigd. Kies daarna Save library. Start chase speelt de toegepaste versie af vanuit '
     'Manual.']],
   ['figure', 'chase'],
   ['table',
    [['Instelling', 'Betekenis'],
     [['Fade',
       'Overgang naar de scene van deze stap. Kleur- en dimmerkanalen met Fade ingeschakeld in het '
       'profiel worden geïnterpoleerd. Andere kanalen schakelen aan het einde van de fade.'],
      ['Hold', 'Tijd dat de scene daarna blijft staan.'],
      ['Loops',
       'Aantal rondes; 0 betekent onbeperkt. Binnen een Show herhaalt de chase gedurende de hele '
       'stapduur, ongeacht deze instelling.']]]],
   ('p',
    'Hier besturen beide stappen alleen de gekozen kleur- en dimmerkanalen. De positiekanalen '
    'blijven vrij voor een bewegingschase of Movement naast deze kleur-chase in een Show.'),
   ['h', 'Posities en een Movement'],
   ['p',
    'Een bewegingschase gebruikt scenes met dezelfde positiekanalen, bijvoorbeeld zes armposities '
    'omhoog en een waaierstand. Positiekanalen krijgen niet automatisch een vloeiende chase-fade. '
    'Gebruik voor een doorlopende golf of een gelijkmatige heen-en-weerbeweging de '
    'Movement-generator uit het volgende hoofdstuk.'],
   ['h', 'Afspelen en opnemen in een Show'],
   ['p',
    'Pause en Resume bevriezen en hervatten de chase-tijd. Een gewone chase die klaar is houdt '
    'zijn laatste scene vast tot hij wordt gestopt. Een Show bepaalt zelf hoelang die chase in een '
    'stap speelt en beëindigt hem bij de volgende stap.'],
   ['figure', 'playbacks'],
   ['p',
    'Je kunt Color cycle rechtstreeks aan een Live-pad toewijzen, of hem straks als kleuractie in '
    'een Show kiezen. De Show verwijst naar de chase; hij maakt geen aparte kopie.']]],
 ['Movements instellen',
  [['p',
    'Een Movement berekent doorlopende beweging op de positiekanalen van een fixture. Je hoeft '
    'daarvoor niet voor ieder tussenpunt een scene te maken. Het profiel bepaalt welke kanalen '
    'positie zijn en welke fine-kanalen eraan gekoppeld zijn.'],
   ['steps',
    ['Open Program → Movement. Kies + New movement, geef een naam en kies een fixture met een gecontroleerd profiel en '
     'positiekanalen. Ontbreken de kanalen, controleer dan Position en de reviewbevestiging onder '
     'Setup → Fixtures → Profiles.',
     'Kies Wave, Together of Alternating. Wave gebruikt de gekozen kanaalvolgorde; Together '
     'beweegt gelijk; Alternating zet om en om een halve cyclus verschil.',
     'Stel From en To in binnen het positiebereik uit het profiel. Cycle time is de tijd voor heen '
     'én terug, van 0,5 tot 120 seconden. De preview op het scherm stuurt geen DMX.',
     'Onder Channels & advanced kies en orden je kanalen. Met Own endpoints krijgt een as eigen '
     'eindpunten of een omgekeerde richting.',
     'Preview on lights draait de draft tien seconden en houdt daarna de laatste positie. '
     'Add/Update movement past toe; Save library bewaart. Assign to pad opent dezelfde pad-editor '
     'als elders.']],
   ['p',
    'Bij de Donkey Kong-armen in deze opstelling is 127 verticaal en zijn 0 en 255 horizontaal aan '
    'verschillende kanten. Met bijvoorbeeld 40 tot 127 beweeg je maar aan één kant. Voor andere '
    'apparaten kunnen de fysieke hoeken anders zijn; gebruik hun kanaaltabel.'],
   ['figure', 'movement-settings'],
   ['note',
    'Een Movement-pad houdt bij uitschakelen de laatste posities. Stop output zet alle kanalen '
    'nul. Blackout sluit het licht volgens het profiel, terwijl positiekanalen en de bewegingsklok '
    'blijven doorlopen. Bewegingschases zijn gewone chases met opgenomen posities; een Movement is '
    'een berekend effect. Beide kunnen in een Show worden gecombineerd met kleur.']]],
 ('Shows samenstellen',
  [['p',
    'In het overzicht aan het begin staat een Show van vier minuten. Nu de losse scenes, chases en '
    'Movements klaar zijn, bouw je die tijdlijn. Gebruik Color cycle voor kleur en Slow move voor '
    'opgenomen beweging, of New wave voor berekende beweging.'],
   ['p',
    'Een Show bestaat uit opeenvolgende stappen. Binnen één stap kunnen maximaal vier acties '
    'tegelijk lopen: Scenes, Chases of Movements. De speelduur hoort bij de stap, niet bij iedere '
    'actie afzonderlijk.'],
   ['steps',
    ['Open Program → Shows. Kies + New show, geef een naam en kies + Add step. Vul de duur '
     'in minuten en seconden in. Voeg eventueel een korte Description toe. Die verschijnt ook in Timeline preview.',
     'Kies de eerste actie, bijvoorbeeld Chase → Color cycle. Klik + Add action binnen dezelfde '
     'stap en kies Chase → Slow move of Movement → New wave.']],
   ['figure', 'shows-step'],
   ['p',
    'Beide acties beginnen tegelijk en lopen gedurende de hele stap. Je kunt daarnaast een dimmer- '
    'of stroboscene toevoegen zolang die eigen kanalen gebruikt. Zero-waarden horen ook bij de '
    'selectie: een complete scene met alle kanalen overlapt dus elke andere actie.'],
   ['h', 'Overlappende kanalen oplossen'],
   ['p',
    'De melding onder de stap noemt de acties en DMX-kanalen die overlappen. Add/Update show '
    'blijft dan uitgeschakeld. Gebruik acties met verschillende kanaalselecties. Maak zo nodig in '
    'een vrij slot een nieuwe scene, chase of Movement met de juiste kanalen en kies die hier. '
    'Rechtstreeks wijzigen van een gebruikte selectie kan worden geweigerd als daardoor een '
    'gekoppelde chase of Show ongeldig wordt. Een actie verwijderen kan met × naast die actie; × '
    'bovenaan verwijdert de hele stap.'],
   ['figure', 'shows-overlap'],
   ['h', 'Volgende stappen en bewaren'],
   ['steps',
    ['Voeg met + Add step een deel toe aan het einde, of kies + Insert step tussen twee bestaande stappen. Bijvoorbeeld twee minuten '
     'Color cycle + Slow move, daarna één minuut Blue + Wave, en ten slotte één minuut een vaste '
     'eindscene. De totale duur is vier minuten.',
     'Met de pijlen verplaats je een hele stap. Duplicate step zet direct eronder een kopie met dezelfde beschrijving, duur en acties. Er zijn vier Shows, maximaal '
     'zestien stappen per Show en vier acties per stap. Een stap duurt één seconde tot zestig '
     'minuten.',
     'Add show of Update show past toe. Save library rechts naast de titel bewaart na herstart. '
     'Discard draft verwerpt alleen het nog niet toegepaste formulier.']],
   ['p',
    'Stappen wisselen direct, zonder overgang tussen de stappen. Iedere nieuwe stap start zijn '
    'acties opnieuw. Chases herhalen op 100% snelheid tot de stap eindigt, ook wanneer hun eigen '
    'Loops op 1 staat. Movements gebruiken hun eigen cyclustijd. Kanalen die in de nieuwe stap '
    'ontbreken gaan naar nul. Aan het einde van de Show gaat alle output naar nul. De Show '
    'herhaalt niet automatisch.'],
   ('h', 'De Show starten'),
   ('p',
    'Start show neemt alle output over en vervangt actieve Live-pads. Pause/Resume bevriest de '
    'gezamenlijke tijd; effecten in de lamp zelf kunnen fysiek blijven bewegen. Stop output zet '
    'alles op nul. De volgende hoofdstukken behandelen starten via een pad en met Schedule.')]),
 ('Live-pads instellen en gebruiken',
  [('p',
    'Live is het scherm voor tijdens het gebruik. Een pad kan een scene, chase, Movement of hele '
    'Show starten. Je programmeert de toewijzing onder Program → Pads; daarna bedien je vooral de '
    'matrix.'),
   ('h', 'Een pad toewijzen'),
   ('steps',
    ['Gebruik Assign to pad bij de scene, chase, Movement of Show. Je kunt ook Program → Pads '
     'openen en zelf een pad kiezen.',
     'Kies bij Action het type en bij de itemkeuze het gewenste onderdeel, bijvoorbeeld Show → '
     'Birthday. Pad name mag leeg blijven om de naam van dat onderdeel te volgen.',
     'Kies een herkenbare Pad color, klik Update pad en daarna Save library. Bij volle pads vraagt '
     'Assign to pad eerst welke toewijzing je wilt vervangen.']),
   ('figure', 'live-pad-editor'),
   ('p',
    'De padkleur helpt je het effect te herkennen. Als je een scene met een duidelijke RGB-kleur automatisch laat toewijzen, doet de app een kleursuggestie. De padkleur kun je altijd wijzigen in Program → Pads. De naam staat midden op de pad; het nummer linksboven en het type SCENE, CHASE, MOVEMENT of SHOW rechtsboven. Een gevulde, oplichtende tegel is actief. Live-tegels hebben geen extra statusregel. Langere namen gebruiken maximaal twee regels. Het raster past zich aan de schermbreedte aan: vier pads naast elkaar op een groot scherm, drie op een bredere telefoon en twee op een smal scherm.'),
   ('h', 'Controleren vóór gebruik'),
   ('steps',
    ['Test iedere fixture apart en controleer kanaalmodus en adres.',
     'Test de belangrijkste scenes, chases, Movements en de volledige Show, inclusief een volgende '
     'stap en het einde op nul.',
     'Werk drafts bij of verwerp ze, kies Save library en download een actuele backup.',
     'Controleer de bron, verbinding, blackoutstatus en stopbediening. Voor een kalenderstart '
     'controleer je ook klok, starttijd en Armed.']),
   ('h', 'Een pad aan en uit zetten'),
   ('steps',
    ['Open Live. Neem bewust Manual over als Art-Net of een andere bron nog de uitgang bestuurt.',
     'Druk eenmaal op een pad om te starten. Een actieve pad heeft een gekleurde vulling, een rand en een vinkje bij de status. Druk opnieuw op dezelfde pad om hem uit te zetten.']),
   ('figure', 'live-pad-grid'),
   ('figure', 'live-toggle'),
   ('table',
    (['Status', 'Betekenis'],
     [['Pad met kleurstrip', 'De pad is toegewezen en staat uit. Een lege pad heeft een stippelrand.'],
      ['Gevulde pad', 'De playback is actief. Het type rechtsboven blijft SCENE, CHASE, MOVEMENT of SHOW.'],
      ['Pause all', 'De tijd staat stil. Gepauzeerde pads tonen twee streepjes bij Paused. Kies Resume all om verder te gaan.'],
      ['Chase afgelopen', 'Een gewone chase is klaar en houdt zijn laatste scene vast.'],
      ['BLACKOUT ACTIVE',
       'De playback blijft actief en de tegel blijft gevuld. Het licht wordt onderdrukt volgens het profiel; positiekanalen blijven doorlopen. De blackoutstatus staat bovenaan, niet op de tegels.']])),
   ('h', 'Losse pads combineren of een Show starten'),
   ('p',
    'Maximaal vier losse scene-, chase- of Movement-pads kunnen samen spelen als hun kanalen niet overlappen. Een nieuwe pad stopt elke playback waarmee hij ook maar één kanaal deelt; andere playbacks lopen door. De nieuwe pad neemt zijn eigen kanalen over. De overige kanalen van een vervangen playback gaan naar hun uitstand: standaard nul, of de expliciete uitwaarde uit het profiel. Posities en gekoppelde fine-kanalen blijven op hun huidige stand, zodat armen niet plots verspringen. Er blijft dus geen oude strobe actief op kanalen die de nieuwe pad niet gebruikt. Druk opnieuw op een actieve strobepad om die playback uit te zetten.'),
   ('figure', 'layers-live'),
   ('p',
    'Een Show-pad neemt alle output over en gebruikt de acties van zijn eigen stappen. Andere '
    'scene-/chase-/Movement-pads zijn tijdens de Show uitgeschakeld. Een andere Show-pad vervangt '
    'de huidige Show.'),
   ('h', 'Een rookpad instellen'),
   ('steps',
    ['Patch de rookmachine in Setup → Fixtures. Kies een profiel dat het rookkanaal als Fog markeert. Controleer of DMX 0 de rook uitzet en DMX 255 hem aanzet.',
     'Open Program → Pads, kies een pad en zet Action op Fog. Kies bij Fixture and fog channel het gewenste kanaal.',
     'Kies Hold to spray om rook te geven zolang je de pad indrukt. Kies Timed pulse voor een puls van 0,1 tot 60 seconden. Klik Update pad en daarna Save library.',
     'Open Live met een actieve Live-verbinding. Laat een Hold-pad los om rook te stoppen. Een Timer-pad stopt na de ingestelde tijd. Tik de actieve Timer-pad opnieuw om eerder te stoppen.']),
   ('p',
    'Een toegewezen rookpad reserveert zijn DMX-kanaal. Het kanaal blijft op 0 totdat een rookpad het op 255 zet, ook als een andere bron dat kanaal aanstuurt. De overige DMX-kanalen blijven beschikbaar. Bij verbindingsverlies schakelt de ESP32 de rook automatisch uit. Ook Stop output, blackout, het verlaten van Live en bronwissels stoppen de rook.'),
   ('h', 'Pauzeren, stoppen en blackout'),
   ('figure', 'live-transport'),
   ('table',
    (['Bediening', 'Werking'],
     [['Pause all / Resume all',
       'Bevriest/hervat de tijd van lopende chases, Movements of de Show.'],
      ['Restart all', 'Begint actieve playbacks opnieuw. Een Show begint bij stap 1.'],
      ['Stop output', 'Stopt playback en zet alle 512 DMX-kanalen op nul. Bij een lopend commando '
       'wacht Stop op bevestiging daarvan. Controleer de uitgang als de app de stop niet kan bevestigen.'],
      ['Blackout', 'Onderdrukt licht volgens het profiel; beweging en playbacktijd lopen door.']])),
   ('p',
    'Een losse scene of chase uitzetten maakt haar kanalen nul; eerdere waarden keren niet terug. '
    'Een losse Movement houdt bij uitzetten de laatste posities vast. Apparaten met interne '
    'rotatie of programma’s kunnen tijdens Pause fysiek blijven bewegen.'),
   ('h', 'Alle pads leegmaken'),
   ('p',
    'Open Program → Pads en kies Clear all pads naast de kaarttitel. Stop eerst playback en werk '
    'drafts bij of verwerp ze. Bevestig het wissen en kies Save library. Alleen de toewijzingen '
    'verdwijnen; scenes, chases, Movements en Shows blijven bestaan.'),
   ('figure', 'clear-pads'),
   ('p',
    'Disconnected betekent dat de browser geen actuele status heeft. Scenes, chases, Movements en '
    'Shows kunnen op de controller doorlopen. Een actieve rookpad stopt zodra de controller de '
    'verbindingsbevestiging verliest.'),
   ('h', 'Een triggerpad instellen'),
   ('p',
    'Het bewerkbare custom profiel Eurolite Confetti Shot DMX is een voorbeeld. Je kunt het verwijderen nadat je de gekoppelde fixtures uit de patch hebt gehaald. Voer de eerste test met de Eurolite uit met de elektrische confettibuis losgekoppeld.'),
   ('steps',
    ['Kies of maak in Setup → Fixtures een profiel met kanaalfunctie Trigger. Patch de fixture op het DMX-startadres van het apparaat.',
     'Open Program → Pads en kies Action → Trigger. Kies de fixture en het triggerkanaal. Kies eventueel bij Selection channel een Generic- of Control-kanaal van dezelfde fixture. Vul de Selection DMX value (0–255) en Wait before pulse (0–10000 ms) in. Gebruik voor links en rechts de waarden uit de kanaaltabel. Klik Update pad en Save library.',
     'Tik in Live eenmaal op de Trigger-pad. Zodra de afteller op de pad verschijnt, tik je binnen vijf seconden opnieuw op dezelfde pad om de puls te starten. Na afloop van de afteller is de pad weer vergrendeld.']),
   ('p',
    'Een gepatcht Trigger-kanaal staat in rust op 0. De controller verstuurt eerst de optionele selectiewaarde en wacht de ingestelde tijd. Daarna geeft hij één puls van 250 ms op DMX 255. De selectie blijft tijdens de puls vast. Een andere Trigger-pad moet wachten tot de actie klaar is. Verbindingsverlies, blackout, Stop output en het verlaten van Live breken de actie af.')]),
 ['Schedule: automatisch starten',
  [['p',
    'Schedule start een opgeslagen chase of Show op een datum en tijd. Een chase speelt voor de '
    'ingevulde duur. Een Show volgt de duur van zijn eigen stappen. De browser mag na instellen '
    'worden gesloten.'],
   ['h', 'De klok instellen'],
   ['steps',
    ['Controleer de klok van je telefoon of computer. Open Setup → System of Program → Schedule.',
     'Druk op Sync time with this device. Dit werkt ook via de hotspot zonder internet. Controleer '
     'de lokale tijd en Synced from browser.']],
   ['figure', 'browser-clock'],
   ['p',
    'Bij een clientverbinding kan NTP de tijd leveren. Synced via NTP betekent dat een antwoord is '
    'ontvangen; de knop Sync via NTP vraagt een nieuwe poging aan. De tijdzone is '
    'Europe/Amsterdam, inclusief zomer- en wintertijd.'],
   ['p',
    'Na een herstart is een nieuwe synchronisatie nodig. Een synchronisatie blijft maximaal zes '
    'uur geldig voor een kalenderstart. Een gestarte show gebruikt een monotone duur en loopt '
    'daarna door bij netwerkverlies. Handmatig synchroniseren is geblokkeerd tijdens playback of '
    'Armed.'],
   ['h', 'Een start plannen'],
   ['steps',
    ['Bewaar de chase of Show met Save library. Kies bij Chase / Show wat moet beginnen.',
     'Kies Start date and time. Bij een chase vul je Show duration (seconds) in; bij een Show '
     'wordt die duur automatisch berekend.',
     'Save schedule bewaart zonder te starten. Arm schakelt de kalenderstart in en houdt de '
     'uitgang op nul tot de start. Release blackout voor het startmoment.',
     'Controleer Armed, het item en de countdown. De bibliotheek is nu vergrendeld. Disarm '
     'schakelt de kalenderstart uit.']],
   ('figure', 'shows-schedule'),
   ('h', 'Een chase plannen'),
   ('p',
    'Kies je een chase bij Chase / Show, dan bepaal je de duur zelf met Show duration (seconds), '
    'van 1 tot 3600 seconden. Een Show volgt altijd zijn eigen totale stapduur. Bij een geplande '
    'chase gelden ook zijn eigen Loops: als hij eerder klaar is, blijft zijn laatste scene staan '
    'tot de geplande duur voorbij is.'),
   ('figure', 'schedule'),
   ['h', 'Testen en stoppen'],
   ['p',
    'Start now begint meteen; Test in 5 seconds voegt een aftelling toe. Hiervoor moet de planning '
    'Disarmed zijn. Beide gebruiken dezelfde gekozen chase of Show. Stop timed show stopt op nul. '
    'Een bronwissel stopt en disarmt eveneens.'],
   ['h', 'Herstart en gemiste start'],
   ['p',
    'Een kalenderstart wordt eenmaal uitgevoerd. Een verbruikte of gemiste start wordt niet '
    'ingehaald; een actieve show hervat niet na reboot. Staat de planning na herstart nog Armed, '
    'kies dan Disarm, synchroniseer de klok en kies opnieuw Arm met een toekomstige tijd. Actieve '
    'blackout op het startmoment slaat de start over.']]],
 ['Bestanden importeren en delen',
  [['p',
    'Een fixtureprofiel, een Show-export, een AI-showpakket en een volledige backup zijn '
    'verschillende bestanden. Kijk eerst wat je wilt overzetten.'],
   ['table',
    [['Bestand', 'Inhoud en gebruik'],
     [['Profiel-JSON of QLC+ .qxf',
       'Kanaalbeschrijving van een lamp. Importeer bij Setup → Fixtures → Profiles en maak daarna '
       'een fixture aan.'],
      ['Losse Show-export',
       'Stappen met verwijzingen naar bestaande scene-/chase-/Movement-slots. Export/import in de '
       'Shows-editor.'],
      ['Light Studio-showpakket (.show.json)',
       'Scenes, chases en padtoewijzingen toevoegen aan lege posities via Program → Import show. '
       'Dit is geen Show-tijdlijn.'],
      ['Volledige configuratiebackup',
       'De hele opstelling met onderdelen en hun verwijzingen. Herstellen vervangt de huidige '
       'configuratie.']]]],
   ['p',
    'Een geïmporteerd showpakket levert dus de onderdelen en startknoppen. Daarvan kun je daarna '
    'een tijdlijn maken onder Program → Shows. Gebruik een volledige backup als je een bestaande '
    'Show met al zijn onderdelen naar een andere controller wilt overzetten.'],
   ['h', 'Bestand kiezen en controleren'],
   ['steps',
    ['Bewaar het .show.json-bestand op de telefoon of computer waarmee je de app opent. Stop '
     'actieve playbacks met Stop output, zet Schedule op Disarmed en werk drafts bij of verwerp '
     'ze.',
     'Open Program → Import show. Kies het bestand bij Show file. Dit is niet de Import-knop voor '
     'een losse scene of chase.',
     'Klik Check show. De controller controleert het formaat, de fixturepatch en profielen, '
     'kanaalwaarden, verwijzingen en beschikbare slots. Tot hier wordt niets toegevoegd.']],
   ['figure', 'show-import-file'],
   ['p',
    'Bekijk de samenvatting met de namen van de scenes, chases en pads. Een melding over een '
    'andere patch of onvoldoende lege slots blokkeert de import; er worden geen bestaande items '
    'overschreven.'],
   ['figure', 'show-import-review'],
   ['steps',
    ['Klik Import show. Wacht op Show imported. Kies daarna Save library om dit na herstart te '
     'behouden. Open daarna Live.']],
   ['note',
    'Na verbindingsverlies tijdens Import show: controleer eerst de bibliotheek. De import kan al '
    'toegepast zijn. Klik niet blind opnieuw op Import. Als iemand de bibliotheek na Check show '
    'wijzigt, moet je het bestand opnieuw controleren.'],
   ['h', 'Voorbeeld: Donkey Kong Live Starter'],
   ['p',
    'Het meegeleverde bestand Donkey-Kong-Live-Starter.show.json is gemaakt voor een PAR in 7CH op '
    'adres 1 en Donkey Kong in 26CH op adres 8. Twee fysieke Donkey Kongs op hetzelfde startadres '
    'krijgen identieke DMX-waarden. Dit bestand heeft zes lege scene-slots, twee lege chase-slots '
    'en acht lege pad-slots nodig.'],
   ['table',
    [['Pad', 'Wat doet hij?'],
     [['DK Blue / DK Amber / DK Magenta', 'Kleur en dimmer voor Bee Eye, zijarmen en PAR.'],
      ['DK Slow Move', 'Up en Fan wisselen elke vijf seconden; rustige Bee Eye-rotatie.'],
      ['DK Color Cycle', 'Blue → Amber → Magenta; één seconde fade en drie seconden hold.'],
      ['DK Strobe',
       'Bee Eye/Beam-strobe als apart accent. Witte/gouden strobe en PAR-strobe blijven uit.'],
      ['DK Move Up / DK Move Fan', 'Losse bewegingsinstellingen met rustige Bee Eye-rotatie.']]]],
   ['h', 'De geïmporteerde pads gebruiken'],
   ['steps',
    ['Open Live, kies zo nodig Take manual control en druk eerst op Stop output. Daarmee zet je '
     'ook achtergebleven laser- en macrowaarden op nul.',
     'Zet blackout uit wanneer je wilt beginnen. Start DK Blue en daarna DK Slow Move. Beide pads lichten op.',
     'Kies DK Amber, DK Magenta of DK Color Cycle. De nieuwe kleur vervangt de vorige '
     'kleurplayback; DK Slow Move blijft lopen.',
     'Druk op DK Strobe om strobe toe te voegen. Druk opnieuw op DK Strobe om alleen de strobe uit '
     'te zetten.']],
   ['figure', 'show-starter-pads'],
   ['p',
    'Dit pakket gebruikt gescheiden selecties voor kleur, beweging en strobe. Oude complete scenes '
    'bevatten alle kanalen en vervangen daarom deze combinatie als je ze start. Lasers, '
    'LED-stripmacro’s, automatische programma’s en resetcommando’s zitten niet in dit pakket.'],
   ['note',
    'Dezelfde DMX-waarden zijn geen terugmelding van de fysieke lamp. Een continue motorfunctie '
    'kan op twee lampen een andere beginfase hebben. Controleer de bewegingsrichtingen en standen '
    'bij laag licht voordat je de show gebruikt.'],
   ['h', 'Een volgend bestand laten maken'],
   ('p',
    'Geef een AI de fixtureprofielen, kanaalmodi, adressen en vrije posities mee. Laat effecten, '
    'macro’s en resetwaarden op nul tenzij je ze bewust wilt gebruiken. De import kan maximaal 4 '
    'KiB aan compacte inhoud verwerken; de browser meldt een te groot bestand. Gebruik een backup '
    'voor een complete bestaande opstelling.')]],
 ['Opslaan, exporteren en backups',
  [['table',
    [['Actie', 'Wat gebeurt er?'],
     [['Add / Update scene, chase, movement of show', 'Past het editorformulier toe in geheugen.'],
      ['Discard draft', 'Zet het formulier terug naar de laatst toegepaste versie.'],
      ['Save library',
       'Bewaart fixtures, profielen, presets, scenes, chases, Movements, Shows en pads na '
       'herstart.'],
      ['Import show onder Program',
       'Voegt gecontroleerde scenes, chases en pads toe aan vrije posities. Daarna Save library.'],
      ['Save schedule / Arm', 'Bewaart de planning en de activeringsstatus.'],
      ['Save and restart', 'Bewaart het netwerk en herstart de controller.']]]],
   ['p',
    'Save library staat rechts naast de paginatitel en bewaart dezelfde bibliotheek vanuit elke '
    'editor. Openstaande drafts blijven behouden, maar worden niet meegenomen. De melding '
    'Unapplied drafts noemt de editors waar je nog Add of Update moet kiezen om die invoer ook op '
    'te slaan. Library saved betekent dat alle toegepaste inhoud is bewaard. Handmatige '
    'faderwaarden en afspeelposities worden niet hervat na herstart.'],
   ['h', 'Volledige backup'],
   ['steps',
    ['Open Setup → Backup en download de configuratie. De backup bevat netwerk, patch, profielen, '
     'presets, scenes, chases, Movements, Shows, pads en planning. Ook toegepaste maar nog niet '
     'opgeslagen bibliotheekwijzigingen staan erin.',
     'Voor terugzetten: kies een backupbestand en Check backup. Controleer de samenvatting. Tot '
     'dit moment verandert er niets. Bij een afwijzing noemt Backup check failed at het onderdeel waarin de controle vastliep.',
     'Download eerst een actuele backup. Bevestig Restore and restart. Het netwerkadres kan '
     'veranderen. Na herstart blijft blackout aan en staat de planning Disarmed.']],
   ['note',
    'Een backup bevat het wachtwoord van het bestaande wifi-netwerk. Bewaar dit bestand privé. '
    'Admin- en hotspotwachtwoord worden niet geëxporteerd en blijven bij restore behouden.'],
   ['p',
    'Een losse Show-export bevat stapverwijzingen naar bestaande scene-/chase-/Movement-slots. De '
    'inhoud van die slots moet op de doelcontroller kloppen. Gebruik een volledige backup om de '
    'complete opbouw over te dragen. Oude backups blijven importeerbaar; schema 11 met Trigger-selectie vraagt firmware 0.28.5 of nieuwer.']]],
 ['Art-Net gebruiken',
  [['p',
    'Een Art-Net-zender, bijvoorbeeld QLC+ op je computer, bestuurt de show. Light Studio ontvangt '
    'Art-Net en zet dat om naar fysieke DMX. De fixturepatches in QLC+ en in deze app zijn '
    'afzonderlijk: netwerk-DMX kent alleen kanaalwaarden. Een QLC+-workspace (.qxw) importeren '
    'wordt niet ondersteund. De eigen Light Studio-showbestanden (.show.json) uit het hoofdstuk '
    'Bestanden importeren en delen zijn een ander formaat.'],
   ['steps',
    ['Verbind computer en controller met hetzelfde netwerk. Controleer het actuele IP-adres en de '
     'Art-Net universe in Setup → Network.',
     'Open Invoer/Uitvoer in QLC+. Koppel een output-universe aan de Art-Net-interface van de '
     'netwerkadapter die werkelijk op dit netwerk zit; kies geen loopback- of ongebruikte virtuele '
     'adapter.',
     'Controleer de Art-Net universe/port-adressering in de plugininstellingen. De eerste Art-Net '
     'universe is 0; de zichtbare naam Universe 1 in QLC+ is niet automatisch dezelfde numerieke '
     'instelling.',
     'Zet Light Studio op Art-Net en geef blackout vrij. Kies in QLC+ een kleur voor één lamp en '
     'controleer Art-Net receiving plus de DMX-outputwaarden.',
     'Stem fixturemodus, startadres en profiel aan beide kanten af. Begin in de op de lamp '
     'bevestigde kanaalmodus, bijvoorbeeld Ayra 4CH.']],
   ['h', 'Uitvalgedrag en bronfilter'],
   ['p',
    'Bij geen nieuwe geldige data gebruikt de controller de ingestelde signaalverliesactie: '
    'Blackout of Hold last look. Dit is een andere toestand dan de handmatige blackoutknop. '
    'Controleer de gekozen timeout en failsafe onder Setup → Network.'],
   ['p',
    'Allowed Art-Net source IP kan één zender toelaten. Vul het computeradres in, niet het '
    'controlleradres. Leeg laat alle zenders toe. Het filter geldt voor ArtDMX, zowel unicast als '
    'broadcast; discovery blijft beschikbaar. Geblokkeerde pakketten verversen de timeout niet.'],
   ['p',
    'QLC+ kan een stilstaand beeld met tussenpozen opnieuw versturen. Kies een signal timeout die '
    'daar voldoende ruimte voor laat. Een korte timeout kan bij één verloren pakket al een korte '
    'verduistering geven. Dit verandert niet hoe snel nieuwe ontvangen kleur- of bewegingswaarden '
    'worden doorgestuurd.'],
   ['note',
    'Manual-overname wist de handmatige kleurwaarden; binnenkomende Art-Net-data wordt daarna niet '
    'met Manual gemengd. Terugschakelen naar Art-Net geeft de netwerkbron weer controle.']]],
 ['Netwerk en systeembeheer',
  [['h', 'Client of hotspot'],
   ['p',
    'De status bovenaan toont Wi-Fi client of Hotspot. Bij een clientverbinding toont de badge '
    'naast Connected de RSSI van de controllerverbinding in dBm; een waarde dichter bij 0 is '
    'sterker. In hotspotmodus wordt geen RSSI getoond. Bij inschakelen probeert de controller het '
    'opgeslagen netwerk maximaal dertig seconden. Hij kiest het sterkste gevonden accesspoint met '
    'die netwerknaam en probeert automatisch opnieuw bij tijdelijke verbindingsfouten. Zonder '
    'verbinding of DHCP-adres start de eigen hotspot. Hij blijft daar; er wordt niet voortdurend '
    'verder gezocht.'],
   ['p',
    'Een blauwe boord-led betekent clientverbinding, knipperend blauw betekent verbinden, amber '
    'betekent hotspot. Een korte groene flits duidt Art-Net-ontvangst aan; rood knipperen duidt '
    'een fout aan. Houd FRONT tijdens normaal gebruik drie seconden vast: van client naar hotspot, '
    'of van hotspot naar opnieuw proberen van opgeslagen wifi. Laat de knop los vóór een volgende '
    'actie.'],
   ['h', 'Zonder bestaand wifi-netwerk: de hotspot'],
   ['steps',
    ['Verbind je telefoon of laptop met DMX-Light-Studio-xxxxxx. Gebruik het hotspotwachtwoord dat '
     'bij jouw controller is ingesteld.',
     'Open http://192.168.4.1. Kies bij de melding Geen internet om verbonden te blijven. DHCP '
     'deelt een adres uit.',
     'Live, Control, Program en lokale playback werken gewoon. Synchroniseer de klok via de '
     'browser als je Schedule wilt gebruiken.']],
   ['h', 'Een bestaand netwerk kiezen'],
   ['steps',
    ['Open Setup → Network. Kies Find networks en selecteer de gewenste SSID, of voer een '
     'verborgen SSID zelf in.',
     'Saved password will be used gebruikt het eerder opgeslagen wachtwoord voor dezelfde SSID. '
     'Vink Change Wi-Fi password aan om dit te vervangen. Een nieuwe SSID vraagt een nieuw '
     'wachtwoord. Gebruik een 2,4GHz-netwerk met een wachtwoord van 8–63 tekens; open netwerken '
     'worden niet ondersteund.',
     'Automatic (DHCP) verbergt de vaste IP-velden. Kies alleen Fixed IP address als je zelf IP, '
     'masker, gateway en DNS wilt instellen.',
     'Save and restart past het netwerk toe. Verbind daarna op het nieuwe netwerk of wacht op de '
     'hotspot als verbinden mislukt.']],
   ['figure', 'network-settings'],
   ['p',
    'Dezelfde netwerkovergang kan met de knoppen in Setup → Network. Dit kan de browserverbinding '
    'verbreken; lokale playback loopt door. Scan alleen tijdens opbouw: zoeken gebruikt kort de '
    'gedeelde radio en is tijdens playback/Armed/actieve Art-Net geblokkeerd.'],
   ['h', 'Adminwachtwoord wijzigen'],
   ['p',
    'Open Setup → System → Admin account. Vul het huidige en het nieuwe wachtwoord in en bevestig '
    'het nieuwe wachtwoord. Change admin password meldt alle browsers af. Het setup-wifiwachtwoord '
    'verandert hiermee niet.'],
   ('figure', 'system-account'),
   ['h', 'Wachtwoord vergeten: fysieke factory reset'],
   ['steps',
    ['Haal de USB-voeding los. Houd de FRONT-knop op GPIO41 ingedrukt terwijl je weer voeding '
     'aansluit; gebruik niet de hardware-reset/downloadknop.',
     'Blijf minstens tien seconden na startup vasthouden tot de status-LED paars wordt.',
     'Laat los. De LED knippert wit. Druk binnen tien seconden opnieuw op FRONT en houd twee volle '
     'seconden vast. Rood bevestigt de reset.',
     'De controller wist de opgeslagen gegevens en start met eerste setup. Verbind zonder '
     'wifiwachtwoord met DMX-Light-Studio-xxxxxx en open http://192.168.4.1. Kies een nieuw '
     'wachtwoord en verbind na de herstart opnieuw met dezelfde hotspot, nu met dat wachtwoord. '
     'Log daarna in als admin.']],
   ('note',
    'Factory reset wist netwerk- en admingegevens, fixtures, profielen, presets, scenes, chases, '
    'Movements, Shows, pads, kanaalnamen/groepen en planning. De firmware blijft staan. Annuleren '
    'kan door vóór paars los te laten of tijdens wit niet te bevestigen.'),
   ['p',
    'USB Serial is niet nodig voor normaal wachtwoordbeheer of herstel. De procedure is specifiek '
    'voor de ATOM S3 Lite en zijn FRONT-knop.'],
   ('h', 'Kanaalmonitor'),
   ['p',
    'Onder Setup → System → Open 512-channel monitor vind je de ruwe universe-bediening. De faders '
    'tonen handmatige waarden; Out toont de daadwerkelijk verzonden DMX-waarde. Wijzigen werkt '
    'alleen in Manual. Clear all values wist alle handmatige kanalen, ook dimmers en andere '
    'apparaatfuncties.'],
   ['figure', 'channels'],
   ['h', 'Namen en groepen'],
   ['p',
    'Geef kanalen een naam op de kanaalkaart. Names & groups maakt maximaal acht bereikfilters. '
    'Save layout bewaart namen en groepen. Dit verandert geen fixturepatch, scene of outputbron. '
    'De pijlen bladeren door de kanalen; Group beperkt het zichtbare bereik.'],
   ['h', 'RGBW-test'],
   ['p',
    'Test iedere fixture via Control. Kies de fixture en de gewenste Color group, neem Manual over '
    'en test de beschikbare kleurkanalen één voor één. Verhoog een eventuele fixture-dimmer en geef '
    'blackout vrij om de kleuren te zien. Je kunt ook een kleurpreset gebruiken. Dit werkt met de '
    'kleurfuncties uit het profiel en is niet gebonden aan een lampmerk. De oude merkspecifieke '
    'modeconversie en RGBW-testblokken staan niet meer onder Setup → Fixtures.'],
   ['h', 'Controller status & diagnostics'],
   ['table',
    [['Meting', 'Betekenis'],
     [['Network / Wi-Fi', 'IP, hostname en signaalsterkte van de controller.'],
      ['DMX output / Hz', 'Het zendritme van de DMX-driver, niet de gemeten fysieke lampwerking.'],
      ['Art-Net', 'Ontvangststatus en aantal ontvangen pakketten.'],
      ['IP-filtered / invalid', 'Door bronfilter geweigerde of ongeldig ontvangen pakketten.'],
      ['Free memory / uptime', 'Beschikbaar geheugen en tijd sinds herstart.']]]],
   ['note',
    'Een DMX-driverfout blijft ook buiten Setup zichtbaar. Een normale status bewijst geen '
    'correcte kabel, RS485-polariteit of lampmodus. De kleurpreview is evenmin een fysieke '
    'terugmelding van het apparaat.'],
   ['p',
    'Onder Setup → System staat DMX Light Studio on GitHub. Deze link opent de projectpagina met '
    'broncode, releases en de mogelijkheid om problemen te melden. Voor de normale bediening heeft '
    'de controller geen internet nodig.']]],
 ['Problemen oplossen',
  [('p',
    'Begin bij de fout die je ziet en controleer de genoemde instellingen. Controleer bron en '
    'blackout voordat je scenes, adressen of profielen gaat veranderen.'),
   ['table',
    [['Probleem', 'Controleer in deze volgorde'],
     [['Update show is uitgeschakeld',
       'Controleer naam, duur, gekozen acties, kanaaloverlap en of playback/Armed de editor '
       'vergrendelt.'],
      ['Show-stap heeft beweging maar geen licht',
       'Die stap mist benodigde kleur- of dimmerwaarden. Niet gekozen kanalen zijn nul.'],
      ['Show houdt de eindscene niet vast',
       'Een Show eindigt op nul. Een gewone chase kan na voltooiing wel zijn laatste scene '
       'vasthouden.'],
      ['Lamp blijft donker',
       'Blackout = Off? Juiste bron? Manual intensity en eventuele fixture-dimmer boven nul? Modus '
       'en adres op lamp gelijk aan patch? Kabel en DMX-aansluiting?'],
      ['Verkeerde kleuren/effecten',
       'Controleer 4CH tegenover 7CH, startadres, profiel en intern programma. In 7CH staan '
       'dimmer/strobe vóór RGBW.'],
      ['Faders of presets grijs',
       'Manual actief, browser verbonden en juiste fixture geselecteerd? Ayra-presets zijn niet '
       'beschikbaar voor een rookmachine.'],
      ['Preview klopt, apparaat niet',
       'De monitor toont verzonden waarden. Controleer daarna pas fysieke aansluiting, modus en '
       'echte kanaaltabel.'],
      ['Art-Net selected, geen data',
       'Juiste netwerkadapter/universe van de zender, zender-IP-filter en netwerk? Kijk naar '
       'receiving, invalid en IP-filtered.'],
      ['Chase start niet',
       'Manual actief? Chase opgeslagen? Draft met Update chase toegepast? Gebruiken alle stappen '
       'dezelfde aangevinkte kanalen?'],
      ['Schedule armt niet',
       'Verse kloksynchronisatie, saved library, geldige toekomstige datum, ongebruikt tijdstip en '
       'beschikbare chase of Show?'],
      ['Na blackout staat chase verder',
       'Dat is normaal: blackout pauzeert de tijd niet. Gebruik Pause voor een echte pauze.'],
      ['Wijziging weg na herstart',
       'Draft eerst updaten, daarna Save library. Layout en schedule hebben eigen saveknoppen.'],
      ['Herhaald inloggen',
       'Gebruik dezelfde hostnaam of hetzelfde IP. Na herstart, verlopen sessie of '
       'wachtwoordwijziging is opnieuw aanmelden normaal.'],
      ['Pad is actief maar lamp blijft donker',
       'Staat BLACKOUT ACTIVE aan? Bevat de scene ook dimmer en kleurwaarden? Een gevulde pad betekent actief, niet dat de lamp terugmelding geeft.'],
      ['Pad schakelt andere pads uit',
       'De kanaalselecties overlappen. Oude complete scenes bevatten alle 512 kanalen. Gebruik '
       'losse selecties uit het hoofdstuk Scenes opnemen en kanalen kiezen.'],
      ['Showbestand wordt geweigerd',
       'Past de patch en profieldefinitie? Zijn er voldoende lege scene-, chase- en padslots? Lees '
       'de melding na Check show. De import overschrijft niets.']]]],
   ['p',
    'Bij Driver error open je Controller status & diagnostics onder Setup. Bij Controller '
    'disconnected zijn getoonde waarden last known; concludeer daaruit geen actuele '
    'outputtoestand. Maak bij twijfel eerst een backup voordat je patch of profielen wijzigt.'],
   ('h', 'Capaciteit'),
   ('table',
    (['Onderdeel', 'Maximum'],
     [['DMX', 'Eén universe met 512 kanalen.'],
      ['Fixtures / eigen profielen', '8 fixtures; 4 eigen profielen van maximaal 32 kanalen.'],
      ['Scenes / chases', '32 scenes; 8 chases met maximaal 16 stappen.'],
      ['Movements', '4 effecten, maximaal 16 positiekanalen per effect.'],
      ['Shows', '4 Shows; 16 stappen per Show en 4 gelijktijdige acties per stap.'],
      ['Live-pads', '16 toewijzingen; 4 losse playbacks tegelijk. Een Show is exclusief.'],
      ['Show-stap', '1 seconde tot 60 minuten; maximaal 16 uur totale Showduur.']]))]]]
SHOTS = [(5,
  'fixture-choice',
  'Een lamp kiezen',
  'Bij Fixture kies je welke lamp je met de schuiven bedient.'),
 (5,
  'color-buttons',
  'Een kleur kiezen',
  'Deze knoppen staan in Control. Klik Red om de gekozen lamp rood in te stellen.'),
 (3,
  'blackout-control',
  'Blackout is ingeschakeld',
  'BLACKOUT ACTIVE onderdrukt licht volgens het profiel. Posities blijven doorlopen. Klik op '
  'dezelfde knop om blackout uit te schakelen.'),
 (5,
  'rgbw',
  'De kleurkanalen en helderheid',
  'Met deze vier schuiven stel je de kleur van de gekozen lamp in.'),
 (5,
  'tabs-presets',
  'Program: Color presets',
  'Klik Program en kies Color presets om namen en kleuren aan te passen.'),
 (5,
  'presets',
  'Een kleurpreset aanpassen',
  'Update preset maakt je wijziging bruikbaar. Save library bewaart die wijziging voor na uit- en '
  'aanzetten.'),
 (6, 'tabs-scenes', 'Program: Scenes', 'Scenes staat onder Program.'),
 (6,
  'scenes',
  'De instellingen van beide lampen opnemen',
  'Hier is de scene Links rood opgenomen. Gebruik een ander leeg slot voor Rechts blauw. Save '
  'library bewaart beide scenes voor na uit- en aanzetten.'),
 (7,
  'chase',
  'De kleur-chase Color cycle',
  'Twee kleur-scenes gebruiken dezelfde kanalen. Fade 1 maakt een overgang van één seconde; Hold 2 '
  'houdt de kleur daarna twee seconden vast.'),
 (7,
  'playbacks',
  'Chase-transport in Program',
  'De transportknoppen staan onder de chase-editor: Pause, Resume en Stop.'),
 (11,
  'schedule',
  'De geplande start instellen',
  'Controleer bovenaan de tijd en de synchronisatiestatus. Save schedule bewaart de planning. Arm schakelt de automatische start in.'),
 (4,
  'fixtures',
  'De twee lampen in de patch',
  'Links gebruikt in dit voorbeeld 4CH op adres 1. Rechts gebruikt 4CH op adres 5.'),
 (4,
  'fixtures-import',
  'De kanalen van een eigen apparaat',
  'Controleer de kanaalnamen en functies met de handleiding van het apparaat voordat je het '
  'profiel opslaat.'),
 (5,
  'fog',
  'Een rookmachine kiezen in Control',
  'Dit is een voorbeeldprofiel met één kanaal. Het is geen kanaaltabel van een bepaald merk '
  'rookmachine.'),
 (15,
  'channels',
  'Handmatige kanaalwaarden en Out',
  'De schuif bewaart de handmatige waarde; Out toont de verzonden waarde.'),
 (5,
  'effects7',
  'Instellingen voor de Ayra in 7CH',
  'Fixture dimmer regelt de lamphelderheid. Open Strobe & internal programs voor de overige '
  'functies van deze modus.'),
 (5,
  'manual-intensity',
  'De gezamenlijke helderheid',
  'Open Manual intensity · all fixtures om het algemene uitgangsniveau aan te passen. '
  'Fixture dimmer bedient alleen de geselecteerde lamp.'),
 (10,
  'live-pad-editor',
  'Een pad voor de Show Birthday',
  'Kies Show en Birthday. Update pad past de toewijzing toe; Save library bewaart haar na '
  'herstart.'),
 (10,
  'live-pad-grid',
  'Een actieve Show in Live',
  'Birthday is gevuld en toont rechtsboven SHOW. De Show bestuurt alle output; losse scene-, chase- en Movement-pads zijn tijdelijk uitgeschakeld.'),
 (10,
  'live-transport',
  'De algemene transportknoppen',
  'Pause all verandert in Resume all wanneer alle lopende chases, Movements of de Show gepauzeerd '
  'zijn. Restart all en Stop output gelden voor alle playbacks.'),
 (6,
  'layers-selection',
  'Aangevinkte kanalen en opgeslagen waarden',
  'Een kleur-scene met een eigen selectie. Saved toont de opgenomen waarde; Live toont de actuele '
  'uitgang.'),
 (10,
  'layers-live',
  'Drie playbacks tegelijk',
  'Kleur, beweging en strobe lichten tegelijk op. Rechtsboven staat het type van iedere pad. Druk opnieuw op de strobepad om alleen de strobe uit te zetten.'),
 (3,
  'live-header',
  'De compacte vaste balk',
  'In alle vier secties staan bronkeuze, kleine outputpreview en blackout compact boven de '
  'navigatie. Klik op de outputpreview voor de kanaaldetails. Take manual control staat in alle '
  'secties op dezelfde plek onder de hoofdnavigatie.'),
 (10,
  'live-toggle',
  'Actief en niet actief',
  'Links rood is actief. Het vinkje naast APPLIED geeft aan dat de scene is toegepast. Druk opnieuw op de pad om de scene uit te zetten. Pads op andere kanalen blijven actief.'),
 (12,
  'show-import-file',
  'Een showbestand kiezen',
  'Program → Import show: kies een .show.json-bestand en klik Check show.'),
 (12,
  'show-import-review',
  'De gecontroleerde inhoud',
  'Uitsnede van de controle: scene- en chasenamen. Daaronder volgt in de app de lijst met '
  'padtoewijzingen.'),
 (12,
  'show-starter-pads',
  'De Starter-pads in Live',
  'DK Blue, DK Slow Move en DK Strobe zijn tegelijk actief. Hun kleur-, bewegings- en '
  'strobekanalen overlappen niet.'),
 (11,
  'browser-clock',
  'Tijd via de browser',
  'Sync time with this device werkt ook via de hotspot. Controleer de lokale tijd en Synced from '
  'browser.'),
 (15,
  'system-account',
  'Account onder System',
  'Het adminaccount en de klok staan onder Setup → System. Het hotspotwachtwoord verandert niet '
  'mee met het adminwachtwoord.'),
 (15,
  'network-settings',
  'Netwerk kiezen',
  'Kies een gevonden netwerk of voer de SSID zelf in. DHCP verbergt de vaste IP-velden.'),
 (10,
  'clear-pads',
  'Alle toewijzingen wissen',
  'Clear all pads staat naast Pad assignments. Save library bewaart het wissen.'),
 (8,
  'movement-settings',
  'Movement en eindpunten',
  'Een generieke Movement op zes positiekanalen, met eigen eindpunten en cyclustijd.'),
 (9,
  'shows-step',
  'Twee acties binnen één stap',
  'Color cycle en Slow move starten tegelijk en spelen twee minuten. De duur geldt voor beide '
  'acties samen.'),
 (9,
  'shows-overlap',
  'Kanaaloverlap',
  'De editor toont welke kanalen door twee acties worden gebruikt. Update show is geblokkeerd tot '
  'dit is opgelost.'),
 (11,
  'shows-schedule',
  'Een Show plannen',
  'Schedule neemt de duur van de Show over. Synchroniseer de klok voordat je Arm gebruikt.'),
 (4,
  'fixture-color-groups',
  'Kleurgroepen benoemen',
  'Vul voor bij elkaar horende RGB/W-kanalen dezelfde Color group in. Deze instelling hoort bij '
  'het profiel, niet bij één fixture.'),
 (4,
  'fixture-blackout',
  'Gedrag tijdens blackout',
  'Keep output updating laat dit snelheidskanaal doorlopen. Lichtkanalen gebruiken hun ingestelde '
  'uitwaarde.')]

CHAPTERS[14][1].append(['p', 'Onder Setup → System staat DMX Light Studio on GitHub. Deze link opent de projectpagina met broncode, releases en de mogelijkheid om problemen te melden. Voor de normale bediening heeft de controller geen internet nodig.'])

# Browser-only demo of the real app; shared by both guide languages.
CHAPTERS[1][1].append(['note','Via App preview op https://petorian.github.io/dmx-light-studio/ kun je de interface eerst met voorbeeldgegevens uitproberen. Dit stuurt geen DMX, maakt geen verbinding met een echte controller en bewaart geen wijzigingen na het herladen. Open preview in a full tab geeft de app de volledige schermbreedte.'])

# Common save actions and phone layout shown where they are explained.
CHAPTERS[2][1].insert(12,['figure','editor-save'])
CHAPTERS[9][1].insert(5,['figure','live-phone'])
SHOTS.extend([(3,'editor-save','Bijwerken en de library bewaren','Save library staat rechts naast de paginatitel. Unsaved changes betekent dat toegepaste wijzigingen nog niet zijn bewaard.'),(10,'live-phone','Live op een telefoon','De bovenbalk en de eerste twee rijen op een telefoon. Het outputkleur-vierkantje blijft zichtbaar; de pads hebben dezelfde bediening als op een groot scherm.')])

# Keep the information-button explanation beside the common header.
CHAPTERS[2][1].insert(3,CHAPTERS[2][1].pop(13))

# Shared fixture selection and the one transient Live color layer.
CHAPTERS[4][1].extend([
 ['h','Meerdere fixtures tegelijk een kleur geven'],
 ['p','Colors is dezelfde kleurbediening in Control en Live. Je hoeft geen fixtures één voor één langs te gaan. Alle volledige RGB/RGBW-groepen van de gekozen fixtures doen mee. Een profiel moet gecontroleerd zijn; fixtures met alleen een kleurenwiel, vaste kleurmacro of onvolledige RGB-groep vallen buiten deze bediening. Color groups blijven de kleursecties binnen een profiel, geen groepen van meerdere lampen.'],
 ['steps',[
  'Open Colors: in Live via de knop naast Configure pads, in Control via de uitklapbare bediening. Tik op een kleurpreset om de kleur direct naar alle geschikte kleurfixtures te sturen.',
  'Open Fixtures, custom color & scene om de selectie te wijzigen. Kies All color fixtures of Selected fixtures en vink de gewenste lampen aan. Dit verandert nog geen output.',
  'Voor een eigen kleur kies je Custom RGB en eventueel White, van 0 tot 255. Apply color stuurt die waarden samen. Heeft een RGB-groep geen witkanaal, dan wordt White bij rood, groen en blauw opgeteld, tot maximaal 255.',
  'Dimmers blijven standaard ongewijzigd. Vink Include fixture dimmers aan om ze op het zichtbare percentage te zetten. Shutters, strobes en lichtmacro’s worden niet aangepast; controleer die in Control wanneer een lamp donker blijft.',
  'Open Save as scene, geef een naam en kies Create color scene. Dit maakt een nieuwe scene in een leeg slot met alleen de gekozen kleurkanalen en eventuele dimmers. De voorbereide kleur hoeft hiervoor niet eerst naar de lampen gestuurd te zijn. Kies Save library via Program om hem na een herstart te behouden. Open scene toont de opgenomen kanalen en waarden; Assign to pad koppelt hem aan een pad.']],
 ['figure','global-colors'],
 ['note','Colors gebruikt één van de vier playbackplaatsen. Een nieuwe kleur vervangt de vorige Colors-laag en ieder overlappend pad of chase volledig. Onafhankelijke bewegingen en strobes lopen door. Turn color off zet de kanalen van de kleurlaag op nul; een vervangen cue wordt niet hersteld. Een kleurfixture met een gesloten dimmer of shutter kan donker blijven.'],
 ['p','De actieve kleur wordt door de controller bevestigd met Active en het kleurvakje in de Colors-bediening. In Live toont de Colors-knop de actieve kleur ook wanneer het paneel gesloten is. Blackout blijft onafhankelijk. Colors neemt Art-Net, een geplande show of een complete Show niet automatisch over. Zet Colors uit voordat je de fixturepatch of profielen wijzigt. De fixtureselectie en voorbereide kleur gelden alleen in deze browsertab; een opgeslagen scene hoort bij de library.']
])
CHAPTERS[9][1].extend([
 ['h','Kleur kiezen naast de pads'],
 ['p','De Colors-knop staat naast Configure pads en neemt geen extra rij boven de pads in. Tik erop om het kleurpaneel over de pads te openen. Close, Escape of een tik buiten het paneel sluit het; de gekozen kleur blijft actief. Fixtures, custom color & scene bevat de minder vaak gebruikte instellingen. De pads verschuiven niet en hun grootte en kolommen blijven gelijk. Je kunt bijvoorbeeld een Movement-pad laten lopen en via Colors alle gekozen lampen blauw maken. Een overlappend kleurenpad wordt vervangen; het aparte Movement-pad blijft actief. Kleuren wisselen en Turn color off werken op de Colors-laag, onafhankelijk van niet-overlappende pads.'],
 ['figure','global-colors-live']
])
SHOTS.extend([
 (5,'global-colors','Kleur en fixtureselectie','Selecteer alle kleurfixtures of vink lampen aan. Include fixture dimmers neemt hun dimmers expliciet mee; Create color scene bewaart de voorbereide kleur in een nieuw sceneslot.'),
 (10,'global-colors-live','Colors naast de Live-pads','Colors opent een paneel over de pads. Een afzonderlijke beweging blijft lopen terwijl je de kleur verandert. Close sluit het paneel; de Colors-knop toont de actieve kleur.')
])
CHAPTERS[2][1].append(['note','De + New-knoppen in Program kiezen automatisch de eerstvolgende vrije plek voor een scene, chase, Show of Movement. De bestaande selectie blijft beschikbaar om opgeslagen items te openen. De teller toont hoeveel plekken bezet zijn en hoeveel er beschikbaar zijn in totaal. Bij een volle library verwijder je eerst een ongebruikt item.'])
CHAPTERS[3][1].append(['p','De bezettingsbalk bij Fixture patch toont hoeveel van de 512 DMX-kanalen zijn gepatcht. De kaarten onder de balk tonen de adresreeksen per fixture. De app verandert een handmatig gekozen adres niet vanzelf.'])
CHAPTERS[8][1].extend([['h','De showtijdlijn lezen'],['p','Elke Show-stap toont de starttijd, duur en het aantal acties. Met View kies je Compact, Accordion of Expanded. Expand all en Collapse all veranderen de hele lijst. De browser onthoudt de gekozen weergave. Gebruik Tab en Shift+Tab om door de velden van een Show of Chase te gaan. De pagina schuift mee als een vaste balk het geselecteerde veld bedekt. De strook boven Timeline preview toont de duur per stap op schaal. Twee minuten neemt twee keer zoveel ruimte in als één minuut. Acties binnen één stap staan bij elkaar en beginnen tegelijk. Een gemarkeerde stap heeft een probleem; open de stap voor het kanaalconflict of de ontbrekende actie. De tijdlijn geeft een overzicht en verandert geen output.'],['figure','show-timeline']])
CHAPTERS[9][1].extend([['h','Actieve effecten en overlap'],['p','Een pad toont zijn status, bijvoorbeeld Applied, Playing, Paused of Pending. Open het aantal actieve effecten onder de bedieningsknoppen om de namen en typen te zien. De pads blijven op hun plek. Replaced en de statusregel laten zien welk effect door kanaaloverlap is vervangen. Een aparte laag zonder overlappende kanalen blijft spelen.'],['figure','live-effects-summary']])
CHAPTERS[10][1].append(['note','De planningssamenvatting toont het gekozen item, de starttijd, de klok en de status samen. Save schedule bewaart alleen het plan; bevestig Arm voor een start zonder bediening. Een planning met status Armed blijft na een herstart staan, maar heeft op tijd een betrouwbare klok nodig. Zonder betrouwbare klok of bij een gemiste start begint de show niet. In hotspotmodus: Disarm, synchroniseer de klok en kies Arm opnieuw. Een bevestigde bronwissel zet de planning uit.'])
SHOTS.extend([(9,'show-timeline','Tijdlijn van een Show','Elke stap toont de duur en de acties die tegelijk starten.'),(10,'live-effects-summary','Actieve effecten in Live','Het uitklapbare overzicht toont de lagen en hun toestand boven de pads.')])

# Simulation identity and confirmed state after the usability bug fixes.
CHAPTERS[1][1].append(['note','App preview toont Demo ready en Demo · no hardware: alle waarden en verbindingen zijn gesimuleerd. Save demo changes bewaart wijzigingen alleen binnen deze browsertab; herladen zet de voorbeelden terug. In Setup zijn netwerk- en accountwijzigingen en apparaatback-ups uitgeschakeld. Gebruik geen echte inloggegevens. Bij het armen bevestig je het gekozen item en de starttijd. Een bronwissel waarschuwt ook voor een planning met status Armed.'])

CHAPTERS[2][1].append(['note','Editing betekent dat er nog een concept openstaat. Unsaved changes betekent dat toegepaste wijzigingen nog niet na een herstart behouden blijven. Saving verschijnt tijdens Save library. Saved verschijnt pas wanneer de opslag is gelukt en er geen concept meer openstaat. Opslaan past een open concept niet automatisch toe.'])
CHAPTERS[4][1].extend([
 ['h','Een gesloten dimmer openen'],
 ['p','Zie je Color selected, but no light output? De gekozen fixture heeft een dimmer op nul. Set fixture dimmer to 100% opent alleen de dimmer van die fixture. De app doet dit nooit vanzelf bij een kleurkeuze. Controleer bij een donkere lamp ook blackout, de shutter en de aansluiting.'],
 ['figure','dimmer-recovery']
])
CHAPTERS[5][1][1:1]=[
 ['h','Een scene direct opnemen vanuit Control'],
 ['steps',['Stel de lampen in via Control. Kies Manual en geef blackout vrij. Open Save as scene bij de fixture.',
 'Geef de scene een naam. Kies Selected fixture of All reviewed fixtures en vink aan wat je wilt opnemen. Standaard zijn kleur en intensiteit geselecteerd. Positiekanalen leggen een stand vast; een Movement of chase maakt beweging.',
 'Vink eventueel Assign to next available Live pad aan. Create scene gebruikt de eerstvolgende vrije scene en wijst alleen een vrij pad toe. Bestaande scenes en pads blijven intact. Bij een duidelijke RGB-kleur kiest de app een bijpassende padkleur. Je kunt die wijzigen in Program → Pads.',
 'Kies Save library om de scene na een herstart te behouden. Met Open scene zie je de opgenomen kanalen en waarden in de geavanceerde editor.']],
 ['figure','control-capture']
]
SHOTS.extend([
 (5,'dimmer-recovery','Een dimmer op nul','De herstelknop opent de dimmer alleen als je erop drukt.'),
 (6,'control-capture','Scene opnemen vanuit Control','Kies de fixtures en kanalen, geef de scene een naam en wijs eventueel een vrij Live-pad toe.')
])

CHAPTERS[2][1].append(['note', 'Control source toont Live en het aantal actieve playbacks, ook wanneer er alleen een scene actief is. Kies Manual om de actieve lagen te stoppen.'])

CHAPTERS[9][1].append(['note', 'Klik op Assign effect op een leeg Live-pad om de toewijzing voor dat pad te openen in Program → Pads.'])

CHAPTERS[9][1].append(['h', 'Het tempo veranderen tijdens Live'])
CHAPTERS[9][1].append(['p', 'Open een opgeslagen chase of Movement in Program en kies bij Live tempo hoeveel beats één volledige cyclus duurt. Own speed gebruikt de geprogrammeerde timing. Open in Live de tempoknop links van Pause all. Kies BPM of Speed (%). De geselecteerde modus wordt direct toegepast. Schuif of typ de waarde, of gebruik Tap tempo in BPM-modus. BPM haalt je laatst gebruikte waarde terug. Onder het invoerveld staat hoeveel actieve chases en Movements Follow Live gebruiken.'])
CHAPTERS[9][1].append(['p', 'Bij een chase met vier even lange stappen geeft vier beats per cyclus één stap per beat. Langere en kortere stappen houden hun onderlinge duur. De snelheid loopt van 25% tot 400%, dus een extreem kort of lang ritme kan buiten het bereik vallen. Tap tempo bepaalt de snelheid zonder de effecten te herstarten of ze op de volgende tel te laten invallen. Scenes, volledige Shows en geplande playbacks houden hun eigen timing. De controller bewaart het actieve tempo, het laatst gebruikte BPM en de Follow Live-keuzes automatisch. Wacht tot Saving tempo is verdwenen als je de controller meteen wilt uitzetten. Sla nieuwe of gewijzigde chases en Movements ook op met Save library. In de demo worden de Follow Live-keuzes bij herladen teruggezet.'])
CHAPTERS[9][1].append(['figure','live-tempo'])
SHOTS.append((10,'live-tempo','Tempo in Live','Stel BPM en afspeelsnelheid in met een slider of voer de waarde in.'))

# Show the armed state at the point where the Trigger-pad procedure explains it.
trigger_blocks = CHAPTERS[9][1]
trigger_end = next(i for i, (_, value) in enumerate(trigger_blocks)
                   if isinstance(value, str) and value.startswith('Een gepatcht Trigger-kanaal'))
trigger_blocks.insert(trigger_end+1, ('figure', 'trigger-countdown'))
SHOTS.append((10, 'trigger-countdown', 'Afteller op een Trigger-pad',
              'Banner left is vrijgegeven en toont de resterende tijd. Tik op diezelfde pad om de puls te starten.'))

# Shared bulk selection workflow for Scenes, Chases and Shows.
CHAPTERS[5][1].append(('h', 'Meerdere items selecteren, dupliceren of verwijderen'))
CHAPTERS[5][1].append(('p', 'Open in Program → Scenes, Chases of Shows de bestaande Browse-lijst. Zet een vinkje naast elk gewenst slot; de naam aanklikken opent nog steeds de editor. Select all selecteert de zichtbare zoekresultaten. Clear selection maakt alle vinkjes leeg. Bij filteren blijven eerdere vinkjes bewaard; de teller vermeldt hoeveel geselecteerde items buiten het filter vallen. Kies Delete selected en bevestig de namen. Stop eerst alle playback, kies Manual, disarm Schedule en werk open concepten bij of verwerp ze. Als een geselecteerd item nog door een chase of Show wordt gebruikt, of een Show nog in Schedule staat, wordt niets verwijderd. Haal die verwijzing eerst weg. De padtoewijzingen van verwijderde items worden ook gewist; andere items blijven behouden. Kies Duplicate selected om de aangevinkte items naar lege slots te kopiëren. De naam krijgt copy als achtervoegsel. Scenes behouden hun waarden en kanalen; chases en Shows behouden hun bestaande verwijzingen. Padtoewijzingen worden niet gekopieerd. Bij te weinig vrije slots wordt niets gedupliceerd. Kies daarna één keer Save library om de wijzigingen na herstart te behouden.'))
CHAPTERS[6][1].append(('h', 'Meerdere items selecteren, dupliceren of verwijderen'))
CHAPTERS[6][1].append(('p', 'Open in Program → Scenes, Chases of Shows de bestaande Browse-lijst. Zet een vinkje naast elk gewenst slot; de naam aanklikken opent nog steeds de editor. Select all selecteert de zichtbare zoekresultaten. Clear selection maakt alle vinkjes leeg. Bij filteren blijven eerdere vinkjes bewaard; de teller vermeldt hoeveel geselecteerde items buiten het filter vallen. Kies Delete selected en bevestig de namen. Stop eerst alle playback, kies Manual, disarm Schedule en werk open concepten bij of verwerp ze. Als een geselecteerd item nog door een chase of Show wordt gebruikt, of een Show nog in Schedule staat, wordt niets verwijderd. Haal die verwijzing eerst weg. De padtoewijzingen van verwijderde items worden ook gewist; andere items blijven behouden. Kies Duplicate selected om de aangevinkte items naar lege slots te kopiëren. De naam krijgt copy als achtervoegsel. Scenes behouden hun waarden en kanalen; chases en Shows behouden hun bestaande verwijzingen. Padtoewijzingen worden niet gekopieerd. Bij te weinig vrije slots wordt niets gedupliceerd. Kies daarna één keer Save library om de wijzigingen na herstart te behouden.'))
CHAPTERS[8][1].append(('h', 'Meerdere items selecteren, dupliceren of verwijderen'))
CHAPTERS[8][1].append(('p', 'Open in Program → Scenes, Chases of Shows de bestaande Browse-lijst. Zet een vinkje naast elk gewenst slot; de naam aanklikken opent nog steeds de editor. Select all selecteert de zichtbare zoekresultaten. Clear selection maakt alle vinkjes leeg. Bij filteren blijven eerdere vinkjes bewaard; de teller vermeldt hoeveel geselecteerde items buiten het filter vallen. Kies Delete selected en bevestig de namen. Stop eerst alle playback, kies Manual, disarm Schedule en werk open concepten bij of verwerp ze. Als een geselecteerd item nog door een chase of Show wordt gebruikt, of een Show nog in Schedule staat, wordt niets verwijderd. Haal die verwijzing eerst weg. De padtoewijzingen van verwijderde items worden ook gewist; andere items blijven behouden. Kies Duplicate selected om de aangevinkte items naar lege slots te kopiëren. De naam krijgt copy als achtervoegsel. Scenes behouden hun waarden en kanalen; chases en Shows behouden hun bestaande verwijzingen. Padtoewijzingen worden niet gekopieerd. Bij te weinig vrije slots wordt niets gedupliceerd. Kies daarna één keer Save library om de wijzigingen na herstart te behouden.'))
CHAPTERS[2][1].append(('p', 'Na inschakelen of herstarten begint de controller in Manual met alle DMX-waarden op nul. Ontvangen Art-Net neemt de uitgang niet automatisch over. Kies bewust Art-Net als je een externe zender zoals QLC+ wilt gebruiken. Een eerder ingeschakelde toekomstige Schedule vormt een uitzondering: die wacht na herstart met nuloutput op een betrouwbare klok en het startmoment.'))

CHAPTERS[5][1].append(('figure', 'bulk-delete'))
SHOTS.append((6, 'bulk-delete', 'Meerdere items selecteren', 'Zet vinkjes naast de slots in Browse en kies Duplicate selected of Delete selected. Chases en Shows gebruiken dezelfde bediening.'))

CHAPTERS[9][1].append(("note", 'Als Live bij een padactie Output change unconfirmed meldt, heeft de app geen bevestiging ontvangen. Kijk na het herstellen van de verbinding eerst op Live of de pad aan of uit staat voordat je nogmaals tikt.'))
