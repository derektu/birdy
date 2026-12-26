# 選片 prototype

看找鳥、找鳥眼與清晰度判斷在真實照片上準不準的工具。用完即丟，不併進 `main`，也不當正式版的範本。畫面與操作見[提案](https://claude.ai/artifact/4CseYH7mW3kWct38jM1heF)。

## 執行

需要 Python 3.12、ExifTool 13.68 以上，以及兩個模型檔：

| 檔案 | 來源 | SHA-256 |
| --- | --- | --- |
| `bird.onnx` | [onnx-community/rfdetr_small-ONNX](https://huggingface.co/onnx-community/rfdetr_small-ONNX) 的 `onnx/model.onnx`，Apache 2.0 | `121cc1476a7b69d865ca4bdc2bca59a3239020d227e4c3f35a811bef81aeb7f1` |
| `eye.pt` | [synthet/eye-pose-v0](https://huggingface.co/synthet/eye-pose-v0) 的 `eye_pose_v0.pt`，AGPL-3.0，訓練照片限非商業研究與教育 | `ec9e4b80a93eb6e2b21633e2ff2df30c49faa1eb7919dd24345c7dc295b2d1be` |

```
python -m birdy_prototype analyse --photos 照片資料夾 --work 工作資料夾 --exiftool exiftool --models 模型資料夾
python -m birdy_prototype serve --work 工作資料夾 --open
```

`birdy_prototype/eye-graph.onnx` 是 eye-pose-v0 的運算步驟，不含權重，同樣是 AGPL-3.0。權重由 `eye_weights.py` 以純數字讀出，不執行模型檔裡的程式。

## 限制

- 只讀 `.CR3`，座標換算只用 R5 Mark II 查過。直幅照片會橫著顯示。
- 照片只讀不寫。工作資料夾存原尺寸 JPEG、縮圖、模型結果，以及只會增加的標記紀錄 `marks.jsonl`。
- 模糊的門檻 0.07 是暫定值，看過標記後才選的，還沒用新照片驗證。目前分不出「清楚」和「介於中間」，所以只分「模糊」和「不模糊」。整組連拍都模糊時，留分數最高的一張當備選，可以關掉。
- 拖動「寬鬆到嚴格」時，中央會列出這個資料夾裡剛好收起和剛好留下的各 5 張，因為膠卷一次只看得到十幾張，變化常落在看不到的地方。
- 相機沒有標出眼睛時，眼睛大小由眼到喙的距離估計，沒有驗證過。

## 檢查

```
python -m mypy birdy_prototype && python -m pytest -q && node --test tests/judge.test.mjs
```
