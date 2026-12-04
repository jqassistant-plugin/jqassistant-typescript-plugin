/* eslint-disable */

// Declarations used by the other modules
export function helper(): number {
    return 1;
}

export function register(name: string): void {
    console.log(name);
}

export class Service {
    run(): void {}
}

export interface Options {
    verbose: boolean;
}
