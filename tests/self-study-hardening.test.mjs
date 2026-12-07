import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('essay-app.html','utf8');
const css = fs.readFileSync('scripts/essay-suite-refresh.css','utf8');

test('public app has no embedded teacher password', () => {
  assert.equal(html.includes('NKCS1234'), false);
  assert.equal(html.includes('checkTeacherPw'), false);
});

test('teacher controls are hidden until Hub grants staff access', () => {
  assert.match(html, /id="btnTeacherToggle"[^>]*style="display:none;/);
  assert.match(html, /let hubStaffAccess\s*=\s*false/);
  assert.match(html, /function hasHubStaffAccess\(\)/);
  assert.match(html, /hubStaffAccess\s*=\s*data\.staffAccess\s*===\s*true/);
  assert.match(html, /event\.source\s*!==\s*window\.parent/);
  assert.match(html, /event\.origin\s*!==\s*window\.location\.origin/);
});

test('Essay app uses Cambridge suite branding', () => {
  assert.match(html, /class="studio-logo"><img src="https:\/\/tobypottas-sketch\.github\.io\/igcse-self-study-hub\/assets\/cambridge-assessment-english\.webp" alt="Cambridge English"/);
  assert.match(css, /CAMBRIDGE SUITE VISUAL REFRESH/);
  assert.match(css, /--teal:/);
  assert.match(css, /--plum:/);
});

test('student empty-task guidance does not invite Teacher Mode', () => {
  assert.equal(html.includes('Ask your teacher or switch to Teacher Mode to set the task.'), false);
  assert.match(html, /open a shared task link from your teacher/);
});
