var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/codegen/code.js
var require_code = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/codegen/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
    var _CodeOrName = class {
    };
    exports._CodeOrName = _CodeOrName;
    exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
    var Name = class extends _CodeOrName {
      constructor(s) {
        super();
        if (!exports.IDENTIFIER.test(s))
          throw new Error("CodeGen: name must be a valid identifier");
        this.str = s;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        return false;
      }
      get names() {
        return { [this.str]: 1 };
      }
    };
    exports.Name = Name;
    var _Code = class extends _CodeOrName {
      constructor(code) {
        super();
        this._items = typeof code === "string" ? [code] : code;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        if (this._items.length > 1)
          return false;
        const item = this._items[0];
        return item === "" || item === '""';
      }
      get str() {
        var _a;
        return (_a = this._str) !== null && _a !== void 0 ? _a : this._str = this._items.reduce((s, c) => `${s}${c}`, "");
      }
      get names() {
        var _a;
        return (_a = this._names) !== null && _a !== void 0 ? _a : this._names = this._items.reduce((names, c) => {
          if (c instanceof Name)
            names[c.str] = (names[c.str] || 0) + 1;
          return names;
        }, {});
      }
    };
    exports._Code = _Code;
    exports.nil = new _Code("");
    function _(strs, ...args) {
      const code = [strs[0]];
      let i = 0;
      while (i < args.length) {
        addCodeArg(code, args[i]);
        code.push(strs[++i]);
      }
      return new _Code(code);
    }
    exports._ = _;
    var plus = new _Code("+");
    function str(strs, ...args) {
      const expr = [safeStringify(strs[0])];
      let i = 0;
      while (i < args.length) {
        expr.push(plus);
        addCodeArg(expr, args[i]);
        expr.push(plus, safeStringify(strs[++i]));
      }
      optimize(expr);
      return new _Code(expr);
    }
    exports.str = str;
    function addCodeArg(code, arg) {
      if (arg instanceof _Code)
        code.push(...arg._items);
      else if (arg instanceof Name)
        code.push(arg);
      else
        code.push(interpolate(arg));
    }
    exports.addCodeArg = addCodeArg;
    function optimize(expr) {
      let i = 1;
      while (i < expr.length - 1) {
        if (expr[i] === plus) {
          const res = mergeExprItems(expr[i - 1], expr[i + 1]);
          if (res !== void 0) {
            expr.splice(i - 1, 3, res);
            continue;
          }
          expr[i++] = "+";
        }
        i++;
      }
    }
    function mergeExprItems(a, b) {
      if (b === '""')
        return a;
      if (a === '""')
        return b;
      if (typeof a == "string") {
        if (b instanceof Name || a[a.length - 1] !== '"')
          return;
        if (typeof b != "string")
          return `${a.slice(0, -1)}${b}"`;
        if (b[0] === '"')
          return a.slice(0, -1) + b.slice(1);
        return;
      }
      if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
        return `"${a}${b.slice(1)}`;
      return;
    }
    function strConcat(c1, c2) {
      return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str`${c1}${c2}`;
    }
    exports.strConcat = strConcat;
    function interpolate(x) {
      return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
    }
    function stringify(x) {
      return new _Code(safeStringify(x));
    }
    exports.stringify = stringify;
    function safeStringify(x) {
      return JSON.stringify(x).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    }
    exports.safeStringify = safeStringify;
    function getProperty(key) {
      return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _`[${key}]`;
    }
    exports.getProperty = getProperty;
    function getEsmExportName(key) {
      if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
        return new _Code(`${key}`);
      }
      throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
    }
    exports.getEsmExportName = getEsmExportName;
    function regexpCode(rx) {
      return new _Code(rx.toString());
    }
    exports.regexpCode = regexpCode;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/codegen/scope.js
var require_scope = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/codegen/scope.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
    var code_1 = require_code();
    var ValueError = class extends Error {
      constructor(name) {
        super(`CodeGen: "code" for ${name} not defined`);
        this.value = name.value;
      }
    };
    var UsedValueState;
    (function(UsedValueState2) {
      UsedValueState2[UsedValueState2["Started"] = 0] = "Started";
      UsedValueState2[UsedValueState2["Completed"] = 1] = "Completed";
    })(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
    exports.varKinds = {
      const: new code_1.Name("const"),
      let: new code_1.Name("let"),
      var: new code_1.Name("var")
    };
    var Scope = class {
      constructor({ prefixes, parent } = {}) {
        this._names = {};
        this._prefixes = prefixes;
        this._parent = parent;
      }
      toName(nameOrPrefix) {
        return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
      }
      name(prefix) {
        return new code_1.Name(this._newName(prefix));
      }
      _newName(prefix) {
        const ng = this._names[prefix] || this._nameGroup(prefix);
        return `${prefix}${ng.index++}`;
      }
      _nameGroup(prefix) {
        var _a, _b;
        if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix)) || this._prefixes && !this._prefixes.has(prefix)) {
          throw new Error(`CodeGen: prefix "${prefix}" is not allowed in this scope`);
        }
        return this._names[prefix] = { prefix, index: 0 };
      }
    };
    exports.Scope = Scope;
    var ValueScopeName = class extends code_1.Name {
      constructor(prefix, nameStr) {
        super(nameStr);
        this.prefix = prefix;
      }
      setValue(value, { property, itemIndex }) {
        this.value = value;
        this.scopePath = (0, code_1._)`.${new code_1.Name(property)}[${itemIndex}]`;
      }
    };
    exports.ValueScopeName = ValueScopeName;
    var line = (0, code_1._)`\n`;
    var ValueScope = class extends Scope {
      constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line : code_1.nil };
      }
      get() {
        return this._scope;
      }
      name(prefix) {
        return new ValueScopeName(prefix, this._newName(prefix));
      }
      value(nameOrPrefix, value) {
        var _a;
        if (value.ref === void 0)
          throw new Error("CodeGen: ref must be passed in value");
        const name = this.toName(nameOrPrefix);
        const { prefix } = name;
        const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
        let vs = this._values[prefix];
        if (vs) {
          const _name = vs.get(valueKey);
          if (_name)
            return _name;
        } else {
          vs = this._values[prefix] = /* @__PURE__ */ new Map();
        }
        vs.set(valueKey, name);
        const s = this._scope[prefix] || (this._scope[prefix] = []);
        const itemIndex = s.length;
        s[itemIndex] = value.ref;
        name.setValue(value, { property: prefix, itemIndex });
        return name;
      }
      getValue(prefix, keyOrRef) {
        const vs = this._values[prefix];
        if (!vs)
          return;
        return vs.get(keyOrRef);
      }
      scopeRefs(scopeName, values = this._values) {
        return this._reduceValues(values, (name) => {
          if (name.scopePath === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return (0, code_1._)`${scopeName}${name.scopePath}`;
        });
      }
      scopeCode(values = this._values, usedValues, getCode) {
        return this._reduceValues(values, (name) => {
          if (name.value === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return name.value.code;
        }, usedValues, getCode);
      }
      _reduceValues(values, valueCode, usedValues = {}, getCode) {
        let code = code_1.nil;
        for (const prefix in values) {
          const vs = values[prefix];
          if (!vs)
            continue;
          const nameSet = usedValues[prefix] = usedValues[prefix] || /* @__PURE__ */ new Map();
          vs.forEach((name) => {
            if (nameSet.has(name))
              return;
            nameSet.set(name, UsedValueState.Started);
            let c = valueCode(name);
            if (c) {
              const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
              code = (0, code_1._)`${code}${def} ${name} = ${c};${this.opts._n}`;
            } else if (c = getCode === null || getCode === void 0 ? void 0 : getCode(name)) {
              code = (0, code_1._)`${code}${c}${this.opts._n}`;
            } else {
              throw new ValueError(name);
            }
            nameSet.set(name, UsedValueState.Completed);
          });
        }
        return code;
      }
    };
    exports.ValueScope = ValueScope;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/codegen/index.js
var require_codegen = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/codegen/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
    var code_1 = require_code();
    var scope_1 = require_scope();
    var code_2 = require_code();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return code_2._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return code_2.str;
    } });
    Object.defineProperty(exports, "strConcat", { enumerable: true, get: function() {
      return code_2.strConcat;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return code_2.nil;
    } });
    Object.defineProperty(exports, "getProperty", { enumerable: true, get: function() {
      return code_2.getProperty;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return code_2.stringify;
    } });
    Object.defineProperty(exports, "regexpCode", { enumerable: true, get: function() {
      return code_2.regexpCode;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return code_2.Name;
    } });
    var scope_2 = require_scope();
    Object.defineProperty(exports, "Scope", { enumerable: true, get: function() {
      return scope_2.Scope;
    } });
    Object.defineProperty(exports, "ValueScope", { enumerable: true, get: function() {
      return scope_2.ValueScope;
    } });
    Object.defineProperty(exports, "ValueScopeName", { enumerable: true, get: function() {
      return scope_2.ValueScopeName;
    } });
    Object.defineProperty(exports, "varKinds", { enumerable: true, get: function() {
      return scope_2.varKinds;
    } });
    exports.operators = {
      GT: new code_1._Code(">"),
      GTE: new code_1._Code(">="),
      LT: new code_1._Code("<"),
      LTE: new code_1._Code("<="),
      EQ: new code_1._Code("==="),
      NEQ: new code_1._Code("!=="),
      NOT: new code_1._Code("!"),
      OR: new code_1._Code("||"),
      AND: new code_1._Code("&&"),
      ADD: new code_1._Code("+")
    };
    var Node = class {
      optimizeNodes() {
        return this;
      }
      optimizeNames(_names, _constants) {
        return this;
      }
    };
    var Def = class extends Node {
      constructor(varKind, name, rhs) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.rhs = rhs;
      }
      render({ es5, _n }) {
        const varKind = es5 ? scope_1.varKinds.var : this.varKind;
        const rhs = this.rhs === void 0 ? "" : ` = ${this.rhs}`;
        return `${varKind} ${this.name}${rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (!names[this.name.str])
          return;
        if (this.rhs)
          this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
      }
    };
    var Assign = class extends Node {
      constructor(lhs, rhs, sideEffects) {
        super();
        this.lhs = lhs;
        this.rhs = rhs;
        this.sideEffects = sideEffects;
      }
      render({ _n }) {
        return `${this.lhs} = ${this.rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
          return;
        this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
        return addExprNames(names, this.rhs);
      }
    };
    var AssignOp = class extends Assign {
      constructor(lhs, op, rhs, sideEffects) {
        super(lhs, rhs, sideEffects);
        this.op = op;
      }
      render({ _n }) {
        return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
      }
    };
    var Label = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        return `${this.label}:` + _n;
      }
    };
    var Break = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        const label = this.label ? ` ${this.label}` : "";
        return `break${label};` + _n;
      }
    };
    var Throw = class extends Node {
      constructor(error) {
        super();
        this.error = error;
      }
      render({ _n }) {
        return `throw ${this.error};` + _n;
      }
      get names() {
        return this.error.names;
      }
    };
    var AnyCode = class extends Node {
      constructor(code) {
        super();
        this.code = code;
      }
      render({ _n }) {
        return `${this.code};` + _n;
      }
      optimizeNodes() {
        return `${this.code}` ? this : void 0;
      }
      optimizeNames(names, constants) {
        this.code = optimizeExpr(this.code, names, constants);
        return this;
      }
      get names() {
        return this.code instanceof code_1._CodeOrName ? this.code.names : {};
      }
    };
    var ParentNode = class extends Node {
      constructor(nodes = []) {
        super();
        this.nodes = nodes;
      }
      render(opts) {
        return this.nodes.reduce((code, n) => code + n.render(opts), "");
      }
      optimizeNodes() {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i].optimizeNodes();
          if (Array.isArray(n))
            nodes.splice(i, 1, ...n);
          else if (n)
            nodes[i] = n;
          else
            nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      optimizeNames(names, constants) {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i];
          if (n.optimizeNames(names, constants))
            continue;
          subtractNames(names, n.names);
          nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      get names() {
        return this.nodes.reduce((names, n) => addNames(names, n.names), {});
      }
    };
    var BlockNode = class extends ParentNode {
      render(opts) {
        return "{" + opts._n + super.render(opts) + "}" + opts._n;
      }
    };
    var Root = class extends ParentNode {
    };
    var Else = class extends BlockNode {
    };
    Else.kind = "else";
    var If = class _If extends BlockNode {
      constructor(condition, nodes) {
        super(nodes);
        this.condition = condition;
      }
      render(opts) {
        let code = `if(${this.condition})` + super.render(opts);
        if (this.else)
          code += "else " + this.else.render(opts);
        return code;
      }
      optimizeNodes() {
        super.optimizeNodes();
        const cond = this.condition;
        if (cond === true)
          return this.nodes;
        let e = this.else;
        if (e) {
          const ns = e.optimizeNodes();
          e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
        }
        if (e) {
          if (cond === false)
            return e instanceof _If ? e : e.nodes;
          if (this.nodes.length)
            return this;
          return new _If(not(cond), e instanceof _If ? [e] : e.nodes);
        }
        if (cond === false || !this.nodes.length)
          return void 0;
        return this;
      }
      optimizeNames(names, constants) {
        var _a;
        this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        if (!(super.optimizeNames(names, constants) || this.else))
          return;
        this.condition = optimizeExpr(this.condition, names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        addExprNames(names, this.condition);
        if (this.else)
          addNames(names, this.else.names);
        return names;
      }
    };
    If.kind = "if";
    var For = class extends BlockNode {
    };
    For.kind = "for";
    var ForLoop = class extends For {
      constructor(iteration) {
        super();
        this.iteration = iteration;
      }
      render(opts) {
        return `for(${this.iteration})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iteration = optimizeExpr(this.iteration, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iteration.names);
      }
    };
    var ForRange = class extends For {
      constructor(varKind, name, from, to) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.from = from;
        this.to = to;
      }
      render(opts) {
        const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
        const { name, from, to } = this;
        return `for(${varKind} ${name}=${from}; ${name}<${to}; ${name}++)` + super.render(opts);
      }
      get names() {
        const names = addExprNames(super.names, this.from);
        return addExprNames(names, this.to);
      }
    };
    var ForIter = class extends For {
      constructor(loop, varKind, name, iterable) {
        super();
        this.loop = loop;
        this.varKind = varKind;
        this.name = name;
        this.iterable = iterable;
      }
      render(opts) {
        return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iterable = optimizeExpr(this.iterable, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iterable.names);
      }
    };
    var Func = class extends BlockNode {
      constructor(name, args, async) {
        super();
        this.name = name;
        this.args = args;
        this.async = async;
      }
      render(opts) {
        const _async = this.async ? "async " : "";
        return `${_async}function ${this.name}(${this.args})` + super.render(opts);
      }
    };
    Func.kind = "func";
    var Return = class extends ParentNode {
      render(opts) {
        return "return " + super.render(opts);
      }
    };
    Return.kind = "return";
    var Try = class extends BlockNode {
      render(opts) {
        let code = "try" + super.render(opts);
        if (this.catch)
          code += this.catch.render(opts);
        if (this.finally)
          code += this.finally.render(opts);
        return code;
      }
      optimizeNodes() {
        var _a, _b;
        super.optimizeNodes();
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
        return this;
      }
      optimizeNames(names, constants) {
        var _a, _b;
        super.optimizeNames(names, constants);
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        if (this.catch)
          addNames(names, this.catch.names);
        if (this.finally)
          addNames(names, this.finally.names);
        return names;
      }
    };
    var Catch = class extends BlockNode {
      constructor(error) {
        super();
        this.error = error;
      }
      render(opts) {
        return `catch(${this.error})` + super.render(opts);
      }
    };
    Catch.kind = "catch";
    var Finally = class extends BlockNode {
      render(opts) {
        return "finally" + super.render(opts);
      }
    };
    Finally.kind = "finally";
    var CodeGen = class {
      constructor(extScope, opts = {}) {
        this._values = {};
        this._blockStarts = [];
        this._constants = {};
        this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
        this._extScope = extScope;
        this._scope = new scope_1.Scope({ parent: extScope });
        this._nodes = [new Root()];
      }
      toString() {
        return this._root.render(this.opts);
      }
      // returns unique name in the internal scope
      name(prefix) {
        return this._scope.name(prefix);
      }
      // reserves unique name in the external scope
      scopeName(prefix) {
        return this._extScope.name(prefix);
      }
      // reserves unique name in the external scope and assigns value to it
      scopeValue(prefixOrName, value) {
        const name = this._extScope.value(prefixOrName, value);
        const vs = this._values[name.prefix] || (this._values[name.prefix] = /* @__PURE__ */ new Set());
        vs.add(name);
        return name;
      }
      getScopeValue(prefix, keyOrRef) {
        return this._extScope.getValue(prefix, keyOrRef);
      }
      // return code that assigns values in the external scope to the names that are used internally
      // (same names that were returned by gen.scopeName or gen.scopeValue)
      scopeRefs(scopeName) {
        return this._extScope.scopeRefs(scopeName, this._values);
      }
      scopeCode() {
        return this._extScope.scopeCode(this._values);
      }
      _def(varKind, nameOrPrefix, rhs, constant) {
        const name = this._scope.toName(nameOrPrefix);
        if (rhs !== void 0 && constant)
          this._constants[name.str] = rhs;
        this._leafNode(new Def(varKind, name, rhs));
        return name;
      }
      // `const` declaration (`var` in es5 mode)
      const(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
      }
      // `let` declaration with optional assignment (`var` in es5 mode)
      let(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
      }
      // `var` declaration with optional assignment
      var(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
      }
      // assignment code
      assign(lhs, rhs, sideEffects) {
        return this._leafNode(new Assign(lhs, rhs, sideEffects));
      }
      // `+=` code
      add(lhs, rhs) {
        return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
      }
      // appends passed SafeExpr to code or executes Block
      code(c) {
        if (typeof c == "function")
          c();
        else if (c !== code_1.nil)
          this._leafNode(new AnyCode(c));
        return this;
      }
      // returns code for object literal for the passed argument list of key-value pairs
      object(...keyValues) {
        const code = ["{"];
        for (const [key, value] of keyValues) {
          if (code.length > 1)
            code.push(",");
          code.push(key);
          if (key !== value || this.opts.es5) {
            code.push(":");
            (0, code_1.addCodeArg)(code, value);
          }
        }
        code.push("}");
        return new code_1._Code(code);
      }
      // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
      if(condition, thenBody, elseBody) {
        this._blockNode(new If(condition));
        if (thenBody && elseBody) {
          this.code(thenBody).else().code(elseBody).endIf();
        } else if (thenBody) {
          this.code(thenBody).endIf();
        } else if (elseBody) {
          throw new Error('CodeGen: "else" body without "then" body');
        }
        return this;
      }
      // `else if` clause - invalid without `if` or after `else` clauses
      elseIf(condition) {
        return this._elseNode(new If(condition));
      }
      // `else` clause - only valid after `if` or `else if` clauses
      else() {
        return this._elseNode(new Else());
      }
      // end `if` statement (needed if gen.if was used only with condition)
      endIf() {
        return this._endBlockNode(If, Else);
      }
      _for(node, forBody) {
        this._blockNode(node);
        if (forBody)
          this.code(forBody).endFor();
        return this;
      }
      // a generic `for` clause (or statement if `forBody` is passed)
      for(iteration, forBody) {
        return this._for(new ForLoop(iteration), forBody);
      }
      // `for` statement for a range of values
      forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForRange(varKind, name, from, to), () => forBody(name));
      }
      // `for-of` statement (in es5 mode replace with a normal for loop)
      forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
        const name = this._scope.toName(nameOrPrefix);
        if (this.opts.es5) {
          const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
          return this.forRange("_i", 0, (0, code_1._)`${arr}.length`, (i) => {
            this.var(name, (0, code_1._)`${arr}[${i}]`);
            forBody(name);
          });
        }
        return this._for(new ForIter("of", varKind, name, iterable), () => forBody(name));
      }
      // `for-in` statement.
      // With option `ownProperties` replaced with a `for-of` loop for object keys
      forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
        if (this.opts.ownProperties) {
          return this.forOf(nameOrPrefix, (0, code_1._)`Object.keys(${obj})`, forBody);
        }
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForIter("in", varKind, name, obj), () => forBody(name));
      }
      // end `for` loop
      endFor() {
        return this._endBlockNode(For);
      }
      // `label` statement
      label(label) {
        return this._leafNode(new Label(label));
      }
      // `break` statement
      break(label) {
        return this._leafNode(new Break(label));
      }
      // `return` statement
      return(value) {
        const node = new Return();
        this._blockNode(node);
        this.code(value);
        if (node.nodes.length !== 1)
          throw new Error('CodeGen: "return" should have one node');
        return this._endBlockNode(Return);
      }
      // `try` statement
      try(tryBody, catchCode, finallyCode) {
        if (!catchCode && !finallyCode)
          throw new Error('CodeGen: "try" without "catch" and "finally"');
        const node = new Try();
        this._blockNode(node);
        this.code(tryBody);
        if (catchCode) {
          const error = this.name("e");
          this._currNode = node.catch = new Catch(error);
          catchCode(error);
        }
        if (finallyCode) {
          this._currNode = node.finally = new Finally();
          this.code(finallyCode);
        }
        return this._endBlockNode(Catch, Finally);
      }
      // `throw` statement
      throw(error) {
        return this._leafNode(new Throw(error));
      }
      // start self-balancing block
      block(body, nodeCount) {
        this._blockStarts.push(this._nodes.length);
        if (body)
          this.code(body).endBlock(nodeCount);
        return this;
      }
      // end the current self-balancing block
      endBlock(nodeCount) {
        const len = this._blockStarts.pop();
        if (len === void 0)
          throw new Error("CodeGen: not in self-balancing block");
        const toClose = this._nodes.length - len;
        if (toClose < 0 || nodeCount !== void 0 && toClose !== nodeCount) {
          throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
        }
        this._nodes.length = len;
        return this;
      }
      // `function` heading (or definition if funcBody is passed)
      func(name, args = code_1.nil, async, funcBody) {
        this._blockNode(new Func(name, args, async));
        if (funcBody)
          this.code(funcBody).endFunc();
        return this;
      }
      // end function definition
      endFunc() {
        return this._endBlockNode(Func);
      }
      optimize(n = 1) {
        while (n-- > 0) {
          this._root.optimizeNodes();
          this._root.optimizeNames(this._root.names, this._constants);
        }
      }
      _leafNode(node) {
        this._currNode.nodes.push(node);
        return this;
      }
      _blockNode(node) {
        this._currNode.nodes.push(node);
        this._nodes.push(node);
      }
      _endBlockNode(N1, N2) {
        const n = this._currNode;
        if (n instanceof N1 || N2 && n instanceof N2) {
          this._nodes.pop();
          return this;
        }
        throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
      }
      _elseNode(node) {
        const n = this._currNode;
        if (!(n instanceof If)) {
          throw new Error('CodeGen: "else" without "if"');
        }
        this._currNode = n.else = node;
        return this;
      }
      get _root() {
        return this._nodes[0];
      }
      get _currNode() {
        const ns = this._nodes;
        return ns[ns.length - 1];
      }
      set _currNode(node) {
        const ns = this._nodes;
        ns[ns.length - 1] = node;
      }
    };
    exports.CodeGen = CodeGen;
    function addNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) + (from[n] || 0);
      return names;
    }
    function addExprNames(names, from) {
      return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
    }
    function optimizeExpr(expr, names, constants) {
      if (expr instanceof code_1.Name)
        return replaceName(expr);
      if (!canOptimize(expr))
        return expr;
      return new code_1._Code(expr._items.reduce((items, c) => {
        if (c instanceof code_1.Name)
          c = replaceName(c);
        if (c instanceof code_1._Code)
          items.push(...c._items);
        else
          items.push(c);
        return items;
      }, []));
      function replaceName(n) {
        const c = constants[n.str];
        if (c === void 0 || names[n.str] !== 1)
          return n;
        delete names[n.str];
        return c;
      }
      function canOptimize(e) {
        return e instanceof code_1._Code && e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== void 0);
      }
    }
    function subtractNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) - (from[n] || 0);
    }
    function not(x) {
      return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._)`!${par(x)}`;
    }
    exports.not = not;
    var andCode = mappend(exports.operators.AND);
    function and(...args) {
      return args.reduce(andCode);
    }
    exports.and = and;
    var orCode = mappend(exports.operators.OR);
    function or(...args) {
      return args.reduce(orCode);
    }
    exports.or = or;
    function mappend(op) {
      return (x, y) => x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._)`${par(x)} ${op} ${par(y)}`;
    }
    function par(x) {
      return x instanceof code_1.Name ? x : (0, code_1._)`(${x})`;
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/util.js
var require_util = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/util.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
    var codegen_1 = require_codegen();
    var code_1 = require_code();
    function toHash(arr) {
      const hash2 = {};
      for (const item of arr)
        hash2[item] = true;
      return hash2;
    }
    exports.toHash = toHash;
    function alwaysValidSchema(it, schema) {
      if (typeof schema == "boolean")
        return schema;
      if (Object.keys(schema).length === 0)
        return true;
      checkUnknownRules(it, schema);
      return !schemaHasRules(schema, it.self.RULES.all);
    }
    exports.alwaysValidSchema = alwaysValidSchema;
    function checkUnknownRules(it, schema = it.schema) {
      const { opts, self } = it;
      if (!opts.strictSchema)
        return;
      if (typeof schema === "boolean")
        return;
      const rules = self.RULES.keywords;
      for (const key in schema) {
        if (!rules[key])
          checkStrictMode(it, `unknown keyword: "${key}"`);
      }
    }
    exports.checkUnknownRules = checkUnknownRules;
    function schemaHasRules(schema, rules) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (rules[key])
          return true;
      return false;
    }
    exports.schemaHasRules = schemaHasRules;
    function schemaHasRulesButRef(schema, RULES) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (key !== "$ref" && RULES.all[key])
          return true;
      return false;
    }
    exports.schemaHasRulesButRef = schemaHasRulesButRef;
    function schemaRefOrVal({ topSchemaRef, schemaPath }, schema, keyword, $data) {
      if (!$data) {
        if (typeof schema == "number" || typeof schema == "boolean")
          return schema;
        if (typeof schema == "string")
          return (0, codegen_1._)`${schema}`;
      }
      return (0, codegen_1._)`${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
    }
    exports.schemaRefOrVal = schemaRefOrVal;
    function unescapeFragment(str) {
      return unescapeJsonPointer(decodeURIComponent(str));
    }
    exports.unescapeFragment = unescapeFragment;
    function escapeFragment(str) {
      return encodeURIComponent(escapeJsonPointer(str));
    }
    exports.escapeFragment = escapeFragment;
    function escapeJsonPointer(str) {
      if (typeof str == "number")
        return `${str}`;
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports.escapeJsonPointer = escapeJsonPointer;
    function unescapeJsonPointer(str) {
      return str.replace(/~1/g, "/").replace(/~0/g, "~");
    }
    exports.unescapeJsonPointer = unescapeJsonPointer;
    function eachItem(xs, f) {
      if (Array.isArray(xs)) {
        for (const x of xs)
          f(x);
      } else {
        f(xs);
      }
    }
    exports.eachItem = eachItem;
    function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName }) {
      return (gen, from, to, toName) => {
        const res = to === void 0 ? from : to instanceof codegen_1.Name ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to) : from instanceof codegen_1.Name ? (mergeToName(gen, to, from), from) : mergeValues(from, to);
        return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
      };
    }
    exports.mergeEvaluated = {
      props: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => {
          gen.if((0, codegen_1._)`${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._)`${to} || {}`).code((0, codegen_1._)`Object.assign(${to}, ${from})`));
        }),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => {
          if (from === true) {
            gen.assign(to, true);
          } else {
            gen.assign(to, (0, codegen_1._)`${to} || {}`);
            setEvaluated(gen, to, from);
          }
        }),
        mergeValues: (from, to) => from === true ? true : { ...from, ...to },
        resultToName: evaluatedPropsToName
      }),
      items: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._)`${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._)`${to} > ${from} ? ${to} : ${from}`)),
        mergeValues: (from, to) => from === true ? true : Math.max(from, to),
        resultToName: (gen, items) => gen.var("items", items)
      })
    };
    function evaluatedPropsToName(gen, ps) {
      if (ps === true)
        return gen.var("props", true);
      const props = gen.var("props", (0, codegen_1._)`{}`);
      if (ps !== void 0)
        setEvaluated(gen, props, ps);
      return props;
    }
    exports.evaluatedPropsToName = evaluatedPropsToName;
    function setEvaluated(gen, props, ps) {
      Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._)`${props}${(0, codegen_1.getProperty)(p)}`, true));
    }
    exports.setEvaluated = setEvaluated;
    var snippets = {};
    function useFunc(gen, f) {
      return gen.scopeValue("func", {
        ref: f,
        code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code))
      });
    }
    exports.useFunc = useFunc;
    var Type;
    (function(Type2) {
      Type2[Type2["Num"] = 0] = "Num";
      Type2[Type2["Str"] = 1] = "Str";
    })(Type || (exports.Type = Type = {}));
    function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
      if (dataProp instanceof codegen_1.Name) {
        const isNumber = dataPropType === Type.Num;
        return jsPropertySyntax ? isNumber ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
      }
      return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
    }
    exports.getErrorPath = getErrorPath;
    function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
      if (!mode)
        return;
      msg = `strict mode: ${msg}`;
      if (mode === true)
        throw new Error(msg);
      it.self.logger.warn(msg);
    }
    exports.checkStrictMode = checkStrictMode;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/names.js
var require_names = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/names.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var names = {
      // validation function arguments
      data: new codegen_1.Name("data"),
      // data passed to validation function
      // args passed from referencing schema
      valCxt: new codegen_1.Name("valCxt"),
      // validation/data context - should not be used directly, it is destructured to the names below
      instancePath: new codegen_1.Name("instancePath"),
      parentData: new codegen_1.Name("parentData"),
      parentDataProperty: new codegen_1.Name("parentDataProperty"),
      rootData: new codegen_1.Name("rootData"),
      // root data - same as the data passed to the first/top validation function
      dynamicAnchors: new codegen_1.Name("dynamicAnchors"),
      // used to support recursiveRef and dynamicRef
      // function scoped variables
      vErrors: new codegen_1.Name("vErrors"),
      // null or array of validation errors
      errors: new codegen_1.Name("errors"),
      // counter of validation errors
      this: new codegen_1.Name("this"),
      // "globals"
      self: new codegen_1.Name("self"),
      scope: new codegen_1.Name("scope"),
      // JTD serialize/parse name for JSON string and position
      json: new codegen_1.Name("json"),
      jsonPos: new codegen_1.Name("jsonPos"),
      jsonLen: new codegen_1.Name("jsonLen"),
      jsonPart: new codegen_1.Name("jsonPart")
    };
    exports.default = names;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/errors.js
var require_errors = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    exports.keywordError = {
      message: ({ keyword }) => (0, codegen_1.str)`must pass "${keyword}" keyword validation`
    };
    exports.keyword$DataError = {
      message: ({ keyword, schemaType }) => schemaType ? (0, codegen_1.str)`"${keyword}" keyword must be ${schemaType} ($data)` : (0, codegen_1.str)`"${keyword}" keyword is invalid ($data)`
    };
    function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : compositeRule || allErrors) {
        addError(gen, errObj);
      } else {
        returnErrors(it, (0, codegen_1._)`[${errObj}]`);
      }
    }
    exports.reportError = reportError;
    function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      addError(gen, errObj);
      if (!(compositeRule || allErrors)) {
        returnErrors(it, names_1.default.vErrors);
      }
    }
    exports.reportExtraError = reportExtraError;
    function resetErrorsCount(gen, errsCount) {
      gen.assign(names_1.default.errors, errsCount);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._)`${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
    }
    exports.resetErrorsCount = resetErrorsCount;
    function extendErrors({ gen, keyword, schemaValue, data, errsCount, it }) {
      if (errsCount === void 0)
        throw new Error("ajv implementation error");
      const err = gen.name("err");
      gen.forRange("i", errsCount, names_1.default.errors, (i) => {
        gen.const(err, (0, codegen_1._)`${names_1.default.vErrors}[${i}]`);
        gen.if((0, codegen_1._)`${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._)`${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
        gen.assign((0, codegen_1._)`${err}.schemaPath`, (0, codegen_1.str)`${it.errSchemaPath}/${keyword}`);
        if (it.opts.verbose) {
          gen.assign((0, codegen_1._)`${err}.schema`, schemaValue);
          gen.assign((0, codegen_1._)`${err}.data`, data);
        }
      });
    }
    exports.extendErrors = extendErrors;
    function addError(gen, errObj) {
      const err = gen.const("err", errObj);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._)`[${err}]`), (0, codegen_1._)`${names_1.default.vErrors}.push(${err})`);
      gen.code((0, codegen_1._)`${names_1.default.errors}++`);
    }
    function returnErrors(it, errs) {
      const { gen, validateName, schemaEnv } = it;
      if (schemaEnv.$async) {
        gen.throw((0, codegen_1._)`new ${it.ValidationError}(${errs})`);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, errs);
        gen.return(false);
      }
    }
    var E = {
      keyword: new codegen_1.Name("keyword"),
      schemaPath: new codegen_1.Name("schemaPath"),
      // also used in JTD errors
      params: new codegen_1.Name("params"),
      propertyName: new codegen_1.Name("propertyName"),
      message: new codegen_1.Name("message"),
      schema: new codegen_1.Name("schema"),
      parentSchema: new codegen_1.Name("parentSchema")
    };
    function errorObjectCode(cxt, error, errorPaths) {
      const { createErrors } = cxt.it;
      if (createErrors === false)
        return (0, codegen_1._)`{}`;
      return errorObject(cxt, error, errorPaths);
    }
    function errorObject(cxt, error, errorPaths = {}) {
      const { gen, it } = cxt;
      const keyValues = [
        errorInstancePath(it, errorPaths),
        errorSchemaPath(cxt, errorPaths)
      ];
      extraErrorProps(cxt, error, keyValues);
      return gen.object(...keyValues);
    }
    function errorInstancePath({ errorPath }, { instancePath }) {
      const instPath = instancePath ? (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}` : errorPath;
      return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
    }
    function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
      let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str)`${errSchemaPath}/${keyword}`;
      if (schemaPath) {
        schPath = (0, codegen_1.str)`${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
      }
      return [E.schemaPath, schPath];
    }
    function extraErrorProps(cxt, { params, message }, keyValues) {
      const { keyword, data, schemaValue, it } = cxt;
      const { opts, propertyName, topSchemaRef, schemaPath } = it;
      keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._)`{}`]);
      if (opts.messages) {
        keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
      }
      if (opts.verbose) {
        keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._)`${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
      }
      if (propertyName)
        keyValues.push([E.propertyName, propertyName]);
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/boolSchema.js
var require_boolSchema = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/boolSchema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var boolError = {
      message: "boolean schema is false"
    };
    function topBoolOrEmptySchema(it) {
      const { gen, schema, validateName } = it;
      if (schema === false) {
        falseSchemaError(it, false);
      } else if (typeof schema == "object" && schema.$async === true) {
        gen.return(names_1.default.data);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, null);
        gen.return(true);
      }
    }
    exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
    function boolOrEmptySchema(it, valid) {
      const { gen, schema } = it;
      if (schema === false) {
        gen.var(valid, false);
        falseSchemaError(it);
      } else {
        gen.var(valid, true);
      }
    }
    exports.boolOrEmptySchema = boolOrEmptySchema;
    function falseSchemaError(it, overrideAllErrors) {
      const { gen, data } = it;
      const cxt = {
        gen,
        keyword: "false schema",
        data,
        schema: false,
        schemaCode: false,
        schemaValue: false,
        params: {},
        it
      };
      (0, errors_1.reportError)(cxt, boolError, void 0, overrideAllErrors);
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/rules.js
var require_rules = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/rules.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getRules = exports.isJSONType = void 0;
    var _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
    var jsonTypes = new Set(_jsonTypes);
    function isJSONType(x) {
      return typeof x == "string" && jsonTypes.has(x);
    }
    exports.isJSONType = isJSONType;
    function getRules() {
      const groups = {
        number: { type: "number", rules: [] },
        string: { type: "string", rules: [] },
        array: { type: "array", rules: [] },
        object: { type: "object", rules: [] }
      };
      return {
        types: { ...groups, integer: true, boolean: true, null: true },
        rules: [{ rules: [] }, groups.number, groups.string, groups.array, groups.object],
        post: { rules: [] },
        all: {},
        keywords: {}
      };
    }
    exports.getRules = getRules;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/applicability.js
var require_applicability = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/applicability.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
    function schemaHasRulesForType({ schema, self }, type) {
      const group = self.RULES.types[type];
      return group && group !== true && shouldUseGroup(schema, group);
    }
    exports.schemaHasRulesForType = schemaHasRulesForType;
    function shouldUseGroup(schema, group) {
      return group.rules.some((rule) => shouldUseRule(schema, rule));
    }
    exports.shouldUseGroup = shouldUseGroup;
    function shouldUseRule(schema, rule) {
      var _a;
      return schema[rule.keyword] !== void 0 || ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema[kwd] !== void 0));
    }
    exports.shouldUseRule = shouldUseRule;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/dataType.js
var require_dataType = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/dataType.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
    var rules_1 = require_rules();
    var applicability_1 = require_applicability();
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var DataType;
    (function(DataType2) {
      DataType2[DataType2["Correct"] = 0] = "Correct";
      DataType2[DataType2["Wrong"] = 1] = "Wrong";
    })(DataType || (exports.DataType = DataType = {}));
    function getSchemaTypes(schema) {
      const types = getJSONTypes(schema.type);
      const hasNull = types.includes("null");
      if (hasNull) {
        if (schema.nullable === false)
          throw new Error("type: null contradicts nullable: false");
      } else {
        if (!types.length && schema.nullable !== void 0) {
          throw new Error('"nullable" cannot be used without "type"');
        }
        if (schema.nullable === true)
          types.push("null");
      }
      return types;
    }
    exports.getSchemaTypes = getSchemaTypes;
    function getJSONTypes(ts) {
      const types = Array.isArray(ts) ? ts : ts ? [ts] : [];
      if (types.every(rules_1.isJSONType))
        return types;
      throw new Error("type must be JSONType or JSONType[]: " + types.join(","));
    }
    exports.getJSONTypes = getJSONTypes;
    function coerceAndCheckDataType(it, types) {
      const { gen, data, opts } = it;
      const coerceTo = coerceToTypes(types, opts.coerceTypes);
      const checkTypes = types.length > 0 && !(coerceTo.length === 0 && types.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types[0]));
      if (checkTypes) {
        const wrongType = checkDataTypes(types, data, opts.strictNumbers, DataType.Wrong);
        gen.if(wrongType, () => {
          if (coerceTo.length)
            coerceData(it, types, coerceTo);
          else
            reportTypeError(it);
        });
      }
      return checkTypes;
    }
    exports.coerceAndCheckDataType = coerceAndCheckDataType;
    var COERCIBLE = /* @__PURE__ */ new Set(["string", "number", "integer", "boolean", "null"]);
    function coerceToTypes(types, coerceTypes) {
      return coerceTypes ? types.filter((t) => COERCIBLE.has(t) || coerceTypes === "array" && t === "array") : [];
    }
    function coerceData(it, types, coerceTo) {
      const { gen, data, opts } = it;
      const dataType = gen.let("dataType", (0, codegen_1._)`typeof ${data}`);
      const coerced = gen.let("coerced", (0, codegen_1._)`undefined`);
      if (opts.coerceTypes === "array") {
        gen.if((0, codegen_1._)`${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen.assign(data, (0, codegen_1._)`${data}[0]`).assign(dataType, (0, codegen_1._)`typeof ${data}`).if(checkDataTypes(types, data, opts.strictNumbers), () => gen.assign(coerced, data)));
      }
      gen.if((0, codegen_1._)`${coerced} !== undefined`);
      for (const t of coerceTo) {
        if (COERCIBLE.has(t) || t === "array" && opts.coerceTypes === "array") {
          coerceSpecificType(t);
        }
      }
      gen.else();
      reportTypeError(it);
      gen.endIf();
      gen.if((0, codegen_1._)`${coerced} !== undefined`, () => {
        gen.assign(data, coerced);
        assignParentData(it, coerced);
      });
      function coerceSpecificType(t) {
        switch (t) {
          case "string":
            gen.elseIf((0, codegen_1._)`${dataType} == "number" || ${dataType} == "boolean"`).assign(coerced, (0, codegen_1._)`"" + ${data}`).elseIf((0, codegen_1._)`${data} === null`).assign(coerced, (0, codegen_1._)`""`);
            return;
          case "number":
            gen.elseIf((0, codegen_1._)`${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "integer":
            gen.elseIf((0, codegen_1._)`${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "boolean":
            gen.elseIf((0, codegen_1._)`${data} === "false" || ${data} === 0 || ${data} === null`).assign(coerced, false).elseIf((0, codegen_1._)`${data} === "true" || ${data} === 1`).assign(coerced, true);
            return;
          case "null":
            gen.elseIf((0, codegen_1._)`${data} === "" || ${data} === 0 || ${data} === false`);
            gen.assign(coerced, null);
            return;
          case "array":
            gen.elseIf((0, codegen_1._)`${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`).assign(coerced, (0, codegen_1._)`[${data}]`);
        }
      }
    }
    function assignParentData({ gen, parentData, parentDataProperty }, expr) {
      gen.if((0, codegen_1._)`${parentData} !== undefined`, () => gen.assign((0, codegen_1._)`${parentData}[${parentDataProperty}]`, expr));
    }
    function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
      const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
      let cond;
      switch (dataType) {
        case "null":
          return (0, codegen_1._)`${data} ${EQ} null`;
        case "array":
          cond = (0, codegen_1._)`Array.isArray(${data})`;
          break;
        case "object":
          cond = (0, codegen_1._)`${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
          break;
        case "integer":
          cond = numCond((0, codegen_1._)`!(${data} % 1) && !isNaN(${data})`);
          break;
        case "number":
          cond = numCond();
          break;
        default:
          return (0, codegen_1._)`typeof ${data} ${EQ} ${dataType}`;
      }
      return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
      function numCond(_cond = codegen_1.nil) {
        return (0, codegen_1.and)((0, codegen_1._)`typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._)`isFinite(${data})` : codegen_1.nil);
      }
    }
    exports.checkDataType = checkDataType;
    function checkDataTypes(dataTypes, data, strictNums, correct) {
      if (dataTypes.length === 1) {
        return checkDataType(dataTypes[0], data, strictNums, correct);
      }
      let cond;
      const types = (0, util_1.toHash)(dataTypes);
      if (types.array && types.object) {
        const notObj = (0, codegen_1._)`typeof ${data} != "object"`;
        cond = types.null ? notObj : (0, codegen_1._)`!${data} || ${notObj}`;
        delete types.null;
        delete types.array;
        delete types.object;
      } else {
        cond = codegen_1.nil;
      }
      if (types.number)
        delete types.integer;
      for (const t in types)
        cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
      return cond;
    }
    exports.checkDataTypes = checkDataTypes;
    var typeError = {
      message: ({ schema }) => `must be ${schema}`,
      params: ({ schema, schemaValue }) => typeof schema == "string" ? (0, codegen_1._)`{type: ${schema}}` : (0, codegen_1._)`{type: ${schemaValue}}`
    };
    function reportTypeError(it) {
      const cxt = getTypeErrorContext(it);
      (0, errors_1.reportError)(cxt, typeError);
    }
    exports.reportTypeError = reportTypeError;
    function getTypeErrorContext(it) {
      const { gen, data, schema } = it;
      const schemaCode = (0, util_1.schemaRefOrVal)(it, schema, "type");
      return {
        gen,
        keyword: "type",
        data,
        schema: schema.type,
        schemaCode,
        schemaValue: schemaCode,
        parentSchema: schema,
        params: {},
        it
      };
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/defaults.js
var require_defaults = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/defaults.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.assignDefaults = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function assignDefaults(it, ty) {
      const { properties, items } = it.schema;
      if (ty === "object" && properties) {
        for (const key in properties) {
          assignDefault(it, key, properties[key].default);
        }
      } else if (ty === "array" && Array.isArray(items)) {
        items.forEach((sch, i) => assignDefault(it, i, sch.default));
      }
    }
    exports.assignDefaults = assignDefaults;
    function assignDefault(it, prop, defaultValue) {
      const { gen, compositeRule, data, opts } = it;
      if (defaultValue === void 0)
        return;
      const childData = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(prop)}`;
      if (compositeRule) {
        (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
        return;
      }
      let condition = (0, codegen_1._)`${childData} === undefined`;
      if (opts.useDefaults === "empty") {
        condition = (0, codegen_1._)`${condition} || ${childData} === null || ${childData} === ""`;
      }
      gen.if(condition, (0, codegen_1._)`${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/code.js
var require_code2 = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var util_2 = require_util();
    function checkReportMissingProp(cxt, prop) {
      const { gen, data, it } = cxt;
      gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
        cxt.setParams({ missingProperty: (0, codegen_1._)`${prop}` }, true);
        cxt.error();
      });
    }
    exports.checkReportMissingProp = checkReportMissingProp;
    function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
      return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._)`${missing} = ${prop}`)));
    }
    exports.checkMissingProp = checkMissingProp;
    function reportMissingProp(cxt, missing) {
      cxt.setParams({ missingProperty: missing }, true);
      cxt.error();
    }
    exports.reportMissingProp = reportMissingProp;
    function hasPropFunc(gen) {
      return gen.scopeValue("func", {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        ref: Object.prototype.hasOwnProperty,
        code: (0, codegen_1._)`Object.prototype.hasOwnProperty`
      });
    }
    exports.hasPropFunc = hasPropFunc;
    function isOwnProperty(gen, data, property) {
      return (0, codegen_1._)`${hasPropFunc(gen)}.call(${data}, ${property})`;
    }
    exports.isOwnProperty = isOwnProperty;
    function propertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
      return ownProperties ? (0, codegen_1._)`${cond} && ${isOwnProperty(gen, data, property)}` : cond;
    }
    exports.propertyInData = propertyInData;
    function noPropertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} === undefined`;
      return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
    }
    exports.noPropertyInData = noPropertyInData;
    function allSchemaProperties(schemaMap) {
      return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
    }
    exports.allSchemaProperties = allSchemaProperties;
    function schemaProperties(it, schemaMap) {
      return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
    }
    exports.schemaProperties = schemaProperties;
    function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context, passSchema) {
      const dataAndSchema = passSchema ? (0, codegen_1._)`${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
      const valCxt = [
        [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
        [names_1.default.parentData, it.parentData],
        [names_1.default.parentDataProperty, it.parentDataProperty],
        [names_1.default.rootData, names_1.default.rootData]
      ];
      if (it.opts.dynamicRef)
        valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
      const args = (0, codegen_1._)`${dataAndSchema}, ${gen.object(...valCxt)}`;
      return context !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context}, ${args})` : (0, codegen_1._)`${func}(${args})`;
    }
    exports.callValidateCode = callValidateCode;
    var newRegExp = (0, codegen_1._)`new RegExp`;
    function usePattern({ gen, it: { opts } }, pattern) {
      const u = opts.unicodeRegExp ? "u" : "";
      const { regExp } = opts.code;
      const rx = regExp(pattern, u);
      return gen.scopeValue("pattern", {
        key: rx.toString(),
        ref: rx,
        code: (0, codegen_1._)`${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`
      });
    }
    exports.usePattern = usePattern;
    function validateArray(cxt) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      if (it.allErrors) {
        const validArr = gen.let("valid", true);
        validateItems(() => gen.assign(validArr, false));
        return validArr;
      }
      gen.var(valid, true);
      validateItems(() => gen.break());
      return valid;
      function validateItems(notValid) {
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        gen.forRange("i", 0, len, (i) => {
          cxt.subschema({
            keyword,
            dataProp: i,
            dataPropType: util_1.Type.Num
          }, valid);
          gen.if((0, codegen_1.not)(valid), notValid);
        });
      }
    }
    exports.validateArray = validateArray;
    function validateUnion(cxt) {
      const { gen, schema, keyword, it } = cxt;
      if (!Array.isArray(schema))
        throw new Error("ajv implementation error");
      const alwaysValid = schema.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
      if (alwaysValid && !it.opts.unevaluated)
        return;
      const valid = gen.let("valid", false);
      const schValid = gen.name("_valid");
      gen.block(() => schema.forEach((_sch, i) => {
        const schCxt = cxt.subschema({
          keyword,
          schemaProp: i,
          compositeRule: true
        }, schValid);
        gen.assign(valid, (0, codegen_1._)`${valid} || ${schValid}`);
        const merged = cxt.mergeValidEvaluated(schCxt, schValid);
        if (!merged)
          gen.if((0, codegen_1.not)(valid));
      }));
      cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
    }
    exports.validateUnion = validateUnion;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/keyword.js
var require_keyword = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/keyword.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var code_1 = require_code2();
    var errors_1 = require_errors();
    function macroKeywordCode(cxt, def) {
      const { gen, keyword, schema, parentSchema, it } = cxt;
      const macroSchema = def.macro.call(it.self, schema, parentSchema, it);
      const schemaRef = useKeyword(gen, keyword, macroSchema);
      if (it.opts.validateSchema !== false)
        it.self.validateSchema(macroSchema, true);
      const valid = gen.name("valid");
      cxt.subschema({
        schema: macroSchema,
        schemaPath: codegen_1.nil,
        errSchemaPath: `${it.errSchemaPath}/${keyword}`,
        topSchemaRef: schemaRef,
        compositeRule: true
      }, valid);
      cxt.pass(valid, () => cxt.error(true));
    }
    exports.macroKeywordCode = macroKeywordCode;
    function funcKeywordCode(cxt, def) {
      var _a;
      const { gen, keyword, schema, parentSchema, $data, it } = cxt;
      checkAsyncKeyword(it, def);
      const validate = !$data && def.compile ? def.compile.call(it.self, schema, parentSchema, it) : def.validate;
      const validateRef = useKeyword(gen, keyword, validate);
      const valid = gen.let("valid");
      cxt.block$data(valid, validateKeyword);
      cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
      function validateKeyword() {
        if (def.errors === false) {
          assignValid();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => cxt.error());
        } else {
          const ruleErrs = def.async ? validateAsync() : validateSync();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => addErrs(cxt, ruleErrs));
        }
      }
      function validateAsync() {
        const ruleErrs = gen.let("ruleErrs", null);
        gen.try(() => assignValid((0, codegen_1._)`await `), (e) => gen.assign(valid, false).if((0, codegen_1._)`${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._)`${e}.errors`), () => gen.throw(e)));
        return ruleErrs;
      }
      function validateSync() {
        const validateErrs = (0, codegen_1._)`${validateRef}.errors`;
        gen.assign(validateErrs, null);
        assignValid(codegen_1.nil);
        return validateErrs;
      }
      function assignValid(_await = def.async ? (0, codegen_1._)`await ` : codegen_1.nil) {
        const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
        const passSchema = !("compile" in def && !$data || def.schema === false);
        gen.assign(valid, (0, codegen_1._)`${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
      }
      function reportErrs(errors) {
        var _a2;
        gen.if((0, codegen_1.not)((_a2 = def.valid) !== null && _a2 !== void 0 ? _a2 : valid), errors);
      }
    }
    exports.funcKeywordCode = funcKeywordCode;
    function modifyData(cxt) {
      const { gen, data, it } = cxt;
      gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._)`${it.parentData}[${it.parentDataProperty}]`));
    }
    function addErrs(cxt, errs) {
      const { gen } = cxt;
      gen.if((0, codegen_1._)`Array.isArray(${errs})`, () => {
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`).assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
        (0, errors_1.extendErrors)(cxt);
      }, () => cxt.error());
    }
    function checkAsyncKeyword({ schemaEnv }, def) {
      if (def.async && !schemaEnv.$async)
        throw new Error("async keyword in sync schema");
    }
    function useKeyword(gen, keyword, result) {
      if (result === void 0)
        throw new Error(`keyword "${keyword}" failed to compile`);
      return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
    }
    function validSchemaType(schema, schemaType, allowUndefined = false) {
      return !schemaType.length || schemaType.some((st) => st === "array" ? Array.isArray(schema) : st === "object" ? schema && typeof schema == "object" && !Array.isArray(schema) : typeof schema == st || allowUndefined && typeof schema == "undefined");
    }
    exports.validSchemaType = validSchemaType;
    function validateKeywordUsage({ schema, opts, self, errSchemaPath }, def, keyword) {
      if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
        throw new Error("ajv implementation error");
      }
      const deps = def.dependencies;
      if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema, kwd))) {
        throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
      }
      if (def.validateSchema) {
        const valid = def.validateSchema(schema[keyword]);
        if (!valid) {
          const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` + self.errorsText(def.validateSchema.errors);
          if (opts.validateSchema === "log")
            self.logger.error(msg);
          else
            throw new Error(msg);
        }
      }
    }
    exports.validateKeywordUsage = validateKeywordUsage;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/subschema.js
var require_subschema = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/subschema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function getSubschema(it, { keyword, schemaProp, schema, schemaPath, errSchemaPath, topSchemaRef }) {
      if (keyword !== void 0 && schema !== void 0) {
        throw new Error('both "keyword" and "schema" passed, only one allowed');
      }
      if (keyword !== void 0) {
        const sch = it.schema[keyword];
        return schemaProp === void 0 ? {
          schema: sch,
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}`
        } : {
          schema: sch[schemaProp],
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`
        };
      }
      if (schema !== void 0) {
        if (schemaPath === void 0 || errSchemaPath === void 0 || topSchemaRef === void 0) {
          throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
        }
        return {
          schema,
          schemaPath,
          topSchemaRef,
          errSchemaPath
        };
      }
      throw new Error('either "keyword" or "schema" must be passed');
    }
    exports.getSubschema = getSubschema;
    function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
      if (data !== void 0 && dataProp !== void 0) {
        throw new Error('both "data" and "dataProp" passed, only one allowed');
      }
      const { gen } = it;
      if (dataProp !== void 0) {
        const { errorPath, dataPathArr, opts } = it;
        const nextData = gen.let("data", (0, codegen_1._)`${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
        dataContextProps(nextData);
        subschema.errorPath = (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
        subschema.parentDataProperty = (0, codegen_1._)`${dataProp}`;
        subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
      }
      if (data !== void 0) {
        const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true);
        dataContextProps(nextData);
        if (propertyName !== void 0)
          subschema.propertyName = propertyName;
      }
      if (dataTypes)
        subschema.dataTypes = dataTypes;
      function dataContextProps(_nextData) {
        subschema.data = _nextData;
        subschema.dataLevel = it.dataLevel + 1;
        subschema.dataTypes = [];
        it.definedProperties = /* @__PURE__ */ new Set();
        subschema.parentData = it.data;
        subschema.dataNames = [...it.dataNames, _nextData];
      }
    }
    exports.extendSubschemaData = extendSubschemaData;
    function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
      if (compositeRule !== void 0)
        subschema.compositeRule = compositeRule;
      if (createErrors !== void 0)
        subschema.createErrors = createErrors;
      if (allErrors !== void 0)
        subschema.allErrors = allErrors;
      subschema.jtdDiscriminator = jtdDiscriminator;
      subschema.jtdMetadata = jtdMetadata;
    }
    exports.extendSubschemaMode = extendSubschemaMode;
  }
});

// node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js
var require_json_schema_traverse = __commonJS({
  "node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js"(exports, module) {
    "use strict";
    var traverse = module.exports = function(schema, opts, cb) {
      if (typeof opts == "function") {
        cb = opts;
        opts = {};
      }
      cb = opts.cb || cb;
      var pre = typeof cb == "function" ? cb : cb.pre || function() {
      };
      var post = cb.post || function() {
      };
      _traverse(opts, pre, post, schema, "", schema);
    };
    traverse.keywords = {
      additionalItems: true,
      items: true,
      contains: true,
      additionalProperties: true,
      propertyNames: true,
      not: true,
      if: true,
      then: true,
      else: true
    };
    traverse.arrayKeywords = {
      items: true,
      allOf: true,
      anyOf: true,
      oneOf: true
    };
    traverse.propsKeywords = {
      $defs: true,
      definitions: true,
      properties: true,
      patternProperties: true,
      dependencies: true
    };
    traverse.skipKeywords = {
      default: true,
      enum: true,
      const: true,
      required: true,
      maximum: true,
      minimum: true,
      exclusiveMaximum: true,
      exclusiveMinimum: true,
      multipleOf: true,
      maxLength: true,
      minLength: true,
      pattern: true,
      format: true,
      maxItems: true,
      minItems: true,
      uniqueItems: true,
      maxProperties: true,
      minProperties: true
    };
    function _traverse(opts, pre, post, schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
      if (schema && typeof schema == "object" && !Array.isArray(schema)) {
        pre(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
        for (var key in schema) {
          var sch = schema[key];
          if (Array.isArray(sch)) {
            if (key in traverse.arrayKeywords) {
              for (var i = 0; i < sch.length; i++)
                _traverse(opts, pre, post, sch[i], jsonPtr + "/" + key + "/" + i, rootSchema, jsonPtr, key, schema, i);
            }
          } else if (key in traverse.propsKeywords) {
            if (sch && typeof sch == "object") {
              for (var prop in sch)
                _traverse(opts, pre, post, sch[prop], jsonPtr + "/" + key + "/" + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema, prop);
            }
          } else if (key in traverse.keywords || opts.allKeys && !(key in traverse.skipKeywords)) {
            _traverse(opts, pre, post, sch, jsonPtr + "/" + key, rootSchema, jsonPtr, key, schema);
          }
        }
        post(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
      }
    }
    function escapeJsonPtr(str) {
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/resolve.js
var require_resolve = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/resolve.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
    var util_1 = require_util();
    var equal = require_fast_deep_equal();
    var traverse = require_json_schema_traverse();
    var SIMPLE_INLINED = /* @__PURE__ */ new Set([
      "type",
      "format",
      "pattern",
      "maxLength",
      "minLength",
      "maxProperties",
      "minProperties",
      "maxItems",
      "minItems",
      "maximum",
      "minimum",
      "uniqueItems",
      "multipleOf",
      "required",
      "enum",
      "const"
    ]);
    function inlineRef(schema, limit = true) {
      if (typeof schema == "boolean")
        return true;
      if (limit === true)
        return !hasRef(schema);
      if (!limit)
        return false;
      return countKeys(schema) <= limit;
    }
    exports.inlineRef = inlineRef;
    var REF_KEYWORDS = /* @__PURE__ */ new Set([
      "$ref",
      "$recursiveRef",
      "$recursiveAnchor",
      "$dynamicRef",
      "$dynamicAnchor"
    ]);
    function hasRef(schema) {
      for (const key in schema) {
        if (REF_KEYWORDS.has(key))
          return true;
        const sch = schema[key];
        if (Array.isArray(sch) && sch.some(hasRef))
          return true;
        if (typeof sch == "object" && hasRef(sch))
          return true;
      }
      return false;
    }
    function countKeys(schema) {
      let count = 0;
      for (const key in schema) {
        if (key === "$ref")
          return Infinity;
        count++;
        if (SIMPLE_INLINED.has(key))
          continue;
        if (typeof schema[key] == "object") {
          (0, util_1.eachItem)(schema[key], (sch) => count += countKeys(sch));
        }
        if (count === Infinity)
          return Infinity;
      }
      return count;
    }
    function getFullPath(resolver, id = "", normalize) {
      if (normalize !== false)
        id = normalizeId(id);
      const p = resolver.parse(id);
      return _getFullPath(resolver, p);
    }
    exports.getFullPath = getFullPath;
    function _getFullPath(resolver, p) {
      const serialized = resolver.serialize(p);
      return serialized.split("#")[0] + "#";
    }
    exports._getFullPath = _getFullPath;
    var TRAILING_SLASH_HASH = /#\/?$/;
    function normalizeId(id) {
      return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
    }
    exports.normalizeId = normalizeId;
    function resolveUrl(resolver, baseId, id) {
      id = normalizeId(id);
      return resolver.resolve(baseId, id);
    }
    exports.resolveUrl = resolveUrl;
    var ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
    function getSchemaRefs(schema, baseId) {
      if (typeof schema == "boolean")
        return {};
      const { schemaId, uriResolver } = this.opts;
      const schId = normalizeId(schema[schemaId] || baseId);
      const baseIds = { "": schId };
      const pathPrefix = getFullPath(uriResolver, schId, false);
      const localRefs = {};
      const schemaRefs = /* @__PURE__ */ new Set();
      traverse(schema, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
        if (parentJsonPtr === void 0)
          return;
        const fullPath = pathPrefix + jsonPtr;
        let innerBaseId = baseIds[parentJsonPtr];
        if (typeof sch[schemaId] == "string")
          innerBaseId = addRef.call(this, sch[schemaId]);
        addAnchor.call(this, sch.$anchor);
        addAnchor.call(this, sch.$dynamicAnchor);
        baseIds[jsonPtr] = innerBaseId;
        function addRef(ref) {
          const _resolve = this.opts.uriResolver.resolve;
          ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
          if (schemaRefs.has(ref))
            throw ambiguos(ref);
          schemaRefs.add(ref);
          let schOrRef = this.refs[ref];
          if (typeof schOrRef == "string")
            schOrRef = this.refs[schOrRef];
          if (typeof schOrRef == "object") {
            checkAmbiguosRef(sch, schOrRef.schema, ref);
          } else if (ref !== normalizeId(fullPath)) {
            if (ref[0] === "#") {
              checkAmbiguosRef(sch, localRefs[ref], ref);
              localRefs[ref] = sch;
            } else {
              this.refs[ref] = fullPath;
            }
          }
          return ref;
        }
        function addAnchor(anchor) {
          if (typeof anchor == "string") {
            if (!ANCHOR.test(anchor))
              throw new Error(`invalid anchor "${anchor}"`);
            addRef.call(this, `#${anchor}`);
          }
        }
      });
      return localRefs;
      function checkAmbiguosRef(sch1, sch2, ref) {
        if (sch2 !== void 0 && !equal(sch1, sch2))
          throw ambiguos(ref);
      }
      function ambiguos(ref) {
        return new Error(`reference "${ref}" resolves to more than one schema`);
      }
    }
    exports.getSchemaRefs = getSchemaRefs;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/index.js
var require_validate = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/validate/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
    var boolSchema_1 = require_boolSchema();
    var dataType_1 = require_dataType();
    var applicability_1 = require_applicability();
    var dataType_2 = require_dataType();
    var defaults_1 = require_defaults();
    var keyword_1 = require_keyword();
    var subschema_1 = require_subschema();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var errors_1 = require_errors();
    function validateFunctionCode(it) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          topSchemaObjCode(it);
          return;
        }
      }
      validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
    }
    exports.validateFunctionCode = validateFunctionCode;
    function validateFunction({ gen, validateName, schema, schemaEnv, opts }, body) {
      if (opts.code.es5) {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
          gen.code((0, codegen_1._)`"use strict"; ${funcSourceUrl(schema, opts)}`);
          destructureValCxtES5(gen, opts);
          gen.code(body);
        });
      } else {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema, opts)).code(body));
      }
    }
    function destructureValCxt(opts) {
      return (0, codegen_1._)`{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._)`, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
    }
    function destructureValCxtES5(gen, opts) {
      gen.if(names_1.default.valCxt, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.instancePath}`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentData}`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
        gen.var(names_1.default.rootData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.rootData}`);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
      }, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`""`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.rootData, names_1.default.data);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`{}`);
      });
    }
    function topSchemaObjCode(it) {
      const { schema, opts, gen } = it;
      validateFunction(it, () => {
        if (opts.$comment && schema.$comment)
          commentKeyword(it);
        checkNoDefault(it);
        gen.let(names_1.default.vErrors, null);
        gen.let(names_1.default.errors, 0);
        if (opts.unevaluated)
          resetEvaluated(it);
        typeAndKeywords(it);
        returnResults(it);
      });
      return;
    }
    function resetEvaluated(it) {
      const { gen, validateName } = it;
      it.evaluated = gen.const("evaluated", (0, codegen_1._)`${validateName}.evaluated`);
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._)`${it.evaluated}.props`, (0, codegen_1._)`undefined`));
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._)`${it.evaluated}.items`, (0, codegen_1._)`undefined`));
    }
    function funcSourceUrl(schema, opts) {
      const schId = typeof schema == "object" && schema[opts.schemaId];
      return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._)`/*# sourceURL=${schId} */` : codegen_1.nil;
    }
    function subschemaCode(it, valid) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          subSchemaObjCode(it, valid);
          return;
        }
      }
      (0, boolSchema_1.boolOrEmptySchema)(it, valid);
    }
    function schemaCxtHasRules({ schema, self }) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (self.RULES.all[key])
          return true;
      return false;
    }
    function isSchemaObj(it) {
      return typeof it.schema != "boolean";
    }
    function subSchemaObjCode(it, valid) {
      const { schema, gen, opts } = it;
      if (opts.$comment && schema.$comment)
        commentKeyword(it);
      updateContext(it);
      checkAsyncSchema(it);
      const errsCount = gen.const("_errs", names_1.default.errors);
      typeAndKeywords(it, errsCount);
      gen.var(valid, (0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
    }
    function checkKeywords(it) {
      (0, util_1.checkUnknownRules)(it);
      checkRefsAndKeywords(it);
    }
    function typeAndKeywords(it, errsCount) {
      if (it.opts.jtd)
        return schemaKeywords(it, [], false, errsCount);
      const types = (0, dataType_1.getSchemaTypes)(it.schema);
      const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types);
      schemaKeywords(it, types, !checkedTypes, errsCount);
    }
    function checkRefsAndKeywords(it) {
      const { schema, errSchemaPath, opts, self } = it;
      if (schema.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema, self.RULES)) {
        self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
      }
    }
    function checkNoDefault(it) {
      const { schema, opts } = it;
      if (schema.default !== void 0 && opts.useDefaults && opts.strictSchema) {
        (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
      }
    }
    function updateContext(it) {
      const schId = it.schema[it.opts.schemaId];
      if (schId)
        it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
    }
    function checkAsyncSchema(it) {
      if (it.schema.$async && !it.schemaEnv.$async)
        throw new Error("async schema in sync schema");
    }
    function commentKeyword({ gen, schemaEnv, schema, errSchemaPath, opts }) {
      const msg = schema.$comment;
      if (opts.$comment === true) {
        gen.code((0, codegen_1._)`${names_1.default.self}.logger.log(${msg})`);
      } else if (typeof opts.$comment == "function") {
        const schemaPath = (0, codegen_1.str)`${errSchemaPath}/$comment`;
        const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
        gen.code((0, codegen_1._)`${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
      }
    }
    function returnResults(it) {
      const { gen, schemaEnv, validateName, ValidationError, opts } = it;
      if (schemaEnv.$async) {
        gen.if((0, codegen_1._)`${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._)`new ${ValidationError}(${names_1.default.vErrors})`));
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, names_1.default.vErrors);
        if (opts.unevaluated)
          assignEvaluated(it);
        gen.return((0, codegen_1._)`${names_1.default.errors} === 0`);
      }
    }
    function assignEvaluated({ gen, evaluated, props, items }) {
      if (props instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.props`, props);
      if (items instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.items`, items);
    }
    function schemaKeywords(it, types, typeErrors, errsCount) {
      const { gen, schema, data, allErrors, opts, self } = it;
      const { RULES } = self;
      if (schema.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema, RULES))) {
        gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition));
        return;
      }
      if (!opts.jtd)
        checkStrictTypes(it, types);
      gen.block(() => {
        for (const group of RULES.rules)
          groupKeywords(group);
        groupKeywords(RULES.post);
      });
      function groupKeywords(group) {
        if (!(0, applicability_1.shouldUseGroup)(schema, group))
          return;
        if (group.type) {
          gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
          iterateKeywords(it, group);
          if (types.length === 1 && types[0] === group.type && typeErrors) {
            gen.else();
            (0, dataType_2.reportTypeError)(it);
          }
          gen.endIf();
        } else {
          iterateKeywords(it, group);
        }
        if (!allErrors)
          gen.if((0, codegen_1._)`${names_1.default.errors} === ${errsCount || 0}`);
      }
    }
    function iterateKeywords(it, group) {
      const { gen, schema, opts: { useDefaults } } = it;
      if (useDefaults)
        (0, defaults_1.assignDefaults)(it, group.type);
      gen.block(() => {
        for (const rule of group.rules) {
          if ((0, applicability_1.shouldUseRule)(schema, rule)) {
            keywordCode(it, rule.keyword, rule.definition, group.type);
          }
        }
      });
    }
    function checkStrictTypes(it, types) {
      if (it.schemaEnv.meta || !it.opts.strictTypes)
        return;
      checkContextTypes(it, types);
      if (!it.opts.allowUnionTypes)
        checkMultipleTypes(it, types);
      checkKeywordTypes(it, it.dataTypes);
    }
    function checkContextTypes(it, types) {
      if (!types.length)
        return;
      if (!it.dataTypes.length) {
        it.dataTypes = types;
        return;
      }
      types.forEach((t) => {
        if (!includesType(it.dataTypes, t)) {
          strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
        }
      });
      narrowSchemaTypes(it, types);
    }
    function checkMultipleTypes(it, ts) {
      if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
        strictTypesError(it, "use allowUnionTypes to allow union type keyword");
      }
    }
    function checkKeywordTypes(it, ts) {
      const rules = it.self.RULES.all;
      for (const keyword in rules) {
        const rule = rules[keyword];
        if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
          const { type } = rule.definition;
          if (type.length && !type.some((t) => hasApplicableType(ts, t))) {
            strictTypesError(it, `missing type "${type.join(",")}" for keyword "${keyword}"`);
          }
        }
      }
    }
    function hasApplicableType(schTs, kwdT) {
      return schTs.includes(kwdT) || kwdT === "number" && schTs.includes("integer");
    }
    function includesType(ts, t) {
      return ts.includes(t) || t === "integer" && ts.includes("number");
    }
    function narrowSchemaTypes(it, withTypes) {
      const ts = [];
      for (const t of it.dataTypes) {
        if (includesType(withTypes, t))
          ts.push(t);
        else if (withTypes.includes("integer") && t === "number")
          ts.push("integer");
      }
      it.dataTypes = ts;
    }
    function strictTypesError(it, msg) {
      const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
      msg += ` at "${schemaPath}" (strictTypes)`;
      (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
    }
    var KeywordCxt = class {
      constructor(it, def, keyword) {
        (0, keyword_1.validateKeywordUsage)(it, def, keyword);
        this.gen = it.gen;
        this.allErrors = it.allErrors;
        this.keyword = keyword;
        this.data = it.data;
        this.schema = it.schema[keyword];
        this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
        this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
        this.schemaType = def.schemaType;
        this.parentSchema = it.schema;
        this.params = {};
        this.it = it;
        this.def = def;
        if (this.$data) {
          this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
        } else {
          this.schemaCode = this.schemaValue;
          if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
            throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
          }
        }
        if ("code" in def ? def.trackErrors : def.errors !== false) {
          this.errsCount = it.gen.const("_errs", names_1.default.errors);
        }
      }
      result(condition, successAction, failAction) {
        this.failResult((0, codegen_1.not)(condition), successAction, failAction);
      }
      failResult(condition, successAction, failAction) {
        this.gen.if(condition);
        if (failAction)
          failAction();
        else
          this.error();
        if (successAction) {
          this.gen.else();
          successAction();
          if (this.allErrors)
            this.gen.endIf();
        } else {
          if (this.allErrors)
            this.gen.endIf();
          else
            this.gen.else();
        }
      }
      pass(condition, failAction) {
        this.failResult((0, codegen_1.not)(condition), void 0, failAction);
      }
      fail(condition) {
        if (condition === void 0) {
          this.error();
          if (!this.allErrors)
            this.gen.if(false);
          return;
        }
        this.gen.if(condition);
        this.error();
        if (this.allErrors)
          this.gen.endIf();
        else
          this.gen.else();
      }
      fail$data(condition) {
        if (!this.$data)
          return this.fail(condition);
        const { schemaCode } = this;
        this.fail((0, codegen_1._)`${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
      }
      error(append, errorParams, errorPaths) {
        if (errorParams) {
          this.setParams(errorParams);
          this._error(append, errorPaths);
          this.setParams({});
          return;
        }
        this._error(append, errorPaths);
      }
      _error(append, errorPaths) {
        ;
        (append ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
      }
      $dataError() {
        (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
      }
      reset() {
        if (this.errsCount === void 0)
          throw new Error('add "trackErrors" to keyword definition');
        (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
      }
      ok(cond) {
        if (!this.allErrors)
          this.gen.if(cond);
      }
      setParams(obj, assign) {
        if (assign)
          Object.assign(this.params, obj);
        else
          this.params = obj;
      }
      block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
        this.gen.block(() => {
          this.check$data(valid, $dataValid);
          codeBlock();
        });
      }
      check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
        if (!this.$data)
          return;
        const { gen, schemaCode, schemaType, def } = this;
        gen.if((0, codegen_1.or)((0, codegen_1._)`${schemaCode} === undefined`, $dataValid));
        if (valid !== codegen_1.nil)
          gen.assign(valid, true);
        if (schemaType.length || def.validateSchema) {
          gen.elseIf(this.invalid$data());
          this.$dataError();
          if (valid !== codegen_1.nil)
            gen.assign(valid, false);
        }
        gen.else();
      }
      invalid$data() {
        const { gen, schemaCode, schemaType, def, it } = this;
        return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
        function wrong$DataType() {
          if (schemaType.length) {
            if (!(schemaCode instanceof codegen_1.Name))
              throw new Error("ajv implementation error");
            const st = Array.isArray(schemaType) ? schemaType : [schemaType];
            return (0, codegen_1._)`${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
          }
          return codegen_1.nil;
        }
        function invalid$DataSchema() {
          if (def.validateSchema) {
            const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema });
            return (0, codegen_1._)`!${validateSchemaRef}(${schemaCode})`;
          }
          return codegen_1.nil;
        }
      }
      subschema(appl, valid) {
        const subschema = (0, subschema_1.getSubschema)(this.it, appl);
        (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
        (0, subschema_1.extendSubschemaMode)(subschema, appl);
        const nextContext = { ...this.it, ...subschema, items: void 0, props: void 0 };
        subschemaCode(nextContext, valid);
        return nextContext;
      }
      mergeEvaluated(schemaCxt, toName) {
        const { it, gen } = this;
        if (!it.opts.unevaluated)
          return;
        if (it.props !== true && schemaCxt.props !== void 0) {
          it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
        }
        if (it.items !== true && schemaCxt.items !== void 0) {
          it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
        }
      }
      mergeValidEvaluated(schemaCxt, valid) {
        const { it, gen } = this;
        if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
          gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
          return true;
        }
      }
    };
    exports.KeywordCxt = KeywordCxt;
    function keywordCode(it, keyword, def, ruleType) {
      const cxt = new KeywordCxt(it, def, keyword);
      if ("code" in def) {
        def.code(cxt, ruleType);
      } else if (cxt.$data && def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      } else if ("macro" in def) {
        (0, keyword_1.macroKeywordCode)(cxt, def);
      } else if (def.compile || def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      }
    }
    var JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
    var RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
    function getData($data, { dataLevel, dataNames, dataPathArr }) {
      let jsonPointer;
      let data;
      if ($data === "")
        return names_1.default.rootData;
      if ($data[0] === "/") {
        if (!JSON_POINTER.test($data))
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        jsonPointer = $data;
        data = names_1.default.rootData;
      } else {
        const matches = RELATIVE_JSON_POINTER.exec($data);
        if (!matches)
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        const up = +matches[1];
        jsonPointer = matches[2];
        if (jsonPointer === "#") {
          if (up >= dataLevel)
            throw new Error(errorMsg("property/index", up));
          return dataPathArr[dataLevel - up];
        }
        if (up > dataLevel)
          throw new Error(errorMsg("data", up));
        data = dataNames[dataLevel - up];
        if (!jsonPointer)
          return data;
      }
      let expr = data;
      const segments = jsonPointer.split("/");
      for (const segment of segments) {
        if (segment) {
          data = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
          expr = (0, codegen_1._)`${expr} && ${data}`;
        }
      }
      return expr;
      function errorMsg(pointerType, up) {
        return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
      }
    }
    exports.getData = getData;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/validation_error.js
var require_validation_error = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/validation_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var ValidationError = class extends Error {
      constructor(errors) {
        super("validation failed");
        this.errors = errors;
        this.ajv = this.validation = true;
      }
    };
    exports.default = ValidationError;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/ref_error.js
var require_ref_error = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/ref_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var resolve_1 = require_resolve();
    var MissingRefError = class extends Error {
      constructor(resolver, baseId, ref, msg) {
        super(msg || `can't resolve reference ${ref} from id ${baseId}`);
        this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
        this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
      }
    };
    exports.default = MissingRefError;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/index.js
var require_compile = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/compile/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
    var codegen_1 = require_codegen();
    var validation_error_1 = require_validation_error();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var validate_1 = require_validate();
    var SchemaEnv = class {
      constructor(env) {
        var _a;
        this.refs = {};
        this.dynamicAnchors = {};
        let schema;
        if (typeof env.schema == "object")
          schema = env.schema;
        this.schema = env.schema;
        this.schemaId = env.schemaId;
        this.root = env.root || this;
        this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema === null || schema === void 0 ? void 0 : schema[env.schemaId || "$id"]);
        this.schemaPath = env.schemaPath;
        this.localRefs = env.localRefs;
        this.meta = env.meta;
        this.$async = schema === null || schema === void 0 ? void 0 : schema.$async;
        this.refs = {};
      }
    };
    exports.SchemaEnv = SchemaEnv;
    function compileSchema(sch) {
      const _sch = getCompilingSchema.call(this, sch);
      if (_sch)
        return _sch;
      const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId);
      const { es5, lines } = this.opts.code;
      const { ownProperties } = this.opts;
      const gen = new codegen_1.CodeGen(this.scope, { es5, lines, ownProperties });
      let _ValidationError;
      if (sch.$async) {
        _ValidationError = gen.scopeValue("Error", {
          ref: validation_error_1.default,
          code: (0, codegen_1._)`require("ajv/dist/runtime/validation_error").default`
        });
      }
      const validateName = gen.scopeName("validate");
      sch.validateName = validateName;
      const schemaCxt = {
        gen,
        allErrors: this.opts.allErrors,
        data: names_1.default.data,
        parentData: names_1.default.parentData,
        parentDataProperty: names_1.default.parentDataProperty,
        dataNames: [names_1.default.data],
        dataPathArr: [codegen_1.nil],
        // TODO can its length be used as dataLevel if nil is removed?
        dataLevel: 0,
        dataTypes: [],
        definedProperties: /* @__PURE__ */ new Set(),
        topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) } : { ref: sch.schema }),
        validateName,
        ValidationError: _ValidationError,
        schema: sch.schema,
        schemaEnv: sch,
        rootId,
        baseId: sch.baseId || rootId,
        schemaPath: codegen_1.nil,
        errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
        errorPath: (0, codegen_1._)`""`,
        opts: this.opts,
        self: this
      };
      let sourceCode;
      try {
        this._compilations.add(sch);
        (0, validate_1.validateFunctionCode)(schemaCxt);
        gen.optimize(this.opts.code.optimize);
        const validateCode = gen.toString();
        sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
        if (this.opts.code.process)
          sourceCode = this.opts.code.process(sourceCode, sch);
        const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
        const validate = makeValidate(this, this.scope.get());
        this.scope.value(validateName, { ref: validate });
        validate.errors = null;
        validate.schema = sch.schema;
        validate.schemaEnv = sch;
        if (sch.$async)
          validate.$async = true;
        if (this.opts.code.source === true) {
          validate.source = { validateName, validateCode, scopeValues: gen._values };
        }
        if (this.opts.unevaluated) {
          const { props, items } = schemaCxt;
          validate.evaluated = {
            props: props instanceof codegen_1.Name ? void 0 : props,
            items: items instanceof codegen_1.Name ? void 0 : items,
            dynamicProps: props instanceof codegen_1.Name,
            dynamicItems: items instanceof codegen_1.Name
          };
          if (validate.source)
            validate.source.evaluated = (0, codegen_1.stringify)(validate.evaluated);
        }
        sch.validate = validate;
        return sch;
      } catch (e) {
        delete sch.validate;
        delete sch.validateName;
        if (sourceCode)
          this.logger.error("Error compiling schema, function code:", sourceCode);
        throw e;
      } finally {
        this._compilations.delete(sch);
      }
    }
    exports.compileSchema = compileSchema;
    function resolveRef(root, baseId, ref) {
      var _a;
      ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
      const schOrFunc = root.refs[ref];
      if (schOrFunc)
        return schOrFunc;
      let _sch = resolve.call(this, root, ref);
      if (_sch === void 0) {
        const schema = (_a = root.localRefs) === null || _a === void 0 ? void 0 : _a[ref];
        const { schemaId } = this.opts;
        if (schema)
          _sch = new SchemaEnv({ schema, schemaId, root, baseId });
      }
      if (_sch === void 0)
        return;
      return root.refs[ref] = inlineOrCompile.call(this, _sch);
    }
    exports.resolveRef = resolveRef;
    function inlineOrCompile(sch) {
      if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
        return sch.schema;
      return sch.validate ? sch : compileSchema.call(this, sch);
    }
    function getCompilingSchema(schEnv) {
      for (const sch of this._compilations) {
        if (sameSchemaEnv(sch, schEnv))
          return sch;
      }
    }
    exports.getCompilingSchema = getCompilingSchema;
    function sameSchemaEnv(s1, s2) {
      return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
    }
    function resolve(root, ref) {
      let sch;
      while (typeof (sch = this.refs[ref]) == "string")
        ref = sch;
      return sch || this.schemas[ref] || resolveSchema.call(this, root, ref);
    }
    function resolveSchema(root, ref) {
      const p = this.opts.uriResolver.parse(ref);
      const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
      let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root.baseId, void 0);
      if (Object.keys(root.schema).length > 0 && refPath === baseId) {
        return getJsonPointer.call(this, p, root);
      }
      const id = (0, resolve_1.normalizeId)(refPath);
      const schOrRef = this.refs[id] || this.schemas[id];
      if (typeof schOrRef == "string") {
        const sch = resolveSchema.call(this, root, schOrRef);
        if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
          return;
        return getJsonPointer.call(this, p, sch);
      }
      if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
        return;
      if (!schOrRef.validate)
        compileSchema.call(this, schOrRef);
      if (id === (0, resolve_1.normalizeId)(ref)) {
        const { schema } = schOrRef;
        const { schemaId } = this.opts;
        const schId = schema[schemaId];
        if (schId)
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        return new SchemaEnv({ schema, schemaId, root, baseId });
      }
      return getJsonPointer.call(this, p, schOrRef);
    }
    exports.resolveSchema = resolveSchema;
    var PREVENT_SCOPE_CHANGE = /* @__PURE__ */ new Set([
      "properties",
      "patternProperties",
      "enum",
      "dependencies",
      "definitions"
    ]);
    function getJsonPointer(parsedRef, { baseId, schema, root }) {
      var _a;
      if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
        return;
      for (const part of parsedRef.fragment.slice(1).split("/")) {
        if (typeof schema === "boolean")
          return;
        const partSchema = schema[(0, util_1.unescapeFragment)(part)];
        if (partSchema === void 0)
          return;
        schema = partSchema;
        const schId = typeof schema === "object" && schema[this.opts.schemaId];
        if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        }
      }
      let env;
      if (typeof schema != "boolean" && schema.$ref && !(0, util_1.schemaHasRulesButRef)(schema, this.RULES)) {
        const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema.$ref);
        env = resolveSchema.call(this, root, $ref);
      }
      const { schemaId } = this.opts;
      env = env || new SchemaEnv({ schema, schemaId, root, baseId });
      if (env.schema !== env.root.schema)
        return env;
      return void 0;
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/refs/data.json
var require_data = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/refs/data.json"(exports, module) {
    module.exports = {
      $id: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
      description: "Meta-schema for $data reference (JSON AnySchema extension proposal)",
      type: "object",
      required: ["$data"],
      properties: {
        $data: {
          type: "string",
          anyOf: [{ format: "relative-json-pointer" }, { format: "json-pointer" }]
        }
      },
      additionalProperties: false
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.5/node_modules/fast-uri/lib/utils.js
var require_utils = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.5/node_modules/fast-uri/lib/utils.js"(exports, module) {
    "use strict";
    var isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu);
    var isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u);
    var isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu);
    var isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu);
    var isPathCharacter = RegExp.prototype.test.bind(/^[\da-z\-._~!$&'()*+,;=:@/]$/iu);
    function stringArrayToHexStripped(input) {
      let acc = "";
      let code = 0;
      let i = 0;
      for (i = 0; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (code === 48) {
          continue;
        }
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
        break;
      }
      for (i += 1; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
      }
      return acc;
    }
    var nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u);
    function consumeIsZone(buffer) {
      buffer.length = 0;
      return true;
    }
    function consumeHextets(buffer, address, output) {
      if (buffer.length) {
        const hex = stringArrayToHexStripped(buffer);
        if (hex !== "") {
          address.push(hex);
        } else {
          output.error = true;
          return false;
        }
        buffer.length = 0;
      }
      return true;
    }
    function getIPV6(input) {
      let tokenCount = 0;
      const output = { error: false, address: "", zone: "" };
      const address = [];
      const buffer = [];
      let endipv6Encountered = false;
      let endIpv6 = false;
      let consume = consumeHextets;
      for (let i = 0; i < input.length; i++) {
        const cursor = input[i];
        if (cursor === "[" || cursor === "]") {
          continue;
        }
        if (cursor === ":") {
          if (endipv6Encountered === true) {
            endIpv6 = true;
          }
          if (!consume(buffer, address, output)) {
            break;
          }
          if (++tokenCount > 7) {
            output.error = true;
            break;
          }
          if (i > 0 && input[i - 1] === ":") {
            endipv6Encountered = true;
          }
          address.push(":");
          continue;
        } else if (cursor === "%") {
          if (!consume(buffer, address, output)) {
            break;
          }
          consume = consumeIsZone;
        } else {
          buffer.push(cursor);
          continue;
        }
      }
      if (buffer.length) {
        if (consume === consumeIsZone) {
          output.zone = buffer.join("");
        } else if (endIpv6) {
          address.push(buffer.join(""));
        } else {
          address.push(stringArrayToHexStripped(buffer));
        }
      }
      output.address = address.join("");
      return output;
    }
    function normalizeIPv6(host) {
      if (findToken(host, ":") < 2) {
        return { host, isIPV6: false };
      }
      const ipv6 = getIPV6(host);
      if (!ipv6.error) {
        let newHost = ipv6.address;
        let escapedHost = ipv6.address;
        if (ipv6.zone) {
          newHost += "%" + ipv6.zone;
          escapedHost += "%25" + ipv6.zone;
        }
        return { host: newHost, isIPV6: true, escapedHost };
      } else {
        return { host, isIPV6: false };
      }
    }
    function findToken(str, token) {
      let ind = 0;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === token) ind++;
      }
      return ind;
    }
    function removeDotSegments(path) {
      let input = path;
      const output = [];
      let nextSlash = -1;
      let len = 0;
      while (len = input.length) {
        if (len === 1) {
          if (input === ".") {
            break;
          } else if (input === "/") {
            output.push("/");
            break;
          } else {
            output.push(input);
            break;
          }
        } else if (len === 2) {
          if (input[0] === ".") {
            if (input[1] === ".") {
              break;
            } else if (input[1] === "/") {
              input = input.slice(2);
              continue;
            }
          } else if (input[0] === "/") {
            if (input[1] === "." || input[1] === "/") {
              output.push("/");
              break;
            }
          }
        } else if (len === 3) {
          if (input === "/..") {
            if (output.length !== 0) {
              output.pop();
            }
            output.push("/");
            break;
          }
        }
        if (input[0] === ".") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(3);
              continue;
            }
          } else if (input[1] === "/") {
            input = input.slice(2);
            continue;
          }
        } else if (input[0] === "/") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(2);
              continue;
            } else if (input[2] === ".") {
              if (input[3] === "/") {
                input = input.slice(3);
                if (output.length !== 0) {
                  output.pop();
                }
                continue;
              }
            }
          }
        }
        if ((nextSlash = input.indexOf("/", 1)) === -1) {
          output.push(input);
          break;
        } else {
          output.push(input.slice(0, nextSlash));
          input = input.slice(nextSlash);
        }
      }
      return output.join("");
    }
    var HOST_DELIMS = { "@": "%40", "/": "%2F", "?": "%3F", "#": "%23", ":": "%3A" };
    var HOST_DELIM_RE = /[@/?#:]/g;
    var HOST_DELIM_NO_COLON_RE = /[@/?#]/g;
    function reescapeHostDelimiters(host, isIP) {
      const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE;
      re.lastIndex = 0;
      return host.replace(re, (ch) => HOST_DELIMS[ch]);
    }
    function normalizePercentEncoding(input, decodeUnreserved = false) {
      if (input.indexOf("%") === -1) {
        return input;
      }
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decodeUnreserved && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        output += input[i];
      }
      return output;
    }
    function normalizePathEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decoded !== "." && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isPathCharacter(input[i])) {
          output += input[i];
        } else {
          output += escape(input[i]);
        }
      }
      return output;
    }
    function escapePreservingEscapes(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        output += escape(input[i]);
      }
      return output;
    }
    function recomposeAuthority(component) {
      const uriTokens = [];
      if (component.userinfo !== void 0) {
        uriTokens.push(component.userinfo);
        uriTokens.push("@");
      }
      if (component.host !== void 0) {
        let host = unescape(component.host);
        if (!isIPv4(host)) {
          const ipV6res = normalizeIPv6(host);
          if (ipV6res.isIPV6 === true) {
            host = `[${ipV6res.escapedHost}]`;
          } else {
            host = reescapeHostDelimiters(host, false);
          }
        }
        uriTokens.push(host);
      }
      if (typeof component.port === "number" || typeof component.port === "string") {
        uriTokens.push(":");
        uriTokens.push(String(component.port));
      }
      return uriTokens.length ? uriTokens.join("") : void 0;
    }
    module.exports = {
      nonSimpleDomain,
      recomposeAuthority,
      reescapeHostDelimiters,
      normalizePercentEncoding,
      normalizePathEncoding,
      escapePreservingEscapes,
      removeDotSegments,
      isIPv4,
      isUUID,
      normalizeIPv6,
      stringArrayToHexStripped
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.5/node_modules/fast-uri/lib/schemes.js
var require_schemes = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.5/node_modules/fast-uri/lib/schemes.js"(exports, module) {
    "use strict";
    var { isUUID } = require_utils();
    var URN_REG = /([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-.:;=@]|%[\da-f]{2})+)/iu;
    var supportedSchemeNames = (
      /** @type {const} */
      [
        "http",
        "https",
        "ws",
        "wss",
        "urn",
        "urn:uuid"
      ]
    );
    function isValidSchemeName(name) {
      return supportedSchemeNames.indexOf(
        /** @type {*} */
        name
      ) !== -1;
    }
    function wsIsSecure(wsComponent) {
      if (wsComponent.secure === true) {
        return true;
      } else if (wsComponent.secure === false) {
        return false;
      } else if (wsComponent.scheme) {
        return wsComponent.scheme.length === 3 && (wsComponent.scheme[0] === "w" || wsComponent.scheme[0] === "W") && (wsComponent.scheme[1] === "s" || wsComponent.scheme[1] === "S") && (wsComponent.scheme[2] === "s" || wsComponent.scheme[2] === "S");
      } else {
        return false;
      }
    }
    function httpParse(component) {
      if (!component.host) {
        component.error = component.error || "HTTP URIs must have a host.";
      }
      return component;
    }
    function httpSerialize(component) {
      const secure = String(component.scheme).toLowerCase() === "https";
      if (component.port === (secure ? 443 : 80) || component.port === "") {
        component.port = void 0;
      }
      if (!component.path) {
        component.path = "/";
      }
      return component;
    }
    function wsParse(wsComponent) {
      wsComponent.secure = wsIsSecure(wsComponent);
      wsComponent.resourceName = (wsComponent.path || "/") + (wsComponent.query ? "?" + wsComponent.query : "");
      wsComponent.path = void 0;
      wsComponent.query = void 0;
      return wsComponent;
    }
    function wsSerialize(wsComponent) {
      if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === "") {
        wsComponent.port = void 0;
      }
      if (typeof wsComponent.secure === "boolean") {
        wsComponent.scheme = wsComponent.secure ? "wss" : "ws";
        wsComponent.secure = void 0;
      }
      if (wsComponent.resourceName) {
        const [path, query] = wsComponent.resourceName.split("?");
        wsComponent.path = path && path !== "/" ? path : void 0;
        wsComponent.query = query;
        wsComponent.resourceName = void 0;
      }
      wsComponent.fragment = void 0;
      return wsComponent;
    }
    function urnParse(urnComponent, options) {
      if (!urnComponent.path) {
        urnComponent.error = "URN can not be parsed";
        return urnComponent;
      }
      const matches = urnComponent.path.match(URN_REG);
      if (matches) {
        const scheme = options.scheme || urnComponent.scheme || "urn";
        urnComponent.nid = matches[1].toLowerCase();
        urnComponent.nss = matches[2];
        const urnScheme = `${scheme}:${options.nid || urnComponent.nid}`;
        const schemeHandler = getSchemeHandler(urnScheme);
        urnComponent.path = void 0;
        if (schemeHandler) {
          urnComponent = schemeHandler.parse(urnComponent, options);
        }
      } else {
        urnComponent.error = urnComponent.error || "URN can not be parsed.";
      }
      return urnComponent;
    }
    function urnSerialize(urnComponent, options) {
      if (urnComponent.nid === void 0) {
        throw new Error("URN without nid cannot be serialized");
      }
      const scheme = options.scheme || urnComponent.scheme || "urn";
      const nid = urnComponent.nid.toLowerCase();
      const urnScheme = `${scheme}:${options.nid || nid}`;
      const schemeHandler = getSchemeHandler(urnScheme);
      if (schemeHandler) {
        urnComponent = schemeHandler.serialize(urnComponent, options);
      }
      const uriComponent = urnComponent;
      const nss = urnComponent.nss;
      uriComponent.path = `${nid || options.nid}:${nss}`;
      options.skipEscape = true;
      return uriComponent;
    }
    function urnuuidParse(urnComponent, options) {
      const uuidComponent = urnComponent;
      uuidComponent.uuid = uuidComponent.nss;
      uuidComponent.nss = void 0;
      if (!options.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
        uuidComponent.error = uuidComponent.error || "UUID is not valid.";
      }
      return uuidComponent;
    }
    function urnuuidSerialize(uuidComponent) {
      const urnComponent = uuidComponent;
      urnComponent.nss = (uuidComponent.uuid || "").toLowerCase();
      return urnComponent;
    }
    var http = (
      /** @type {SchemeHandler} */
      {
        scheme: "http",
        domainHost: true,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var https = (
      /** @type {SchemeHandler} */
      {
        scheme: "https",
        domainHost: http.domainHost,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var ws = (
      /** @type {SchemeHandler} */
      {
        scheme: "ws",
        domainHost: true,
        parse: wsParse,
        serialize: wsSerialize
      }
    );
    var wss = (
      /** @type {SchemeHandler} */
      {
        scheme: "wss",
        domainHost: ws.domainHost,
        parse: ws.parse,
        serialize: ws.serialize
      }
    );
    var urn = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn",
        parse: urnParse,
        serialize: urnSerialize,
        skipNormalize: true
      }
    );
    var urnuuid = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn:uuid",
        parse: urnuuidParse,
        serialize: urnuuidSerialize,
        skipNormalize: true
      }
    );
    var SCHEMES = (
      /** @type {Record<SchemeName, SchemeHandler>} */
      {
        http,
        https,
        ws,
        wss,
        urn,
        "urn:uuid": urnuuid
      }
    );
    Object.setPrototypeOf(SCHEMES, null);
    function getSchemeHandler(scheme) {
      return scheme && (SCHEMES[
        /** @type {SchemeName} */
        scheme
      ] || SCHEMES[
        /** @type {SchemeName} */
        scheme.toLowerCase()
      ]) || void 0;
    }
    module.exports = {
      wsIsSecure,
      SCHEMES,
      isValidSchemeName,
      getSchemeHandler
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.5/node_modules/fast-uri/index.js
var require_fast_uri = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.5/node_modules/fast-uri/index.js"(exports, module) {
    "use strict";
    var { normalizeIPv6, removeDotSegments, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, escapePreservingEscapes, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = require_utils();
    var { SCHEMES, getSchemeHandler } = require_schemes();
    function normalize(uri, options) {
      if (typeof uri === "string") {
        uri = /** @type {T} */
        normalizeString(uri, options);
      } else if (typeof uri === "object") {
        uri = /** @type {T} */
        parse(serialize(uri, options), options);
      }
      return uri;
    }
    function resolve(baseURI, relativeURI, options) {
      const schemelessOptions = options ? Object.assign({ scheme: "null" }, options) : { scheme: "null" };
      const { parsed: baseParsed, malformedAuthorityOrPort: baseMalformed } = parseWithStatus(baseURI, schemelessOptions);
      const { parsed: relativeParsed, malformedAuthorityOrPort: relativeMalformed } = parseWithStatus(relativeURI, schemelessOptions);
      if (baseMalformed || relativeMalformed) {
        throw new Error(baseParsed.error || relativeParsed.error || "URI is malformed.");
      }
      const resolved = resolveComponent(baseParsed, relativeParsed, schemelessOptions, true);
      schemelessOptions.skipEscape = true;
      return serialize(resolved, schemelessOptions);
    }
    function resolveComponent(base, relative, options, skipNormalization) {
      const target = {};
      if (!skipNormalization) {
        base = parse(serialize(base, options), options);
        relative = parse(serialize(relative, options), options);
      }
      options = options || {};
      if (!options.tolerant && relative.scheme) {
        target.scheme = relative.scheme;
        target.userinfo = relative.userinfo;
        target.host = relative.host;
        target.port = relative.port;
        target.path = removeDotSegments(relative.path || "");
        target.query = relative.query;
      } else {
        if (relative.userinfo !== void 0 || relative.host !== void 0 || relative.port !== void 0) {
          target.userinfo = relative.userinfo;
          target.host = relative.host;
          target.port = relative.port;
          target.path = removeDotSegments(relative.path || "");
          target.query = relative.query;
        } else {
          if (!relative.path) {
            target.path = base.path;
            if (relative.query !== void 0) {
              target.query = relative.query;
            } else {
              target.query = base.query;
            }
          } else {
            if (relative.path[0] === "/") {
              target.path = removeDotSegments(relative.path);
            } else {
              if ((base.userinfo !== void 0 || base.host !== void 0 || base.port !== void 0) && !base.path) {
                target.path = "/" + relative.path;
              } else if (!base.path) {
                target.path = relative.path;
              } else {
                target.path = base.path.slice(0, base.path.lastIndexOf("/") + 1) + relative.path;
              }
              target.path = removeDotSegments(target.path);
            }
            target.query = relative.query;
          }
          target.userinfo = base.userinfo;
          target.host = base.host;
          target.port = base.port;
        }
        target.scheme = base.scheme;
      }
      target.fragment = relative.fragment;
      return target;
    }
    function equal(uriA, uriB, options) {
      const normalizedA = normalizeComparableURI(uriA, options);
      const normalizedB = normalizeComparableURI(uriB, options);
      return normalizedA !== void 0 && normalizedB !== void 0 && normalizedA.toLowerCase() === normalizedB.toLowerCase();
    }
    function serialize(cmpts, opts) {
      const component = {
        host: cmpts.host,
        scheme: cmpts.scheme,
        userinfo: cmpts.userinfo,
        port: cmpts.port,
        path: cmpts.path,
        query: cmpts.query,
        nid: cmpts.nid,
        nss: cmpts.nss,
        uuid: cmpts.uuid,
        fragment: cmpts.fragment,
        reference: cmpts.reference,
        resourceName: cmpts.resourceName,
        secure: cmpts.secure,
        error: ""
      };
      const options = Object.assign({}, opts);
      const uriTokens = [];
      const schemeHandler = getSchemeHandler(options.scheme || component.scheme);
      if (schemeHandler && schemeHandler.serialize) schemeHandler.serialize(component, options);
      if (component.path !== void 0) {
        if (!options.skipEscape) {
          component.path = escapePreservingEscapes(component.path);
          if (component.scheme !== void 0) {
            component.path = component.path.split("%3A").join(":");
          }
        } else {
          component.path = normalizePercentEncoding(component.path);
        }
      }
      if (options.reference !== "suffix" && component.scheme) {
        uriTokens.push(component.scheme, ":");
      }
      const authority = recomposeAuthority(component);
      if (authority !== void 0) {
        if (options.reference !== "suffix") {
          uriTokens.push("//");
        }
        uriTokens.push(authority);
        if (component.path && component.path[0] !== "/") {
          uriTokens.push("/");
        }
      }
      if (component.path !== void 0) {
        let s = component.path;
        if (!options.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
          s = removeDotSegments(s);
        }
        if (authority === void 0 && s[0] === "/" && s[1] === "/") {
          s = "/%2F" + s.slice(2);
        }
        uriTokens.push(s);
      }
      if (component.query !== void 0) {
        uriTokens.push("?", component.query);
      }
      if (component.fragment !== void 0) {
        uriTokens.push("#", component.fragment);
      }
      return uriTokens.join("");
    }
    var URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u;
    var AUTHORITY_PREFIX = /^(?:[^#/:?]+:)?\/\/([^/?#]*)/;
    var AUTHORITY_INTRODUCER_REGION = /^(?:[^#/:?]+:)?([/\\\t\n\r]*)/;
    function getParseError(parsed, matches) {
      if (matches[2] !== void 0 && parsed.path && parsed.path[0] !== "/") {
        return 'URI path must start with "/" when authority is present.';
      }
      if (typeof parsed.port === "number" && (parsed.port < 0 || parsed.port > 65535)) {
        return "URI port is malformed.";
      }
      return void 0;
    }
    function parseWithStatus(uri, opts) {
      const options = Object.assign({}, opts);
      const parsed = {
        scheme: void 0,
        userinfo: void 0,
        host: "",
        port: void 0,
        path: "",
        query: void 0,
        fragment: void 0
      };
      let malformedAuthorityOrPort = false;
      let isIP = false;
      if (options.reference === "suffix") {
        if (options.scheme) {
          uri = options.scheme + ":" + uri;
        } else {
          uri = "//" + uri;
        }
      }
      const authorityMatch = uri.match(AUTHORITY_PREFIX);
      if (authorityMatch !== null && authorityMatch[1].indexOf("\\") !== -1) {
        parsed.error = "URI authority must not contain a literal backslash.";
        malformedAuthorityOrPort = true;
      }
      const introducerMatch = uri.match(AUTHORITY_INTRODUCER_REGION);
      if (introducerMatch !== null) {
        const region = introducerMatch[1];
        const normalizedRegion = region.replace(/[\t\n\r]/g, "");
        if (normalizedRegion.length >= 2) {
          if (normalizedRegion.slice(0, 2) !== "//") {
            parsed.error = parsed.error || "URI authority must not contain a literal backslash.";
            malformedAuthorityOrPort = true;
          } else if (region.length !== normalizedRegion.length) {
            parsed.error = parsed.error || "URI authority introducer must not contain whitespace.";
            malformedAuthorityOrPort = true;
          }
        }
      }
      const matches = uri.match(URI_PARSE);
      if (matches) {
        parsed.scheme = matches[1];
        parsed.userinfo = matches[3];
        parsed.host = matches[4];
        parsed.port = parseInt(matches[5], 10);
        parsed.path = matches[6] || "";
        parsed.query = matches[7];
        parsed.fragment = matches[8];
        if (isNaN(parsed.port)) {
          parsed.port = matches[5];
        }
        const parseError = getParseError(parsed, matches);
        if (parseError !== void 0) {
          parsed.error = parsed.error || parseError;
          malformedAuthorityOrPort = true;
        }
        if (parsed.host) {
          const ipv4result = isIPv4(parsed.host);
          if (ipv4result === false) {
            const ipv6result = normalizeIPv6(parsed.host);
            parsed.host = ipv6result.host.toLowerCase();
            isIP = ipv6result.isIPV6;
          } else {
            isIP = true;
          }
        }
        if (parsed.scheme === void 0 && parsed.userinfo === void 0 && parsed.host === void 0 && parsed.port === void 0 && parsed.query === void 0 && !parsed.path) {
          parsed.reference = "same-document";
        } else if (parsed.scheme === void 0) {
          parsed.reference = "relative";
        } else if (parsed.fragment === void 0) {
          parsed.reference = "absolute";
        } else {
          parsed.reference = "uri";
        }
        if (options.reference && options.reference !== "suffix" && options.reference !== parsed.reference) {
          parsed.error = parsed.error || "URI is not a " + options.reference + " reference.";
        }
        const schemeHandler = getSchemeHandler(options.scheme || parsed.scheme);
        if (!options.unicodeSupport && (!schemeHandler || !schemeHandler.unicodeSupport)) {
          if (parsed.host && (options.domainHost || schemeHandler && schemeHandler.domainHost) && isIP === false && nonSimpleDomain(parsed.host)) {
            try {
              parsed.host = new URL("http://" + parsed.host).hostname;
            } catch (e) {
              parsed.error = parsed.error || "Host's domain name can not be converted to ASCII: " + e;
            }
          }
        }
        if (!schemeHandler || schemeHandler && !schemeHandler.skipNormalize) {
          if (uri.indexOf("%") !== -1) {
            if (parsed.scheme !== void 0) {
              parsed.scheme = unescape(parsed.scheme);
            }
            if (parsed.host !== void 0) {
              parsed.host = reescapeHostDelimiters(unescape(parsed.host), isIP);
            }
          }
          if (parsed.path) {
            parsed.path = normalizePathEncoding(parsed.path);
          }
          if (parsed.fragment) {
            try {
              parsed.fragment = encodeURI(decodeURIComponent(parsed.fragment));
            } catch {
              parsed.error = parsed.error || "URI malformed";
            }
          }
        }
        if (schemeHandler && schemeHandler.parse) {
          schemeHandler.parse(parsed, options);
        }
      } else {
        parsed.error = parsed.error || "URI can not be parsed.";
      }
      return { parsed, malformedAuthorityOrPort };
    }
    function parse(uri, opts) {
      return parseWithStatus(uri, opts).parsed;
    }
    function normalizeString(uri, opts) {
      return normalizeStringWithStatus(uri, opts).normalized;
    }
    function normalizeStringWithStatus(uri, opts) {
      const { parsed, malformedAuthorityOrPort } = parseWithStatus(uri, opts);
      return {
        normalized: malformedAuthorityOrPort ? uri : serialize(parsed, opts),
        malformedAuthorityOrPort
      };
    }
    function normalizeComparableURI(uri, opts) {
      if (typeof uri === "string") {
        const { normalized, malformedAuthorityOrPort } = normalizeStringWithStatus(uri, opts);
        return malformedAuthorityOrPort ? void 0 : normalized;
      }
      if (typeof uri === "object") {
        return serialize(uri, opts);
      }
    }
    var fastUri = {
      SCHEMES,
      normalize,
      resolve,
      resolveComponent,
      equal,
      serialize,
      parse
    };
    module.exports = fastUri;
    module.exports.default = fastUri;
    module.exports.fastUri = fastUri;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/uri.js
var require_uri = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/uri.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var uri = require_fast_uri();
    uri.code = 'require("ajv/dist/runtime/uri").default';
    exports.default = uri;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/core.js
var require_core = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/core.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    var ref_error_1 = require_ref_error();
    var rules_1 = require_rules();
    var compile_1 = require_compile();
    var codegen_2 = require_codegen();
    var resolve_1 = require_resolve();
    var dataType_1 = require_dataType();
    var util_1 = require_util();
    var $dataRefSchema = require_data();
    var uri_1 = require_uri();
    var defaultRegExp = (str, flags) => new RegExp(str, flags);
    defaultRegExp.code = "new RegExp";
    var META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
    var EXT_SCOPE_NAMES = /* @__PURE__ */ new Set([
      "validate",
      "serialize",
      "parse",
      "wrapper",
      "root",
      "schema",
      "keyword",
      "pattern",
      "formats",
      "validate$data",
      "func",
      "obj",
      "Error"
    ]);
    var removedOptions = {
      errorDataPath: "",
      format: "`validateFormats: false` can be used instead.",
      nullable: '"nullable" keyword is supported by default.',
      jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
      extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
      missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
      processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
      sourceCode: "Use option `code: {source: true}`",
      strictDefaults: "It is default now, see option `strict`.",
      strictKeywords: "It is default now, see option `strict`.",
      uniqueItems: '"uniqueItems" keyword is always validated.',
      unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
      cache: "Map is used as cache, schema object as key.",
      serialize: "Map is used as cache, schema object as key.",
      ajvErrors: "It is default now."
    };
    var deprecatedOptions = {
      ignoreKeywordsWithRef: "",
      jsPropertySyntax: "",
      unicode: '"minLength"/"maxLength" account for unicode characters by default.'
    };
    var MAX_EXPRESSION = 200;
    function requiredOptions(o) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
      const s = o.strict;
      const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
      const optimize = _optz === true || _optz === void 0 ? 1 : _optz || 0;
      const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
      const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
      return {
        strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
        strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
        strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
        strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
        strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
        code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
        loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
        loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
        meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
        messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
        inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
        schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
        addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
        validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
        validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
        unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
        int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
        uriResolver
      };
    }
    var Ajv3 = class {
      constructor(opts = {}) {
        this.schemas = {};
        this.refs = {};
        this.formats = {};
        this._compilations = /* @__PURE__ */ new Set();
        this._loading = {};
        this._cache = /* @__PURE__ */ new Map();
        opts = this.opts = { ...opts, ...requiredOptions(opts) };
        const { es5, lines } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines });
        this.logger = getLogger(opts.logger);
        const formatOpt = opts.validateFormats;
        opts.validateFormats = false;
        this.RULES = (0, rules_1.getRules)();
        checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
        checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
        this._metaOpts = getMetaSchemaOptions.call(this);
        if (opts.formats)
          addInitialFormats.call(this);
        this._addVocabularies();
        this._addDefaultMetaSchema();
        if (opts.keywords)
          addInitialKeywords.call(this, opts.keywords);
        if (typeof opts.meta == "object")
          this.addMetaSchema(opts.meta);
        addInitialSchemas.call(this);
        opts.validateFormats = formatOpt;
      }
      _addVocabularies() {
        this.addKeyword("$async");
      }
      _addDefaultMetaSchema() {
        const { $data, meta, schemaId } = this.opts;
        let _dataRefSchema = $dataRefSchema;
        if (schemaId === "id") {
          _dataRefSchema = { ...$dataRefSchema };
          _dataRefSchema.id = _dataRefSchema.$id;
          delete _dataRefSchema.$id;
        }
        if (meta && $data)
          this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
      }
      defaultMeta() {
        const { meta, schemaId } = this.opts;
        return this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : void 0;
      }
      validate(schemaKeyRef, data) {
        let v;
        if (typeof schemaKeyRef == "string") {
          v = this.getSchema(schemaKeyRef);
          if (!v)
            throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
        } else {
          v = this.compile(schemaKeyRef);
        }
        const valid = v(data);
        if (!("$async" in v))
          this.errors = v.errors;
        return valid;
      }
      compile(schema, _meta) {
        const sch = this._addSchema(schema, _meta);
        return sch.validate || this._compileSchemaEnv(sch);
      }
      compileAsync(schema, meta) {
        if (typeof this.opts.loadSchema != "function") {
          throw new Error("options.loadSchema should be a function");
        }
        const { loadSchema } = this.opts;
        return runCompileAsync.call(this, schema, meta);
        async function runCompileAsync(_schema, _meta) {
          await loadMetaSchema.call(this, _schema.$schema);
          const sch = this._addSchema(_schema, _meta);
          return sch.validate || _compileAsync.call(this, sch);
        }
        async function loadMetaSchema($ref) {
          if ($ref && !this.getSchema($ref)) {
            await runCompileAsync.call(this, { $ref }, true);
          }
        }
        async function _compileAsync(sch) {
          try {
            return this._compileSchemaEnv(sch);
          } catch (e) {
            if (!(e instanceof ref_error_1.default))
              throw e;
            checkLoaded.call(this, e);
            await loadMissingSchema.call(this, e.missingSchema);
            return _compileAsync.call(this, sch);
          }
        }
        function checkLoaded({ missingSchema: ref, missingRef }) {
          if (this.refs[ref]) {
            throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
          }
        }
        async function loadMissingSchema(ref) {
          const _schema = await _loadSchema.call(this, ref);
          if (!this.refs[ref])
            await loadMetaSchema.call(this, _schema.$schema);
          if (!this.refs[ref])
            this.addSchema(_schema, ref, meta);
        }
        async function _loadSchema(ref) {
          const p = this._loading[ref];
          if (p)
            return p;
          try {
            return await (this._loading[ref] = loadSchema(ref));
          } finally {
            delete this._loading[ref];
          }
        }
      }
      // Adds schema to the instance
      addSchema(schema, key, _meta, _validateSchema = this.opts.validateSchema) {
        if (Array.isArray(schema)) {
          for (const sch of schema)
            this.addSchema(sch, void 0, _meta, _validateSchema);
          return this;
        }
        let id;
        if (typeof schema === "object") {
          const { schemaId } = this.opts;
          id = schema[schemaId];
          if (id !== void 0 && typeof id != "string") {
            throw new Error(`schema ${schemaId} must be string`);
          }
        }
        key = (0, resolve_1.normalizeId)(key || id);
        this._checkUnique(key);
        this.schemas[key] = this._addSchema(schema, _meta, key, _validateSchema, true);
        return this;
      }
      // Add schema that will be used to validate other schemas
      // options in META_IGNORE_OPTIONS are alway set to false
      addMetaSchema(schema, key, _validateSchema = this.opts.validateSchema) {
        this.addSchema(schema, key, true, _validateSchema);
        return this;
      }
      //  Validate schema against its meta-schema
      validateSchema(schema, throwOrLogError) {
        if (typeof schema == "boolean")
          return true;
        let $schema;
        $schema = schema.$schema;
        if ($schema !== void 0 && typeof $schema != "string") {
          throw new Error("$schema must be a string");
        }
        $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
        if (!$schema) {
          this.logger.warn("meta-schema not available");
          this.errors = null;
          return true;
        }
        const valid = this.validate($schema, schema);
        if (!valid && throwOrLogError) {
          const message = "schema is invalid: " + this.errorsText();
          if (this.opts.validateSchema === "log")
            this.logger.error(message);
          else
            throw new Error(message);
        }
        return valid;
      }
      // Get compiled schema by `key` or `ref`.
      // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
      getSchema(keyRef) {
        let sch;
        while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
          keyRef = sch;
        if (sch === void 0) {
          const { schemaId } = this.opts;
          const root = new compile_1.SchemaEnv({ schema: {}, schemaId });
          sch = compile_1.resolveSchema.call(this, root, keyRef);
          if (!sch)
            return;
          this.refs[keyRef] = sch;
        }
        return sch.validate || this._compileSchemaEnv(sch);
      }
      // Remove cached schema(s).
      // If no parameter is passed all schemas but meta-schemas are removed.
      // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
      // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
      removeSchema(schemaKeyRef) {
        if (schemaKeyRef instanceof RegExp) {
          this._removeAllSchemas(this.schemas, schemaKeyRef);
          this._removeAllSchemas(this.refs, schemaKeyRef);
          return this;
        }
        switch (typeof schemaKeyRef) {
          case "undefined":
            this._removeAllSchemas(this.schemas);
            this._removeAllSchemas(this.refs);
            this._cache.clear();
            return this;
          case "string": {
            const sch = getSchEnv.call(this, schemaKeyRef);
            if (typeof sch == "object")
              this._cache.delete(sch.schema);
            delete this.schemas[schemaKeyRef];
            delete this.refs[schemaKeyRef];
            return this;
          }
          case "object": {
            const cacheKey = schemaKeyRef;
            this._cache.delete(cacheKey);
            let id = schemaKeyRef[this.opts.schemaId];
            if (id) {
              id = (0, resolve_1.normalizeId)(id);
              delete this.schemas[id];
              delete this.refs[id];
            }
            return this;
          }
          default:
            throw new Error("ajv.removeSchema: invalid parameter");
        }
      }
      // add "vocabulary" - a collection of keywords
      addVocabulary(definitions) {
        for (const def of definitions)
          this.addKeyword(def);
        return this;
      }
      addKeyword(kwdOrDef, def) {
        let keyword;
        if (typeof kwdOrDef == "string") {
          keyword = kwdOrDef;
          if (typeof def == "object") {
            this.logger.warn("these parameters are deprecated, see docs for addKeyword");
            def.keyword = keyword;
          }
        } else if (typeof kwdOrDef == "object" && def === void 0) {
          def = kwdOrDef;
          keyword = def.keyword;
          if (Array.isArray(keyword) && !keyword.length) {
            throw new Error("addKeywords: keyword must be string or non-empty array");
          }
        } else {
          throw new Error("invalid addKeywords parameters");
        }
        checkKeyword.call(this, keyword, def);
        if (!def) {
          (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
          return this;
        }
        keywordMetaschema.call(this, def);
        const definition = {
          ...def,
          type: (0, dataType_1.getJSONTypes)(def.type),
          schemaType: (0, dataType_1.getJSONTypes)(def.schemaType)
        };
        (0, util_1.eachItem)(keyword, definition.type.length === 0 ? (k) => addRule.call(this, k, definition) : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
        return this;
      }
      getKeyword(keyword) {
        const rule = this.RULES.all[keyword];
        return typeof rule == "object" ? rule.definition : !!rule;
      }
      // Remove keyword
      removeKeyword(keyword) {
        const { RULES } = this;
        delete RULES.keywords[keyword];
        delete RULES.all[keyword];
        for (const group of RULES.rules) {
          const i = group.rules.findIndex((rule) => rule.keyword === keyword);
          if (i >= 0)
            group.rules.splice(i, 1);
        }
        return this;
      }
      // Add format
      addFormat(name, format) {
        if (typeof format == "string")
          format = new RegExp(format);
        this.formats[name] = format;
        return this;
      }
      errorsText(errors = this.errors, { separator = ", ", dataVar = "data" } = {}) {
        if (!errors || errors.length === 0)
          return "No errors";
        return errors.map((e) => `${dataVar}${e.instancePath} ${e.message}`).reduce((text, msg) => text + separator + msg);
      }
      $dataMetaSchema(metaSchema, keywordsJsonPointers) {
        const rules = this.RULES.all;
        metaSchema = JSON.parse(JSON.stringify(metaSchema));
        for (const jsonPointer of keywordsJsonPointers) {
          const segments = jsonPointer.split("/").slice(1);
          let keywords = metaSchema;
          for (const seg of segments)
            keywords = keywords[seg];
          for (const key in rules) {
            const rule = rules[key];
            if (typeof rule != "object")
              continue;
            const { $data } = rule.definition;
            const schema = keywords[key];
            if ($data && schema)
              keywords[key] = schemaOrData(schema);
          }
        }
        return metaSchema;
      }
      _removeAllSchemas(schemas, regex) {
        for (const keyRef in schemas) {
          const sch = schemas[keyRef];
          if (!regex || regex.test(keyRef)) {
            if (typeof sch == "string") {
              delete schemas[keyRef];
            } else if (sch && !sch.meta) {
              this._cache.delete(sch.schema);
              delete schemas[keyRef];
            }
          }
        }
      }
      _addSchema(schema, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
        let id;
        const { schemaId } = this.opts;
        if (typeof schema == "object") {
          id = schema[schemaId];
        } else {
          if (this.opts.jtd)
            throw new Error("schema must be object");
          else if (typeof schema != "boolean")
            throw new Error("schema must be object or boolean");
        }
        let sch = this._cache.get(schema);
        if (sch !== void 0)
          return sch;
        baseId = (0, resolve_1.normalizeId)(id || baseId);
        const localRefs = resolve_1.getSchemaRefs.call(this, schema, baseId);
        sch = new compile_1.SchemaEnv({ schema, schemaId, meta, baseId, localRefs });
        this._cache.set(sch.schema, sch);
        if (addSchema && !baseId.startsWith("#")) {
          if (baseId)
            this._checkUnique(baseId);
          this.refs[baseId] = sch;
        }
        if (validateSchema)
          this.validateSchema(schema, true);
        return sch;
      }
      _checkUnique(id) {
        if (this.schemas[id] || this.refs[id]) {
          throw new Error(`schema with key or id "${id}" already exists`);
        }
      }
      _compileSchemaEnv(sch) {
        if (sch.meta)
          this._compileMetaSchema(sch);
        else
          compile_1.compileSchema.call(this, sch);
        if (!sch.validate)
          throw new Error("ajv implementation error");
        return sch.validate;
      }
      _compileMetaSchema(sch) {
        const currentOpts = this.opts;
        this.opts = this._metaOpts;
        try {
          compile_1.compileSchema.call(this, sch);
        } finally {
          this.opts = currentOpts;
        }
      }
    };
    Ajv3.ValidationError = validation_error_1.default;
    Ajv3.MissingRefError = ref_error_1.default;
    exports.default = Ajv3;
    function checkOptions(checkOpts, options, msg, log = "error") {
      for (const key in checkOpts) {
        const opt = key;
        if (opt in options)
          this.logger[log](`${msg}: option ${key}. ${checkOpts[opt]}`);
      }
    }
    function getSchEnv(keyRef) {
      keyRef = (0, resolve_1.normalizeId)(keyRef);
      return this.schemas[keyRef] || this.refs[keyRef];
    }
    function addInitialSchemas() {
      const optsSchemas = this.opts.schemas;
      if (!optsSchemas)
        return;
      if (Array.isArray(optsSchemas))
        this.addSchema(optsSchemas);
      else
        for (const key in optsSchemas)
          this.addSchema(optsSchemas[key], key);
    }
    function addInitialFormats() {
      for (const name in this.opts.formats) {
        const format = this.opts.formats[name];
        if (format)
          this.addFormat(name, format);
      }
    }
    function addInitialKeywords(defs) {
      if (Array.isArray(defs)) {
        this.addVocabulary(defs);
        return;
      }
      this.logger.warn("keywords option as map is deprecated, pass array");
      for (const keyword in defs) {
        const def = defs[keyword];
        if (!def.keyword)
          def.keyword = keyword;
        this.addKeyword(def);
      }
    }
    function getMetaSchemaOptions() {
      const metaOpts = { ...this.opts };
      for (const opt of META_IGNORE_OPTIONS)
        delete metaOpts[opt];
      return metaOpts;
    }
    var noLogs = { log() {
    }, warn() {
    }, error() {
    } };
    function getLogger(logger) {
      if (logger === false)
        return noLogs;
      if (logger === void 0)
        return console;
      if (logger.log && logger.warn && logger.error)
        return logger;
      throw new Error("logger must implement log, warn and error methods");
    }
    var KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
    function checkKeyword(keyword, def) {
      const { RULES } = this;
      (0, util_1.eachItem)(keyword, (kwd) => {
        if (RULES.keywords[kwd])
          throw new Error(`Keyword ${kwd} is already defined`);
        if (!KEYWORD_NAME.test(kwd))
          throw new Error(`Keyword ${kwd} has invalid name`);
      });
      if (!def)
        return;
      if (def.$data && !("code" in def || "validate" in def)) {
        throw new Error('$data keyword must have "code" or "validate" function');
      }
    }
    function addRule(keyword, definition, dataType) {
      var _a;
      const post = definition === null || definition === void 0 ? void 0 : definition.post;
      if (dataType && post)
        throw new Error('keyword with "post" flag cannot have "type"');
      const { RULES } = this;
      let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
      if (!ruleGroup) {
        ruleGroup = { type: dataType, rules: [] };
        RULES.rules.push(ruleGroup);
      }
      RULES.keywords[keyword] = true;
      if (!definition)
        return;
      const rule = {
        keyword,
        definition: {
          ...definition,
          type: (0, dataType_1.getJSONTypes)(definition.type),
          schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType)
        }
      };
      if (definition.before)
        addBeforeRule.call(this, ruleGroup, rule, definition.before);
      else
        ruleGroup.rules.push(rule);
      RULES.all[keyword] = rule;
      (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
    }
    function addBeforeRule(ruleGroup, rule, before) {
      const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
      if (i >= 0) {
        ruleGroup.rules.splice(i, 0, rule);
      } else {
        ruleGroup.rules.push(rule);
        this.logger.warn(`rule ${before} is not defined`);
      }
    }
    function keywordMetaschema(def) {
      let { metaSchema } = def;
      if (metaSchema === void 0)
        return;
      if (def.$data && this.opts.$data)
        metaSchema = schemaOrData(metaSchema);
      def.validateSchema = this.compile(metaSchema, true);
    }
    var $dataRef = {
      $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#"
    };
    function schemaOrData(schema) {
      return { anyOf: [schema, $dataRef] };
    }
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/core/id.js
var require_id = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/core/id.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var def = {
      keyword: "id",
      code() {
        throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/core/ref.js
var require_ref = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/core/ref.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.callRef = exports.getValidate = void 0;
    var ref_error_1 = require_ref_error();
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var util_1 = require_util();
    var def = {
      keyword: "$ref",
      schemaType: "string",
      code(cxt) {
        const { gen, schema: $ref, it } = cxt;
        const { baseId, schemaEnv: env, validateName, opts, self } = it;
        const { root } = env;
        if (($ref === "#" || $ref === "#/") && baseId === root.baseId)
          return callRootRef();
        const schOrEnv = compile_1.resolveRef.call(self, root, baseId, $ref);
        if (schOrEnv === void 0)
          throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
        if (schOrEnv instanceof compile_1.SchemaEnv)
          return callValidate(schOrEnv);
        return inlineRefSchema(schOrEnv);
        function callRootRef() {
          if (env === root)
            return callRef(cxt, validateName, env, env.$async);
          const rootName = gen.scopeValue("root", { ref: root });
          return callRef(cxt, (0, codegen_1._)`${rootName}.validate`, root, root.$async);
        }
        function callValidate(sch) {
          const v = getValidate(cxt, sch);
          callRef(cxt, v, sch, sch.$async);
        }
        function inlineRefSchema(sch) {
          const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
          const valid = gen.name("valid");
          const schCxt = cxt.subschema({
            schema: sch,
            dataTypes: [],
            schemaPath: codegen_1.nil,
            topSchemaRef: schName,
            errSchemaPath: $ref
          }, valid);
          cxt.mergeEvaluated(schCxt);
          cxt.ok(valid);
        }
      }
    };
    function getValidate(cxt, sch) {
      const { gen } = cxt;
      return sch.validate ? gen.scopeValue("validate", { ref: sch.validate }) : (0, codegen_1._)`${gen.scopeValue("wrapper", { ref: sch })}.validate`;
    }
    exports.getValidate = getValidate;
    function callRef(cxt, v, sch, $async) {
      const { gen, it } = cxt;
      const { allErrors, schemaEnv: env, opts } = it;
      const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
      if ($async)
        callAsyncRef();
      else
        callSyncRef();
      function callAsyncRef() {
        if (!env.$async)
          throw new Error("async schema referenced by sync schema");
        const valid = gen.let("valid");
        gen.try(() => {
          gen.code((0, codegen_1._)`await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
          addEvaluatedFrom(v);
          if (!allErrors)
            gen.assign(valid, true);
        }, (e) => {
          gen.if((0, codegen_1._)`!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
          addErrorsFrom(e);
          if (!allErrors)
            gen.assign(valid, false);
        });
        cxt.ok(valid);
      }
      function callSyncRef() {
        cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
      }
      function addErrorsFrom(source) {
        const errs = (0, codegen_1._)`${source}.errors`;
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`);
        gen.assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
      }
      function addEvaluatedFrom(source) {
        var _a;
        if (!it.opts.unevaluated)
          return;
        const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
        if (it.props !== true) {
          if (schEvaluated && !schEvaluated.dynamicProps) {
            if (schEvaluated.props !== void 0) {
              it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
            }
          } else {
            const props = gen.var("props", (0, codegen_1._)`${source}.evaluated.props`);
            it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
          }
        }
        if (it.items !== true) {
          if (schEvaluated && !schEvaluated.dynamicItems) {
            if (schEvaluated.items !== void 0) {
              it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
            }
          } else {
            const items = gen.var("items", (0, codegen_1._)`${source}.evaluated.items`);
            it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
          }
        }
      }
    }
    exports.callRef = callRef;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/core/index.js
var require_core2 = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/core/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var id_1 = require_id();
    var ref_1 = require_ref();
    var core = [
      "$schema",
      "$id",
      "$defs",
      "$vocabulary",
      { keyword: "$comment" },
      "definitions",
      id_1.default,
      ref_1.default
    ];
    exports.default = core;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitNumber.js
var require_limitNumber = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitNumber.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`must be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    var def = {
      keyword: Object.keys(KWDs),
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        cxt.fail$data((0, codegen_1._)`${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/multipleOf.js
var require_multipleOf = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/multipleOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must be multiple of ${schemaCode}`,
      params: ({ schemaCode }) => (0, codegen_1._)`{multipleOf: ${schemaCode}}`
    };
    var def = {
      keyword: "multipleOf",
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, it } = cxt;
        const prec = it.opts.multipleOfPrecision;
        const res = gen.let("res");
        const invalid = prec ? (0, codegen_1._)`Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}` : (0, codegen_1._)`${res} !== parseInt(${res})`;
        cxt.fail$data((0, codegen_1._)`(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitLength.js
var require_limitLength = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitLength.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var ucs2length_1 = require_ucs2length();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxLength" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} characters`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxLength", "minLength"],
      type: "string",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode, it } = cxt;
        const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
        const len = it.opts.unicode === false ? (0, codegen_1._)`${data}.length` : (0, codegen_1._)`${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
        cxt.fail$data((0, codegen_1._)`${len} ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/pattern.js
var require_pattern = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/pattern.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match pattern "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{pattern: ${schemaCode}}`
    };
    var def = {
      keyword: "pattern",
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { data, $data, schema, schemaCode, it } = cxt;
        const u = it.opts.unicodeRegExp ? "u" : "";
        const regExp = $data ? (0, codegen_1._)`(new RegExp(${schemaCode}, ${u}))` : (0, code_1.usePattern)(cxt, schema);
        cxt.fail$data((0, codegen_1._)`!${regExp}.test(${data})`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitProperties.js
var require_limitProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxProperties" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} properties`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxProperties", "minProperties"],
      type: "object",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`Object.keys(${data}).length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/required.js
var require_required = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/required.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { missingProperty } }) => (0, codegen_1.str)`must have required property '${missingProperty}'`,
      params: ({ params: { missingProperty } }) => (0, codegen_1._)`{missingProperty: ${missingProperty}}`
    };
    var def = {
      keyword: "required",
      type: "object",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, schema, schemaCode, data, $data, it } = cxt;
        const { opts } = it;
        if (!$data && schema.length === 0)
          return;
        const useLoop = schema.length >= opts.loopRequired;
        if (it.allErrors)
          allErrorsMode();
        else
          exitOnErrorMode();
        if (opts.strictRequired) {
          const props = cxt.parentSchema.properties;
          const { definedProperties } = cxt.it;
          for (const requiredKey of schema) {
            if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === void 0 && !definedProperties.has(requiredKey)) {
              const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
              const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
              (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
            }
          }
        }
        function allErrorsMode() {
          if (useLoop || $data) {
            cxt.block$data(codegen_1.nil, loopAllRequired);
          } else {
            for (const prop of schema) {
              (0, code_1.checkReportMissingProp)(cxt, prop);
            }
          }
        }
        function exitOnErrorMode() {
          const missing = gen.let("missing");
          if (useLoop || $data) {
            const valid = gen.let("valid", true);
            cxt.block$data(valid, () => loopUntilMissing(missing, valid));
            cxt.ok(valid);
          } else {
            gen.if((0, code_1.checkMissingProp)(cxt, schema, missing));
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
          }
        }
        function loopAllRequired() {
          gen.forOf("prop", schemaCode, (prop) => {
            cxt.setParams({ missingProperty: prop });
            gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
          });
        }
        function loopUntilMissing(missing, valid) {
          cxt.setParams({ missingProperty: missing });
          gen.forOf(missing, schemaCode, () => {
            gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
            gen.if((0, codegen_1.not)(valid), () => {
              cxt.error();
              gen.break();
            });
          }, codegen_1.nil);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitItems.js
var require_limitItems = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/limitItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxItems" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} items`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxItems", "minItems"],
      type: "array",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`${data}.length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js
var require_uniqueItems = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dataType_1 = require_dataType();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: ({ params: { i, j } }) => (0, codegen_1.str)`must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
      params: ({ params: { i, j } }) => (0, codegen_1._)`{i: ${i}, j: ${j}}`
    };
    var def = {
      keyword: "uniqueItems",
      type: "array",
      schemaType: "boolean",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, parentSchema, schemaCode, it } = cxt;
        if (!$data && !schema)
          return;
        const valid = gen.let("valid");
        const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
        cxt.block$data(valid, validateUniqueItems, (0, codegen_1._)`${schemaCode} === false`);
        cxt.ok(valid);
        function validateUniqueItems() {
          const i = gen.let("i", (0, codegen_1._)`${data}.length`);
          const j = gen.let("j");
          cxt.setParams({ i, j });
          gen.assign(valid, true);
          gen.if((0, codegen_1._)`${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
        }
        function canOptimize() {
          return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
        }
        function loopN(i, j) {
          const item = gen.name("item");
          const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
          const indices = gen.const("indices", (0, codegen_1._)`{}`);
          gen.for((0, codegen_1._)`;${i}--;`, () => {
            gen.let(item, (0, codegen_1._)`${data}[${i}]`);
            gen.if(wrongType, (0, codegen_1._)`continue`);
            if (itemTypes.length > 1)
              gen.if((0, codegen_1._)`typeof ${item} == "string"`, (0, codegen_1._)`${item} += "_"`);
            gen.if((0, codegen_1._)`typeof ${indices}[${item}] == "number"`, () => {
              gen.assign(j, (0, codegen_1._)`${indices}[${item}]`);
              cxt.error();
              gen.assign(valid, false).break();
            }).code((0, codegen_1._)`${indices}[${item}] = ${i}`);
          });
        }
        function loopN2(i, j) {
          const eql = (0, util_1.useFunc)(gen, equal_1.default);
          const outer = gen.name("outer");
          gen.label(outer).for((0, codegen_1._)`;${i}--;`, () => gen.for((0, codegen_1._)`${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._)`${eql}(${data}[${i}], ${data}[${j}])`, () => {
            cxt.error();
            gen.assign(valid, false).break(outer);
          })));
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/const.js
var require_const = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/const.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to constant",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValue: ${schemaCode}}`
    };
    var def = {
      keyword: "const",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schemaCode, schema } = cxt;
        if ($data || schema && typeof schema == "object") {
          cxt.fail$data((0, codegen_1._)`!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
        } else {
          cxt.fail((0, codegen_1._)`${schema} !== ${data}`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/enum.js
var require_enum = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/enum.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to one of the allowed values",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValues: ${schemaCode}}`
    };
    var def = {
      keyword: "enum",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        if (!$data && schema.length === 0)
          throw new Error("enum must have non-empty array");
        const useLoop = schema.length >= it.opts.loopEnum;
        let eql;
        const getEql = () => eql !== null && eql !== void 0 ? eql : eql = (0, util_1.useFunc)(gen, equal_1.default);
        let valid;
        if (useLoop || $data) {
          valid = gen.let("valid");
          cxt.block$data(valid, loopEnum);
        } else {
          if (!Array.isArray(schema))
            throw new Error("ajv implementation error");
          const vSchema = gen.const("vSchema", schemaCode);
          valid = (0, codegen_1.or)(...schema.map((_x, i) => equalCode(vSchema, i)));
        }
        cxt.pass(valid);
        function loopEnum() {
          gen.assign(valid, false);
          gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._)`${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
        }
        function equalCode(vSchema, i) {
          const sch = schema[i];
          return typeof sch === "object" && sch !== null ? (0, codegen_1._)`${getEql()}(${data}, ${vSchema}[${i}])` : (0, codegen_1._)`${data} === ${sch}`;
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/index.js
var require_validation = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/validation/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var limitNumber_1 = require_limitNumber();
    var multipleOf_1 = require_multipleOf();
    var limitLength_1 = require_limitLength();
    var pattern_1 = require_pattern();
    var limitProperties_1 = require_limitProperties();
    var required_1 = require_required();
    var limitItems_1 = require_limitItems();
    var uniqueItems_1 = require_uniqueItems();
    var const_1 = require_const();
    var enum_1 = require_enum();
    var validation = [
      // number
      limitNumber_1.default,
      multipleOf_1.default,
      // string
      limitLength_1.default,
      pattern_1.default,
      // object
      limitProperties_1.default,
      required_1.default,
      // array
      limitItems_1.default,
      uniqueItems_1.default,
      // any
      { keyword: "type", schemaType: ["string", "array"] },
      { keyword: "nullable", schemaType: "boolean" },
      const_1.default,
      enum_1.default
    ];
    exports.default = validation;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js
var require_additionalItems = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateAdditionalItems = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "additionalItems",
      type: "array",
      schemaType: ["boolean", "object"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { parentSchema, it } = cxt;
        const { items } = parentSchema;
        if (!Array.isArray(items)) {
          (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
          return;
        }
        validateAdditionalItems(cxt, items);
      }
    };
    function validateAdditionalItems(cxt, items) {
      const { gen, schema, data, keyword, it } = cxt;
      it.items = true;
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      if (schema === false) {
        cxt.setParams({ len: items.length });
        cxt.pass((0, codegen_1._)`${len} <= ${items.length}`);
      } else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
        const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items.length}`);
        gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
        cxt.ok(valid);
      }
      function validateItems(valid) {
        gen.forRange("i", items.length, len, (i) => {
          cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
          if (!it.allErrors)
            gen.if((0, codegen_1.not)(valid), () => gen.break());
        });
      }
    }
    exports.validateAdditionalItems = validateAdditionalItems;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/items.js
var require_items = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/items.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateTuple = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "array", "boolean"],
      before: "uniqueItems",
      code(cxt) {
        const { schema, it } = cxt;
        if (Array.isArray(schema))
          return validateTuple(cxt, "additionalItems", schema);
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    function validateTuple(cxt, extraItems, schArr = cxt.schema) {
      const { gen, parentSchema, data, keyword, it } = cxt;
      checkStrictTuple(parentSchema);
      if (it.opts.unevaluated && schArr.length && it.items !== true) {
        it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
      }
      const valid = gen.name("valid");
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      schArr.forEach((sch, i) => {
        if ((0, util_1.alwaysValidSchema)(it, sch))
          return;
        gen.if((0, codegen_1._)`${len} > ${i}`, () => cxt.subschema({
          keyword,
          schemaProp: i,
          dataProp: i
        }, valid));
        cxt.ok(valid);
      });
      function checkStrictTuple(sch) {
        const { opts, errSchemaPath } = it;
        const l = schArr.length;
        const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
        if (opts.strictTuples && !fullTuple) {
          const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
          (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
        }
      }
    }
    exports.validateTuple = validateTuple;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js
var require_prefixItems = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var items_1 = require_items();
    var def = {
      keyword: "prefixItems",
      type: "array",
      schemaType: ["array"],
      before: "uniqueItems",
      code: (cxt) => (0, items_1.validateTuple)(cxt, "items")
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/items2020.js
var require_items2020 = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/items2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var additionalItems_1 = require_additionalItems();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { schema, parentSchema, it } = cxt;
        const { prefixItems } = parentSchema;
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        if (prefixItems)
          (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
        else
          cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/contains.js
var require_contains = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/contains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1.str)`must contain at least ${min} valid item(s)` : (0, codegen_1.str)`must contain at least ${min} and no more than ${max} valid item(s)`,
      params: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1._)`{minContains: ${min}}` : (0, codegen_1._)`{minContains: ${min}, maxContains: ${max}}`
    };
    var def = {
      keyword: "contains",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        let min;
        let max;
        const { minContains, maxContains } = parentSchema;
        if (it.opts.next) {
          min = minContains === void 0 ? 1 : minContains;
          max = maxContains;
        } else {
          min = 1;
        }
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        cxt.setParams({ min, max });
        if (max === void 0 && min === 0) {
          (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
          return;
        }
        if (max !== void 0 && min > max) {
          (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
          cxt.fail();
          return;
        }
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          let cond = (0, codegen_1._)`${len} >= ${min}`;
          if (max !== void 0)
            cond = (0, codegen_1._)`${cond} && ${len} <= ${max}`;
          cxt.pass(cond);
          return;
        }
        it.items = true;
        const valid = gen.name("valid");
        if (max === void 0 && min === 1) {
          validateItems(valid, () => gen.if(valid, () => gen.break()));
        } else if (min === 0) {
          gen.let(valid, true);
          if (max !== void 0)
            gen.if((0, codegen_1._)`${data}.length > 0`, validateItemsWithCount);
        } else {
          gen.let(valid, false);
          validateItemsWithCount();
        }
        cxt.result(valid, () => cxt.reset());
        function validateItemsWithCount() {
          const schValid = gen.name("_valid");
          const count = gen.let("count", 0);
          validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
        }
        function validateItems(_valid, block) {
          gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
              keyword: "contains",
              dataProp: i,
              dataPropType: util_1.Type.Num,
              compositeRule: true
            }, _valid);
            block();
          });
        }
        function checkLimits(count) {
          gen.code((0, codegen_1._)`${count}++`);
          if (max === void 0) {
            gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true).break());
          } else {
            gen.if((0, codegen_1._)`${count} > ${max}`, () => gen.assign(valid, false).break());
            if (min === 1)
              gen.assign(valid, true);
            else
              gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true));
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/dependencies.js
var require_dependencies = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/dependencies.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    exports.error = {
      message: ({ params: { property, depsCount, deps } }) => {
        const property_ies = depsCount === 1 ? "property" : "properties";
        return (0, codegen_1.str)`must have ${property_ies} ${deps} when property ${property} is present`;
      },
      params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._)`{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`
      // TODO change to reference
    };
    var def = {
      keyword: "dependencies",
      type: "object",
      schemaType: "object",
      error: exports.error,
      code(cxt) {
        const [propDeps, schDeps] = splitDependencies(cxt);
        validatePropertyDeps(cxt, propDeps);
        validateSchemaDeps(cxt, schDeps);
      }
    };
    function splitDependencies({ schema }) {
      const propertyDeps = {};
      const schemaDeps = {};
      for (const key in schema) {
        if (key === "__proto__")
          continue;
        const deps = Array.isArray(schema[key]) ? propertyDeps : schemaDeps;
        deps[key] = schema[key];
      }
      return [propertyDeps, schemaDeps];
    }
    function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
      const { gen, data, it } = cxt;
      if (Object.keys(propertyDeps).length === 0)
        return;
      const missing = gen.let("missing");
      for (const prop in propertyDeps) {
        const deps = propertyDeps[prop];
        if (deps.length === 0)
          continue;
        const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
        cxt.setParams({
          property: prop,
          depsCount: deps.length,
          deps: deps.join(", ")
        });
        if (it.allErrors) {
          gen.if(hasProperty, () => {
            for (const depProp of deps) {
              (0, code_1.checkReportMissingProp)(cxt, depProp);
            }
          });
        } else {
          gen.if((0, codegen_1._)`${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
          (0, code_1.reportMissingProp)(cxt, missing);
          gen.else();
        }
      }
    }
    exports.validatePropertyDeps = validatePropertyDeps;
    function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      for (const prop in schemaDeps) {
        if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
          continue;
        gen.if(
          (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties),
          () => {
            const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
            cxt.mergeValidEvaluated(schCxt, valid);
          },
          () => gen.var(valid, true)
          // TODO var
        );
        cxt.ok(valid);
      }
    }
    exports.validateSchemaDeps = validateSchemaDeps;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js
var require_propertyNames = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "property name must be valid",
      params: ({ params }) => (0, codegen_1._)`{propertyName: ${params.propertyName}}`
    };
    var def = {
      keyword: "propertyNames",
      type: "object",
      schemaType: ["object", "boolean"],
      error,
      code(cxt) {
        const { gen, schema, data, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        const valid = gen.name("valid");
        gen.forIn("key", data, (key) => {
          cxt.setParams({ propertyName: key });
          cxt.subschema({
            keyword: "propertyNames",
            data: key,
            dataTypes: ["string"],
            propertyName: key,
            compositeRule: true
          }, valid);
          gen.if((0, codegen_1.not)(valid), () => {
            cxt.error(true);
            if (!it.allErrors)
              gen.break();
          });
        });
        cxt.ok(valid);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js
var require_additionalProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var util_1 = require_util();
    var error = {
      message: "must NOT have additional properties",
      params: ({ params }) => (0, codegen_1._)`{additionalProperty: ${params.additionalProperty}}`
    };
    var def = {
      keyword: "additionalProperties",
      type: ["object"],
      schemaType: ["boolean", "object"],
      allowUndefined: true,
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, opts } = it;
        it.props = true;
        if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema))
          return;
        const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
        const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
        checkAdditionalProperties();
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function checkAdditionalProperties() {
          gen.forIn("key", data, (key) => {
            if (!props.length && !patProps.length)
              additionalPropertyCode(key);
            else
              gen.if(isAdditional(key), () => additionalPropertyCode(key));
          });
        }
        function isAdditional(key) {
          let definedProp;
          if (props.length > 8) {
            const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
            definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
          } else if (props.length) {
            definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._)`${key} === ${p}`));
          } else {
            definedProp = codegen_1.nil;
          }
          if (patProps.length) {
            definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._)`${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
          }
          return (0, codegen_1.not)(definedProp);
        }
        function deleteAdditional(key) {
          gen.code((0, codegen_1._)`delete ${data}[${key}]`);
        }
        function additionalPropertyCode(key) {
          if (opts.removeAdditional === "all" || opts.removeAdditional && schema === false) {
            deleteAdditional(key);
            return;
          }
          if (schema === false) {
            cxt.setParams({ additionalProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.name("valid");
            if (opts.removeAdditional === "failing") {
              applyAdditionalSchema(key, valid, false);
              gen.if((0, codegen_1.not)(valid), () => {
                cxt.reset();
                deleteAdditional(key);
              });
            } else {
              applyAdditionalSchema(key, valid);
              if (!allErrors)
                gen.if((0, codegen_1.not)(valid), () => gen.break());
            }
          }
        }
        function applyAdditionalSchema(key, valid, errors) {
          const subschema = {
            keyword: "additionalProperties",
            dataProp: key,
            dataPropType: util_1.Type.Str
          };
          if (errors === false) {
            Object.assign(subschema, {
              compositeRule: true,
              createErrors: false,
              allErrors: false
            });
          }
          cxt.subschema(subschema, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/properties.js
var require_properties = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/properties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var validate_1 = require_validate();
    var code_1 = require_code2();
    var util_1 = require_util();
    var additionalProperties_1 = require_additionalProperties();
    var def = {
      keyword: "properties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === void 0) {
          additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
        }
        const allProps = (0, code_1.allSchemaProperties)(schema);
        for (const prop of allProps) {
          it.definedProperties.add(prop);
        }
        if (it.opts.unevaluated && allProps.length && it.props !== true) {
          it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
        }
        const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema[p]));
        if (properties.length === 0)
          return;
        const valid = gen.name("valid");
        for (const prop of properties) {
          if (hasDefault(prop)) {
            applyPropertySchema(prop);
          } else {
            gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
            applyPropertySchema(prop);
            if (!it.allErrors)
              gen.else().var(valid, true);
            gen.endIf();
          }
          cxt.it.definedProperties.add(prop);
          cxt.ok(valid);
        }
        function hasDefault(prop) {
          return it.opts.useDefaults && !it.compositeRule && schema[prop].default !== void 0;
        }
        function applyPropertySchema(prop) {
          cxt.subschema({
            keyword: "properties",
            schemaProp: prop,
            dataProp: prop
          }, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js
var require_patternProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var util_2 = require_util();
    var def = {
      keyword: "patternProperties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, data, parentSchema, it } = cxt;
        const { opts } = it;
        const patterns = (0, code_1.allSchemaProperties)(schema);
        const alwaysValidPatterns = patterns.filter((p) => (0, util_1.alwaysValidSchema)(it, schema[p]));
        if (patterns.length === 0 || alwaysValidPatterns.length === patterns.length && (!it.opts.unevaluated || it.props === true)) {
          return;
        }
        const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
        const valid = gen.name("valid");
        if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
          it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
        }
        const { props } = it;
        validatePatternProperties();
        function validatePatternProperties() {
          for (const pat of patterns) {
            if (checkProperties)
              checkMatchingProperties(pat);
            if (it.allErrors) {
              validateProperties(pat);
            } else {
              gen.var(valid, true);
              validateProperties(pat);
              gen.if(valid);
            }
          }
        }
        function checkMatchingProperties(pat) {
          for (const prop in checkProperties) {
            if (new RegExp(pat).test(prop)) {
              (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
            }
          }
        }
        function validateProperties(pat) {
          gen.forIn("key", data, (key) => {
            gen.if((0, codegen_1._)`${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
              const alwaysValid = alwaysValidPatterns.includes(pat);
              if (!alwaysValid) {
                cxt.subschema({
                  keyword: "patternProperties",
                  schemaProp: pat,
                  dataProp: key,
                  dataPropType: util_2.Type.Str
                }, valid);
              }
              if (it.opts.unevaluated && props !== true) {
                gen.assign((0, codegen_1._)`${props}[${key}]`, true);
              } else if (!alwaysValid && !it.allErrors) {
                gen.if((0, codegen_1.not)(valid), () => gen.break());
              }
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/not.js
var require_not = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/not.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "not",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      code(cxt) {
        const { gen, schema, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          cxt.fail();
          return;
        }
        const valid = gen.name("valid");
        cxt.subschema({
          keyword: "not",
          compositeRule: true,
          createErrors: false,
          allErrors: false
        }, valid);
        cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
      },
      error: { message: "must NOT be valid" }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/anyOf.js
var require_anyOf = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/anyOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var def = {
      keyword: "anyOf",
      schemaType: "array",
      trackErrors: true,
      code: code_1.validateUnion,
      error: { message: "must match a schema in anyOf" }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/oneOf.js
var require_oneOf = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/oneOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "must match exactly one schema in oneOf",
      params: ({ params }) => (0, codegen_1._)`{passingSchemas: ${params.passing}}`
    };
    var def = {
      keyword: "oneOf",
      schemaType: "array",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        if (it.opts.discriminator && parentSchema.discriminator)
          return;
        const schArr = schema;
        const valid = gen.let("valid", false);
        const passing = gen.let("passing", null);
        const schValid = gen.name("_valid");
        cxt.setParams({ passing });
        gen.block(validateOneOf);
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
        function validateOneOf() {
          schArr.forEach((sch, i) => {
            let schCxt;
            if ((0, util_1.alwaysValidSchema)(it, sch)) {
              gen.var(schValid, true);
            } else {
              schCxt = cxt.subschema({
                keyword: "oneOf",
                schemaProp: i,
                compositeRule: true
              }, schValid);
            }
            if (i > 0) {
              gen.if((0, codegen_1._)`${schValid} && ${valid}`).assign(valid, false).assign(passing, (0, codegen_1._)`[${passing}, ${i}]`).else();
            }
            gen.if(schValid, () => {
              gen.assign(valid, true);
              gen.assign(passing, i);
              if (schCxt)
                cxt.mergeEvaluated(schCxt, codegen_1.Name);
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/allOf.js
var require_allOf = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/allOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "allOf",
      schemaType: "array",
      code(cxt) {
        const { gen, schema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        const valid = gen.name("valid");
        schema.forEach((sch, i) => {
          if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
          const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
          cxt.ok(valid);
          cxt.mergeEvaluated(schCxt);
        });
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/if.js
var require_if = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/if.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params }) => (0, codegen_1.str)`must match "${params.ifClause}" schema`,
      params: ({ params }) => (0, codegen_1._)`{failingKeyword: ${params.ifClause}}`
    };
    var def = {
      keyword: "if",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, parentSchema, it } = cxt;
        if (parentSchema.then === void 0 && parentSchema.else === void 0) {
          (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
        }
        const hasThen = hasSchema(it, "then");
        const hasElse = hasSchema(it, "else");
        if (!hasThen && !hasElse)
          return;
        const valid = gen.let("valid", true);
        const schValid = gen.name("_valid");
        validateIf();
        cxt.reset();
        if (hasThen && hasElse) {
          const ifClause = gen.let("ifClause");
          cxt.setParams({ ifClause });
          gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
        } else if (hasThen) {
          gen.if(schValid, validateClause("then"));
        } else {
          gen.if((0, codegen_1.not)(schValid), validateClause("else"));
        }
        cxt.pass(valid, () => cxt.error(true));
        function validateIf() {
          const schCxt = cxt.subschema({
            keyword: "if",
            compositeRule: true,
            createErrors: false,
            allErrors: false
          }, schValid);
          cxt.mergeEvaluated(schCxt);
        }
        function validateClause(keyword, ifClause) {
          return () => {
            const schCxt = cxt.subschema({ keyword }, schValid);
            gen.assign(valid, schValid);
            cxt.mergeValidEvaluated(schCxt, valid);
            if (ifClause)
              gen.assign(ifClause, (0, codegen_1._)`${keyword}`);
            else
              cxt.setParams({ ifClause: keyword });
          };
        }
      }
    };
    function hasSchema(it, keyword) {
      const schema = it.schema[keyword];
      return schema !== void 0 && !(0, util_1.alwaysValidSchema)(it, schema);
    }
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/thenElse.js
var require_thenElse = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/thenElse.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["then", "else"],
      schemaType: ["object", "boolean"],
      code({ keyword, parentSchema, it }) {
        if (parentSchema.if === void 0)
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/index.js
var require_applicator = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/applicator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var additionalItems_1 = require_additionalItems();
    var prefixItems_1 = require_prefixItems();
    var items_1 = require_items();
    var items2020_1 = require_items2020();
    var contains_1 = require_contains();
    var dependencies_1 = require_dependencies();
    var propertyNames_1 = require_propertyNames();
    var additionalProperties_1 = require_additionalProperties();
    var properties_1 = require_properties();
    var patternProperties_1 = require_patternProperties();
    var not_1 = require_not();
    var anyOf_1 = require_anyOf();
    var oneOf_1 = require_oneOf();
    var allOf_1 = require_allOf();
    var if_1 = require_if();
    var thenElse_1 = require_thenElse();
    function getApplicator(draft2020 = false) {
      const applicator = [
        // any
        not_1.default,
        anyOf_1.default,
        oneOf_1.default,
        allOf_1.default,
        if_1.default,
        thenElse_1.default,
        // object
        propertyNames_1.default,
        additionalProperties_1.default,
        dependencies_1.default,
        properties_1.default,
        patternProperties_1.default
      ];
      if (draft2020)
        applicator.push(prefixItems_1.default, items2020_1.default);
      else
        applicator.push(additionalItems_1.default, items_1.default);
      applicator.push(contains_1.default);
      return applicator;
    }
    exports.default = getApplicator;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/format/format.js
var require_format = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/format/format.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match format "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{format: ${schemaCode}}`
    };
    var def = {
      keyword: "format",
      type: ["number", "string"],
      schemaType: "string",
      $data: true,
      error,
      code(cxt, ruleType) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const { opts, errSchemaPath, schemaEnv, self } = it;
        if (!opts.validateFormats)
          return;
        if ($data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fDef = gen.const("fDef", (0, codegen_1._)`${fmts}[${schemaCode}]`);
          const fType = gen.let("fType");
          const format = gen.let("format");
          gen.if((0, codegen_1._)`typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._)`${fDef}.type || "string"`).assign(format, (0, codegen_1._)`${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._)`"string"`).assign(format, fDef));
          cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
          function unknownFmt() {
            if (opts.strictSchema === false)
              return codegen_1.nil;
            return (0, codegen_1._)`${schemaCode} && !${format}`;
          }
          function invalidFmt() {
            const callFormat = schemaEnv.$async ? (0, codegen_1._)`(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))` : (0, codegen_1._)`${format}(${data})`;
            const validData = (0, codegen_1._)`(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
            return (0, codegen_1._)`${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
          }
        }
        function validateFormat() {
          const formatDef = self.formats[schema];
          if (!formatDef) {
            unknownFormat();
            return;
          }
          if (formatDef === true)
            return;
          const [fmtType, format, fmtRef] = getFormat(formatDef);
          if (fmtType === ruleType)
            cxt.pass(validCondition());
          function unknownFormat() {
            if (opts.strictSchema === false) {
              self.logger.warn(unknownMsg());
              return;
            }
            throw new Error(unknownMsg());
            function unknownMsg() {
              return `unknown format "${schema}" ignored in schema at path "${errSchemaPath}"`;
            }
          }
          function getFormat(fmtDef) {
            const code = fmtDef instanceof RegExp ? (0, codegen_1.regexpCode)(fmtDef) : opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(schema)}` : void 0;
            const fmt = gen.scopeValue("formats", { key: schema, ref: fmtDef, code });
            if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
              return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._)`${fmt}.validate`];
            }
            return ["string", fmtDef, fmt];
          }
          function validCondition() {
            if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
              if (!schemaEnv.$async)
                throw new Error("async format in sync schema");
              return (0, codegen_1._)`await ${fmtRef}(${data})`;
            }
            return typeof format == "function" ? (0, codegen_1._)`${fmtRef}(${data})` : (0, codegen_1._)`${fmtRef}.test(${data})`;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/format/index.js
var require_format2 = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/format/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var format_1 = require_format();
    var format = [format_1.default];
    exports.default = format;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/metadata.js
var require_metadata = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/metadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.contentVocabulary = exports.metadataVocabulary = void 0;
    exports.metadataVocabulary = [
      "title",
      "description",
      "default",
      "deprecated",
      "readOnly",
      "writeOnly",
      "examples"
    ];
    exports.contentVocabulary = [
      "contentMediaType",
      "contentEncoding",
      "contentSchema"
    ];
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/draft7.js
var require_draft7 = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/draft7.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft7Vocabularies = [
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary
    ];
    exports.default = draft7Vocabularies;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/discriminator/types.js
var require_types = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/discriminator/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiscrError = void 0;
    var DiscrError;
    (function(DiscrError2) {
      DiscrError2["Tag"] = "tag";
      DiscrError2["Mapping"] = "mapping";
    })(DiscrError || (exports.DiscrError = DiscrError = {}));
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/discriminator/index.js
var require_discriminator = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/vocabularies/discriminator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var types_1 = require_types();
    var compile_1 = require_compile();
    var ref_error_1 = require_ref_error();
    var util_1 = require_util();
    var error = {
      message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag ? `tag "${tagName}" must be string` : `value of tag "${tagName}" must be in oneOf`,
      params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._)`{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`
    };
    var def = {
      keyword: "discriminator",
      type: "object",
      schemaType: "object",
      error,
      code(cxt) {
        const { gen, data, schema, parentSchema, it } = cxt;
        const { oneOf } = parentSchema;
        if (!it.opts.discriminator) {
          throw new Error("discriminator: requires discriminator option");
        }
        const tagName = schema.propertyName;
        if (typeof tagName != "string")
          throw new Error("discriminator: requires propertyName");
        if (schema.mapping)
          throw new Error("discriminator: mapping is not supported");
        if (!oneOf)
          throw new Error("discriminator: requires oneOf keyword");
        const valid = gen.let("valid", false);
        const tag = gen.const("tag", (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(tagName)}`);
        gen.if((0, codegen_1._)`typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
        cxt.ok(valid);
        function validateMapping() {
          const mapping = getMapping();
          gen.if(false);
          for (const tagValue in mapping) {
            gen.elseIf((0, codegen_1._)`${tag} === ${tagValue}`);
            gen.assign(valid, applyTagSchema(mapping[tagValue]));
          }
          gen.else();
          cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
          gen.endIf();
        }
        function applyTagSchema(schemaProp) {
          const _valid = gen.name("valid");
          const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
          cxt.mergeEvaluated(schCxt, codegen_1.Name);
          return _valid;
        }
        function getMapping() {
          var _a;
          const oneOfMapping = {};
          const topRequired = hasRequired(parentSchema);
          let tagRequired = true;
          for (let i = 0; i < oneOf.length; i++) {
            let sch = oneOf[i];
            if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
              const ref = sch.$ref;
              sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
              if (sch instanceof compile_1.SchemaEnv)
                sch = sch.schema;
              if (sch === void 0)
                throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
            }
            const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
            if (typeof propSch != "object") {
              throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
            }
            tagRequired = tagRequired && (topRequired || hasRequired(sch));
            addMappings(propSch, i);
          }
          if (!tagRequired)
            throw new Error(`discriminator: "${tagName}" must be required`);
          return oneOfMapping;
          function hasRequired({ required }) {
            return Array.isArray(required) && required.includes(tagName);
          }
          function addMappings(sch, i) {
            if (sch.const) {
              addMapping(sch.const, i);
            } else if (sch.enum) {
              for (const tagValue of sch.enum) {
                addMapping(tagValue, i);
              }
            } else {
              throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
            }
          }
          function addMapping(tagValue, i) {
            if (typeof tagValue != "string" || tagValue in oneOfMapping) {
              throw new Error(`discriminator: "${tagName}" values must be unique strings`);
            }
            oneOfMapping[tagValue] = i;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/refs/json-schema-draft-07.json
var require_json_schema_draft_07 = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/refs/json-schema-draft-07.json"(exports, module) {
    module.exports = {
      $schema: "http://json-schema.org/draft-07/schema#",
      $id: "http://json-schema.org/draft-07/schema#",
      title: "Core schema meta-schema",
      definitions: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $ref: "#" }
        },
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          allOf: [{ $ref: "#/definitions/nonNegativeInteger" }, { default: 0 }]
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      },
      type: ["object", "boolean"],
      properties: {
        $id: {
          type: "string",
          format: "uri-reference"
        },
        $schema: {
          type: "string",
          format: "uri"
        },
        $ref: {
          type: "string",
          format: "uri-reference"
        },
        $comment: {
          type: "string"
        },
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        readOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/definitions/nonNegativeInteger" },
        minLength: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        additionalItems: { $ref: "#" },
        items: {
          anyOf: [{ $ref: "#" }, { $ref: "#/definitions/schemaArray" }],
          default: true
        },
        maxItems: { $ref: "#/definitions/nonNegativeInteger" },
        minItems: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        contains: { $ref: "#" },
        maxProperties: { $ref: "#/definitions/nonNegativeInteger" },
        minProperties: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        required: { $ref: "#/definitions/stringArray" },
        additionalProperties: { $ref: "#" },
        definitions: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        properties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependencies: {
          type: "object",
          additionalProperties: {
            anyOf: [{ $ref: "#" }, { $ref: "#/definitions/stringArray" }]
          }
        },
        propertyNames: { $ref: "#" },
        const: true,
        enum: {
          type: "array",
          items: true,
          minItems: 1,
          uniqueItems: true
        },
        type: {
          anyOf: [
            { $ref: "#/definitions/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/definitions/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        format: { type: "string" },
        contentMediaType: { type: "string" },
        contentEncoding: { type: "string" },
        if: { $ref: "#" },
        then: { $ref: "#" },
        else: { $ref: "#" },
        allOf: { $ref: "#/definitions/schemaArray" },
        anyOf: { $ref: "#/definitions/schemaArray" },
        oneOf: { $ref: "#/definitions/schemaArray" },
        not: { $ref: "#" }
      },
      default: true
    };
  }
});

// node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/ajv.js
var require_ajv = __commonJS({
  "node_modules/.pnpm/ajv@8.17.1/node_modules/ajv/dist/ajv.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
    var core_1 = require_core();
    var draft7_1 = require_draft7();
    var discriminator_1 = require_discriminator();
    var draft7MetaSchema = require_json_schema_draft_07();
    var META_SUPPORT_DATA = ["/properties"];
    var META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
    var Ajv3 = class extends core_1.default {
      _addVocabularies() {
        super._addVocabularies();
        draft7_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        if (!this.opts.meta)
          return;
        const metaSchema = this.opts.$data ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA) : draft7MetaSchema;
        this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv = Ajv3;
    module.exports = exports = Ajv3;
    module.exports.Ajv = Ajv3;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv3;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// packages/player-input/src/contracts/index.ts
var import_ajv = __toESM(require_ajv(), 1);

// packages/player-input/src/contracts/limits.ts
var INPUT_LIMITS = Object.freeze({
  controls: 128,
  adapters: 16,
  sources: 32,
  scopesPerSource: 64,
  batchBytes: 65536,
  declarationBytes: 131072,
  eventsPerBatch: 128,
  jsonDepth: 16,
  jsonItems: 4096,
  queueBatches: 128,
  queueBytes: 262144
});

// packages/player-input/src/contracts/artifact.ts
var INPUT_BRIDGE_ABI = "player-input/1";
var INPUT_MANIFEST_PATH = "player-input/manifest.json";
var hash = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
var fields = (v, names) => Object.keys(v).length === names.length && Object.keys(v).every((k) => names.includes(k));
function validInputResourcePath(value) {
  return typeof value === "string" && value.length <= 256 && /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value) && value.split("/").every((p) => !!p && p !== "." && p !== "..");
}
function parsePlayerInputManifest(value) {
  const v = snapshotJson(value, 262144);
  if (!v || typeof v !== "object" || !fields(v, ["kind", "schemaVersion", "abiVersion", "controls", "controlsSha256", "dependencyIdentity", "resources"]) || v.kind !== "worldkit-player-input" || v.schemaVersion !== 1 || v.abiVersion !== INPUT_BRIDGE_ABI || !hash(v.controlsSha256) || !hash(v.dependencyIdentity)) throw Error("PLAYER_INPUT_MANIFEST_INVALID");
  const controls = parseControlDeclaration(v.controls);
  if (controls.adapters.some((a) => a.id !== "hands" && a.id !== "keyboard-mouse" && a.id !== "gamepad")) throw Error("PLAYER_INPUT_ADAPTER_UNSUPPORTED");
  if (!Array.isArray(v.resources) || !v.resources.length || v.resources.length > 32 || new Set(v.resources.map((r) => r.path)).size !== v.resources.length) throw Error("PLAYER_INPUT_RESOURCES_INVALID");
  let total = 0;
  for (const resource of v.resources) {
    if (!resource || !fields(resource, ["path", "sha256", "byteLength", "role", "adapter"]) || !validInputResourcePath(resource.path) || !hash(resource.sha256) || !Number.isSafeInteger(resource.byteLength) || resource.byteLength <= 0 || resource.byteLength > 32 * 1024 * 1024 || !["entry", "module", "worker", "wasm-loader", "wasm", "model", "license"].includes(resource.role) || !["core", ...controls.adapters.map((a) => a.id)].includes(resource.adapter)) throw Error("PLAYER_INPUT_RESOURCE_INVALID");
    total += resource.byteLength;
  }
  if (total > 64 * 1024 * 1024 || v.resources.filter((r) => r.role === "entry").length !== 1 || v.resources.find((r) => r.role === "entry").path !== "module.js") throw Error("PLAYER_INPUT_RESOURCES_INVALID");
  if (controls.adapters.some((a) => a.id === "hands")) {
    for (const role of ["worker", "wasm-loader", "wasm", "model"]) if (v.resources.filter((r) => r.adapter === "hands" && r.role === role).length !== 1) throw Error("PLAYER_INPUT_HANDS_CLOSURE_INVALID");
  }
  return v;
}
function playerInputMetadata(manifest, manifestSha256) {
  if (!hash(manifestSha256)) throw Error("PLAYER_INPUT_METADATA_INVALID");
  return { schemaVersion: 1, abiVersion: INPUT_BRIDGE_ABI, manifest: { path: INPUT_MANIFEST_PATH, sha256: manifestSha256 }, adapters: manifest.controls.adapters.map((a) => ({ id: a.id, required: a.required ?? false, permissions: a.id === "hands" ? ["camera"] : [] })) };
}
function parsePlayerInputMetadata(value) {
  const v = snapshotJson(value);
  if (!v || typeof v !== "object" || !fields(v, ["schemaVersion", "abiVersion", "manifest", "adapters"]) || v.schemaVersion !== 1 || v.abiVersion !== INPUT_BRIDGE_ABI || !v.manifest || !fields(v.manifest, ["path", "sha256"]) || v.manifest.path !== INPUT_MANIFEST_PATH || !hash(v.manifest.sha256) || !Array.isArray(v.adapters) || v.adapters.length > 3 || new Set(v.adapters.map((a) => a.id)).size !== v.adapters.length) throw Error("PLAYER_INPUT_METADATA_INVALID");
  for (const adapter of v.adapters) if (!adapter || !fields(adapter, ["id", "required", "permissions"]) || !["hands", "keyboard-mouse", "gamepad"].includes(adapter.id) || typeof adapter.required !== "boolean" || canonicalJson(adapter.permissions) !== canonicalJson(adapter.id === "hands" ? ["camera"] : [])) throw Error("PLAYER_INPUT_METADATA_INVALID");
  return v;
}

// packages/player-input/src/contracts/index.ts
var SOURCE_STATUSES = Object.freeze(["idle", "starting", "running", "suspended", "error", "disposed"]);
var CANCEL_REASONS = Object.freeze(["source-lost", "suspended", "disconnected", "binding-changed", "reset", "disposed", "mapping-error", "queue-expired", "queue-overflow"]);
var identifier = /^[A-Za-z][A-Za-z0-9._-]{0,63}$/;
var validInputName = (name) => typeof name === "string" && identifier.test(name);
function jsonBytes(value) {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}
function snapshotJson(value, maxBytes = INPUT_LIMITS.batchBytes) {
  const seen = /* @__PURE__ */ new Set();
  let items = 0;
  const copy = (v, depth) => {
    if (++items > INPUT_LIMITS.jsonItems || depth > INPUT_LIMITS.jsonDepth) throw Error("INPUT_JSON_BUDGET");
    if (v === null || typeof v === "boolean" || typeof v === "string") return v;
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (!v || typeof v !== "object" || seen.has(v)) throw Error("INPUT_JSON_INVALID");
    const prototype = Object.getPrototypeOf(v);
    if (!Array.isArray(v) && prototype !== Object.prototype && prototype !== null) throw Error("INPUT_JSON_INVALID");
    seen.add(v);
    let result2;
    if (Array.isArray(v)) {
      if (v.length > INPUT_LIMITS.jsonItems || Object.keys(v).length !== v.length) throw Error("INPUT_JSON_INVALID");
      result2 = Object.freeze(Array.from({ length: v.length }, (_, i) => {
        const descriptor = Object.getOwnPropertyDescriptor(v, String(i));
        if (!descriptor || !Object.hasOwn(descriptor, "value")) throw Error("INPUT_JSON_INVALID");
        return copy(descriptor.value, depth + 1);
      }));
    } else {
      const out = {};
      for (const key of Object.keys(v).sort()) {
        const descriptor = Object.getOwnPropertyDescriptor(v, key);
        if (!Object.hasOwn(descriptor, "value")) throw Error("INPUT_JSON_INVALID");
        Object.defineProperty(out, key, { value: copy(descriptor.value, depth + 1), enumerable: true });
      }
      result2 = Object.freeze(out);
    }
    seen.delete(v);
    return result2;
  };
  const result = copy(value, 0);
  if (jsonBytes(result) > maxBytes) throw Error("INPUT_JSON_BUDGET");
  return result;
}
var canonicalJson = (value) => JSON.stringify(snapshotJson(value, INPUT_LIMITS.declarationBytes));
var object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var fields2 = (v, required, optional = []) => required.every((k) => Object.hasOwn(v, k)) && Object.keys(v).every((k) => required.includes(k) || optional.includes(k));
function deltaShape(value, zero = false) {
  if (typeof value === "number") return !zero || value === 0;
  if (!value || typeof value !== "object") return false;
  const values = Object.values(value);
  return values.length > 0 && values.every((v) => deltaShape(v, zero));
}
function parseControlDeclaration(value) {
  const v = snapshotJson(value, INPUT_LIMITS.declarationBytes);
  if (!object(v) || !fields2(v, ["schemaVersion", "adapters", "controls"]) || v.schemaVersion !== 1 || !Array.isArray(v.adapters) || v.adapters.length > INPUT_LIMITS.adapters || !object(v.controls) || Object.keys(v.controls).length > INPUT_LIMITS.controls) throw Error("INPUT_DECLARATION_INVALID");
  const ids = /* @__PURE__ */ new Set();
  for (const adapter of v.adapters) {
    if (!object(adapter) || !fields2(adapter, ["id"], ["required", "options"]) || !validInputName(adapter.id) || ids.has(adapter.id) || adapter.required !== void 0 && typeof adapter.required !== "boolean" || adapter.options !== void 0 && !object(adapter.options)) throw Error("INPUT_ADAPTER_INVALID");
    ids.add(adapter.id);
  }
  for (const [name, control] of Object.entries(v.controls)) {
    if (!validInputName(name) || !object(control) || !fields2(control, ["kind", "schema", "neutral"], ["unit"]) || !["state", "button", "delta"].includes(String(control.kind)) || !object(control.schema) || control.schema.$async === true || control.unit !== void 0 && typeof control.unit !== "string") throw Error("INPUT_CONTROL_INVALID");
    if (control.kind === "button" && (control.neutral !== false || control.schema.type !== "boolean") || control.kind === "delta" && !deltaShape(control.neutral, true)) throw Error("INPUT_NEUTRAL_INVALID");
  }
  return v;
}
function compileControls(value) {
  const v = parseControlDeclaration(value);
  const sealed = typeof __WORLDKIT_INPUT_SCHEMA_VALIDATORS__ === "undefined" ? void 0 : __WORLDKIT_INPUT_SCHEMA_VALIDATORS__;
  const ajv2 = sealed ? void 0 : new import_ajv.default({ strict: true, validateFormats: false, addUsedSchema: false }), validators = /* @__PURE__ */ new Map();
  for (const [name, control] of Object.entries(v.controls)) {
    if (!validInputName(name) || !object(control) || !fields2(control, ["kind", "schema", "neutral"], ["unit"]) || !["state", "button", "delta"].includes(String(control.kind)) || !object(control.schema) || control.unit !== void 0 && typeof control.unit !== "string") throw Error("INPUT_CONTROL_INVALID");
    let validate;
    try {
      if (control.schema.$async === true) throw Error("async schema");
      if (sealed) {
        const key = canonicalJson(control.schema);
        if (!Object.hasOwn(sealed, key)) throw Error("INPUT_SCHEMA_UNSEALED");
        validate = sealed[key];
      } else validate = ajv2.compile(control.schema);
    } catch (error) {
      throw Error("INPUT_SCHEMA_INVALID: " + String(error));
    }
    if (!validate(control.neutral) || control.kind === "button" && (control.neutral !== false || control.schema.type !== "boolean") || control.kind === "delta" && !deltaShape(control.neutral, true)) throw Error("INPUT_NEUTRAL_INVALID");
    validators.set(name, validate);
  }
  const declaration = v;
  return { declaration, value(name, value2) {
    const validator = validators.get(name);
    if (!validator) throw Error("INPUT_CONTROL_UNKNOWN: " + name);
    const copy = snapshotJson(value2);
    if (!validator(copy)) throw Error("INPUT_VALUE_INVALID: " + name);
    if (declaration.controls[name].kind === "delta" && !deltaShape(copy)) throw Error("INPUT_DELTA_INVALID");
    return copy;
  }, neutralState: () => Object.freeze(Object.fromEntries(Object.entries(declaration.controls).filter(([, d]) => d.kind !== "delta").map(([name, d]) => [name, d.neutral]))) };
}

// packages/player-input/src/adapters/hands/resources.ts
var HANDS_ASSETS = Object.freeze({ mediapipeVersion: "1.1.0", wasmLoader: "vision_wasm_module_internal.js", wasmBinary: "vision_wasm_module_internal.wasm", model: Object.freeze({ url: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", sha256: "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1", byteLength: 7819105 }) });

// packages/player-input/src/adapters/hands/public-assets.ts
var directory = "https://worldkit-cdn.loopit.com.cn/runtime/worldkit-sdk/shared/mediapipe/";
var vision = `tasks-vision/${HANDS_ASSETS.mediapipeVersion}/wasm`;
var files = {
  model: { folder: "models/hand-landmarker/float16/v1", name: "hand_landmarker.task", sha256: HANDS_ASSETS.model.sha256, bytes: HANDS_ASSETS.model.byteLength },
  "wasm-loader": { folder: vision, name: HANDS_ASSETS.wasmLoader, sha256: "70eff3956521b7de058d7173a4935c95e4a223c26ea624b9f5a936d3a043dcb0", bytes: 335431 },
  wasm: { folder: vision, name: HANDS_ASSETS.wasmBinary, sha256: "ee03b14a878e6c3c053a1bfa62e166dc45244be54dc0bbe61c578f710b771f6a", bytes: 12997272 }
};
function publicHandsAsset(ref) {
  if (ref.adapter !== "hands" || !Object.hasOwn(files, ref.role)) return;
  const file = files[ref.role];
  if (ref.sha256 === file.sha256 && ref.byteLength === file.bytes) {
    return new URL(`${file.folder}/${file.name}`, directory);
  }
}

// packages/player-input/src/browser/config.ts
var CAMERA_DEFAULTS = Object.freeze({ width: 640, height: 480, frameRate: 30, maxConsumers: 4 });
var PROJECT_INPUT_RESOURCE_TIMEOUT_MILLISECONDS = 3e4;
var PROJECT_INPUT_HANDS_DELEGATE = "CPU";

// packages/player-input/src/browser/project-resources.ts
var sha = async (bytes) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((n) => n.toString(16).padStart(2, "0")).join("");
async function loadProjectInput(session, signal, ports = {}) {
  const { baseUrl, ...metadata } = session.input, expected = parsePlayerInputMetadata(metadata);
  if (expected.abiVersion !== INPUT_BRIDGE_ABI) throw Error("PLAYER_INPUT_ABI_UNSUPPORTED");
  const base = new URL(baseUrl);
  if (!["https:", "http:"].includes(base.protocol) || base.origin !== new URL(session.baseUrl).origin || base.username || base.password || base.search || base.hash) throw Error("PLAYER_INPUT_RESOURCE_ORIGIN_INVALID");
  const fetchImpl = ports.fetch ?? fetch, urls = /* @__PURE__ */ new Set();
  let disposed = false, handsPromise, handsSignal, materialized;
  const read = async (url, max, hash2, requestSignal, publicCopy = false) => {
    if (disposed || signal.aborted || requestSignal.aborted) throw new DOMException("Input attachment retired", "AbortError");
    if (!publicCopy && (url.origin !== base.origin || !url.pathname.startsWith(base.pathname))) throw Error("PLAYER_INPUT_RESOURCE_ORIGIN_INVALID");
    const response = await fetchImpl(url, { headers: publicCopy ? {} : { Authorization: "Bearer " + session.accessToken }, signal: AbortSignal.any([signal, requestSignal, AbortSignal.timeout(PROJECT_INPUT_RESOURCE_TIMEOUT_MILLISECONDS)]), redirect: "error", credentials: "omit" });
    if (!response.ok) throw Error("PLAYER_INPUT_FETCH_" + response.status);
    const length = response.headers.get("content-length");
    if (length !== null && Number(length) > max) throw Error("PLAYER_INPUT_RESOURCE_BUDGET");
    const chunks = [], reader = response.body?.getReader();
    let total = 0;
    if (!reader) throw Error("PLAYER_INPUT_RESOURCE_EMPTY");
    try {
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > max) throw Error("PLAYER_INPUT_RESOURCE_BUDGET");
        chunks.push(value);
      }
    } catch (error) {
      await reader.cancel().catch(() => {
      });
      throw error;
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    if (disposed || signal.aborted || requestSignal.aborted) throw new DOMException("Input attachment retired", "AbortError");
    if (await sha(bytes) !== hash2) throw Error("PLAYER_INPUT_RESOURCE_HASH_MISMATCH");
    return bytes;
  };
  const objectURL = (bytes, type) => {
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    urls.add(url);
    return url;
  };
  const dispose = () => {
    disposed = true;
    for (const url of urls) URL.revokeObjectURL(url);
    urls.clear();
  };
  try {
    const manifest = parsePlayerInputManifest(JSON.parse(new TextDecoder().decode(await read(new URL(expected.manifest.path, base), 262144, expected.manifest.sha256, signal))));
    if (canonicalJson(playerInputMetadata(manifest, expected.manifest.sha256)) !== canonicalJson(expected) || await sha(new TextEncoder().encode(canonicalJson(manifest.controls))) !== manifest.controlsSha256) throw Error("PLAYER_INPUT_METADATA_MISMATCH");
    const resource = async (ref, requestSignal = signal) => {
      const publicUrl = session.accessToken ? publicHandsAsset(ref) : void 0;
      if (publicUrl) {
        try {
          const bytes2 = await read(publicUrl, ref.byteLength, ref.sha256, requestSignal, true);
          if (bytes2.byteLength !== ref.byteLength) throw Error("PLAYER_INPUT_RESOURCE_HASH_MISMATCH");
          return bytes2;
        } catch (error) {
          if (disposed || signal.aborted || requestSignal.aborted) throw error;
        }
      }
      const bytes = await read(new URL("player-input/" + ref.path, base), ref.byteLength, ref.sha256, requestSignal);
      if (bytes.byteLength !== ref.byteLength) throw Error("PLAYER_INPUT_RESOURCE_HASH_MISMATCH");
      return bytes;
    };
    const entry = manifest.resources.find((r) => r.role === "entry"), entryURL = objectURL(await resource(entry), "text/javascript");
    const module = await (ports.importModule ?? ((url) => import(
      /* @vite-ignore */
      /* webpackIgnore: true */
      url
    )))(entryURL);
    if (disposed || signal.aborted) throw new DOMException("Input attachment retired", "AbortError");
    if (module.abiVersion !== INPUT_BRIDGE_ABI || typeof module.setup !== "function" || typeof module.createInputRuntime !== "function" || canonicalJson(module.controls) !== canonicalJson(manifest.controls)) throw Error("PLAYER_INPUT_MODULE_ABI_INVALID");
    const hands = { get workerURL() {
      return materialized?.workerURL ?? "";
    }, get modelURL() {
      return materialized?.modelURL ?? "";
    }, get wasmLoaderURL() {
      return materialized?.wasmLoaderURL ?? "";
    }, get wasmBinaryURL() {
      return materialized?.wasmBinaryURL ?? "";
    }, delegate: PROJECT_INPUT_HANDS_DELEGATE };
    return { manifest, module, hands, prepareHands(requestSignal = signal) {
      if (!manifest.controls.adapters.some((a) => a.id === "hands")) return Promise.reject(Error("PLAYER_INPUT_ADAPTER_UNDECLARED"));
      if (disposed || signal.aborted || requestSignal.aborted) return Promise.reject(new DOMException("Input attachment retired", "AbortError"));
      if (materialized) return Promise.resolve();
      if (handsPromise && !handsSignal?.aborted) return handsPromise;
      handsSignal = requestSignal;
      let attempt;
      attempt = (async () => {
        const refs = ["worker", "model", "wasm-loader", "wasm"].map((role) => manifest.resources.find((r) => r.adapter === "hands" && r.role === role));
        const bytes = await Promise.all(refs.map((ref) => resource(ref, requestSignal)));
        if (disposed || signal.aborted || requestSignal.aborted) throw new DOMException("Input attachment retired", "AbortError");
        materialized = { workerURL: objectURL(bytes[0], "text/javascript"), modelURL: objectURL(bytes[1], "application/octet-stream"), wasmLoaderURL: objectURL(bytes[2], "text/javascript"), wasmBinaryURL: objectURL(bytes[3], "application/wasm"), delegate: PROJECT_INPUT_HANDS_DELEGATE };
      })().catch((error) => {
        if (handsPromise === attempt) handsPromise = void 0;
        throw error;
      });
      handsPromise = attempt;
      return attempt;
    }, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

// packages/player-input/src/project.ts
function resolveProjectInputOptions(options) {
  if (options === void 0) return Object.freeze({});
  if (!options || typeof options !== "object" || Array.isArray(options) || Object.keys(options).some((key) => !["combine", "config"].includes(key))) throw Error("PLAYER_INPUT_OPTIONS_INVALID");
  const value = options;
  if (value.config !== void 0 && (!value.config || typeof value.config !== "object" || Array.isArray(value.config) || Object.keys(value.config).some((key) => key !== "observationGraceMs"))) throw Error("PLAYER_INPUT_OPTIONS_INVALID");
  if (value.combine !== void 0 && (!value.combine || typeof value.combine !== "object" || Array.isArray(value.combine) || Object.values(value.combine).some((combine) => typeof combine !== "function"))) throw Error("PLAYER_INPUT_OPTIONS_INVALID");
  return Object.freeze({ ...value.combine !== void 0 ? { combine: Object.freeze({ ...value.combine }) } : {}, ...value.config !== void 0 ? { config: Object.freeze({ ...value.config }) } : {} });
}

// packages/three-world/src/config/semantic-input.ts
var SEMANTIC_INPUT_POLICY = Object.freeze({ inputLeaseMs: 250, minLeaseMs: 150, maxLeaseMs: 1500, queueMaxAgeMs: 200 });

// packages/world-ui/src/presentation-ready.ts
function abortable(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      cleanup();
      reject(signal.reason);
    };
    const cleanup = () => signal.removeEventListener("abort", abort);
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (error) => {
        cleanup();
        reject(error);
      }
    );
  });
}

// packages/world-ui/src/schema.ts
var import_ajv2 = __toESM(require_ajv(), 1);
var ajv = new import_ajv2.default({ allErrors: true, strict: true });
var forbidden = /* @__PURE__ */ new Set(["__proto__", "prototype", "constructor"]);
function assertJson(value, depth = 0) {
  if (depth > 32) throw new Error("UI_JSON_DEPTH");
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number" && Number.isFinite(value)) return;
  if (Array.isArray(value)) {
    for (const v of value) assertJson(v, depth + 1);
    return;
  }
  if (typeof value === "object" && value && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    for (const [key, v] of Object.entries(value)) {
      if (forbidden.has(key)) throw new Error("UI_UNSAFE_KEY");
      assertJson(v, depth + 1);
    }
    return;
  }
  throw new Error("UI_JSON_INVALID");
}
function compileStateSchema(schema) {
  assertJson(schema);
  return ajv.compile(schema);
}
function requireValid(check, value, label) {
  if (!check(value)) throw new Error(`${label}: ${ajv.errorsText(check.errors, { separator: "; " })}`);
}
var BUILTIN_COMPONENTS = {
  HudLayer: { propsSchema: { type: "object", additionalProperties: false, properties: {} }, bindableProps: [], animatableProps: {}, slots: ["default"], events: [] },
  Text: { propsSchema: { type: "object", additionalProperties: false, required: ["text"], properties: { text: { type: "string" } } }, bindableProps: ["text"], animatableProps: {}, slots: [], events: [] }
};
function validateCatalog(catalog) {
  assertJson(catalog);
  if (catalog.schemaVersion !== 1 || !catalog.catalogId || !catalog.components || !catalog.actions) throw new Error("UI_CATALOG_INVALID");
  for (const [name, c] of Object.entries(catalog.components)) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name) || Object.hasOwn(BUILTIN_COMPONENTS, name)) throw new Error(`UI_COMPONENT_NAME: ${name}`);
    if (c.propsSchema.type !== "object" || !Array.isArray(c.bindableProps) || !Array.isArray(c.slots) || !Array.isArray(c.events) || !c.animatableProps) throw new Error(`UI_COMPONENT_SCHEMA: ${name}`);
    compileStateSchema(c.propsSchema);
    const properties = c.propsSchema.properties;
    for (const p of c.bindableProps) if (!properties?.[p]) throw new Error(`UI_BINDABLE_PROP: ${name}.${p}`);
    for (const [p, a] of Object.entries(c.animatableProps)) if (!c.bindableProps.includes(p) || a.interpolation !== "number" || properties?.[p]?.type !== "number" || properties?.[a.fallbackProp]?.type !== "number" || !a.presentationProperty) throw new Error(`UI_ANIMATABLE_PROP: ${name}.${p}`);
  }
  for (const action of Object.values(catalog.actions)) compileStateSchema(action.paramsSchema);
}

// packages/creator-host/src/browser/local-world-actions.ts
function createLocalWorldActions(world, catalog, read) {
  const validators = Object.fromEntries(Object.entries(catalog.actions).map(([name, action]) => [name, compileStateSchema(action.paramsSchema)]));
  return async (name, params) => {
    if (world.playerInputHeld) throw Error("STREAM_INPUT_HELD");
    const binding = read();
    const action = binding?.world === world && Object.hasOwn(binding.actions, name) ? binding.actions[name] : void 0;
    const validate = Object.hasOwn(validators, name) ? validators[name] : void 0;
    if (typeof action !== "function" || !validate) throw Error("UI_ACTION_UNKNOWN");
    const copy = structuredClone(params);
    requireValid(validate, copy, "UI_ACTION_PARAMS");
    return action(copy);
  };
}

// packages/creator-host/src/config/project-input.ts
var CREATOR_INPUT_ACTION_POLICY = Object.freeze({ maxPending: 64, timeoutMs: 35e3 });
var CREATOR_INPUT_STARTUP_TIMEOUT_MS = 1e4;

// packages/creator-host/src/browser/project-input.ts
function createCreatorProjectInput(options) {
  const lifetime = new AbortController(), port = options.world.playerControls;
  if (!port) throw Error("CREATOR_PLAYER_CONTROLS_MISSING");
  const controls = compileControls(port.controls);
  let loaded, runtime, attachment;
  let lease, loading, starting;
  let actions, flow;
  let disposed = false, retiring = false, generation = 0, revision = 0, pendingActions = 0;
  let selfCheck, recoveryCommit;
  let recovering = false, startAbort;
  const retire = (reason = "suspended", release = true) => {
    if (retiring) return;
    retiring = true;
    try {
      recoveryCommit?.();
      recoveryCommit = void 0;
      startAbort?.abort(Error("CREATOR_INPUT_START_CANCELLED"));
      startAbort = void 0;
      starting = void 0;
      revision++;
      flow?.abort(Error("CREATOR_ACTION_RESULT_UNKNOWN"));
      flow = void 0;
      runtime?.cancel(reason);
      selfCheck?.setStatus("idle");
      for (const adapter of attachment?.adapters ?? []) adapter.stop();
      if (release) {
        const old = lease;
        lease = void 0;
        old?.dispose();
      }
    } finally {
      retiring = false;
    }
  };
  const stop = (reason = "suspended", release = true) => {
    recovering = false;
    retire(reason, release);
  };
  const onInvalidated = (reason) => {
    if (retiring) return;
    if (reason === "suspended" && !flow && (recovering || starting)) return;
    const wasActive = !!flow || !!recoveryCommit || !!starting || recovering;
    retire(reason, reason === "reset");
    const expectedRevision = revision;
    const arm = () => {
      recoveryCommit = options.world.onAfterFixedUpdate(() => {
        if (!options.world.isRunning || options.world.playerInputHeld) return;
        recoveryCommit?.();
        recoveryCommit = void 0;
        rearm();
      });
    };
    const rearm = () => queueMicrotask(() => {
      if (disposed || revision !== expectedRevision) return;
      if (!options.world.isRunning || options.world.playerInputHeld) {
        arm();
        return;
      }
      void start().catch((error) => {
        if (error instanceof Error && error.message === "CREATOR_INPUT_START_CANCELLED") return;
        console.error("CREATOR_INPUT_RESTART_FAILED", error);
      });
    });
    if (reason === "reset" && wasActive) {
      recovering = true;
      arm();
    } else if (reason === "queue-expired" || reason === "disconnected" || reason === "suspended" && wasActive && options.world.playerInputHeld) {
      recovering = true;
      rearm();
    } else recovering = false;
  };
  const invalidated = port.onInvalidated(onInvalidated);
  const readBinding = () => window.__WORLDKIT_STREAM_WORLD__;
  async function localActions() {
    const read = async (relative) => {
      const response = await fetch(new URL(relative, new URL("./world-ui/", options.session.input.baseUrl)), { signal: lifetime.signal, redirect: "error" });
      if (!response.ok) throw Error("CREATOR_INPUT_ACTION_CATALOG_UNAVAILABLE");
      return response.json();
    };
    const manifest = await read("manifest.json"), catalog = await read(manifest.catalog.path);
    validateCatalog(catalog);
    return createLocalWorldActions(options.world, catalog, readBinding);
  }
  async function action(name, params) {
    const parameters = snapshotJson(params);
    const active = flow, current = generation;
    if (!active || !port.isBound(current)) throw Error("STREAM_INPUT_INACTIVE");
    if (pendingActions >= CREATOR_INPUT_ACTION_POLICY.maxPending) throw Error("STREAM_ACTION_BACKPRESSURE");
    const signal = AbortSignal.any([active.signal, AbortSignal.timeout(CREATOR_INPUT_ACTION_POLICY.timeoutMs)]);
    pendingActions++;
    try {
      actions ??= localActions().catch((error) => {
        actions = void 0;
        throw error;
      });
      const dispatch = await abortable(actions, signal);
      if (signal.aborted || !port.isBound(current)) throw Error("STREAM_INPUT_INACTIVE");
      const actionId = crypto.randomUUID();
      await abortable(dispatch(name, parameters), signal);
      if (disposed || flow !== active || !port.isBound(current)) throw Error("CREATOR_ACTION_RESULT_UNKNOWN");
      return { actionId, status: "completed" };
    } finally {
      pendingActions--;
    }
  }
  async function prepare() {
    try {
      loaded = await loadProjectInput(options.session, lifetime.signal);
      if (disposed) {
        loaded.dispose();
        return;
      }
      if (canonicalJson(port.controls) !== canonicalJson(loaded.manifest.controls)) throw Error("CREATOR_INPUT_DECLARATION_MISMATCH");
      const custom = resolveProjectInputOptions(loaded.module.inputOptions);
      runtime = loaded.module.createInputRuntime({ ...custom, controls: loaded.manifest.controls, sender: { send: (batch) => port.submit(batch) ? "accepted" : "closed", cancel: (reason) => port.cancel(reason) }, onError: (error) => console.error("CREATOR_INPUT_MAPPING_FAILED", error) });
      const candidate = await loaded.module.setup({ input: runtime, target: options.target, signal: lifetime.signal, devices: { acquireCamera: async () => {
        throw Error("CREATOR_DEVICE_SELECTION_REQUIRED");
      } }, resources: loaded.manifest.controls.adapters.some((a) => a.id === "hands") ? { hands: loaded.hands } : {}, action });
      if (disposed) {
        for (const adapter of candidate.adapters) adapter.dispose();
        candidate.dispose();
        return;
      }
      attachment = candidate;
      const ids = candidate.adapters.map((a) => a.adapterId);
      if (ids.length !== new Set(ids).size || ids.length !== loaded.manifest.controls.adapters.length || ids.some((id) => !loaded.manifest.controls.adapters.some((a) => a.id === id))) throw Error("CREATOR_INPUT_ADAPTER_MISMATCH");
    } catch (error) {
      for (const adapter of attachment?.adapters ?? []) adapter.dispose();
      attachment?.dispose();
      attachment = void 0;
      runtime?.dispose();
      runtime = void 0;
      loaded?.dispose();
      loaded = void 0;
      loading = void 0;
      throw error;
    }
  }
  async function waitForCommit(signal, ready = () => true) {
    let stopWaiting = () => {
    };
    try {
      await abortable(new Promise((resolve) => {
        stopWaiting = options.world.onAfterFixedUpdate(() => {
          if (ready()) resolve();
        });
      }), signal);
    } finally {
      stopWaiting();
    }
  }
  function start() {
    if (new URLSearchParams(location.search).get("controls") === "off") return Promise.resolve();
    if (disposed) return Promise.reject(Error("CREATOR_INPUT_DISPOSED"));
    if (starting) return starting;
    retire("binding-changed");
    const attemptRevision = revision, request = new AbortController();
    startAbort = request;
    const signal = AbortSignal.any([lifetime.signal, request.signal]);
    let attempt;
    attempt = (async () => {
      await abortable(loading ??= prepare(), signal);
      signal.throwIfAborted();
      await waitForCommit(AbortSignal.any([signal, AbortSignal.timeout(CREATOR_INPUT_STARTUP_TIMEOUT_MS)]));
      if (!options.world.isRunning || options.world.playerInputHeld)
        await waitForCommit(signal, () => options.world.isRunning && !options.world.playerInputHeld);
      signal.throwIfAborted();
      retiring = true;
      try {
        lease = options.world.acquireRemoteInput({ onClear: () => onInvalidated("suspended") });
        const current = ++generation;
        flow = new AbortController();
        port.bind({ generation: current, inputLeaseMs: SEMANTIC_INPUT_POLICY.inputLeaseMs });
        runtime.bind({ generation: current, inputLeaseMs: SEMANTIC_INPUT_POLICY.inputLeaseMs });
      } finally {
        retiring = false;
      }
      for (const adapter of attachment.adapters) if (adapter.adapterId === "keyboard-mouse") {
        await adapter.start();
        signal.throwIfAborted();
      }
      recovering = false;
    })().catch((error) => {
      if (revision === attemptRevision && !disposed) stop("suspended");
      throw error;
    }).finally(() => {
      if (starting === attempt) starting = void 0;
      if (startAbort === request) startAbort = void 0;
    });
    starting = attempt;
    return attempt;
  }
  return {
    start,
    stop,
    async apply(value) {
      if (disposed || !options.world.isRunning) throw Error("CREATOR_INPUT_NOT_RUNNING");
      if (!runtime || !port.isBound(generation)) await start();
      if (!runtime || !port.isBound(generation)) throw Error("CREATOR_INPUT_NOT_READY");
      const input = snapshotJson(value);
      for (const [name, value2] of Object.entries(input.state ?? {})) {
        if (controls.declaration.controls[name]?.kind === "delta") throw Error("INPUT_CONTROL_KIND_INVALID");
        controls.value(name, value2);
      }
      for (const [name, value2] of Object.entries(input.deltas ?? {})) {
        if (controls.declaration.controls[name]?.kind !== "delta") throw Error("INPUT_CONTROL_KIND_INVALID");
        controls.value(name, value2);
      }
      for (const name of input.cancel ?? []) if (!Object.hasOwn(controls.declaration.controls, name)) throw Error("INPUT_CONTROL_UNDECLARED: " + name);
      selfCheck ??= runtime.createSource("creator-self-check", { sampling: "events" });
      selfCheck.setStatus("running");
      const writer = runtime.forSource(selfCheck);
      for (const name of input.cancel ?? []) writer.cancel(name, "source-lost");
      for (const [name, value2] of Object.entries(input.state ?? {})) if (!writer.set(name, value2)) throw Error("CREATOR_INPUT_REJECTED");
      for (const [name, value2] of Object.entries(input.deltas ?? {})) if (!writer.delta(name, value2)) throw Error("CREATOR_INPUT_REJECTED");
      runtime.flush();
      return { generation, sequence: runtime.inspect().lastSentSequence };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop("disposed");
      lifetime.abort();
      invalidated();
      for (const adapter of attachment?.adapters ?? []) adapter.dispose();
      attachment?.dispose();
      runtime?.dispose();
      loaded?.dispose();
    }
  };
}

// packages/creator-host/src/config/delivery-replay.ts
var CREATOR_REPLAY_LIMITS = Object.freeze({ maximumReportBytes: 16 * 1024 * 1024, maximumSemanticTraceBytes: 8 * 1024 * 1024 });

// packages/creator-host/src/browser/canvas-recorder.ts
function createCanvasRecorder(canvas, render) {
  let recorder, recordedChunks = [], stream;
  let captureIntervalMilliseconds = 1e3 / 3, lastCapturedAt = -Infinity;
  let recordingStartedAt = 0, initialFrameRequestedAt = 0, finalFrameRequestedAt = 0, requestedFrames = 0;
  const requestRecordedFrame = () => {
    const track = stream?.getVideoTracks()[0];
    if (track && "requestFrame" in track) {
      track.requestFrame();
      requestedFrames++;
    }
  };
  const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  async function flushCurrentCanvas(current) {
    const requestedAt = performance.now();
    requestRecordedFrame();
    render();
    await afterPaint();
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        current.removeEventListener("dataavailable", flushed);
        reject(new Error("THREE_VIDEO_FLUSH_TIMEOUT"));
      }, 5e3);
      const flushed = () => {
        clearTimeout(timeout);
        resolve();
      };
      current.addEventListener("dataavailable", flushed, { once: true });
      current.requestData();
    });
    return requestedAt;
  }
  async function finishRecording(inputEndedAt = performance.now()) {
    const current = recorder;
    if (!current) throw new Error("THREE_RECORDING_NOT_ACTIVE");
    const postrollStartedAt = performance.now();
    await flushCurrentCanvas(current);
    await new Promise((resolve) => setTimeout(resolve, captureIntervalMilliseconds));
    finalFrameRequestedAt = await flushCurrentCanvas(current);
    await new Promise((resolve) => setTimeout(resolve, Math.max(100, Math.min(250, captureIntervalMilliseconds / 2))));
    const stopRequestedAt = performance.now();
    await new Promise((resolve, reject) => {
      current.addEventListener("stop", () => resolve(), { once: true });
      current.addEventListener("error", (event) => reject(event), { once: true });
      current.stop();
    });
    const recorderStoppedAt = performance.now();
    stream?.getTracks().forEach((track) => track.stop());
    recorder = void 0;
    stream = void 0;
    const blob = new Blob(recordedChunks, { type: "video/webm" });
    recordedChunks = [];
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return { data, timing: {
      clock: "browser-performance",
      recordingStartedAtMilliseconds: recordingStartedAt,
      initialFrameRequestedAtMilliseconds: initialFrameRequestedAt,
      finalFrameRequestedAtMilliseconds: finalFrameRequestedAt,
      stopRequestedAtMilliseconds: stopRequestedAt,
      recorderStoppedAtMilliseconds: recorderStoppedAt,
      framePeriodSeconds: captureIntervalMilliseconds / 1e3,
      requestedFrames,
      postrollStartedAtMilliseconds: postrollStartedAt,
      postrollSeconds: (recorderStoppedAt - inputEndedAt) / 1e3
    } };
  }
  return {
    async begin(framesPerSecond) {
      if (recorder) throw new Error("THREE_RECORDING_ALREADY_ACTIVE");
      recordedChunks = [];
      requestedFrames = 0;
      captureIntervalMilliseconds = 1e3 / framesPerSecond;
      lastCapturedAt = -Infinity;
      stream = canvas().captureStream(0);
      recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 15e5 });
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size) recordedChunks.push(event.data);
      });
      const current = recorder;
      const started = new Promise((resolve, reject) => {
        current.addEventListener("start", () => resolve(), { once: true });
        current.addEventListener("error", (event) => reject(event), { once: true });
      });
      recordingStartedAt = performance.now();
      current.start(1e3);
      initialFrameRequestedAt = performance.now();
      requestRecordedFrame();
      render();
      await started;
      await flushCurrentCanvas(current);
    },
    finish: finishRecording,
    sample(now) {
      if (recorder?.state === "recording" && now - lastCapturedAt >= captureIntervalMilliseconds) {
        requestRecordedFrame();
        lastCapturedAt = now;
      }
    },
    dispose() {
      if (recorder?.state === "recording") recorder.stop();
      stream?.getTracks().forEach((track) => track.stop());
      recorder = void 0;
      stream = void 0;
      recordedChunks = [];
    }
  };
}

// packages/creator-host/src/browser/bridge.ts
import * as THREE5 from "three";

// packages/creator-host/src/browser/capture.ts
import * as THREE from "three";
function fail(code) {
  throw new Error(`THREE_CAPTURE_${code}`);
}
function belongs(object2, root) {
  for (let current = object2; current; current = current.parent) if (current === root) return true;
  return false;
}
function ownValue(values, id) {
  return values && Object.hasOwn(values, id) ? values[id] : void 0;
}
function selections(world) {
  if (!world.controlledObject?.isObject3D || !belongs(world.controlledObject, world.scene)) fail("CONTROLLED_OBJECT_NOT_IN_SCENE");
  const entries = Object.entries(world.targets), sourceId = entries.find(([id, object2]) => object2 === world.controlledObject && id !== "player")?.[0] ?? entries.find(([, object2]) => object2 === world.controlledObject)?.[0] ?? "player";
  const subjectRepresentative = ownValue(world.targetRepresentativesById, sourceId);
  if (subjectRepresentative && (subjectRepresentative.kind !== "object" || subjectRepresentative.object !== world.controlledObject)) fail("SUBJECT_MUST_BE_COMPLETE");
  const result = [{ descriptor: { id: "player", sourceEntityId: sourceId }, object: world.controlledObject }];
  const seenObjects = /* @__PURE__ */ new Set([world.controlledObject]), seenInstances = /* @__PURE__ */ new Map();
  const ids = world.captureTargetIds ?? entries.map(([id]) => id);
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string" || !id)) fail("TARGET_ORDER_INVALID");
  for (const id of ids) {
    const root = Object.hasOwn(world.targets, id) ? world.targets[id] : void 0;
    if (!root?.isObject3D || !belongs(root, world.scene)) fail("TARGET_NOT_IN_SCENE");
    const representative = ownValue(world.targetRepresentativesById, id);
    if (root === world.controlledObject) {
      if (representative && (representative.kind !== "object" || representative.object !== world.controlledObject)) fail("SUBJECT_MUST_BE_COMPLETE");
      continue;
    }
    if (id === "player") fail("PLAYER_ALIAS_CONFLICT");
    if (representative) {
      if (!["object", "instance"].includes(representative.kind) || !representative.object?.isObject3D || !belongs(representative.object, root)) fail("REPRESENTATIVE_NOT_IN_ENTITY");
      if (representative.kind === "instance" && (!representative.object.isInstancedMesh || !Number.isSafeInteger(representative.object.count) || !Number.isSafeInteger(representative.object.instanceMatrix.count) || representative.object.count < 0 || representative.object.count > representative.object.instanceMatrix.count || !Number.isSafeInteger(representative.instanceIndex) || representative.instanceIndex < 0 || representative.instanceIndex >= representative.object.count)) fail("INSTANCE_INVALID");
    }
    const object2 = representative?.object ?? root;
    if (representative?.kind === "instance") {
      const indices = seenInstances.get(representative.object) ?? /* @__PURE__ */ new Set();
      if (indices.has(representative.instanceIndex)) continue;
      indices.add(representative.instanceIndex);
      seenInstances.set(representative.object, indices);
    } else {
      if (seenObjects.has(object2)) continue;
      seenObjects.add(object2);
    }
    result.push({ descriptor: { id, sourceEntityId: id, ...representative ? { representative: { kind: representative.kind, objectUuid: object2.uuid, ...representative.kind === "instance" ? { instanceIndex: representative.instanceIndex } : {} } } : {} }, object: object2, ...representative ? { representative } : {} });
  }
  return result;
}
function captureTargets(world) {
  return selections(world).map((value) => value.descriptor);
}
function basisFromMatrix(matrix, frontYawRadians) {
  if (!Number.isFinite(frontYawRadians)) throw new Error("THREE_TARGET_FRONT_YAW_INVALID");
  const rotation = new THREE.Quaternion();
  matrix.decompose(new THREE.Vector3(), rotation, new THREE.Vector3());
  const front = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), frontYawRadians).applyQuaternion(rotation).normalize();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(rotation).normalize();
  const right = front.clone().cross(up).normalize();
  return { front, right, back: front.clone().negate(), up };
}
function targetTriviewBasis(object2, frontYawRadians = 0) {
  object2.updateWorldMatrix(true, false);
  return basisFromMatrix(object2.matrixWorld, frontYawRadians);
}
function visibleObjectBounds(root) {
  const bounds = new THREE.Box3(), vertex = new THREE.Vector3();
  root.updateWorldMatrix(true, true);
  const visit = (object2, isRoot = false) => {
    if (!isRoot && !object2.visible) return;
    const mesh = object2, geometry = mesh.geometry, material = mesh.material;
    const materialVisible = !material || (Array.isArray(material) ? material.some((value) => value.visible) : material.visible);
    if (geometry && materialVisible) {
      if (object2.isInstancedMesh) {
        const instances = object2;
        instances.computeBoundingBox();
        if (instances.boundingBox) bounds.union(instances.boundingBox.clone().applyMatrix4(object2.matrixWorld));
      } else {
        const positions = geometry.getAttribute("position");
        if (positions) for (let index = 0; index < positions.count; index++) {
          if (mesh.isMesh) mesh.getVertexPosition(index, vertex);
          else vertex.fromBufferAttribute(positions, index);
          bounds.expandByPoint(vertex.applyMatrix4(object2.matrixWorld));
        }
      }
    }
    for (const child of object2.children) visit(child);
  };
  visit(root, true);
  return bounds;
}
function playerTriviewApplicability(world) {
  const subject = selections(world)[0], bounds = visibleObjectBounds(subject.object);
  if (bounds.isEmpty()) return { status: "not-applicable", reason: "no-visible-geometry", subject: { id: "player", sourceEntityId: subject.descriptor.sourceEntityId, objectUuid: subject.object.uuid }, visibleGeometryBounds: null };
  if (![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) throw Error("THREE_TARGET_BOUNDS_INVALID");
  return { status: "required" };
}
function runtimeOverviewBounds(world) {
  const value = world.captureWorldBounds ?? world.world?.describeCapture().worldBounds ?? world.episode?.capabilities().worldBounds;
  if (!value) return null;
  const low = value?.minimumWorldMetersXYZ, high = value?.maximumWorldMetersXYZ;
  if (!low || !high || low.length !== 3 || high.length !== 3 || ![...low, ...high].every(Number.isFinite) || low.some((v, index) => v > high[index]) || low[0] === high[0] || low[2] === high[2]) fail("OVERVIEW_BOUNDS_INVALID");
  return new THREE.Box3(new THREE.Vector3(...low), new THREE.Vector3(...high));
}
function releaseProxy(proxy) {
  const errors = [], morph = proxy.morphTexture;
  for (const release of [() => proxy.removeFromParent(), () => proxy.dispose(), () => {
    if (morph && proxy.morphTexture === morph) {
      try {
        morph.dispose();
      } finally {
        proxy.morphTexture = null;
      }
    }
  }]) try {
    release();
  } catch (error) {
    errors.push(error);
  }
  if (errors.length) throw errors[0];
}
function instanceProxy(selection, scene) {
  const representative = selection.representative;
  if (representative?.kind !== "instance") return null;
  const source = representative.object, instance = new THREE.Matrix4();
  if (source.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || source.onAfterRender !== THREE.Object3D.prototype.onAfterRender) fail("INSTANCE_CALLBACK_UNSUPPORTED");
  if (Object.values(source.geometry.attributes).some((attribute) => attribute.isInstancedBufferAttribute)) fail("INSTANCE_ATTRIBUTES_UNSUPPORTED");
  source.getMatrixAt(representative.instanceIndex, instance);
  source.updateWorldMatrix(true, false);
  scene.updateWorldMatrix(true, false);
  const worldMatrix2 = source.matrixWorld.clone().multiply(instance);
  if (!worldMatrix2.elements.every(Number.isFinite) || !Number.isFinite(worldMatrix2.determinant()) || Math.abs(worldMatrix2.determinant()) < 1e-12 || Math.abs(scene.matrixWorld.determinant()) < 1e-12) fail("INSTANCE_TRANSFORM_INVALID");
  const proxy = new THREE.InstancedMesh(source.geometry, source.material, 1);
  try {
    proxy.name = `capture:${selection.descriptor.id}`;
    proxy.matrixAutoUpdate = false;
    proxy.matrix.copy(scene.matrixWorld.clone().invert().multiply(source.matrixWorld));
    proxy.matrixWorldNeedsUpdate = true;
    proxy.setMatrixAt(0, instance);
    if (source.instanceColor) {
      const color = new THREE.Color();
      source.getColorAt(representative.instanceIndex, color);
      if (!color.toArray().every(Number.isFinite)) fail("INSTANCE_COLOR_INVALID");
      proxy.setColorAt(0, color);
    }
    const morph = new THREE.Mesh(source.geometry, source.material);
    if (source.morphTexture) {
      source.getMorphAt(representative.instanceIndex, morph);
      proxy.setMorphAt(0, morph);
    }
    const bounds = new THREE.Box3(), position2 = source.geometry.getAttribute("position"), vertex = new THREE.Vector3();
    if (!position2) throw new Error("THREE_TARGET_BOUNDS_EMPTY");
    for (let index = 0; index < position2.count; index++) bounds.expandByPoint(morph.getVertexPosition(index, vertex).applyMatrix4(worldMatrix2));
    proxy.castShadow = source.castShadow;
    proxy.receiveShadow = source.receiveShadow;
    proxy.renderOrder = source.renderOrder;
    proxy.frustumCulled = false;
    scene.add(proxy);
    proxy.updateWorldMatrix(true, false, true);
    return { proxy, worldMatrix: worldMatrix2, bounds };
  } catch (error) {
    try {
      releaseProxy(proxy);
    } catch {
    }
    throw error;
  }
}
function captureObjectViews(world, view, entityIds = [], frontYawRadians = null) {
  let renderPrimary = false, failed = false;
  try {
    return withCapturePresentation(world, () => {
      if (view === "entity-triview" && entityIds.length > 1) fail("SINGLE_TARGET_REQUIRED");
      renderPrimary = world.renderer.getRenderTarget() === null;
      return capturePresentedObjectViews(world, view, entityIds, frontYawRadians);
    }, { view: "object" });
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    if (renderPrimary) try {
      withCapturePresentation(world, () => world.renderer.render(world.scene, world.camera));
    } catch (error) {
      if (!failed) throw error;
    }
  }
}
function withCapturePresentation(world, work, options) {
  return world.withPresentation ? world.withPresentation(work, options) : work();
}
function capturePresentedObjectViews(world, view, entityIds, frontYawRadians) {
  const { scene, renderer } = world;
  scene.updateMatrixWorld(true);
  if (view === "entity-triview" && entityIds.length > 1) fail("SINGLE_TARGET_REQUIRED");
  const available = selections(world), ids = entityIds.length ? entityIds : view === "entity-triview" ? ["player"] : [];
  const chosen = ids.map((id) => {
    const selection = available.find((value) => value.descriptor.id === id || value.descriptor.id === "player" && value.descriptor.sourceEntityId === id);
    if (!selection) throw new Error(`THREE_TARGET_UNKNOWN: ${id}`);
    return selection;
  });
  const old = { size: renderer.getSize(new THREE.Vector2()), pixelRatio: renderer.getPixelRatio(), viewport: renderer.getViewport(new THREE.Vector4()), scissor: renderer.getScissor(new THREE.Vector4()), scissorTest: renderer.getScissorTest(), background: scene.background, fog: scene.fog, autoClear: renderer.autoClear, renderTarget: renderer.getRenderTarget(), cubeFace: renderer.getActiveCubeFace(), mipmapLevel: renderer.getActiveMipmapLevel(), xr: renderer.xr.enabled, shadows: renderer.shadowMap.enabled };
  const objectState = /* @__PURE__ */ new Map();
  scene.traverse((object2) => objectState.set(object2, { visible: object2.visible, layers: object2.layers.mask, ...object2.isLOD ? { lodAutoUpdate: object2.autoUpdate } : {} }));
  const proxies = [];
  let hasPrimaryFailure = false;
  try {
    const targets = chosen.map((selection2) => {
      const item = instanceProxy(selection2, scene);
      if (item) proxies.push(item);
      return item?.proxy ?? selection2.object;
    });
    const runtimeBounds = view === "top-down" && !targets.length ? runtimeOverviewBounds(world) : null;
    if (runtimeBounds && visibleObjectBounds(scene).isEmpty()) throw new Error("THREE_TARGET_BOUNDS_EMPTY");
    const bounds = runtimeBounds ?? new THREE.Box3();
    if (!runtimeBounds) for (const object2 of targets.length ? targets : [scene]) bounds.union(proxies.find((item) => item.proxy === object2)?.bounds ?? visibleObjectBounds(object2));
    const boundsSource = runtimeBounds ? "episode-world-bounds" : targets.length ? "selected-targets" : "visible-scene";
    if (bounds.isEmpty() || ![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) throw new Error("THREE_TARGET_BOUNDS_EMPTY");
    const selection = chosen[0], orientationTargetId = selection?.descriptor.sourceEntityId ?? "player";
    const yaw = frontYawRadians ?? ownValue(world.targetFrontYawRadiansById, orientationTargetId) ?? ownValue(world.targetFrontYawRadiansById, ids[0] ?? "player") ?? 0;
    const basis = proxies[0] && selection?.representative?.kind === "instance" ? basisFromMatrix(proxies[0].worldMatrix, yaw) : targetTriviewBasis(targets[0] ?? scene, yaw);
    if (view === "entity-triview") {
      const included = /* @__PURE__ */ new Set();
      for (const target of targets) {
        target.traverse((object2) => included.add(object2));
        for (let parent = target; parent; parent = parent.parent) parent.visible = true;
      }
      scene.traverse((object2) => {
        const renderable2 = object2;
        if (renderable2.isMesh || renderable2.isLine || renderable2.isPoints || renderable2.isSprite) object2.layers.mask = included.has(object2) ? 1 : 0;
        else if (renderable2.isLight) object2.layers.enable(0);
        if (object2.isLOD) object2.autoUpdate = false;
      });
      scene.background = new THREE.Color("#e6e9ef");
      scene.fog = null;
      renderer.shadowMap.enabled = false;
    }
    if (view === "top-down") scene.fog = null;
    renderer.xr.enabled = false;
    renderer.setRenderTarget(null);
    const center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3()), extent = Math.max(size.x, size.y, size.z, 0.1) * 0.65;
    const panels = view === "entity-triview" ? 3 : 1, panelWidth = view === "entity-triview" ? 512 : 960, height = view === "entity-triview" ? 640 : 720;
    renderer.setPixelRatio(1);
    renderer.setSize(panelWidth * panels, height, false);
    renderer.autoClear = false;
    renderer.setScissorTest(false);
    renderer.clear(true, true, true);
    renderer.setScissorTest(true);
    for (let index = 0; index < panels; index++) {
      const halfY = view === "top-down" ? Math.max(size.z, size.x * height / panelWidth, 0.1) * 0.55 : extent * Math.max(1, height / panelWidth), halfX = halfY * panelWidth / height;
      const lift = Math.max(size.x, size.z, 1) + 5;
      const camera = new THREE.OrthographicCamera(-halfX, halfX, halfY, -halfY, 0.01, view === "top-down" ? size.y + lift + 10 : extent * 30 + 100);
      if (view === "top-down") {
        camera.position.set(center.x, bounds.max.y + lift, center.z);
        camera.up.set(0, 0, -1);
      } else {
        camera.position.copy(center).addScaledVector([basis.front, basis.right, basis.back][index], extent * 4);
        camera.up.copy(basis.up);
      }
      camera.lookAt(center);
      camera.updateMatrixWorld(true);
      renderer.setViewport(index * panelWidth, 0, panelWidth, height);
      renderer.setScissor(index * panelWidth, 0, panelWidth, height);
      renderer.render(scene, camera);
    }
    return { view, entityIds: ids.length ? ids : view === "top-down" ? [] : ["player"], orientationTargetId, frontYawRadians: yaw, frontDirectionWorldXYZ: basis.front.toArray(), rightDirectionWorldXYZ: basis.right.toArray(), upDirectionWorldXYZ: basis.up.toArray(), image: renderer.domElement.toDataURL("image/png"), bounds: { minimumMetersXYZ: bounds.min.toArray(), maximumMetersXYZ: bounds.max.toArray() }, ...view === "top-down" ? { boundsSource } : {}, panelOrder: view === "entity-triview" ? ["front", "right", "back"] : ["top-down"], ...selection ? { captureTarget: selection.descriptor } : {} };
  } catch (error) {
    hasPrimaryFailure = true;
    throw error;
  } finally {
    const cleanupErrors = [];
    const restore = (work) => {
      try {
        work();
      } catch (error) {
        cleanupErrors.push(error);
      }
    };
    for (const { proxy } of proxies) restore(() => releaseProxy(proxy));
    for (const [object2, state] of objectState) restore(() => {
      object2.visible = state.visible;
      object2.layers.mask = state.layers;
      if (state.lodAutoUpdate !== void 0) object2.autoUpdate = state.lodAutoUpdate;
    });
    restore(() => {
      scene.background = old.background;
      scene.fog = old.fog;
      renderer.autoClear = old.autoClear;
      renderer.xr.enabled = old.xr;
      renderer.shadowMap.enabled = old.shadows;
    });
    restore(() => renderer.setPixelRatio(old.pixelRatio));
    restore(() => renderer.setSize(old.size.x, old.size.y, false));
    restore(() => renderer.setRenderTarget(old.renderTarget, old.cubeFace, old.mipmapLevel));
    restore(() => renderer.setViewport(old.viewport));
    restore(() => renderer.setScissor(old.scissor));
    restore(() => renderer.setScissorTest(old.scissorTest));
    if (!hasPrimaryFailure && cleanupErrors.length) throw cleanupErrors[0];
  }
}

// packages/creator-host/src/browser/character-continuity.ts
import { Matrix4 as Matrix42, Vector3 as Vector32 } from "three";
var scope = "Player skinned character continuity from the first ready observation. First-person geometry identity is deferred because the SDK temporarily clips head geometry; empty indexed meshes are excluded from visibility checks in that view. Rigid equipment is outside the identity comparison. This does not prove preset asset provenance, pixel visibility, animation ownership or absence of an extra rider. Inspect opening, mounted, dismounted and reset frames.";
function visuals(root) {
  const result = [];
  root.traverse((object2) => {
    const mesh = object2;
    if (mesh.isSkinnedMesh) result.push({ mesh, geometry: mesh.geometry, skeleton: mesh.skeleton, bones: [...mesh.skeleton?.bones ?? []] });
  });
  return result;
}
function effectiveWorldMatrix(object2, cache) {
  const existing = cache.get(object2);
  if (existing) return existing;
  const matrix = object2.matrixWorldAutoUpdate === false ? object2.matrixWorld.clone() : object2.matrixAutoUpdate ? new Matrix42().compose(object2.position, object2.quaternion, object2.scale) : object2.matrix.clone();
  if (object2.matrixWorldAutoUpdate !== false && object2.parent) matrix.premultiply(effectiveWorldMatrix(object2.parent, cache));
  if (!matrix.elements.every(Number.isFinite)) throw new Error("Nonfinite character transform");
  cache.set(object2, matrix);
  return matrix;
}
function hasSurfaceTransform(matrix) {
  const x = new Vector32().setFromMatrixColumn(matrix, 0), y = new Vector32().setFromMatrixColumn(matrix, 1), z = new Vector32().setFromMatrixColumn(matrix, 2);
  return x.clone().cross(y).lengthSq() > 0 || x.clone().cross(z).lengthSq() > 0 || y.cross(z).lengthSq() > 0;
}
function visibleMaterial(material) {
  return !!material && material.visible && material.colorWrite && (!material.transparent || material.opacity > 0);
}
function hasVisibleDraw(mesh) {
  const geometry = mesh.geometry, count = geometry.index?.count ?? geometry.attributes.position?.count ?? 0;
  const start = Math.max(0, geometry.drawRange.start), end = Math.min(count, geometry.drawRange.start + geometry.drawRange.count);
  if (end <= start) return false;
  if (!Array.isArray(mesh.material)) return visibleMaterial(mesh.material);
  const materials = mesh.material;
  return geometry.groups.some((group) => Math.min(end, group.start + group.count) > Math.max(start, group.start) && visibleMaterial(group.materialIndex === void 0 ? void 0 : materials[group.materialIndex]));
}
function renderable(mesh, world, matrices) {
  let attached = false;
  for (let node = mesh; node; node = node.parent) {
    if (!node.visible) return false;
    if (node === world.scene) attached = true;
  }
  return attached && mesh.layers.test(world.camera.layers) && hasSurfaceTransform(effectiveWorldMatrix(mesh, matrices)) && hasVisibleDraw(mesh);
}
function sameVisuals(before, after, checkGeometry) {
  return before.length === after.length && before.every((binding) => {
    const current = after.find((value) => value.mesh === binding.mesh);
    return !!current && (!checkGeometry || current.geometry === binding.geometry) && current.skeleton === binding.skeleton && current.bones.length === binding.bones.length && current.bones.every((bone, index) => bone === binding.bones[index]);
  });
}
function unavailable(code) {
  return { advisory: true, status: "unavailable", issues: [code], evidence: null, scope };
}
var CharacterContinuityMonitor = class {
  // The SDK reinstalls its public observer on start; the live scene survives pause/reset.
  baselines = /* @__PURE__ */ new WeakMap();
  read(world, snapshot) {
    try {
      return this.observe(world, snapshot);
    } catch {
      return unavailable("CHARACTER_DIAGNOSTICS_UNAVAILABLE");
    }
  }
  observe(world, snapshot) {
    if (snapshot?.schemaVersion === 2 && !snapshot.humanoid && !this.baselines.has(world.scene)) return { advisory: true, status: "not-applicable", issues: [], evidence: null, scope };
    const character = snapshot?.humanoid?.character;
    if (!character) return unavailable("CHARACTER_TELEMETRY_UNAVAILABLE");
    const root = Object.hasOwn(world.targets, character.instanceId) ? world.targets[character.instanceId] : snapshot.controlledEntityId === character.instanceId ? world.controlledObject : void 0;
    if (!root) return unavailable("CHARACTER_ROOT_UNOBSERVED");
    const current = visuals(root);
    const firstPerson = snapshot.camera?.viewKind === "first-person" && snapshot.camera?.mode === "follow";
    let baseline = this.baselines.get(world.scene);
    if (!baseline) {
      if (!current.some((value) => value.bones.length > 0)) return unavailable("CHARACTER_RIG_UNOBSERVED");
      baseline = { root, instanceId: character.instanceId, visuals: current, geometryInitialized: !firstPerson };
    }
    const issues = [];
    if (root !== baseline.root || character.instanceId !== baseline.instanceId) issues.push("CHARACTER_ROOT_REPLACED");
    if (!sameVisuals(baseline.visuals, current, !firstPerson && baseline.geometryInitialized)) issues.push("CHARACTER_VISUAL_REPLACED");
    const matrices = /* @__PURE__ */ new Map();
    const renderableMeshCount = current.filter((value) => renderable(value.mesh, world, matrices)).length;
    const expectedVisible = firstPerson ? current.filter((value) => value.geometry.index?.count !== 0) : current;
    if (!renderableMeshCount || renderableMeshCount < expectedVisible.length) issues.push("CHARACTER_VISUAL_HIDDEN");
    if (!firstPerson && !baseline.geometryInitialized && !issues.length) baseline = { ...baseline, visuals: current, geometryInitialized: true };
    this.baselines.set(world.scene, baseline);
    return { advisory: true, status: issues.length ? "issues" : firstPerson ? "partial" : "observed", issues, scope, evidence: {
      instanceId: character.instanceId,
      rootUuid: root.uuid,
      baselineRootUuid: baseline.root.uuid,
      mountedInstanceId: snapshot.humanoid.mountedInstanceId,
      meshCount: current.length,
      renderableMeshCount,
      geometryIdentity: firstPerson ? "deferred-first-person" : baseline.geometryInitialized ? "checked" : "unobserved"
    } };
  }
};

// packages/creator-host/src/browser/viewport-diagnostics.ts
var unavailableViewport = (reason) => ({
  advisory: true,
  status: "unavailable",
  reason,
  clock: "browser-performance",
  sampledAtMilliseconds: null,
  evidence: null,
  warnings: []
});
function inspectViewport(renderer, camera) {
  try {
    const canvas = renderer.domElement, win = canvas.ownerDocument.defaultView;
    if (!win || !canvas.isConnected) return unavailableViewport("CANVAS_NOT_ATTACHED");
    const rect = canvas.getBoundingClientRect(), style = win.getComputedStyle(canvas);
    const css = (value) => Number.parseFloat(value) || 0;
    const width = rect.width - css(style.borderLeftWidth) - css(style.borderRightWidth) - css(style.paddingLeft) - css(style.paddingRight);
    const height = rect.height - css(style.borderTopWidth) - css(style.borderBottomWidth) - css(style.paddingTop) - css(style.paddingBottom);
    const devicePixelRatio = win.devicePixelRatio;
    if (![width, height, canvas.width, canvas.height, devicePixelRatio].every((value) => Number.isFinite(value) && value > 0)) {
      return unavailableViewport("CANVAS_SIZE_UNAVAILABLE");
    }
    let imageWidth = width, imageHeight = height;
    const objectFit = style.objectFit || "fill";
    if (objectFit !== "fill") {
      const contain = Math.min(width / canvas.width, height / canvas.height);
      const scale = objectFit === "cover" ? Math.max(width / canvas.width, height / canvas.height) : objectFit === "none" ? 1 : objectFit === "scale-down" ? Math.min(1, contain) : contain;
      imageWidth = canvas.width * scale;
      imageHeight = canvas.height * scale;
    }
    const density = { x: canvas.width / imageWidth, y: canvas.height / imageHeight };
    const perspective = camera;
    const cameraAspect = perspective.isPerspectiveCamera && Number.isFinite(perspective.aspect) && perspective.aspect > 0 ? perspective.aspect : null;
    const warnings = [];
    if (canvas.width + 1 < imageWidth || canvas.height + 1 < imageHeight) warnings.push({
      code: "CANVAS_UNDERSAMPLED",
      message: "The displayed image has less than one render pixel per CSS pixel. Check blur against the intended performance or pixel-art choice."
    });
    if (cameraAspect !== null && Math.abs(cameraAspect * canvas.height - canvas.width) > 1) warnings.push({
      code: "CAMERA_ASPECT_MISMATCH",
      message: "Perspective camera aspect differs from the drawing buffer. Check camera projection updates when the viewport changes."
    });
    if (objectFit === "fill" && Math.abs(width / height * canvas.height - canvas.width) > 1) warnings.push({
      code: "CANVAS_DISPLAY_ASPECT_MISMATCH",
      message: "CSS stretches the drawing buffer to a different aspect ratio. Check canvas sizing and resize handling."
    });
    const parent = canvas.parentElement?.getBoundingClientRect();
    return {
      advisory: true,
      status: "measured",
      clock: "browser-performance",
      sampledAtMilliseconds: performance.now(),
      evidence: {
        drawingBufferPixels: { width: canvas.width, height: canvas.height },
        canvasBoundsCssPixels: { width: rect.width, height: rect.height },
        displayedImageCssPixels: { width: imageWidth, height: imageHeight },
        parentBoundsCssPixels: parent ? { width: parent.width, height: parent.height } : null,
        browserViewportCssPixels: { width: win.innerWidth, height: win.innerHeight },
        devicePixelRatio,
        pixelsPerCssPixel: density,
        nativeResolutionRatio: { x: density.x / devicePixelRatio, y: density.y / devicePixelRatio },
        cameraAspect,
        objectFit
      },
      warnings
    };
  } catch {
    return unavailableViewport("VIEWPORT_DIAGNOSTICS_UNAVAILABLE");
  }
}

// packages/creator-host/src/browser/surface-overlap-geometry.ts
import * as THREE2 from "three";
var exactPlaneEpsilon = 1e-7;
var parallelNormalSquaredEpsilon = 1e-16;
function bounded(value, fallback, maximum) {
  return value === void 0 || Number.isNaN(value) ? fallback : Math.min(maximum, Math.max(1, Math.floor(value)));
}
function worldMatrix(object2, parent) {
  if (!object2.matrixWorldAutoUpdate) return object2.matrixWorld.clone();
  const local = object2.matrixAutoUpdate ? new THREE2.Matrix4().compose(object2.position, object2.quaternion, object2.scale) : object2.matrix;
  return new THREE2.Matrix4().multiplyMatrices(parent, local);
}
function inspectSurfaceOverlaps(scene, options = {}) {
  const maxObjects = bounded(options.maxObjects, 1e4, 3e4);
  const maxTriangles = bounded(options.maxTriangles, 12e3, 3e4);
  const toleranceMeters = options.toleranceMeters === void 0 || !Number.isFinite(options.toleranceMeters) ? 5e-4 : Math.min(0.01, Math.max(0, options.toleranceMeters));
  const result = {
    advisory: true,
    status: "complete",
    scope: "Visible selected undeformed triangle surfaces at the sampled pose, in world metres; includes same-mesh pairs and material sidedness. Geometry risk only, without camera, occlusion, renderer-global clipping, or temporal-flicker inference. Skipped counts describe visited objects/material ranges or named pair omissions, not all descendants.",
    coverage: {
      objectsVisited: 0,
      meshesVisited: 0,
      trianglesVisited: 0,
      trianglesCollected: 0,
      pairTests: 0,
      narrowPhaseTests: 0,
      collectionSteps: 0,
      skipped: {},
      truncated: [],
      limits: {
        maxObjects,
        maxTriangles,
        maxPairTests: bounded(options.maxPairTests, 1e5, 3e5),
        maxFindings: bounded(options.maxFindings, 20, 50),
        maxCollectionSteps: maxObjects + 4 * maxTriangles,
        toleranceMeters
      }
    },
    findings: []
  };
  const coverage = result.coverage;
  const truncate = (limit) => {
    result.status = "partial";
    if (!coverage.truncated.includes(limit)) coverage.truncated.push(limit);
  };
  const skip = (reason, unsupported = false) => {
    coverage.skipped[reason] = (coverage.skipped[reason] ?? 0) + 1;
    if (unsupported) result.status = "partial";
  };
  const collectionStep = () => {
    if (coverage.collectionSteps >= coverage.limits.maxCollectionSteps) {
      truncate("maxCollectionSteps");
      return false;
    }
    coverage.collectionSteps++;
    return true;
  };
  const surfaces = [];
  const roots = options.roots ? new Set(options.roots.slice(0, maxObjects)) : void 0;
  const excludes = new Set(options.excludeRoots?.slice(0, maxObjects));
  if ((options.roots?.length ?? 0) > maxObjects || (options.excludeRoots?.length ?? 0) > maxObjects) {
    truncate("maxObjects");
    result.reason = "Selection exceeds the bounded object budget.";
    return result;
  }
  if (roots?.size === 0) return result;
  const collectMesh = (mesh, matrix, owner) => {
    coverage.meshesVisited++;
    if (mesh.isSkinnedMesh) {
      skip("skinnedMeshes", true);
      return;
    }
    if (mesh.isInstancedMesh) {
      skip("instancedMeshes", true);
      return;
    }
    if (mesh.isBatchedMesh) {
      skip("batchedMeshes", true);
      return;
    }
    if (mesh.onBeforeRender !== THREE2.Object3D.prototype.onBeforeRender) {
      skip("renderCallbackMeshes", true);
      return;
    }
    const geometry = mesh.geometry;
    if (geometry.morphAttributes.position?.length || geometry.morphAttributes.normal?.length) {
      skip("morphedMeshes", true);
      return;
    }
    const position2 = geometry.getAttribute("position");
    if (!position2 || position2.itemSize < 3 || position2.isGLBufferAttribute) {
      skip("unsupportedGeometry", true);
      return;
    }
    const index = geometry.index;
    const count = index?.count ?? position2.count;
    const drawStart = Math.max(0, geometry.drawRange.start);
    const drawEnd = Math.min(count, drawStart + geometry.drawRange.count);
    const determinant = matrix.determinant();
    const frontFaceSign = determinant < 0 ? -1 : 1;
    const localFromWorld = determinant === 0 || !Number.isFinite(determinant) ? null : matrix.clone().invert();
    const ranges = Array.isArray(mesh.material) ? geometry.groups : [{ start: 0, count, materialIndex: 0 }];
    for (let groupIndex = 0; groupIndex < ranges.length; groupIndex++) {
      if (!collectionStep()) return;
      const group = ranges[groupIndex];
      const materialIndex = group.materialIndex ?? 0;
      const material = Array.isArray(mesh.material) ? mesh.material[materialIndex] : mesh.material;
      if (!material) {
        skip("missingMaterials", true);
        continue;
      }
      if (!material.visible) {
        skip("hiddenMaterials");
        continue;
      }
      if (!material.depthTest || !material.colorWrite) {
        skip("nonDepthTestedMaterials");
        continue;
      }
      const surfaceMaterial = material;
      if (surfaceMaterial.wireframe) {
        skip("wireframeMaterials");
        continue;
      }
      if (material.isShaderMaterial || surfaceMaterial.displacementMap || material.clippingPlanes?.length || material.onBeforeCompile !== THREE2.Material.prototype.onBeforeCompile || material.onBeforeRender !== THREE2.Material.prototype.onBeforeRender) {
        skip("unsupportedMaterials", true);
        continue;
      }
      const start = Math.max(drawStart, group.start), end = Math.min(drawEnd, group.start + group.count);
      for (let offset = start; offset + 2 < end; offset += 3) {
        if (coverage.trianglesVisited >= maxTriangles) {
          truncate("maxTriangles");
          return;
        }
        if (!collectionStep()) return;
        coverage.trianglesVisited++;
        const points = [0, 1, 2].map((corner) => {
          const vertex = index ? index.getX(offset + corner) : offset + corner;
          return new THREE2.Vector3().fromBufferAttribute(position2, vertex).applyMatrix4(matrix);
        });
        if (!points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z))) {
          skip("invalidTriangles", true);
          continue;
        }
        const normal = new THREE2.Vector3().subVectors(points[1], points[0]).cross(new THREE2.Vector3().subVectors(points[2], points[0]));
        if (normal.lengthSq() <= 1e-24) {
          skip("degenerateTriangles");
          continue;
        }
        normal.normalize();
        surfaces.push({
          points,
          normal,
          localFromWorld,
          bounds: new THREE2.Box3().setFromPoints(points),
          order: surfaces.length,
          facingSign: material.side === THREE2.DoubleSide ? 0 : frontFaceSign * (material.side === THREE2.BackSide ? -1 : 1),
          offsetFactor: material.polygonOffset ? material.polygonOffsetFactor : 0,
          offsetUnits: material.polygonOffset ? material.polygonOffsetUnits : 0,
          object: { uuid: mesh.uuid, name: mesh.name, entityId: owner, triangleIndex: Math.floor(offset / 3), materialIndex }
        });
        coverage.trianglesCollected++;
      }
    }
  };
  const ancestors = [];
  for (let ancestor = scene.parent; ancestor; ancestor = ancestor.parent) {
    if (ancestors.length >= maxObjects) {
      truncate("maxObjects");
      return result;
    }
    ancestors.push(ancestor);
  }
  let initialMatrix = new THREE2.Matrix4(), initialOwner = null;
  let initiallySelected = !roots;
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const ancestor = ancestors[i];
    if (!ancestor.visible || excludes.has(ancestor)) {
      skip("hiddenOrExcludedSubtrees");
      return result;
    }
    initialMatrix = worldMatrix(ancestor, initialMatrix);
    initialOwner = options.ownerIds?.get(ancestor) ?? initialOwner;
    initiallySelected ||= roots?.has(ancestor) ?? false;
  }
  const stack = [];
  const visit = (object2, parentMatrix, selected, owner) => {
    if (coverage.objectsVisited >= maxObjects) {
      truncate("maxObjects");
      return false;
    }
    coverage.objectsVisited++;
    if (!object2.visible) {
      skip("hiddenSubtrees");
      return true;
    }
    if (excludes.has(object2)) {
      skip("excludedSubtrees");
      return true;
    }
    const matrix = worldMatrix(object2, parentMatrix);
    selected ||= roots?.has(object2) ?? false;
    owner = options.ownerIds?.get(object2) ?? owner;
    if (selected && object2.isMesh) collectMesh(object2, matrix, owner);
    stack.push({ object: object2, matrix, selected, owner, child: 0 });
    return true;
  };
  visit(scene, initialMatrix, initiallySelected, initialOwner);
  while (stack.length && !coverage.truncated.length) {
    const frame = stack[stack.length - 1];
    if (frame.child >= frame.object.children.length) {
      stack.pop();
      continue;
    }
    if (!visit(frame.object.children[frame.child++], frame.matrix, frame.selected, frame.owner)) break;
  }
  const centreBounds = new THREE2.Box3(), centre = new THREE2.Vector3();
  for (const surface of surfaces) centreBounds.expandByPoint(surface.bounds.getCenter(centre));
  const spread = centreBounds.getSize(new THREE2.Vector3());
  let sweepAxis = "x";
  if (spread.y > spread[sweepAxis]) sweepAxis = "y";
  if (spread.z > spread[sweepAxis]) sweepAxis = "z";
  surfaces.sort((a, b) => a.bounds.min[sweepAxis] - b.bounds.min[sweepAxis] || a.order - b.order);
  pairLoop: for (let i = 0; i < surfaces.length; i++) {
    const a = surfaces[i];
    for (let j = i + 1; j < surfaces.length; j++) {
      if (coverage.pairTests >= coverage.limits.maxPairTests) {
        truncate("maxPairTests");
        break pairLoop;
      }
      coverage.pairTests++;
      const b = surfaces[j];
      if (b.bounds.min[sweepAxis] > a.bounds.max[sweepAxis] + toleranceMeters) break;
      if (b.bounds.min.x > a.bounds.max.x + toleranceMeters || a.bounds.min.x > b.bounds.max.x + toleranceMeters || b.bounds.min.y > a.bounds.max.y + toleranceMeters || a.bounds.min.y > b.bounds.max.y + toleranceMeters || b.bounds.min.z > a.bounds.max.z + toleranceMeters || a.bounds.min.z > b.bounds.max.z + toleranceMeters) continue;
      if (a.offsetFactor !== b.offsetFactor || a.offsetUnits !== b.offsetUnits) {
        skip("depthBiasedPairs");
        continue;
      }
      if (a.facingSign && b.facingSign && a.normal.dot(b.normal) * a.facingSign * b.facingSign < -1 + 1e-12) {
        skip("opposedSingleSidedPairs");
        continue;
      }
      coverage.narrowPhaseTests++;
      const finding = intersectSurfaces(a, b, toleranceMeters);
      if (!finding) continue;
      result.findings.push({ ...finding, id: `surface-overlap-${result.findings.length + 1}` });
      if (result.findings.length >= coverage.limits.maxFindings) {
        truncate("maxFindings");
        break pairLoop;
      }
    }
  }
  result.findings.sort((a, b) => b.overlapAreaSquareMeters - a.overlapAreaSquareMeters);
  result.findings.forEach((finding, index) => {
    finding.id = `surface-overlap-${index + 1}`;
  });
  if (result.status === "partial") result.reason = "Some surfaces or comparisons were omitted; inspect coverage before interpreting an empty findings list.";
  return result;
}
function intersectSurfaces(a, b, tolerance) {
  if (new THREE2.Vector3().crossVectors(a.normal, b.normal).lengthSq() > parallelNormalSquaredEpsilon) return null;
  const origin = a.points[0];
  const distances = b.points.map((point) => new THREE2.Vector3().subVectors(point, origin).dot(a.normal));
  if (Math.max(...distances.map(Math.abs)) > tolerance + 1e-9) return null;
  const separation = Math.abs((distances[0] + distances[1] + distances[2]) / 3);
  const u = new THREE2.Vector3().subVectors(a.points[1], origin).normalize();
  const v = new THREE2.Vector3().crossVectors(a.normal, u);
  const project = (point) => {
    const delta = new THREE2.Vector3().subVectors(point, origin);
    return new THREE2.Vector2(delta.dot(u), delta.dot(v));
  };
  const clip = a.points.map(project);
  let polygon = b.points.map(project);
  for (let edge = 0; edge < 3; edge++) {
    const start = clip[edge], end = clip[(edge + 1) % 3];
    const distance = (point) => (end.x - start.x) * (point.y - start.y) - (end.y - start.y) * (point.x - start.x);
    const input = polygon;
    polygon = [];
    for (let i = 0; i < input.length; i++) {
      const current = input[i], previous = input[(i + input.length - 1) % input.length];
      const dc = distance(current), dp = distance(previous);
      if (dc >= 0 !== dp >= 0) polygon.push(previous.clone().lerp(current, dp / (dp - dc)));
      if (dc >= 0) polygon.push(current);
    }
    if (polygon.length < 3) return null;
  }
  let twiceArea = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i], q = polygon[(i + 1) % polygon.length];
    twiceArea += p.x * q.y - p.y * q.x;
  }
  const area = Math.abs(twiceArea) / 2;
  const scaleSquared = Math.max(a.bounds.getSize(new THREE2.Vector3()).lengthSq(), b.bounds.getSize(new THREE2.Vector3()).lengthSq());
  if (area <= Math.max(1e-12, scaleSquared * Number.EPSILON * 32)) return null;
  const worldPolygon = polygon.map((point) => origin.clone().addScaledVector(u, point.x).addScaledVector(v, point.y));
  const bounds = new THREE2.Box3().setFromPoints(worldPolygon);
  const reference = (surface) => {
    let overlapBoundsLocalMeters = null;
    if (surface.localFromWorld) {
      const localPoints = worldPolygon.map((point) => {
        const distance = new THREE2.Vector3().subVectors(point, surface.points[0]).dot(surface.normal);
        return point.clone().addScaledVector(surface.normal, -distance).applyMatrix4(surface.localFromWorld);
      });
      if (localPoints.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z))) {
        const localBounds = new THREE2.Box3().setFromPoints(localPoints);
        overlapBoundsLocalMeters = { min: localBounds.min.toArray(), max: localBounds.max.toArray() };
      }
    }
    return { ...surface.object, overlapBoundsLocalMeters };
  };
  return {
    code: separation <= exactPlaneEpsilon ? "COPLANAR_SURFACE_OVERLAP" : "NEAR_COPLANAR_SURFACE_OVERLAP",
    objects: [reference(a), reference(b)],
    boundsWorldMeters: { min: bounds.min.toArray(), max: bounds.max.toArray() },
    polygonWorldMetersXYZ: worldPolygon.map((point) => point.toArray()),
    normalWorldXYZ: a.normal.toArray(),
    separationMeters: separation,
    overlapAreaSquareMeters: area,
    suggestedRepair: "Remove duplicate covered faces or separate the intended surfaces; use distinct polygon offset only for intentional overlays."
  };
}

// packages/creator-host/src/browser/surface-overlap-inspection.ts
var unavailableSurfaceOverlaps = (reason) => ({
  advisory: true,
  status: "unavailable",
  reason,
  scope: "Visible undeformed mesh geometry at the sampled pose; geometric risk, not observed flicker.",
  findings: []
});
function inspectWorldSurfaceOverlaps(world, snapshot, selection, options = {}) {
  try {
    const targets = world.targets, lookup = (id) => world.getEntityGeometry?.(id)?.object ?? (Object.hasOwn(targets, id) ? targets[id] : void 0);
    const ownerIds = /* @__PURE__ */ new Map();
    const excludeRoots = [world.controlledObject];
    const states = snapshot?.entities ?? [];
    const unresolved = [];
    for (const state of states.slice(0, 2048)) {
      const object2 = lookup(state.id);
      if (!object2) {
        unresolved.push(state.id);
        continue;
      }
      ownerIds.set(object2, state.id);
      if (["kinematic", "dynamic", "character"].includes(world.getEntityGeometry?.(state.id)?.physicsKind ?? "") || state.role === "actor" || state.motion || state.animation || state.controlOwners.some((owner) => ["position", "rotation", "scale"].includes(owner.channel) && ["physics", "parameter", "action", "relationship"].includes(owner.ownerKind))) excludeRoots.push(object2);
    }
    for (const [id, object2] of Object.entries(targets)) if (!ownerIds.has(object2)) ownerIds.set(object2, id);
    let roots;
    if (selection.entityIds !== void 0 || selection.query !== void 0) {
      if (selection.entityIds?.length === 0) roots = [];
      else if (world.capabilities) {
        const selected = world.capabilities(selection).entities;
        if (selected.length > 2048) return unavailableSurfaceOverlaps("selection-limit");
        roots = [];
        for (const { state } of selected) {
          const object2 = lookup(state.id);
          if (!object2) return unavailableSurfaceOverlaps("selected-entity-object-unavailable");
          roots.push(object2);
        }
      } else if (selection.query === void 0) {
        roots = [];
        for (const id of selection.entityIds ?? []) {
          const object2 = lookup(id);
          if (!object2) return unavailableSurfaceOverlaps("selected-entity-object-unavailable");
          roots.push(object2);
        }
      } else return unavailableSurfaceOverlaps("selection-unavailable");
    }
    const result = inspectSurfaceOverlaps(world.scene, { ...options, ...roots ? { roots } : {}, excludeRoots, ownerIds });
    if (states.length > 2048 || unresolved.length) {
      result.status = "partial";
      result.coverage.truncated.push(states.length > 2048 ? "entity-mapping-limit" : "entity-mapping-unavailable");
    }
    return result;
  } catch {
    return unavailableSurfaceOverlaps("inspection-failed");
  }
}

// packages/creator-host/src/browser/surface-overlap-highlight.ts
import * as THREE3 from "three";
function captureSurfaceOverlap(world, finding) {
  const primary = world.renderer.getRenderTarget() === null;
  let failed = false;
  try {
    return withDiagnosticPresentation(world, () => capturePresentedOverlap(world, finding), { view: "object" });
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    if (primary) try {
      withDiagnosticPresentation(world, () => world.renderer.render(world.scene, world.camera));
    } catch (error) {
      if (!failed) throw error;
    }
  }
}
function withDiagnosticPresentation(world, work, options) {
  const outcome = withCapturePresentation(world, () => {
    try {
      return { ok: true, value: work() };
    } catch (error) {
      return { ok: false, error };
    }
  }, options);
  if (!outcome.ok) throw outcome.error;
  return outcome.value;
}
function capturePresentedOverlap({ scene, renderer, camera: sourceCamera }, finding) {
  const old = {
    size: renderer.getSize(new THREE3.Vector2()),
    pixelRatio: renderer.getPixelRatio(),
    viewport: renderer.getViewport(new THREE3.Vector4()),
    scissor: renderer.getScissor(new THREE3.Vector4()),
    scissorTest: renderer.getScissorTest(),
    target: renderer.getRenderTarget(),
    cube: renderer.getActiveCubeFace(),
    mip: renderer.getActiveMipmapLevel(),
    autoClear: renderer.autoClear,
    xr: renderer.xr.enabled,
    shadows: renderer.shadowMap.enabled,
    background: scene.background,
    fog: scene.fog
  };
  const lods = [];
  scene.traverse((object2) => {
    if (object2.isLOD) lods.push([object2, object2.autoUpdate]);
  });
  const points = finding.polygonWorldMetersXYZ.map((p) => new THREE3.Vector3(...p));
  if (points.length < 3) throw new Error("SURFACE_HIGHLIGHT_POLYGON_UNAVAILABLE");
  const bounds = new THREE3.Box3().setFromPoints(points), center = bounds.getCenter(new THREE3.Vector3());
  const extent = Math.max(bounds.getSize(new THREE3.Vector3()).length() * 0.8, 0.5);
  const normal = new THREE3.Vector3(...finding.normalWorldXYZ).normalize();
  if (normal.lengthSq() < 0.5) throw new Error("SURFACE_HIGHLIGHT_NORMAL_INVALID");
  const eye = new THREE3.Vector3().setFromMatrixPosition(sourceCamera.matrixWorld);
  if (eye.sub(center).dot(normal) < 0) normal.negate();
  const camera = new THREE3.OrthographicCamera(-extent * 4 / 3, extent * 4 / 3, extent, -extent, 0.01, extent * 20 + 100);
  camera.position.copy(center).addScaledVector(normal, extent * 4 + 1);
  camera.up.set(0, Math.abs(normal.y) > 0.9 ? 0 : 1, Math.abs(normal.y) > 0.9 ? -1 : 0);
  camera.lookAt(center);
  camera.updateMatrixWorld(true);
  const overlay = new THREE3.Group();
  overlay.name = "diagnostic:surface-overlap";
  overlay.matrixAutoUpdate = false;
  const lineGeometry = new THREE3.BufferGeometry().setFromPoints(points);
  const lineMaterial = new THREE3.LineBasicMaterial({ color: 16711807, depthTest: false, depthWrite: false, toneMapped: false });
  const fillGeometry = new THREE3.BufferGeometry(), vertices = [];
  for (let i = 1; i < points.length - 1; i++) for (const point of [points[0], points[i], points[i + 1]]) vertices.push(point.x, point.y, point.z);
  fillGeometry.setAttribute("position", new THREE3.Float32BufferAttribute(vertices, 3));
  const fillMaterial = new THREE3.MeshBasicMaterial({ color: 16711807, transparent: true, opacity: 0.4, side: THREE3.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false });
  const fill = new THREE3.Mesh(fillGeometry, fillMaterial), outline = new THREE3.LineLoop(lineGeometry, lineMaterial);
  fill.renderOrder = 999998;
  outline.renderOrder = 999999;
  overlay.add(fill, outline);
  let failed = false;
  try {
    scene.updateMatrixWorld(true);
    if (Math.abs(scene.matrixWorld.determinant()) < 1e-12) throw new Error("SURFACE_HIGHLIGHT_TRANSFORM_INVALID");
    overlay.matrix.copy(scene.matrixWorld).invert();
    scene.add(overlay);
    for (const [lod] of lods) lod.autoUpdate = false;
    scene.fog = null;
    renderer.xr.enabled = false;
    renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(null);
    renderer.setPixelRatio(1);
    renderer.setSize(800, 600, false);
    renderer.setViewport(0, 0, 800, 600);
    renderer.setScissorTest(false);
    renderer.autoClear = true;
    renderer.render(scene, camera);
    return {
      diagnostic: true,
      view: "surface-overlap",
      findingId: finding.id,
      description: "Magenta marks the measured overlap in a temporary local camera view; overlay is visible through occluders. Not proof of visible flicker.",
      imageDataUrl: renderer.domElement.toDataURL("image/png"),
      cameraPositionWorldMetersXYZ: camera.position.toArray(),
      targetWorldMetersXYZ: center.toArray()
    };
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    const errors = [];
    const restore = (work) => {
      try {
        work();
      } catch (error) {
        errors.push(error);
      }
    };
    restore(() => overlay.removeFromParent());
    for (const geometry of [fillGeometry, lineGeometry]) restore(() => geometry.dispose());
    for (const material of [fillMaterial, lineMaterial]) restore(() => material.dispose());
    for (const [lod, autoUpdate] of lods) restore(() => {
      lod.autoUpdate = autoUpdate;
    });
    restore(() => {
      scene.background = old.background;
      scene.fog = old.fog;
      renderer.autoClear = old.autoClear;
      renderer.xr.enabled = old.xr;
      renderer.shadowMap.enabled = old.shadows;
    });
    restore(() => renderer.setPixelRatio(old.pixelRatio));
    restore(() => renderer.setSize(old.size.x, old.size.y, false));
    restore(() => renderer.setRenderTarget(old.target, old.cube, old.mip));
    restore(() => renderer.setViewport(old.viewport));
    restore(() => renderer.setScissor(old.scissor));
    restore(() => renderer.setScissorTest(old.scissorTest));
    if (!failed && errors.length) throw errors[0];
  }
}

// packages/creator-host/src/browser/zfighting-inspection.ts
import * as THREE4 from "three";

// packages/creator-host/src/browser/zfighting-depth.ts
import * as T from "three";

// packages/creator-host/src/config/zfighting-depth.ts
var ZFIGHTING_DEPTH_CONFIG = Object.freeze({ toleranceMeters: 1e-3, maxToleranceMeters: 0.01, depthQuantizationUnits: 2, rangeMeters: 50, productionTimeoutMilliseconds: 12e4 });

// packages/creator-host/src/browser/zfighting-depth.ts
var depthStep = 1 / 16777215;
function supportsDepthInspectionMaterial(source) {
  return ["MeshStandardMaterial", "MeshPhysicalMaterial", "MeshBasicMaterial", "MeshLambertMaterial", "MeshPhongMaterial", "MeshToonMaterial", "MeshMatcapMaterial"].includes(source.type) && !(source.isShaderMaterial || source.isRawShaderMaterial) && source.onBeforeCompile === T.Material.prototype.onBeforeCompile;
}
function createZFightingDepthInspection(scene, source) {
  let mode = "off", toleranceMeters = ZFIGHTING_DEPTH_CONFIG.toleranceMeters, disposed = false;
  let rangeMeters = ZFIGHTING_DEPTH_CONFIG.rangeMeters;
  let nearest, counts;
  let output;
  const screen = new T.Scene(), screenCamera = new T.Camera();
  const cache = /* @__PURE__ */ new Map();
  const uniforms = { front: { value: null }, size: { value: new T.Vector2() }, near: { value: 0.1 }, far: { value: 100 }, perspective: { value: 1 }, tolerance: { value: toleranceMeters }, range: { value: rangeMeters } };
  let frame = null;
  let error = null;
  const note = "\u5F53\u524D\u955C\u5934\u72EC\u7ACB D24 \u6DF1\u5EA6\u91CD\u7ED8\uFF0C\u975E\u8BFB\u53D6\u539F\u753B\u9762\u6DF1\u5EA6\u7F13\u51B2\u3002\u7EA2\u8272\uFF1A\u6700\u8FD1\u6DF1\u5EA6\u7EA62\u4E2A\u91CF\u5316\u5355\u4F4D\u5185\u5B58\u5728\u591A\u5C42\u7247\u5143\uFF1B\u6A59\u8272\uFF1A\u7C73\u5236\u5BB9\u5DEE\u5185\u5B58\u5728\u591A\u5C42\u7247\u5143\u3002\u5747\u4E3A\u5019\u9009\u50CF\u7D20\uFF0C\u4E0D\u8BC1\u660E\u65F6\u95F4\u95EA\u70C1\u3002\u900F\u660E\u9762\u6309\u6709\u8986\u76D6\u7684\u51E0\u4F55\u8868\u9762\u8BA1\u5165\uFF0C\u975E\u900F\u660E\u6DF7\u5408\u91CD\u73B0\uFF1B\u65E0MSAA\u3002\u672A\u652F\u6301\u524D\u666F\u53EF\u80FD\u906E\u6321\u540E\u65B9\u5019\u9009\uFF0C\u8986\u76D6\u4E0D\u5B8C\u6574\u65F6\u9700\u7ED3\u5408\u539F\u753B\u9762\u5224\u65AD\u3002";
  function inspect() {
    return { mode, toleranceMeters, rangeMeters, status: error ? "unavailable" : !frame ? "not-sampled" : frame.partial ? "partial" : "sampled", error, frame, note };
  }
  function set(options) {
    if (!["off", "risk", "depth"].includes(options.mode)) throw Error("\u672A\u77E5\u6DF1\u5EA6\u68C0\u67E5\u6A21\u5F0F");
    if (options.mode === "off") {
      mode = "off";
      error = null;
      frame = null;
      return;
    }
    const tolerance = options.toleranceMeters ?? toleranceMeters;
    const range = options.rangeMeters ?? rangeMeters;
    if (!Number.isFinite(tolerance) || tolerance <= 0 || tolerance > ZFIGHTING_DEPTH_CONFIG.maxToleranceMeters) throw Error("\u6DF1\u5EA6\u5BB9\u5DEE\u5FC5\u987B\u5927\u4E8E 0 \u4E14\u4E0D\u8D85\u8FC7 0.01 \u7C73");
    if (!Number.isFinite(range) || range <= 0 || range > 1e5) throw Error("\u6DF1\u5EA6\u663E\u793A\u8DDD\u79BB\u5FC5\u987B\u5927\u4E8E 0 \u4E14\u4E0D\u8D85\u8FC7 100000 \u7C73");
    if (source.capabilities.logarithmicDepthBuffer || source.capabilities.reversedDepthBuffer) throw Error("\u6B64\u6DF1\u5EA6\u8BCA\u65AD\u6682\u4E0D\u652F\u6301 logarithmic/reversed depth");
    mode = options.mode;
    toleranceMeters = tolerance;
    rangeMeters = range;
    uniforms.tolerance.value = tolerance;
    uniforms.range.value = range;
    error = null;
    frame = null;
  }
  function prepare(width, height) {
    if (!nearest) {
      nearest = new T.WebGLRenderTarget(width, height, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      nearest.depthTexture = new T.DepthTexture(width, height, T.UnsignedIntType);
      nearest.depthTexture.minFilter = T.NearestFilter;
      nearest.depthTexture.magFilter = T.NearestFilter;
      counts = new T.WebGLRenderTarget(width, height, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      output = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: { front: uniforms.front, count: { value: counts.texture }, near: uniforms.near, far: uniforms.far, perspective: uniforms.perspective, range: uniforms.range, showDepth: { value: false } },
        vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `#include <packing>
     uniform sampler2D front;uniform sampler2D count;uniform float near;uniform float far;uniform float perspective;uniform float range;uniform bool showDepth;varying vec2 vUv;
     void main(){float d=texture2D(front,vUv).r;vec2 layers=texture2D(count,vUv).rg*255.;
      if(showDepth){float z=perspective>.5?-perspectiveDepthToViewZ(d,near,far):-orthographicDepthToViewZ(d,near,far);float v=d>=1.?0.:1.-clamp((z-near)/max(.001,range-near),0.,1.);gl_FragColor=vec4(vec3(v),1.);}
      else if(layers.r>1.5)gl_FragColor=vec4(vec3(1.,.08,.04)*.9,.9);
      else if(layers.g>1.5)gl_FragColor=vec4(vec3(1.,.56,.02)*.85,.85);
      else gl_FragColor=vec4(0.);}`
      }));
      screen.add(output);
    }
    if (nearest.width !== width || nearest.height !== height) {
      nearest.setSize(width, height);
      counts.setSize(width, height);
    }
    uniforms.front.value = nearest.depthTexture;
    uniforms.size.value.set(width, height);
  }
  function materials(original) {
    let pair = cache.get(original);
    if (!pair) {
      const depth = new T.MeshDepthMaterial(), count = new T.MeshDepthMaterial();
      depth.colorWrite = false;
      count.depthWrite = false;
      count.depthTest = false;
      count.forceSinglePass = true;
      count.blending = T.CustomBlending;
      count.blendSrc = T.OneFactor;
      count.blendDst = T.OneFactor;
      count.blendEquation = T.AddEquation;
      count.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { depthFront: uniforms.front, depthSize: uniforms.size, depthNear: uniforms.near, depthFar: uniforms.far, depthPerspective: uniforms.perspective, depthTolerance: uniforms.tolerance });
        const marker = "gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );";
        if (!shader.fragmentShader.includes(marker)) throw Error("Depth diagnostic shader chunk unavailable");
        shader.fragmentShader = `uniform sampler2D depthFront;uniform vec2 depthSize;uniform float depthNear;uniform float depthFar;uniform float depthPerspective;uniform float depthTolerance;
${shader.fragmentShader}`.replace(marker, `
     float closest=texture2D(depthFront,gl_FragCoord.xy/depthSize).r;
     if(closest>=1.0)discard;
     float z=depthPerspective>.5?-perspectiveDepthToViewZ(fragCoordZ,depthNear,depthFar):-orthographicDepthToViewZ(fragCoordZ,depthNear,depthFar);
     float frontZ=depthPerspective>.5?-perspectiveDepthToViewZ(closest,depthNear,depthFar):-orthographicDepthToViewZ(closest,depthNear,depthFar);
     float quantumZ=depthPerspective>.5?-perspectiveDepthToViewZ(min(1.,closest+${depthStep * ZFIGHTING_DEPTH_CONFIG.depthQuantizationUnits}),depthNear,depthFar):-orthographicDepthToViewZ(min(1.,closest+${depthStep * ZFIGHTING_DEPTH_CONFIG.depthQuantizationUnits}),depthNear,depthFar);
     float tight=abs(fragCoordZ-closest)<=${depthStep * ZFIGHTING_DEPTH_CONFIG.depthQuantizationUnits}?1.:0.;
     float closeLayer=abs(z-frontZ)<=depthTolerance+abs(quantumZ-frontZ)?1.:0.;
     gl_FragColor=vec4(tight,closeLayer,0.,0.)/255.;`);
      };
      count.customProgramCacheKey = () => "display-depth-occupancy-v1";
      const release = () => {
        depth.dispose();
        count.dispose();
        cache.delete(original);
        original.removeEventListener("dispose", release);
      };
      pair = { depth, count, release };
      cache.set(original, pair);
      original.addEventListener("dispose", release);
    }
    const src = original;
    for (const target of [pair.depth, pair.count]) {
      for (const key of ["map", "alphaMap", "displacementMap"]) {
        const value = src[key] ?? null;
        if (target[key] !== value) {
          target[key] = value;
          target.needsUpdate = true;
        }
      }
      const alphaTest = src.transparent ? Math.max(src.alphaTest, 1 / 255) : src.alphaTest;
      if (target.side !== src.side || target.alphaTest > 0 !== alphaTest > 0) target.needsUpdate = true;
      target.side = src.side;
      target.alphaTest = alphaTest;
      target.opacity = src.opacity;
      target.visible = src.visible;
      target.displacementScale = src.displacementScale ?? 1;
      target.displacementBias = src.displacementBias ?? 0;
      target.clippingPlanes = src.clippingPlanes;
      target.clipIntersection = src.clipIntersection;
    }
    return pair;
  }
  function draw(renderer, camera, width, height) {
    if (disposed || mode === "off") return;
    if (!(camera instanceof T.PerspectiveCamera || camera instanceof T.OrthographicCamera)) throw Error("\u6DF1\u5EA6\u68C0\u67E5\u53EA\u652F\u6301\u900F\u89C6\u6216\u6B63\u4EA4\u955C\u5934");
    if (scene.overrideMaterial) throw Error("\u5F53\u524D\u573A\u666F\u7684 overrideMaterial \u65E0\u6CD5\u89E3\u91CA\u4E3A\u9010\u6750\u8D28\u6DF1\u5EA6");
    const sourceViewport = source.getViewport(new T.Vector4()), ratio = source.getPixelRatio();
    if (source.getScissorTest() || sourceViewport.x !== 0 || sourceViewport.y !== 0 || Math.floor(sourceViewport.z * ratio) !== width || Math.floor(sourceViewport.w * ratio) !== height || source.xr.isPresenting) throw Error("\u6DF1\u5EA6\u68C0\u67E5\u6682\u4E0D\u652F\u6301\u5C40\u90E8 viewport/scissor \u6216 XR");
    prepare(width, height);
    uniforms.near.value = camera.near;
    uniforms.far.value = camera.far;
    uniforms.perspective.value = Number(camera instanceof T.PerspectiveCamera);
    nearest.viewport.copy(sourceViewport).multiplyScalar(ratio).round();
    counts.viewport.copy(nearest.viewport);
    const saved = { target: renderer.getRenderTarget(), viewport: renderer.getViewport(new T.Vector4()), scissor: renderer.getScissor(new T.Vector4()), scissorTest: renderer.getScissorTest(), clear: renderer.getClearColor(new T.Color()), alpha: renderer.getClearAlpha(), autoClear: renderer.autoClear, background: scene.background, fog: scene.fog, before: scene.onBeforeRender, after: scene.onAfterRender };
    const restore = [], meshes = [];
    const skipped = {};
    let slots = 0;
    const skip = (why) => {
      skipped[why] = (skipped[why] ?? 0) + 1;
    };
    try {
      scene.background = null;
      scene.fog = null;
      scene.onBeforeRender = () => {
      };
      scene.onAfterRender = () => {
      };
      scene.traverse((object2) => {
        const lod = object2;
        if (!lod.isLOD) return;
        const autoUpdate = lod.autoUpdate;
        restore.push(() => {
          lod.autoUpdate = autoUpdate;
        });
        lod.autoUpdate = false;
      });
      scene.traverseVisible((object2) => {
        if (object2.name.startsWith("display-")) {
          const visible2 = object2.visible;
          restore.push(() => {
            object2.visible = visible2;
          });
          object2.visible = false;
          return;
        }
        const mesh = object2;
        if (!mesh.isMesh) {
          if (object2.isLine || object2.isPoints || object2.isSprite) {
            const visible2 = object2.visible;
            restore.push(() => {
              object2.visible = visible2;
            });
            object2.visible = false;
            skip("non-surface");
          }
          return;
        }
        if (!mesh.layers.test(camera.layers)) return;
        const original = mesh.material, visible = mesh.visible;
        restore.push(() => {
          mesh.material = original;
          mesh.visible = visible;
        });
        if (mesh.onBeforeRender !== T.Object3D.prototype.onBeforeRender || mesh.onAfterRender !== T.Object3D.prototype.onAfterRender) {
          mesh.visible = false;
          skip("render-callback");
          return;
        }
        const list = Array.isArray(original) ? original : [original];
        const pairs = list.map((material) => {
          slots++;
          const unsupported = !supportsDepthInspectionMaterial(material) || material.onBeforeRender !== T.Material.prototype.onBeforeRender || material.polygonOffset || material.alphaHash || material.alphaToCoverage || material.vertexColors && mesh.geometry.getAttribute("color")?.itemSize === 4 || !material.depthTest;
          if (unsupported) {
            skip(material.polygonOffset ? "polygon-offset" : "unsupported-material");
            return null;
          }
          return materials(material);
        });
        const hidden = () => {
          const m = new T.MeshDepthMaterial({ visible: false });
          restore.push(() => m.dispose());
          return m;
        };
        const depth = pairs.map((p) => p?.depth ?? hidden()), count = pairs.map((p, i) => p?.count ?? depth[i]);
        meshes.push({ mesh, source: original, depth: Array.isArray(original) ? depth : depth[0], count: Array.isArray(original) ? count : count[0] });
      });
      renderer.autoClear = true;
      renderer.setScissorTest(false);
      renderer.setClearColor(0, 0);
      for (const item of meshes) item.mesh.material = item.depth;
      renderer.setRenderTarget(nearest);
      renderer.clear();
      renderer.render(scene, camera);
      for (const item of meshes) item.mesh.material = item.count;
      renderer.setRenderTarget(counts);
      renderer.clear();
      renderer.render(scene, camera);
      output.material.uniforms.showDepth.value = mode === "depth";
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, width / renderer.getPixelRatio(), height / renderer.getPixelRatio());
      renderer.clear();
      renderer.render(screen, screenCamera);
      frame = { width, height, near: camera.near, far: camera.far, cameraType: camera.type, cameraWorldMatrix: camera.matrixWorld.toArray(), projectionMatrix: camera.projectionMatrix.toArray(), sampledAtMilliseconds: performance.now(), meshes: meshes.length, materialSlots: slots, skipped, partial: Object.keys(skipped).length > 0 };
      error = null;
    } finally {
      for (const undo of restore.reverse()) undo();
      scene.background = saved.background;
      scene.fog = saved.fog;
      scene.onBeforeRender = saved.before;
      scene.onAfterRender = saved.after;
      renderer.autoClear = saved.autoClear;
      renderer.setClearColor(saved.clear, saved.alpha);
      renderer.setRenderTarget(saved.target);
      renderer.setViewport(saved.viewport);
      renderer.setScissor(saved.scissor);
      renderer.setScissorTest(saved.scissorTest);
    }
  }
  return {
    get enabled() {
      return mode !== "off";
    },
    set,
    inspect,
    draw,
    fail(cause) {
      error = String(cause);
      frame = null;
    },
    read(renderer) {
      if (!frame || !counts || mode === "off" || error) throw Error("\u8BF7\u5148\u5F00\u542F\u6DF1\u5EA6\u68C0\u67E5\u5E76\u5B8C\u6210\u4E00\u6B21\u7ED8\u5236");
      const pixels = new Uint8Array(frame.width * frame.height * 4);
      renderer.readRenderTargetPixels(counts, 0, 0, frame.width, frame.height, pixels);
      let collisionPixels = 0, nearPixels = 0, coveredPixels = 0, maxLayers = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] >= 2) collisionPixels++;
        if (pixels[i + 1] >= 2) nearPixels++;
        if (pixels[i + 1] > 0) coveredPixels++;
        maxLayers = Math.max(maxLayers, pixels[i], pixels[i + 1]);
      }
      return { ...inspect(), pixels: { collisionPixels, nearPixels, coveredPixels, total: frame.width * frame.height, maxLayers, saturated: maxLayers === 255 } };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const entry of [...cache.values()]) entry.release();
      nearest?.dispose();
      counts?.dispose();
      output?.geometry.dispose();
      output?.material.dispose();
    }
  };
}

// packages/creator-host/src/browser/zfighting-inspection.ts
function inspectWorldZFighting(world, options = {}) {
  let renderer;
  let inspection;
  try {
    const outcome = withCapturePresentation(world, () => {
      try {
        const size = world.renderer.getDrawingBufferSize(new THREE4.Vector2());
        if (size.x < 1 || size.y < 1 || size.x * size.y > 16777216) throw Error("ZFIGHTING_VIEWPORT_BUDGET: require 1..16777216 pixels");
        renderer = new THREE4.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true });
        renderer.setSize(size.x, size.y, false);
        renderer.localClippingEnabled = world.renderer.localClippingEnabled;
        renderer.clippingPlanes = world.renderer.clippingPlanes;
        inspection = createZFightingDepthInspection(world.scene, world.renderer);
        inspection.set({ mode: "risk", ...options.toleranceMeters !== void 0 ? { toleranceMeters: options.toleranceMeters } : {} });
        inspection.draw(renderer, world.camera, size.x, size.y);
        const result = inspection.read(renderer);
        return { ok: true, result: {
          ...result,
          advisory: true,
          scope: "current-camera",
          ...options.image !== false ? { imageDataUrl: renderer.domElement.toDataURL("image/png") } : {}
        } };
      } catch (error) {
        return { ok: false, error: String(error) };
      }
    });
    if (!outcome.ok) return { status: "unavailable", advisory: true, scope: "current-camera", error: outcome.error };
    return outcome.result;
  } catch (error) {
    return { status: "unavailable", advisory: true, scope: "current-camera", error: String(error) };
  } finally {
    inspection?.dispose();
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss();
    }
  }
}

// packages/creator-host/src/browser/bridge.ts
function localAreaController() {
  const binding = window.__WORLDKIT_STREAM_WORLD__;
  return binding?.kind === void 0 ? binding?.area : void 0;
}
var position = (object2) => object2.getWorldPosition(new THREE5.Vector3()).toArray();
function observation() {
  const value = window.__WORLDKIT_EVAL__;
  if (!value?.ready || !value.scene?.isScene || !value.camera?.isCamera || !value.renderer?.domElement || typeof value.renderer.render !== "function" || !value.controlledObject?.isObject3D || !value.targets) throw new Error("THREE_OBSERVER_NOT_READY: expose scene, camera, renderer, controlledObject, targets and lifecycle methods");
  for (const key of ["startLive", "stopLive", "reset"]) if (typeof value[key] !== "function") throw new Error(`THREE_OBSERVER_METHOD_MISSING: ${key}`);
  return value;
}
function sceneEntryPreparation(observed) {
  const binding = window.__WORLDKIT_STREAM_WORLD__;
  if (binding?.world === observed.world && typeof binding?.sceneEntries?.prepare === "function") {
    return binding.sceneEntries;
  }
}
function describe(object2) {
  object2.updateWorldMatrix(true, true);
  const box = new THREE5.Box3().setFromObject(object2, true);
  return { uuid: object2.uuid, name: object2.name, type: object2.type, parentUuid: object2.parent?.uuid ?? null, positionMetersXYZ: position(object2), visible: object2.visible, childCount: object2.children.length, bounds: box.isEmpty() ? null : { minimumMetersXYZ: box.min.toArray(), maximumMetersXYZ: box.max.toArray() } };
}
function committedCameraObservation(world) {
  if (!world.inspectCamera) return { camera: null, cameraAvailability: { status: "unavailable", reason: "observer-method-missing" } };
  try {
    return { camera: world.inspectCamera(), cameraAvailability: { status: "available" } };
  } catch {
    return { camera: null, cameraAvailability: { status: "unavailable", reason: "inspection-failed" } };
  }
}
function currentCameraObservation(world) {
  return committedCameraObservation(world);
}
function modelIntentObservation(world) {
  try {
    const value = world.world?.modelConditions?.inspectDiagnostics?.();
    return value ? { ...value, advisory: true } : { status: "unavailable", reason: "observer-method-missing", advisory: true };
  } catch {
    return { status: "unavailable", reason: "inspection-failed", advisory: true };
  }
}
function createBridge() {
  let projectInput;
  window.addEventListener("pagehide", () => projectInput?.dispose(), { once: true });
  const characterContinuity = new CharacterContinuityMonitor();
  let trace = [], events = [], frameCount = 0, active = false, startedAt = 0, previousFrameAt = 0, lastSampleAt = 0;
  const recording = createCanvasRecorder(() => observation().renderer.domElement, () => {
    const world = observation();
    withCapturePresentation(world, () => world.renderer.render(world.scene, world.camera));
  });
  let semanticInput = [], semanticBytes = 0, semanticComplete = true, semanticStart, stopSemantic = () => {
  };
  function finishTrace() {
    stopSemantic();
    stopSemantic = () => {
    };
    const endedAt = performance.now();
    trace.push(sample(0));
    active = false;
    return {
      samples: trace,
      keyboardEvents: events,
      semanticInput,
      semanticComplete,
      semanticStart,
      semanticViewport: { widthPixels: observation().renderer.domElement.width, heightPixels: observation().renderer.domElement.height },
      browserFrameDeltasSeconds: frames,
      timing: { clock: "browser-performance", startedAtMilliseconds: startedAt, endedAtMilliseconds: endedAt, durationSeconds: (endedAt - startedAt) / 1e3 }
    };
  }
  const keyListener = (event) => {
    if (active) events.push({ type: event.type, key: event.key, code: event.code, repeat: event.repeat, isTrusted: event.isTrusted, timeSeconds: (performance.now() - startedAt) / 1e3, frame: frameCount });
  };
  window.addEventListener("keydown", keyListener, true);
  window.addEventListener("keyup", keyListener, true);
  function sample(deltaSeconds) {
    const world = observation(), snapshot = world.snapshot?.(), entity = snapshot?.entities.find((e) => e.id === snapshot.controlledEntityId);
    return { wallSeconds: (performance.now() - startedAt) / 1e3, browserFrame: frameCount, frameDeltaSeconds: deltaSeconds, snapshotSchemaVersion: snapshot?.schemaVersion ?? null, simulationTick: snapshot?.simulationTick ?? null, simulationSeconds: snapshot?.simulationSeconds ?? null, isRunning: snapshot?.isRunning ?? null, positionMetersXYZ: position(world.controlledObject), velocityMetersPerSecondXYZ: entity?.motion?.velocityWorldMetersPerSecondXYZ ?? null, isGrounded: entity?.motion?.isGrounded ?? null, collisionEntityIds: entity?.motion?.collisionEntityIds ?? null, actionId: entity?.animation?.actionId ?? null, clipName: entity?.animation?.clipName ?? null, animationTimeSeconds: entity?.animation?.timeSeconds ?? null, movementId: entity?.movementId ?? null, worldRevision: snapshot?.worldRevision ?? null, camera: snapshot?.camera ?? null, characterContinuity: characterContinuity.read(world, snapshot ?? null), water: snapshot?.humanoid?.water ?? null, humanoid: snapshot?.humanoid ?? null, modelContext: modelIntentObservation(world), errors: snapshot?.errors ?? [] };
  }
  const frames = [];
  function frame(now) {
    if (!active) return;
    recording.sample(now);
    frameCount++;
    const dt = previousFrameAt ? (now - previousFrameAt) / 1e3 : 0;
    previousFrameAt = now;
    frames.push(dt);
    if (now - lastSampleAt >= 90) {
      try {
        trace.push(sample(dt));
      } catch (error) {
        trace.push({ wallSeconds: (now - startedAt) / 1e3, observationError: String(error) });
      }
      lastSampleAt = now;
    }
    requestAnimationFrame(frame);
  }
  return {
    configureProjectInput(session) {
      projectInput?.dispose();
      const world = observation();
      if (!world.world) throw Error("CREATOR_INPUT_WORLD_REQUIRED");
      projectInput = createCreatorProjectInput({ session, world: world.world, target: world.renderer.domElement });
    },
    applyPlayerInput(value) {
      if (!projectInput) throw Error("CREATOR_PLAYER_INPUT_REQUIRED");
      return projectInput.apply(value);
    },
    roadVehicleState(vehicleId) {
      const snapshot = observation().snapshot?.();
      if (!snapshot) throw new Error("THREE_ROAD_ROUTE_SDK_REQUIRED");
      const vehicle = snapshot.humanoid?.vehicles.find((v) => v.instanceId === vehicleId);
      const entity = snapshot.entities.find((e) => e.id === vehicleId);
      const actor = snapshot.entities.find((e) => e.id === snapshot.controlledEntityId);
      if (!actor) throw new Error("THREE_ROAD_ROUTE_ACTOR_UNAVAILABLE");
      if (snapshot.humanoid?.mountedInstanceId !== vehicleId || !vehicle || !entity) throw new Error("THREE_ROAD_ROUTE_VEHICLE_NOT_MOUNTED");
      if (!["wheeled", "motorcycle"].includes(vehicle.mode)) throw new Error("THREE_ROAD_ROUTE_VEHICLE_UNSUPPORTED");
      if (!entity.motion) throw new Error("THREE_ROAD_ROUTE_MOTION_UNAVAILABLE");
      return {
        actorId: actor.id,
        actorGeneration: actor.generation,
        vehicleGeneration: entity.generation,
        lifecycleGeneration: snapshot.camera.lifecycleGeneration,
        simulationTick: snapshot.simulationTick,
        simulationSeconds: snapshot.simulationSeconds,
        isRunning: snapshot.isRunning,
        motion: { positionWorldMetersXYZ: entity.positionWorldMetersXYZ, rotationWorldRadiansXYZ: entity.rotationLocalRadiansXYZ, velocityWorldMetersPerSecondXYZ: entity.motion.velocityWorldMetersPerSecondXYZ },
        collisionEntityIds: entity.motion.collisionEntityIds,
        errors: snapshot.errors
      };
    },
    ready() {
      try {
        const world = observation();
        characterContinuity.read(world, world.snapshot?.() ?? null);
        return true;
      } catch {
        return false;
      }
    },
    viewport() {
      const world = observation();
      return inspectViewport(world.renderer, world.camera);
    },
    modelContext() {
      return observation().world?.modelConditions.inspect() ?? null;
    },
    inspect(query) {
      const world = observation();
      const { sections, vehicleDetail, surfaceOverlaps: overlapOptions, zFighting: depthOptions, ...selection } = query ?? {};
      const includes = (section) => !sections || sections.includes(section);
      const snapshot = world.snapshot?.() ?? null;
      const surfaceOverlaps = sections?.includes("surface-overlaps") ? inspectWorldSurfaceOverlaps(world, snapshot, selection, overlapOptions) : void 0;
      const zFighting = sections?.includes("z-fighting") ? inspectWorldZFighting(world, depthOptions) : void 0;
      const firstOverlap = surfaceOverlaps?.findings[0];
      const surfaceOverlapHighlight = overlapOptions?.highlight && surfaceOverlaps ? (() => {
        if (!firstOverlap) return { status: "unavailable", reason: "no-finding", diagnostic: true };
        try {
          return { status: "captured", ...captureSurfaceOverlap(world, firstOverlap) };
        } catch {
          return { status: "unavailable", reason: "capture-failed", diagnostic: true, findingId: firstOverlap.id };
        }
      })() : void 0;
      const hierarchy = () => {
        world.scene.updateMatrixWorld(true);
        const objects = [];
        world.scene.traverse((object2) => {
          if (objects.length < 1e3) objects.push(describe(object2));
        });
        return {
          controlledObject: describe(world.controlledObject),
          camera: { ...describe(world.camera), projectionMatrix: world.camera.projectionMatrix.toArray() },
          targets: Object.fromEntries(Object.entries(world.targets).map(([id, object2]) => [id, describe(object2)])),
          objects,
          renderer: {
            widthPixels: world.renderer.domElement.width,
            heightPixels: world.renderer.domElement.height,
            memory: { ...world.renderer.info.memory },
            render: { ...world.renderer.info.render }
          }
        };
      };
      return {
        sample: {
          worldRevision: snapshot?.worldRevision ?? null,
          simulationTick: snapshot?.simulationTick ?? null,
          simulationSeconds: snapshot?.simulationSeconds ?? null,
          isRunning: snapshot?.isRunning ?? null
        },
        ...zFighting ? { zFighting } : {},
        commandsSupported: typeof world.execute === "function",
        ...surfaceOverlaps ? { surfaceOverlaps, ...surfaceOverlapHighlight ? { surfaceOverlapHighlight } : {} } : {},
        ...includes("hierarchy") ? hierarchy() : {},
        ...includes("snapshot") ? { snapshot, characterContinuity: characterContinuity.read(world, snapshot) } : {},
        ...includes("description") ? { description: world.capabilities?.(selection) ?? null } : {},
        ...includes("control-coverage") ? { controlCoverage: (() => {
          try {
            return world.describeControlCoverage?.() ?? null;
          } catch {
            return null;
          }
        })() } : {},
        ...includes("diagnostics") ? { diagnostics: world.inspect?.() ?? null } : {},
        ...sections?.includes("model-context") ? { modelContext: modelIntentObservation(world) } : {},
        ...sections?.includes("camera") ? committedCameraObservation(world) : {},
        ...includes("viewport") ? { viewport: inspectViewport(world.renderer, world.camera) } : {},
        ...sections?.includes("vehicles") ? { vehicles: (() => {
          try {
            return world.inspectVehicles?.({ ...selection, ...vehicleDetail ? { detail: vehicleDetail } : {} }) ?? null;
          } catch {
            return null;
          }
        })() } : {}
      };
    },
    async setTransform(entityId, values, expectedWorldRevision) {
      const world = observation();
      if (!world.transform) throw Error("THREE_WORLD_TRANSFORM_UNSUPPORTED");
      const before = world.transform.inspect(entityId), mutation = await world.transform.set(before.entity, values, { ...expectedWorldRevision === void 0 ? {} : { expectedWorldRevision } });
      return { mutation, before, after: world.transform.inspect(entityId) };
    },
    async executeCommand(command, commandId, roadSubject) {
      if (active) semanticComplete = false;
      const world = observation();
      if (!world.execute) throw new Error("THREE_WORLD_COMMANDS_UNSUPPORTED");
      const before = world.snapshot?.() ?? null;
      if (roadSubject) {
        if (command.type !== "humanoid.set-input" || before?.entities.find((e) => e.id === command.actorId)?.generation !== roadSubject.actorGeneration) throw new Error("THREE_ROAD_ROUTE_SUBJECT_CHANGED");
        if (command.input !== null && (before.humanoid?.mountedInstanceId !== roadSubject.vehicleId || before.camera.lifecycleGeneration !== roadSubject.lifecycleGeneration)) throw new Error("THREE_ROAD_ROUTE_SUBJECT_CHANGED");
      }
      const worldCommandReceipt = await world.execute(command, { commandId });
      if (worldCommandReceipt.commandId !== commandId) throw new Error("THREE_WORLD_COMMAND_ID_MISMATCH");
      if (roadSubject) {
        const compact = (s) => s ? { simulationTick: s.simulationTick, simulationSeconds: s.simulationSeconds, worldRevision: s.worldRevision } : null;
        return { worldCommandReceipt, before: compact(before), after: compact(world.snapshot?.() ?? null) };
      }
      return { worldCommandReceipt, before, after: world.snapshot?.() ?? null };
    },
    worldOperation(worldOperationId) {
      const world = observation();
      if (!world.operation) throw new Error("THREE_WORLD_OPERATIONS_UNSUPPORTED");
      return world.operation(worldOperationId);
    },
    async reset() {
      if (active) semanticComplete = false;
      projectInput?.stop("reset");
      const world = observation();
      await world.stopLive();
      await world.reset();
      withCapturePresentation(world, () => world.renderer.render(world.scene, world.camera));
    },
    async start() {
      const world = observation();
      const browser = window;
      browser.__WORLDKIT_CREATOR__ ??= { startLive: () => world.startLive(), stopLive: () => world.stopLive() };
      if (world.presentation) world.presentation.focus();
      else {
        world.renderer.domElement.tabIndex = 0;
        world.renderer.domElement.focus();
      }
      await world.startLive();
      await projectInput?.start();
    },
    async stop() {
      projectInput?.stop();
      await observation().stopLive();
    },
    beginTrace() {
      stopSemantic();
      semanticInput = [];
      semanticBytes = 0;
      semanticStart = observation().snapshot?.();
      semanticComplete = !!semanticStart && !semanticStart.isRunning && semanticStart.simulationTick === 0;
      stopSemantic = observation().world?.onRuntimeSample((sample2) => {
        if (!active || !semanticComplete || sample2.kind !== "fixed-input" || !sample2.semantic) return;
        const frame2 = { input: sample2.requestedInput ?? sample2.input, semantic: sample2.semantic };
        if (frame2.semantic.simulationTick !== semanticStart.simulationTick + semanticInput.length + 1) {
          semanticComplete = false;
          return;
        }
        const bytes = new TextEncoder().encode(JSON.stringify(frame2)).byteLength;
        if (semanticBytes + bytes > CREATOR_REPLAY_LIMITS.maximumSemanticTraceBytes) {
          semanticComplete = false;
          return;
        }
        semanticBytes += bytes;
        semanticInput.push(frame2);
      }) ?? (() => {
      });
      trace = [];
      events = [];
      frames.length = 0;
      frameCount = 0;
      active = true;
      startedAt = performance.now();
      previousFrameAt = 0;
      lastSampleAt = 0;
      trace.push(sample(0));
      requestAnimationFrame(frame);
    },
    endTrace: finishTrace,
    async finishRun() {
      const traceResult = finishTrace();
      projectInput?.stop();
      await observation().stopLive();
      return { trace: traceResult, recording: await recording.finish(traceResult.timing.endedAtMilliseconds) };
    },
    read() {
      return sample(0);
    },
    latestSample() {
      return trace.at(-1) ?? sample(0);
    },
    beginRecording: recording.begin,
    endRecording: recording.finish,
    sceneEntryCaptureReady() {
      return !!window.__WORLDKIT_EVAL__?.ready && !!sceneEntryPreparation(window.__WORLDKIT_EVAL__);
    },
    async prepareSceneEntryCapture(target, entry, renderLocalPreview = false) {
      const query = new URLSearchParams(window.location.search);
      if (!renderLocalPreview && query.get("capture") !== "1" || query.get("scene") !== target.sceneId || query.has("entry") && query.get("entry") !== target.entryId || !renderLocalPreview && !query.has("entry") || entry.id !== target.entryId) {
        throw Error("THREE_SCENE_ENTRY_CAPTURE_TARGET_MISMATCH");
      }
      const observed = observation();
      const sceneEntries = sceneEntryPreparation(observed);
      if (!sceneEntries) throw Error("THREE_SCENE_ENTRY_RUNTIME_UNAVAILABLE");
      projectInput?.stop();
      await observed.stopLive();
      await sceneEntries.prepare(target, { mode: "capture", entry });
      const current = observation();
      if (current.world !== observed.world || current.renderer !== observed.renderer) {
        throw Error("THREE_SCENE_ENTRY_WORLD_CHANGED");
      }
      await current.stopLive();
      if (renderLocalPreview) withCapturePresentation(current, () => {
        current.scene.updateMatrixWorld(true);
        current.renderer.render(current.scene, current.camera);
      });
    },
    areaCaptureDeclaration() {
      return observation().episode?.capabilities().areaPreparation ?? null;
    },
    async prepareAreaCapture(request) {
      const world = observation(), episode = world.episode;
      if (!episode?.prepareAreaCapture || !episode.areaCapture) throw Error("THREE_AREA_CAPTURE_UNSUPPORTED");
      try {
        await episode.prepareAreaCapture({ widthPixels: world.renderer.domElement.width, heightPixels: world.renderer.domElement.height }, request);
        return episode.areaCapture();
      } catch (error) {
        episode.release();
        throw error;
      }
    },
    releaseAreaCapture() {
      observation().episode?.release();
    },
    async prepareAreaPlaytest(request) {
      const observed = observation(), episode = observed.episode, controller = localAreaController();
      if (!episode?.prepareAreaCapture || !episode.areaCapture || !episode.releaseAreaCapture || !controller) throw Error("THREE_AREA_PLAYTEST_UNSUPPORTED");
      let preparation;
      try {
        await episode.prepareAreaCapture({ widthPixels: observed.renderer.domElement.width, heightPixels: observed.renderer.domElement.height }, request);
        preparation = episode.areaCapture();
        await episode.releaseAreaCapture();
      } catch (error) {
        episode.release();
        throw error;
      }
      await controller.transition(request);
      await observed.startLive();
      for (; ; ) {
        const state = controller.inspect();
        if (localAreaController() !== controller) throw Error("THREE_AREA_PLAYTEST_SUPERSEDED");
        if (state.phase === "interactive" && !state.inputHeld && state.transition) return { request, preparation, liveIdentity: state.transition, liveInputStatus: "interactive" };
        if (["failed", "cancelled", "disposed"].includes(state.phase)) throw Error(state.error ?? "THREE_AREA_PLAYTEST_PRESENTATION_FAILED");
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    },
    captureTargets() {
      return captureTargets(observation());
    },
    playerTriviewApplicability() {
      const world = observation();
      return withCapturePresentation(world, () => playerTriviewApplicability(world), { view: "object" });
    },
    capture(view, entityIds = [], frontYawRadians = null) {
      const world = observation();
      const viewport = view === "opening" || view === "current" ? inspectViewport(world.renderer, world.camera) : void 0;
      if (view === "opening" || view === "current") return withCapturePresentation(world, () => {
        world.scene.updateMatrixWorld(true);
        world.renderer.render(world.scene, world.camera);
        return {
          view,
          image: world.renderer.domElement.toDataURL("image/png"),
          controlledObject: describe(world.controlledObject),
          viewport,
          ...view === "current" ? { cameraObservation: currentCameraObservation(world) } : {}
        };
      });
      return captureObjectViews(world, view, entityIds, frontYawRadians);
    }
  };
}
if (typeof window !== "undefined") {
  window.__THREE_CREATOR_HOST__ = createBridge();
  window.__WORLDKIT_CREATOR__ ??= {
    startLive: () => observation().startLive(),
    stopLive: () => observation().stopLive(),
    reset: () => observation().reset()
  };
}
export {
  targetTriviewBasis
};
