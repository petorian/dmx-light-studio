# Scenes met kanaalselecties en gelijktijdige Live-pads — 0.14.0

Een scene neemt alleen de aangevinkte kanalen op. Ook waarde 0 wordt opgenomen.
Uitgevinkte kanalen blijven ongemoeid bij het afspelen. Bestaande scenes blijven
complete scenes met alle 512 kanalen; hun waarden zijn bij de update behouden.

## Opnemen en terugzien

1. Stel de gewenste waarden in onder Operate, in Manual.
2. Open Program → Scenes en kies een leeg scene-slot.
3. Kies All channels, Color, Movement, Strobe of None, of open de kanaallijst
   en vink zelf kanalen aan of uit. Het vinkje bij een fixture kiest zijn groep.
4. Capture / replace scene bewaart de actuele uitgang voor die selectie.
   Blackout moet uit staan en er moet minstens één kanaal geselecteerd zijn.
5. Save library bewaart de scene en selectie voor een herstart.

Kies later dezelfde scene om de vinkjes en Saved-waarden terug te zien. Live is
het actuele verzonden DMX; Saved is de opgenomen waarde. Bekijken of vinkjes
wijzigen verandert de uitgang niet. Capture neemt opnieuw de huidige uitgang
op; de opgeslagen waarden zijn hier geen direct bewerkbare faders.

Color selecteert dimmer- en RGBW-functies. Movement selecteert pan/tilt en, voor
het aangeleverde 26CH Donkey Kong-profiel, de expliciet bekende kanalen 1–9.
Strobe selecteert strobe-functies. Dit zijn keuzehulpen; ieder vinkje blijft vrij
wijzigbaar. Laser- en automatische programmakeuzes worden niet als kleur geraden.

## Combineren in Live

Maximaal vier playbacks kunnen tegelijk actief zijn. Hun kanaalselecties moeten
verschillen zonder overlap. Bijvoorbeeld: kleur, beweging, strobe en LED-strip.
Een scene-pad blijft verlicht; een lopende chase-pad pulseert.

Een nieuwe pad met overlap stopt de hele overlappende playback. De nieuwe pad
neemt zijn aangevinkte kanalen over. Overige kanalen van de vervangen playback
gaan naar nul of hun expliciete profiel-uitwaarde. Posities en fine-kanalen
houden hun actuele stand. Andere actieve playbacks lopen door zonder herstart. Een complete scene omvat
alle kanalen en vervangt daardoor alle actieve playbacks.

Vanaf 0.15.1 zijn Live-pads toggles: druk opnieuw op de actieve pad om hem
uit te zetten. De pad krijgt een gevulde kleur; rechtsboven staat het type. Uit zetten
zet alleen de geselecteerde kanalen van die playback op nul. Het herstelt
geen eerdere onderliggende scene. Pause all en Restart all gelden voor alle
playbacks. Stop output zet het hele universe nul. Blackout blijft onafhankelijk.

Pause houdt chase-tijd stil; een DMX-waarde voor continue motorrotatie of een
intern effect kan het fysieke apparaat ondertussen laten doorgaan.

## Chases, opslag en grenzen

Alle stappen van één chase gebruiken exact dezelfde kanaalselectie. De editor
waarschuwt bij verschillen; de controller weigert een ongeldige combinatie.
Een door een chase gebruikte scene kan niet met een afwijkende selectie worden
overschreven. Maak een nieuwe scene of pas eerst de chase aan.

Bibliotheek en backup gebruiken schema 5 met een 128-tekens maskHex per scene:
64 bytes, steeds bit 0 voor het eerste kanaal in die byte; DMX-kanalen zijn 1–512.
Oude schema's 1–4 krijgen volledige masks. De oude binaire bibliotheek blijft
leesbaar via een onveranderde LegacyScene/LegacyLibrary-layout. Oude exports met
schema 1 blijven importeerbaar; nieuwe scene-exports gebruiken schema 2.

Runtime-status bevat per playback slot, instance, pad, soort, target en voortgang.
Instance voorkomt dat een verouderde individuele stopknop een vervangende playback
stopt. Playbacks hervatten nooit vanzelf na reboot. Patching, bronovername,
planning en bestaande cookie-/CSRF-controles blijven van toepassing.
