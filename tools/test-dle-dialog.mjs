import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

// Petit DOM ciblé : interactions du gestionnaire réel, sans service réseau.
const listeners = new Map();
const document = {
  activeElement: null,
  addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); },
  removeEventListener(name, fn) { listeners.get(name)?.delete(fn); }
};
class Element {
  constructor(kind = "div") { this.kind = kind; this.children = []; this.hidden = false; this.inert = false; this.attrs = new Map(); this.isConnected = true; this.tabIndex = kind === "button" ? 0 : -1; this.disabled = false; this.classList = { add() {}, remove() {} }; }
  append(...items) { for (const item of items) { item.parentElement = this; this.children.push(item); } }
  setAttribute(key, value) { this.attrs.set(key, value); if (key === "tabindex") this.tabIndex = Number(value); }
  getAttribute(key) { return this.attrs.get(key) ?? null; }
  removeAttribute(key) { this.attrs.delete(key); }
  matches() { return this.disabled; }
  closest() { for (let e = this; e; e = e.parentElement) if (e.hidden || e.inert) return e; return null; }
  getClientRects() { return this.closest() ? [] : [{}]; }
  contains(item) { return item === this || this.children.some((child) => child.contains(item)); }
  querySelectorAll() { return this.children.flatMap((child) => [child, ...child.querySelectorAll()]); }
  querySelector(selector) { return this.querySelectorAll().find((child) => selector.includes('role="dialog"') ? child.getAttribute("role") === "dialog" : child.kind === "button") || null; }
  focus() { document.activeElement = this; }
  addEventListener() {}
}
document.body = new Element();
const main = new Element(); const trigger = new Element("button"); main.append(trigger);
const alreadyInert = new Element(); alreadyInert.inert = true;
const modal = () => { const wrapper = new Element(); wrapper.hidden = true; const panel = new Element(); panel.setAttribute("role", "dialog"); wrapper.append(panel); document.body.append(wrapper); return { wrapper, panel }; };
document.body.append(main, alreadyInert);
const result = modal(); const first = new Element("button"); const last = new Element("button");
const hidden = new Element("button"); hidden.hidden = true;
const disabled = new Element("button"); disabled.disabled = true;
result.panel.append(first, last, hidden, disabled);
const share = modal(); const shareClose = new Element("button"); share.panel.append(shareClose);
const context = { document, window: { KROSMOZ: { helpers: {} } }, URL: { createObjectURL: () => "blob:test", revokeObjectURL() {} } };
vm.runInNewContext(await readFile(new URL("../scripts/dle-engine.js", import.meta.url), "utf8"), context);
const engine = context.window.KROSMOZ.dleEngine;
let closed = 0;
const win = engine.createWinModal({ winModal: result.wrapper, winClose: first, onClose: () => { closed++; } });
let finishImage;
const sharing = engine.createShareModal({ createShareCard: () => new Promise((resolve) => { finishImage = resolve; }), elements: { shareModal: share.wrapper, closeShareButtons: [] } });
function key(value, shiftKey = false) {
  const event = { key: value, shiftKey, prevented: false, preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; } };
  for (const fn of [...listeners.get("keydown") || []]) fn(event);
  return event;
}
trigger.focus(); win.show(() => {});
assert.equal(document.activeElement, first); assert.equal(main.inert, true);
first.focus(); assert.equal(key("Tab", true).prevented, true); assert.equal(document.activeElement, last);
last.focus(); key("Tab"); assert.equal(document.activeElement, first);
trigger.focus(); for (const fn of listeners.get("focusin")) fn({ target: trigger }); assert.equal(document.activeElement, first);
last.focus(); const opening = sharing.openShareModal();
assert.equal(document.activeElement, shareClose); assert.equal(result.wrapper.inert, true);
key("Tab"); assert.equal(document.activeElement, shareClose);
assert.equal(key("Escape").stopped, true); assert.equal(share.wrapper.hidden, true);
assert.equal(result.wrapper.hidden, false); assert.equal(document.activeElement, last);
assert.equal(closed, 0, "Fermer le partage ne ferme pas la victoire");
finishImage({}); await opening; assert.equal(document.activeElement, last, "Une génération tardive ne reprend pas le focus");
key("Escape"); assert.equal(document.activeElement, trigger); assert.equal(main.inert, false); assert.equal(alreadyInert.inert, true);
assert.equal(closed, 1, "Échap déclenche aussi l’arrêt du lecteur de victoire");
assert.equal(listeners.get("keydown").size, 0); assert.equal(listeners.get("focusin").size, 0);

// Le partage par image doit fonctionner sans fournisseur de texte.
const copies = [];
context.navigator = { clipboard: { write: async items => copies.push(...items) } };
context.ClipboardItem = class { constructor(data) { this.data = data; } };
const png = { type: "image/png" };
const status = {};
const preview = engine.createShareModal({
  createShareCard: async () => png,
  shareImageOnly: true,
  elements: { shareModal: share.wrapper, shareModalStatus: status }
});
await preview.openShareModal();
assert.equal(copies.length, 0, "L’aperçu n’écrit rien dans le presse-papiers");
assert.equal(await preview.nativeShare(), true);
assert.equal(copies.length, 1);
assert.equal(copies[0].data["image/png"], png);
preview.closeShareModal();
await preview.openShareModal();
assert.equal(status.textContent, "Fiche prête.");
assert.equal(copies.length, 1);
preview.closeShareModal();

const empty = modal(); const dialog = engine.createDialog(empty.wrapper, "empty");
dialog.open(); assert.equal(document.activeElement, empty.panel); key("Tab"); assert.equal(document.activeElement, empty.panel);
dialog.close(); assert.equal(empty.panel.getAttribute("tabindex"), null);
console.log("Dialogues DLE vérifiés : Tab/Maj+Tab, focus contenu, arrière-plan inerte, partage superposé, Échap, restauration et génération tardive.");
