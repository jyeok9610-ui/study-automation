import { expect, test } from '@playwright/test';

test('주식 서재에서 연구실을 열고 손실 시나리오를 바꾼다', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/#/library');
  const stock = page.locator('.subject-book').filter({
    has: page.getByRole('heading', { name: '주식', exact: true }),
  });
  await expect(stock).toContainText('1개의 자료');
  await stock.click();
  await expect(page.getByRole('heading', { name: '주식의 안쪽 서재' })).toBeVisible();
  await page.getByRole('link', { name: /시장 사이클 연구실/ }).click();
  await expect(page.getByRole('heading', { name: '흔들림을 견딜 기준' })).toBeVisible();
  await expect(page.locator('#scenario-live .number')).toHaveText('-15%');
  await page.getByLabel('BTC 비중 (%)').fill('4');
  await expect(page.locator('#scenario-live .number')).toHaveText('-12%');
  await page.getByRole('link', { name: '주식 서재', exact: true }).click();
  await expect(page).toHaveURL(/#\/subjects\/stocks$/);
  expect(errors).toEqual([]);
});

test('공식 형식 CSV를 넣어 브라우저 안에서 추세를 그린다', async ({ page }) => {
  await page.goto('/tools/market-cycle-lab.html');
  await expect(page.locator('#episode-bars a')).toHaveCount(11);
  await page.getByRole('link', { name: /닷컴 거품/ }).click();
  await expect(page.locator('#case-title')).toHaveText('2000 닷컴 거품');
  await page.locator('#csv-details summary').click();
  await page.locator('#n-csv').setInputFiles({
    name: 'NASDAQCOM.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('observation_date,NASDAQCOM\n2026-10-30,100\n2026-11-30,90\n'),
  });
  await page.locator('#b-csv').setInputFiles({
    name: 'CBBTCUSD.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('observation_date,CBBTCUSD\n2026-10-30,100\n2026-11-30,75\n'),
  });
  await expect(page.locator('#chart')).toBeVisible();
  await expect(page.locator('#n-chart')).toHaveText('-10%');
  await expect(page.locator('#b-chart')).toHaveText('-25%');
  await expect(page.locator('#chart-date')).toHaveText('2026-11');
});
