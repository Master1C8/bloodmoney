"use strict";

const { wrapCjkEscapedText } = require("./cjk-lines.js");
const cjkText = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function wrapForWindow(window, text, width, iconWidth, parameters) {
    const size = window.contents.fontSize;
    const step = Number(parameters.MSGFontSizeChange);
    try {
        return wrapCjkEscapedText(text, width, {
            size,
            resize: (fontSize, bigger) => bigger
                ? Math.min(fontSize + step, parameters.MSGFontChangeMax)
                : Math.max(fontSize - step, parameters.MSGFontChangeMin),
            measure: (segment, fontSize) => {
                window.contents.fontSize = fontSize;
                // Match MV's normal-character and shaking-sprite advances.
                let advance = 0;
                for (let i = 0; i < segment.length; i++) advance += window.textWidth(segment[i]);
                return advance;
            },
            iconWidth
        });
    } finally {
        window.contents.fontSize = size;
    }
}

function installCjkMessageWrapping(WindowMessage, WindowBase, parameters) {
    const newPage = WindowMessage.prototype.newPage;
    const prepared = new WeakSet();
    WindowMessage.prototype.newPage = function(state) {
        newPage.call(this, state);
        if (state.index !== 0 || prepared.has(state) || !cjkText.test(state.text)) return;
        state.text = wrapForWindow(this, state.text, this.contentsWidth() - state.left,
            WindowBase._iconWidth + 4, parameters);
        state.height = this.calcTextHeight(state, false);
        this._wordWrap = false;
        prepared.add(state);
    };
}

function installCjkStaticWrapping(WindowType, WindowBase, parameters) {
    const convertEscapeCharacters = WindowType.prototype.convertEscapeCharacters;
    WindowType.prototype.convertEscapeCharacters = function(text) {
        const converted = convertEscapeCharacters.call(this, text);
        if (!cjkText.test(converted)) return converted;
        this.resetFontSettings();
        this._wordWrap = false;
        return wrapForWindow(this, converted, this.contentsWidth() - this.textPadding(),
            WindowBase._iconWidth + 4, parameters);
    };
}

module.exports = { installCjkMessageWrapping, installCjkStaticWrapping };
