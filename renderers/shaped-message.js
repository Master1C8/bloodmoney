"use strict";

const { wrapShapedLines, visibleLine } = require("./shaped-lines.js");
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function wrapWithWaits(text, locale, width, measure) {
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
        return wrapShapedLines(visible, locale, width, measure).map(line => {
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
            state.text = wrapWithWaits(state.text, profile.locale, width, text => this.textWidth(text));
            layout = { ...profile, x: state.left + padding, width, row: null };
            states.set(state, layout);
        }
        if (!layout) return;
        state.height = layout.lineHeight;
        this._wordWrap = false;
        layout.row = null;
    };
    prototype.calcTextHeight = function(state, all) {
        const layout = states.get(state);
        return layout && !all ? layout.lineHeight : calcTextHeight.call(this, state, all);
    };
    prototype.processNormalCharacter = function(state) {
        const layout = states.get(state);
        if (!layout) return processNormal.call(this, state);
        const { segment } = graphemes.segment(state.text.slice(state.index))[Symbol.iterator]().next().value;
        state.index += segment.length;
        if (layout.row?.y !== state.y) layout.row = { y: state.y, text: "" };
        layout.row.text += segment;

        const bitmap = this.contents;
        const context = bitmap._context;
        const savedDirection = context.direction;
        const text = visibleLine(layout.row.text);
        try {
            context.direction = layout.direction;
            bitmap.clearRect(state.left, state.y, bitmap.width - state.left, state.height);
            bitmap.drawText(text, layout.x, state.y, layout.width, state.height,
                layout.direction === "rtl" ? "right" : "left");
        } finally {
            context.direction = savedDirection;
        }
        state.x = layout.x + this.textWidth(text);
    };
}

module.exports = { installShapedMessage, wrapWithWaits };
