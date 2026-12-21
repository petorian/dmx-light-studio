#include "realtime.h"
#include "dmx.h"
#include <Arduino.h>
#include <esp_timer.h>
namespace {
QueueHandle_t mailbox=nullptr;SemaphoreHandle_t retired=nullptr;
struct Message { render::Plan plan;bool freeze=false;uint32_t sequence=0; };
Message message,producer;
dmx::Frame latest{},previousSource{};portMUX_TYPE lock=portMUX_INITIALIZER_UNLOCKED;
realtime::Stats counters;uint32_t generation=0;
void task(void*) {
  TickType_t wake=xTaskGetTickCount();uint64_t last=0;
  studio::TriggerOutput triggerOutput;
  for(;;){const auto start=uint64_t(esp_timer_get_time());
    // Queue storage is fixed. No JSON, flash, sockets, or heap allocation here.
    if(xQueueReceive(mailbox,&message,0)==pdTRUE){
      if(message.freeze){message.plan.count=0;message.plan.sequenceLibrary=nullptr;message.plan.blackout=false;message.plan.automatic=false;message.plan.deadline=0;message.plan.base=latest;message.plan.fogPulses={};message.plan.triggerPulse={};xSemaphoreGive(retired);}

    }
    const auto now=millis();const auto source=render::calculate(message.plan,now,false);
    auto frame=source;if(message.plan.blackout)message.plan.blackoutPolicy.apply(frame);
    const auto frames=message.plan.triggerPulse.selector?dmx::stats().frames:0;
    render::applyEffects(message.plan,frame,now,&triggerOutput,frames);dmx::publish(frame);
    const uint32_t work=uint32_t(uint64_t(esp_timer_get_time())-start),gap=last?uint32_t(start-last):0;last=start;
    portENTER_CRITICAL(&lock);latest=frame;if(source!=previousSource)++counters.changes;previousSource=source;counters.sequence=message.sequence;++counters.ticks;counters.maxGapUs=std::max(counters.maxGapUs,gap);counters.maxWorkUs=std::max(counters.maxWorkUs,work);if(gap>render::periodMs*1500)++counters.late;portEXIT_CRITICAL(&lock);
    vTaskDelayUntil(&wake,pdMS_TO_TICKS(render::periodMs));
  }
}
}
namespace realtime {
bool begin(){if(mailbox)return counters.ready;mailbox=xQueueCreate(1,sizeof(Message));retired=xSemaphoreCreateBinary();if(!mailbox||!retired)return false;
  counters.ready=xTaskCreatePinnedToCore(task,"light-engine",6144,nullptr,3,nullptr,1)==pdPASS;return counters.ready;
}
void submit(const render::Plan& plan){if(!counters.ready)return; // Caller is the single application task.
  // Use a separate producer buffer; the consumer never shares mutable state.
  producer.plan=plan;producer.freeze=false;producer.sequence=++generation;xQueueOverwrite(mailbox,&producer);
}
bool retire(){if(!counters.ready)return true;producer.freeze=true;producer.sequence=++generation;while(xSemaphoreTake(retired,0)==pdTRUE){}xQueueOverwrite(mailbox,&producer);return xSemaphoreTake(retired,pdMS_TO_TICKS(250))==pdTRUE;}
void output(dmx::Frame& frame){portENTER_CRITICAL(&lock);frame=latest;portEXIT_CRITICAL(&lock);}
Stats stats(){portENTER_CRITICAL(&lock);auto out=counters;portEXIT_CRITICAL(&lock);return out;}
}
