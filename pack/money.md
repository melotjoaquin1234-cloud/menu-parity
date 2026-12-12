# Menu proof protocol 1.0 · Decimal grammar

The example uses euros. A bare amount is in euros. Allow EUR or the euro sign once, before or after the digits. Use one to six ASCII whole digits, optionally followed by a comma or point and one or two fractional digits. Work in integer cents. The input 6,5 means 650 cents. Ignore surrounding whitespace.

Reject thousands grouping, three fractional digits, negative signs, exponents, currency conversions and arithmetic expressions. The string 6,500 is ambiguous. Ask for the intended amount instead of guessing.

Any malformed record, even on the approved list, makes the comparison INVALID. Identify its source and physical line. A broken source has no total. Suppress every proposed change until the malformed records have been fixed and the files have been read again.
