/* Loaded after the original plugins in a shaped-script player build. */
(() => {
    "use strict";

    const path = require("path");
    const www = path.dirname(process.mainModule.filename);
    const { installShapedCredits, installShapedHelp, installShapedMessage,
        installShapedOptionLabels } = require(path.join(www, "js", "localization", "shaped-message.js"));
    const config = PluginManager.parameters("BLOODMONEYShaped");
    const script = new RegExp("\\p{Script=" + config.Script + "}", "u");
    const fontFace = "BLOODMONEYShapedFont";
    const profile = { locale: config.Locale, direction: config.Direction, fontFace, lineHeight: 36 };
    let fontLoaded = false;
    let fontError;
    document.fonts.load("28px " + fontFace).then(faces => {
        if (faces.length !== 1) throw new Error("The shaped-script game font is missing");
        fontLoaded = true;
    }).catch(error => { fontError = error; });
    const gameFontLoaded = Scene_Boot.prototype.isGameFontLoaded;
    Scene_Boot.prototype.isGameFontLoaded = function() {
        if (fontError) throw fontError;
        return gameFontLoaded.call(this) && fontLoaded;
    };
    const profileForText = text => script.test(text) ? profile : null;
    installShapedMessage(Window_Message, profileForText);
    installShapedHelp(Window_Help, profileForText);
    installShapedCredits(Window_ScrollText, profileForText);
    installShapedOptionLabels(Window_Options, Window_OptionsCategory, Window_Base._iconWidth, profileForText);
})();
