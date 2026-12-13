#pragma once
#include <cstdint>
namespace factoryreset {
enum class Stage { Idle, HoldingBoot, Release, Confirm, ConfirmHolding, Erasing, Failed };
struct Gesture {
  Stage stage=Stage::Idle;
  uint32_t heldAt=0, confirmAt=0;
  void begin(bool pressed,uint32_t now) { stage=pressed?Stage::HoldingBoot:Stage::Idle; heldAt=now; }
  bool active() const { return stage!=Stage::Idle; }
  bool tick(bool pressed,uint32_t now) {
    switch (stage) {
      case Stage::HoldingBoot:
        if (!pressed) stage=Stage::Idle;
        else if (uint32_t(now-heldAt)>=10000) stage=Stage::Release;
        break;
      case Stage::Release:
        if (!pressed) { stage=Stage::Confirm; confirmAt=now; }
        break;
      case Stage::Confirm:
        if (uint32_t(now-confirmAt)>=10000) stage=Stage::Idle;
        else if (pressed) { stage=Stage::ConfirmHolding; heldAt=now; }
        break;
      case Stage::ConfirmHolding:
        if (!pressed) stage=Stage::Confirm;
        else if (uint32_t(now-heldAt)>=2000) { stage=Stage::Erasing; return true; }
        break;
      default: break;
    }
    return false;
  }
};
// Persist intent before deleting anything. Keep it until every store is clear,
// so an interrupted reset resumes before normal startup on the next boot.
template<class Store> bool erase(Store& store,bool alreadyPending) {
  if (!alreadyPending && !store.markPending()) return false;
  const bool files=store.clearFiles(), network=store.clearNetwork(), admin=store.clearAdmin();
  return files && network && admin && store.finish();
}
}
