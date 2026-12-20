import {describe,it,expect} from 'vitest';
import {encodeStudy,decodeStudy} from './study-url';
describe('study links',()=>{
  it('preserves geometry, edits, unicode evidence and incomplete inputs',()=>{
    const study={plot:[[100.63327027243223,13.751651589307048]],draw:true,program:{units:null,area:'invalid'},evidence:{note:'ย.5 — measured'},view:{pitch:0,satellite:true}};
    const url=new URL('https://example.com/?source=review');
    url.searchParams.set('study',encodeStudy(study));
    expect(decodeStudy(url.searchParams.get('study')!)).toEqual(study);
    expect(url.searchParams.get('source')).toBe('review');
  });
  it('rejects corrupt and unsupported links',()=>{
    expect(()=>decodeStudy('broken')).toThrow();
    expect(()=>decodeStudy('')).toThrow();
  });
});
