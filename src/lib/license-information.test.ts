import { describe, expect, it } from 'vitest';
import { LICENSE_GROUPS } from './license-information';
import tonePairs from '@/data/pinyin/tone-pairs.json';
import audio from '@/data/pinyin/audio.json';

const entries = LICENSE_GROUPS.flatMap(group => group.entries);
const licenseOf = (name: string) => entries.find(entry => entry.name.includes(name))?.license;
const useOf = (name: string) => entries.find(entry => entry.name.includes(name))?.use;

describe('license information', () => {
  it('lists the licence recorded with each audio source', () => {
    expect(licenseOf('cmn-caen-tan')).toBe(tonePairs.source.license);
    expect(licenseOf('audio-cmn syllable')).toBe(audio.source.license);
  });
  it('never assigns a licence to sources that publish none', () => {
    expect(licenseOf('Chipola')).toBe('No licence published by the authors');
    expect(licenseOf('Jun Da')).toBe('Research, teaching and learning only');
  });
  it('records Jun Da as the basis for component and radical estimates', () => {
    expect(useOf('Jun Da')).toContain('estimated component exposure and radical assignment ranks');
  });
  it('gives every entry a use line and a licence', () => {
    for (const entry of entries) { expect(entry.use.length).toBeGreaterThan(0); expect(entry.license.length).toBeGreaterThan(0); }
  });
  it('links only to main or licence pages, never to data files or downloads', () => {
    const links = LICENSE_GROUPS.flatMap(group => group.entries.flatMap(entry => [entry.url, entry.licenseUrl])).filter(Boolean);
    for (const link of links) expect(link).not.toMatch(/download|\/Public\/|\.(?:zip|json|tsv|csv|xlsx?)(?:$|\?)/i);
  });
});
