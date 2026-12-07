import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { insertMention, matchNames, mentionQuery, mentionsIn, parseMentions } from '@klaveriuzent/essential-ui-core/CommentThread/mentions.js';

const names = ['Rina Wati', 'Rina', 'Budi Santoso', 'Andi Pratama'];

describe('mentionQuery', () => {
  it('finds the mention being typed', () => {
    assert.deepEqual(mentionQuery('hi @Ri'), { start: 3, query: 'Ri' });
    assert.deepEqual(mentionQuery('@'), { start: 0, query: '' });
    assert.deepEqual(mentionQuery('hi @Rina W'), { start: 3, query: 'Rina W' });
  });
  it('ignores e-mails, new lines and finished text', () => {
    assert.equal(mentionQuery('mail a@b.c'), null);
    assert.equal(mentionQuery('@Rina\nok'), null);
    assert.equal(mentionQuery('no mention'), null);
    assert.equal(mentionQuery('@Rina  done'), null);
  });
});

describe('insertMention', () => {
  it('replaces the query with the full name', () => {
    const q = mentionQuery('hi @bu', 6);
    assert.deepEqual(insertMention('hi @bu', q, 'Budi Santoso', 6), { text: 'hi @Budi Santoso ', caret: 17 });
    const q2 = mentionQuery('hi @bu please', 6);
    assert.equal(insertMention('hi @bu please', q2, 'Budi Santoso', 6).text, 'hi @Budi Santoso please');
  });
});

describe('matchNames', () => {
  it('puts word starts first', () => {
    assert.deepEqual(matchNames(names, 'san'), ['Budi Santoso']);
    assert.deepEqual(matchNames(names, 'a').slice(0, 1), ['Andi Pratama']);
    assert.equal(matchNames(names, '').length, 4);
  });
});

describe('parseMentions', () => {
  it('matches the longest known name', () => {
    assert.deepEqual(parseMentions('@Rina Wati please check, @Rina too', names), [
      { mention: 'Rina Wati' },
      { text: ' please check, ' },
      { mention: 'Rina' },
      { text: ' too' },
    ]);
  });
  it('leaves unknown names and e-mails as text', () => {
    assert.deepEqual(parseMentions('ask @Joko or a@Rina', names), [{ text: 'ask @Joko or a@Rina' }]);
    assert.deepEqual(parseMentions('@Rinaldo', names), [{ text: '@Rinaldo' }]);
  });
  it('lists the mentioned names once', () => {
    assert.deepEqual(mentionsIn('@Budi Santoso and @budi santoso, @Andi Pratama', names), ['Budi Santoso', 'Andi Pratama']);
  });
});
