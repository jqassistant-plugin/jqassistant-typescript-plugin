/* eslint-disable */
import { helper } from "./lib";

export const p = 1;

// local bindings named like a module-level declaration hide it
export function functionParameter(p: number): number {
    return p;
}

export const arrowFunctionParameter = (p: number): number => p;

export const functionExpressionParameter = function (p: number): number {
    return p;
};

export function destructuredParameter({ p }: { p: number }): number {
    return p;
}

export function localVariable(): number {
    const p = 2;
    return p;
}

export function localFunction(): number {
    function helper(): number {
        return 2;
    }
    return helper();
}

export function catchParameter(): void {
    try {
        helper();
    } catch (p) {
        console.log(p);
    }
}

export class Parameters {
    constructor(p: number) {
        console.log(p);
    }

    method(p: number): number {
        return p;
    }

    set setter(p: number) {
        console.log(p);
    }
}

// a local binding only hides the module-level declaration inside its own scope
export function callbackParameter(): number {
    return [1].map((p) => p)[0] + p;
}
