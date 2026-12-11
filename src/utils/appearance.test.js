import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildThemeOptions,
  getThemeLeadText,
  isValidThemeMode,
} from './appearance.js';

describe('appearance helpers (ID=86)', () => {
  it('validates supported theme modes', () => {
    assert.equal(isValidThemeMode('light'), true);
    assert.equal(isValidThemeMode('dark'), true);
    assert.equal(isValidThemeMode('system'), true);
    assert.equal(isValidThemeMode('sepia'), false);
  });

  it('builds theme radio options and marks active choice', () => {
    const darkOptions = buildThemeOptions('dark');
    assert.equal(darkOptions.length, 3);
    assert.deepEqual(
      darkOptions.map((o) => o.value),
      ['light', 'dark', 'system'],
    );
    assert.equal(darkOptions[0].description, 'Чистый фон и яркие детали');
    assert.equal(darkOptions[1].description, 'Выбрана сейчас');
    assert.equal(darkOptions[2].description, 'Автоматически по системной теме');

    const systemOptions = buildThemeOptions('system');
    assert.equal(systemOptions[2].description, 'Выбрана сейчас');
    assert.equal(
      getThemeLeadText('dark'),
      'Тёмная тема бережёт глаза вечером.',
    );
  });
});
