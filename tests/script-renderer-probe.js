/* Read-only diagnostic injected into an isolated CrossOver copy. */
(() => {
    const fs = require("fs");
    const path = require("path");
    const www = path.dirname(process.mainModule.filename);
    const output = path.resolve(www, "..", "probe-result.json");
    const cjkModule = path.join(www, "cjk-message.js");
    const packagedCjk = fs.existsSync(path.join(www, "js", "plugins", "BLOODMONEYCjk.js"));
    const cjkMode = packagedCjk || fs.existsSync(cjkModule);
    const samples = {
        latin: "«AV» Příliš žluťoučký; İ ı Ş ğ. 25 000 $",
        greek: "«Άλφα» ΐ ΰ • 25 000 $",
        cyrillic: "«Їжак» Ђ Ћ Љ Њ Ґ. 25 000 $",
        vietnamese: "Tiếng Việt: Nguyễn, Ắ Ệ Ở Ự. 25 000 $",
        chineseSimplified: "「试验」金额 25 000 元，继续。",
        chineseTraditional: "「試驗」金額 25 000 元，繼續。",
        japanese: "「確認」日本語、かな・カナ。25 000 円",
        korean: "「시험」한글 표기. 25 000 원",
        latinWrap: "Short words can break at spaces inside the narrow message window, then the same sentence can carry on below.",
        chineseWrap: "这段文字没有空格，专门用来检查狭窄的对话框能否在正确的位置换行，并让末尾的标点仍然清楚可见。",
        japaneseWrap: "この文章には空白がありません。狭いメッセージ欄で文字が途中で切れず、句読点も自然な位置に収まるかを確認します。",
        thai: "ทดสอบ น้ำ เก้า กุ้ง 25 000 ฿",
        devanagari: "प्रयोग: हिन्दी, क्ष त्र कि कृ 25 000 ₹",
        arabic: "اختبار: مرحبًا، 25 000 $ (ABC)",
        persian: "آزمایش: می‌روم، ۲۵٬۰۰۰ $ (ABC)",
        hebrew: "בדיקה: שָׁלוֹם, 25 000 $ (ABC)"
    };
    const wrapSamples = {
        ja: ["JP", samples.japaneseWrap + "（Harvey 25 000）"],
        ko: ["KR", "이 문장은 좁은 창에서 문장 부호와 숫자를 포함한 문장이 제대로 줄 바꿈되는지 확인하기 위한 시험입니다.（Harvey 25 000）"],
        zh: ["SC", samples.chineseWrap + "（Harvey 25 000）"],
        "zh-TW": ["TC", "這段文字沒有空格，專門用來檢查狹窄的對話框能否在正確的位置換行，並讓末尾的標點仍然清楚可見。（Harvey 25 000）"]
    };
    const controlledSamples = {
        ja: "「確認」色と文字の大きさを変えて、狭い欄で改行を確かめます。（Harvey 25 000）",
        ko: "「시험」글자 색과 크기를 바꾸고 좁은 창에서 줄 바꿈을 확인합니다.（Harvey 25 000）",
        zh: "「检查」颜色和字号会变，窄对话框仍须自然换行。（Harvey 25 000）",
        "zh-TW": "「檢查」顏色和字級會變，窄對話框仍須自然換行。（Harvey 25 000）"
    };
    const result = { status: "started", engine: Utils.RPGMAKER_VERSION, nw: process.versions.nw };
    const draws = new WeakMap();
    const drawText = Bitmap.prototype.drawText;
    Bitmap.prototype.drawText = function(text, x, y, ...args) {
        if (y >= 0 && y < this.height) {
            const entries = draws.get(this) || [];
            entries.push({ text, x, y, width: this.measureTextWidth(String(text)),
                size: this.fontSize, color: this.textColor });
            draws.set(this, entries);
        }
        return drawText.call(this, text, x, y, ...args);
    };

    const write = () => fs.writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
    async function wait(label, predicate, timeout = 120000) {
        const end = Date.now() + timeout;
        while (Date.now() < end) {
            const value = predicate();
            if (value) return value;
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        throw new Error("Timed out: " + label);
    }
    function describe(bitmap, sample, runs = draws.get(bitmap) || []) {
        const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
        const graphemes = Array.from(segmenter.segment(sample), item => item.segment);
        return {
            chunks: runs.length,
            graphemes: graphemes.length,
            multiCodepointGraphemes: graphemes.filter(g => Array.from(g).length > 1),
            logicalOrder: runs.map(run => run.text).join("").replace(/\s/g, "") === sample.replace(/\s/g, ""),
            xAscending: runs.every((run, i) => !i || run.y !== runs[i - 1].y || run.x >= runs[i - 1].x),
            rightEdge: Math.max(0, ...runs.map(run => run.x + run.width)),
            bitmapWidth: bitmap.width,
            lines: new Set(runs.map(run => run.y)).size
        };
    }
    function finishMessage(message, id) {
        const pages = [message.contents];
        let pausedBetweenPages = false;
        for (let step = 0; message._textState; step++) {
            if (step >= 2048) throw new Error("Dialogue stalled: " + id);
            message.pause = false;
            message._waitCount = 0;
            message._showFast = true;
            message.updateMessage();
            if (message.pause && message._textState) pausedBetweenPages = true;
            if (message.contents !== pages[pages.length - 1]) pages.push(message.contents);
        }
        return { pages, pausedBetweenPages };
    }
    function checkControlledDialogue(message, id, sample) {
        const prefix = sample.slice(0, 8);
        const text = "\\C[1]\\{" + prefix + "\\}\\.\\I[80]" + sample.slice(8) + "\\|";
        message.terminateMessage();
        $gameMessage.addText(text);
        const original = message.convertEscapeCharacters($gameMessage.allText());
        message.startMessage();
        const state = message._textState;
        const size = message.contents.fontSize;
        if (state.text.replace(/\n/g, "") !== original.replace(/\n/g, "")) {
            throw new Error("CJK wrap altered escaped text: " + id);
        }
        const bitmap = message.contents;
        const waits = [];
        const icons = [];
        const colorControls = [];
        const drawIcon = message.drawIcon;
        const startWait = message.startWait;
        const processEscape = message.processEscapeCharacter;
        message.drawIcon = function(index, ...args) {
            icons.push(index);
            return drawIcon.call(this, index, ...args);
        };
        message.startWait = function(duration) {
            waits.push(duration);
            return startWait.call(this, duration);
        };
        message.processEscapeCharacter = function(code, escapeState) {
            if (code === "C") colorControls.push(escapeState.text.slice(escapeState.index).match(/^\[\d+\]/)?.[0]);
            return processEscape.call(this, code, escapeState);
        };
        try {
            finishMessage(message, id + " with controls");
        } finally {
            delete message.drawIcon;
            delete message.startWait;
            delete message.processEscapeCharacter;
        }
        const layout = describe(bitmap, sample);
        const runs = draws.get(bitmap) || [];
        const sizes = [...new Set(runs.map(run => run.size))];
        const color = message.textColor(1);
        if (message.contents !== bitmap || !layout.logicalOrder || !layout.xAscending || layout.lines < 2 ||
            layout.rightEdge > layout.bitmapWidth + 1 || !sizes.includes(size) ||
            !sizes.some(value => value > size) || runs.some(run => run.color !== color) ||
            colorControls.length !== 1 || colorControls[0] !== "[1]" ||
            icons.length !== 1 || icons[0] !== 80 || !waits.includes(15) || !waits.includes(60)) {
            throw new Error("CJK control layout failed: " +
                JSON.stringify({ id, layout, sizes, color, colorControls, icons, waits }));
        }
        return { ...layout, sizes, color, colorControls, icons, waits };
    }
    function checkPaginatedDialogue(message, id, sample) {
        const raw = sample + "<br>" + sample + "<br>" + sample;
        message.terminateMessage();
        $gameMessage.addText(raw);
        message.startMessage();
        const { pages, pausedBetweenPages } = finishMessage(message, id + " across pages");
        const runs = pages.flatMap(bitmap => draws.get(bitmap) || []);
        const visible = runs.map(run => run.text).join("").replace(/\s/g, "");
        const rightEdges = pages.map(bitmap =>
            Math.max(0, ...(draws.get(bitmap) || []).map(run => run.x + run.width)));
        if (visible !== sample.repeat(3).replace(/\s/g, "") || !pausedBetweenPages ||
            pages.length < 2 || rightEdges.some((edge, i) => edge > pages[i].width + 1)) {
            throw new Error("CJK pagination failed: " + JSON.stringify({ id, visible, rightEdges, pausedBetweenPages }));
        }
        return { pages: pages.length, pausedBetweenPages, rightEdges };
    }
    function checkShakingDialogue(message, id, sample) {
        message.terminateMessage();
        $gameMessage.addText("\\Shake" + sample + "\\|");
        message.startMessage();
        const bitmap = message.contents;
        const runs = [];
        const create = message.createShakingCharacter;
        message.createShakingCharacter = function(state, char, width, ...rest) {
            const result = create.call(this, state, char, width, ...rest);
            const sprite = this._shakingSprites[this._shakingSprites.length - 1];
            const draw = draws.get(sprite.bitmap)?.[0];
            if (draw?.text === char) {
                runs.push({
                    text: char,
                    x: sprite._xBase - this.standardPadding(),
                    y: sprite._yBase - this.standardPadding(),
                    width: draw.width
                });
            }
            return result;
        };
        let pages;
        try {
            ({ pages } = finishMessage(message, id + " with shaking text"));
        } finally {
            delete message.createShakingCharacter;
        }
        const layout = describe(bitmap, sample, runs);
        if (pages.length !== 1 || !layout.logicalOrder || !layout.xAscending || layout.lines < 2 ||
            layout.rightEdge > bitmap.width + 1 || runs.some(run => run.y < 0 || run.y >= bitmap.height)) {
            throw new Error("CJK shaking text failed: " + JSON.stringify({ id, layout, pages: pages.length }));
        }
        return layout;
    }
    function checkStyledCredits(scroll, id, sample) {
        const raw = "\\C[1]\\{" + sample.slice(0, 8) + "\\}" + sample.slice(8) + "\n\n" + sample;
        $gameMessage.setScroll(2, false);
        $gameMessage.add(raw);
        scroll.startMessage();
        try {
            const bitmap = scroll.contents;
            const layout = describe(bitmap, sample.repeat(2));
            const runs = draws.get(bitmap) || [];
            const sizes = [...new Set(runs.map(run => run.size))];
            const rows = [...new Set(runs.map(run => run.y))];
            const blankLine = rows.some((y, index) => index > 0 && y - rows[index - 1] >= 2 * scroll.lineHeight());
            const y = scroll.origin.y;
            scroll.updateMessage();
            const scrolling = scroll.origin.y > y;
            if (!layout.logicalOrder || !layout.xAscending || layout.rightEdge > bitmap.width + 1 ||
                sizes.length < 2 || !blankLine || !scrolling) {
                throw new Error("CJK styled credits failed: " + JSON.stringify({ id, layout, sizes, rows, scrolling }));
            }
            return { ...layout, sizes, blankLine, scrolling };
        } finally {
            scroll.terminateMessage();
        }
    }
    async function run() {
        const title = await wait("title", () => SceneManager._scene instanceof Scene_Title && SceneManager._sceneStarted && SceneManager._scene);
        result.viewport = [Graphics.width, Graphics.height];
        result.renderer = Graphics.isWebGL() ? "WebGL" : "Canvas";
        title.commandNewGame();
        const scene = await wait("map message windows", () => SceneManager._scene instanceof Scene_Map &&
            SceneManager._sceneStarted && SceneManager._scene._messageWindow && SceneManager._scene);
        $gameMap.event(1)?.erase();
        $gameMap._interpreter.clear();
        const message = scene._messageWindow;
        const help = new Window_Help(2);
        const scroll = scene._scrollTextWindow;
        $gameSystem._messageWidth = 612;
        if (packagedCjk) {
            if (!PluginManager._scripts.includes("BLOODMONEYCjk")) {
                throw new Error("CJK renderer is missing from the game plugin list");
            }
            result.cjkInstallation = "game-plugin";
            const face = Array.from(document.styleSheets)
                .find(sheet => sheet.href?.endsWith("/gamefont.css"));
            const declaration = Array.from(face.cssRules)
                .find(rule => rule.type === CSSRule.FONT_FACE_RULE &&
                    rule.style.getPropertyValue("font-family") === "GameFont");
            const source = declaration.style.getPropertyValue("src");
            const loaded = await document.fonts.load("28px GameFont", samples.japanese);
            if (!/NotoSans(?:JP|KR|SC|TC)-Regular\.otf/.test(source) ||
                loaded.length !== 1 || loaded[0].status !== "loaded") {
                throw new Error("The packaged GameFont declaration did not load the CJK face");
            }
            result.packagedGameFont = source;
        } else if (cjkMode) {
            const { installCjkMessageWrapping, installCjkStaticWrapping } = require(cjkModule);
            installCjkMessageWrapping(Window_Message, Window_Base, Yanfly.Param);
            installCjkStaticWrapping(Window_Help, Window_Base, Yanfly.Param);
            installCjkStaticWrapping(Window_ScrollText, Window_Base, Yanfly.Param);
            result.cjkInstallation = "probe";
        }
        result.samples = {};
        const fixtures = cjkMode ? Object.entries(wrapSamples) :
            Object.entries(samples).map(([id, sample]) => [id, [null, sample]]);
        for (const [id, [fontCode, sample]] of fixtures) {
            if (fontCode) {
                const face = new FontFace("ProbeCJK", "url(fonts/NotoSans" + fontCode + "-Regular.otf)");
                await face.load();
                document.fonts.add(face);
                for (const window of [message, help, scroll]) {
                    window.standardFontFace = () => face.family;
                    window.resetFontSettings();
                }
            }
            message.terminateMessage();
            $gameMessage.addText(sample);
            message.startMessage();
            finishMessage(message, id);
            const dialogue = describe(message.contents, sample);
            draws.delete(help.contents);
            help.setText(sample);
            const optionsHelp = describe(help.contents, sample);
            message.terminateMessage();
            $gameMessage.setScroll(2, false);
            $gameMessage.add(sample);
            scroll.startMessage();
            const credits = describe(scroll.contents, sample);
            scroll.terminateMessage();
            if (!dialogue.chunks || !optionsHelp.chunks || !credits.chunks) throw new Error("Missing draw calls: " + id);
            if (cjkMode) {
                for (const surface of [dialogue, optionsHelp, credits]) {
                    if (!surface.logicalOrder || surface.rightEdge > surface.bitmapWidth + 1) {
                        throw new Error("CJK layout failed: " + id + " " + JSON.stringify(surface));
                    }
                }
                result.samples[id] = { dialogue, optionsHelp, credits,
                    controlledDialogue: checkControlledDialogue(message, id, controlledSamples[id]),
                    paginatedDialogue: checkPaginatedDialogue(message, id, controlledSamples[id]),
                    shakingDialogue: checkShakingDialogue(message, id, controlledSamples[id]) };
                message.terminateMessage();
                result.samples[id].styledCredits = checkStyledCredits(scroll, id, sample);
                for (const face of document.fonts) {
                    if (face.family === "ProbeCJK") document.fonts.delete(face);
                }
            } else {
                result.samples[id] = { dialogue, optionsHelp, credits };
            }
        }
        message.pause = false;
        message._waitCount = 0;
        result.status = "pass";
    }
    write();
    run().catch(err => {
        result.status = "fail";
        result.error = String(err.stack || err);
    }).finally(() => {
        write();
        nw.App.quit();
    });
})();
