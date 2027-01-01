# The picture reader of Photo to calories

- The engine itself is `../../photo-eye.js`: our own, for one network, no dependencies. Its fast steps are written in Rust (`engine/cores` in
  [kishore2494/daylog](https://github.com/kishore2494/daylog)); `node tools/cores.mjs <folder>` puts the built files into `photo-eye.js` and `words.js`.
- `make-file.py` makes the file people download, from SigLIP 2 base patch32-256 (Google, Apache 2.0): the picture half in 4 bits, and the
  names of all dishes as finished lists of numbers. It also measures the result. It runs on a GitHub runner (branch `lab-food`).
- `node pack.mjs <eye.bin> <folder> <id>` cuts the file into pieces for the daylog-models page and writes `food.json`.
- `node eye-check.mjs <folder>` compares the engine with the program that made the file.
- How it is used: the comment at the top of `../../food.js`. The table of dishes: `../food-table/`.
