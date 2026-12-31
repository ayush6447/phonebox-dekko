// The font that comes with Dekko is in each page once, and the pages inside it take it from there.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { buildDemo, openBrowser, until, withDeck } from './deck.mjs';

describe('The font that comes with Dekko', () => {
  let browser;
  before(async () => { await buildDemo('font', { font: 'Dekko' }); browser = await openBrowser(); });
  after(() => browser.close());

  for (const name of ['shortcuts', 'controls', 'standby']) {
    it('is on ' + name, () => withDeck(browser, { page: 'shortcuts' }, async (deck) => {
      const frame = await deck.frame(name);
      await until(() => frame.evaluate(() => document.fonts.load('600 20px Anek', 'Aa1').then((found) => found.length === 1 && found[0].status === 'loaded')), 'the font');
      assert.match(await frame.evaluate(() => getComputedStyle(document.body).fontFamily), /^Anek/);
    }));
  }
});
