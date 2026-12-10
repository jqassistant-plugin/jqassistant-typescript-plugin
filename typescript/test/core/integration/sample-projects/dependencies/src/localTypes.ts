/* eslint-disable */
import { Options } from "./lib";

// local classes and interfaces are no concepts: their types are not identified
export const namedClassExpression = class NamedClass {
    self(): NamedClass {
        return this;
    }
};

export function classFactory() {
    return class LocalClass {};
}

export function localInterface() {
    interface LocalOptions {
        verbose: boolean;
    }
    return { verbose: true } as LocalOptions;
}

// local functions have function types, like anonymous functions
export const namedFunctionExpression = function namedFunction(options: Options): Options {
    return options;
};

export function functionFactory() {
    function localFunction(options: Options): Options {
        return options;
    }
    return localFunction;
}
