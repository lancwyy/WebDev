# Ch6 練習參考解答

## 練習 1

輸出：**A D F C E B G J I H**（以 Node 22 連續執行 30 次結果都相同）

- A、D、F：同步程式。`async` 函式在第一個 `await` 之前是**同步執行**的，所以 D 緊接在 A 之後。
- C、E：Promise 微任務。`.then` 先排隊（C），`await null` 之後的部分接著排隊（E）。微任務在計時器之前全部清空。
- B：計時器階段。B 的 callback 裡才開始讀檔。
- G：讀檔完成的 I/O callback。
- J：G 執行完立刻清空微任務。
- I 在 H 前：在 I/O callback 裡，下一個階段就是 check（`setImmediate`），計時器要等下一輪。

注意：
- 讀檔刻意放在計時器 B 的 callback 裡。若把 `setTimeout(0)` 與 `fs.readFile` 都放在最外層，兩者先後不固定（實測 8 次中有 1 次不同）。

## 練習 2

見 `ex2-cjs-to-esm/`。
重點：
- package.json 加 `"type": "module"`
- `module.exports = Cart` → `export default class Cart`
- `module.exports.withTax` → `export function withTax`
- `__dirname` → `import.meta.dirname`（或 `fileURLToPath(import.meta.url)` 寫法）
- `require('./utils')` → `import Cart, { withTax, dataDir } from './utils.js'`（要有副檔名，default 在前）

執行結果：`126 105 <路徑>/data`

## 練習 3

1. 會　2. 不會　3. 會　4. 不會　5. 不會（`^0.x` 只允許同一個 MINOR）　6. 不會（精確版本）　7. **3.0.0**

## 練習 4–6

見各資料夾的 `server.js`。

練習 5 實測：`/../secret.env` 與 `/%2e%2e/secret.env` 會先被 `URL` 正規化成 `/secret.env`，回 404；`/..%2fsecret.env` 解碼後會穿出 `public/`，由 `startsWith` 檢查擋下，回 403。
可拿掉檢查再試一次，觀察秘密檔被讀出來。

練習 6 討論題：
兩個 POST 若同時讀到舊陣列，後寫入的會覆蓋先寫入的，造成留言遺失。
Node 雖然是單執行緒，但 await readNotes() 和 await fs.writeFile() 之間會讓出執行權，兩個請求可以交錯執行：
請求 1：讀出 [a]          → 加上 b → 寫回 [a, b]
請求 2：     讀出 [a]     → 加上 c →          寫回 [a, c]   ← b 不見了
這叫 lost update。根本原因是「讀出整份 → 在程式裡修改 → 寫回整份」，中間沒有任何保護。

同一毫秒的兩筆請求也會得到相同 id，可改用 `crypto.randomUUID()`。

比較好的解法是使用資料庫，因為:
只新增一列，不重寫整份資料。INSERT INTO notes (text) VALUES (?) 是一個獨立操作，兩個請求各插入一列，彼此不會覆蓋，本來就沒有「讀出舊陣列」這一步。

* 單一語句是原子的（A），並發的交易彼此隔離（I）。 
* 資料庫內部用 lock 或 MVCC 確保兩個 INSERT 不會互相弄壞資料。
* id 由資料庫產生。 
* auto-increment 或 UUID 由資料庫原子地配發，不會像 Date.now() 那樣撞號。

注意: 如果在程式裡寫成「SELECT 出數值 → 在 JS 裡加 1 → UPDATE 寫回」，一樣會發生 lost update。正確做法是把整件事交給資料庫一次完成，例如 UPDATE ... SET count = count + 1，或包在交易（transaction）裡。
