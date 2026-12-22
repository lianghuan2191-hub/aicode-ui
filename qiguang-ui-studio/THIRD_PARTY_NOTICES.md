# Third-party notices

## Full workspace UI/UX library bundle

The optional project skill bundle is generated from the UI/UX Pro Max gallery source snapshot and its upstream `ui-ux-pro-max-skill` database snapshot. It includes the selected data shards and both MIT license texts in each installed workspace skill directory. Source commits and URLs are recorded in that skill's `manifest.json`. The optional bundle is installed only when the user clicks the workspace install button; it is not injected into every prompt automatically.

## Curated style data in `data/style-atlas.json`

This file contains a curated subset of 34 style records adapted from:

- **Style atlas project:** [ChenYiming-aaa/dsh-ui-ux-pro-max](https://github.com/ChenYiming-aaa/dsh-ui-ux-pro-max), snapshot commit `6c417b8c84862404b1ded6c1e7b5f502b45ba73a`.
- **Style atlas website:** [dsh-ui-ux-pro-max/gallery](https://chenyiming-aaa.github.io/dsh-ui-ux-pro-max/gallery/index.html).
- **Original source-data project:** [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), MIT License; the source DSH snapshot identifies data commit `6ec2bb58334ca3014573c4cbd4834ee3a40afd9d`.

The following individual style fields are adapted from the source dataset: English style name, keywords, suitable-use guidance, avoid-use guidance, effect notes, accessibility risk, performance cost, mobile-fit label and complexity. Qiguang adds its own Chinese names, Chinese summaries, category grouping, preview recipes, palette mapping, search/UI implementation and comparison presentation. Palette swatches shown by Qiguang come from its existing `data/catalog.json`, not copied upstream palettes. Deprecated source rows are excluded.

The style atlas's `data/index.json` and the original `ui-ux-pro-max-skill` dataset are distributed under MIT. The MIT License notices are reproduced below. The remainder of Qiguang UI Studio remains under the proprietary terms in `LICENSE`.

### MIT License — dsh-ui-ux-pro-max contributors

Copyright (c) 2026 dsh-ui-ux-pro-max contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### MIT License — Next Level Builder

Copyright (c) 2024 Next Level Builder

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
