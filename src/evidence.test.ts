import {describe,expect,it,vi} from 'vitest';
import {evidenceBinding,evidenceStatus,sanitizeEvidence,type EvidenceRecord} from './evidence';

const record:EvidenceRecord={kind:'authority-record',issuer:'Municipality',reference:'REF-1',date:'2025-01-01',url:'https://example.com/record',notes:'Supplied metadata only',binding:'{"roadWidth":8}'};

describe('evidence metadata',()=>{
  it('sanitizes bounded text and ignores malformed records and dangerous keys',()=>{
    const input=JSON.parse('{"__proto__":{},"constructor":{},"prototype":{}}');
    Object.assign(input,{
      road:{...record,issuer:'  Municipality  ',notes:'a'.repeat(5000),extra:'ignored'},
      badKind:{...record,kind:'verified'},badType:{...record,reference:42},empty:null,
      'bad key':record,longBinding:{...record,binding:'x'.repeat(100001)}
    });
    const result=sanitizeEvidence(input);
    expect(Object.keys(result)).toEqual(['road']);
    expect(result.road.issuer).toBe('Municipality');
    expect(result.road.notes).toHaveLength(4000);
    expect(result.road).not.toHaveProperty('extra');
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(sanitizeEvidence(null)).toEqual({});
    expect(sanitizeEvidence([record])).toEqual({});
  });

  it.each(['javascript:alert(1)','data:text/html,test','file:///tmp/record','//example.com','https://'])('blanks unsafe or invalid URL %s',url=>{
    expect(sanitizeEvidence({road:{...record,url}}).road.url).toBe('');
    expect(evidenceStatus({...record,url},record.binding)).toBe('incomplete');
  });

  it('distinguishes missing, assumptions, and supplied source metadata',()=>{
    expect(evidenceStatus(undefined,record.binding)).toBe('missing');
    expect(evidenceStatus({...record,kind:'user-assumed',issuer:'',binding:''},record.binding)).toBe('assumed');
    for(const kind of ['official-GIS-screening','professional-survey-design','authority-record'] as const)
      expect(evidenceStatus({...record,kind},record.binding)).toBe('source-recorded');
  });

  it.each(['issuer','reference','date','url','binding'] as const)('requires %s',field=>{
    expect(evidenceStatus({...record,[field]:''},record.binding)).toBe('incomplete');
  });

  it('requires a real, nonfuture calendar date',()=>{
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-19T12:00:00Z'));
      for(const date of ['2025-02-29','2024-02-30','2026-1-01','2026-12-20','nonsense'])
        expect(evidenceStatus({...record,date},record.binding)).toBe('incomplete');
      for(const date of ['2024-02-29','2026-12-19'])
        expect(evidenceStatus({...record,date},record.binding)).toBe('source-recorded');
    } finally { vi.useRealTimers(); }
  });

  it('invalidates otherwise complete metadata when the bound scenario changes',()=>{
    expect(evidenceStatus(record,'{"roadWidth":9}')).toBe('stale');
  });

  it('binds nested objects independently of insertion order while preserving arrays',()=>{
    expect(evidenceBinding({z:2,a:{y:1,x:[2,3]}})).toBe(evidenceBinding({a:{x:[2,3],y:1},z:2}));
    expect(evidenceBinding({a:[2,3]})).not.toBe(evidenceBinding({a:[3,2]}));
    expect(evidenceBinding(undefined)).toBe('null');
    const cycle:Record<string,unknown>={};
    cycle.self=cycle;
    expect(()=>evidenceBinding(cycle)).toThrow('circular');
  });
});
