import { describe, expect, it } from 'vitest';
import { missingAsgardeoSettings } from './env';

describe('missingAsgardeoSettings', () => {
  it('names every empty sign in setting', () => {
    expect(missingAsgardeoSettings({ baseUrl: '', clientId: ' ' })).toEqual(['VITE_ASGARDEO_BASE_URL', 'VITE_ASGARDEO_CLIENT_ID']);
  });

  it('is empty when both are set', () => {
    expect(missingAsgardeoSettings({ baseUrl: 'https://api.asgardeo.io/t/org', clientId: 'abc' })).toEqual([]);
  });
});
