import reducer, { draftChanged, selectDraft } from './drafts';
import { chatRemoved } from './messageEvents';

describe('drafts reducer', () => {
  it('начальное состояние — пустой объект', () => {
    expect(reducer(undefined, { type: '@@init' })).toEqual({});
  });

  it('draftChanged хранит текст по chatId, чаты не влияют друг на друга', () => {
    let state = reducer(undefined, draftChanged({ chatId: 'c1', text: 'один' }));
    state = reducer(state, draftChanged({ chatId: 'c2', text: 'два' }));
    expect(state).toEqual({ c1: 'один', c2: 'два' });
  });

  it('пустая строка удаляет ключ чата', () => {
    const state = reducer({ c1: 'один', c2: 'два' }, draftChanged({ chatId: 'c1', text: '' }));
    expect(state).toEqual({ c2: 'два' });
  });

  it('chatRemoved очищает черновик только удалённого чата', () => {
    expect(reducer({ c1: 'один', c2: 'два' }, chatRemoved('c1'))).toEqual({ c2: 'два' });
  });

  it('selectDraft возвращает черновик чата, по умолчанию пустую строку', () => {
    expect(selectDraft({ drafts: { c1: 'один' } }, 'c1')).toBe('один');
    expect(selectDraft({ drafts: {} }, 'c1')).toBe('');
    expect(selectDraft({ drafts: {} }, undefined)).toBe('');
  });
});
