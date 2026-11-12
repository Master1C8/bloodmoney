/* Whole-run feasibility check. Loaded only by the isolated CrossOver probe. */
(() => {
    const fs = require("fs");
    const path = require("path");
    const crypto = require("crypto");
    const www = path.dirname(process.mainModule.filename);
    const output = path.resolve(www, "..", "probe-result.json");
    const { wrapShapedLines, visibleLine } = require(path.join(www, "shaped-lines.js"));
    const { installShapedCredits, installShapedHelp, installShapedMessage,
        installShapedOptionLabels, wrapWithWaits } = require(path.join(www, "shaped-message.js"));
    const result = { status: "started", engine: Utils.RPGMAKER_VERSION, nw: process.versions.nw };
    const samples = {
        ar: ["Arabic", "rtl", "اختبار: مَرْحَبًا، 25 000 $ (ABC)"],
        fa: ["Arabic", "rtl", "آزمایش: می‌روم، ۲۵٬۰۰۰ $ (ABC)"],
        he: ["Hebrew", "rtl", "בדיקה: שָׁלוֹם, 25 000 $ (ABC)"],
        hi: ["Devanagari", "ltr", "हिन्दी क्ष कि कृ 25 000 ₹ (ABC)"],
        th: ["Thai", "ltr", "น้ำ เก้า กุ้ง 25 000 ฿ (ABC)"]
    };

    function write() {
        fs.writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
    }
    async function wait(label, predicate) {
        const end = Date.now() + 120000;
        while (Date.now() < end) {
            const value = predicate();
            if (value) return value;
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        throw new Error("Timed out: " + label);
    }
    function ink(bitmap) {
        const { width, height } = bitmap;
        const pixels = bitmap._context.getImageData(0, 0, width, height).data;
        let left = width, right = -1, top = height, bottom = -1;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (pixels[(y * width + x) * 4 + 3]) {
                    left = Math.min(left, x);
                    right = Math.max(right, x);
                    top = Math.min(top, y);
                    bottom = Math.max(bottom, y);
                }
            }
        }
        return {
            bounds: [left, top, right, bottom],
            sha256: crypto.createHash("sha256").update(Buffer.from(pixels)).digest("hex")
        };
    }
    function checkSurface(window, text, direction, family) {
        const bitmap = window.contents;
        const context = bitmap._context;
        bitmap.fontFace = family;
        bitmap.fontSize = window.standardFontSize();
        const stockHeight = window.lineHeight();
        const padding = 12;
        const sampleY = 8;
        const width = bitmap.width - padding * 2;
        const align = direction === "rtl" ? "right" : "left";
        const wholeWidth = bitmap.measureTextWidth(text);
        const parts = Array.from(text);
        const partWidths = parts.map(part => bitmap.measureTextWidth(part));
        const isolatedWidth = partWidths.reduce((sum, advance) => sum + advance, 0);
        if (wholeWidth >= width || isolatedWidth >= width) {
            throw new Error("Sample exceeds available width: " + JSON.stringify({ family, width, wholeWidth, isolatedWidth }));
        }
        function capture() {
            const sample = ink(bitmap);
            sample.bounds[1] -= sampleY;
            sample.bounds[3] -= sampleY;
            return sample;
        }
        function whole(readingDirection, height) {
            bitmap.clear();
            context.direction = readingDirection;
            bitmap.drawText(text, padding, sampleY, width, height, align);
            return capture();
        }
        const savedDirection = context.direction;
        try {
            const stock = whole(direction, stockHeight);
            const fitsStock = stock.bounds[1] > 0 && stock.bounds[3] < stockHeight - 1;
            // MV places the baseline halfway through the line-height change.
            // Leave two pixels above and below the measured ink.
            const extra = fitsStock ? 0 : 2 * Math.max(2 - stock.bounds[1], stock.bounds[3] - stockHeight + 3);
            const lineHeight = stockHeight + extra;
            if (sampleY + lineHeight > bitmap.height) throw new Error("Sample line exceeds bitmap height");
            bitmap.clear();
            context.direction = "ltr";
            let x = direction === "rtl" ? bitmap.width - padding - isolatedWidth : padding;
            for (const [i, part] of parts.entries()) {
                bitmap.drawText(part, x, sampleY, Math.max(1, partWidths[i] * 2), lineHeight, "left");
                x += partWidths[i];
            }
            const isolated = capture();
            const opposite = direction === "rtl" ? whole("ltr", lineHeight) : null;
            const shaped = whole(direction, lineHeight);
            const [left, top, right, bottom] = shaped.bounds;
            if (right < left || left <= 0 || right >= bitmap.width - 1 ||
                top <= 0 || bottom >= lineHeight - 1 ||
                shaped.sha256 === isolated.sha256 || shaped.sha256 === opposite?.sha256) {
                throw new Error("Whole-run check failed: " +
                    JSON.stringify({ direction, family, lineHeight, shaped, isolated, opposite }));
            }
            return { direction, fontSize: bitmap.fontSize, lineHeight, wholeWidth, isolatedWidth,
                stockLine: { height: stockHeight, bounds: stock.bounds, fits: fitsStock }, shaped, isolated, opposite };
        } finally {
            context.direction = savedDirection;
        }
    }

    function checkMixedBidi(window, locale, family, lineHeight) {
        const bitmap = window.contents;
        const context = bitmap._context;
        const word = { ar: "مَرْحَبًا", fa: "می‌روم", he: "שָׁלוֹם" }[locale];
        const amount = locale === "fa" ? "۲۵٬۰۰۰" : "25 000";
        const gap = "\u2003\u2003";
        const text = word + gap + "\u2066ABC" + gap + amount + "\u2069";
        bitmap.fontFace = family;
        bitmap.fontSize = window.standardFontSize();
        const savedDirection = context.direction;

        function draw(value, direction) {
            context.direction = direction;
            bitmap.clear();
            bitmap.drawText(value, 12, 0, bitmap.width - 24, lineHeight, "right");
            const pixels = context.getImageData(0, 0, bitmap.width, lineHeight).data;
            const columns = Array.from({ length: bitmap.width }, (_, x) => {
                let alpha = 0;
                for (let y = 0; y < lineHeight; y++) alpha += pixels[(y * bitmap.width + x) * 4 + 3];
                return alpha;
            });
            const groups = [];
            for (const [x, alpha] of columns.entries()) {
                if (!alpha) continue;
                const group = groups[groups.length - 1];
                if (group && x - group.end < bitmap.fontSize / 2) {
                    group.end = x;
                } else {
                    groups.push({ start: x, end: x });
                }
            }
            return groups.map(({ start, end }) => ({ start, end, columns: columns.slice(start, end + 1) }));
        }

        function difference(actual, reference) {
            // The whole run may place a glyph at a different subpixel offset.
            const length = Math.max(actual.length, reference.length) + 1;
            const ink = reference.reduce((sum, alpha) => sum + alpha, 0);
            return Math.min(...[-1, 0, 1].map(offset => {
                let delta = 0;
                for (let x = -1; x < length; x++) {
                    delta += Math.abs((actual[x] ?? 0) - (reference[x + offset] ?? 0));
                }
                return delta / ink;
            }));
        }

        try {
            const expected = [["ABC", "ltr"], [amount, "ltr"], [word, "rtl"]];
            const references = expected.map(([value, direction]) => draw(value, direction));
            if (references.some(groups => groups.length !== 1)) {
                throw new Error("Mixed bidi sample did not produce three identifiable ink groups: " + locale);
            }
            const classify = ({ start, end, columns }) => {
                const scores = references.map(([reference]) => difference(columns, reference.columns));
                const best = scores.indexOf(Math.min(...scores));
                const distinct = scores.every((score, index) => index === best || score - scores[best] >= 0.2);
                return { text: scores[best] <= 0.35 && distinct ? expected[best][0] : null, start, end, scores };
            };
            const visualOrder = draw(text, "rtl").map(classify);
            const opposite = draw(text, "ltr").map(classify);
            const order = groups => groups.map(group => group.text).join("|");
            if (order(visualOrder) !== ["ABC", amount, word].join("|") ||
                order(opposite) !== [word, "ABC", amount].join("|")) {
                throw new Error("Unexpected mixed bidi visual order: " + JSON.stringify({ locale, visualOrder, opposite }));
            }
            return { direction: "rtl", text, visualOrder, opposite };
        } finally {
            context.direction = savedDirection;
        }
    }

    function checkWrappedDialogue(message, locale, sample, direction, family, lineHeight) {
        const bitmap = message.contents;
        const context = bitmap._context;
        const savedDirection = context.direction;
        const padding = 12;
        const width = bitmap.width - padding * 2;
        const thai = "ทดสอบการตัดคำภาษาไทยโดยไม่เว้นวรรค";
        const text = locale === "th" ? thai.repeat(2) + " 25 000 ฿ (ABC)" : sample + " " + sample;
        bitmap.fontFace = family;
        bitmap.fontSize = message.standardFontSize();
        context.direction = direction;
        try {
            const lines = wrapShapedLines(text, locale, width, part => bitmap.measureTextWidth(part));
            const amount = locale === "fa" ? "۲۵٬۰۰۰" : "25 000";
            const count = value => value.split(amount).length - 1;
            if (lines.length < 2 || lines.join("") !== text ||
                lines.reduce((total, line) => total + count(line), 0) !== count(text) ||
                (locale === "th" && lines[0].length >= text.indexOf(" ")) ||
                lines.length * lineHeight > bitmap.height) {
                throw new Error("Shaped wrapping failed: " + JSON.stringify({ locale, lines, lineHeight, height: bitmap.height }));
            }
            const bounds = lines.map((line, index) => {
                const y = index * lineHeight;
                bitmap.clear();
                bitmap.drawText(visibleLine(line), padding, y, width, lineHeight, direction === "rtl" ? "right" : "left");
                const { bounds: box } = ink(bitmap);
                if (box[0] <= 0 || box[2] >= bitmap.width - 1 ||
                    box[1] <= y || box[3] >= y + lineHeight - 1) {
                    throw new Error("Shaped line exceeds its bounds: " + JSON.stringify({ locale, index, box, y, lineHeight }));
                }
                return box;
            });
            return { lines, bounds, width, lineHeight, direction };
        } finally {
            context.direction = savedDirection;
        }
    }

    async function checkProgression(message, sample, family, profile) {
        const interpreter = $gameMap._interpreter;
        const startWait = message.startWait;
        const newPage = message.newPage;
        const standardFace = message.standardFontFace;
        const drawText = Bitmap.prototype.drawText;
        const waits = [];
        let longest = 0;
        let pages = 0;
        let readingDirection;
        const marker = "Next message.";
        const command = (code, parameters = []) => ({ code, indent: 0, parameters });
        // The base game's initial map can already have a partially typed message.
        message.terminateMessage();
        message._textState = null;
        message.pause = false;
        message._waitCount = 0;
        interpreter.clear();
        Input._currentState.ok = false;
        message.standardFontFace = () => family;
        message.startWait = function(duration) {
            waits.push(duration);
            return startWait.call(this, duration);
        };
        message.newPage = function(state) {
            newPage.call(this, state);
            if (state.text.startsWith(profile.prefix)) pages++;
        };
        Bitmap.prototype.drawText = function(text, ...args) {
            if (this === message.contents && typeof text === "string" && text.length > longest) {
                longest = text.length;
                readingDirection = this._context.direction;
            }
            return drawText.call(this, text, ...args);
        };
        try {
            const rows = Math.floor(message.contents.height / profile.lineHeight) + 1;
            const continuation = Array(rows - 1).fill(sample).join("<br>");
            interpreter.setup([
                command(101, ["", 0, 0, 2]),
                command(401, [sample + "\\.\\|<br>" + continuation]),
                command(230, [1]),
                command(101, ["", 0, 0, 2]),
                command(401, [marker]),
                command(0)
            ], 0);
            const prefix = await wait("shaped dialogue typewriter", () => {
                const state = message._textState;
                return state && state.text.startsWith(profile.prefix) &&
                    state.index > 0 && state.index < state.text.length && {
                    index: state.index, length: state.text.length, lineHeight: state.height
                };
            });
            const pageBreak = await wait("shaped dialogue page break", () => {
                const state = message._textState;
                return message.pause && state && message.needsNewPage(state) && state.index;
            });
            const firstPage = ink(message.contents);
            Input._currentState.ok = true;
            await wait("second shaped dialogue page", () => pages === 2);
            Input._currentState.ok = false;
            await wait("shaped dialogue end pause", () => message.pause && !message._textState);
            const lastPage = ink(message.contents);
            const firstPageRows = Math.floor(message.contents.height / prefix.lineHeight);
            const lastPageRows = rows - firstPageRows;
            if (!waits.includes(15) || !waits.includes(60) || longest <= 1 ||
                readingDirection !== profile.direction || prefix.lineHeight < profile.lineHeight ||
                pages !== 2 || pageBreak <= prefix.index || pageBreak >= prefix.length ||
                firstPage.bounds[3] < (firstPageRows - 1) * prefix.lineHeight ||
                firstPage.bounds[3] >= firstPageRows * prefix.lineHeight ||
                lastPageRows < 1 || lastPage.bounds[3] < (lastPageRows - 1) * prefix.lineHeight ||
                lastPage.bounds[3] >= lastPageRows * prefix.lineHeight ||
                [firstPage, lastPage].some(({ bounds }) => bounds[2] < bounds[0] ||
                    bounds[0] <= 0 || bounds[2] >= message.contents.width - 1)) {
                throw new Error("Shaped event check failed: " +
                    JSON.stringify({ waits, prefix, pages, pageBreak, firstPage, lastPage, longest, readingDirection }));
            }
            const event = { prefix, waits: [...waits], pages, pageBreak, firstPageRows, lastPageRows,
                bounds: [firstPage.bounds, lastPage.bounds],
                longest, readingDirection };
            Input._currentState.ok = true;
            await wait("next event message", () => $gameMessage.allText().includes(marker));
            return { ...event, advanced: true };
        } finally {
            Input._currentState.ok = false;
            message.terminateMessage();
            message._textState = null;
            message.pause = false;
            message._waitCount = 0;
            interpreter.clear();
            message.standardFontFace = standardFace;
            delete message.startWait;
            delete message.newPage;
            Bitmap.prototype.drawText = drawText;
        }
    }

    async function checkLeadingStyle(message, sample, family, profile) {
        const interpreter = $gameMap._interpreter;
        const standardFace = message.standardFontFace;
        const processEscape = message.processEscapeCharacter;
        const drawText = Bitmap.prototype.drawText;
        const blankHeight = message.lineHeight();
        const expectedSize = Math.min(message.standardFontSize() + Number(Yanfly.Param.MSGFontSizeChange),
            Number(Yanfly.Param.MSGFontChangeMax));
        const expectedColor = message.textColor(1);
        const applied = [];
        let draw;
        const command = (code, parameters = []) => ({ code, indent: 0, parameters });
        message.standardFontFace = () => family;
        message.processEscapeCharacter = function(code, state) {
            const result = processEscape.call(this, code, state);
            if (state === this._textState && ["C", "{", "}"].includes(code)) applied.push(code);
            return result;
        };
        Bitmap.prototype.drawText = function(text, x, y, width, height, ...args) {
            if (this === message.contents && text === sample && y >= 0 && y < this.height) {
                draw = { y, height, fontSize: this.fontSize, color: this.textColor,
                    direction: this._context.direction };
            }
            return drawText.call(this, text, x, y, width, height, ...args);
        };
        try {
            interpreter.setup([
                command(101, ["", 0, 0, 2]),
                command(401, ["<br>\\c[1]\\{" + sample]),
                command(0)
            ], 0);
            await wait("styled shaped dialogue", () => draw && message.pause && !message._textState);
            const { bounds } = ink(message.contents);
            if (applied.join(",") !== "C,{" ||
                draw.y !== blankHeight || draw.fontSize !== expectedSize || draw.color !== expectedColor ||
                draw.direction !== profile.direction || bounds[0] <= 0 || bounds[2] >= message.contents.width - 1 ||
                bounds[1] < draw.y || bounds[3] >= draw.y + draw.height ||
                bounds[3] >= message.contents.height) {
                throw new Error("Shaped dialogue style check failed: " + JSON.stringify({ draw, bounds, blankHeight, applied }));
            }
            return { ...draw, bounds, applied };
        } finally {
            message.terminateMessage();
            message._textState = null;
            message.pause = false;
            message._waitCount = 0;
            interpreter.clear();
            message.standardFontFace = standardFace;
            delete message.processEscapeCharacter;
            Bitmap.prototype.drawText = drawText;
        }
    }

    async function checkShaking(message, sample, family, profile) {
        const interpreter = $gameMap._interpreter;
        const standardFace = message.standardFontFace;
        const drawText = Bitmap.prototype.drawText;
        const painted = new Map();
        const marker = "Next message.";
        const command = (code, parameters = []) => ({ code, indent: 0, parameters });
        const liveSprites = () => message._shakingSprites.filter(sprite => sprite.parent === message);
        message.standardFontFace = () => family;
        Bitmap.prototype.drawText = function(text, ...args) {
            if (text && liveSprites().some(sprite => sprite.bitmap === this)) {
                const draws = painted.get(this) || [];
                draws.push({ text, direction: this._context.direction });
                painted.set(this, draws);
            }
            return drawText.call(this, text, ...args);
        };
        try {
            interpreter.setup([
                command(101, ["", 0, 0, 2]),
                command(401, ["\\Shake" + sample + "\\|<br>" + sample]),
                command(230, [1]),
                command(101, ["", 0, 0, 2]),
                command(401, [marker]),
                command(0)
            ], 0);
            await wait("shaped shaking dialogue pause", () => message.pause && !message._textState && painted.size);
            const sprites = liveSprites();
            if (sprites.length !== 2 || painted.size !== 2) throw new Error("Expected one shaking sprite per shaped row");
            const rows = sprites.map(sprite => {
                const draws = painted.get(sprite.bitmap);
                const last = draws?.[draws.length - 1];
                const { bounds } = ink(sprite.bitmap);
                if (!last || last.text !== sample || last.direction !== profile.direction ||
                    !draws.some(draw => draw.text.length > 1 && draw.text.length < sample.length &&
                        sample.startsWith(draw.text)) ||
                    bounds[0] <= 0 || bounds[2] >= sprite.bitmap.width - 1 ||
                    bounds[1] < 0 || bounds[3] >= sprite.bitmap.height) {
                    throw new Error("Shaking sprite did not draw the shaped run in its row");
                }
                return { bounds, height: sprite.bitmap.height, direction: last.direction };
            });
            const positions = sprites.map(sprite => [sprite.x, sprite.y]);
            await wait("native shaking sprite motion", () => sprites.some(
                (sprite, index) => sprite.x !== positions[index][0] || sprite.y !== positions[index][1]));
            Input._currentState.ok = true;
            await wait("shake cleared on next message", () => $gameMessage.allText().includes(marker) &&
                liveSprites().length === 0 && !message.isShakingActive());
            return { rows, animated: true, cleared: true };
        } finally {
            Input._currentState.ok = false;
            message.terminateMessage();
            message._textState = null;
            message.pause = false;
            message._waitCount = 0;
            interpreter.clear();
            message.standardFontFace = standardFace;
            Bitmap.prototype.drawText = drawText;
        }
    }

    async function checkCredits(scroll, fonts) {
        let profile;
        installShapedCredits(Window_ScrollText, text => profile && text.includes(profile.sample) ? profile : null);
        const interpreter = $gameMap._interpreter;
        const drawText = Bitmap.prototype.drawText;
        const command = (code, parameters = []) => ({ code, indent: 0, parameters });
        const title = "BLOODMONEY!";
        let draws = [];
        let titleRaster;
        Bitmap.prototype.drawText = function(text, x, y, width, height, align) {
            const painted = drawText.call(this, text, x, y, width, height, align);
            if (this === scroll.contents && profile) {
                draws.push({ text, x, y, width, height, fontSize: this.fontSize, color: this.textColor,
                    direction: this._context.direction, align });
                if (text === title && profile.direction === "rtl") {
                    const context = this._context;
                    const savedDirection = context.direction;
                    const raster = context.getImageData(0, y, this.width, height);
                    const hash = image => crypto.createHash("sha256").update(Buffer.from(image.data)).digest("hex");
                    try {
                        context.clearRect(0, y, this.width, height);
                        context.direction = "rtl";
                        drawText.call(this, text, x, y, width, height, align);
                        titleRaster = { actual: hash(raster), forcedRtl: hash(context.getImageData(0, y, this.width, height)) };
                    } finally {
                        context.putImageData(raster, 0, y);
                        context.direction = savedDirection;
                    }
                }
            }
            return painted;
        };
        try {
            for (const [locale, [script, direction, sample]] of Object.entries(samples)) {
                profile = { locale, direction, sample, fontFace: fonts.get(script).family,
                    lineHeight: result.samples[locale].credits.lineHeight };
                const end = Array.from(new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(sample))
                    .slice(0, 10).map(part => part.segment).join("").trimEnd();
                draws = [];
                titleRaster = null;
                interpreter.setup([
                    command(105, [2, false]),
                    command(405, ["\\c[1]\\{\\{" + title + "\\}\\}"]),
                    command(405, [sample]),
                    command(405, [""]),
                    command(405, ["\\{\\{\\{" + end]),
                    command(0)
                ], 0);
                await wait("shaped scrolling credits", () => scroll._text?.includes(sample) && draws.length >= 4);
                const origin = scroll.origin.y;
                const { bounds } = ink(scroll.contents);
                const standard = scroll.standardFontSize();
                const step = Number(Yanfly.Param.MSGFontSizeChange);
                const max = Number(Yanfly.Param.MSGFontChangeMax);
                const sizes = [Math.min(standard + 2 * step, max), standard, standard, Math.min(standard + 3 * step, max)];
                const expected = [title, sample, "", end];
                const directions = ["ltr", direction, "ltr", direction];
                if (draws.length !== expected.length ||
                    draws.some((row, i) => row.text !== expected[i] || row.fontSize !== sizes[i] ||
                        row.direction !== directions[i] || row.align !== (direction === "rtl" ? "right" : "left")) ||
                    draws[0].color !== scroll.textColor(1) ||
                    bounds[0] <= 0 || bounds[2] >= scroll.contents.width - 1 ||
                    bounds[1] < 1 || bounds[3] >= scroll.contents.height ||
                    bounds[3] < draws[3].y) {
                    throw new Error("Shaped credits failed: " + JSON.stringify({ locale, draws, sizes, bounds }));
                }
                if (direction === "rtl" && (!titleRaster || titleRaster.actual === titleRaster.forcedRtl)) {
                    throw new Error("Credit title punctuation did not render in Latin order: " +
                        JSON.stringify({ locale, titleRaster }));
                }
                await wait("credits scroll origin advances", () => scroll.origin.y > origin);
                result.samples[locale].creditsEvent = { draws, bounds, titleRaster, scrolling: true };
                scroll.terminateMessage();
                interpreter.clear();
            }
        } finally {
            profile = null;
            scroll.terminateMessage();
            interpreter.clear();
            Bitmap.prototype.drawText = drawText;
        }
    }

    async function checkOptionsHelp(fonts) {
        let profile;
        installShapedHelp(Window_Help, text => profile && text === profile.sample ? profile : null);
        SceneManager.push(Scene_Options);
        const scene = await wait("options help window", () => SceneManager._scene instanceof Scene_Options &&
            SceneManager._sceneStarted && SceneManager._scene._helpWindow && SceneManager._scene);
        scene.onCategoryOk();
        const { _helpWindow: help, _optionsWindow: options } = scene;
        const index = options.findSymbol("masterVolume");
        const entry = options._symbolData.masterVolume;
        if (index < 0 || !entry) throw new Error("Master volume help is unavailable");
        const originalHelp = entry.HelpDesc;
        const drawText = Bitmap.prototype.drawText;
        let painted;
        Bitmap.prototype.drawText = function(text, x, y, width, height, align) {
            if (this === help.contents && text === profile?.sample) {
                painted = { text, x, y, width, height, align, direction: this._context.direction,
                    fontFace: this.fontFace };
            }
            return drawText.call(this, text, x, y, width, height, align);
        };
        try {
            for (const [locale, [script, direction, sample]] of Object.entries(samples)) {
                profile = { locale, direction, sample, fontFace: fonts.get(script).family,
                    lineHeight: result.samples[locale].help.lineHeight };
                painted = null;
                entry.HelpDesc = JSON.stringify(sample);
                options.select(index);
                options.updateHelp();
                const { bounds } = ink(help.contents);
                if (!painted || painted.fontFace !== profile.fontFace || painted.direction !== direction ||
                    painted.align !== (direction === "rtl" ? "right" : "left") || painted.y !== 0 ||
                    bounds[0] <= 0 || bounds[2] >= help.contents.width - 1 ||
                    bounds[1] < 0 || bounds[3] >= painted.height) {
                    throw new Error("Shaped options help failed: " + JSON.stringify({ locale, painted, bounds }));
                }
                result.samples[locale].optionsHelp = { ...painted, bounds };
            }
        } finally {
            profile = null;
            entry.HelpDesc = originalHelp;
            Bitmap.prototype.drawText = drawText;
        }
        checkOptionsLabels(scene, fonts);
    }

    function checkOptionsLabels(scene, fonts) {
        const { _categoryWindow: category, _optionsWindow: options } = scene;
        const cases = [
            ["category", category, category._list.findIndex(entry => entry.name.startsWith("\\i[87]")), 87],
            ["exit", category, category.findSymbol("cancel"), 16],
            ["volume", options, options.findSymbol("masterVolume"), 80]
        ];
        if (cases.some(([, , index]) => index < 0)) throw new Error("Missing settings label fixture");
        const iconWidth = Window_Base._iconWidth;
        let profile;
        let target;
        let painted;
        let icon;
        let gauge;
        const drawText = Bitmap.prototype.drawText;
        const drawIcon = Window_Base.prototype.drawIcon;
        const drawGauge = options.drawOptionsGauge;
        installShapedOptionLabels(Window_Options, category.constructor, iconWidth, text => profile?.raw === text ? profile : null);
        Bitmap.prototype.drawText = function(text, x, y, width, height, align) {
            if (target && this === target.contents && text === profile.label) {
                painted = { text, x, y, width, height, align, direction: this._context.direction,
                    fontFace: this.fontFace, fontSize: this.fontSize };
            }
            return drawText.call(this, text, x, y, width, height, align);
        };
        Window_Base.prototype.drawIcon = function(id, x, y) {
            if (this === target) icon = { id, x, y };
            return drawIcon.call(this, id, x, y);
        };
        options.drawOptionsGauge = function(index, rate, ...args) {
            gauge = { index, rate, fontSize: this.contents.fontSize, fontFace: this.contents.fontFace };
            return drawGauge.call(this, index, rate, ...args);
        };
        try {
            for (const [locale, [script, direction, sample]] of Object.entries(samples)) {
                const label = Array.from(new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(sample))
                    .slice(0, 10).map(part => part.segment).join("").trimEnd();
                const rows = {};
                for (const [name, window, index, id] of cases) {
                    const record = window._list[index];
                    const original = record.name;
                    const rect = window.itemRectForText(index);
                    const slotEnd = rect.x + rect.width - (name === "volume" ? options.statusWidth() : 0);
                    profile = { locale, direction, label, fontFace: fonts.get(script).family, raw: "\\i[" + id + "]" + label };
                    target = window;
                    painted = icon = gauge = null;
                    record.name = profile.raw;
                    try {
                        window.redrawItem(index);
                    } finally {
                        record.name = original;
                    }
                    const rtl = direction === "rtl";
                    if (!painted || painted.direction !== direction || painted.fontFace !== profile.fontFace ||
                        painted.align !== (rtl ? "right" : "left") || painted.y !== rect.y ||
                        !icon || icon.id !== id || icon.x < rect.x || icon.x + iconWidth > slotEnd ||
                        (rtl ? painted.x + painted.width > icon.x : icon.x + iconWidth > painted.x) ||
                        (name === "volume" && (!gauge || gauge.index !== index ||
                            gauge.fontSize !== options.standardFontSize() || gauge.fontFace !== options.standardFontFace()))) {
                        throw new Error("Shaped settings label failed: " + JSON.stringify({ locale, name, painted, icon, gauge, rect }));
                    }
                    rows[name] = { painted, icon, gauge };
                }
                result.samples[locale].optionsLabels = rows;
            }
        } finally {
            Bitmap.prototype.drawText = drawText;
            Window_Base.prototype.drawIcon = drawIcon;
            delete options.drawOptionsGauge;
        }
    }

    async function run() {
        // A joined word can be narrower than one of its intermediate forms.
        const advances = new Map([["x", 2], ["x a", 10], ["x ab", 6], ["a", 3], ["ab", 4]]);
        const wrapped = wrapWithWaits("x \x1b|ab", "ar", 8, text => advances.get(text));
        if (wrapped !== "x \x1b|\nab") throw new Error("A wide typewriter prefix did not wrap with its wait");
        result.widePrefixWrap = true;
        const title = await wait("title", () => SceneManager._scene instanceof Scene_Title &&
            SceneManager._sceneStarted && SceneManager._scene);
        result.renderer = Graphics.isWebGL() ? "WebGL" : "Canvas";
        result.viewport = [Graphics.width, Graphics.height];
        title.commandNewGame();
        const scene = await wait("game windows", () => SceneManager._scene instanceof Scene_Map &&
            SceneManager._sceneStarted && SceneManager._scene._messageWindow && SceneManager._scene);
        $gameMap.event(1)?.erase();
        $gameMap._interpreter.clear();
        scene._messageWindow.terminateMessage();
        const scroll = scene._scrollTextWindow;
        $gameMessage.setScroll(2, false);
        $gameMessage.add("Line one\nLine two");
        scroll.startMessage();
        const windows = { dialogue: scene._messageWindow, help: new Window_Help(2), credits: scroll };
        const fonts = new Map();
        let activeProfile;
        installShapedMessage(Window_Message, text =>
            activeProfile && text.startsWith(activeProfile.prefix) ? activeProfile : null);
        result.samples = {};
        for (const [locale, [script, direction, text]] of Object.entries(samples)) {
            if (!fonts.has(script)) {
                const face = new FontFace("Probe" + script, "url(fonts/NotoSans" + script + ".ttf)");
                await face.load();
                document.fonts.add(face);
                fonts.set(script, face);
            }
            const face = fonts.get(script);
            const records = {};
            for (const [surface, window] of Object.entries(windows)) {
                records[surface] = checkSurface(window, text, direction, face.family);
            }
            records.wrappedDialogue = checkWrappedDialogue(
                windows.dialogue, locale, text, direction, face.family, records.dialogue.lineHeight);
            if (direction === "rtl") {
                records.mixedBidi = checkMixedBidi(windows.dialogue, locale, face.family, records.dialogue.lineHeight);
            }
            result.samples[locale] = records;
        }
        scroll.terminateMessage();
        for (const [locale, [script, direction, text]] of Object.entries(samples)) {
            const records = result.samples[locale];
            activeProfile = { locale, direction, lineHeight: records.dialogue.lineHeight, prefix: text.slice(0, 2) };
            records.eventProgression = await checkProgression(windows.dialogue, text, fonts.get(script).family, activeProfile);
            const styledText = Array.from(new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(text))
                .slice(0, 12).map(part => part.segment).join("").trimEnd();
            activeProfile = { ...activeProfile, prefix: "\n\x1bc[1]\x1b{" };
            records.leadingStyle = await checkLeadingStyle(windows.dialogue, styledText, fonts.get(script).family, activeProfile);
            activeProfile = { ...activeProfile, prefix: "\x1bShake" };
            records.shaking = await checkShaking(windows.dialogue, text, fonts.get(script).family, activeProfile);
            activeProfile = null;
        }
        await checkCredits(scroll, fonts);
        await checkOptionsHelp(fonts);
        result.status = "pass";
    }
    write();
    run().catch(error => {
        result.status = "fail";
        result.error = String(error.stack || error);
    }).finally(() => {
        write();
        nw.App.quit();
    });
})();
