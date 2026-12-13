import { test, expect } from '@playwright/test';

test('활용형을 누르면 해당 형태의 읽기를 기본형과 구분한다', async ({ page }) => {
 const examples = [
  ['verbs-and-routines', 'lesson-06', '窓が開いていることに気づきました。', '開いて', 'あいて', '開く（あく）'],
  ['te-ta-tari', 'lesson-02', '本を開いて、名前を書きます。', '開いて', 'ひらいて', '開く（ひらく）'],
  ['te-ta-tari', 'lesson-01', '', '来て', 'きて', '来る（くる）'],
  ['verb-review-and-nai', 'lesson-01', '', '死なない', 'しなない', '死ぬ（しぬ）'],
  ['passive-and-causative', 'lesson-04', '', '話させられる', 'はなさせられる', '話す（はなす）'],
 ];
 for (const [book, chapter, sentence, word, kana, base] of examples) {
  await page.goto('/#/books/' + book + '/pages/' + chapter);
  const passage = sentence ? page.locator('.japanese').filter({ hasText: sentence }) : page.locator('.reading-paper');
  await passage.getByRole('button', { name: word + ' 단어 풀이', exact: true }).first().click();
  const popup = page.getByRole('dialog', { name: word, exact: true });
  await expect(popup.locator('.word-reading')).toHaveText(kana);
  await expect(popup.locator('.word-note').filter({ hasText: '기본형은' })).toContainText(base);
  await popup.getByRole('button', { name: '단어 설명 닫기' }).click();
 }
});

test('4권의 활용표와 17·20권 본문의 단어 읽기 종류를 펼쳐 본다',async({page})=>{
 await page.goto('/#/books/comparison-and-connectors/pages/lesson-03');
 const adjectiveTable=page.getByRole('region',{name:'い형용사 · 수업의 완성 활용표',exact:true});
 await expect(adjectiveTable.locator('tbody tr')).toHaveCount(11);
 await expect(page.getByRole('region',{name:'な형용사와 명사 · 수업의 완성 활용표',exact:true}).locator('tbody tr')).toHaveCount(13);
 await page.goto('/#/books/directions-and-conditions/pages/practice');
 await page.getByRole('button',{name:'交差点 단어 풀이',exact:true}).first().click();
 const crossing=page.getByRole('dialog',{name:'交差点',exact:true});
 await expect(crossing.locator('.word-reading')).toHaveText('こうさてん');
 await expect(crossing.locator('.word-kanji-reading')).toHaveText(['こう','さ','てん']);
 await expect(crossing).toContainText('읽기 종류 · 음독');
 await page.goto('/#/books/passive-and-causative/pages/lesson-05');
 await page.getByRole('button',{name:'日記 단어 풀이',exact:true}).first().click();
 const diary=page.getByRole('dialog',{name:'日記',exact:true});
 await expect(diary.locator('.word-reading')).toHaveText('にっき');
 await expect(diary.locator('.word-kanji-reading .reading-audio-group > span:first-child')).toHaveText(['にっ','き']);
 await expect(diary).toContainText('읽기 종류 · 음독');
});

test('5권의 동사 분류표에 읽기·뜻·활용이 있고 출근 단어를 통째로 확인한다',async({page})=>{
 await page.goto('/#/books/verbs-and-routines/pages/lesson-02');
 const group=page.getByRole('region',{name:'1그룹 · 끝소리 바꾸기 · 원자료 활용표'});
 await expect(group.locator('tbody tr')).toHaveCount(11);
 await expect(group.getByRole('row').filter({hasText:'かえる 돌아가다'})).toContainText('かえりませんでした');
 await expect(page.getByRole('region',{name:'2그룹 · る 빼기 · 원자료 활용표'}).locator('tbody tr')).toHaveCount(3);
 await expect(page.getByRole('region',{name:'3그룹 · 불규칙 · 원자료 활용표'}).locator('tbody tr')).toHaveCount(2);
 await page.goto('/#/books/verbs-and-routines/pages/lesson-04');
 const morning=page.getByRole('region',{name:'아침 · 일어나서 회사에 도착하기'});
 await morning.getByRole('button',{name:'地下鉄 단어 풀이',exact:true}).first().click();
 const popup=page.getByRole('dialog',{name:'地下鉄',exact:true});
 await expect(popup.locator('.word-reading')).toHaveText('ちかてつ');
 await expect(popup.locator('.word-kanji-reading')).toHaveText(['ち','か','てつ']);
 await expect(popup.locator('.word-kanji-meaning')).toHaveText(['땅 지','아래 하','쇠 철']);
 await expect(popup).toContainText('읽기 종류 · 음독');
});

test('한 글자 단어도 문장 속 읽기와 사전의 음독·훈독을 함께 보여준다',async({page})=>{
 await page.goto('/#/books/weather-and-invitations/pages/lesson-04');
 const character=page.getByRole('button',{name:'霧 단어 풀이',exact:true}).first();
 await character.click();
 const popup=page.getByRole('dialog',{name:'霧',exact:true});
 await expect(popup.locator('.word-meaning')).toHaveText('안개');
 await expect(popup.locator('.word-kanji-meaning')).toHaveText('안개 무');
 await expect(popup.locator('.word-reading')).toHaveText('きり');
 await popup.locator('.word-character-details summary').click();
 await expect(popup.locator('.word-character-line').filter({hasText:'음독'})).toContainText('む');
 await expect(popup.locator('.word-character-line').filter({hasText:'훈독'})).toContainText('きり');
 await page.keyboard.press('Escape');
 await expect(character).toBeFocused();
});

test('ます 앞부분은 표에 적힌 형태 그대로 읽고 기본형은 별도로 알려 준다',async({page})=>{
 await page.goto('/#/books/verbs-and-routines/pages/lesson-02');
 const table=page.locator('#lesson-02-01 table');
 for(const [word,kana,base] of [['話し','はなし','話す（はなす）'],['死に','しに','死ぬ（しぬ）']]){
  await expect(table).toContainText(word+'（'+kana+'）');
  await table.getByRole('button',{name:word+' 단어 풀이',exact:true}).click();
  const popup=page.getByRole('dialog',{name:word,exact:true});
  await expect(popup.locator('.word-reading')).toHaveText(kana);
  await expect(popup.locator('.word-note').filter({hasText:'기본형은'})).toContainText(base);
  await popup.getByRole('button',{name:'단어 설명 닫기'}).click();
 }
 await table.getByRole('button',{name:'話します 단어 풀이',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'話します',exact:true}).locator('.word-reading')).toHaveText('はなします');
});

test('오늘은 단어 전체를 읽고 今과 日의 사전 읽기를 따로 볼 수 있다',async({page})=>{
 await page.goto('/#/books/verbs-and-routines/pages/lesson-02');
 await page.getByRole('button',{name:'今日 단어 풀이',exact:true}).first().click();
 const today=page.getByRole('dialog',{name:'今日',exact:true});
 await expect(today.locator('.word-reading')).toHaveText('きょう');
 await expect(today.locator('.word-kanji-reading')).toHaveCount(0);
 const now=today.locator('dl > div').filter({has:page.locator('dt',{hasText:/^今$/})});
 const day=today.locator('dl > div').filter({has:page.locator('dt',{hasText:/^日$/})});
 await expect(now.locator('.word-character-readings')).toContainText('いま');
 await expect(day.locator('.word-character-readings')).toContainText('にち');
 await expect(day.locator('.word-character-readings')).toContainText('ひ');
 await expect(today).toContainText('읽기 종류 · 숙자훈');
 await today.getByRole('button',{name:'단어 설명 닫기'}).click();
 await page.goto('/#/books/comparison-and-connectors/pages/lesson-05');
 await page.getByRole('button',{name:'今朝 단어 풀이',exact:true}).first().click();
 await expect(page.getByRole('dialog',{name:'今朝',exact:true}).locator('.word-reading')).toHaveText('けさ');
});

test('보강 장에서 질문·답변과 모델 답안의 읽기·뜻을 따로 보여준다',async({page})=>{
 await page.goto('/#/books/comparison-and-connectors/pages/lesson-02');
 const example=page.locator('#lesson-02-applied-example');
 await expect(example.locator('.example-role')).toHaveText(['질문 :','답변 :']);
 const practice=page.locator('#lesson-02-applied-practice');
 const reading=practice.locator('.reading');
 await expect(reading).toBeHidden();
 await practice.getByText('해설과 검토 기준 보기').click();
 await expect(practice.locator('.japanese')).toHaveText('この三つのかばんの中で、どれがいちばん軽いですか。');
 await expect(reading).toHaveText('この みっつの かばんの なかで、どれが いちばん かるいですか。');
 await expect(practice.locator('.meaning')).toHaveText('이 가방 세 개 중 어느 것이 가장 가벼워요?');
});

test('단어 팝업은 단어 전체와 한자 풀이를 보여주며 답을 바꾸지 않는다',async({page})=>{
 await page.goto('/#/books/first-sentences/pages/nominal');await expect(page.locator('.page-header')).toBeVisible();
 const question=page.locator('.question').first();await question.locator('.question-options button').first().click();
 const word=page.locator('.reading-paper .word-link').filter({hasText:/^学生$/}).first();await word.click();
 const popup=page.getByRole('dialog',{name:'学生',exact:true});await expect(popup).toBeVisible();
 await expect(popup.locator('.word-reading')).toHaveText('がくせい');await expect(popup.locator('.word-meaning')).toHaveText('학생');
 await expect(popup.locator('dt')).toHaveText(['学','生']);await expect(popup.locator('.word-kanji-reading')).toHaveText(['がく','せい']);await expect(popup.locator('h2 rt')).toHaveText(['がく','せい']);await expect(popup.locator('.word-kanji-meaning')).toHaveText(['배울 학','날 생']);
 const bounds=await popup.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.y).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width);expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
 await page.mouse.click(page.viewportSize()!.width/2,2);await expect(popup).toBeHidden();
 await expect(question.locator('.question-options button[aria-pressed=true]')).toHaveCount(1);
 await word.click();await expect(popup).toBeVisible();await page.keyboard.press('Escape');await expect(popup).toBeHidden();await expect(word).toBeFocused();
 await word.click();await popup.getByRole('button',{name:'단어 설명 닫기'}).click();await expect(popup).toBeHidden();await expect(word).toBeFocused();
 expect(await page.locator('button button').count()).toBe(0);await expect(page).toHaveURL(/pages\/nominal$/);
});

test('표의 긴 단어와 사전에도 같은 풀이가 있고 페이지 이동 시 닫힌다',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/books/first-sentences/pages/demonstratives');
 const word=page.getByRole('button',{name:'携帯電話 단어 풀이',exact:true}).first();await word.click();
 const popup=page.getByRole('dialog',{name:'携帯電話',exact:true});await expect(popup).toBeVisible();
 await expect(popup.locator('.word-reading')).toHaveText('けいたいでんわ');await expect(popup.locator('dt')).toHaveText(['携','帯','電','話']);
 expect(await popup.evaluate(el=>parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(.01);
 await page.getByRole('button',{name:'메뉴 열기',exact:true}).click();await expect(popup).toBeHidden();
 await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('link',{name:'내 서재',exact:true}).click();await expect(page).toHaveURL(/#\/library$/);await expect(page.locator('.word-popover')).toHaveCount(0);
 await page.goto('/#/books/first-sentences/pages/nominal');await page.getByRole('button',{name:'사전',exact:true}).click();
 await page.locator('.dictionary-list > details').filter({has:page.locator('summary span',{hasText:/^学生$/})}).locator(':scope > summary').click();
 const entry=page.locator('.dictionary-list > details[open]').first();await expect(entry.locator('.word-kanji-meaning')).toHaveText(['배울 학','날 생']);
});
test('누락 단어와 숫자 날짜도 분명한 파란 단어로 표시한다',async({page})=>{
 for(const [pageId,word,reading] of [['nominal','会社員','かいしゃいん'],['hobbies','日本語','にほんご'],['dates','3日','みっか']]){
  await page.goto('/#/books/first-sentences/pages/'+pageId);
  const link=page.locator('.reading-paper .word-link').filter({hasText:new RegExp('^'+word+'$')}).first();await expect(link).toBeVisible();
  const style=await link.evaluate(el=>{const css=getComputedStyle(el);return {color:css.color,background:css.backgroundColor,decoration:css.textDecorationStyle};});
  expect(style.color).toBe('rgb(0, 99, 206)');expect(style.background).toBe('rgb(234, 243, 255)');expect(style.decoration).toBe('solid');
  await link.click();const popup=page.getByRole('dialog',{name:word,exact:true});await expect(popup.locator('.word-reading')).toHaveText(reading);await popup.getByRole('button',{name:'단어 설명 닫기'}).click();
 }
 await page.getByRole('button',{name:'사전',exact:true}).click();
 for(const [word,reading] of [['20分','にじゅっぷん'],['2000年','にせんねん']]){
  await page.getByLabel('단어·읽기·뜻 찾기').fill(word);
  const entry=page.locator('.dictionary-list > details').filter({has:page.locator('summary span',{hasText:new RegExp('^'+word+'$')})});await entry.locator(':scope > summary').click();await expect(entry.locator('.word-reading')).toHaveText(reading);
 }});
test('단어 안의 한자 읽기와 통째로 읽는 예외를 구분한다',async({page})=>{
 await page.goto('/#/books/first-sentences/pages/dates');
 await page.getByRole('button',{name:'誕生日 단어 풀이',exact:true}).first().click();
 const birthday=page.getByRole('dialog',{name:'誕生日',exact:true});await expect(birthday).toBeVisible();
 await expect(birthday.locator('h2 rt')).toHaveText(['たん','じょう','び']);await expect(birthday.locator('.word-kanji-reading')).toHaveText(['たん','じょう','び']);
 await birthday.getByRole('button',{name:'단어 설명 닫기'}).click();
 await page.getByRole('button',{name:'1日 단어 풀이',exact:true}).first().click();
 const day=page.getByRole('dialog',{name:'1日',exact:true});await expect(day).toBeVisible();
 await expect(day.locator('h2 rt')).toHaveText(['ついたち']);await expect(day.locator('.word-kanji-reading')).toHaveCount(0);await expect(day.locator('.word-reading-note')).toContainText('묶어 읽는');
});

test('체험의 자기소개와 수량 단어도 해당 문장의 읽기가 나온다', async ({page}) => {
 await page.goto('/#/books/first-sentences/pages/wa-ga');
 const lab=page.locator('.lab');
 const checkWord=async (word:string, kana:string) => {
  await lab.getByRole('button',{name:word+' 단어 풀이',exact:true}).first().click();
  const popup=page.getByRole('dialog',{name:word,exact:true});
  await expect(popup.locator('.word-reading')).toHaveText(kana);
  await expect(popup.locator('.word-kanji-meaning')).toHaveCount(word.match(/\p{Script=Han}/gu)!.length);
  await expect(popup).not.toContainText('풀이 준비 중');
  await popup.getByRole('button',{name:'단어 설명 닫기'}).click();
 };
 await checkWord('自己紹介','じこしょうかい');
 await lab.getByRole('button',{name:'학생인 사람 찾기'}).click();
 await checkWord('誰','だれ');
 await page.goto('/#/books/time-and-counters/pages/counters');
 await checkWord('学生','がくせい');
 await checkWord('1人','ひとり');
 await lab.getByRole('button',{name:'책',exact:true}).click();
 await checkWord('本','ほん');
 await checkWord('1冊','いっさつ');
 await lab.getByRole('button',{name:'긴 물건',exact:true}).click();
 await checkWord('1本','いっぽん');
});
