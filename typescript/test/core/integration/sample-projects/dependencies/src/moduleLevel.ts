/* eslint-disable */
import { helper, register, Service } from "./lib";

export function init(): number {
    return helper();
}

// module-level code: dependencies of the module
register("moduleLevel");
new Service().run();
init();
