const validName = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
const reserved = new Set(['ms','time_ms','__proto__','constructor','prototype']);
const numeric = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
export function parseLine(line) {
 const s = String(line).trim();
 let pairs;
 if(s.startsWith('{')){
  try { const v=JSON.parse(s);if(!v||Array.isArray(v)||typeof v!=='object')return null;pairs=Object.entries(v); }catch{return null;}
 }else if(numeric.test(s)){pairs=[['value',Number(s)]];}
 else {
  const fields=s.split(/[\s,]+/).filter(Boolean);
  if(!fields.length||fields.some(x=>!x.includes(':')))return null;
  pairs=fields.map(x=>{const i=x.indexOf(':');const v=x.slice(i+1);return [x.slice(0,i),numeric.test(v)?Number(v):NaN];});
 }
 const out=Object.fromEntries(pairs.filter(([k,v])=>validName.test(k)&&!reserved.has(k)&&typeof v==='number'&&Number.isFinite(v)).slice(0,16));
 return Object.keys(out).length?out:null;
}
export class LineBuffer {
 constructor(max=16384){this.max=max;this.pending='';this.discard=false;this.dropped=0;}
 push(chunk){const lines=[];for(const c of String(chunk)){
  if(c==='\n'){if(!this.discard){const s=this.pending.replace(/\r$/,'');if(s)lines.push(s);}this.pending='';this.discard=false;continue;}
  if(this.discard)continue;
  if(this.pending.length>=this.max){this.pending='';this.discard=true;this.dropped++;continue;}
  this.pending+=c;
 }return lines;}
}
export class Telemetry {
 constructor(limit=600,maxChannels=24){if(!Number.isInteger(limit)||limit<1||!Number.isInteger(maxChannels)||maxChannels<1)throw new RangeError('Positive row and channel limits required');this.limit=limit;this.maxChannels=maxChannels;this.rows=[];this.known=new Set();}
 add(values,time=Date.now()){if(!values||!Number.isFinite(time))return false;const entries=[];for(const [k,v] of Object.entries(values)){if(!validName.test(k)||reserved.has(k)||!Number.isFinite(v))continue;if(!this.known.has(k)){if(this.known.size>=this.maxChannels)continue;this.known.add(k);}entries.push([k,v]);}if(!entries.length)return false;this.rows.push({time_ms:time,values:Object.fromEntries(entries)});if(this.rows.length>this.limit)this.rows.shift();return true;}
 clear(){this.rows=[];this.known.clear();}
 channels(){return [...new Set(this.rows.flatMap(r=>Object.keys(r.values)))].sort();}
 stats(key){const a=this.rows.map(r=>r.values[key]).filter(Number.isFinite);if(!a.length)return null;return {count:a.length,min:Math.min(...a),max:Math.max(...a),mean:a.reduce((x,y)=>x+y,0)/a.length,latest:a.at(-1)};}
}
export function encodeCSV(rows){const keys=[...new Set(rows.flatMap(r=>Object.keys(r.values)))].sort();return ['time_ms'+(keys.length?','+keys.join(','):''),...rows.map(r=>[r.time_ms,...keys.map(k=>r.values[k]??'')].join(','))].join('\n')+'\n';}
export function simulate(t){return {temperature:Number((24+1.5*Math.sin(t/13)).toFixed(2)),voltage:Number((3.3+.09*Math.sin(t/5)).toFixed(3)),signal:Number((50+18*Math.sin(t/9)+6*Math.cos(t/2)).toFixed(2))};}

export function parseCapture(text,limit=600,now=Date.now){
 const t=new Telemetry(limit), lines=String(text).replace(/^\uFEFF/,'').split(/\r?\n/);
 const csv=lines[0]?.startsWith('time_ms,'); const names=csv?lines.shift().split(',').slice(1):null;
 let accepted=0,rejected=0;
 for(const raw of lines){if(!raw.trim())continue;let fields,time;
  if(csv){const cells=raw.split(',');const stamp=cells.shift();if(!numeric.test(stamp)||!Number.isFinite(Number(stamp))||cells.length!==names.length){rejected++;continue;}
   time=Number(stamp);fields=Object.fromEntries(names.map((k,i)=>[k,numeric.test(cells[i])?Number(cells[i]):null]));
  }else{time=now();fields=raw.length<=16384?parseLine(raw):null;}
  if(fields&&t.add(fields,time))accepted++;else rejected++;
 }
 return {rows:t.rows,accepted,rejected};
}
