# Nand2Tetris Chapter 12：Jack OS 設計與運作原理

## 1. 系統定位與核心設計哲學

理解 Jack OS 的第一步，是先將它與現代作業系統（如 Linux、Windows）做明確區隔。

| 比較維度 | 現代作業系統 | Nand2Tetris Jack OS |
| :--- | :--- | :--- |
| **任務排程** | 多工（Preemptive Multitasking）、行程與執行緒管理 | 單工（Single-tasking），一次只執行單一 `Main.main()` |
| **記憶體保護** | 虛擬記憶體（Virtual Memory）、分頁與權限隔離 | 無保護機制，全域共享實體 16-bit RAM |
| **權限模式** | 區分 User Mode / Kernel Mode，透過 System Call 切換 | 無權限分層，OS 與應用程式皆為同級 Jack 函式呼叫 |
| **I/O 與計時** | 硬體中斷（Interrupt）與 DMA 驅動 | 輪詢（Polling）與忙等待（Busy Waiting） |
| **系統定位** | 資源管理者與隔離層 | **標準函式庫（Standard Library）＋ 硬體抽象層（HAL）** |

**底層邏輯（Hardware–Software Trade-off）：**
Hack 電腦為了將硬體電路壓縮到極簡，刻意省去了硬體乘除法器、浮點數運算單元、GPU 與中斷控制器。Jack OS 的核心使命，就是**用軟體演算法填補硬體缺口**，將赤裸的 16-bit 記憶體空間抽象成高階應用程式可使用的運算、動態記憶體與圖文 I/O 介面。

---

## 2. 系統四層架構與記憶體地圖

### 2.1 四層架構與模組依賴

```mermaid
flowchart TB
    App["使用者應用程式<br/>Main.main()"]

    subgraph L4["第 4 層：高階資料與文字終端機"]
        Output["Output<br/>23x64 點陣字型與游標"]
        Keyboard["Keyboard<br/>按鍵讀取、字串與整數輸入"]
        String["String<br/>定長字元緩衝區與型別轉換"]
    end

    subgraph L3["第 3 層：圖形繪製與軟體運算"]
        Screen["Screen<br/>像素、線段、矩形與圓形"]
        Math["Math<br/>軟體乘除、開根號與位元遮罩"]
        Array["Array<br/>連續記憶體陣列抽象"]
    end

    subgraph L2["第 2 層：記憶體管理與系統生命週期"]
        Memory["Memory<br/>peek / poke、Heap Free List"]
        Sys["Sys<br/>Bootstrapping、wait、halt、error"]
    end

    subgraph L1["第 1 層：Hack 實體硬體"]
        ALU["Hack ALU<br/>僅支援加減與位元運算"]
        RAM["實體 RAM（16-bit Words）<br/>Heap / Screen MMIO / Keyboard MMIO"]
    end

    App --> Output & Keyboard & Screen & Math & String & Array
    Output --> Screen & String & Array
    Keyboard --> Output & String
    String --> Array & Math
    Screen --> Math & Memory
    Math --> Array
    Array --> Memory
    Sys -.->|"開機依序初始化"| Memory & Math & Screen & Output & Keyboard
    Sys -->|"移交控制權"| App
    Memory --> RAM
    Screen --> RAM
    Keyboard --> RAM
    Math --> ALU
```

### 2.2 Hack RAM 實體記憶體配置

Jack OS 的所有底層操作都嚴格綁定在以下固定位址區段：

| RAM 位址範圍 | 大小（16-bit Words） | 用途與負責模組 |
| :--- | :--- | :--- |
| `0` – `15` | 16 | 虛擬暫存器（`SP`, `LCL`, `ARG`, `THIS`, `THAT`, `R5`–`R15`） |
| `16` – `255` | 240 | 全域靜態變數區（Static Segment） |
| `256` – `2047` | 1,792 | 函式呼叫堆疊（Stack Segment） |
| `2048` – `16383` | 14,336 | **Heap 動態配置區**（由 `Memory.alloc` / `deAlloc` 管理） |
| `16384` – `24575` | 8,192 | **Screen MMIO**（$256 \text{ 列} \times 32 \text{ words/列} = 512 \times 256 \text{ 像素}$） |
| `24576` | 1 | **Keyboard MMIO**（即時反映當前按下的按鍵掃描碼） |

---

## 3. 核心運作流程拆解

### 3.1 流程一：系統開機與生命週期（`Sys`）

系統通電後，VM Bootstrap 程式碼會呼叫 `Sys.init()`，依序完成各模組的靜態變數與資料表初始化，再將執行權交給使用者程式。

```mermaid
flowchart LR
    Boot["VM Bootstrap<br/>SP = 256"] --> Init["Sys.init()"]
    Init --> ModInit["依序初始化 OS 模組<br/>Memory → Math → Screen → Output → Keyboard"]
    ModInit --> Main["呼叫 Main.main()<br/>執行使用者程式"]
    Main --> Halt["Sys.halt()<br/>while(true) 無窮迴圈停機"]
```

* **`Sys.wait(duration)` 的限制**：由於沒有硬體計時器（Hardware Timer），只能用雙層空迴圈（`while (j < 200)`）執行 **Busy Waiting**，延遲精準度完全取決於執行環境的 CPU 速度。
* **`Sys.error(errorCode)`**：呼叫 `Output` 印出錯誤代碼後直接進入 `Sys.halt()` 停機。

---

### 3.2 流程二：突破沙盒與 Heap 記憶體管理（`Memory` / `Array`）

#### 1. `peek` 與 `poke` 的底層機制
Jack 語言本身沒有指標算術與陣列邊界檢查。`Memory.init()` 將靜態陣列變數 `memory` 的基底位址強制設為 `0`，因此存取 `memory[address]` 在編譯後等同於直接讀寫實體位址 `RAM[0 + address]`。整個 OS 藉此取得存取任意硬體位址的能力。

#### 2. 區塊標頭（Header）設計
* **閒置區塊（Free Block）**：開頭保留 2 words（`word 0` 存區塊總長度，`word 1` 存下一個閒置區塊的位址 `FL_NEXT`），串成單向鏈結串列 `freeList`。
* **已配置區塊（Allocated Block）**：開頭保留 1 word 存總長度，回傳給使用者的指標為 `base + 1`（隱藏標頭避免被覆寫）。回收時透過 `object[-1]` 讀回當初配置的長度。

#### 3. 配置（`alloc`）與回收（`deAlloc`）流程

```mermaid
flowchart TD
    Req["呼叫 Memory.alloc(size)"] --> Scan["best_fit(size)<br/>掃描整條 freeList<br/>找出 >= size 且最小的區塊"]
    Scan --> Found{"找到可用區塊？"}
    Found -->|"否 (NO_BLOCK)"| Null["回傳 null"]
    Found -->|"是"| Split{"剩餘空間 > size + 1 + 2？<br/>(足夠容納新 Free Header)"}
    Split -->|"是：切割區塊"| Cut["切出前段 (size + 1)<br/>寫入 Alloc Header<br/>將剩餘後段接回 freeList"]
    Split -->|"否：整塊配出"| Whole["整塊移出 freeList<br/>寫入原本總長度至 Alloc Header"]
    Cut --> Ret["回傳 found_block + 1"]
    Whole --> Ret
```

* **防碎片機制（Coalescing）**：在 `deAlloc(object)` 中，程式先用 `find_prev_free()` 依**記憶體位址由小到大**找到插入點，接著檢查：
  1. **往前合併**：若 `prev_block + prev_block[FL_LENGTH] == object`，直接將兩塊長度相加。
  2. **往後合併**：若合併後的尾端剛好緊貼 `prev_block[FL_NEXT]`，再將下一塊併入。
* **工程意義**：陣列存取要求記憶體必須**嚴格連續**。若回收時不做合併，反覆配置與釋放會將 Heap 切割成大量無法滿足大空間請求的碎塊，導致嚴重的**外部碎片（External Fragmentation）**。

---

### 3.3 流程三：無硬體乘除的軟體演算法（`Math`）

Hack ALU 沒有乘法、除法、開根號與位移指令，所有運算都在 $O(n)$ 時間內完成（$n = 16$ bits）：

1. **2 的次方查找表（`powers_of_two[0..15]`）**
   * 預先存好 $2^0$ 到 $2^{15}$ 的位元遮罩，用來快速檢查任意整數的第 $j$ 個 bit（`x & powers_of_two[j]`）。
   * 16-bit 有號整數上限為 `32767`，無法直接寫出 `32768`；實作中巧妙利用 `16384 + 16384` 的二補數加法溢位，產生 `-32768`（二進位 `1000 0000 0000 0000`）作為第 15 位元的遮罩。
2. **乘法 `multiply(x, y)`**：採用二進位直式乘法（Shift-and-Add），固定迴圈 16 次；沒有左移運算子，就以 `shiftedX = shiftedX + shiftedX` 等效達成左移 1 bit。
3. **除法 `divide(x, y)`**：遞迴將除數倍增（`y + y`）來快速逼近被除數，避免逐次減法造成 $O(x/y)$ 的效能災難，將遞迴深度壓在最多 16 層。
4. **開根號 `sqrt(x)`**：16-bit 正整數開根號結果必小於 $2^8$（最大為 $\lfloor\sqrt{32767}\rfloor = 181$），因此從第 7 個 bit 往第 0 個 bit 逐位試填 `1`（二分搜尋概念），只要平方不超過 `x` 且未溢位（`approx_squared > 0`）即保留該位元，固定 8 圈完成。

---

### 3.4 流程四：MMIO 驅動與繪圖／文字管線（`Keyboard` / `Screen` / `Output`）

#### 1. `Keyboard`：雙重輪詢讀取
`Keyboard.readChar()` 直接讀取 `RAM[24576]`，透過兩個空的 `while` 迴圈實作：先死等按鍵按下（值不為 `0`）並記錄掃描碼，再死等按鍵放開（值變回 `0`），最後呼叫 `Output.printChar()` 顯示於螢幕。等待輸入期間 CPU 100% 處於忙等待狀態。

#### 2. `Screen`：像素映射與兩大效能優化
螢幕解析度為 $512 \times 256$（每列 32 words），像素 `(x, y)` 對應的記憶體相對偏移為：
$$\text{address} = (y \times 32) + \lfloor x / 16 \rfloor$$
透過位元遮罩對目標 bit 做 `OR`（畫黑）或 `AND ~mask`（畫白）。為了避免效率低落，實作引入兩項關鍵優化：
* **斜線繪製避開浮點數（`drawDiagonalLine`）**：將斜率比較 $b/a < dy/dx$ 交叉相乘轉為整數誤差變數 `adyMinusbdx`（$a \cdot dy - b \cdot dx$），整條斜線完全靠整數加減法決定往右（`a+1`）或往上／下（`b+y_incr`）。
* **水平線 16 倍加速（`drawHorizontalLine`）**：左右兩端未對齊 16-bit 邊界的像素才逐點呼叫 `drawPixel`；中間整段對齊的區域直接對 `screen[addr]` 整字寫入 `cur_colour`（`true = -1` 即 16 個 `1`，`false = 0` 即 16 個 `0`），一次記憶體寫入同時繪製 16 個像素，連帶大幅加速實心矩形（`drawRectangle`）與實心圓（`drawCircle`）。

#### 3. `Output`：點陣字型與半字對齊
將 $512 \times 256$ 的像素螢幕抽象為 **23 列 $\times$ 64 欄** 的文字終端機（每個字元點陣圖佔 $11 \times 8$ 像素，滿足 $23 \times 11 = 253 \le 256$ 與 $64 \times 8 = 512$）。
* **記憶體對齊巧思**：每個字元寬 8 bits，剛好讓 1 個 16-bit word 並排容納 **2 個字元**。
* 偶數欄（`cursor_x & 1 == 0`）寫入低 8 位；奇數欄將點陣圖乘以 `256`（左移 8 bits）寫入高 8 位，並搭配 `charMasks` 保留同一 word 內相鄰的另一個字元。

#### 4. 跨模組整合追蹤範例：`Keyboard.readInt()` 到 `Output.printInt()`

```mermaid
sequenceDiagram
    participant App as Main.main()
    participant Kbd as Keyboard
    participant Str as String
    participant Mem as Memory / Array
    participant Math as Math
    participant Out as Output
    participant Scr as Screen / RAM

    App->>Kbd: readInt("Enter: ")
    Kbd->>Out: printString("Enter: ")
    Out->>Scr: 寫入字型 Bitmap 至 RAM[16384..]
    Kbd->>Str: String.new(50)
    Str->>Mem: Array.new(50) → Memory.alloc(50)
    loop 直到按下 Enter (128)
        Kbd->>Scr: 輪詢 RAM[24576] (按下→放開)
        Kbd->>Out: printChar(c) 回顯字元
        Kbd->>Str: appendChar(c)
    end
    Kbd->>Str: line.intValue()
    Str->>Math: 逐位乘 10 累加 (ASCII - 48)
    Kbd-->>App: 回傳整數值

    App->>Out: printInt(val)
    Out->>Str: String.new(10) & setInt(val)
    Str->>Math: 透過 divide / mod 拆解十進位字元
    Out->>Scr: 依游標位置將點陣圖寫入 Screen RAM
    Out->>Str: s.dispose() 釋放緩衝區
```

---

## 4. 本地原始碼實戰檢視（Code Audit）

實際逐行閱讀本課程 `12/` 目錄下的 8 個 `.jack` 實作後，可觀察到四個值得記錄的工程細節與潛在邊界問題：

1. **`Sys.init()` 的初始化順序依賴風險**
   * **現象**：`Sys.jack` 中 `Memory.init()` 被排在第 5 行，位於 `Math.init()` 與 `Output.init()` 之後；但 `Math.init()` 第一行即呼叫 `Array.new(16)`（底層依賴 `Memory.alloc()` 與 `freeList`）。
   * **影響**：若 8 個 `.jack` 檔全部獨立編譯開機，尚未初始化的 `freeList` 預設為 `0`，會導致開機當下就破壞 `RAM[0]` 附近的虛擬暫存器。平時單元測試未觸發，是因為各測試資料夾與模擬器內建 OS 混測所致。正確順序應將 `Memory.init()` 置於首位。
2. **`Screen.drawPixel()` 的硬體位元方向修正**
   * **現象**：原始碼第 55 行採用 `Math.two_to_the(15 - (x & 15))`（MSB 在最左），並在註解中明確說明是為了解決單像素段左右鏡像錯位問題，與原版教科書規格（LSB 在最左，用 `x & 15`）不同。
   * **啟示**：底層驅動程式必須嚴格對齊目標硬體／模擬器的位元序（Bit Ordering）規格，否則繪圖會出現局部翻轉。
3. **`Math.divide()` 的除數溢位邊界**
   * **現象**：遞迴呼叫 `Math.divide(x, y + y)` 時未檢查 `y + y < 0` 的有號整數溢位條件。當 `x` 與 `y` 同時大於 `16384` 時，`y + y` 會溢位為負數導致計算異常。
4. **`String.dispose()` 的微幅記憶體洩漏（Memory Leak）**
   * **現象**：`dispose()` 僅呼叫 `Array.dispose(buffer)` 釋放字元陣列，未接著呼叫 `Memory.deAlloc(this)` 釋放 `String` 物件本身佔用的 3 個欄位空間（`buffer`, `buffer_len`, `str_len`）。

---

## 5. 學習心得與個人反思

> **[待補充]** 後續可從以下三個切入點延伸撰寫個人心得：
> 1. **打破對作業系統的刻板印象**：從「以為 OS 一定要有排程與檔案系統」，到理解底層 Runtime / HAL 如何承接硬體極簡化的代價。
> 2. **演算法與硬體結構的直接掛鉤**：例如 `Memory` 的外部碎片與 Coalescing、`Screen` 用 16-bit 整字寫入加速，如何讓課堂上的資料結構與計結知識真正落地。
> 3. **親讀原始碼的收穫**：透過追蹤 `Sys.init()` 依賴鏈與 `String.dispose()`，體會「單元測試全過不等於系統整合無誤」的工程現實。