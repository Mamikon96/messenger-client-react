import { isNonEmptyString, isObject, isString } from "./responseShape";

describe("responseShape: type guards", () => {
    it("isObject: объект — да, массив, null и примитивы — нет", () => {
        expect(isObject({})).toBe(true);
        expect(isObject([])).toBe(false);
        expect(isObject(null)).toBe(false);
        expect(isObject("a")).toBe(false);
        expect(isObject(undefined)).toBe(false);
    });

    it("isString: любая строка, включая пустую", () => {
        expect(isString("")).toBe(true);
        expect(isString("a")).toBe(true);
        expect(isString(1)).toBe(false);
        expect(isString(null)).toBe(false);
    });

    it("isNonEmptyString: только непустая строка", () => {
        expect(isNonEmptyString("a")).toBe(true);
        expect(isNonEmptyString("")).toBe(false);
        expect(isNonEmptyString(1)).toBe(false);
    });
});
