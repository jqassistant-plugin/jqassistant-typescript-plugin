/* eslint-disable */
export const key = 1;

// keys of object literals and destructuring patterns are no references
export const objectLiteral = { key: 2 };

export function objectLiteralInFunction(): { key: number } {
    return { key: 3 };
}

export function destructuringKey({ key: renamed }: { key: number }): number {
    return renamed;
}

// the value of a shorthand property and a computed key are references
export const shorthandProperty = { key };

export const computedKey = { [key]: 4 };
