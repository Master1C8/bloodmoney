"use strict";

const { wrapShapedLines, visibleLine } = require("./shaped-lines.js");
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const rtlLetters = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;

function wrapWithWaits(text, locale, width, measure) {
    const prefixWidths = new Map();
    function widestPrefix(line) {
        let widest = 0;
        // Joining or a ligature can make a finished word narrower than a
        // prefix shown during the typewriter reveal.
        for (const { index, segment } of graphemes.segment(line)) {
            const prefix = visibleLine(line.slice(0, index + segment.length));
            if (!prefixWidths.has(prefix)) prefixWidths.set(prefix, measure(prefix));
            widest = Math.max(widest, prefixWidths.get(prefix));
        }
        return widest;
    }
    return text.split("\n").map(paragraph => {
        const waits = [];
        let visible = "";
        for (const [index, piece] of paragraph.split(/(\x1b[.|])/gu).entries()) {
            if (index % 2) {
                waits.push({ offset: visible.length, token: piece });
            } else {
                if (piece.includes("\x1b")) throw new Error("Shaped message control is outside this probe");
                visible += piece;
            }
        }
        let offset = 0;
        let nextWait = 0;
        return wrapShapedLines(visible, locale, width, widestPrefix).map(line => {
            const end = offset + line.length;
            let raw = "";
            // A wait on a soft break belongs after the preceding text.
            while (nextWait < waits.length && waits[nextWait].offset <= end) {
                const wait = waits[nextWait++];
                raw += visible.slice(offset, wait.offset) + wait.token;
                offset = wait.offset;
            }
            raw += visible.slice(offset, end);
            offset = end;
            return raw;
        }).join("\n");
    }).join("\n");
}

function requiredLineHeight(bitmap, text, profile) {
    const context = bitmap._context;
    const baselineOffset = 0.7 * bitmap.fontSize;
    const margin = bitmap.outlineWidth / 2 + 2;
    let height = profile.lineHeight;
    context.save();
    try {
        context.font = bitmap._makeFontNameText();
        context.textBaseline = "alphabetic";
        context.direction = profile.direction;
        for (const line of text.split("\n")) {
            const visible = line.replace(/\x1b[.|]/gu, "");
            for (const { index, segment } of graphemes.segment(visible)) {
                const prefix = visibleLine(visible.slice(0, index + segment.length));
                const { actualBoundingBoxAscent, actualBoundingBoxDescent } = context.measureText(prefix);
                // Match MV's baseline and leave room for the stroke on both sides.
                height = Math.max(height, 2 * (actualBoundingBoxAscent + margin) - baselineOffset,
                    2 * (actualBoundingBoxDescent + margin) + baselineOffset);
            }
        }
    } finally {
        context.restore();
    }
    return Math.ceil(height);
}

function applyLeadingStyle(window, style) {
    const state = { text: style, index: 0 };
    while (state.index < style.length) {
        window.processEscapeCharacter(window.obtainEscapeCode(state), state);
    }
}

function installShapedMessage(WindowMessage, profileForText) {
    const prototype = WindowMessage.prototype;
    const newPage = prototype.newPage;
    const calcTextHeight = prototype.calcTextHeight;
    const processNormal = prototype.processNormalCharacter;
    const states = new WeakMap();

    prototype.newPage = function(state) {
        newPage.call(this, state);
        let layout = states.get(state);
        if (!layout && state.index === 0) {
            const profile = profileForText(state.text);
            if (!profile) return;
            const padding = this.textPadding();
            const width = this.contents.width - state.left - 2 * padding;
            const [, leadingBreaks, controls] = /^(\n*)((?:\x1b(?:C\[\d+\]|[{}]|SHAKE))*)/iu.exec(state.text);
            const style = controls.replace(/\x1bSHAKE/giu, "");
            const bitmap = this.contents;
            if (profile.fontFace) bitmap.fontFace = profile.fontFace;
            const { fontSize, textColor } = bitmap;
            const context = bitmap._context;
            const savedDirection = context.direction;
            const blankHeight = this.lineHeight();
            let lineHeight;
            try {
                context.direction = profile.direction;
                applyLeadingStyle(this, style);
                const body = state.text.slice(leadingBreaks.length + controls.length);
                const wrapped = wrapWithWaits(body, profile.locale, width, text => this.textWidth(text));
                lineHeight = requiredLineHeight(bitmap, wrapped, profile);
                state.text = leadingBreaks + controls + wrapped;
            } finally {
                bitmap.fontSize = fontSize;
                bitmap.textColor = textColor;
                context.direction = savedDirection;
            }
            if (lineHeight > this.contents.height) throw new Error("Shaped line exceeds message window height");
            layout = { ...profile, x: state.left + padding, width, lineHeight,
                leadingBreaks: leadingBreaks.length, blankHeight, style, row: null };
            states.set(state, layout);
        } else if (layout && state.index > layout.leadingBreaks) {
            if (layout.fontFace) this.contents.fontFace = layout.fontFace;
            applyLeadingStyle(this, layout.style);
        }
        if (!layout) return;
        state.height = state.index < layout.leadingBreaks ? layout.blankHeight : layout.lineHeight;
        this._wordWrap = false;
        layout.row = null;
    };
    prototype.calcTextHeight = function(state, all) {
        const layout = states.get(state);
        if (!layout || all) return calcTextHeight.call(this, state, all);
        // The engine measures the next row before consuming the newline.
        const nextIndex = state.index + (state.text[state.index] === "\n" ? 1 : 0);
        return nextIndex < layout.leadingBreaks ? layout.blankHeight : layout.lineHeight;
    };
    prototype.processNormalCharacter = function(state) {
        const layout = states.get(state);
        if (!layout) return processNormal.call(this, state);
        const { segment } = graphemes.segment(state.text.slice(state.index))[Symbol.iterator]().next().value;
        state.index += segment.length;
        if (layout.row?.y !== state.y) layout.row = { y: state.y, text: "" };
        layout.row.text += segment;

        const row = layout.row;
        const shaking = this.isShakingActive();
        if (shaking && !row.sprite) {
            this.createShakingCharacter({ x: state.left, y: state.y }, "",
                this.contents.width - state.left, state.height);
            row.sprite = this._shakingSprites[this._shakingSprites.length - 1];
        }
        const bitmap = shaking ? row.sprite.bitmap : this.contents;
        const x = shaking ? layout.x - state.left : layout.x;
        const left = shaking ? 0 : state.left;
        const y = shaking ? 0 : state.y;
        const context = bitmap._context;
        const savedDirection = context.direction;
        const text = visibleLine(layout.row.text);
        try {
            context.direction = layout.direction;
            bitmap.clearRect(left, y, bitmap.width - left, state.height);
            bitmap.drawText(text, x, y, layout.width, state.height,
                layout.direction === "rtl" ? "right" : "left");
        } finally {
            context.direction = savedDirection;
        }
        state.x = layout.x + this.textWidth(text);
    };
}

function layoutStaticText(window, text, profile) {
    window.resetFontSettings();
    const bitmap = window.contents;
    bitmap.fontFace = profile.fontFace;
    const padding = window.textPadding();
    const width = window.contentsWidth() - 2 * padding;
    // Punctuation waits are generated globally, but static windows do not pause.
    const converted = window.convertEscapeCharacters(text).replace(/\x1b[.|]/gu, "");
    const rows = [];
    for (const paragraph of converted.split("\n")) {
        const prefix = /^(?:\x1b(?:C\[\d+\]|[{}]))*/iu.exec(paragraph)[0];
        const body = paragraph.slice(prefix.length);
        const suffix = /(?:\x1b[{}])*$/u.exec(body)[0];
        applyLeadingStyle(window, prefix);
        const visible = body.slice(0, body.length - suffix.length);
        const { fontSize, textColor } = bitmap;
        const lines = wrapShapedLines(visible, profile.locale, width, line => window.textWidth(line));
        for (const line of lines) {
            const height = requiredLineHeight(bitmap, line,
                { ...profile, lineHeight: Math.max(profile.lineHeight, fontSize + 8) });
            rows.push({ text: visibleLine(line), height, fontSize, textColor });
        }
        applyLeadingStyle(window, suffix);
    }
    return { rows, padding, width, height: rows.reduce((total, row) => total + row.height, 0) };
}

function drawStaticText(bitmap, layout, profile, y) {
    const context = bitmap._context;
    const savedDirection = context.direction;
    try {
        bitmap.fontFace = profile.fontFace;
        const align = profile.direction === "rtl" ? "right" : "left";
        for (const row of layout.rows) {
            // Keep Latin credits right-aligned in RTL locales while preserving
            // the reading order of names and their trailing punctuation.
            context.direction = rtlLetters.test(row.text) ? profile.direction : "ltr";
            bitmap.fontSize = row.fontSize;
            bitmap.textColor = row.textColor;
            bitmap.drawText(row.text, layout.padding, y, layout.width, row.height, align);
            y += row.height;
        }
    } finally {
        context.direction = savedDirection;
    }
}

function installShapedHelp(WindowHelp, profileForText) {
    const refresh = WindowHelp.prototype.refresh;
    WindowHelp.prototype.refresh = function() {
        const profile = profileForText(this._text);
        if (!profile) return refresh.call(this);
        const layout = layoutStaticText(this, this._text, profile);
        if (layout.height > this.contents.height) throw new Error("Shaped help exceeds its window");
        this.contents.clear();
        drawStaticText(this.contents, layout, profile, 0);
    };
}

function installShapedCredits(WindowScroll, profileForText) {
    const refresh = WindowScroll.prototype.refresh;
    WindowScroll.prototype.refresh = function() {
        const profile = profileForText(this._text);
        if (!profile) return refresh.call(this);
        const layout = layoutStaticText(this, this._text, profile);
        this._allTextHeight = layout.height + 1;
        this.createContents();
        this.resetFontSettings();
        this.origin.y = -this.height;
        drawStaticText(this.contents, layout, profile, 1);
    };
}

function drawOptionLabel(window, index, profile, statusWidth, iconWidth) {
    const raw = window.commandName(index);
    const converted = window.convertEscapeCharacters(raw).replace(/\x1b[.|]/gu, "");
    const match = /^\x1bI\[(\d+)\]([^\x1b\r\n\f]+)$/iu.exec(converted);
    if (!match) throw new Error("Shaped option needs one leading icon");
    const [, icon, text] = match;
    const rect = window.itemRectForText(index);
    const bitmap = window.contents;
    window.resetFontSettings();
    window.changePaintOpacity(window.isCommandEnabled(index));
    const { fontFace, fontSize } = bitmap;
    bitmap.fontFace = profile.fontFace;
    const slot = rect.width - statusWidth;
    const gap = iconWidth + 6;
    const width = slot - gap - 4;
    const height = window.lineHeight();
    while (bitmap.fontSize > 16 && (window.textWidth(text) > width ||
        requiredLineHeight(bitmap, text, { ...profile, lineHeight: 0 }) > height)) {
        bitmap.fontSize--;
    }
    if (window.textWidth(text) > width ||
        requiredLineHeight(bitmap, text, { ...profile, lineHeight: 0 }) > height) {
        throw new Error("Shaped option label exceeds its row");
    }
    const rtl = profile.direction === "rtl";
    window.drawIcon(Number(icon), rect.x + (rtl ? slot - iconWidth - 2 : 2), rect.y + 2);
    const context = bitmap._context;
    const savedDirection = context.direction;
    try {
        context.direction = profile.direction;
        bitmap.drawText(text, rect.x + (rtl ? 2 : gap), rect.y, width, height, rtl ? "right" : "left");
    } finally {
        context.direction = savedDirection;
        bitmap.fontFace = fontFace;
        bitmap.fontSize = fontSize;
    }
}

function installShapedOptionLabels(WindowOptions, WindowCategory, iconWidth, profileForText) {
    const drawName = WindowOptions.prototype.drawOptionsName;
    const drawCategory = WindowCategory.prototype.drawItem;
    WindowOptions.prototype.drawOptionsName = function(index) {
        const profile = profileForText(this.commandName(index));
        if (!profile) return drawName.call(this, index);
        drawOptionLabel(this, index, profile, this.statusWidth(), iconWidth);
    };
    WindowCategory.prototype.drawItem = function(index) {
        const profile = profileForText(this.commandName(index));
        if (!profile) return drawCategory.call(this, index);
        drawOptionLabel(this, index, profile, 0, iconWidth);
    };
}

module.exports = { installShapedCredits, installShapedHelp, installShapedMessage,
    installShapedOptionLabels, wrapWithWaits };
