import { isUserList, request } from "./responseShape";

// Поиск людей по имени: UserDto[] (docs/client-integration.md). 401 unauthorized обрабатывает apiClient; ответ неверной формы — Error.
export function searchUsers(q, { limit, signal } = {}) {
    const query = new URLSearchParams({ q });
    if (limit !== undefined) query.set("limit", limit);
    return request(`/api/users?${query.toString()}`, { signal }, isUserList, "GET /api/users");
}
