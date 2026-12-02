// Question types. Each type knows how to prepare, render and grade itself.
// A new type (e.g. drag-and-drop ordering) is one more entry here plus its rules in tools/validate.py.
import { h } from "./ui.js";
import { t } from "./i18n.js";
import { shuffle } from "./engine.js";

const LETTERS = "ABCDEFGH";

const choice = {
  prepare(q, random) {
    const opts = q.options.map((o, i) => ({ key: i, text: o.text, correct: o.correct === true }));
    return { options: q.shuffle === false ? opts : shuffle(opts, random) };
  },
  need(q) {
    return q.type === "multi" ? q.options.filter((o) => o.correct).length : 1;
  },
  chip(q) {
    return q.type === "multi" ? t("typeMulti", { n: this.need(q) }) : t("typeSingle");
  },
  empty: () => [],
  complete(q, vm, a) {
    return a.length === this.need(q);
  },
  grade(q, vm, a) {
    const right = vm.options.filter((o) => o.correct).map((o) => o.key);
    return a.length === right.length && right.every((k) => a.includes(k));
  },
  correctAnswer(q, vm) {
    return vm.options.map((o, i) => (o.correct ? `${LETTERS[i]}  ${o.text}` : null)).filter(Boolean);
  },
  render({ q, vm, answer, locked, reveal, onChange }) {
    const need = this.need(q);
    return h("div", { class: "opts", role: q.type === "single" ? "radiogroup" : "group" },
      vm.options.map((o, i) => {
        const sel = answer.includes(o.key);
        let state = sel ? "sel" : "";
        let tag = "";
        if (reveal) {
          if (o.correct && sel) [state, tag] = ["ok", t("tagRight")];
          else if (sel) [state, tag] = ["bad", t("tagWrong")];
          else if (o.correct) [state, tag] = ["miss", t("tagMissed")];
          else state = "";
        }
        return h("button", {
          type: "button", class: `opt ${state}`, disabled: locked,
          role: q.type === "single" ? "radio" : "checkbox", "aria-checked": String(sel),
          onclick: () => {
            if (locked) return;
            let next;
            if (q.type === "single") next = [o.key];
            else if (sel) next = answer.filter((k) => k !== o.key);
            else if (answer.length < need) next = [...answer, o.key];
            else return;
            onChange(next);
          },
        }, h("span", { class: "key" }, LETTERS[i]), h("span", { class: "opt-text" }, o.text), tag && h("span", { class: "tag" }, tag));
      }));
  },
};

const yesno = {
  prepare(q, random) {
    return { statements: q.shuffle === false ? q.statements : shuffle(q.statements, random) };
  },
  need: () => 0,
  chip: () => t("typeYesno"),
  empty: () => ({}),
  complete(q, vm, a) {
    return vm.statements.every((_, i) => typeof a[i] === "boolean");
  },
  grade(q, vm, a) {
    return vm.statements.every((s, i) => a[i] === s.answer);
  },
  correctAnswer(q, vm) {
    return vm.statements.map((s) => `${s.answer ? "Yes" : "No"}  ${s.text}`);
  },
  render({ vm, answer, locked, reveal, onChange }) {
    return h("div", { class: "opts" }, vm.statements.map((s, i) => {
      const v = answer[i];
      const state = reveal ? (v === s.answer ? "ok" : "bad") : "";
      const btn = (val, label) => h("button", {
        type: "button", class: `yn-btn${v === val ? " sel" : ""}`, disabled: locked, "aria-pressed": String(v === val),
        onclick: () => !locked && onChange({ ...answer, [i]: val }),
      }, label);
      return h("div", { class: `stmt ${state}` },
        h("span", { class: "stmt-text" }, s.text),
        h("span", { class: "yn" }, btn(true, "Yes"), btn(false, "No")),
        reveal && v !== s.answer ? h("span", { class: "stmt-fix" }, t("rightAnswer", { v: s.answer ? "Yes" : "No" })) : null);
    }));
  },
};

export const TYPES = { single: choice, multi: choice, yesno };
