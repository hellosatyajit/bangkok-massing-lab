export interface EvidenceRecord {
  kind:'user-assumed'|'official-GIS-screening'|'professional-survey-design'|'authority-record';
  issuer:string;
  reference:string;
  date:string;
  url:string;
  notes:string;
  binding:string;
}

export type EvidenceStore=Record<string,EvidenceRecord>;
const kinds=new Set<EvidenceRecord['kind']>(['user-assumed','official-GIS-screening','professional-survey-design','authority-record']);
const limits={issuer:300,reference:500,date:10,url:2048,notes:4000,binding:100000} as const;
const unsafeKeys=new Set(['__proto__','prototype','constructor']);

function httpUrl(value:string):boolean {
  if(!/^https?:\/\//i.test(value)) return false;
  try {
    const url=new URL(value);
    return (url.protocol==='http:'||url.protocol==='https:')&&!!url.hostname;
  } catch { return false; }
}

/** Retains only bounded, recognized metadata. Invalid URLs become blank. */
export function sanitizeEvidence(raw:unknown):EvidenceStore {
  const result:EvidenceStore={};
  if(!raw||typeof raw!=='object'||Array.isArray(raw)) return result;
  for(const [key,value] of Object.entries(raw)) {
    if(!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(key)||unsafeKeys.has(key)) continue;
    if(!value||typeof value!=='object'||Array.isArray(value)) continue;
    const candidate=value as Record<string,unknown>;
    if(typeof candidate.kind!=='string'||!kinds.has(candidate.kind as EvidenceRecord['kind'])) continue;
    const record={kind:candidate.kind} as EvidenceRecord;
    let malformed=false;
    for(const field of Object.keys(limits) as (keyof typeof limits)[]) {
      const entry=candidate[field];
      if(entry!==undefined&&typeof entry!=='string') { malformed=true; break; }
      const text=typeof entry==='string'?entry.trim():'';
      // Reject overlong bindings/dates rather than creating a different valid identity/date.
      if((field==='binding'||field==='date')&&text.length>limits[field]) { malformed=true; break; }
      record[field]=text.slice(0,limits[field]);
    }
    if(malformed) continue;
    if(record.url&&!httpUrl(record.url)) record.url='';
    result[key]=record;
  }
  return result;
}

function currentDate(value:string):boolean {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date=new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value&&value<=new Date().toISOString().slice(0,10);
}

/** `source-recorded` means metadata was supplied, never authentication or legal approval. */
export function evidenceStatus(record:EvidenceRecord|undefined,binding:string):'missing'|'assumed'|'incomplete'|'stale'|'source-recorded' {
  if(!record) return 'missing';
  if(record.kind==='user-assumed') return 'assumed';
  if(!kinds.has(record.kind)||!record.issuer.trim()||!record.reference.trim()||!currentDate(record.date)||!httpUrl(record.url)||!record.binding) return 'incomplete';
  if(record.binding!==binding) return 'stale';
  return 'source-recorded';
}

/** Stable JSON for JSON-compatible scenario values; circular values are rejected. */
export function evidenceBinding(value:unknown):string {
  const ancestors=new Set<object>();
  function stable(entry:unknown):unknown {
    if(!entry||typeof entry!=='object') return entry;
    if(ancestors.has(entry)) throw new TypeError('Evidence bindings cannot contain circular values');
    ancestors.add(entry);
    let result:unknown;
    if(entry instanceof Date) result=entry.toJSON();
    else if(Array.isArray(entry)) result=entry.map(stable);
    else {
      const object:Record<string,unknown>=Object.create(null);
      for(const key of Object.keys(entry).sort()) object[key]=stable((entry as Record<string,unknown>)[key]);
      result=object;
    }
    ancestors.delete(entry);
    return result;
  }
  return JSON.stringify(stable(value))??'null';
}
