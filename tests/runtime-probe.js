/* Load after main.js in an isolated QA copy of the game. Never ship this script. */
(() => {
    console.info("[BLOODMONEY QA] Probe script loaded");
    const fs = require("fs");
    const path = require("path");
    const crypto = require("crypto");
    const www = path.dirname(process.mainModule.filename);
    const output = path.resolve(www, "..", "probe-result.json");
    const packBytes = fs.readFileSync(path.join(www, "probe-pack.json"));
    const pack = JSON.parse(packBytes.toString("utf8"));
    const result = {
        locale: pack.locale,
        packSha256: crypto.createHash("sha256").update(packBytes).digest("hex"),
        engine: Utils.RPGMAKER_VERSION,
        nw: process.versions.nw
    };
    const textAt = id => pack.entries[id]?.target ?? pack.keep[id].source;
    const withoutControls = value => value.replace(/<br>|\\(?:[a-z]+\[\d+\]|[{}])/gi, "");
    const amountText = withoutControls(textAt("Map002/1/1/9"));
    const nextLine = withoutControls(textAt("Map002/1/1/12"));
    const cjk = pack.fontProfile === "noto-cjk";
    const shaped = pack.fontProfile === "noto-shaped";
    const scriptName = { ar: "Arabic", fa: "Arabic", he: "Hebrew", hi: "Devanagari", th: "Thai" }[pack.locale];
    const script = shaped ? new RegExp("\\p{Script=" + scriptName + "}", "u") : null;
    const expectedDirection = ["ar", "fa", "he"].includes(pack.locale) ? "rtl" : "ltr";
    // A fourth rendered line can cross the bottom edge of the booth artwork.
    const greekBoothBubbles = new Set([
        "1/1/1/7", "1/1/1/11", "1/1/3/37", "1/1/3/41",
        "1/1/5/34", "1/1/5/64", "1/1/5/95", "1/1/9/5", "1/1/9/12",
        "1/1/11/46", "1/1/11/80", "1/1/11/144", "1/1/12/13", "1/1/14/153",
    ]);
    const joinedCourtText = ["Map004/1/1/43", "Map004/1/1/44"].map(textAt);
    const courtBoundary = cjk
        ? joinedCourtText[0].slice(-8) + joinedCourtText[1].slice(0, 8)
        : joinedCourtText[0].trimEnd().split(/\s+/).pop() + " " + joinedCourtText[1].trimStart().split(/\s+/)[0];
    fs.writeFileSync(output, JSON.stringify({ status: "started" }) + "\n");
    const draws = new WeakMap();
    const shakingDraws = new WeakMap();
    const shakingSprites = new WeakMap();
    let drawOrder = 0;
    const original = Bitmap.prototype.drawText;
    Bitmap.prototype.drawText = function (text, x, y, maxWidth, lineHeight, align) {
        const entries = draws.get(this) || [];
        if (entries.length < 4096) {
            entries.push({ text, x, y, maxWidth, width: this.measureTextWidth(String(text)),
                align, direction: this._context.direction, order: drawOrder++ });
            draws.set(this, entries);
        }
        return original.call(this, text, x, y, maxWidth, lineHeight, align);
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
        const visible = (draws.get(bitmap) || []).filter((row) => row.y >= 0 && row.y < bitmap.height);
        if (!shaped) return visible;
        // Shaped dialogue repaints each growing prefix at the same row origin.
        const rows = new Map(visible.map(row => [row.x + "/" + row.y, row]));
        return Array.from(rows.values());
    }
    const rightEdge = row => row.x + (row.align === "right" ? row.maxWidth : row.width);
    const wrongDirection = row => script?.test(row.text) &&
        (row.direction !== expectedDirection || row.align !== (expectedDirection === "rtl" ? "right" : "left"));
    function checkShapedSurface(window, id) {
        const bitmap = window.contents;
        const text = withoutControls(textAt(id));
        const rows = visibleDraws(bitmap).filter(row => script.test(row.text));
        if (!seen(bitmap, text) || !rows.length || rows.some(row => wrongDirection(row) ||
            row.width > row.maxWidth + 1 || rightEdge(row) > bitmap.width + 1)) {
            throw new Error("Shaped settings text did not fit or draw in the expected direction: " + id);
        }
    }

    function readMap(number) {
        const file = path.join(path.dirname(process.mainModule.filename), "data", "Map00" + number + ".json");
        return JSON.parse(fs.readFileSync(file, "utf8"));
    }

    function checkDialogueLayout(message) {
        const layout = { groups: 0, rows: 0, shakingGroups: 0, additionalPages: [], overflow: [], directionErrors: [] };
        if (pack.locale === "el") layout.boothBubbleRows = {};
        const savedWidth = $gameSystem._messageWidth;
        try {
            for (let map = 1; map <= 6; map++) {
                for (const event of readMap(map).events.filter(Boolean)) {
                    for (const [pageIndex, page] of event.pages.entries()) {
                        let width = Yanfly.Param.MSGDefaultWidth;
                        for (const [index, command] of page.list.entries()) {
                            if (command.code === 356 && command.parameters[0].startsWith("MessageWidth ")) {
                                width = command.parameters[0].split(" ")[1];
                            }
                            if (command.code !== 101) continue;
                            const lines = [];
                            for (let next = index + 1; page.list[next]?.code === 401; next++) {
                                lines.push(page.list[next].parameters[0]);
                            }
                            if (!lines.length) continue;
                            const id = [map, event.id, pageIndex + 1, index].join("/");
                            message.terminateMessage();
                            $gameSystem._messageWidth = width;
                            const [face, faceIndex, background, position] = command.parameters;
                            $gameMessage.setFaceImage(face, faceIndex);
                            $gameMessage.setBackground(background);
                            $gameMessage.setPositionType(position);
                            lines.forEach((line) => $gameMessage.addText(line));
                            try {
                                message.startMessage();
                            } catch (error) {
                                throw new Error("Message " + id + ": " + error.message, { cause: error });
                            }
                            if (map === 4 && lines.length === 2) {
                                // The punctuation plugin inserts invisible waits after commas.
                                const rendered = message._textState.text.replace(/\x1b\./g, "");
                                if (!((cjk || shaped) ? rendered.replace(/\n/g, "") : rendered).includes(courtBoundary)) {
                                    throw new Error("The courtroom fragments did not join as authored");
                                }
                            }
                            let bitmap = message.contents;
                            let pages = 1;
                            let paintedShakingText = false;
                            function inspect() {
                                const shaking = [...(shakingDraws.get(bitmap) || [])];
                                for (const { sprite, x, y } of shakingSprites.get(bitmap) || []) {
                                    shaking.push(...visibleDraws(sprite.bitmap).filter(row => row.text).map(row =>
                                        ({ ...row, x: x + row.x, y: y + row.y })));
                                }
                                paintedShakingText ||= shaking.some(row => row.y >= 0 && row.y < bitmap.height);
                                const drawn = [...(draws.get(bitmap) || []), ...shaking];
                                if (drawn.some((row) => row.y < bitmap.height &&
                                    (rightEdge(row) > bitmap.width + 1 || (row.align === "right" && row.width > row.maxWidth + 1)))) {
                                    layout.overflow.push(id);
                                }
                                const visible = drawn.filter(row => row.y >= 0 && row.y < bitmap.height)
                                    .sort((a, b) => a.order - b.order);
                                if (layout.boothBubbleRows && greekBoothBubbles.has(id)) {
                                    const lineCount = new Set(visible.filter(row => row.text.trim()).map(row => row.y)).size;
                                    layout.boothBubbleRows[id] = (layout.boothBubbleRows[id] || 0) + lineCount;
                                }
                                if (visible.some((row, i) => wrongDirection(row) || (i > 0 &&
                                    (row.y < visible[i - 1].y || (row.y === visible[i - 1].y && row.x < visible[i - 1].x))))) {
                                    layout.directionErrors.push(id);
                                }
                            }
                            for (let steps = 0; message._textState; steps++) {
                                if (steps > 2048) throw new Error("Message made no progress: " + id);
                                message.pause = false;
                                message._waitCount = 0;
                                message._showFast = true;
                                message.updateMessage();
                                if (bitmap !== message.contents) {
                                    inspect();
                                    bitmap = message.contents;
                                    pages++;
                                }
                            }
                            inspect();
                            if (paintedShakingText) layout.shakingGroups++;
                            if (lines.some(line => /\\Shake/i.test(line)) && !paintedShakingText) {
                                throw new Error("Shaking text did not reach the message window: " + id);
                            }
                            if (pages > 1) layout.additionalPages.push(id);
                            layout.groups++;
                            layout.rows += lines.length;
                        }
                    }
                }
            }
        } finally {
            message.terminateMessage();
            message.pause = false;
            message._waitCount = 0;
            $gameSystem._messageWidth = savedWidth;
        }
        return layout;
    }

    async function run() {
        const title = await wait("title", () => SceneManager._scene instanceof Scene_Title &&
            SceneManager._sceneStarted && SceneManager._scene, 120000);
        console.info("[BLOODMONEY QA] Title scene ready");
        if (cjk) {
            if (!PluginManager._scripts.includes("BLOODMONEYCjk")) throw new Error("CJK plugin not loaded");
            result.cjkPlugin = "BLOODMONEYCjk";
        }
        if (shaped) {
            if (!PluginManager._scripts.includes("BLOODMONEYShaped")) throw new Error("Shaped plugin not loaded");
            result.shapedPlugin = "BLOODMONEYShaped";
        }
        // PluginManager installs the shaking hook asynchronously before the title.
        const originalShake = Window_Message.prototype.createShakingCharacter;
        Window_Message.prototype.createShakingCharacter = function (state, char, width, ...rest) {
            const result = originalShake.call(this, state, char, width, ...rest);
            const sprite = this._shakingSprites[this._shakingSprites.length - 1];
            const painted = draws.get(sprite.bitmap)?.[0];
            if (shaped && !char) {
                const entries = shakingSprites.get(this.contents) || [];
                entries.push({ sprite, x: sprite._xBase - this.standardPadding(), y: sprite._yBase - this.standardPadding() });
                shakingSprites.set(this.contents, entries);
            } else if (painted?.text === char) {
                const entries = shakingDraws.get(this.contents) || [];
                entries.push({
                    x: sprite._xBase - this.standardPadding(),
                    y: sprite._yBase - this.standardPadding(),
                    width: painted.width,
                    order: painted.order
                });
                shakingDraws.set(this.contents, entries);
            }
            return result;
        };
        result.renderer = Graphics.isWebGL() ? "WebGL" : "Canvas";
        result.viewport = [Graphics.width, Graphics.height];
        const corpus = [...Object.values(pack.entries).map(entry => entry.target),
            ...Object.values(pack.keep || {}).map(entry => entry.source)];
        const glyphs = [...new Set(corpus.flatMap(text => Array.from(withoutControls(text))))].join("");
        const faces = await document.fonts.load("28px GameFont", glyphs);
        if (shaped) {
            const loaded = await document.fonts.load("28px BLOODMONEYShapedFont", glyphs);
            if (loaded.length !== 1) throw new Error("Shaped-script font not loaded");
            faces.push(...loaded);
        }
        result.fontFaces = faces.map((face) => ({ family: face.family, range: face.unicodeRange, status: face.status }));
        if (!faces.length || faces.some(face => face.status !== "loaded")) {
            throw new Error("A GameFont face for the localized text was not loaded");
        }

        title.commandOptions();
        const settings = await wait("options", () => {
            const scene = SceneManager._scene;
            return scene instanceof Scene_Options && SceneManager._sceneStarted && scene;
        });
        const all = settings.children.flatMap((node) => [node, ...(node.children || [])]);
        const menu = all.find((w) => w instanceof Window_Options &&
            w._list.some((row) => row.symbol === "masterVolume"));
        if (!menu || !seen(menu.contents, withoutControls(textAt("options/masterVolume/Name")))) {
            throw new Error("Master volume label did not reach the options bitmap");
        }
        result.options = menu._list.map(({ name, symbol }) => ({ name, symbol }));
        const helpWindow = settings._helpWindow;
        if (shaped) {
            const categories = settings._categoryWindow;
            checkShapedSurface(categories, "options/category/0/Name");
            checkShapedSurface(categories, "options/exit/Name");
            const general = categories.index();
            draws.delete(helpWindow.contents);
            categories.select(categories.findSymbol("cancel"));
            checkShapedSurface(helpWindow, "options/exit/HelpDesc");
            categories.select(general);
        }
        settings.onCategoryOk();
        const help = await wait("localized options help", () =>
            helpWindow && seen(helpWindow.contents, textAt("options/masterVolume/HelpDesc")));
        result.optionsHelp = help;
        if (shaped) {
            const checked = ["options/category/0/Name", "options/exit/Name", "options/exit/HelpDesc"];
            for (const symbol of ["masterVolume", "bgmVolume", "seVolume"]) {
                const label = "options/" + symbol + "/Name";
                const description = "options/" + symbol + "/HelpDesc";
                checkShapedSurface(menu, label);
                if (menu.index() !== menu.findSymbol(symbol)) {
                    draws.delete(helpWindow.contents);
                    menu.select(menu.findSymbol(symbol));
                }
                checkShapedSurface(helpWindow, description);
                checked.push(label, description);
            }
            result.shapedSettings = checked;
        }

        SceneManager.pop();
        const titleAgain = await wait("return to title", () => SceneManager._scene instanceof Scene_Title &&
            SceneManager._sceneStarted && SceneManager._scene);
        titleAgain.commandNewGame();
        const message = await wait("localized introduction drawing", () => {
            const w = SceneManager._scene && SceneManager._scene._messageWindow;
            if (w && w._textState) w._showFast = true;
            if (!w || !w.contents) return false;
            result.introProgress = {
                map: $gameMap.mapId(),
                active: $gameMessage.isBusy(),
                text: $gameMessage.allText(),
                rendered: visibleDraws(w.contents).map((row) => row.text).join("").slice(-200)
            };
            return seen(w.contents, amountText) && w;
        });
        const initialDraws = visibleDraws(message.contents);
        result.dialogue = {
            map: $gameMap.mapId(),
            bitmapWidth: message.contents.width,
            rightmostInkBox: Math.max(...initialDraws.map(rightEdge)),
            font: message.contents.fontFace
        };
        delete result.introProgress;
        if (result.dialogue.rightmostInkBox > result.dialogue.bitmapWidth) {
            throw new Error("Intro text exceeds the message bitmap width");
        }
        await wait("first message ready to advance", () => message.pause);
        Input._currentState.ok = true;
        try {
            await wait("next localized dialogue line", () => $gameMessage.allText().includes(nextLine));
        } finally {
            Input._currentState.ok = false;
        }
        result.dialogue.advanced = true;
        $gameMap.event(1).erase();
        $gameMap._interpreter.clear();
        result.layout = checkDialogueLayout(message);
        if (pack.locale === "el" && [...greekBoothBubbles].some(id => {
            const rows = result.layout.boothBubbleRows[id];
            return !rows || rows > 3;
        })) {
            throw new Error("Greek booth dialogue must fit within three rendered lines: " +
                JSON.stringify(result.layout.boothBubbleRows));
        }
        if (result.layout.rows !== 168 || result.layout.overflow.length || result.layout.directionErrors?.length) {
            throw new Error("Localized dialogue layout or coverage failed");
        }
        fs.writeFileSync(output, JSON.stringify({ ...result, status: "credits-pending" }, null, 2) + "\n");

        // Feed the original scrolling event to the real interpreter in the current scene.
        const list = readMap(6).events[1].pages[0].list;
        const start = list.findIndex((command) => command.code === 105);
        let end = start + 1;
        while (end < list.length && list[end].code === 405) end++;
        if (start < 0 || end <= start + 1) throw new Error("Missing scrolling credit commands");
        $gameMessage.clear();
        $gameMap._interpreter.setup(list.slice(start, end), 0);
        const credits = await wait("localized credits drawing", () => {
            const w = SceneManager._scene && SceneManager._scene._scrollTextWindow;
            if (!w || !w.contents) return false;
            result.creditsProgress = {
                scrollMode: $gameMessage.scrollMode(),
                textInWindow: Boolean(w._text),
                rendered: visibleDraws(w.contents).map((row) => row.text).join("").slice(0, 170)
            };
            return seen(w.contents, textAt("Map006/1/1/11")) &&
                seen(w.contents, withoutControls(textAt("Map006/1/1/57"))) && w;
        });
        const position = credits.origin.y;
        await wait("credits scroll", () => credits.origin.y > position);
        delete result.creditsProgress;
        const creditDraws = visibleDraws(credits.contents);
        const creditRightEdge = Math.max(...creditDraws.map(rightEdge));
        if (creditRightEdge > credits.contents.width + 1 || creditDraws.some(wrongDirection)) {
            throw new Error("Credit layout or direction failed");
        }
        result.credits = { sourceMap: 6, rendererMap: $gameMap.mapId(), scrolling: true, rightEdge: creditRightEdge };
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
