/* Keep localized dialogue inside the painted speech bubble on the booth map. */
(() => {
    "use strict";

    function usesBoothBubble() {
        return $gameMap && $gameMap.mapId() === 1 &&
            $gameMessage.positionType() === 2 && $gameMessage.background() === 0 &&
            !$gameMessage.faceName() && !Galv.Mstyle.target &&
            !$gameSwitches.value(Galv.MBG.s) && $gameVariables.value(Galv.MBG.v) === 0;
    }

    const message = Window_Message.prototype;
    const inset = 4;
    const windowWidth = message.windowWidth;
    message.windowWidth = function() {
        const width = windowWidth.call(this);
        // Reserve the inset outside the existing wrap budget, including for CJK and shaped text.
        return usesBoothBubble() ? width + inset : width;
    };

    const newLineX = message.newLineX;
    message.newLineX = function() {
        const x = newLineX.call(this);
        return usesBoothBubble() ? x + inset : x;
    };

    const calcTextHeight = message.calcTextHeight;
    message.calcTextHeight = function(state, all) {
        const height = calcTextHeight.call(this, state, all);
        // Keep larger styled lines and the shaped renderer's own metrics intact.
        return !all && height === 36 && usesBoothBubble() ? 30 : height;
    };
})();
