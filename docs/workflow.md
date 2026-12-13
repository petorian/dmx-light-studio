# Workflow vanaf 0.14.0

**Live** bevat zestien programmeerbare pads voor scenes en chases. Namen, kleuren
en toewijzingen stel je in onder **Program → Pads**. De actieve chase pulseert;
een toegepaste scene, gepauzeerde of afgelopen chase blijft verlicht met status.
Zie [Live pads](live.md) voor de bediening en het bewaren van de indeling.

**Operate** bevat live fixturebediening, kleurpresets en scene/chase-playback.
Ook eigen fixtures hebben hier benoemde kanaalfaders en actuele Out-waarden.
Fixtures selecteren is geen profiel- of patchwijziging. RGBW-presets zijn alleen
actief voor de geselecteerde Ayra en alleen in Manual.

**Program** heeft Scenes, Chases, Color presets en Schedule. Een scene bewaart
een lichtbeeld; een chase is een volgorde met Fade/Hold; Schedule start een
opgeslagen chase op tijd. Update chase/preset wijzigt de RAM-bibliotheek;
Save library bewaart alle bibliotheekwijzigingen. Editor-drafts moeten eerst
worden toegepast. Navigatie bewaart drafts en verandert nooit de outputbron.
Scenes nemen geselecteerde kanalen op; maximaal vier playbacks kunnen in Live
worden gecombineerd. Zie [kanaalselecties](layers.md). Dit is geen Blind-renderer.

**Setup** verwijst naar één algemene fixturepatch-/profieleditor, netwerk/account
en backups. De specifieke Ayra 4CH↔7CH-conversie, RGBW-test, ruwe 512-kanalen
en diagnostiek staan onder Setup. De eerdere dubbele algemene patch is verwijderd.

De header blijft tijdens scrollen staan. De bron-dropdown kiest Manual of
Art-Net. Chase, RGBW-test en Scheduled zijn statusopties zolang die actief zijn;
starten/armen gebeurt met de expliciete taakknoppen. Overnemen van een chase
of schedule vraagt bevestiging en volgt de bestaande backendregels. Start
van een chase/scene in Operate vereist Manual; de overnameknop is zichtbaar.

Blackout wordt op de knop getoond: **BLACKOUT OFF / Press to activate** of
**BLACKOUT ACTIVE / Press to release**. De knop wacht op bevestiging door het
apparaat en voorkomt dubbelklikken tijdens het verzoek. Bij een verbroken
verbinding is de toestand UNKNOWN. Blackout zet alle DMX-kanalen op nul; een
chase of schedule blijft tijd bijhouden. Vrijgeven volgt de actuele bron.

De kleine monitor heet DMX output en vermeldt de fixture. Ayra gebruikt een
benadering van RGBW na dimmer/master/blackout; andere fixtures tonen waarden.
Dit is verzonden DMX, geen fysieke lampterugmelding. Bij disconnectie zijn
waarden expliciet last known. Art-Net-ontvangst en browserverbinding zijn apart.

RGBW-faders houden hun kanaalkleur en presets tonen de opgeslagen kleur.
Manual intensity is geen universele grand master: Art-Net/playback worden niet
geschaald. Benoemde effecten en andere apparaatfuncties krijgen geen verzonnen
kleur. De ⓘ opent een native dialoog met focusbeheer en Escape-sluiting.

Fixtures, Settings, Backup en Help krijgen dezelfde vaste bron/output/blackout-
header via shell.js. Deze gebruikt dezelfde cookie/CSRF-beveiliging. Er is geen
wijziging in opslagformaten, profielen, DMX-engine of toegangsrechten.

## Controle

`python tools/build-ux-preview.py` maakt een offline browsercheck in
`tmp/ux-regression.html`, met de productie-assets en een gesimuleerde ontvanger.
Deze schrijft nooit naar een controller. Open de pagina in een browser en
controleer het PASS/FAIL-resultaat bovenaan. Dit vervangt geen fysieke DMX-test.
