import { dayKey, formatChatTime, formatDayLabel, formatTime, markSeries, SERIES_GAP_MS } from './messageTime';

// Даты строятся в локальном времени, чтобы тесты не зависели от часового пояса машины.
const at = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
const NOW = new Date(2026, 11, 9, 15, 30);

describe('formatTime', () => {
    it('ЧЧ:ММ с ведущими нулями, 24 часа', () => {
        expect(formatTime(at(2026, 12, 9, 9, 5))).toBe('09:05');
        expect(formatTime(at(2026, 12, 9, 23, 59))).toBe('23:59');
    });

    it('некорректная дата — пустая строка', () => {
        expect(formatTime('не дата')).toBe('');
        expect(formatTime(undefined)).toBe('');
    });
});

describe('dayKey', () => {
    it('ключ локального дня ГГГГ-ММ-ДД', () => {
        expect(dayKey(at(2026, 1, 3, 23, 59))).toBe('2026-01-03');
        expect(dayKey(at(2026, 1, 4, 0, 1))).toBe('2026-01-04');
    });
});

describe('formatDayLabel', () => {
    it('«Сегодня» и «Вчера»', () => {
        expect(formatDayLabel(at(2026, 12, 9, 0, 1), NOW)).toBe('Сегодня');
        expect(formatDayLabel(at(2026, 12, 8, 23, 59), NOW)).toBe('Вчера');
    });

    it('раньше — день и месяц, год — если он не текущий', () => {
        expect(formatDayLabel(at(2026, 12, 3, 10), NOW)).toBe('3 декабря');
        expect(formatDayLabel(at(2025, 12, 3, 10), NOW)).toBe('3 декабря 2025 г.');
    });
});

describe('formatChatTime', () => {
    it('сегодня — ЧЧ:ММ', () => {
        expect(formatChatTime(at(2026, 12, 9, 8, 7), NOW)).toBe('08:07');
    });

    it('вчера — «Вчера»', () => {
        expect(formatChatTime(at(2026, 12, 8, 23, 0), NOW)).toBe('Вчера');
    });

    it('в пределах недели — день недели', () => {
        expect(formatChatTime(at(2026, 12, 7, 12), NOW)).toBe('Пн');
        expect(formatChatTime(at(2026, 12, 3, 12), NOW)).toBe('Чт');
    });

    it('неделю назад и раньше — дата ДД.ММ.ГГ', () => {
        expect(formatChatTime(at(2026, 12, 2, 12), NOW)).toBe('02.12.26');
        expect(formatChatTime(at(2025, 1, 15, 12), NOW)).toBe('15.01.25');
    });

    it('некорректная дата — пустая строка', () => {
        expect(formatChatTime(undefined, NOW)).toBe('');
    });
});

describe('markSeries', () => {
    const item = (senderId, createdAt) => ({ senderId, createdAt });

    it('подряд от одного автора в пределах 5 минут — одна серия: первый и последний', () => {
        const [a, b, c] = markSeries([
            item('u1', at(2026, 12, 9, 10, 0)),
            item('u1', at(2026, 12, 9, 10, 2)),
            item('u1', at(2026, 12, 9, 10, 4)),
        ]);

        expect([a.first, a.last]).toEqual([true, false]);
        expect([b.first, b.last]).toEqual([false, false]);
        expect([c.first, c.last]).toEqual([false, true]);
    });

    it('одиночное сообщение — и первое, и последнее', () => {
        const [a] = markSeries([item('u1', at(2026, 12, 9, 10, 0))]);

        expect([a.first, a.last]).toEqual([true, true]);
    });

    it('смена автора разрывает серию', () => {
        const [a, b] = markSeries([item('u1', at(2026, 12, 9, 10, 0)), item('u2', at(2026, 12, 9, 10, 1))]);

        expect([a.first, a.last, b.first, b.last]).toEqual([true, true, true, true]);
    });

    it('пауза дольше 5 минут разрывает серию, ровно 5 минут — нет', () => {
        expect(SERIES_GAP_MS).toBe(5 * 60 * 1000);
        const [a, b] = markSeries([item('u1', at(2026, 12, 9, 10, 0)), item('u1', at(2026, 12, 9, 10, 5))]);
        expect([a.last, b.first]).toEqual([false, false]);

        const [c, d] = markSeries([item('u1', at(2026, 12, 9, 10, 0)), item('u1', at(2026, 12, 9, 10, 6))]);
        expect([c.last, d.first]).toEqual([true, true]);
    });

    it('смена дня разрывает серию и отмечает начало дня; у первого сообщения день начинается всегда', () => {
        const [a, b, c] = markSeries([
            item('u1', at(2026, 12, 8, 23, 59)),
            item('u1', at(2026, 12, 9, 0, 1)),
            item('u1', at(2026, 12, 9, 0, 2)),
        ]);

        expect([a.startsDay, b.startsDay, c.startsDay]).toEqual([true, true, false]);
        expect([a.last, b.first]).toEqual([true, true]);
    });

    it('сохраняет исходный элемент и порядок', () => {
        const items = [item('u1', at(2026, 12, 9, 10, 0)), item('u2', at(2026, 12, 9, 10, 1))];

        expect(markSeries(items).map((entry) => entry.item)).toEqual(items);
        expect(markSeries([])).toEqual([]);
    });
});
