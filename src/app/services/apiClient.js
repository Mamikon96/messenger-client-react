const CSRF_HEADER = "X-CSRF-Token";
const UNSAFE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

let csrfToken = null;
let unauthorizedHandler = null;
let csrfRecoveryHandler = null;
let csrfRecovery = null;

export class ApiError extends Error {
    constructor(status, data, { retryAfter = null } = {}) {
        super(`API error ${status}`);
        const errorBody = data?.error;
        const hasErrorBody = typeof errorBody === "object" && errorBody !== null;
        this.name = "ApiError";
        this.status = status;
        this.data = data;
        this.code = hasErrorBody && typeof errorBody.code === "string" ? errorBody.code : null;
        this.details = hasErrorBody && Array.isArray(errorBody.details) ? errorBody.details : null;
        this.retryAfter = retryAfter;
    }
}

// Код отказа thunk по статусу ApiError: map — { статус: код }; не ApiError или статус не из карты — 'failed'.
export const toRejectCode = (error, map) => (error instanceof ApiError && map[error.status]) || "failed";

export function setCsrfToken(token) {
    csrfToken = token;
}

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

// Хук восстановления после 403 csrf_invalid: перечитывает сессию (обновляет токен через setCsrfToken)
// и возвращает true, если исходный запрос можно повторить. Регистрирует src/index.js (apiClient не знает ни authApi, ни store).
export function setCsrfRecoveryHandler(handler) {
    csrfRecoveryHandler = handler;
}

async function parseBody(response) {
    const text = await response.text();
    if (!text) {
        return null;
    }
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

function parseRetryAfter(response) {
    if (response.status !== 429) {
        return null;
    }
    const value = response.headers.get("Retry-After");
    return value !== null && /^\d+$/.test(value.trim()) ? Number(value.trim()) : null;
}

// Параллельные 403 ждут одно перечитывание сессии. Сбой перечитывания — «не повторять»: запрос завершится исходным 403.
function awaitCsrfRecovery() {
    if (!csrfRecovery) {
        csrfRecovery = Promise.resolve()
            .then(csrfRecoveryHandler)
            .catch(() => false)
            .finally(() => {
                csrfRecovery = null;
            });
    }
    return csrfRecovery;
}

async function send(path, { method, body, signal, skipUnauthorizedHandler }) {
    const headers = {};
    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }
    if (csrfToken && UNSAFE_METHODS.includes(method)) {
        headers[CSRF_HEADER] = csrfToken;
    }

    const response = await fetch(path, {
        method,
        headers,
        credentials: "same-origin",
        body: body === undefined ? undefined : JSON.stringify(body),
        signal,
    });
    const data = await parseBody(response);

    if (!response.ok) {
        const error = new ApiError(response.status, data, { retryAfter: parseRetryAfter(response) });
        try {
            if (response.status === 401 && error.code === "unauthorized" && !skipUnauthorizedHandler && unauthorizedHandler) {
                unauthorizedHandler();
            }
        } catch {
            // сбой хука не должен подменять ошибку запроса
        }
        throw error;
    }
    return data;
}

// 403 csrf_invalid (токен устарел: в другой вкладке вошли заново, FE-D38) у небезопасного метода (CSRF-токен шлётся только им):
// перечитать сессию и повторить запрос ровно один раз.
export async function apiRequest(path, { method = "GET", body, signal, skipUnauthorizedHandler = false } = {}) {
    const options = { method: method.toUpperCase(), body, signal, skipUnauthorizedHandler };
    try {
        return await send(path, options);
    } catch (error) {
        const recoverable = UNSAFE_METHODS.includes(options.method)
            && error instanceof ApiError && error.status === 403 && error.code === "csrf_invalid" && csrfRecoveryHandler;
        if (!recoverable || !(await awaitCsrfRecovery())) {
            throw error;
        }
        return send(path, options);
    }
}
