"use strict";

const noBreak = /[\u00a0\u202f\u2060\u200c\u200d]/u;
const opening = /[(\[{"“‘«﴾]$/u;
const closing = /^[)\]}"”’»﴿.,;:!?%،؛؟٪।॥]/u;
const visibleLine = line => line.replace(/[ \t]+$/u, "");

/**
 * Break visible, already separated paragraphs without altering their text.
 * Measure a full logical run so shaped forms and combining marks keep their
 * actual advances. Use dictionary word boundaries where Thai lacks spaces.
 */
function wrapShapedLines(text, locale, width, measure) {
    if (!Number.isFinite(width) || width <= 0) throw new Error("Invalid line width");
    if (/[\x1b\r\f]/u.test(text)) throw new Error("Expected visible text with newline separators");
    const words = locale === "th" ? new Intl.Segmenter(locale, { granularity: "word" }) : null;
    return text.split("\n").flatMap(paragraph => {
        if (!paragraph) return [""];
        const breaks = words
            ? Array.from(words.segment(paragraph), ({ index, segment }) => index + segment.length)
            : Array.from(paragraph.matchAll(/[ \t]+/gu), match => match.index + match[0].length);
        const candidates = breaks.filter(end => {
            const left = visibleLine(paragraph.slice(0, end));
            const right = paragraph.slice(end);
            return left && right && !opening.test(left) && !closing.test(right) &&
                !/^[ \t]/u.test(right) && !noBreak.test(paragraph.slice(end - 1, end + 1));
        });
        candidates.push(paragraph.length);

        const lines = [];
        let start = 0;
        let next = 0;
        while (start < paragraph.length) {
            let end = start;
            while (next < candidates.length &&
                measure(visibleLine(paragraph.slice(start, candidates[next]))) <= width) {
                end = candidates[next++];
            }
            if (end === start) throw new Error("A shaped word exceeds the line width");
            lines.push(paragraph.slice(start, end));
            start = end;
        }
        return lines;
    });
}

module.exports = { wrapShapedLines, visibleLine };
