"use strict";

const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const opening = /[（［｛〔〈《「『【〖〘〚“‘(\[{]$/u;
const closing = /^[、。，．！？；：％‰、…‥ー）］｝〕〉》」』】〗〙〛”’!?%.,;:)\]}ぁぃぅぇぉっゃゅょァィゥェォッャュョヵヶ]/u;
const spacing = /^[ \t　]$/u;
const noBreakSpace = /[\u00a0\u202f\u2060]/u;
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function canBreak(left, right) {
    if (opening.test(left) || closing.test(right) || spacing.test(right)) return false;
    if (noBreakSpace.test(left) || noBreakSpace.test(right)) return false;
    return spacing.test(left) || cjk.test(left) || cjk.test(right);
}

/**
 * Wrap one visible line while preserving its original graphemes and words.
 * The caller supplies the exact renderer's width function and content width.
 */
function wrapCjkLine(text, maxWidth, measure) {
    if (/[\n\r\x1b]/u.test(text)) throw new Error("Expected one plain visible line");
    if (!Number.isFinite(maxWidth) || maxWidth <= 0) throw new Error("Invalid line width");
    const graphemes = Array.from(segmenter.segment(text), item => item.segment);
    if (!graphemes.length) return [""];
    const lines = [];
    let start = 0;
    while (start < graphemes.length) {
        let fittingEnd = start;
        let candidate = "";
        for (let i = start; i < graphemes.length; i++) {
            candidate += graphemes[i];
            if (measure(candidate) > maxWidth) break;
            if (i === graphemes.length - 1 || canBreak(graphemes[i], graphemes[i + 1])) {
                fittingEnd = i + 1;
            }
        }
        if (fittingEnd === start) throw new Error("An unbreakable text unit exceeds the window width");
        lines.push(graphemes.slice(start, fittingEnd).join(""));
        start = fittingEnd;
    }
    return lines;
}

/**
 * Wrap RPG Maker MV text after escape conversion. Insert only newlines. Keep
 * explicit line and page breaks and attach waits to the text they follow.
 */
function wrapCjkEscapedText(text, maxWidth, { size, resize, measure, iconWidth }) {
    if (!Number.isFinite(maxWidth) || maxWidth <= 0) throw new Error("Invalid line width");
    const tokens = text.split(/([\n\f]|\x1b(?:C\[\d+\]|I\[\d+\]|SHAKE|[{}.|]))/gi);
    let pending = "";
    let line = [];
    let output = "";
    function flush() {
        let start = 0;
        while (start < line.length) {
            let width = 0;
            let end = start;
            for (let i = start; i < line.length; i++) {
                width += line[i].width;
                if (width > maxWidth) break;
                if (i + 1 === line.length || canBreak(line[i].char, line[i + 1].char)) end = i + 1;
            }
            if (end === start) throw new Error("An unbreakable text unit exceeds the window width");
            if (start > 0) output += "\n";
            output += line.slice(start, end).map(unit => unit.raw).join("");
            start = end;
        }
        output += pending;
        pending = "";
        line = [];
    }
    for (const [index, token] of tokens.entries()) {
        if (!token) continue;
        if (token === "\n" || token === "\f") {
            flush();
            output += token;
        } else if (index % 2) {
            const code = token.slice(1).toUpperCase();
            if (code[0] === "I") {
                line.push({ char: "\ufffc", raw: pending + token, width: iconWidth });
                pending = "";
            } else if ((code === "." || code === "|") && !pending && line.length) {
                line[line.length - 1].raw += token;
            } else {
                pending += token;
                if (code === "{" || code === "}") size = resize(size, code === "{");
            }
        } else {
            if (token.includes("\x1b")) throw new Error("Unsupported RPG Maker MV text control");
            for (const { segment } of segmenter.segment(token)) {
                line.push({ char: segment, raw: pending + segment, width: measure(segment, size) });
                pending = "";
            }
        }
    }
    flush();
    return output;
}

module.exports = { wrapCjkLine, wrapCjkEscapedText };
