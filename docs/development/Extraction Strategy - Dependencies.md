# Extraction Strategy: Dependencies and FQNs
**Goal:** Creation of [[Node Relation - Dependencies|DEPENDS_ON]] relations between the various concept nodes

**Strategy:**
1. LCE: While traversing the AST register all referenced identifiers as dependencies (with source and target [[Node Properties - Fully Qualified Names|FQN]]) in a central data structure
2. LCE: After finishing the traversal aggregate all detected dependencies and store them as [[Concepts|concepts]]
	- Note: as [[Node Properties - Fully Qualified Names|FQNs]] can't always be resolved fully during the traversal, a resolution of them has to precede the dependency aggregation 
3. jQA Plugin: Create dependencies using the stored [[Node Properties - Fully Qualified Names|global FQNs]]
4. jQA Plugin: Fill in all transitive dependencies via Cypher queries

**Central Components:**
- `LCEDependency`: concept that represents a direct dependency observed in the code
	- for transitive dependencies see `DependencyResolver`
- `DependencyResolutionProcessor`: processor that resolves [[Node Properties - Fully Qualified Names|FQN]] references and collects registered dependencies within the AST
	- executed on the root node of the AST of each source file
	- registers [[Local Contexts]] that serve as indexes for registering declarations and dependencies within the module as well as schedule [[Node Properties - Fully Qualified Names|FQN]] resolutions at the end of the AST traversal
	- provides static utility methods for the construction of [[Node Properties - Fully Qualified Names|FQNs]] and the interaction with the [[Local Contexts]] from above
	- dependencies of code outside of any declaration originate from the module: its dependency index uses the module path as source [[Node Properties - Fully Qualified Names|FQN]] and `module` as source type
	- only module-level declarations, imported names and parameter properties are registered as names in the declaration index; class and interface members are not, as a plain name never refers to them
- `IdentifierDependencyProcessor`: processor that registers dependencies for all referenced identifiers within the code that are not part of one of the other processed declaration constructs
	- its execution condition skips identifiers that are no references, e.g. declared names, keys of object literals and destructuring patterns, and the name in `export default X`
	- references to local bindings (parameters, declarations inside a function or block) are skipped: `isLocalReference` (`type.utils.ts`) determines the declaration of the name with the TypeChecker
	- `MemberExpressionDependencyProcessor` handles dependency registration specifically for member expressions (e.g. `myObj.b`)
- `ImportDeclarationProcessor`: processor that registers all imported names as declarations of the module, using the [[Node Properties - Fully Qualified Names|FQN]] of the original declaration
	- the TypeChecker resolves an imported name through all re-exports and aliases, so references to it target the original declaration, never a re-exporting module
	- `resolveSymbolFqn` (`type.utils.ts`) converts the resolved symbol into an [[Node Properties - Fully Qualified Names|FQN]]; type references use the same function, so value and type references produce identical [[Node Properties - Fully Qualified Names|FQNs]]
	- if the TypeChecker cannot resolve an import, the [[Node Properties - Fully Qualified Names|FQN]] is derived from the import source and the imported name
- `ExportDeclarationProcessor`: processor that creates the export declarations of a module; re-exports with import source are resolved later by the `ExportsPostProcessor`
	- the name of an export without import source (`export { A }`, `export default A`) is resolved at the end of the file like a reference, so an exported imported name targets the original declaration, and the module depends on it like on a declaration re-exported with import source
	- an exported namespace import (`import * as ns from "./a"; export { ns };`) becomes a namespace re-export like `export * as ns from "./a"`
-  `ScopeProcessor`/`DeclarationScopeProcessor`: processors that register (un)named [[Node Properties - Fully Qualified Names|FQN]] scopes at all relevant points of the AST traversal to aid [[Node Properties - Fully Qualified Names|FQN]] construction
- `DependencyResolver` (Java): creates [[Node Relation - Dependencies|DEPENDS_ON]] relations for the extracted direct dependencies and fills in all transitive dependencies via Cypher queries
	- in a final step all [[Node Relation - Dependencies|DEPENDS_ON]] relations are aggregated