/* Read-only diagnostic injected into an isolated CrossOver copy. */
(() => {
    const fs = require("fs");
    const path = require("path");
    const www = path.dirname(process.mainModule.filename);
    const output = path.resolve(www, "..", "probe-result.json");
    const wrapModule = path.join(www, "cjk-lines.js");
    const wrap = fs.existsSync(wrapModule) ? require(wrapModule).wrapCjkLine : null;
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
    const result = { status: "started", engine: Utils.RPGMAKER_VERSION, nw: process.versions.nw };
    const draws = new WeakMap();
    const drawText = Bitmap.prototype.drawText;
    Bitmap.prototype.drawText = function(text, x, y, ...args) {
        if (y >= 0 && y < this.height) {
            const entries = draws.get(this) || [];
            entries.push({ text, x, y, width: this.measureTextWidth(String(text)) });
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
    function describe(bitmap, sample) {
        const runs = draws.get(bitmap) || [];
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
        result.samples = {};
        const fixtures = wrap ? Object.entries(wrapSamples) :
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
            function prepared(window, padding = 0) {
                if (!wrap) return sample;
                const measure = text => Array.from(text).reduce((width, char) =>
                    width + window.contents.measureTextWidth(char), 0);
                const lines = wrap(sample, window.contentsWidth() - padding, measure);
                if (lines.join("") !== sample) throw new Error("CJK wrap altered source graphemes");
                return lines.join("\n");
            }
            message.terminateMessage();
            $gameMessage.addText(sample);
            message.startMessage();
            if (wrap) {
                message._wordWrap = false;
                message._textState.text = prepared(message, message.newLineX());
            }
            for (let step = 0; message._textState; step++) {
                if (step >= 2048) throw new Error("Dialogue stalled: " + id);
                message.pause = false;
                message._waitCount = 0;
                message._showFast = true;
                message.updateMessage();
            }
            const dialogue = describe(message.contents, sample);
            draws.delete(help.contents);
            help.setText(prepared(help, help.textPadding()));
            const optionsHelp = describe(help.contents, sample);
            message.terminateMessage();
            $gameMessage.setScroll(2, false);
            $gameMessage.add(prepared(scroll, scroll.textPadding()));
            scroll.startMessage();
            const credits = describe(scroll.contents, sample);
            scroll.terminateMessage();
            if (!dialogue.chunks || !optionsHelp.chunks || !credits.chunks) throw new Error("Missing draw calls: " + id);
            if (wrap) {
                for (const surface of [dialogue, optionsHelp, credits]) {
                    if (!surface.logicalOrder || surface.rightEdge > surface.bitmapWidth + 1) {
                        throw new Error("CJK layout failed: " + id + " " + JSON.stringify(surface));
                    }
                }
                for (const face of document.fonts) {
                    if (face.family === "ProbeCJK") document.fonts.delete(face);
                }
            }
            result.samples[id] = { dialogue, optionsHelp, credits };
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
