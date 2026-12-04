import { processProjects } from "../../../src/core/extractor";
import { LCEDependency } from "../../../src/core/concepts/dependency.concept";
import { LCEFunctionDeclaration } from "../../../src/core/concepts/function-declaration.concept";
import { LCEVariableDeclaration } from "../../../src/core/concepts/variable-declaration.concept";
import { LCEProject } from "../../../src/core/project";
import { findUnresolvedDependencies } from "../../../src/core/utils/dependency.utils";
import {
    expectDeclaredType,
    expectDependency,
    expectFunctionParameter,
    expectFunctionType,
    expectNotIdentifiedType,
    getDependenciesFromResult,
    resolveGlobalFqn,
} from "../../utils/test-utils";

jest.setTimeout(30000);

describe("dependencies test", () => {
    const projectRootPath = "./test/core/integration/sample-projects/dependencies";
    let projects: LCEProject[];
    let dependencies: Map<string, Map<string, LCEDependency>>;
    const varDecls: Map<string, LCEVariableDeclaration> = new Map();
    const funDecls: Map<string, LCEFunctionDeclaration> = new Map();

    /**
     * @returns all dependencies of the concept with the given local FQN, mapped by global target FQN
     */
    const dependenciesOf = (sourceFqnLocal: string) => dependencies.get(resolveGlobalFqn(projectRootPath, sourceFqnLocal));

    beforeAll(async () => {
        projects = await processProjects(projectRootPath);
        if (projects.length !== 1) {
            throw new Error("Processed " + projects.length + " projects. Should be 1 instead.");
        }
        const result = projects[0].concepts;

        for (const concept of result.get(LCEVariableDeclaration.conceptId) ?? []) {
            const varDecl = concept as LCEVariableDeclaration;
            varDecls.set(varDecl.fqn.localFqn, varDecl);
        }
        for (const concept of result.get(LCEFunctionDeclaration.conceptId) ?? []) {
            const funDecl = concept as LCEFunctionDeclaration;
            funDecls.set(funDecl.fqn.localFqn, funDecl);
        }

        dependencies = getDependenciesFromResult(result);
    });

    test("module-level code depends on declarations (moduleLevel.ts)", async () => {
        const source = "./src/moduleLevel.ts";
        const expectedTargets: [string, number][] = [
            ['"./src/lib.ts".register', 1],
            ['"./src/lib.ts".Service', 1],
            ['"./src/lib.ts".Service.run', 1],
            ['"./src/moduleLevel.ts".init', 1],
        ];
        for (const [target, cardinality] of expectedTargets) {
            expectDependency(projectRootPath, dependencies, source, resolveGlobalFqn(projectRootPath, target), cardinality);
        }
        expect(dependenciesOf(source)?.size).toBe(4);
        expect(dependenciesOf(source)?.get(resolveGlobalFqn(projectRootPath, '"./src/lib.ts".register'))?.sourceType).toBe("module");

        // code inside a declaration depends on its own
        const declarationSource = '"./src/moduleLevel.ts".init';
        expectDependency(projectRootPath, dependencies, declarationSource, resolveGlobalFqn(projectRootPath, '"./src/lib.ts".helper'), 1);
        expect(dependenciesOf(declarationSource)?.size).toBe(1);
        expect(dependenciesOf(declarationSource)?.get(resolveGlobalFqn(projectRootPath, '"./src/lib.ts".helper'))?.sourceType).toBe("declaration");
    });

    test("module-level code of an index module (index.ts)", async () => {
        const source = "./src/index.ts";
        expectDependency(projectRootPath, dependencies, source, resolveGlobalFqn(projectRootPath, '"./src/lib.ts".helper'), 1);
        expect(dependenciesOf(source)?.size).toBe(1);
    });

    test.each([
        "functionParameter",
        "arrowFunctionParameter",
        "functionExpressionParameter",
        "destructuredParameter",
        "localVariable",
        "localFunction",
        "Parameters.constructor",
        "Parameters.method",
        "Parameters.setter",
    ])("local bindings hide module-level declarations and are no dependencies (shadowing.ts: %s)", async (name) => {
        expect(dependenciesOf(`"./src/shadowing.ts".${name}`)).toBeUndefined();
    });

    test("local bindings only hide module-level declarations in their own scope (shadowing.ts)", async () => {
        const callbackSource = '"./src/shadowing.ts".callbackParameter';
        expectDependency(projectRootPath, dependencies, callbackSource, resolveGlobalFqn(projectRootPath, '"./src/shadowing.ts".p'), 1);
        expect(dependenciesOf(callbackSource)?.size).toBe(1);

        const catchSource = '"./src/shadowing.ts".catchParameter';
        expectDependency(projectRootPath, dependencies, catchSource, resolveGlobalFqn(projectRootPath, '"./src/lib.ts".helper'), 1);
        expect(dependenciesOf(catchSource)?.size).toBe(1);
    });

    test("parameter properties (parameterProperties.ts)", async () => {
        // only the use of a parameter property is a dependency, its declaration is not
        const source = '"./src/parameterProperties.ts".ParameterProperties.constructor';
        expectDependency(
            projectRootPath,
            dependencies,
            source,
            resolveGlobalFqn(projectRootPath, '"./src/parameterProperties.ts".ParameterProperties.used'),
            1,
        );
        expect(dependenciesOf(source)?.size).toBe(1);
    });

    test("local classes and interfaces (localTypes.ts)", async () => {
        expectNotIdentifiedType(varDecls.get('"./src/localTypes.ts".namedClassExpression')?.type, "typeof NamedClass");
        expectNotIdentifiedType(funDecls.get('"./src/localTypes.ts".classFactory')?.returnType, "typeof LocalClass");
        expectNotIdentifiedType(funDecls.get('"./src/localTypes.ts".localInterface')?.returnType, "LocalOptions");

        expect(dependenciesOf('"./src/localTypes.ts".namedClassExpression')).toBeUndefined();
        expect(dependenciesOf('"./src/localTypes.ts".classFactory')).toBeUndefined();
        expect(dependenciesOf('"./src/localTypes.ts".localInterface')).toBeUndefined();
    });

    test("local functions (localTypes.ts)", async () => {
        const optionsFqn = resolveGlobalFqn(projectRootPath, '"./src/lib.ts".Options');

        const functionExpressionType = expectFunctionType(varDecls.get('"./src/localTypes.ts".namedFunctionExpression')?.type, 1);
        expectFunctionParameter(functionExpressionType.parameters, 0, "options", false);
        expectDeclaredType(functionExpressionType.parameters[0].type, optionsFqn);
        expectDeclaredType(functionExpressionType.returnType, optionsFqn);
        // through the type of the variable and the type of its value
        expectDependency(projectRootPath, dependencies, '"./src/localTypes.ts".namedFunctionExpression', optionsFqn, 4);
        expect(dependenciesOf('"./src/localTypes.ts".namedFunctionExpression')?.size).toBe(1);

        const localFunctionType = expectFunctionType(funDecls.get('"./src/localTypes.ts".functionFactory')?.returnType, 1);
        expectFunctionParameter(localFunctionType.parameters, 0, "options", false);
        expectDeclaredType(localFunctionType.parameters[0].type, optionsFqn);
        expectDeclaredType(localFunctionType.returnType, optionsFqn);
        expectDependency(projectRootPath, dependencies, '"./src/localTypes.ts".functionFactory', optionsFqn, 2);
        expect(dependenciesOf('"./src/localTypes.ts".functionFactory')?.size).toBe(1);
    });

    test("default export of a declaration of the module (defaultExport.ts)", async () => {
        expect(dependenciesOf("./src/defaultExport.ts")).toBeUndefined();
    });

    test("keys of object literals and destructuring patterns (objectKeys.ts)", async () => {
        expect(dependenciesOf('"./src/objectKeys.ts".objectLiteral')).toBeUndefined();
        expect(dependenciesOf('"./src/objectKeys.ts".objectLiteralInFunction')).toBeUndefined();
        expect(dependenciesOf('"./src/objectKeys.ts".destructuringKey')).toBeUndefined();

        for (const source of ['"./src/objectKeys.ts".shorthandProperty', '"./src/objectKeys.ts".computedKey']) {
            expectDependency(projectRootPath, dependencies, source, resolveGlobalFqn(projectRootPath, '"./src/objectKeys.ts".key'), 1);
            expect(dependenciesOf(source)?.size).toBe(1);
        }
    });

    test("plain names in class members refer to module-level declarations, not to members (classMembers.ts)", async () => {
        for (const source of ['"./src/classMembers.ts".Members.method', '"./src/classMembers.ts".Members.getter']) {
            expectDependency(projectRootPath, dependencies, source, resolveGlobalFqn(projectRootPath, '"./src/classMembers.ts".value'), 1);
            expect(dependenciesOf(source)?.size).toBe(1);
        }
    });

    test("all dependencies refer to extracted concepts", async () => {
        const unresolved = [...findUnresolvedDependencies(projects).values()].flat();
        expect(unresolved.map((dep) => `${dep.globalSourceFQN} -> ${dep.fqn.globalFqn}`)).toEqual([]);
    });
});
