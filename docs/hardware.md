# Hardware and wiring

[Illustrated hardware guide](https://petorian.github.io/dmx-light-studio/hardware.html)

The project setup uses **M5Stack ATOM S3 Lite** with a **MAX13487E
AutoDirection module**, the red board marked **TTL485 V2.0**, and a female XLR
DMX output. TTL485 V2.0 is a board marking, not a unique manufacturer model;
check the fitted chip and the module's actual input pin.

## Connections

Disconnect USB power before wiring.

| ATOM S3 Lite | MAX13487E module |
| --- | --- |
| 5V | VCC |
| GND | GND |
| G1 / GPIO1 | TTL data input, connected to DI (chip pin 4) |
| G2 / GPIO2 | Leave disconnected |

| Module screw terminal | Female XLR output |
| --- | --- |
| GND | Pin 1, signal common |
| D− / B | Pin 2, Data− |
| D+ / A | Pin 3, Data+ |

The supplied wiring example labels the input TXD. Similar modules and supplier
instructions also use RXD. Identify the **functional input to DI, chip pin 4**;
do not assume either printed name is universal. Check the module schematic or
trace the connection with power disconnected. Do not swap data pins while powered.

Leave the receive output **RO, chip pin 1**, disconnected. It can output 5V
logic and must not be connected directly to an ESP32 input. The MAX13487E DI
input accepts 3.3V logic while its supply is 5V. This firmware uses transmit only,
with no separate direction-control GPIO and no RDM receive implementation.

Use the connector's moulded pin numbers. Viewed with the key at the top, the
female contact side has pin 2 on the left, 1 on the right, and 3 below. Its
solder side is mirrored. The shell terminal is not pin 1. For a 5-pin connector,
use the same pins 1–3; pins 4 and 5 are unused in this setup.

## DMX output and the bus

The firmware selects GPIO1 in `include/config.h` and sends 250 kbit/s DMX with
176 µs BREAK, 16 µs MAB and a nominal 40 Hz frame rate. A separate output task
runs independently of HTTP requests. These software counters do not measure
RS485 signal quality at the connector.

Use DMX cable, daisy-chain DMX OUT to the next DMX IN, and put a 120 Ω
terminator between pins 2 and 3 at the last fixture. Check any fitted module
termination bridge before adding resistors.

The MAX13487E's AutoDirection operation releases the driver during the mark
state. Reliable DMX therefore also depends on bus bias, loading, termination
and the resulting electrical waveform. A matching baud rate alone does not
validate a module. Check with the actual cable, lights and terminator if output
is unreliable; do not choose replacement bias resistors without identifying
the existing circuit.

This simple module shares ground with the ATOM and does not provide galvanic
isolation. Use suitable isolated DMX hardware or an opto-splitter when the
installation requires isolation. Project use is not a DMX compliance certification.

## First test

1. Check power, input identity, A/B polarity and XLR pin numbers while unpowered.
2. Start with one light and its terminator.
3. Set the same channel mode and DMX start address on the lamp and in Setup → Fixtures.
4. Open Operate, take manual control, switch blackout off, raise the fixture
   dimmer if present and test one color.
5. Add the remaining lights after that test passes.

## References

- [M5Stack ATOM S3 Lite: pin map and download procedure](https://docs.m5stack.com/en/core/AtomS3-Lite)
- [MAX13487E/MAX13488E datasheet: electrical limits and DI/A/B pin functions](https://www.analog.com/media/en/technical-documentation/data-sheets/MAX13487E-MAX13488E.pdf)
- [Elation DMX connection reference: XLR signals and termination](https://www.elationlighting.eu/mwdownloads/download/link/id/4218)
- [esp_dmx 4.1.0](https://github.com/someweisguy/esp_dmx/tree/v4.1.0)

For this board, the RGB LED is GPIO35 and the FRONT button is GPIO41. The
ATOM S3 Lite has no LCD; do not substitute another ATOM variant's pin map.
