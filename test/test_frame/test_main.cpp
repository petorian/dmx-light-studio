#include <Arduino.h>
#include <unity.h>
#include "dmx_frame.h"

void boundaries() {
  dmx::Frame frame{};
  TEST_ASSERT_FALSE(dmx::setChannel(frame, 0, 255));
  TEST_ASSERT_FALSE(dmx::setChannel(frame, 513, 255));
  TEST_ASSERT_TRUE(dmx::setChannel(frame, 1, 64));
  TEST_ASSERT_TRUE(dmx::setChannel(frame, 512, 255));
  TEST_ASSERT_EQUAL_UINT8(0, frame[0]);
  TEST_ASSERT_EQUAL_UINT8(64, frame[1]);
  TEST_ASSERT_EQUAL_UINT8(255, frame[512]);
}
void sequence() {
  TEST_ASSERT_EQUAL(513, dmx::Frame{}.size());
  for (uint8_t step = 0; step < 5; ++step) {
    const auto frame = dmx::testFrame(step, 64);
    for (size_t channel = 0; channel <= 512; ++channel)
      TEST_ASSERT_EQUAL_UINT8(step < 4 && channel == step + 1 ? 64 : 0, frame[channel]);
  }
  TEST_ASSERT_EQUAL(0, dmx::testStep(1999, 2000));
  TEST_ASSERT_EQUAL(1, dmx::testStep(2000, 2000));
  TEST_ASSERT_EQUAL(4, dmx::testStep(9999, 2000));
  TEST_ASSERT_EQUAL(0, dmx::testStep(10000, 2000));
}
void setup() {
  UNITY_BEGIN();
  RUN_TEST(boundaries);
  RUN_TEST(sequence);
  UNITY_END();
}
void loop() {}
