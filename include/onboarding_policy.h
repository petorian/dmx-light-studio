#pragma once
#include "settings.h"
#include <string>
namespace onboarding {
enum class Access { Normal, Recovery, Form, Complete, Enroll, Locked };
inline Access access(bool initialSetup,bool enrolled,const std::string& method,const std::string& path) {
  if (method=="GET" && path=="/recovery") return Access::Recovery;
  if (!initialSetup) return Access::Normal;
  if (method=="GET" && (path=="/" || path=="/settings" || path=="/onboarding")) return enrolled?Access::Complete:Access::Form;
  if (method=="POST" && path=="/onboarding" && !enrolled) return Access::Enroll;
  return Access::Locked;
}
enum class Result { Created, AlreadyEnrolled, Invalid, Mismatch, StorageError };
template<class Store> Result enroll(Store& store,const std::string& password,const std::string& confirmation) {
  if (store.enrolled()) return Result::AlreadyEnrolled;
  if (!settings::validSetupPassword(password.data(),password.size())) return Result::Invalid;
  if (password!=confirmation) return Result::Mismatch;
  // If the second write fails, no credential is active and setup remains gated.
  if (!store.saveAP(password) || !store.saveAdmin(password)) return Result::StorageError;
  return Result::Created;
}
}
