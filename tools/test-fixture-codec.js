'use strict';
const assert=require('node:assert/strict'),F=require('../data/fixture-codec.js');
let checks=0;
function ok(v){assert(v);checks++;}function rejects(fn){assert.throws(fn);checks++;}
const channel={name:'Light',function:'red',default:0,fade:true};
const profile={manufacturer:'Test',model:'Example',mode:'1CH',reviewed:false,channels:[channel]};
ok(F.normalize(profile).channels[0].fade);
for(const bad of [{...profile,channels:[]},{...profile,model:'x'.repeat(49)},{...profile,channels:[{...channel,function:'bogus'}]},{...profile,channels:[{...channel,default:256}]},{...profile,channels:[{...channel,function:'fog'}]},{...profile,channels:[{...channel,ranges:[{min:0,max:20,name:'A'},{min:20,max:255,name:'B'}]}]}])rejects(()=>F.normalize(bad));
ok(F.normalize({...profile,channels:[{...channel,function:'fog',fade:false}]}).channels[0].function==='fog');
rejects(()=>F.normalize({...profile,model:'bad\ud800'}));rejects(()=>F.normalize({...profile,model:'bad\nname'}));
class Element {
  constructor(localName,attrs={},text='',children=[]){this.localName=localName;this.attrs=attrs;this.text=text;this.children=children;}
  get textContent(){return this.text+this.children.map(c=>c.textContent).join('');}
  getAttribute(k){return this.attrs[k]??null;}hasAttribute(k){return k in this.attrs;}
  getElementsByTagNameNS(ns,name){return this.children.flatMap(c=>[...(c.localName===name?[c]:[]),...c.getElementsByTagNameNS(ns,name)]);}
}
const E=(...v)=>new Element(...v);
const red=E('Channel',{Name:'Red',Default:'8',Preset:'IntensityRed'},'',[E('Group',{Byte:'0'},'Intensity')]);
const fog=E('Channel',{Name:'Fog'},'',[E('Group',{Byte:'0'},'Effect'),E('Capability',{Min:'0',Max:'9'},'Off'),E('Capability',{Min:'10',Max:'255'},'Output')]);
const mode=E('Mode',{Name:'2CH'},'',[E('Channel',{Number:'1'},'Fog'),E('Channel',{Number:'0'},'Red')]);
const root=E('FixtureDefinition',{},'',[E('Manufacturer',{},'Test'),E('Model',{},'Example'),red,fog,mode]);
let converted=F.convertQxf(root,0);ok(converted.channels[0].name==='Red'&&converted.channels[0].default===8);ok(converted.channels[1].function==='generic'&&!converted.reviewed);ok(converted.channels[1].ranges[1].name==='Output');
red.children[0].attrs.Byte='1';rejects(()=>F.convertQxf(root,0));red.children[0].attrs.Byte='0';
red.attrs.Preset='IntensityRedFine';rejects(()=>F.convertQxf(root,0));red.attrs.Preset='IntensityRed';
mode.children[0].attrs.ActsOn='0';rejects(()=>F.convertQxf(root,0));delete mode.children[0].attrs.ActsOn;
fog.children.push(E('Capability',{Min:'100',Max:'110'},'Overlaps'));rejects(()=>F.convertQxf(root,0));fog.children.pop();
fog.children.push(E('Capability',{Min:'0',Max:'1'},'',[E('Alias',{Mode:'2CH',Channel:'Fog',With:'Red'})]));rejects(()=>F.convertQxf(root,0));fog.children.pop();
mode.children[0].attrs.Number='0';rejects(()=>F.convertQxf(root,0));mode.children[0].attrs.Number='1';
mode.children[0].text='Missing';rejects(()=>F.convertQxf(root,0));mode.children[0].text='Fog';
rejects(()=>F.convertQxf(root,2));
global.DOMParser=class {parseFromString(source){assert(!source.includes('<!DOCTYPE'));return{documentElement:root,getElementsByTagName:()=>[]};}};
ok(F.qxfDocument('<?xml version="1.0"?><!DOCTYPE FixtureDefinition><FixtureDefinition/>').modes.length===1);
rejects(()=>F.qxfDocument('<!DOCTYPE FixtureDefinition SYSTEM "https://example.invalid/test"><FixtureDefinition/>'));
rejects(()=>F.qxfDocument('<!DOCTYPE FixtureDefinition [<!ENTITY x "test">]><FixtureDefinition/>'));

const generic={manufacturer:'Test',model:'Motor and RGB',mode:'6CH',reviewed:true,channels:[
 {name:'Axis',function:'position',default:127,fade:false,position:{min:10,max:200,fine:2}},
 {name:'Axis fine',function:'generic',default:0,fade:false},
 ...['red','green','blue','white'].map(functionName=>({name:functionName,function:functionName,default:0,fade:true,group:'Ring'}))]};
let normalized=F.normalize(generic);ok(normalized.channels[0].position.fine===2);ok(F.colorGroups(normalized)[0].name==='Ring');ok(F.colorGroups(normalized)[0].channels.white===5);
for(const position of [{min:20,max:20},{min:0,max:255,fine:1},{min:0,max:255,fine:3},{min:0,max:255,fine:7}])rejects(()=>F.normalize({...generic,channels:generic.channels.map((c,i)=>i===0?{...c,position}:c)}));
rejects(()=>F.normalize({...generic,channels:[...generic.channels,{...generic.channels[2]}]}));
const repeated={...generic,channels:[...['red','green','blue','white','red','green','blue','white'].map(functionName=>({name:functionName,function:functionName,default:0,fade:true}))]};
let groups=F.colorGroups(F.normalize(repeated));ok(groups.length===2&&groups[1].channels.red===4&&groups[1].channels.white===7);
ok(F.position({name:'Motor',function:'position'}).max===255);ok(!F.position({name:'Laser',function:'control'}));
const pan=E('Channel',{Name:'Pan',Preset:'PositionPan'},'',[E('Group',{Byte:'0'},'Pan')]),panFine=E('Channel',{Name:'Pan fine',Preset:'PositionPanFine'},'',[E('Group',{Byte:'1'},'Pan')]);
const pairMode=E('Mode',{Name:'2CH'},'',[E('Channel',{Number:'0'},'Pan'),E('Channel',{Number:'1'},'Pan fine')]);
const pairRoot=E('FixtureDefinition',{},'',[E('Manufacturer',{},'Test'),E('Model',{},'Head'),pan,panFine,pairMode]);
converted=F.convertQxf(pairRoot,0);ok(converted.channels[0].position.fine===2&&converted.channels[1].function==='generic');ok(!converted.reviewed);
pairMode.children.push(E('Head',{},'',[E('Channel',{},'0'),E('Channel',{},'1')]));ok(F.convertQxf(pairRoot,0).channels[0].position.fine===2);
pairMode.children[0].text='Pan fine';rejects(()=>F.convertQxf(pairRoot,0));pairMode.children[0].text='Pan';
const wheel=E('Channel',{Name:'Color choices',Preset:'ColorWheel'},'',[E('Group',{Byte:'0'},'Colour'),E('Capability',{Min:'0',Max:'30'},'Red')]);
const wheelRoot=E('FixtureDefinition',{},'',[E('Manufacturer',{},'Test'),E('Model',{},'Wheel'),wheel,E('Mode',{Name:'1CH'},'',[E('Channel',{Number:'0'},'Color choices')])]);ok(F.convertQxf(wheelRoot,0).channels[0].function==='colorwheel');
wheel.attrs.Preset='';wheel.children.push(E('Colour',{},'Cyan'));wheel.children[0].text='Intensity';ok(F.convertQxf(wheelRoot,0).channels[0].function==='generic');
ok(F.normalize({...profile,channels:[{...channel,blackout:255}]}).channels[0].blackout===255);
ok(F.normalize({...profile,channels:[{...channel,blackout:'keep'}]}).channels[0].blackout==='keep');
for(const blackout of [-1,256,null,false,'wrong'])rejects(()=>F.normalize({...profile,channels:[{...channel,blackout}]}));
rejects(()=>F.normalize({...generic,channels:generic.channels.map((c,i)=>i===0?{...c,blackout:0}:c)}));
rejects(()=>F.normalize({...generic,channels:generic.channels.map((c,i)=>i===1?{...c,blackout:0}:c)}));
console.log(`PASS: ${checks} profile/QLC+ codec checks`);
