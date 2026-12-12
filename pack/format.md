# Menu proof protocol 1.0 · Input format

Use four fields per physical line, always in order. Supply the item code, shared portion, dish label and euro price. A standard header can use code, portion, dish, price or the Spanish equivalents código, porción, plato, precio. Use U as the shared portion for a dish sold in one size.

Separate columns with a tab, semicolon, vertical bar or comma. The first nonempty record must identify one delimiter unambiguously. Use a single delimiter throughout each file. Quote fields containing a delimiter with double quotes, and double a literal quote inside a quoted field. Spreadsheet tabs and semicolons are easiest for decimal commas. Empty lines count towards physical line numbers and are skipped.

Single-line labels are required, up to 240 UTF-16 code units. Maximum 5,000 dish rows per input, 1,024 code units per line and 1,048,576 code units per input. Files in this example are UTF-8. Never silently truncate a file.
