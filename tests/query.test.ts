import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { multiQuery, query } from "../src/index";
import { ESTree as t } from "meriyah";

describe("testing index file", () => {
  const code = `function a(x) { 
    let b = 2;
    let c = 3;
    b = c;
    x.y = 25;
    return b + c;
  }`;

  test("dummy", () => {});

  test("Find FunctionExpression", () => {
    const nodes = query(code, "/FunctionDeclaration", true);
    const ast = nodes.__AST as t.Program;
    const expectedNode = ast.body[0] as t.FunctionDeclaration;
    assert.deepStrictEqual(nodes.length, 1);
    assert.notStrictEqual(nodes[0], undefined);
    assert.deepStrictEqual(nodes[0], expectedNode);
  });
  test("Find FunctionExpressions identifier", () => {
    const nodes = query(code, "/FunctionDeclaration/Identifier", true);
    const ast = nodes.__AST as t.Program;
    const functionD = ast.body[0] as t.FunctionDeclaration;
    const expectedNode1 = functionD.id as t.Identifier;
    const expectedNode2 = functionD.params[0] as t.Identifier;
    assert.deepStrictEqual(nodes.length, 2);
    assert.notStrictEqual(nodes[0], undefined);
    assert.deepStrictEqual(nodes[0], expectedNode1);
    assert.notStrictEqual(nodes[1], undefined);
    assert.deepStrictEqual(nodes[1], expectedNode2);
  });

  test("Find identifiers below FunctionExpression", () => {
    const nodes = query(code, "/FunctionDeclaration//Identifier");
    assert.deepStrictEqual(nodes.length, 10);
  });

  test("Find identifiers below FunctionExpression", () => {
    const nodes = query(code, "/FunctionDeclaration/:id");
    assert.deepStrictEqual(nodes.length, 1);
    const identifier = nodes[0] as t.Identifier;
    assert.deepStrictEqual(identifier.name, "a");
  });

  test("Find identifiers below FunctionExpression", () => {
    const nodes = query(code, "/FunctionDeclaration/:params/:name");
    assert.deepStrictEqual(nodes.length, 1);
    assert.deepStrictEqual(nodes[0], "x");
  });

  test("Find named FunctionExpression", () => {
    const nodes = query(code, '/FunctionDeclaration[/:id/:name == "a"]', true);
    const ast = nodes.__AST as t.Program;
    const expectedNode = ast!.body[0] as t.FunctionDeclaration;
    assert.notStrictEqual(nodes[0], undefined);
    assert.deepStrictEqual(nodes[0], expectedNode);
  });

  test("Dont find wrongly named FunctionExpression", () => {
    const nodes = query(code, '/FunctionDeclaration[/:id/:name == "b"]');
    assert.deepStrictEqual(nodes[0], undefined);
  });

  test("Find named FunctionExpression double declaration", () => {
    const nodes = query(code, '/FunctionDeclaration[/:id/:name == "b" || /:id/:name == "a"]', true);
    const ast = nodes.__AST as t.Program;
    const expectedNode = ast!.body[0] as t.FunctionDeclaration;
    assert.notStrictEqual(nodes[0], undefined);
    assert.deepStrictEqual(nodes[0], expectedNode);
  });

  test("Find named FunctionExpression triple declaration", () => {
    const nodes = query(
      code,
      '/FunctionDeclaration[/:id/:name == "b" || /:id/:name == "a" || /:id/:name == "c"]',
      true,
    );
    const ast = nodes.__AST as t.Program;
    const expectedNode = ast!.body[0] as t.FunctionDeclaration;
    assert.notStrictEqual(nodes[0], undefined);
    assert.deepStrictEqual(nodes[0], expectedNode);
  });
  test("Find named FunctionExpression nested", () => {
    const nodes = query(code, '/FunctionDeclaration[/:id[/:name == "a"]]', true);
    const ast = nodes.__AST as t.Program;
    const expectedNode = ast!.body[0] as t.FunctionDeclaration;
    assert.notStrictEqual(nodes[0], undefined);
    assert.deepStrictEqual(nodes[0], expectedNode);
  });

  test("Dont find named FunctionExpression nested when wrong name", () => {
    const nodes = query(code, '/FunctionDeclaration[/:id[/:name == "b"]]');
    assert.deepStrictEqual(nodes.length, 0);
  });

  test("Find named FunctionExpression as descendant", () => {
    const nodes = query(code, "/FunctionDeclaration//AssignmentExpression");
    assert.deepStrictEqual(nodes.length, 2);
    const assignmentExpression = nodes[0] as t.AssignmentExpression;
    assert.notStrictEqual(assignmentExpression, undefined);
    assert.deepStrictEqual(assignmentExpression.left.type, "Identifier");
    assert.deepStrictEqual(assignmentExpression.right.type, "Identifier");
  });

  test("Find named FunctionExpression as descendant", () => {
    const nodes = query(code, "//AssignmentExpression[/:left/:name == 'b']/:right/:name");
    assert.deepStrictEqual(nodes.length, 1);
    assert.deepStrictEqual(nodes[0], "c");
  });

  test("Find named decalartion as descendant", () => {
    const nodes = query(code, "//VariableDeclarator[/:id/:name == 'c']/:init/:value");
    assert.deepStrictEqual(nodes[0], 3);
  });
  test("Find named decalartion as descendant", () => {
    const nodes = query(code, "//VariableDeclarator[/:id/:name == 'k']/:init/:value");
    assert.deepStrictEqual(nodes.length, 0);
  });

  test("find assigment to parameter", () => {
    const nodes = query(code, "//FunctionDeclaration[/:params/:name == //AssignmentExpression/:left/:object/:name]");
    //const nodes = query(ast!, "//FunctionDeclaration//AssignmentExpression/:left/:object/:name");
    assert.deepStrictEqual(nodes.length, 1);
  });
  test("find double function expression", () => {
    const code = `function a() { function b() { let b = 2; } }`;
    const nodes = query(code, "//FunctionDeclaration[//VariableDeclarator//Identifier/:name == 'b']");
    assert.deepStrictEqual(nodes.length, 2);
    assert.deepStrictEqual(nodes[0] == nodes[1], false);
    //@ts-expect-error should be right type
    assert.deepStrictEqual(nodes[0].type, "FunctionDeclaration");
    //@ts-expect-error should be right type
    assert.deepStrictEqual(nodes[1].type, "FunctionDeclaration");
  });
  test("find assigment to named parameter", () => {
    const nodes = query(
      code,
      `//FunctionDeclaration[
      /:params/:name == //AssignmentExpression/:left/:object/:name && 
      //AssignmentExpression/:left/:property/:name == 'y'
    ]`,
    );
    //const nodes = query(ast!, "//FunctionDeclaration//AssignmentExpression/:left/:object/:name");
    assert.deepStrictEqual(nodes.length, 1);
  });

  test("find assigment to named parameter", () => {
    const nodes = query(
      code,
      `//FunctionDeclaration//AssignmentExpression[
      ../../../:params/:name == /:left/:object/:name && 
      /:left/:property/:name == 'y'
    ]`,
    );
    //const nodes = query(ast!, "//FunctionDeclaration//AssignmentExpression/:left/:object/:name");
    assert.deepStrictEqual(nodes.length, 1);
  });

  test("find assigment to named parameter and get the value", () => {
    const nodes = query(
      code,
      `//FunctionDeclaration//AssignmentExpression[
      ../../../:params/:name == /:left/:object/:name && 
      /:left/:property/:name == 'y'
    ]/:right/:value`,
    );
    assert.deepStrictEqual(nodes, [25]);
  });

  test("Should work with wildcards", () => {
    const nodes = query(
      code,
      `//FunctionDeclaration//AssignmentExpression/*
    /Identifier/:name`,
    );
    assert.deepStrictEqual(nodes, ["x", "y"]);
  });

  test("should find assigment property of object bound to function parameter", () => {
    const nodes = query(
      code,
      `//FunctionDeclaration//AssignmentExpression[
      /:left/$:object == ../../../:params 
    ]/:right/:value`,
    );
    assert.deepStrictEqual(nodes, [25]);
  });

  test("should return binding", () => {
    const nodes = query(code, `//FunctionDeclaration//AssignmentExpression/:left/$:object`);
    assert.partialDeepStrictEqual(nodes[0], { name: "x" });
  });

  test("should return binding value", () => {
    const nodes = query(code, `//FunctionDeclaration//AssignmentExpression/$:right/:init/:value`);
    assert.deepStrictEqual(nodes, [3]);
  });

  test("should return named binding value", () => {
    const nodes = query(code, `//FunctionDeclaration//AssignmentExpression[/:left/:name == 'b']/$:right/:init/:value`);
    assert.deepStrictEqual(nodes, [3]);
  });

  test("should NOT find assigment property of object bound to function parameter", () => {
    const nodes = query(
      code,
      `//FunctionDeclaration//AssignmentExpression[
      /:left/$:property == ../../../:params 
    ]/:right/:value`,
    );
    assert.deepStrictEqual(nodes, []);
  });

  test("should only add double filtered nodes once", () => {
    const code = `function a() { function b() { let c = 2; } }`;
    const nodes = query(
      code,
      `//FunctionDeclaration[/:id/:name == 'a']//FunctionDeclaration[/:id/:name == 'b']//VariableDeclaration//Identifier/:name`,
    );
    assert.deepStrictEqual(nodes, ["c"]);
  });

  test("should resolve value", () => {
    const code = "let x = 1; let y = 2; x = y; y = 3";
    const nodes = query(code, "//AssignmentExpression/$$:right/:value");
    assert.deepStrictEqual(nodes, [2, 3]);
  });
  test("should join values", () => {
    const code = "var a = { b: 1, c: 2 }";
    const nodes = query(code, "//ObjectExpression/fn:join(/:properties/:value/:value, '.')");
    assert.deepStrictEqual(nodes, ["1.2"]);
  });
  test("should find first", () => {
    const code = "var a = { b: 1, c: 2 }";
    const nodes = query(code, "//ObjectExpression/fn:first(/:properties/:value/:value)");
    assert.deepStrictEqual(nodes, [1]);
  });
  test("should concat values", () => {
    const code = "var a = { b: 1, c: 2 }";
    const nodes = query(code, "//ObjectExpression/fn:concat(/:properties/:value/:value, 'ms')");
    assert.deepStrictEqual(nodes, ["12ms"]);
  });

  test("should call function in function values", () => {
    const code = "var a = { b: 1, c: 2 }";
    const nodes = query(code, "//ObjectExpression/fn:concat(/fn:first(/:properties/:value/:value), 'ms')");
    assert.deepStrictEqual(nodes, ["1ms"]);
  });
  test("should be able to filter", () => {
    const code = "var a = { b: 1, c: 2 }; var d = { x: 27}";
    const nodes = query(code, `//ObjectExpression[//:name == 'x']/fn:concat(/:properties/:value/:value, 'ms')`);
    console.log(nodes);
    assert.deepStrictEqual(nodes.length, 1);
  });
  test("should pick nth child", () => {
    const code = "var a = { b: 1, c: 2 }";
    const nodes = query(code, `//ObjectExpression/fn:nthchild(/:properties/:value/:value, 1)`);
    console.log(nodes);
    assert.deepStrictEqual(nodes.length, 1);
    assert.deepStrictEqual(nodes[0], 2);
  });
  test("should pick nth child by key", () => {
    const code = "var a = { b: 1, c: 2 }";
    const nodes = query(code, `//ObjectExpression/:1/:value/:value`);
    console.log(nodes);
    assert.deepStrictEqual(nodes.length, 1);
    assert.deepStrictEqual(nodes[0], 2);
  });

  test("object expression selection", () => {
    const code = "let k = 32; var a = { b: 1, c: 2 }; var d = { b: k, e: 3}";
    const nodes = query(
      code,
      `//ObjectExpression[
        /Property/:key/:name == 'e'
      ]/Property[/:key/:name == 'b']/$:value/:init/:value`,
    );
    console.log(nodes);
    assert.deepStrictEqual(nodes, [32]);
  });

  test("find binding to function name", () => {
    const code = `
    function a(x) {
      function b() {}
      let k = 1;
      b.c = k;
    }`;
    const queries = {
      A: "//MemberExpression/$:object",
      B: "//FunctionDeclaration//FunctionDeclaration/:id",
    };
    const result = multiQuery(code, queries);
    const nodes1 = result.A;
    const nodes2 = result.B;
    assert.deepStrictEqual(nodes1, nodes2);
  });
  test("find correct binding when exported", () => {
    const code = `
    let a = 1;
    let b = 2;
    b = a;
    export {
      a
    }`;
    const nodes = query(code, "//AssignmentExpression/$:right/:init/:value");
    console.log(nodes);
    assert.deepStrictEqual(nodes, [1]);
  });

  test("should hoist variables to function scope", () => {
    const code = `
      function a() {
        for(var x=0,u=22; x<10; x++) {
        }
        return u;
      }
    `;
    const nodes = query(code, "//ReturnStatement/$:argument/:init/:value");
    assert.deepStrictEqual(nodes, [22]);
  });

  test("should find TemplateElement's value", () => {
    const code = "const a = `Hey`;";
    const nodes = query(code, "//TemplateElement/:value/:raw");
    assert.deepStrictEqual(nodes, ["Hey"]);
  });

  test("should find multiple TemplateElement's values", () => {
    const code = "const a =`Hey`;const b =`Hallo`;";
    const nodes = query(code, "//TemplateElement/:value/:raw");
    assert.deepStrictEqual(nodes, ["Hey", "Hallo"]);
  });

  test("should find TemplateElement's value as filter", () => {
    const code = "const a = `Hey`;";
    const nodes = query(code, '//TemplateElement[/:value/:raw == "Hey"]');
    assert.deepStrictEqual(nodes.length, 1);
  });

  test("should find multiple TemplateElement's value as filter", () => {
    const code = "const a = `Hey`;const b = `Hey`;";
    const nodes = query(code, '//TemplateElement[/:value/:raw == "Hey"]');
    assert.deepStrictEqual(nodes.length, 2);
  });

  test("should parse JSX and find element names", () => {
    const code = `import React from 'react';
    const App = () => <div className="app"><span>Hello</span></div>;`;
    const nodes = query(code, "//JSXOpeningElement/:name/:name");
    assert.deepStrictEqual(nodes, ["div", "span"]);
  });

  test("should parse JSX module with import/export and find element names", () => {
    const code = `import React from 'react';
    export default function App() {
      return <h1>Hello</h1>;
    }`;
    const nodes = query(code, "//JSXOpeningElement/:name/:name");
    assert.deepStrictEqual(nodes, ["h1"]);
  });
});

describe("descendant depth quantifiers", () => {
  // BlockStatements sit at depths 2, 4, 6 and 8 below the Program root:
  // function body (2), then one nested if-block per level (4, 6, 8).
  const nestedCode = `
    function a() {
      if (true) {
        if (true) {
          if (true) {
            x = 1;
          }
        }
      }
    }
  `;

  test("unbounded descendant finds every level", () => {
    const nodes = query(nestedCode, "//BlockStatement");
    assert.deepStrictEqual(nodes.length, 4);
  });

  test("exact depth quantifier only matches that level", () => {
    const nodes = query(nestedCode, "//{2}BlockStatement");
    assert.deepStrictEqual(nodes.length, 1);
  });

  test("range quantifier matches within bounds", () => {
    const nodes = query(nestedCode, "//{2,4}BlockStatement");
    assert.deepStrictEqual(nodes.length, 2);
  });

  test("open-ended minimum quantifier matches at or beyond it", () => {
    const nodes = query(nestedCode, "//{6,}BlockStatement");
    assert.deepStrictEqual(nodes.length, 2);
  });

  test("open-ended maximum quantifier matches at or below it", () => {
    const nodes = query(nestedCode, "//{,4}BlockStatement");
    assert.deepStrictEqual(nodes.length, 2);
  });

  test("quantifier below every match finds nothing", () => {
    const nodes = query(nestedCode, "//{1}BlockStatement");
    assert.deepStrictEqual(nodes.length, 0);
  });

  test("quantifier composes with a following child selector", () => {
    const nodes = query(nestedCode, "//{2}BlockStatement/IfStatement");
    assert.deepStrictEqual(nodes.length, 1);
  });

  test("quantifier composes with multiQuery", () => {
    const results = multiQuery(nestedCode, {
      shallow: "//{2}BlockStatement",
      deep: "//{6,}BlockStatement",
    });
    assert.deepStrictEqual(results.shallow.length, 1);
    assert.deepStrictEqual(results.deep.length, 2);
  });

  test("unbounded attribute descendant includes the current node", () => {
    // The Identifier node reached via /:id is a leaf, so an unbounded //:name
    // only finds its own primitive `name` attribute ("a").
    const nodes = query(nestedCode, "/FunctionDeclaration/:id//:name");
    assert.deepStrictEqual(nodes, ["a"]);
  });

  test("bounded attribute descendant excludes the current node", () => {
    const nodes = query(nestedCode, "/FunctionDeclaration/:id//{1,}:name");
    assert.deepStrictEqual(nodes.length, 0);
  });
});
