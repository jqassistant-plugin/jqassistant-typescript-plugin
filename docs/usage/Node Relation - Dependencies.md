---
aliases:
  - dependencies
  - DEPENDS_ON
---
# Dependencies (`DEPENDS_ON`)
-> dependencies between the various language concepts are realized by the `DEPENDS_ON` relation
- direct dependencies are registered on a statement/expression level and propagated upwards to the next language construct that is represented as a concept in the graph 
	- import statements are ignored during this process which means declarations of unused imports will not be represented in the graph
	- code outside of any declaration (e.g. a call at module level) is a dependency of the module
- names are resolved like in TypeScript: a name refers to the closest declaration of that name
	- local bindings are no dependency targets, and they hide module-level declarations of the same name: parameters, and variables, functions and classes declared inside a function or block
	- a parameter property (`constructor(public x: number)`) declares a property: its use inside the constructor targets the property, its declaration is no dependency
	- a plain name inside a class never refers to a member of the class, members are only reached through `this` or another object
	- keys of object literals and destructuring patterns are no references, and `export default X` is an export, not a usage of `X`
- re-exports are resolved transitively as far as possible, that means dependencies are always targeting the original declaration, never some intermediary re-exporting module
	- this applies to type references as well as to value references (e.g. function calls, `new` expressions, reading a constant)
	- it covers `export * from`, named and aliased re-exports (`export { A as B } from`), default re-exports (`export { default } from`) and namespace re-exports (`export * as ns from`), also when declarations of Node.js packages are re-exported
	- as in ECMAScript, `export * from` does not re-export the default export, while `export * as ns from` includes it as `ns.default`
	- exports of imported names are re-exports as well: `import { A } from "./a"; export { A };` and `import A from "./a"; export default A;` export the original declaration, `import * as ns from "./a"; export { ns };` is handled like `export * as ns from "./a"`
	- a module that re-exports declarations depends on the re-exported declarations (named re-exports, exported imported declarations) or modules (`export *`, exported namespace imports)
	- the module of a re-export is resolved like an import, by TypeScript's module resolution with the compiler options of the project: e.g. `.js` specifiers of `.ts` files (as required by `moduleResolution` `node16`/`nodenext`), explicit `index` files and `paths` mappings
	- re-exports that cannot be resolved are missing in the graph; the LCE tool prints their number (details with `--debug`)
- dependencies whose source or target is not represented in the graph are skipped; the plugin logs their number (details on debug level), and the LCE tool lists them when run with `--debug`
- all registered direct dependencies of a concept are propagated/aggregated to all declaration levels above (see [[#Propagation/Aggregation Strategy]])

**Properties:**

| Name          | Description                                                                 |
| ------------- | --------------------------------------------------------------------------- |
| `cardinality` | number of usages of the specific dependencies inside the language construct |

## Origin Nodes
-> nodes from which `DEPENDS_ON` relationships can originate

**Core:**
- [[Node - TS Module|:TS:Module]]
- [[Node - TS Class|:TS:Class]]
- [[Node - TS Property|:TS:Property]]
- [[Node - TS Method|:TS:Method]]
- [[Node - TS AccessorProperty|:TS:AccessorProperty]]
- [[Node - TS Interface|:TS:Interface]]
- [[Node - TS TypeAlias|:TS:TypeAlias]]
- [[Node - TS Enum|:TS:Enum]]
- [[Node - TS Variable|:TS:Variable]]
- [[Node - TS Function|:TS:Function]]

**React Extension:**
- [[Node - TS JSXElementType|:TS:JSXElementType]]
## Target Nodes
-> nodes to which `DEPENDS_ON` relationships can point to
- [[Node - TS Module|:TS:Module]]
- [[Node - TS ExternalModule|:TS:ExternalModule]]
- [[Node - TS ExternalDeclaration|:TS:ExternalDeclaration]]
- [[Node - TS Class|:TS:Class]]
- [[Node - TS Property|:TS:Property]]
- [[Node - TS Method|:TS:Method]]
- [[Node - TS AccessorProperty|:TS:AccessorProperty]]
- [[Node - TS Interface|:TS:Interface]]
- [[Node - TS TypeAlias|:TS:TypeAlias]]
- [[Node - TS Enum|:TS:Enum]]
- [[Node - TS EnumMember|:TS:EnumMember]]
- [[Node - TS Variable|:TS:Variable]]
- [[Node - TS Function|:TS:Function]]

## Propagation/Aggregation Strategy
-> dependencies that are registered at some level in the declaration hierarchy are registered on that level (e.g. at a property declaration) as well as on all the levels above (e.g. the containing class and module) where they are then aggregated with other existing dependencies
- this is done for *both* origin, and target of the dependency

**Example:**
*a.ts*
```ts
export class A {
	run(b: B): void {
		b.prop = 5;
	}
}
```

*b.ts*
```ts
export class B {
	public prop: number = 0;
}
```

1. There are two direct dependencies that are detected in *a.ts*:
	- the class `B` is used once by the method `run` as the type for the parameter `b`
	- the property `prop` is used once by the method `run` in its assignment statement

The following propagations/aggregations take place:

2. Target propagation:
	- the direct dependency to the method is propagated upwards to the class level where it is combined with the existing direct dependency to the class (leading to a combined cardinality of `2`)
	- the dependency to the class (with the aggregated cardinality of `2`) is propagated up once more to the module level
3. Source propagation:
	- the previously calculated dependencies that originate from the method are now propagated up to its containing class and module respectively

![[jqa-ts-plugin-dependency-example.jpg]]

