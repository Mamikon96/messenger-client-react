// Форматы времени сообщений и разбиение ленты на серии. Всё считается в локальной зоне пользователя.
// Серия: подряд идущие сообщения одного автора в пределах 5 минут друг от друга и в одном дне.
export const SERIES_GAP_MS = 5 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_DAYS = 7;
const pad = (value) => String(value).padStart(2, "0");

const toDate = (iso) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? null : date;
};

// Полночь локального дня как отметка времени: разность таких отметок — целое число суток (с поправкой на переход на летнее время).
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
const daysBetween = (date, now) => Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);

export function formatTime(iso) {
    const date = toDate(iso);
    return date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : "";
}

export function dayKey(iso) {
    const date = toDate(iso);
    return date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : "";
}

// Подпись разделителя дней в ленте: «Сегодня», «Вчера», «3 декабря», для другого года — «3 декабря 2025 г.».
export function formatDayLabel(iso, now = new Date()) {
    const date = toDate(iso);
    if (!date) return "";
    const days = daysBetween(date, now);
    if (days === 0) return "Сегодня";
    if (days === 1) return "Вчера";
    const options = date.getFullYear() === now.getFullYear() ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" };
    return date.toLocaleDateString("ru-RU", options);
}

// Время последнего сообщения в строке списка чатов: сегодня ЧЧ:ММ, вчера «Вчера», в пределах недели день недели, раньше ДД.ММ.ГГ.
export function formatChatTime(iso, now = new Date()) {
    const date = toDate(iso);
    if (!date) return "";
    const days = daysBetween(date, now);
    if (days === 0) return formatTime(iso);
    if (days === 1) return "Вчера";
    if (days > 1 && days < WEEK_DAYS) {
        const weekday = date.toLocaleDateString("ru-RU", { weekday: "short" });
        return weekday.charAt(0).toUpperCase() + weekday.slice(1);
    }
    return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

// Для элементов { senderId, createdAt } в порядке ленты: { item, startsDay, first, last } — начало дня и границы серии.
export function markSeries(items) {
    const continues = (prev, next) =>
        Boolean(prev && next) &&
        prev.senderId === next.senderId &&
        dayKey(prev.createdAt) === dayKey(next.createdAt) &&
        new Date(next.createdAt) - new Date(prev.createdAt) <= SERIES_GAP_MS;

    return items.map((item, index) => {
        const prev = items[index - 1];
        const next = items[index + 1];
        return {
            item,
            startsDay: !prev || dayKey(prev.createdAt) !== dayKey(item.createdAt),
            first: !continues(prev, item),
            last: !continues(item, next),
        };
    });
}
