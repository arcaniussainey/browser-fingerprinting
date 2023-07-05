# Fingerprint Audit

What I'd like to get at with this is how much info about a user we actually gain by getting some property of their browser. If we wanted to reduce the ability to fingerprint a browser, we'd want to know which of these properties actually contribute to differentiating users.

## Using The Project

```
node main.js
```

For now we have 5000 imaginary browsers. I give their properties different distributions such that some values occur much more frequently than others, and then try to quantify how much info each property gives us, alongside how many of our browsers are unique.

## Making The Project

Consider a set of users, half of which have a property X. If I know you have X then I've effectively halved the set of users you could be (1 bit of info). If only 1/1000 have X I've gained ~10 bits of info. The entropy is the expected value of this quantity given the distribution of X. For N users, log2(N) gives us the amount of info we'd need to distinguish between them (assuming they're equally likely).

So the work is mostly counting. `Collector.js` gathers the attributes (and takes the environment as an argument, so we can test without a browser), and `Audit.js` counts values and does the logs.

One mistake it's easy to make is adding up the per-attribute entropies and calling that the total. That's only valid if the attributes are independent, and here they very much aren't (the user agent tells us the platform). The joint entropy, counting whole tuples, avoids that, and the gap between the two numbers shows how much redundancy there is.

### What's not here yet

- The signals that need a real browser: canvas rendering, installed fonts, audio stack.
- Real data. Everything we measure is only as meaningful as the invented weights in `main.js`.
- Small-sample correction. With few people, almost every tuple looks unique and joint entropy is biased low.
- Some notion of what to DO about it, ie: which attributes to round or remove for the biggest drop in bits.


We can also calculate H(B|A) by subtracting H(A) from H(A,B), and see how much the joint entropy changes when we omit one attribute. The examples are based on our made up population, so they shouldn't be interpreted as measurements of real browsers.
