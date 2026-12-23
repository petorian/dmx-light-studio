#include "portal.h"
#include "portal_protocol.h"
#include "config.h"
#include "network.h"
#include "web_api.h"
#include "websocket_protocol.h"
#include "generated_web.h"
#include "auth_session.h"
#include "admin_password.h"
#include "onboarding_policy.h"
#include "studio.h"
#include "control.h"
#include "scheduler.h"
#include "backup.h"
#include <Arduino.h>
#include <LittleFS.h>
#include <WiFi.h>
#include <lwip/sockets.h>
#include <lwip/tcp.h>
#include <fcntl.h>
#include <mbedtls/base64.h>
#include <esp_system.h>
#include <mbedtls/sha1.h>

namespace {
int listener = -1;
struct Client {
  int fd=-1;
  char input[portal::maxRequest+1]{};
  size_t used=0, sent=0;
  uint32_t opened=0, lastRx=0, lastPing=0, lastTx=0;
  bool ws=false, upgrading=false, closing=false, authWaiting=false, acceptsGzip=false;
  uint32_t authTicket=0;
  std::string response;File file;
  const unsigned char* asset=nullptr;
  size_t assetSize=0;
  std::string sessionToken, setCookie;
};
Client clients[4];
uint32_t rebootAt=0, lastSaved=0, lastPush=0;
std::string csrf;
authentication::Sessions sessions;
settings::Config current{};

void closeClient(Client& c) {
  if(c.ws)studio::disconnectEffects(c.fd);
  adminauth::cancelBasic(c.authTicket);c.authTicket=0;c.authWaiting=false;
  if (c.fd >= 0) close(c.fd);
  c.fd=-1; c.used=c.sent=0; std::string{}.swap(c.response); c.ws=c.upgrading=c.closing=false;
  std::memset(c.input,0,sizeof(c.input));
  if(c.file){c.file.close();LittleFS.remove("/backup-export.tmp");}
  c.asset=nullptr; c.assetSize=0;c.acceptsGzip=false;
  c.sessionToken.clear(); c.setCookie.clear();
}
void respond(Client& c,int code, const char* reason, const std::string& body, bool authenticate = false,const char* type="text/html; charset=utf-8",const unsigned char* asset=nullptr,size_t assetSize=0,size_t fileSize=0,bool gzip=false) {
  const size_t length=fileSize?fileSize:asset?assetSize:body.size();
  if (length>131072) { closeClient(c); return; }
  c.asset=asset; c.assetSize=fileSize?fileSize:asset?assetSize:0;
  c.response = "HTTP/1.1 " + std::to_string(code) + " " + reason + "\r\nContent-Type: "+type+"\r\n"
    "Connection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n"
    "Referrer-Policy: no-referrer\r\nContent-Security-Policy: default-src 'none'; script-src 'self'; img-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'\r\n";
  if (authenticate) c.response += "WWW-Authenticate: Basic realm=\"DMX setup\"\r\n";
  if(gzip)c.response+="Content-Encoding: gzip\r\nVary: Accept-Encoding\r\n";
  c.response+=c.setCookie;
  c.response += "Content-Length: " + std::to_string(length) + "\r\n\r\n";
  if (!asset) { c.response.reserve(c.response.size()+body.size());c.response+=body; }
  c.opened=c.lastTx=millis(); c.sent=0;
}
// Static text lives in mapped flash, just like screenshots. Never copy a page
// into both a temporary std::string and a growing response buffer.
void serveText(Client& c,const char* text,const char* type="text/html; charset=utf-8") {
  if(c.acceptsGzip)for(const auto& asset:webassets::compressed)if(asset.text==text){respond(c,200,"OK","",false,type,asset.bytes,asset.size,0,true);return;}
  respond(c,200,"OK","",false,type,reinterpret_cast<const unsigned char*>(text),std::strlen(text));
}

std::string ipText(const uint8_t* ip) {
  char text[16]; std::snprintf(text, sizeof(text), "%u.%u.%u.%u", ip[0],ip[1],ip[2],ip[3]); return text;
}
std::string recoveryPage() {
  return "<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Factory reset</title>"
    "<style>body{background:#121721;color:#edf2fa;font:16px/1.6 system-ui;max-width:680px;margin:32px auto;padding:0 20px}a{color:#9db6ff}li{margin:14px 0}.notice{border-left:3px solid #ff8fa3;padding:12px;background:#371e2b}</style>"
    "<h1>Forgot your admin password?</h1><p>A factory reset is available using the physical FRONT button (GPIO41). No password is required. This page only explains the procedure; it cannot start a reset.</p>"
    "<p class='notice'>Factory reset permanently removes Wi-Fi/admin credentials, fixtures, scenes, chases, channel names/groups and schedules. The firmware remains installed.</p>"
    "<ol><li>Disconnect USB power. Hold the FRONT button while reconnecting power. Do not use the hardware reset/download button.</li>"
    "<li>Keep the FRONT button held until the status LED turns purple, at least 10 seconds after startup.</li>"
    "<li>Release it. The LED blinks white. Within 10 seconds, press the FRONT button again and hold it for a full 2 seconds. Red indicates confirmation/reset.</li>"
    "<li>The controller clears the saved data and restarts into first setup. Connect to DMX-Light-Studio-… without a Wi-Fi password and open http://192.168.4.1.</li>"
    "<li>Choose your own password before continuing. After the controller restarts, reconnect to the same setup network using the password you just chose. Sign in as admin with that password and configure your Wi-Fi. No USB serial monitor is needed.</li></ol>"
    "<p>To cancel, release before the purple LED, or do not confirm during the white blinking stage. Normal startup then continues with your saved data.</p><p><a href='/'>Back to controls</a></p></html>";
}
std::string onboardingPage(const char* error="") {
  std::string p=webassets::onboarding;
  auto pos=p.find("SETUP_CSRF"); if (pos!=std::string::npos) p.replace(pos,std::strlen("SETUP_CSRF"),csrf);
  pos=p.find("<!--SETUP_ERROR-->");
  if (pos!=std::string::npos) p.replace(pos,std::strlen("<!--SETUP_ERROR-->"),*error?"<p role='alert' class='error'>"+portal::escape(error)+"</p>":"");
  return p;
}
std::string onboardingComplete() {
  return "<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Password saved</title>"
    "<style>body{background:#121721;color:#edf2fa;font:17px/1.6 system-ui;max-width:620px;margin:40px auto;padding:0 20px}a{color:#9db6ff}</style>"
    "<h1>Password saved</h1><p>The controller is restarting to secure its setup Wi-Fi.</p><ol><li>Reconnect to the same DMX-Light-Studio-… network using the password you just chose.</li><li>Open http://192.168.4.1.</li><li>Sign in as admin with your chosen password. You can then configure Wi-Fi or use the controls.</li></ol><p><a href='http://192.168.4.1/'>Continue after reconnecting</a></p></html>";
}
std::string page(const char* passwordError="",bool system=false) {
  std::string p=system?webassets::systemhtml:webassets::settingshtml;
  auto replace=[&](const char* marker,const std::string& value){size_t at=0;while((at=p.find(marker,at))!=std::string::npos){p.replace(at,std::strlen(marker),value);at+=value.size();}};
  replace("SETTINGS_CSRF",csrf);replace("SETTINGS_ERROR",*passwordError?"<p role='alert' class='error'>"+portal::escape(passwordError)+"</p>":"");
  DynamicJsonDocument doc(2048);doc["ssid"]=current.ssid;doc["passwordStored"]=bool(current.password[0]);doc["hostname"]=current.hostname;doc["universe"]=current.universe;doc["timeoutMs"]=current.timeoutMs;doc["loss"]=unsigned(current.loss);doc["staticIp"]=current.staticIp;
  doc["artnetSource"]=settings::ipNumber(current.allowedSource)?ipText(current.allowedSource):"";doc["ip"]=ipText(current.ip);doc["gateway"]=ipText(current.gateway);doc["mask"]=ipText(current.mask);doc["dns"]=ipText(current.dns);doc["mode"]=network::mode();doc["address"]=network::address();doc["hotspot"]=network::hotspotName();
  std::string values;serializeJson(doc,values);replace("SETTINGS_CONFIG",portal::escape(values));return p;
}

void handle(Client& c,const portal::Request& r) {
  c.acceptsGzip=r.acceptsGzip;
  const uint32_t now=millis();
  const auto access=onboarding::access(network::initialSetup(),adminauth::enrolled(),r.method,r.path);
  if (access==onboarding::Access::Recovery) { respond(c,200,"OK",recoveryPage()); return; }
  if (access==onboarding::Access::Form) { respond(c,200,"OK",onboardingPage()); return; }
  if (access==onboarding::Access::Complete) { respond(c,200,"OK",onboardingComplete()); return; }
  if (access==onboarding::Access::Locked) { respond(c,403,"Forbidden","Choose your admin password before continuing."); return; }
  if (access==onboarding::Access::Enroll) {
    portal::Form form;
    if (r.contentType.find("application/x-www-form-urlencoded")!=0 || !portal::form(c.input+r.bodyOffset,r.bodySize,form) || !form.get("csrf") || !portal::equal(form.get("csrf"),csrf)) { respond(c,403,"Forbidden",onboardingPage("Setup session expired. Refresh this page.")); return; }
    static uint32_t lastAttempt=0; const uint32_t attempt=millis();
    if (lastAttempt && uint32_t(attempt-lastAttempt)<2000) { respond(c,429,"Too Many Requests",onboardingPage("Wait two seconds before trying again.")); return; }
    lastAttempt=attempt;
    struct Store {
      bool enrolled() const { return adminauth::enrolled(); }
      bool saveAP(const std::string& p) const { return settings::saveSetupSecret(p.c_str(),p.size()); }
      bool saveAdmin(const std::string& p) const { return adminauth::change(p); }
    } store;
    const auto result=onboarding::enroll(store,form.get("newPassword")?form.get("newPassword"):"",form.get("confirmPassword")?form.get("confirmPassword"):"");
    if (result!=onboarding::Result::Created) {
      const auto* message=result==onboarding::Result::Mismatch?"The passwords do not match.":result==onboarding::Result::Invalid?"Use 8–63 characters: English letters, numbers, spaces or symbols.":"Could not finish password setup. Refresh and try again.";
      respond(c,result==onboarding::Result::StorageError?503:400,"Bad Request",onboardingPage(message)); return;
    }
    sessions=authentication::Sessions{};
    c.setCookie="Set-Cookie: dmx_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0\r\n";
    rebootAt=millis()+2000;
    respond(c,200,"OK",onboardingComplete()); return;
  }
  const auto token=authentication::cookieToken(r.cookies);
  const bool cookieAuthenticated=sessions.accepts(token,now);
  static uint32_t lastBasicFailure=0;
  bool basicAuthenticated=false;
  if (!cookieAuthenticated && !r.authorization.empty() && (c.authWaiting||!lastBasicFailure||uint32_t(now-lastBasicFailure)>=1000)) {
    if(c.authTicket){if(!adminauth::takeBasic(c.authTicket,basicAuthenticated))return;c.authTicket=0;}
    else {
      const auto started=adminauth::startBasic(r.authorization,c.authTicket);
      if(started!=adminauth::BasicStart::Invalid){c.authWaiting=true;return;}
    }
    c.authWaiting=false;
    if(!basicAuthenticated)lastBasicFailure=millis();
  }
  const bool navigation=r.method=="GET" && (r.path=="/" || r.path=="/settings" || r.path=="/onboarding" || r.path=="/backup" || r.path=="/fixtures");
  if (!cookieAuthenticated && !basicAuthenticated) {
    // Only top-level pages challenge: parallel API/assets/WS must never open extra login dialogs.
    respond(c,401,"Unauthorized","Sign in required. Refresh the main page. <a href='/recovery'>Forgot admin password?</a>",navigation); return;
  }
  if (cookieAuthenticated) c.sessionToken=token;
  else if (navigation || r.path=="/api/bootstrap" || r.upgrade) {
    char fresh[33]; uint8_t random[16]; esp_fill_random(random,sizeof(random));
    for (size_t i=0;i<16;++i) std::snprintf(fresh+2*i,3,"%02x",random[i]);
    sessions.issue(fresh,now); c.sessionToken=fresh;
    c.setCookie=authentication::cookieHeader(fresh);
  }
  if (backup::pending()) { respond(c,503,"Service Unavailable","Restore accepted. Wait for the controller to restart."); return; }
  if (r.method=="GET") {
    if(r.path=="/fixtures") { serveText(c,webassets::html); return; }
    if(r.path=="/api/ui/fixtures") { serveText(c,webassets::fixtureshtml); return; }
    if(r.path=="/fixtures.js") { serveText(c,webassets::fixturesjs,"application/javascript; charset=utf-8"); return; }
    if(r.path=="/fixture-codec.js") { serveText(c,webassets::fixturecodec,"application/javascript; charset=utf-8"); return; }
    if(r.path=="/fixtures.css") { serveText(c,webassets::fixturescss,"text/css; charset=utf-8"); return; }
    if (r.path=="/backup") { serveText(c,webassets::html); return; }
    if(r.path=="/api/ui/backup") { serveText(c,webassets::backuphtml); return; }
    if (r.path=="/backup.js") { serveText(c,webassets::backupjs,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/api/backup") {
      for(const auto& peer:clients)if(peer.file){respond(c,503,"Busy","A backup download is already active");return;}
      const char* path=backup::prepareExport();if(!path){respond(c,503,"Unavailable","Not enough memory to prepare backup; close extra tabs and retry");return;}
      c.file=LittleFS.open(path,"r");if(!c.file){respond(c,503,"Unavailable","Backup storage unavailable");return;}
      respond(c,200,"OK","",false,"application/json",nullptr,0,c.file.size());return;
    }
    if (r.path=="/onboarding") { respond(c,200,"OK","<h1>Setup already complete</h1><p>Change your admin password in <a href='/#setup/system'>System</a>.</p>"); return; }
    if (r.path=="/") { serveText(c,webassets::html); return; }
    if (r.path=="/settings") { serveText(c,webassets::html); return; }
    if(r.path=="/api/ui/system") { respond(c,200,"OK",page("",true)); return; }
    if(r.path=="/system.js") {serveText(c,webassets::systemjs,"application/javascript; charset=utf-8");return;}
    if(r.path=="/editor-actions.js") {serveText(c,webassets::editoractionsjs,"application/javascript; charset=utf-8");return;}
    if(r.path=="/interface.css") {serveText(c,webassets::interfacecss,"text/css; charset=utf-8");return;}
    if(r.path=="/api/ui/network") { respond(c,200,"OK",page()); return; }
    if(r.path=="/setup.js") {serveText(c,webassets::setupjs,"application/javascript; charset=utf-8");return;}
    if (r.path=="/help") { respond(c,410,"Gone","The manual is available as an offline PDF; Help is not hosted on this controller."); return; }
    if (r.path=="/style.css") { serveText(c,webassets::css,"text/css; charset=utf-8"); return; }
    if (r.path=="/app.js") { serveText(c,webassets::js,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/ux.js") { serveText(c,webassets::uxjs,"application/javascript; charset=utf-8"); return; }
    if(r.path=="/sequences.js"){serveText(c,webassets::sequencesjs,"application/javascript; charset=utf-8");return;}
    if(r.path=="/global-colors.js"){serveText(c,webassets::globalcolorsjs,"application/javascript; charset=utf-8");return;}
    if(r.path=="/task-ux.js"){serveText(c,webassets::taskuxjs,"application/javascript; charset=utf-8");return;}
    if (r.path=="/movement.js") { serveText(c,webassets::movementjs,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/movement.css") { serveText(c,webassets::movementcss,"text/css; charset=utf-8"); return; }
    if (r.path=="/show-files.js") { serveText(c,webassets::showfiles,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/scene-channels.js") { serveText(c,webassets::scenechannels,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/pads.js") { serveText(c,webassets::padsjs,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/pads.css") { serveText(c,webassets::padscss,"text/css; charset=utf-8"); return; }
    if (r.path=="/ux.css") { serveText(c,webassets::uxcss,"text/css; charset=utf-8"); return; }
    if (r.path=="/shell.js") { serveText(c,webassets::shelljs,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/shell.css") { serveText(c,webassets::shellcss,"text/css; charset=utf-8"); return; }
    if (r.path=="/api/bootstrap") { respond(c,200,"OK","{\"csrf\":"+webapi::quoted(csrf)+"}",false,"application/json"); return; }
    if (r.path=="/settings.js") {serveText(c,webassets::settingsjs,"application/javascript; charset=utf-8");return;}
    if (r.path=="/settings.css") {serveText(c,webassets::settingscss,"text/css; charset=utf-8");return;}
    if (r.path=="/navigation.css") {serveText(c,webassets::navigationcss,"text/css; charset=utf-8");return;}
    if (r.path=="/api/wifi/networks") {respond(c,200,"OK",network::scanResults(),false,"application/json");return;}
    if (r.path=="/api/state") { respond(c,200,"OK",webapi::state(),false,"application/json"); return; }
    if (r.path=="/api/layout") { respond(c,200,"OK",webapi::layout(),false,"application/json"); return; }
    if (r.path=="/studio.js") { serveText(c,webassets::studiojs,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/schedule.js") { serveText(c,webassets::schedulejs,"application/javascript; charset=utf-8"); return; }
    if (r.path=="/api/profiles") { respond(c,200,"OK",studio::profiles(webassets::profiles),false,"application/json"); return; }
    if (r.path=="/api/studio") {const auto body=studio::catalog();respond(c,body.empty()?503:200,body.empty()?"Service Unavailable":"OK",body.empty()?"{\"message\":\"Library temporarily unavailable; retry shortly\"}":body,false,"application/json");return;}
    if (r.path=="/api/color-presets") { respond(c,200,"OK",studio::exportPresets(),false,"application/json"); return; }
    if (r.path.find("/api/export/")==0) {
      const auto rest=r.path.substr(12); const auto slash=rest.find('/'); uint32_t index=0;
      const auto body=slash!=std::string::npos && settings::number(rest.substr(slash+1).c_str(),studio::sceneCount-1,index)?studio::exportItem(rest.substr(0,slash),index):std::string{};
      respond(c,body.empty()?404:200,body.empty()?"Not Found":"OK",body,false,"application/json"); return;
    }
    if (r.path.find("/ws")==0) {
      size_t count=0; for (const auto& peer:clients) if (peer.ws || peer.upgrading) ++count;
      if (count>=2) { respond(c,503,"Service Unavailable","Two live connections are already active"); return; }
      if (r.path!="/ws?csrf="+csrf || !websocket::sameOrigin(r.host,r.origin)) { respond(c,403,"Forbidden","Invalid origin or session"); return; }
      unsigned char key[32]{}; size_t decoded=0;
      if (!r.upgrade || !r.connectionUpgrade || r.wsVersion!="13" ||
          mbedtls_base64_decode(key,sizeof(key),&decoded,reinterpret_cast<const unsigned char*>(r.wsKey.data()),r.wsKey.size()) || decoded!=16) {
        respond(c,400,"Bad Request","Invalid WebSocket handshake"); return;
      }
      const auto source=r.wsKey+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
      unsigned char digest[20], encoded[32]{}; size_t length=0;
      mbedtls_sha1_ret(reinterpret_cast<const unsigned char*>(source.data()),source.size(),digest);
      mbedtls_base64_encode(encoded,sizeof(encoded),&length,digest,sizeof(digest));
      c.response="HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "+
        std::string(reinterpret_cast<char*>(encoded),length)+"\r\n"+c.setCookie+"\r\n";
      c.upgrading=true; c.opened=c.lastTx=millis(); c.used=c.sent=0; return;
    }
  }
  if (r.method=="POST" && (r.path=="/api/studio" || r.path=="/api/show" || r.path=="/api/schedule" || r.path=="/api/backup")) {
    if (r.contentType!="application/json" || !portal::equal(r.csrf,csrf)) { respond(c,403,"Forbidden","Invalid session"); return; }
    std::string message; const std::string body(c.input+r.bodyOffset,r.bodySize);
    const int result=r.path=="/api/backup"?backup::command(body,c.sessionToken,message):r.path=="/api/schedule"?scheduler::command(body,message):studio::command(body,message);
    if (backup::pending()) rebootAt=millis()+2000;
    control::update(millis(),true);
    if(result==200 && r.path=="/api/studio" && r.studioState){
      respond(c,200,"OK",webapi::state(true),false,"application/json");return;
    }
    respond(c,result,result==200?"OK":result==409?"Conflict":"Bad Request","{\"ok\":"+std::string(result==200?"true":"false")+",\"message\":"+webapi::quoted(result==200 && r.path!="/api/backup" && r.path!="/api/show"?"OK":message)+"}",false,"application/json"); return;
  }
  if (r.method != "POST" || (r.path != "/save" && r.path!="/api/control" && r.path!="/admin/password")) { respond(c,404, "Not Found", "Not found"); return; }
  portal::Form f{};
  if (!portal::form(c.input+r.bodyOffset, r.bodySize, f) || !f.get("csrf") || !portal::equal(f.get("csrf"), csrf)) {
    respond(c,403, "Forbidden", "Invalid request. Reopen Settings."); return;
  }
  if (r.path=="/admin/password") {
    static uint32_t lastAttempt=0;
    const uint32_t attemptTime=millis();
    if (lastAttempt && uint32_t(attemptTime-lastAttempt)<2000) { respond(c,429,"Too Many Requests",page("Wait two seconds before trying again.",true)); return; }
    lastAttempt=attemptTime;
    const char* previous=f.get("currentPassword"), *next=f.get("newPassword"), *confirm=f.get("confirmPassword");
    if (!previous || !next || !confirm || !adminauth::validPassword(next)) { respond(c,400,"Bad Request",page("Use a password of 8–64 characters without control characters.",true)); return; }
    if (!portal::equal(next,confirm)) { respond(c,400,"Bad Request",page("The new passwords do not match.",true)); return; }
    if (!adminauth::verify(previous)) { respond(c,403,"Forbidden",page("Current admin password is incorrect.",true)); return; }
    if (portal::equal(previous,next)) { respond(c,400,"Bad Request",page("Choose a password different from your current password.",true)); return; }
    if (!adminauth::change(next)) { respond(c,503,"Service Unavailable",page("Could not save the new password. Your existing password remains active.",true)); return; }
    sessions=authentication::Sessions{};
    char fresh[33]; uint8_t random[16]; esp_fill_random(random,sizeof(random));
    for (size_t i=0;i<16;++i) std::snprintf(fresh+2*i,3,"%02x",random[i]);
    csrf=fresh; c.sessionToken.clear();
    c.setCookie="Set-Cookie: dmx_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0\r\n";
    respond(c,200,"OK","<meta name='viewport' content='width=device-width,initial-scale=1'><h1>Admin password changed</h1><p>All browsers have been signed out. Sign in with admin and your new password. The setup Wi-Fi password has not changed.</p><p><a href='/'>Sign in again</a></p>"); return;
  }
  if (r.path=="/api/control") {
    std::string message; const int result=webapi::command(f,message);
    respond(c,result,result==200?"OK":result==409?"Conflict":"Bad Request","{\"ok\":"+std::string(result==200?"true":"false")+",\"message\":"+webapi::quoted(message)+"}",false,"application/json"); return;
  }
  if (rebootAt || (lastSaved && uint32_t(millis()-lastSaved) < 10000)) { respond(c,429, "Too Many Requests", "Please wait before saving again."); return; }
  settings::Config next{};
  if (!portal::configure(f, current, next)) { respond(c,400, "Bad Request", "Invalid settings. Check SSID, WPA2 password (8-63 characters), hostname, universe, timeout and IP fields. Do not use the setup subnet 192.168.4.0/24."); return; }
  if (!settings::save(next)) { respond(c,500, "Internal Server Error", "Save failed; existing settings remain active."); return; }
  lastSaved = millis(); rebootAt = millis() + 1500;
  respond(c,200, "OK", "<meta name='viewport' content='width=device-width,initial-scale=1'><h1>Saved</h1><p>The controller is restarting. Reconnect to your regular Wi-Fi. The IP address is shown over USB. If connection fails, the setup access point returns.</p>");
}
void process(Client& c,uint32_t now) {
  if (c.ws && !sessions.accepts(c.sessionToken,now)) { closeClient(c); return; }
  if (!c.ws && c.response.empty() && uint32_t(now-c.opened)>(c.authWaiting?12000u:3000u)) { closeClient(c); return; }
  if (!c.response.empty()) {
    // Large Help pages/screenshots need room for retransmissions on weak Wi-Fi.
    const uint32_t idleLimit=c.ws?3000:10000,totalLimit=c.ws?15000:45000;
    if (uint32_t(now-c.lastTx)>idleLimit || uint32_t(now-c.opened)>totalLimit) { closeClient(c); return; }
    // Screenshots stay in mapped flash; only their headers occupy response RAM.
    const bool header=c.sent<c.response.size();
    unsigned char buffer[1024];
    const size_t remaining=header?c.response.size()-c.sent:c.response.size()+c.assetSize-c.sent;
    const char* bytes=nullptr;size_t available=std::min(size_t(1024),remaining);
    if(header)bytes=c.response.data()+c.sent;
    else if(c.file){if(!c.file.seek(c.sent-c.response.size())){closeClient(c);return;}available=c.file.read(buffer,available);if(!available){closeClient(c);return;}bytes=reinterpret_cast<const char*>(buffer);}
    else bytes=reinterpret_cast<const char*>(c.asset)+c.sent-c.response.size();
    const int n=send(c.fd,bytes,available,MSG_DONTWAIT);
    if (n>0) { c.sent+=size_t(n); c.lastTx=now; }
    else if (n<0 && errno!=EWOULDBLOCK && errno!=EAGAIN) { closeClient(c); return; }
    if (c.sent==c.response.size()+c.assetSize) {
      if (c.upgrading) { c.ws=true; c.upgrading=false; c.lastRx=c.lastPing=now; }
      else if (!c.ws || c.closing) { closeClient(c); return; }
      c.response.clear(); c.sent=0;
    }
    return;
  }
  if (c.used==portal::maxRequest) { closeClient(c); return; }
  const int n=recv(c.fd,c.input+c.used,std::min(size_t(512),portal::maxRequest-c.used),MSG_DONTWAIT);
  if (n==0) { closeClient(c); return; }
  if (n<0 && errno!=EWOULDBLOCK && errno!=EAGAIN) { closeClient(c); return; }
  if (n>0) { c.used+=size_t(n); c.lastRx=now; c.input[c.used]=0; }
  if (c.ws) {
    if (uint32_t(now-c.lastRx)>45000) { closeClient(c); return; }
    if (c.used) {
      websocket::Frame frame;
      const auto state=websocket::parse(reinterpret_cast<uint8_t*>(c.input),c.used,frame);
      if (state==websocket::State::Invalid) { closeClient(c); return; }
      if (state==websocket::State::Complete) {
        const auto value=websocket::payload(reinterpret_cast<uint8_t*>(c.input),frame);
        if (frame.opcode==9) c.response=websocket::encode(10,value);
        else if (frame.opcode==8) { studio::disconnectEffects(c.fd);c.response=websocket::encode(8,{}); c.closing=true; }
        else if (frame.opcode==1) {
          const auto reply=studio::effectCommand(value,c.fd,now);
          if(!reply.empty())c.response=websocket::encode(1,reply);
        }
        else if (frame.opcode!=10) { closeClient(c); return; }
        c.used-=frame.consumed; std::memmove(c.input,c.input+frame.consumed,c.used); c.sent=0; c.opened=c.lastTx=now;
      }
    }
    if (c.response.empty() && uint32_t(now-c.lastPing)>=20000) {
      c.response=websocket::encode(9,"dmx"); c.opened=c.lastTx=now; c.lastPing=now;
    }
  } else if (n>0||c.authWaiting) {
    if(c.authWaiting&&((c.authTicket&&!adminauth::basicDone(c.authTicket))||(!c.authTicket&&!adminauth::basicAvailable())))return;
    portal::Request r; const auto state=portal::parse(c.input,c.used,r);
    if (state==portal::State::Invalid) respond(c,400,"Bad Request","Invalid or oversized HTTP request");
    else if (state==portal::State::Complete) handle(c,r);
  }
}
}

namespace portal {
bool begin(const char* secret, const settings::Config& config) {
  end(); current = config;
  sessions=authentication::Sessions{};
  if (!adminauth::begin(secret)) return false;
  char token[33]; uint8_t random[16]; esp_fill_random(random, sizeof(random));
  for (size_t i=0; i<16; ++i) std::snprintf(token+2*i, 3, "%02x", random[i]);
  csrf = token;
  return rebind();
}
bool rebind() {
  end();
  listener = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
  if (listener < 0) return false;
  int yes = 1; setsockopt(listener, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof(yes));
  sockaddr_in address{}; address.sin_family=AF_INET; address.sin_port=htons(80);
  address.sin_addr.s_addr=INADDR_ANY; // Keep authenticated settings available on STA and setup AP.
  if (bind(listener, reinterpret_cast<sockaddr*>(&address), sizeof(address)) < 0 || listen(listener, 4) < 0 ||
      fcntl(listener, F_SETFL, O_NONBLOCK) < 0) { end(); return false; }
  return true;
}
void disconnectClients() { for(auto& c:clients)closeClient(c); }
void end() { disconnectClients(); if (listener >= 0) close(listener); listener = -1; }
bool restartPending() { return rebootAt != 0; }
void update(uint32_t now) {
  now=millis(); // Network callers may hold a timestamp from before an HTTP action.
  sessions.expire(now);
  if (rebootAt && int32_t(now - rebootAt) >= 0) { ESP.restart(); return; }
  if (listener < 0) return;
  for (auto& c:clients) if (c.fd<0) {
    c.fd=accept(listener,nullptr,nullptr);
    if (c.fd>=0) { fcntl(c.fd,F_SETFL,O_NONBLOCK);const int one=1;setsockopt(c.fd,IPPROTO_TCP,TCP_NODELAY,&one,sizeof(one));c.opened=c.lastRx=now; }
    break;
  }
  for (auto& c:clients) if (c.fd>=0) process(c,millis());
  now=millis();
  if (uint32_t(now-lastPush)>=250) {
    bool any=false; for (const auto& c:clients) if (c.ws && c.response.empty()) any=true;
    if (any) {
      const auto frame=websocket::encode(1,webapi::state(true));
      for (auto& c:clients) if (c.ws && c.response.empty()) { c.response=frame; c.sent=0; c.opened=c.lastTx=now; }
    }
    lastPush=now;
  }
}
}
