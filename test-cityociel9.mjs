import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('cityociel9.html', 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const images = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1]);
assert.ok(images.reduce((size, path) => size + statSync(path).size, 0) < 5_000_000);
for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
  assert.ok(html.includes(`id="${id}"`), `Missing anchor: ${id}`);
}
assert.doesNotMatch(html, /수자인|리버파크|용현동 604|clairepark96|riverpark-demo|sujain\.css/i);
assert.match(html, /href="tel:1661-3027"/);
assert.match(html, /og:url" content="https:\/\/webissabi\.github\.io\/web\/cityociel9\.html"/);
assert.match(readFileSync('index.html', 'utf8'), /content="0; url=cityociel9\.html"/);
for (const [, path] of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)) {
  if (path.startsWith('https://')) continue;
  for (const skin of ['classic', 'modern', 'luxury']) {
    assert.ok(statSync(path.replace('${skin}', skin)).isFile());
  }
}

for (const [navigator, separator] of [
  [{ userAgent: 'iPhone', platform: 'iPhone', maxTouchPoints: 5 }, '&'],
  [{ userAgent: 'Android', platform: 'Linux', maxTouchPoints: 5 }, '?'],
  [{ userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 5 }, '&'],
]) {
  const fields = Object.fromEntries(['name', 'phone', 'date', 'time', 'agree'].map(key => [key, { value: '', checked: false }]));
  let input, submit;
  fields.phone.addEventListener = (_, callback) => { input = callback; };
  const form = { elements: { namedItem: name => fields[name] }, addEventListener: (_, callback) => { submit = callback; } };
  const error = { hidden: true };
  const quickSms = {};
  const location = { href: '' };
  vm.runInNewContext(script, { navigator, location, document: { getElementById: id => ({ leadForm: form, formErr: error, quickSms })[id] } });
  assert.ok(quickSms.href.startsWith(`sms:01084829050${separator}body=`));
  const send = () => submit({ preventDefault() {} });
  send();
  assert.equal(error.hidden, false);
  assert.equal(location.href, '');
  fields.name.value = '예약테스트';
  fields.phone.value = '01012345678';
  input();
  assert.equal(fields.phone.value, '010-1234-5678');
  fields.date.value = '2000-01-01';
  fields.time.value = '10:00 ~ 11:00';
  fields.agree.checked = true;
  send();
  assert.equal(location.href, '');
  fields.date.value = fields.date.min;
  fields.agree.checked = false;
  send();
  assert.equal(location.href, '');
  fields.agree.checked = true;
  send();
  assert.equal(error.hidden, true);
  assert.ok(location.href.startsWith(`sms:01084829050${separator}body=`));
  assert.match(decodeURIComponent(location.href), /시티오씨엘9 방문예약/);
  assert.match(decodeURIComponent(location.href), /성함: 예약테스트\n연락처: 010-1234-5678/);
}
console.log('통과 · 연락처·이미지 용량·앵커·필수값·과거 날짜·동의·iOS/Android/iPad 문자 링크');
