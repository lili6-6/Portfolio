export function createWorldUiModule(runtime){
const module={exports:{}};const exports=module.exports;
const modules={'react':runtime.react,'react/jsx-runtime':runtime.jsxRuntime,'motion/react':runtime.motion,'@worldkit/world-ui/react':runtime.worldUi};
const require=(name)=>{if(!Object.hasOwn(modules,name))throw new Error('UI_RUNTIME_IMPORT:'+name);return modules[name];};
((module,exports,require)=>{
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ui/components.tsx
var components_exports = {};
__export(components_exports, {
  components: () => components
});
module.exports = __toCommonJS(components_exports);
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var time = (s) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
function Icon({ kind }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true", children: kind === "speed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 3a10 10 0 0 0-8.66 15h3.5a7 7 0 1 1 10.32 0h3.5A10 10 0 0 0 12 3Zm5 4-7 4-1 5 5-1 3-8Z" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m12 2 5 6h-3v8h3l-5 6-5-6h3V8H7l5-6Z" }) });
}
function AlpineHud({ props: p, emit }) {
  const drag = (0, import_react.useRef)({ x: 0, scroll: 0, held: false, moved: false });
  const act = (name) => () => emit(name);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { "data-zing-hud": true, className: "zing", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "objective", "aria-label": "\u5F53\u524D\u76EE\u6807", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "target-dot" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "objective-name", children: p.finished ? "\u62B5\u8FBE\u8C37\u5E95" : p.equipment ? "\u81EA\u7531\u901F\u964D \xB7 \u81EA\u9009\u8DEF\u7EBF" : "\u8D70\u8FD1\u88C5\u5907 \xB7 \u81EA\u7531\u9A91\u4E58" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: p.finished ? time(p.seconds) : p.equipment ? p.phase : "8 \u79CD\u8F7D\u5177" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "statusbar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "readings", "aria-label": "\u81EA\u8EAB\u72B6\u6001", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "reading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { kind: "speed" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: p.speed }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "km/h" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "reading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { kind: "height" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: p.altitude.toLocaleString("zh-CN") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "m" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "div",
        {
          className: "actions",
          "aria-label": "\u5F53\u524D\u64CD\u4F5C",
          onPointerDown: (e) => {
            if (e.button === 0) drag.current = { x: e.clientX, scroll: e.currentTarget.scrollLeft, held: true, moved: false };
          },
          onPointerMove: (e) => {
            const d = drag.current;
            if (!d.held) return;
            const dx = e.clientX - d.x;
            if (Math.abs(dx) > 4) {
              d.moved = true;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            if (d.moved) e.currentTarget.scrollLeft = d.scroll - dx;
          },
          onPointerUp: () => {
            drag.current.held = false;
          },
          onPointerCancel: () => {
            drag.current.held = false;
            drag.current.moved = false;
          },
          onClickCapture: (e) => {
            if (drag.current.moved) {
              e.preventDefault();
              e.stopPropagation();
              drag.current.moved = false;
            }
          },
          onWheel: (e) => {
            if (e.deltaY) {
              e.currentTarget.scrollLeft += e.deltaY;
              e.preventDefault();
            }
          },
          children: [
            !p.equipment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { disabled: !p.canBoard, onClick: act("board"), children: [
              p.canBoard ? "\u9A91\u4E58" + p.nearbyLabel : "\u8D70\u8FD1\u88C5\u5907",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", { children: "F" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { onClick: act("camera"), children: [
              "\u89C6\u89D2",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", { children: "V" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { onClick: act("restart"), children: [
              "\u56DE\u5230\u5C71\u810A",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", { children: "R" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { onClick: act("hide"), children: [
              "\u9690\u85CF\u754C\u9762",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", { children: "Tab" })
            ] })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", { className: "sidebar", "aria-label": "\u8F85\u52A9\u4FE1\u606F", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "side-heading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mountain-mark", children: "\u25B3" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Z \u5B57\u96EA\u810A" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "\u73E0\u5CF0 \xB7 \u5F00\u653E\u96EA\u57DF" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "info-card", tabIndex: 0, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u5F53\u524D\u72B6\u6001" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u88C5\u5907" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: p.equipmentLabel || "\u5F92\u6B65" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u8FD0\u52A8" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: p.phase })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u89C6\u89D2" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: p.viewLabel })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u7528\u65F6" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: time(p.seconds) })
            ] })
          ] })
        ] }),
        !p.equipment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u9644\u8FD1\u88C5\u5907" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "nearby", children: [
            p.nearbyLabel,
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              p.nearbyDistance.toFixed(1),
              " m"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: p.canBoard ? "\u5DF2\u8FDB\u5165\u9A91\u4E58\u8303\u56F4\uFF0C\u6309 F \u6216\u70B9\u51FB\u5E95\u680F\u9A91\u4E58\u3002" : "\u5411\u88C5\u5907\u9760\u8FD1\u540E\uFF0C\u5E95\u680F\u9A91\u4E58\u64CD\u4F5C\u4F1A\u4EAE\u8D77\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u81EA\u7531\u9009\u7EBF" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u6CBF Z \u5B57\u96EA\u9053\u6ED1\u964D\uFF0C\u6216\u79BB\u5F00\u9053\u8DEF\u63A2\u7D22\u96EA\u5761\u3002\u8DEF\u7EBF\u4E0D\u8BBE\u9650\u5236\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { open: true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { children: "\u64CD\u4F5C\u8BF4\u660E" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { className: "keys", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: p.equipment === "rocketwing" ? "\u98DE\u884C\u64CD\u63A7" : p.equipment ? "\u52A0\u901F / \u51CF\u901F" : "\u6B65\u884C" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: p.equipment ? "W / S" : "W A S D" })
            ] }),
            p.equipment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u8F6C\u5411" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: "A / D" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: p.equipment === "rocketwing" ? "\u98DE\u884C\u4FEF\u4EF0" : "\u9AD8\u7A7A\u7FFB\u8F6C" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: "W / S" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u5207\u6362\u89C6\u89D2" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: "V" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u56DE\u5230\u5C71\u810A" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: "R" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "\u9690\u85CF / \u663E\u793A" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: "Tab" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: p.equipment === "rocketwing" ? "\u706B\u7BAD\u7FFC\u6309\u73B0\u6709\u98DE\u884C\u64CD\u63A7\u3002" : p.equipment ? "\u5730\u9762 W \u52A0\u901F\uFF0CS \u51CF\u901F\u81F3\u505C\u6B62\uFF1B\u8FBE\u5230\u817E\u7A7A\u9AD8\u5EA6\u4E0E\u6301\u7EED\u65F6\u95F4\u540E\uFF0CW / S \u63A7\u5236\u8FDE\u7EED\u7FFB\u8F6C\u3002" : "\u88C5\u5907\u505C\u5728\u5C71\u9876\uFF0C\u8D70\u8FD1\u518D\u9A91\u4E58\uFF0C\u65E0\u9700\u9009\u62E9\u83DC\u5355\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "native-hints", children: p.controls })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { children: "\u96EA\u57DF\u4E0E\u8F7D\u5177" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u5355\u677F\u3001\u53CC\u677F\u3001\u96EA\u5730\u6ED1\u677F\u3001\u96EA\u5730\u6469\u6258\u3001\u60AC\u6D6E\u677F\u3001\u5C71\u5730\u8F66\u3001\u8D8A\u91CE\u6469\u6258\u3001\u706B\u7BAD\u7FFC\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "\u81EA\u7136\u5730\u5F62\u63D0\u4F9B\u6EDE\u7A7A\uFF1B\u81EA\u7531\u63A2\u7D22\u6CA1\u6709\u6307\u5B9A\u7EBF\u8DEF\u6216\u5F3A\u5236\u68C0\u67E5\u70B9\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", { className: "quiet", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Tab \u53EF\u6536\u8D77\u5168\u90E8\u754C\u9762\uFF0C\u518D\u6309\u6062\u590D\u3002\u5C55\u5F00\u8BF4\u660E\u4E0D\u6539\u53D8\u6E38\u73A9\u753B\u5E45\u3002" }) })
      ] })
    ] })
  ] });
}
var components = { AlpineHud };

})(module,exports,require);
const components=module.exports.components;if(!components||typeof components!=='object')throw new Error('UI_COMPONENTS_EXPORT_REQUIRED');return {components};
}
