// Адрес WebSocket: в dev — VITE_WS_URL (напрямую на бэкенд, FE-D14), в проде — тот же origin, путь /ws.
export const getWsUrl = (env = import.meta.env, loc = window.location) =>
    env.VITE_WS_URL || `${loc.protocol === 'https:' ? 'wss' : 'ws'}://${loc.host}/ws`
