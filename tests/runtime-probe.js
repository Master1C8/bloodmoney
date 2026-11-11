/* Load after main.js in an isolated QA copy of the game. Never ship this script. */
(() => {
    console.info("[BLOODMONEY QA] Probe script loaded");
    const fs = require("fs");
    const path = require("path");
    const output = path.resolve(path.dirname(process.mainModule.filename), "..", "probe-result.json");
    const result = { engine: Utils.RPGMAKER_VERSION, nw: process.versions.nw };
    fs.writeFileSync(output, JSON.stringify({ status: "started" }) + "\n");
    const draws = new WeakMap();
    const original = Bitmap.prototype.drawText;
    Bitmap.prototype.drawText = function (text, x, y, maxWidth, ...rest) {
        const entries = draws.get(this) || [];
        if (entries.length < 4096) {
            entries.push({ text, x, y, maxWidth, width: this.measureTextWidth(String(text)) });
            draws.set(this, entries);
        }
        return original.call(this, text, x, y, maxWidth, ...rest);
    };

    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    async function wait(label, predicate, timeout = 45000) {
        const deadline = Date.now() + timeout;
        while (Date.now() < deadline) {
            const value = predicate();
            if (value) return value;
            await pause(100);
        }
        const scene = SceneManager._scene;
        throw new Error("Timed out: " + label + " (scene: " + (scene && scene.constructor.name) + ")");
    }
    function seen(bitmap, text) {
        const output = visibleDraws(bitmap).map((entry) => entry.text).join("");
        // YEP measures words by drawing below the bitmap and drops wrap spaces.
        const compact = (value) => value.replace(/\s+/g, "");
        return compact(output).includes(compact(text));
    }
    function visibleDraws(bitmap) {
        return (draws.get(bitmap) || []).filter((row) => row.y >= 0 && row.y < bitmap.height);
    }

    async function run() {
        const title = await wait("title", () => SceneManager._scene instanceof Scene_Title &&
            SceneManager._sceneStarted && SceneManager._scene, 120000);
        console.info("[BLOODMONEY QA] Title scene ready");
        result.renderer = Graphics.isWebGL() ? "WebGL" : "Canvas";
        result.viewport = [Graphics.width, Graphics.height];
        const faces = await document.fonts.load("28px GameFont", "ЁёЙй");
        result.fontFaces = faces.map((face) => ({ family: face.family, range: face.unicodeRange, status: face.status }));
        if (!faces.some((face) => face.status === "loaded" && face.unicodeRange.toUpperCase() === "U+400-45F")) {
            throw new Error("The bundled Cyrillic font face was not loaded");
        }

        title.commandOptions();
        const settings = await wait("options", () => {
            const scene = SceneManager._scene;
            return scene instanceof Scene_Options && SceneManager._sceneStarted && scene;
        });
        const all = settings.children.flatMap((node) => [node, ...(node.children || [])]);
        const menu = all.find((w) => w instanceof Window_Options &&
            w._list.some((row) => row.symbol === "masterVolume"));
        if (!menu || !seen(menu.contents, "Общая громкость")) {
            throw new Error("Master volume label did not reach the options bitmap");
        }
        result.options = menu._list.map(({ name, symbol }) => ({ name, symbol }));
        settings.onCategoryOk();
        const help = await wait("localized options help", () =>
            settings._helpWindow && seen(settings._helpWindow.contents, "Регулирует общую громкость игры."));
        result.optionsHelp = help;

        SceneManager.pop();
        const titleAgain = await wait("return to title", () => SceneManager._scene instanceof Scene_Title &&
            SceneManager._sceneStarted && SceneManager._scene);
        titleAgain.commandNewGame();
        const message = await wait("intro Cyrillic drawing", () => {
            const w = SceneManager._scene && SceneManager._scene._messageWindow;
            if (w && w._textState) w._showFast = true;
            if (!w || !w.contents) return false;
            result.introProgress = {
                map: $gameMap.mapId(),
                active: $gameMessage.isBusy(),
                text: $gameMessage.allText(),
                rendered: visibleDraws(w.contents).map((row) => row.text).join("").slice(-200)
            };
            return seen(w.contents, "Сумма — 25 000 долларов") && w;
        });
        const initialDraws = visibleDraws(message.contents);
        result.dialogue = {
            map: $gameMap.mapId(),
            bitmapWidth: message.contents.width,
            rightmostInkBox: Math.max(...initialDraws.map((row) => row.x + row.width)),
            font: message.contents.fontFace
        };
        delete result.introProgress;
        if (result.dialogue.rightmostInkBox > result.dialogue.bitmapWidth) {
            throw new Error("Intro text exceeds the message bitmap width");
        }
        await wait("first message ready to advance", () => message.pause);
        Input._currentState.ok = true;
        try {
            await wait("next original dialogue line", () => $gameMessage.allText().includes("Your heart sinks."));
        } finally {
            Input._currentState.ok = false;
        }
        result.dialogue.advanced = true;
        fs.writeFileSync(output, JSON.stringify({ ...result, status: "credits-pending" }, null, 2) + "\n");

        // Exercise the real credit commands in the live map renderer, independently
        // of the rest of the ending and its scene transfer.
        const file = path.join(path.dirname(process.mainModule.filename), "data", "Map006.json");
        const creditMap = JSON.parse(fs.readFileSync(file, "utf8"));
        const list = creditMap.events[1].pages[0].list;
        const start = list.findIndex((command) => command.code === 105);
        let end = start + 1;
        while (end < list.length && list[end].code === 405) end++;
        if (start < 0 || end <= start + 1) throw new Error("Missing scrolling credit commands");
        $gameMessage.clear();
        $gameMap.event(1).erase();
        $gameMap._interpreter.setup(list.slice(start, end), 0);
        const credits = await wait("Russian credits drawing", () => {
            const w = SceneManager._scene && SceneManager._scene._scrollTextWindow;
            if (!w || !w.contents) return false;
            result.creditsProgress = {
                scrollMode: $gameMessage.scrollMode(),
                textInWindow: Boolean(w._text),
                rendered: visibleDraws(w.contents).map((row) => row.text).join("").slice(0, 170)
            };
            return seen(w.contents, "— ПРОВЕРКА ТИТРОВ —") && w;
        });
        const position = credits.origin.y;
        await wait("credits scroll", () => credits.origin.y > position);
        delete result.creditsProgress;
        result.credits = { sourceMap: 6, rendererMap: $gameMap.mapId(), scrolling: true };
        result.status = "pass";
    }
    run().catch((err) => {
        result.status = "fail";
        result.error = String(err.stack || err);
    }).finally(() => {
        fs.writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
        nw.App.quit();
    });
})();
