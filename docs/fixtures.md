# Fixtureprofielen en generieke bediening

Open **Setup → Fixtures**. **Profiles** beschrijft hoe een type apparaat werkt;
**Fixture patch** geeft ieder fysiek apparaat een naam en startadres. Eén profiel kan door meerdere fixtures worden gebruikt.

## Zelf een profiel maken

1. Kies Create profile. De app kiest automatisch een vrij eigen profiel.
2. Vul Manufacturer, Model en Mode name in volgens de apparaathandleiding.
3. Voeg de kanalen in DMX-volgorde toe: naam, functie en standaardwaarde 0–255.
4. Voeg waar nodig waardebereiken toe, bijvoorbeeld een uitbereik en een
   effectbereik. Gebruik uitsluitend de echte kanaaltabel; voorbeelden zijn geen
   profielen van een echte rookmachine.
5. Kies per dimmer/kleurkanaal Fade smoothly of Step at end of fade. Andere
   functies schakelen altijd aan het eind van een fade. Zo worden programma-
   en effectkanalen niet door alle tussenliggende functies gefadet.
6. Vink na controle de toestemming voor scenes/chases aan. Zonder die toestemming
   blijft het profiel beschikbaar voor handmatige kanaalbediening; niet-nulwaarden
   van ongecontroleerde profielen kunnen niet in scenes worden vastgelegd.
7. Klik Add profile en vervolgens Save library om de bibliotheek te bewaren.

Er zijn vijf custom-slots, maximaal 32 kanalen per profiel, 3500 JSON-bytes per
profiel en 9 KiB voor alle custom-profielen samen. Namen en beschrijvingen hebben
UTF-8-bytegrenzen. Deze grenzen staan in de editor; te grote bestanden worden
geweigerd, niet stilzwijgend afgekapt. Bij een gebruikt profiel kun je kleurgroepen, positie-instellingen en fine-koppelingen
aanpassen. Generic/control mag ook Position of Colorwheel worden. Bestaande
movements moeten na de wijziging geldig blijven. Naam, kanaalvolgorde, defaults,
overgangen en waardebereiken blijven vast; kloon naar een vrij slot voor zulke
wijzigingen. Verwijderen van een gebruikt profiel blijft geblokkeerd.

## QLC+ .qxf importeren

1. Kies een `.qxf` bij Import JSON or QLC+ fixture definition.
2. Kies exact de kanaalmodus die ook op het apparaat wordt ingesteld.
3. Klik Review selected mode. De browser zet kanaalvolgorde, namen,
   standaardwaarden en capability-bereiken om naar het eigen JSON-profielmodel.
4. Controleer alle functies. Bekende intensity-/RGBW-/pan-/tilt-metadata wordt
   herkend; overige kanalen blijven generic. Er worden geen functies geraden
   uit een kanaalnaam. Een rook-/effectkanaal kun je na raadplegen van de echte
   handleiding zelf als fog of control benoemen.
5. Controleer de tabel, geef eventueel toestemming voor scenes/chases, kies
   Add profile en Save library.

Conversie gebeurt lokaal, zonder internet. Importeren past de patch of de
DMX-output niet aan. De import ondersteunt **8-bits kanalen en 16-bits Pan/Tilt-paren**.
Fine-kanalen voor andere functies, onduidelijke fine-koppelingen, conditionele
Alias-functies en ActsOn-afhankelijkheden worden expliciet geweigerd. QLC+-Head-
indelingen leveren benoemde kleurgroepen op; fysieke afmetingen, 3D-modellen en
QLC+-shows worden niet geïmporteerd. De standaard declaratie `<!DOCTYPE FixtureDefinition>`
is toegestaan; externe/interne DTD's en entities zijn uitgesloten.
Referentie: [officieel QLC+-fixtureschema](https://github.com/mcallegari/qlcplus/blob/master/resources/schemas/fixture.xsd).

Export profile JSON exporteert de huidige editorinhoud. Importeer dat bestand
op een andere controller via dezelfde bestandskeuze; de reviewtoestemming wordt
bij import opnieuw gevraagd.

## Patch en bediening

Kies slot, naam, profiel en startadres bij Patch & control. Apply fixture
controleert kanaalgrenzen en overlap en zet blackout aan. Stel op het apparaat
dezelfde modus en hetzelfde startadres in. Save library bewaart de configuratie.
Alle acht slots zijn vrij inzetbaar; slot 1 hoeft geen Ayra meer te zijn.

Een adreswijziging verplaatst de waarden van dat apparaat in alle scenes en de
handmatige buffer. Andere fixtures blijven behouden. Verwijderen wist zijn
kanaalwaarden uit scenes; chases blijven naar hun bestaande scene-slots verwijzen.
Een profielwisseling met bestaande scenes wordt geweigerd omdat kanaalbetekenissen
kunnen verschillen. Gebruik de bestaande Ayra 4CH/7CH-conversie, of verwijder die
fixture bewust en voeg hem met het nieuwe profiel opnieuw toe.

Fixture controls toont benoemde kanaalfaders, numerieke waarden, werkelijke
DMX-uitgang en het actieve waardebereik. Kies Manual. Add profile / Update profile defaults
vraagt bevestiging en is de enige manier waarop custom-standaardwaarden worden
toegepast; patchen/importeren activeert ze niet automatisch.
Master beïnvloedt dimmerkanalen, of kleurkanalen wanneer een profiel geen dimmer
heeft. Fog, strobe en program/control worden niet met master geschaald. Blackout
blijft de bestaande globale nuluitgang; dat vervangt geen apparaatspecifieke
of fysieke beveiliging. Onbekende laserfixtures blijven losgekoppeld.

## Opslag en compatibiliteit

Profielen en studio worden samen atomair in één JSON-bestand opgeslagen.
De oude binaire studio uit 0.9.0 wordt gelezen met controle van zijn bestaande
magic/checksum. Bestaande Ayra patch/scenes/chases blijven behouden. Een normale
save schrijft het nieuwe formaat. Niet-opgeslagen wijzigingen verdwijnen bij reboot.
Back-up schema 2 bevat de custom-profielen. Oude schema-1-back-ups blijven leesbaar;
een oudere firmware kan een schema-2-back-up niet herstellen.

## Controle

Native tests controleren profielvalidatie, fade/stapgedrag, patchmigratie,
scenegrenzen, grote bibliotheken en back-up-schema's. Node-tests controleren
de QLC+-omzetting en foutgevallen. De lokale browsercontrole gebruikt uitsluitend
een synthetisch testbestand. Op de eigenaarcontroller worden een ongepatcht
testprofiel en de opslag na herstart gecontroleerd; er worden geen nieuwe
apparaten gepatcht of effecten gestart voor de acceptatietest.

## Kleurgroepen gebruiken

Kies in **Operate** een fixture en bij **Color group** het onderdeel dat je wilt
bedienen. De app gebruikt de functies red, green, blue en white uit het profiel.
Een RGB-groep krijgt een colorpicker; RGBW krijgt daarnaast een aparte witregeling.
Bij een onvolledige groep verschijnen de beschikbare kleurschuiven, maar geen
vrije RGB-picker. Een dimmer-only apparaat of rookmachine krijgt geen colorpicker.

Met **All color groups** bedien je alle kleurgroepen van de gekozen fixture.
De picker verandert alleen RGB; bestaande witwaarden blijven per groep behouden.
Een schuif verandert alleen zijn eigen component. Een kleurpreset stelt alle
beschikbare RGBW-componenten van de geselecteerde groep(en) in. Posities, dimmers,
lasers, strobe en programma's veranderen niet. Een gesloten fixture-dimmer kan
het licht donker houden; die dimmer staat direct bij de kleurbediening.
Overige schuiven staan onder **Other fixture channels**.

Geef in de profiel-editor bij **Color group (optional)** dezelfde naam aan de
R/G/B/W-kanalen van één onderdeel, bijvoorbeeld Main, Ring of Pixel 1. Iedere groep
mag één kanaal per component hebben. Zonder namen koppelt de app de eerste R/G/B/W
met elkaar, daarna de tweede enzovoort. Oudere profielen werken zo zonder wijziging;
controleer deze automatische indeling bij een afwijkende kanaalvolgorde.

Voor een kleurenwiel of kleurmacro kies je functie **colorwheel** en voeg je de
werkelijke waardebereiken toe. Die krijgen benoemde knoppen; de knop schrijft de
ondergrens van het gekozen bereik. Een kleurenwiel krijgt geen vrije RGB-picker.
CMY, amber/UV-menging en fine-kleurkanalen hebben nog geen automatische kleurmenging;
zulke functies blijven via de kanaalbediening beschikbaar.

## Positiekanalen definiëren

Kies **pan**, **tilt** of **position** voor een beweegbare as. Bij een generic/control-
kanaal kun je ook **Use as position channel** aanvinken. Vul het werkelijk bruikbare
positiebereik in bij **Position minimum / maximum**. Heeft een kanaal boven dat
bereik bijvoorbeeld continue rotatie, dan neemt de movementgenerator dat deel niet
mee. Rotatiesnelheid, reset en programma's worden niet automatisch als positie gezien.

Bij een 16-bits as kies je bij **Fine channel (optional)** het bijbehorende tweede
kanaal. Dit moet een afzonderlijk generic/control-kanaal zijn en mag niet ook aan
een andere as gekoppeld zijn. In Movement blijft de bediening 0–255; de generator
berekent beide DMX-bytes samen met extra tussenstappen. Ook Live-overlap, stoppen
en de Scenes-shortcut **Movement** behandelen beide bytes als één geheel.

Klik **Add profile / Update profile**, daarna **Save library**. De gegevens zitten ook in profiel-
exports en configuratiebackups. Er is geen modelnaam of aparte bediening per merk nodig.


## Profiel kiezen, wijzigen of kopiëren — 0.22.0

Een **profile** is de kanaalbeschrijving van een lampmodel. Een **fixture** is één
fysieke lamp met zo’n profiel en een DMX-startadres. Meerdere fixtures kunnen
hetzelfde profiel gebruiken; een profiel aanmaken voegt nog geen lamp toe.

Onder **Profiles** kies je een bestaand profiel. **Edit profile** opent een eigen
profiel voor wijziging. Ingebouwde profielen zijn alleen-lezen: **Create copy**
maakt een bewerkbare kopie met een eigen naam, in een vrije profielpositie.
**Create profile** begint met een leeg kanaaloverzicht. Het formulier verschijnt
pas na zo’n keuze of een import. Je kiest niet meer handmatig een geheugenslot.

Bij import van JSON opent **Review imported profile**; bij QLC+ kies je eerst de
exacte kanaalmodus van de lamp en daarna **Review selected mode**. Controleer de
kanalen en vink de toestemming voor scenes/chases aan zodra je de tabel hebt
geverifieerd. Kies **Add profile** voor een nieuw profiel of **Update profile**
voor het profiel dat je bewerkt. Deze stap past de bibliotheek in het werkgeheugen aan.

**Add a fixture with this profile** opent daarna Fixture patch met een vrije
fixturepositie, naam en een voorgesteld vrij adres. Stel hetzelfde adres op de
lamp in en controleer de waarden voordat je **Update fixture** kiest; die actie
schakelt blackout in. **Save library** rechts naast de paginatitel bewaart alle
bibliotheekwijzigingen voor na een herstart. Je kunt een profiel ook eerst bewaren
zonder een fixture toe te voegen. Openen, kopiëren en importeren starten geen DMX.

Bij volle profielposities schakelt nieuw/kopiëren/import uit. Een bestaand eigen
profiel blijft bewerkbaar. Gebruikte profielen kunnen niet zomaar van kanaalindeling
veranderen: gebruik een kopie voor een ander kanaaloverzicht. Een gewijzigd profiel
uit een andere sessie wordt niet zonder waarschuwing overschreven.


## Blackout and editable examples (0.26.0)

Blackout is compiled from the patch into a fixed-size output policy. Position and linked fine channels keep updating. Other channels default to DMX 0; optional channel metadata `"blackout":"keep"` preserves output, or `"blackout":0..255` supplies a fixture-specific off value. Numeric overrides are rejected for position/fine channels. Unpatched channels are zeroed. Use Keep for continuous rotation/speed, and verified off values for lasers, shutters and light macros. Defaults and fades are independent of blackout. Metadata round-trips through profile import/export, libraries and backups.

New/reset libraries contain three ordinary custom profiles: Ayra 4CH, Ayra 7CH and Donkey Kong 26CH. They use three of four editable slots and can be removed when not patched. A saved empty library stays empty. Existing libraries are loaded unchanged; legacy built-in IDs remain valid and appear only while referenced by a fixture. The unknown 23CH definition is never offered as a template.

The generic fixture page no longer shows model-specific conversion/test tools. Color groups are profile properties: give matching RGB/W components the same `group` name. Operate selects one or all groups for the chosen fixture.
