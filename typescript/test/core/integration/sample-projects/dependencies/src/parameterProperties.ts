/* eslint-disable */

// declaring a parameter property is no reference to it, using it in the constructor is
export class ParameterProperties {
    constructor(
        protected unused: number,
        public used: number,
    ) {
        console.log(used);
    }
}
