import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('./engine.ts',import.meta.url),'utf8');
const chapter=source.slice(source.indexOf('/* CAPITOLO II — LA SOGLIA */'),source.indexOf('\n};\nasync function deliverFirstMessage'));
const nodes=new Set([...chapter.matchAll(/^([a-z][a-z0-9_]+):\{/gm)].map(m=>m[1]));
const refs=[...source.matchAll(/['"](t2_[a-z0-9_]+)['"]/g)].map(m=>m[1]);
assert.deepEqual([...new Set(refs.filter(x=>!nodes.has(x)))],[]);
assert.equal((chapter.match(/chapter2End:\{id:/g)||[]).length,5);
const fn=source.slice(source.indexOf('function thresholdEvidenceCount(){'),source.indexOf('const R=(label,next,mutate'));
const defaults=source.slice(source.indexOf('function defaultThresholdState(){'),source.indexOf('function thresholdState(){'));
const test=new Function('st', 'const thresholdState=()=>st, thresholdPressure=()=>st.thresholdPressure||0; const C=(label,next)=>({label,next}),R=(label,next)=>({label,next}),D=(label,death)=>({label,death});'+fn+';return thresholdFinalChoices()');
const base=new Function(defaults+';return defaultThresholdState()')();
const has=(st,id)=>test({...base,...st}).some(x=>x.next===id);
assert(has({},'t2_last_verification'));
assert(!has({directionClue:true,visualEvidence:true},'t2_end_closed'));
const proof={directionClue:true,visualEvidence:true,physicalEvidence:true,loopClue:true,anomalyClue:true,noneClue:true};
for(const id of ['closed','beyond','reverse','enter','none'])assert(has(proof,'t2_end_'+id));
assert(has({...proof,thresholdPressure:2},'t2_stabilize'));
assert(!has({...proof,thresholdPressure:2},'t2_end_beyond'));
assert(has({...proof,thresholdPressure:0,stabilized:true},'t2_end_beyond'));
const wave=source.slice(source.indexOf('function thresholdKnocks(count){'),source.indexOf('function thresholdListen(count)'));
const make=new Function(wave+';return thresholdKnocks')();
for(const count of [3,4]){
 const bytes=Buffer.from(make(count).split(',')[1],'base64');
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.readUInt32LE(24),16000);
 let active=0,previous=false;
 for(let i=44;i<bytes.length;i+=320){let peak=0;for(let k=i;k<Math.min(i+320,bytes.length);k+=2)peak=Math.max(peak,Math.abs(bytes.readInt16LE(k)));const current=peak>180;if(current&&!previous)active++;previous=current}
 assert.equal(active,count);
}
console.log('OK: graph, 5 endings, last verification, pressure gating, 3/4 audible knocks');
