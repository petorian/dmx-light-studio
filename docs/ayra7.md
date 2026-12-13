# Ayra Q-Par 6: 4CH en 7CH

Vanaf firmware 0.6.1 kan dezelfde Ayra in beide modi worden gebruikt.
Het [officiële Ayra-handboek, pagina 10](https://www.bax-shop.nl/downloads/products/9000-0031-9641/ayra_q-par_4_6_led_spot_user_manual_en.pdf#page=10)
geeft de volgende 7CH-indeling:

| Relatief kanaal | Functie | Waarden |
| --- | --- | --- |
| 1 | Fixture-dimmer | 0..255 |
| 2 | Strobe | 0..255, langzaam naar snel |
| 3 | Rood | 0..255 |
| 4 | Groen | 0..255 |
| 5 | Blauw | 0..255 |
| 6 | Wit | 0..255 |
| 7 | Programmamodus | 0..4: RGBW handmatig; 5..80: kleurmacro; 81..150: kleursprong; 151..220: kleurfade; 221..255: geluid |

## Omschakelen

1. Kies op het RGBW-paneel de gewenste fixture.
2. Kies bij Kanaalmodus **7CH RGBW + effecten** en klik **Modus toepassen**.
3. De controller zet blackout aan. Zet op de lamp **CHND → 7CH**, met hetzelfde startadres.
4. Kies Webbediening en hef blackout op wanneer lamp en profiel overeenkomen.
5. Gebruik **Bewaar studio** bij Fixtures & scènes om de modus en geconverteerde scènes te bewaren.

Gebruik de moduskeuze op het RGBW-paneel voor een bestaande fixture met scènes.
Het generieke fixtureformulier blijft patchwijzigingen met bestaande scènes blokkeren.
Bij nieuwe fixtures zonder scènes kun je direct het 7CH-profiel kiezen.
Het laatste geldige startadres voor 7CH is 506; voor 4CH is dat 509.
Uitbreiden naar 7CH wordt geweigerd als kanalen van een andere fixture overlappen.
Tijdens een chase of een Armed/tijdshow is omschakelen geblokkeerd.

Art-Net blijft volledige DMX-waarden doorgeven. Kies in QLC+ ook het juiste
4CH-/7CH-profiel en dezelfde adressering; de controller vertaalt Art-Net niet.

## Effectbediening

In 7CH verschijnen Fixture-dimmer, Strobe, Programmamodus en Programmawaarde.
De programmawaarde bestrijkt exact de ranges uit de tabel en kiest de macro,
snelheid of geluidsgevoeligheid. Er worden geen niet-gedocumenteerde kleurnamen
of exacte macrogrenzen verzonnen. Interne programma's kunnen de RGBW-faders overrulen.

Start voor handmatige kleuren met Programmamodus 0, Strobe 0 en fixture-dimmer 255.
De globale master begint op 25%. Die schaalt in 7CH alleen het hardware-dimmerkanaal;
RGBW, strobe en programmakeuze worden niet nogmaals softwarematig gedimd.
De kleurpreview verwerkt de hardware-dimmer in de getoonde RGBW-helderheid.
De handleiding specificeert bij strobe geen apart uit-bereik; de fysieke werking
van de nulstand en de interne effecten moet op de lamp bevestigd worden.

De eenvoudige RGBW-rondgang gebruikt in 7CH dimmer 255, strobe 0, programma 0
en de vier kleurkanalen op hun juiste offsets. Blackout volgt het profiel: positie- en fine-kanalen blijven doorlopen; lichtkanalen krijgen hun ingestelde uitwaarde.
Alle webwaarden op nul zet ook de fixture-dimmer nul; zet die daarna zelf weer omhoog.

## Scènes en bewaren

4CH → 7CH verplaatst bestaande scènekleuren naar kanalen 3..6, zet de
fixture-dimmer op 255 en strobe/programma op 0. De kleurhelderheid blijft gelijk;
chases behouden hun stappen en scèneverwijzingen. Bij 7CH → 4CH wordt de
fixture-dimmer in de kleuren verwerkt. Als een opgeslagen scène strobe of een
intern programma gebruikt, wordt terugschakelen geblokkeerd omdat dat effect
niet in 4CH past. Pas die scènes eerst aan of verwijder ze uit de bibliotheek.

Nieuwe 7CH-scènes bewaren alle zeven DMX-waarden, inclusief dimmer en effecten.
Chases faden alle DMX-waarden; gebruik fade 0 voor een directe programmakeuze
als je niet door tussenliggende programmabereiken wilt lopen.
Profiel-ID's blijven compatibel: 0 = Ayra 4CH, 1 = onbekend 23CH, 2 = Ayra 7CH.
De JSON-profielen en bestaande studio-opslag blijven daardoor bruikbaar.
