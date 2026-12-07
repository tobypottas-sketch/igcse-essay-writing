import { test, expect } from '@playwright/test';

test('Essay Writing boots standalone without browser errors', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:4173/essay-app.html', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toContainText('IGCSE 0511 Essay Writer Dashboard');
  await expect(page.locator('body')).toContainText('Essay Practice Tool');
  expect(pageErrors).toEqual([]);
});

test('quick practice has five six-question sets and preserves the draft', async ({page}) => {
  await page.goto('http://127.0.0.1:4173/essay-app.html');
  await expect(page.locator('.quick-category')).toHaveCount(5);
  await page.locator('[data-tab="draft"]').click();
  await page.locator('#draftIntro').fill('Keep this draft.');
  await page.locator('[data-tab="task"]').click();
  await page.locator('.quick-category').first().click();
  for(let i=0;i<6;i++){
    await expect(page.locator('.quick-option')).toHaveCount(4);
    await page.locator('.quick-option').first().click();
    await expect(page.locator('.quick-correct')).toHaveCount(1);
    await expect(page.locator('.quick-feedback')).not.toBeEmpty();
    await page.locator('#quickSession button').last().click();
  }
  await expect(page.locator('#quickSession')).toContainText('First-attempt score:');
  await page.locator('[data-tab="draft"]').click();
  await expect(page.locator('#draftIntro')).toHaveValue('Keep this draft.');
});
test('planning changes with question type and shows question while drafting', async ({page}) => {
  await page.goto('http://127.0.0.1:4173/essay-app.html');
  await page.evaluate(()=>{state.settings.essayQuestion='Should students use phones?';state.settings.argType='one-sided';applySettings();});
  await page.locator('[data-tab="plan"]').click();
  await expect(page.locator('#planQ5Label')).toContainText('another reason');
  await page.locator('[data-tab="draft"]').click();
  await expect(page.locator('#draftTaskReference')).toContainText('Should students use phones?');
  await page.evaluate(()=>{state.settings.argType='balanced';applySettings();});
  await page.locator('[data-tab="plan"]').click();
  await expect(page.locator('#planQ5Label')).toContainText('opposite point');
  await page.evaluate(()=>{state.studyMode='exam';updateModeUI();});
  await expect(page.locator('#quickPracticeHome')).toBeHidden();
});

test('annotated models are optional, within word range and hidden in exam mode', async ({page})=>{
  await page.goto('http://127.0.0.1:4173/essay-app.html');
  await expect(page.locator('#modelSection')).toBeHidden();
  await page.locator('#modelOpen').click();
  await expect(page.locator('.model-annotation')).toHaveCount(4);
  await expect(page.locator('#modelContent')).toContainText('129 words');
  await page.getByRole('button',{name:'One-sided essay',exact:true}).click();
  await expect(page.locator('#modelContent')).toContainText('127 words');
  await expect(page.locator('.model-paragraph')).toHaveCount(4);
  await page.locator('#modelAnnotations').click();
  await expect(page.locator('.model-annotation')).toHaveCount(0);
  await expect(page.locator('.model-paragraph')).toHaveCount(4);
  await page.locator('#btnExamMode').click();
  await expect(page.locator('#modelSection')).toBeHidden();
  await expect(page.locator('#quickPracticeHome')).toBeHidden();
});

test('academic palette, compact planning and mobile containment', async ({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.goto('http://127.0.0.1:4173/essay-app.html');
  const colours=await page.locator('.quick-category').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).borderTopColor));
  expect(new Set(colours).size).toBe(5);
  await page.locator('.quick-category').first().click();
  await expect(page.locator('#quickSession button').last()).toBeDisabled();
  await page.locator('[data-tab="plan"]').click();
  const stages=await page.locator('.essay-plan-stage-number').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundColor));
  expect(new Set(stages).size).toBe(4);
  expect(await page.locator('#planQ1').evaluate(n=>n.getBoundingClientRect().height)).toBeLessThan(100);
  await page.setViewportSize({width:390,height:844});
  for(const tab of ['task','plan','draft','review','preview','drafts']){
    await page.locator('[data-tab="'+tab+'"]').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  }
});
