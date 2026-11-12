"use strict";

const { wrapCjkEscapedText } = require("./cjk-lines.js");
const cjkText = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function installCjkMessageWrapping(WindowMessage, WindowBase, parameters) {
    const newPage = WindowMessage.prototype.newPage;
    const prepared = new WeakSet();
    WindowMessage.prototype.newPage = function(state) {
        newPage.call(this, state);
        if (state.index !== 0 || prepared.has(state) || !cjkText.test(state.text)) return;
        const size = this.contents.fontSize;
        const step = Number(parameters.MSGFontSizeChange);
        try {
            state.text = wrapCjkEscapedText(state.text, this.contentsWidth() - state.left, {
                size,
                resize: (fontSize, bigger) => bigger
                    ? Math.min(fontSize + step, parameters.MSGFontChangeMax)
                    : Math.max(fontSize - step, parameters.MSGFontChangeMin),
                measure: (segment, fontSize) => {
                    this.contents.fontSize = fontSize;
                    // Match MV's normal-character and shaking-sprite advances.
                    let width = 0;
                    for (let i = 0; i < segment.length; i++) width += this.textWidth(segment[i]);
                    return width;
                },
                iconWidth: WindowBase._iconWidth + 4
            });
        } finally {
            this.contents.fontSize = size;
        }
        state.height = this.calcTextHeight(state, false);
        this._wordWrap = false;
        prepared.add(state);
    };
}

module.exports = { installCjkMessageWrapping };
