# The table behind Photo to calories

`dishes.txt` and `more.txt` name every dish: a food code of USDA FNDDS 2021-2023 (public domain), or a plain recipe made of such foods, how far off it can be,
and the usual amounts in grams. `notfood.txt` names what a photo may show instead of food. `python make.py` (next to `s/surveyDownload.json`, the FNDDS file from
fdc.nal.usda.gov) writes `../../food-table.js`. `node tests/food-test.mjs` checks the result.
