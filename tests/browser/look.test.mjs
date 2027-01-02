// Popups in a light theme, a Google font together with a background, and the pages with the limits of one account.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { buildDemo, openBrowser, until, withDeck } from './deck.mjs';

const LIGHT = { background: '#fafafa', foreground: '#1c1c1e' };

describe('Popups and the limits of one account', { concurrency: 2 }, () => {
  let browser;
  before(async () => { await buildDemo('look', { theme: LIGHT, agents: { quotaPages: ['Claude', 'Codex', 'Nobody'] } }); browser = await openBrowser(); });
  after(() => browser.close());

  it('a popup is as light as its theme, and comes from the upper edge', () => withDeck(browser, { page: 'shortcuts' }, async (deck) => {
    const page = await deck.frame('shortcuts');
    await deck.mac('announceMeeting');
    await until(() => page.locator('#popup.open').count(), 'the popup');
    await deck.wait(700);
    const [back, ink, top] = await page.locator('#popup').evaluate((node) => [getComputedStyle(node).backgroundColor, getComputedStyle(node.querySelector('.title')).color, node.getBoundingClientRect().top]);
    const grey = (colour) => Number(colour.match(/\d+/)[0]);
    assert.ok(grey(back) - grey(ink) > 150, `${ink} on ${back}`);
    assert.ok(top >= 0 && top < 20, `${top} px from the edge`);
  }));

  it('a swipe up throws a popup away', () => withDeck(browser, { page: 'shortcuts' }, async (deck) => {
    const page = await deck.frame('shortcuts');
    await deck.mac('announceMeeting');
    await until(() => page.locator('#popup.open').count(), 'the popup');
    await deck.wait(700);
    const [x, y] = await deck.middle(page, '#popup');
    await deck.drag([x, y + 10], [x, y - 40]);
    await until(async () => !(await page.locator('#popup.show').count()), 'it goes');
  }));

  it('shows one account, and a tap on a tab the next', () => withDeck(browser, { page: 'quota-claude' }, async (deck) => {
    const page = await deck.frame('quota-claude');
    await until(() => page.locator('.account').count(), 'its rings');
    assert.equal(await page.locator('.account').count(), 1);
    assert.equal(await page.locator('.tab.on').innerText(), 'Claude');
    await deck.press(page, '.tab[data-id="codex"]');
    await until(async () => (await deck.shown()) === 'quota-codex', 'the page of Codex');
  }));

  it('the key for the next page goes through the limits too', () => withDeck(browser, { page: 'quota-claude' }, async (deck) => {
    await deck.mac('push', 'go', { to: 'next' });
    await until(async () => (await deck.shown()) === 'quota-codex', 'the next one');
  }));

  it('the song covers no tab, on a phone that lies or stands', async () => {
    for (const [width, height] of [[780, 360], [360, 780]]) await withDeck(browser, { page: 'quota-claude', width, height }, async (deck) => {
      const page = await deck.frame('quota-claude');
      await until(() => page.locator('#island.show').count(), 'the island');
      await deck.wait(700);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.tab')].map((tab) => { const box = tab.getBoundingClientRect(); return tab.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)); })), [true, true, true], `${width} x ${height}`);
    });
  });

  it('says so when PhoneBox knows nothing of an account', () => withDeck(browser, { page: 'quota-nobody' }, async (deck) => {
    const page = await deck.frame('quota-nobody');
    await until(() => page.locator('#nothing h1').isVisible(), 'the words');
    assert.equal(await page.locator('#nothing h1').innerText(), 'Nothing from Nobody yet');
    assert.ok(await page.locator('.tab[data-id="claude"]').isVisible(), 'and the way back is there');
  }));
});
