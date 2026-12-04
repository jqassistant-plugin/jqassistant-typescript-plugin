/* eslint-disable */
export const value = 1;

// class members are only accessible through `this`: a plain name refers to the module-level declaration
export class Members {
    value = 2;

    method(): number {
        return value;
    }

    get getter(): number {
        return value + this.value;
    }
}
