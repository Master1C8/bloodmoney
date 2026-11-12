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

module.exports = { wrapCjkLine };
