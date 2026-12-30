import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, LineBuffer, Telemetry, encodeCSV, simulate } from '../core.mjs';
test('numeric JSON, serial plotter labels, and scalar',()=>{
 assert.deepEqual(parseLine('{"ms":10,"temp":23.5,"ok":true}'),{temp:23.5});
 assert.deepEqual(parseLine('voltage:3.3,current:0.25'),{voltage:3.3,current:0.25});
 assert.deepEqual(parseLine('1.2'),{value:1.2});
});
test('reject malformed, non-finite, unsafe keys and nested values',()=>{
 for(const s of ['oops','NaN','{"a":"1"}','{"__proto__":2}','{"x":1e400}','{}','{bad']) assert.equal(parseLine(s),null);
 assert.deepEqual(parseLine('{"a":1,"nested":{"x":2}}'),{a:1});
});
test('serial chunks and oversize frame',()=>{
 const b=new LineBuffer(12); assert.deepEqual(b.push('abc'),[]);
 assert.deepEqual(b.push('\r\ndef\n'),['abc','def']);
 assert.deepEqual(b.push('0123456789abcdef\nOK\n'),['OK']);assert.equal(b.dropped,1);
});
test('bounded history and accurate channel statistics',()=>{
 const t=new Telemetry(2); t.add({v:1},10);t.add({v:3},20);t.add({v:5},30);
 assert.equal(t.rows.length,2); assert.deepEqual(t.stats('v'),{count:2,min:3,max:5,mean:4,latest:5});
});
test('CSV exports missing values without inventing measurements',()=>{
 const t=new Telemetry(4);t.add({x:1},10);t.add({y:2},20);
 assert.equal(encodeCSV(t.rows),'time_ms,x,y\n10,1,\n20,,2\n');
});
test('simulation is deterministic and finite',()=>{
 assert.deepEqual(simulate(20),simulate(20));assert.ok(Object.values(simulate(20)).every(Number.isFinite));
});
test('cap distinct channels across an entire capture',()=>{
 const t=new Telemetry(600,4);t.add({a:1,b:2,c:3,d:4,e:5},0);t.add({f:6,b:9},1);
 assert.deepEqual(t.channels(),['a','b','c','d']);assert.equal(t.stats('b').latest,9);
});
test('import exported CSV preserves timestamps, blanks and numeric values',async()=>{
 const {parseCapture}=await import('../core.mjs');
 assert.deepEqual(parseCapture('time_ms,x,y\n10,1,\n20,,2\n',10,()=>999).rows,[{time_ms:10,values:{x:1}},{time_ms:20,values:{y:2}}]);
});
test('capture parser skips malformed frames and caps retained rows',async()=>{
 const {parseCapture}=await import('../core.mjs');
 const r=parseCapture('x:1\nbad\nx:2\nx:3\n',2,()=>15);
 assert.equal(r.accepted,3);assert.equal(r.rejected,1);
 assert.deepEqual(r.rows.map(x=>x.values.x),[2,3]);
});
