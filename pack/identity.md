# Menu proof protocol 1.0 · Portion identity

Use the pair (code, portion) as the exact key. Both fields are case sensitive. Preserve leading zeros. Each component starts with an ASCII letter or digit and may contain letters, digits, dot, underscore, slash or hyphen. Its total length is 1 to 41 characters.

The same dish can have several portions with different prices. Proofs may sort the portions differently. Label translation, row positions and subtotals cannot establish identity. Never match by nearby price, spelling or row number.

For every key, expect exactly one row in each supplied source. Record every missing side and every repeated side. Flag this key as STRUCTURE and hold the proof. Leave this key out of numeric change proposals, even when the repetitions have equal prices. Keep the original line numbers for review.

An equal grand total and an equal row count are compatible with swapped prices and with duplicate portions.
