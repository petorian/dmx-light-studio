#include "admin_password.h"
#include <Preferences.h>
#include <esp_system.h>
#include <mbedtls/base64.h>
#include <mbedtls/md.h>
#include <mbedtls/pkcs5.h>
#include <cstring>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>

namespace {
constexpr uint32_t magic=0x444d4101, rounds=20000;
struct Credential { uint32_t magic=0, iterations=0; uint8_t salt[16]{}, hash[32]{}; };
Credential current{}; bool ready=false;
portMUX_TYPE basicMux=portMUX_INITIALIZER_UNLOCKED;
TaskHandle_t basicTask=nullptr;
enum class JobState { Idle, Queued, Running, Done };
struct BasicJob {JobState state=JobState::Idle;uint32_t ticket=0,generation=0;Credential credential;char password[257]{};size_t length=0;bool valid=false,cancelled=false;};
BasicJob job;uint32_t nextTicket=0,credentialGeneration=0;

bool derive(const std::string& password,const Credential& credential,uint8_t* result) {
  mbedtls_md_context_t ctx; mbedtls_md_init(&ctx);
  const auto* md=mbedtls_md_info_from_type(MBEDTLS_MD_SHA256);
  const bool ok=md && mbedtls_md_setup(&ctx,md,1)==0 &&
    mbedtls_pkcs5_pbkdf2_hmac(&ctx,reinterpret_cast<const unsigned char*>(password.data()),password.size(),credential.salt,sizeof(credential.salt),credential.iterations,32,result)==0;
  mbedtls_md_free(&ctx); return ok;
}
void basicWorker(void*) {
  for(;;){
    ulTaskNotifyTake(pdTRUE,portMAX_DELAY);
    BasicJob local;
    portENTER_CRITICAL(&basicMux);
    const bool queued=job.state==JobState::Queued;
    if(queued){local=job;job.state=JobState::Running;}
    portEXIT_CRITICAL(&basicMux);
    if(!queued)continue;
    uint8_t candidate[32]{};
    const bool derived=derive(std::string(local.password,local.length),local.credential,candidate);
    unsigned difference=0;for(size_t i=0;i<32;++i)difference|=candidate[i]^local.credential.hash[i];
    std::memset(candidate,0,sizeof(candidate));std::memset(local.password,0,sizeof(local.password));
    portENTER_CRITICAL(&basicMux);
    if(job.ticket==local.ticket){
      std::memset(job.password,0,sizeof(job.password));
      if(job.cancelled)job.state=JobState::Idle;
      else {job.valid=derived&&!difference&&job.generation==credentialGeneration;job.state=JobState::Done;}
    }
    portEXIT_CRITICAL(&basicMux);
    // A burst of queued logins must still let the core-0 idle/watchdog task run.
    vTaskDelay(1);
  }
}
bool ensureBasicWorker(){
  // Wi-Fi uses higher-priority tasks on core 0; playback/DMX remain on core 1.
  return basicTask||xTaskCreatePinnedToCore(basicWorker,"auth-check",6144,nullptr,1,&basicTask,0)==pdPASS;
}
void setCurrent(const Credential& credential){
  portENTER_CRITICAL(&basicMux);current=credential;++credentialGeneration;portEXIT_CRITICAL(&basicMux);ready=true;
}
bool persist(const Credential& credential) {
  Preferences nvs; if (!nvs.begin("dmx-admin",false)) return false;
  const bool ok=nvs.putBytes("credential",&credential,sizeof(credential))==sizeof(credential);
  nvs.end(); return ok;
}
}
namespace adminauth {
bool change(const std::string& password) {
  if (!validPassword(password)||!ensureBasicWorker()) return false;
  Credential next{}; next.magic=magic; next.iterations=rounds;
  esp_fill_random(next.salt,sizeof(next.salt));
  if (!derive(password,next,next.hash) || !persist(next)) return false;
  setCurrent(next);return true;
}
bool enrolled() { return ready; }
bool begin(const char* legacyPassword) {
  ready=false; Preferences nvs;
  if (!nvs.begin("dmx-admin",false)) return false;
  const auto size=nvs.getBytesLength("credential");
  if (size==0) { nvs.end(); return legacyPassword?change(legacyPassword):true; }
  Credential loaded{};
  const bool ok=size==sizeof(loaded) && nvs.getBytes("credential",&loaded,sizeof(loaded))==sizeof(loaded) && loaded.magic==magic && loaded.iterations==rounds;
  nvs.end();
  // An existing damaged record must never fall back to the setup password.
  if (!ok) return false;
  setCurrent(loaded);return ensureBasicWorker();
}
bool verify(const std::string& password) {
  if (!ready || !validPassword(password)) return false;
  uint8_t candidate[32]{}; if (!derive(password,current,candidate)) return false;
  unsigned difference=0;
  for (size_t i=0;i<sizeof(candidate);++i) difference|=candidate[i]^current.hash[i];
  std::memset(candidate,0,sizeof(candidate)); return difference==0;
}
bool basic(const std::string& authorization) {
  if (authorization.size()>380 || authorization.compare(0,6,"Basic ")!=0) return false;
  unsigned char decoded[264]{}; size_t length=0;
  if (mbedtls_base64_decode(decoded,sizeof(decoded),&length,reinterpret_cast<const unsigned char*>(authorization.data()+6),authorization.size()-6)!=0 || length<6 || std::memcmp(decoded,"admin:",6)!=0) return false;
  const bool ok=verify(std::string(reinterpret_cast<char*>(decoded+6),length-6));
  std::memset(decoded,0,sizeof(decoded)); return ok;
}
bool basicAvailable(){portENTER_CRITICAL(&basicMux);const bool available=job.state==JobState::Idle;portEXIT_CRITICAL(&basicMux);return available;}
bool basicDone(uint32_t ticket){portENTER_CRITICAL(&basicMux);const bool done=job.ticket==ticket&&job.state==JobState::Done;portEXIT_CRITICAL(&basicMux);return done;}
BasicStart startBasic(const std::string& authorization,uint32_t& ticket){
  if(!ready||!basicTask||authorization.size()>380||authorization.compare(0,6,"Basic ")!=0)return BasicStart::Invalid;
  if(!basicAvailable())return BasicStart::Busy;
  unsigned char decoded[264]{};size_t length=0;
  if(mbedtls_base64_decode(decoded,sizeof(decoded),&length,reinterpret_cast<const unsigned char*>(authorization.data()+6),authorization.size()-6)!=0||length<6||std::memcmp(decoded,"admin:",6)!=0){std::memset(decoded,0,sizeof(decoded));return BasicStart::Invalid;}
  const std::string password(reinterpret_cast<char*>(decoded+6),length-6);std::memset(decoded,0,sizeof(decoded));
  if(!validPassword(password))return BasicStart::Invalid;
  portENTER_CRITICAL(&basicMux);
  if(job.state!=JobState::Idle){portEXIT_CRITICAL(&basicMux);return BasicStart::Busy;}
  job=BasicJob{};job.state=JobState::Queued;job.ticket=++nextTicket;if(!job.ticket)job.ticket=++nextTicket;
  job.generation=credentialGeneration;job.credential=current;job.length=password.size();std::memcpy(job.password,password.data(),password.size());ticket=job.ticket;
  portEXIT_CRITICAL(&basicMux);xTaskNotifyGive(basicTask);return BasicStart::Queued;
}
bool takeBasic(uint32_t ticket,bool& valid){
  portENTER_CRITICAL(&basicMux);
  if(job.ticket!=ticket||job.state!=JobState::Done){portEXIT_CRITICAL(&basicMux);return false;}
  valid=job.valid&&job.generation==credentialGeneration;job=BasicJob{};portEXIT_CRITICAL(&basicMux);return true;
}
void cancelBasic(uint32_t ticket){
  if(!ticket)return;
  portENTER_CRITICAL(&basicMux);
  if(job.ticket==ticket){if(job.state==JobState::Running)job.cancelled=true;else job=BasicJob{};}
  portEXIT_CRITICAL(&basicMux);
}

}
