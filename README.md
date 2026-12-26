# Premise Lens

After downloading and extracting the repository, open the [new workspace](studio/index.html) in your browser. Disable the ideal voltmeter assumption and compare the two minimal repairs. The [original interface](index.html) and [architecture diagram](studio/architecture.html) also open locally.

[中文说明](README.zh-CN.md)

![premise-lens in the browser](docs/preview.jpg)

Withdraw one assumption from a derivation. Find the first unsupported step, follow the dependencies that still hold, and see the smallest sets of assumptions that would restore a particular argument. Useful in lectures, problem review and peer explanations.

## Run locally

Open **index.html** in a modern browser. There are no external dependencies or services. The interface is in Chinese.

1. **反相放大器** starts at a finite open-loop gain of 100. With 1 kΩ and 9 kΩ and 0.1 V input, the linear gain is −8.18182 and the predicted output is −0.818182 V. S5 loses the ideal virtual-ground justification. The current relation S4 is unaffected.
2. Click any node to trace its dependencies. Green links carry justified prerequisites. Dashed links are unsupported. Choose **理想极限** for the limiting case, **有限增益** to restore the finite example or **限幅示例** for clipping. These presets load fresh examples. The limit switch enables a symmetric clamp. L remains true while the unconstrained output fits.
3. Try **分压器**. The measurement port can be disconnected or connected to an ideal voltmeter. Disable both alternatives, then restore just one.
4. Edit the JSON under **自定义推导图**, then apply before making other changes. **保存工程** saves a reloadable JSON document. **下载依赖图** exports SVG. **导出推导笔记** saves plain text including notes, conditions and current values. Save before reloading or changing examples.

## Author a graph

Use [divider.json](divider.json) as a general template. A `custom` document has a title, up to 12 assumptions and 1–40 steps. Give each node a unique ASCII identifier of up to 12 characters starting with a letter or underscore. An assumption has a label and boolean on. Steps carry formula text, a note and alternatives in `requires`.

- `[["A","S1"],["B"]]` means either A together with S1, or B alone.
- `[[]]` declares a base relationship. Each step supports up to 10 groups of 20 references each. Cycle and missing-ID checks cover every branch.
- Display order follows the document. Dependency order is computed separately. Long edges may share a channel in dense graphs, so text labels are authoritative.

## Implementation and tests

**model.js** validates the directed acyclic graph, evaluates AND/OR support and tries subsets of missing conditions, retaining up to eight smallest-cardinality repairs per step. **app.js** lays out the SVG, exposes prerequisites and binds the model. **ui.js** wraps local files.

[example.json](example.json) uses an inverting amplifier with grounded positive input. For g = Rf/Ri, positive bias into the negative terminal, the unconstrained prediction is (Rf Ib − g Vin)/(1 + (1 + g)/A). Use conductance balance after a symmetric hard clamp. Bias input is in μA, resistances in Ω and voltages in V. At equality the model keeps the unclipped branch. The gain shown is the linear coefficient, not the output/input ratio with bias.

Run `node --test` with Node 20+. Tests cover the finite-gain reference, limiting case, bias, positive and negative saturation, KCL, alternative supports, presentation order and invalid graphs.

## Scope

The author supplies the proof structure. A missing premise does not prove an equation false. Custom formulas, including pasted TeX, are inert text. Restoring a premise is a logical what-if and may require changed circuit conditions. The amplifier model is static and ignores bandwidth, output current limits, offset and common-mode constraints. Future work could connect source spans in TeX to the graph, add symbolic verification for a bounded grammar and derive candidate dependencies from validated schematic models.
