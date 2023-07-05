/*
    Quantifying the amount of info gained from an attribute.

    If a value is shared by half of all users, learning it only narrows
    us down by a factor of two, which is 1 bit. If it's shared by 1 in
    1000, that's about 10 bits. In general the "surprisal" of a value is:

        bits = -log2( count(value) / population )

    The entropy of an attribute is the average surprisal over everyone,
    ie: how many bits we expect to learn by reading it.

    A population of N people needs log2(N) bits to tell everyone apart.
    5000 people is about 12.3 bits, so an attribute set which gives us
    more than that has, in principle, enough to single people out.
*/
function value_counts(population, attr){
    var counts = Object.create(null);

    for (var i = 0; i < population.length; i++){
        var v = population[i][attr];
        counts[v] = (counts[v] || 0) + 1;
    }

    return counts;
}

function surprisal(count, total){
    return -Math.log2(count / total);
}

function entropy_of(counts, total){
    var h = 0;

    for (var v in counts){
        var p = counts[v] / total;
        h -= p * Math.log2(p);
    }

    return h;
}

/*
    Joint entropy treats the whole set of attributes as a single value.
    Adding up the per-attribute entropies would only be right if the
    attributes were independent, and they never are: a Windows user agent
    makes a Windows platform near certain, so the second one tells us
    almost nothing new. Counting the actual tuples avoids having to guess.

    Notably this is an underestimate for small populations. If most
    tuples are unique, we can't tell "truly rare" from "we haven't
    sampled enough".
*/
function joint_counts(population, attrs){
    var counts = Object.create(null);

    for (var i = 0; i < population.length; i++){
        // joining with a char isn't necessarily unique, as a value may contain that char
        var key = JSON.stringify(attrs.map(a => population[i][a]));
        counts[key] = (counts[key] || 0) + 1;
    }

    return counts;
}

/*
    H(A,B) = H(A) + H(B|A)
    Ie: if knowing A completely determines B then H(A,B) = H(A),
    and the additional info gotten from B is 0.
*/
function conditional_entropy(population, attrs, given){
    var n = population.length;
    if (!n){return null}
    var both = given.concat(attrs);
    var h1 = entropy_of(joint_counts(population,given),n);
    var h2 = entropy_of(joint_counts(population,both),n);
    return Math.max(0,h2-h1);
}

// How many people are in groups of size <= n? We want a fraction of
// the population, not a fraction of the distinct tuples.
function group_sizes(population, attrs){
    var counts = joint_counts(population,attrs);
    var sizes = Object.create(null);
    for (var k in counts){
        var n = counts[k];
        sizes[n] = (sizes[n] || 0)+n;
    }
    return sizes;
}

// Compare how much info is left after removing an attribute from the set.
// Notably this isn't necessarily the same as its entropy on its own.
function without_attr(population, attrs){
    if (!population.length){return []}
    var h = entropy_of(joint_counts(population,attrs),population.length);
    var ret = [];
    for (var i=0; i<attrs.length; i++){
        var rest = attrs.slice(0,i).concat(attrs.slice(i+1));
        ret.push({attr: attrs[i], loss: h-entropy_of(joint_counts(population,rest),population.length)});
    }
    return ret;
}

function audit(population, attrs){
    var total = population.length;
    if (!total){return null}
    var per_attr = [];
    var naive_sum = 0;

    for (var attr of attrs){
        var counts = value_counts(population, attr);
        var h = entropy_of(counts, total);

        per_attr.push({attr: attr, distinct: Object.keys(counts).length, entropy: h});
        naive_sum += h;
    }

    var joint = joint_counts(population, attrs);
    var unique = 0;
    for (var k in joint){
        if (joint[k] === 1){unique++}
    }

    return {
        population: total,
        bits_needed: Math.log2(total),
        per_attr: per_attr,
        naive_sum: naive_sum,
        joint_entropy: entropy_of(joint, total),
        unique_fraction: unique / total
    }
}

module.exports = {
    without_attr,
    conditional_entropy,
    group_sizes,
    value_counts,
    surprisal,
    entropy_of,
    audit
}
