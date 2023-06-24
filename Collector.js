/*
    The attributes a page can read about a browser without asking
    for any permission. Each one is boring alone, the question is
    what they add up to.

    collect() takes the environment as an argument, rather than
    reaching for window directly, so we can feed it fake browsers
    when testing in node. In an actual page:

        collect({navigator: navigator, screen: screen, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone})

    Everything gets flattened to strings, such that comparing two
    users is just comparing two values per attribute.
*/
function collect(env){
    var nav = env.navigator || {};
    var scr = env.screen || {};

    return {
        userAgent: String(nav.userAgent),
        language: String(nav.language),
        platform: String(nav.platform),
        cores: String(nav.hardwareConcurrency),
        memory: String(nav.deviceMemory),
        screen: scr.width + "x" + scr.height + "x" + scr.colorDepth,
        timezone: String(env.timezone)
    }
}

// canvas and font probing are the other big ones, but they need a real browser to run
module.exports = {
    collect
}
