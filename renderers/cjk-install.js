/* Loaded after the base game plugins in builds with a CJK font profile. */
(() => {
    "use strict";

    const path = require("path");
    const www = path.dirname(process.mainModule.filename);
    const { installCjkMessageWrapping, installCjkStaticWrapping } =
        require(path.join(www, "js", "localization", "cjk-message.js"));
    installCjkMessageWrapping(Window_Message, Window_Base, Yanfly.Param);
    installCjkStaticWrapping(Window_Help, Window_Base, Yanfly.Param);
    installCjkStaticWrapping(Window_ScrollText, Window_Base, Yanfly.Param);
})();
