import LZString from 'lz-string';

export function encodeStudy(value: unknown): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify({version:1,study:value}));
}
export function decodeStudy(value: string): Record<string, unknown> {
  if(value.length>500000)throw new Error('Study link is too large');
  const decoded=JSON.parse(LZString.decompressFromEncodedURIComponent(value));
  if(decoded?.version!==1||!decoded.study||typeof decoded.study!=='object'||Array.isArray(decoded.study))throw new Error('Invalid study link');
  return decoded.study;
}
