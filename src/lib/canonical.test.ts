import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalHref, canonicalPath } from './canonical.ts';

test('canonicalPath maps homepage index.html to /', () => {
  assert.equal(canonicalPath('/index.html'), '/');
});

test('canonicalPath keeps episode html urls', () => {
  assert.equal(canonicalPath('/2018/11/episode-1.html'), '/2018/11/episode-1.html');
  assert.equal(canonicalPath('/episodes.html'), '/episodes.html');
});

test('canonicalHref uses the configured site origin', () => {
  assert.equal(
    canonicalHref('/index.html', 'https://www.kedma.xyz'),
    'https://www.kedma.xyz/',
  );
  assert.equal(
    canonicalHref('/2018/11/episode-1.html', new URL('https://www.kedma.xyz')),
    'https://www.kedma.xyz/2018/11/episode-1.html',
  );
});
