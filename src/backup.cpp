#include "backup.h"
#include "backup_model.h"
#include "backup_stream.h"
#include "control.h"
#include "studio.h"
#include "scheduler.h"
#include "network.h"
#include "config.h"
#include <LittleFS.h>
#include <Arduino.h>
#include <Preferences.h>

namespace {
std::string uploadOwner;
unsigned nextChunk=0;
uint32_t touched=0;
bool validated=false, restoring=false;
bool safetyLatched=false;
constexpr char upload[]="/backup-upload.tmp", intent[]="/restore.pending";
bool flag(const char* key,bool value) {
  Preferences nvs; if(!nvs.begin("dmx-backup",false)) return false;
  const bool ok=nvs.putBool(key,value)==1; nvs.end(); return ok;
}
bool load(const char* path,backup::Snapshot& snapshot,const char** stage=nullptr) {
  if(stage)*stage="uploaded file";
  auto file=LittleFS.open(path,"r");if(!file||!file.size()||file.size()>backup::maxBytes)return false;
  return backup::readStream(file,snapshot,stage);
}

std::string summary(const backup::Snapshot& s) {
  unsigned fixtures=0,scenes=0,chases=0;
  for(const auto& f:s.library.fixtures) fixtures+=f.used;
  for(const auto& scene:s.library.scenes) scenes+=scene.used;
  for(const auto& show:s.library.shows) chases+=show.used;
  return std::to_string(fixtures)+" fixtures, "+std::to_string(scenes)+" scenes, "+std::to_string(chases)+" chases. Network: "+s.network.hostname+".local. Restore restarts the controller with blackout on and schedule disarmed. Admin and setup Wi-Fi passwords stay unchanged.";
}
}
namespace backup {
bool pending() { return restoring; }
void update() {
  if(safetyLatched && !control::engine().blackout) {
    if(flag("safety",false)) safetyLatched=false;
    else control::engine().setBlackout(true);
  }
}
bool recover(bool& restored) {
  restored=false;
  Preferences nvs; if(!nvs.begin("dmx-backup",false)) return false;
  const bool interrupted=nvs.getBool("intent",false); safetyLatched=nvs.getBool("safety",false); nvs.end();
  restored=safetyLatched;
  if(!LittleFS.begin(false)) return !interrupted; // Never format an interrupted restore.
  const bool hasIntent=LittleFS.exists(intent);
  if(!hasIntent && !interrupted) return true;
  const char* source=hasIntent?intent:upload;
  auto snapshot=std::unique_ptr<Snapshot>(new(std::nothrow) Snapshot{}); if(!snapshot || !load(source,*snapshot)) return false;
  if(!hasIntent && !LittleFS.rename(upload,intent)) return false;
  struct Store {
    bool layout(const control::Layout& v) { return control::restoreLayout(v); }
    bool library(const studio::Library& v) { return studio::restoreLibrary(v); }
    bool schedule(const schedule::Plan& v) { return scheduler::restorePlan(v); }
    bool network(const settings::Config& v) { return settings::save(v); }
    bool finish() { return flag("intent",false) && LittleFS.remove(intent); }
  } store;
  if(!apply(store,*snapshot)) return false;
  restored=true; return true;
}
const char* prepareExport() {
  auto file=LittleFS.open("/backup-export.tmp","w");if(!file)return nullptr;
  {DynamicJsonDocument doc(32768);auto root=doc.to<JsonObject>();writeParts(root,network::config(),control::layout(),studio::library(),scheduler::plan(),false);root["firmware"]=config::version;
    if(doc.overflowed()||serializeJson(doc,file)!=measureJson(doc)){file.close();return nullptr;}}
  if(!file.position()||!file.seek(file.position()-1)){file.close();return nullptr;}
  const bool ok=studio::writeLibraryStream(file,studio::library(),false)&&file.position()<=maxBytes;file.flush();file.close();return ok?"/backup-export.tmp":nullptr;
}

int command(const std::string& body,const std::string& owner,std::string& message) {
  message="Invalid backup request";
  if(restoring) { message="Restore is pending. Wait for the restart."; return 409; }
  DynamicJsonDocument doc(8192);
  if(body.size()>4096 || deserializeJson(doc,body,DeserializationOption::NestingLimit(3)) || !doc.is<JsonObject>()) return 400;
  const std::string action=doc["action"]|"";
  const auto now=millis();
  if(!uploadOwner.empty() && uint32_t(now-touched)>300000) { uploadOwner.clear(); validated=false; LittleFS.remove(upload); }
  if(action=="begin") {
    if(owner.empty()) return 403;
    if(!uploadOwner.empty() && owner!=uploadOwner) { message="Another browser is preparing a restore."; return 409; }
    if(scheduler::locked() || control::engine().mode==control::Mode::Playback) { message="Stop playback and disarm the schedule before preparing a restore."; return 409; }
    if(!LittleFS.begin(false)) { message="Configuration storage is unavailable."; return 503; }
    auto file=LittleFS.open(upload,"w"); if(!file) return 503; file.close();
    uploadOwner=owner; nextChunk=0; touched=now; validated=false; message="Ready to upload"; return 200;
  }
  if(owner.empty() || uploadOwner!=owner) { message="Restore session expired. Select the file again."; return 409; }
  touched=now;
  if(action=="cancel") { uploadOwner.clear(); validated=false; LittleFS.remove(upload); message="Restore cancelled"; return 200; }
  if(action=="chunk") {
    unsigned index=0;
    if(validated || !studio::integer(doc["index"],512,index) || index!=nextChunk || !doc["data"].is<const char*>()) return 400;
    auto data=doc["data"].as<JsonString>();
    if(data.size()==0 || data.size()>3072 || std::strlen(data.c_str())!=data.size()) return 400;
    auto file=LittleFS.open(upload,"a"); if(!file || file.size()+data.size()>maxBytes) { message="Backup exceeds the file size limit."; return 400; }
    const bool ok=file.write(reinterpret_cast<const uint8_t*>(data.c_str()),data.size())==data.size(); file.flush(); file.close();
    if(!ok) { uploadOwner.clear(); message="Upload storage failed. Select the file again."; return 503; }
    ++nextChunk; message="Chunk saved"; return 200;
  }
  if(action=="validate") {
    doc.clear();
    doc.shrinkToFit();
    auto snapshot=std::unique_ptr<Snapshot>(new(std::nothrow) Snapshot{});
    const char* stage="available memory";
    validated=snapshot && load(upload,*snapshot,&stage);
    if(!validated) {
      Serial.printf("Backup validation failed at %s. Free heap %lu, largest block %lu\n",stage,static_cast<unsigned long>(ESP.getFreeHeap()),static_cast<unsigned long>(ESP.getMaxAllocHeap()));
      message=std::string("Backup check failed at ")+stage+".";return 400;
    }
    message=summary(*snapshot); return 200;
  }
  if(action=="restore") {
    if(!validated || !doc["confirm"].is<bool>() || !doc["confirm"].as<bool>()) return 400;
    if(scheduler::locked() || control::engine().mode==control::Mode::Playback) { message="Stop playback and disarm the schedule before restoring."; return 409; }
    if(!flag("safety",true) || !flag("intent",true)) { message="Could not prepare restore. Current configuration is unchanged."; return 503; }
    // Keep the validated upload intact. Boot recovery promotes it to the journal
    // before applying anything; the NVS intent is the commit point.
    restoring=true; control::engine().setBlackout(true); control::update(millis(),true);
    message="Backup accepted. The controller is restarting. Reconnect using the restored network settings. Blackout is on; schedule is disarmed."; return 200;
  }
  return 400;
}
}
