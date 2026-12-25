# Rust 作為 Birdy 技術候選的可行性

查閱日期：2026-11-16。本文是文件研究，未安裝套件、下載模型、建立 App 或執行效能實驗。四項既有實驗仍為 Planned／尚未開始。證據標記沿用 [專案說明](../project.md#研究紀錄)。

## 評估結論

建議：Rust 適合列為 Birdy 的主要實作語言候選。它有整合 LibRaw、本機模型推論與跨平台圖形顯示的技術途徑；目前沒有足夠證據決定正式 UI 框架或宣稱特定切圖速度。

Documented：Rust 使用 ownership 管理記憶體，並可透過 C FFI 呼叫原生函式庫。這有利於控制影像 buffer 的生命週期，但不保證沒有配置成本、鎖競爭、複製或 UI 卡頓。[Rust ownership](https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html)、[Rust FFI](https://doc.rust-lang.org/nomicon/ffi.html)。

Hypothesis：Rust 可讓 Birdy 有效管理背景解碼、影像快取與推論工作，並降低不必要的資料複製。To Verify：實際改善程度取決於解碼器、UI、磁碟、GPU、快取與工作排程，不能從語言名稱推算。

## LibRaw 整合

Documented：LibRaw 官方提供 C API，包含建立與釋放 handle、開檔、解包 RAW、提取縮圖與後處理。Rust 可經此 C ABI 整合既有 C++ 解碼核心，不必重寫 CR3、ORF、ARW 解碼器，也不依賴 Apple RAW API。[LibRaw C API](https://www.libraw.org/docs/API-C.html)。

| 整合面向 | 證據與限制 |
| --- | --- |
| 呼叫方式 | Documented：Rust 支援 C FFI；LibRaw C API 是官方介面。現有第三方 Rust binding 可另行查核，但本研究未選定或驗證任何 crate。 |
| 記憶體安全 | Documented：FFI 指標與宣告正確性不由 Rust 全面保證。To Verify：buffer 所有權、有效期、釋放函式、錯誤處理與跨語言例外邊界。 |
| 多執行緒 | Documented：LibRaw 說明以各執行緒自行建立、使用的物件進行工作。To Verify：固定版本與 build 的 thread-safety 條件，不將同一 handle 任意跨執行緒共享。 |
| 跨平台發布 | To Verify：macOS ARM／Intel、Windows 與 Linux 的編譯、C++ runtime、動態函式庫尋找及散布方式。 |
| 機型能力 | To Verify：以實際連結的 LibRaw 版本與編譯功能為準；Rust wrapper 不增加相機支援。既有範圍見 [RAW 函式庫研究](cross-platform-raw-libraries.md)。 |

來源：[Rust FFI](https://doc.rust-lang.org/nomicon/ffi.html)、[LibRaw API 與執行緒說明](https://www.libraw.org/docs/API-notes.html)。

Hypothesis：FFI 呼叫本身未必是主要成本，較大的成本可能來自 RAW 解碼、RGB 轉換與大 buffer 的複製。To Verify：分別量測，不能將呼叫 C 函式直接視為速度瓶頸或零成本。

## 顯示與鍵盤互動

使用者需求：照片顯示速度與鍵盤處理速度是核心品質。這是待驗證的產品要求，目前沒有已同意的數值門檻。

Hypothesis：為保持互動即時，顯示與按鍵處理需避免同步等待完整 RAW 解碼或模型推論。預載鄰近照片、先顯示適當解析度、限制背景工作量與重用 GPU texture 都值得研究，尚未成為正式架構決策。

To Verify：快速連續切圖時，應以最新選取照片為準，避免已過期的解碼或推論結果覆蓋目前畫面。還需評估 key repeat、視窗焦點、按鍵事件順序及背景工作造成的延遲。

Documented：Rust 有跨平台原生 GUI 與 GPU 選項。以下只證明有可用入口，不代表 Birdy 已選定框架或取得效能證據。

| 候選 | 文件支持 | 待確認 |
| --- | --- | --- |
| egui／eframe | 可建立 Rust 原生與 Web GUI，提供圖像與輸入整合。 | 大圖更新、縮放、快捷鍵、視窗焦點、色彩與 macOS 操作體驗。 |
| iced | 跨平台 Rust GUI 函式庫。 | 相片呈現與事件處理的實際成本，平台整合與可維護性。 |
| wgpu | 可攜式 GPU 圖形／運算 API，原生可使用 Metal、Vulkan、DirectX 12 等後端。 | 它是圖形底層，並非完整桌面 UI；自建檢視器的工程量及效能。 |

來源：[egui](https://github.com/emilk/egui)、[iced](https://github.com/iced-rs/iced)、[wgpu](https://wgpu.rs/)。

To Verify：評估需分開記錄「按鍵送達後，選取狀態改變」、「目標照片首次可見」、「高解析細節可見」。冷快取、暖快取與長按切圖的延遲分布都重要；平均解碼時間或 FPS 不能單獨代表鍵盤手感。

## 本機辨識模型的整合

Documented：模型可在 Python／PyTorch 研究或訓練，再匯出 ONNX，交由 Rust 程式呼叫推論 runtime。Rust App 不要求模型也用 Rust 訓練；特定模型能否匯出及維持輸出一致性仍需驗證。[PyTorch ONNX exporter](https://docs.pytorch.org/docs/stable/onnx.html)。

| 候選 | 文件支持與適用位置 | 限制 |
| --- | --- | --- |
| ONNX Runtime + `ort` | `ort` 是 pykeio 維護的 Rust 介面，主要包裝 Microsoft ONNX Runtime；適合作為既有 ONNX 鳥類偵測模型的部署候選。 | `ort` 不是 Microsoft 官方 Rust SDK。需固定 binding、runtime、模型 opset 與 execution provider 版本，並確認原生套件散布。 |
| Candle | Hugging Face 的 Rust ML 框架，提供 GPU 支援與 YOLO 等範例。 | 範例存在不代表任意 YOLO 版本、權重或 ONNX 模型都可直接使用；需核對模型實作與算子。 |
| Burn | Rust 的訓練與推論框架，提供多硬體後端方向。 | 需核對指定版本的模型匯入與算子覆蓋、平台組建及實際結果。 |

來源：[ort](https://github.com/pykeio/ort)、[Candle](https://github.com/huggingface/candle)、[Burn](https://burn.dev/)。

建議：第一個模型整合研究可優先查核 ONNX Runtime + `ort`。這能保留 Python 模型研究生態，同時評估 Rust 部署；Candle／Burn 保留為替代，尚未選定模型或 runtime。

## 跨平台加速的實際界線

Documented：ONNX Runtime 透過 execution providers 使用不同硬體。跨平台可以共用模型與呼叫邏輯，但不保證各平台使用同一 GPU 後端。[Execution providers](https://onnxruntime.ai/docs/execution-providers/)。

| 環境 | 可研究的途徑 | 待確認 |
| --- | --- | --- |
| 各平台 CPU | CPU 執行，作為部署與輸出比較基準。 | 實際模型速度、執行緒數及與 UI 的 CPU 競爭。 |
| Apple Silicon | Core ML EP 可利用相容的 CPU、GPU、Neural Engine。 | build 是否含該 EP、算子與 shape 限制、圖分割、實際裝置分配及初始化成本。不能保證整個模型都在 ANE。 |
| NVIDIA 環境 | CUDA EP。 | OS、GPU、CUDA／cuDNN 與 runtime 版本，不能泛化至非 NVIDIA 裝置。 |
| Windows | 查核當前 WinML／可用 EP；DirectML 仍受支援。 | DirectML 已進入 sustained engineering，新功能方向轉至 WinML；Rust binding 與發布整合需獨立確認。 |

來源：[Core ML EP](https://onnxruntime.ai/docs/execution-providers/CoreML-ExecutionProvider.html)、[CUDA EP](https://onnxruntime.ai/docs/execution-providers/CUDA-ExecutionProvider.html)、[DirectML 狀態](https://onnxruntime.ai/docs/execution-providers/DirectML-ExecutionProvider.html)。

Hypothesis：平台專用加速可作為可替換選項，降低對 Apple 的產品依賴，同時使用 Mac 硬體能力。To Verify：同一模型在不同 EP 的精度、fallback、記憶體複製與整體延遲，不能只因啟用 GPU 就宣稱更快。

## 模型導入仍需處理的事項

以下均為 To Verify，不能由「Rust 能呼叫模型」推論已解決。

- 輸入色彩、方向、resize／letterbox、normalize、tensor layout 與模型預期一致。
- 輸出框、confidence、NMS 是否在模型內，以及如何映回原圖座標與多鳥結果。
- Python 基準與 Rust 部署輸出是否一致，量化或硬體精度變化是否影響小鳥與鳥眼。
- 模型載入／編譯首次成本、暖機後推論、前後處理與 UI 同時工作時的資源競爭。
- runtime、模型檔、權重與必要資產預先取得後，能否斷網運作；避免首次執行隱性下載。
- 函式庫、模型程式、權重與資料集的授權分開確認，使用 Rust 不會改變模型授權。

## 後續驗證與決策範圍

To Verify：既有 Experiment 01 可加入 Rust 呼叫 LibRaw 的樣本與資源驗證，Experiment 03 可加入 Rust 部署模型與 Python 基準的一致性比較。若使用者安排 UI 效能研究，再獨立驗證顯示與鍵盤延遲，不將 RAW 解碼成功當成互動效能驗收。

目前結論是技術可行、值得保留為主要候選。尚未決定正式 App 架構、UI 框架、模型、排程或效能門檻，也沒有實測速度數字。
