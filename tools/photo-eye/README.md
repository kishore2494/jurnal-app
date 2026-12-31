# The picture reader of Photo to calories

- `eye.js` + `eye-core.ts` (plain SIMD) + `eye-core-dot.ts` (relaxed SIMD): our own small engine for one network, no dependencies.
  `eye-core.py` writes the two `.ts` files. `node eye-build.mjs`, in a folder with `assemblyscript`, puts all of it into `../../photo-eye.js`.
- `make-file.py` makes the file people download, from SigLIP 2 base patch32-256 (Google, Apache 2.0): the picture half in 4 bits, and the
  names of all dishes as finished lists of numbers. It also measures the result. It runs on a GitHub runner (branch `lab-food`).
- `node pack.mjs <eye.bin> <folder> <id>` cuts the file into pieces for the daylog-models page and writes `food.json`.
- `node eye-check.mjs <folder>` compares the engine with the program that made the file.
- How it is used: the comment at the top of `../../food.js`. The table of dishes: `../food-table/`.
