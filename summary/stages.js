/* Nand2Tetris V2 學期總結：純資料 SSOT（含主題色與完整真實作業連結） */
window.N2T_CONFIG = {
  repoBase: 'https://github.com/narofeng/_co2/',
};

window.N2T_STAGES = [
  {
    id: 'power',
    level: 'L0',
    title: '物理電流：插座到 0 / 1 的光之斷點',
    n2tRef: 'Ch.0 物理邊界 · 類比電壓 → 數位脈衝',
    modernRef: '電源供應器 / CMOS 電晶體 / 時脈振盪',
    visualKey: 'power',
    color: '#f59e0b',
    rgb: [245, 158, 11],
    summary:
      '一切的起點是插座裡狂野波動的物理電流。經過整流與電壓門檻切分，連續的交流波形被馴服成乾淨的 5V（1）與 0V（0）數位脈衝，讓自然物理第一次擁有精準的邏輯語言。',
    takeaway: '先學會約束自然訊號，才擁有親手打造下一層硬體的積木。',
    artifacts: [
      { label: 'IC / EDA 筆記', type: 'demo', href: '../IC_EDA_note/index.html' },
      { label: '學習反思', type: 'demo', href: '../IC_EDA_note/reflection.html' },
    ],
  },
  {
    id: 'gates',
    level: 'L1',
    title: '軟體模擬邏輯閘與 16K RAM',
    n2tRef: 'Proj 01–03 · NAND → ALU & RAM16K',
    modernRef: 'HDL / Verilog / EDA 模擬驗證 / SRAM',
    visualKey: 'gates',
    color: '#06b6d4',
    rgb: [6, 182, 212],
    summary:
      '不急著焊死實體線路，而是用軟體模擬器「三思而後行」。從單一顆 NAND 萬用閘出發，電路走線層層組合出邏輯閘、ALU 與時序 DFF，最終點亮可持久記憶的 16K RAM 矩陣。',
    takeaway: '用軟體先行驗證硬體，讓試錯成本歸零，邏輯閘成為我們的精密零件。',
    artifacts: [
      { label: 'Ch01 邏輯閘', type: 'code', path: 'tree/main/01' },
      { label: 'ALU.hdl', type: 'code', path: 'blob/main/02/ALU.hdl' },
      { label: 'RAM16K.hdl', type: 'code', path: 'blob/main/03/b/RAM16K.hdl' },
    ],
  },
  {
    id: 'cpu',
    level: 'L2',
    title: 'Hack CPU：會聽懂指令的能量核心',
    n2tRef: 'Proj 04–05 · Hack CPU (A / D / M) & PC',
    modernRef: 'RISC-V / ARM / x86-64 微架構核心',
    visualKey: 'cpu',
    color: '#3b82f6',
    rgb: [59, 130, 246],
    summary:
      '將 ALU 與 A（定址）、D（運算）、M（記憶）三座能量暫存器接上高速匯流排。每個時脈週期同步解讀 16-bit 二進位訊號，完成取指、運算與跳躍，冷硬的矽片從此能聽懂指令。',
    takeaway: '通用計算機的關鍵，是把「行為」從固定接線解放為可替換的指令流。',
    artifacts: [
      { label: 'CPU 架構圖', type: 'demo', href: '../05/CPU_LogicPicture.jpg' },
      { label: 'CPU.hdl', type: 'code', path: 'blob/main/05/CPU.hdl' },
      { label: 'Computer.hdl', type: 'code', path: 'blob/main/05/Computer.hdl' },
    ],
  },
  {
    id: 'asm',
    level: 'L3',
    title: '自製 Assembler：機器碼轉人話的稜鏡',
    n2tRef: 'Proj 06 · 兩階段組譯器與符號表',
    modernRef: 'GNU as / LLVM MC / 機器碼生成層',
    visualKey: 'asm',
    color: '#10b981',
    rgb: [16, 185, 129],
    summary:
      '手寫 0 與 1 既痛苦又脆弱。我們親手打造 Assembler 稜鏡：掃描標籤建立符號表，將人類可讀的 @SCREEN、D=M、0;JMP 精準折射為 Hack CPU 執行的 16-bit 二進位機器碼。',
    takeaway: '第一次「寫程式來造寫程式的工具」——不再被底層原始格式綁架。',
    artifacts: [
      { label: 'assembler.py', type: 'code', path: 'blob/main/06/assembler.py' },
      { label: 'Fill.asm', type: 'code', path: 'blob/main/04/fill/Fill.asm' },
      { label: 'mult.asm', type: 'code', path: 'blob/main/04/mult/mult.asm' },
    ],
  },
  {
    id: 'vm',
    level: 'L4',
    title: '自製 VM Translator：堆疊機抽象橋樑',
    n2tRef: 'Proj 07–08 · Stack Machine & Call Frames',
    modernRef: 'JVM / WebAssembly (Wasm) / Bytecode',
    visualKey: 'vm',
    color: '#8b5cf6',
    rgb: [139, 92, 246],
    summary:
      '在組語之上建立跨硬體的堆疊式虛擬機：push 7、push 8 落入 Stack，執行 add 碰撞融合為 15 再 pop 飛升。搭配 LCL / ARG 呼叫框協定，複雜遞迴也能規律轉譯為精煉組語。',
    takeaway: '中介抽象層讓上層創意與底層硬體徹底解耦，成為現代跨平台基石。',
    artifacts: [
      { label: 'VM 互動模擬器', type: 'demo', href: '../08/visualizer.html' },
      { label: 'VM Translator (Ch08)', type: 'code', path: 'blob/main/08/vm_translator.py' },
      { label: 'Ch07 基礎版', type: 'code', path: 'blob/main/07/vm_translator.py' },
    ],
  },
  {
    id: 'compiler',
    level: 'L5',
    title: '編譯器與現代語言星系光譜',
    n2tRef: 'Proj 09–11 · Jack Compiler & AST',
    modernRef: 'C++ / Rust / Python / Lean 4',
    visualKey: 'compiler',
    color: '#ec4899',
    rgb: [236, 72, 153],
    summary:
      '透過詞法分析、語法剖析長出 AST 語法樹，再降維輸出 VM 指令。放眼現代語言光譜：C++/Rust 追求原生效能與安全、Python 解放表達力、Lean 更將程式推向數學形式證明。',
    takeaway: '看懂編譯管線，才能真正駕馭語言與 AI，而非盲目接受黑箱輸出。',
    artifacts: [
      { label: 'jack_compiler.py', type: 'code', path: 'blob/main/11/jack_compiler.py' },
      { label: 'AST 語法樹 XML', type: 'code', path: 'blob/main/10/Square/Main.xml' },
      { label: 'Pong (Jack)', type: 'code', path: 'tree/main/09/Pong' },
    ],
  },
  {
    id: 'os',
    level: 'L6',
    title: '簡易 OS：點亮像素與管理記憶體的管家',
    n2tRef: 'Proj 12 · Screen / Memory / Math / Sys',
    modernRef: 'Linux Kernel / POSIX / 堆積管理與驅動',
    visualKey: 'os',
    color: '#22c55e',
    rgb: [34, 197, 94],
    summary:
      '裸機不懂畫線，也不懂動態配置堆積記憶體。我們寫出 Jack OS 標準庫：驅動記憶體映射螢幕逐點掃描出經典 Pong 畫面，並以 Memory Heap 動態管理每一塊可用空間。',
    takeaway: '作業系統將裸露的硬體細節化為友善服務，讓應用生態得以綻放。',
    artifacts: [
      { label: 'Screen 繪圖測試 GIF', type: 'demo', href: '../12/ScreenTest/ScreenTestOutput.gif' },
      { label: 'Jack OS 原始碼', type: 'code', path: 'tree/main/12' },
      { label: 'Memory.jack', type: 'code', path: 'blob/main/12/Memory.jack' },
    ],
  },
  {
    id: 'html',
    level: 'L7',
    title: '瀏覽器渲染與眼前的無限 HTML 畫布',
    n2tRef: 'Capstone · DOM / Canvas 2D / 無限演化畫布',
    modernRef: 'Blink / Skia / GPU Composite / Web 平台',
    visualKey: 'html',
    color: '#38bdf8',
    rgb: [56, 189, 248],
    summary:
      'OS 之上綻放瀏覽器渲染管線，將復古點陣螢幕破框成 3D 無限延伸的現代網頁。你此刻眼前這個能正倒穿梭、即時互動的 HTML 門戶，正是從插座電流一路親手造出來的終點。',
    takeaway: '從被動使用工具與 AI，進化為理解底層並親手創造工具的造物者。',
    artifacts: [
      { label: '課程總入口首頁', type: 'demo', href: '../index.html' },
      { label: '本頁原始碼', type: 'code', path: 'tree/main/summary' },
      { label: '期中紀錄', type: 'code', path: 'blob/main/Midwork/README.md' },
    ],
  },
];
