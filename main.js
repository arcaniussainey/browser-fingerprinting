var Collector = require("./Collector.js");
var Audit = require("./Audit.js");

// for the sake of testing we want to generate the same users each time
function mulberry32(seed){
    return function(){
        seed = (seed + 0x6D2B79F5) | 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
}

var rand = mulberry32(2023);

// select a value from a list of [value, weight] pairs
function pick(options){
    var total = options.reduce((s, o) => s + o[1], 0);
    var r = rand() * total;

    for (var o of options){
        r -= o[1];
        if (r < 0){return o[0]}
    }
    return options[options.length-1][0];
}

/*
    A fake population. The weights are invented, but shaped like the
    real thing: a couple of very common values and a long tail.

    The user agent decides the platform, which gives us a correlated
    pair to see how far off the naive sum of entropies ends up.
*/
var systems = [
    [{ua: "Chrome/118 Windows", platform: "Win32"}, 50],
    [{ua: "Chrome/118 Mac", platform: "MacIntel"}, 18],
    [{ua: "Firefox/119 Windows", platform: "Win32"}, 8],
    [{ua: "Safari/17 Mac", platform: "MacIntel"}, 10],
    [{ua: "Chrome/118 Linux", platform: "Linux x86_64"}, 4],
    [{ua: "Firefox/119 Linux", platform: "Linux x86_64"}, 3],
    [{ua: "Chrome/117 Windows", platform: "Win32"}, 7]
];

function fake_browser(){
    var sys = pick(systems);
    var w = pick([[1920, 40], [1366, 20], [2560, 10], [1440, 15], [1536, 10], [3840, 3], [1280, 2]]);
    var h = {1920: 1080, 1366: 768, 2560: 1440, 1440: 900, 1536: 864, 3840: 2160, 1280: 720}[w];

    return {
        navigator: {
            userAgent: sys.ua,
            platform: sys.platform,
            language: pick([["en-US", 70], ["en-GB", 10], ["de-DE", 6], ["fr-FR", 5], ["pl-PL", 4], ["ja-JP", 3], ["es-ES", 2]]),
            hardwareConcurrency: pick([[4, 20], [8, 40], [12, 15], [16, 15], [6, 8], [2, 2]]),
            deviceMemory: pick([[8, 60], [4, 20], [16, 15], [2, 5]])
        },
        screen: {width: w, height: h, colorDepth: 24},
        timezone: pick([["America/New_York", 25], ["America/Chicago", 15], ["America/Los_Angeles", 15], ["Europe/London", 10], ["Europe/Berlin", 12], ["Europe/Warsaw", 5], ["Asia/Tokyo", 6], ["Australia/Sydney", 4], ["UTC", 8]])
    }
}

var population = [];
for (var i = 0; i < 5000; i++){
    population.push(Collector.collect(fake_browser()));
}

var attrs = ["userAgent", "language", "platform", "cores", "memory", "screen", "timezone"];
var result = Audit.audit(population, attrs);

console.log("population: " + result.population + " (" + result.bits_needed.toFixed(1) + " bits to identify everyone)\n");

result.per_attr
    .sort((a, b) => b.entropy - a.entropy)
    .forEach(a => console.log(a.attr.padEnd(10) + a.entropy.toFixed(2).padStart(6) + " bits  (" + a.distinct + " distinct values)"));

console.log("\nsum of attributes:  " + result.naive_sum.toFixed(2) + " bits");
console.log("joint entropy:      " + result.joint_entropy.toFixed(2) + " bits");
console.log("unique browsers:    " + (result.unique_fraction * 100).toFixed(1) + "%");

// get the info gained from our least common tuple
var counts = Audit.value_counts(population, "timezone");
var rare = Object.keys(counts).sort((a, b) => counts[a] - counts[b])[0];
console.log("\nrarest timezone: " + rare + " = " + Audit.surprisal(counts[rare], population.length).toFixed(2) + " bits");


console.log("platform given UA: " + Audit.conditional_entropy(population,["platform"],["userAgent"]));
console.log("population by group size:", Audit.group_sizes(population,["platform","language"]));

console.log("info lost on omitting an attr:", Audit.without_attr(population,attrs));
