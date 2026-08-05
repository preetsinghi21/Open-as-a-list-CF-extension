# Open as a List - Codeforces Chrome Extension

**Open as a List** (Codeforces Problem Pack) is a lightweight, high-performance Manifest V3 Chrome Extension designed specifically for competitive programmers and technical interview candidates. It empowers you to transform any Codeforces problemset, contest, or group practice page into a unified, distraction-free **single-page problem document**, mirroring the classic *"Complete problemset"* experience.

---

## Why Open as a List?
When practicing virtual contests, training sets, or topic problem lists on Codeforces, repeatedly clicking back and forth between problem pages slows down your workflow. **Open as a List** compiles all problem statements from your active view into a seamless reading environment, complete with local caching, instant search, and export utilities—while preserving Codeforces' minimalist aesthetic and typography.

---

## Key Features

### 1. Native Codeforces Visual Language
* **Zero UI Clutter:** No floating widgets, intrusive popups, or dashboard cards.
* **Native Entry Point:** Simply attaches a discreet, classic Codeforces blue text link `[ Show as List ]` right next to the **Problems** heading above any problem table.
* **Authentic Typography:** Uses native Codeforces CSS, borders, margins, and font stacks (Verdana/Arial) so it feels like a built-in feature.

### 2. High-Performance Reader & Local Caching
* **Controlled Concurrency:** Automatically fetches problem statements asynchronously without freezing Chrome or hitting network rate limits.
* **IndexedDB Offline Caching:** Once a problem statement is viewed once, it is stored instantly in local database caches for sub-millisecond loading on future opens.
* **Progressive Rendering:** Problems appear in strict sequence (`A -> B -> C` or `#1 -> #N`) as they download, with real-time progress feedback.

### 3. Competitive Programmer Tools
* **Interactive Sample Test Highlights:** Hover over any line in a sample Test Input or Output, and both corresponding input and output lines simultaneously highlight in authentic Codeforces yellow (`#fef1a7`).
* **One-Click Sample Copying:** Native `Copy` button injected into sample test headers for instant copying to your local clipboard.
* **Problem Metadata Row:** Displays Tag pills, Problem Rating (`*1600`), and a visual green verification (`✓ Solved`) if you have previously accepted submissions for that problem.
* **Vim-Style Keyboard Navigation:**
  * **`j` / `k`:** Smoothly jump down/up to the next or previous problem statement.
  * **`[` / `]`:** Instant collapse or expand of the currently focused problem statement.
  * **`/` or `Ctrl+F` / `Cmd+F`:** Jump straight to inline search.

### 4. Instant Search & Multi-Format Export
* **Fast Inline Search:** Highlights search terms across problem descriptions instantly; use `Enter` / `Shift+Enter` to cycle through matches.
* **Offline Export Options:**
  * **Copy All:** Copies all problems as formatted Rich HTML or clean plain text directly to your clipboard.
  * **Standalone HTML:** Downloads a self-contained `.html` file with all CSS embedded—perfect for airplane or offline practice.
  * **Markdown (`.md`):** Automatically converts statements, LaTeX equations, tables, and code blocks into clean Markdown for Notion, GitHub, or local notes.
  * **TXT & PDF:** Generate clean plain text files or trigger a print-optimized PDF layout.
* **MathJax Support:** Fully bundled with MathJax 3 to format all TeX equations (`$$$`) locally without external CDN dependencies.

---

## 🛠️ Step-by-Step Installation Guide (Free / No Web Store Needed!)

Because this extension uses Chrome's developer mode, **you can install and run it completely free forever** without requiring an upload to the official Chrome Web Store! It works on **Google Chrome**, **Brave**, **Microsoft Edge**, and any Chromium-based browser.

### Step 1: Download or Clone the Repository
1. Click the green **`<> Code`** button on this GitHub page and select **Download ZIP**, or run in your terminal:
   ```bash
   git clone https://github.com/preetsinghi21/Open-as-a-list-CF-extension.git
   ```
2. If you downloaded the ZIP file, **extract (unzip) it** to a stable folder on your computer (e.g., `Documents/Open-as-a-list-CF-extension`).

### Step 2: Open Chrome Extension Management
1. Open Google Chrome (or your Chromium browser).
2. Type the following into your address bar and press Enter:
   ```
   chrome://extensions/
   ```
3. In the top-right corner of the extensions page, **turn on the switch for "Developer mode"**.

### Step 3: Load the Unpacked Extension
1. Once Developer mode is on, a new button titled **"Load unpacked"** will appear in the top-left toolbar. Click it.
2. Browse to and select the extracted `Open-as-a-list-CF-extension` folder (the folder containing `manifest.json`).
3. Click **Select Folder** (or **Open**).

  **You're done!** The extension icon will now appear in your browser, and it is actively listening for Codeforces pages.

---

## 📖 How to Use on Codeforces

1. Navigate to any problemset page on Codeforces, such as:
   * **Main Problemset:** [https://codeforces.com/problemset](https://codeforces.com/problemset)
   * **Contests:** [https://codeforces.com/contests](https://codeforces.com/contests)
   * **Custom Group & Practice Rounds:** Any table displaying Codeforces problems!
2. Look above the problem table, right next to the **Problems** heading. You will see a native blue link:
   ```
   Problems    [ Show as List ]
   ```
3. Click **`[ Show as List ]`**.
4. A new tab will instantly open, fetching and compiling all problems into your clean reading view!

---

## Contributing & Customization
Feel free to fork this repository and customize styles or keyboard shortcuts to fit your workflow!
- **Core Content Scripts:** Located in `content/content.js` and `content/content.css`.
- **Reader Interface:** Located in `list/list.html`, `list/list.css`, and associated modular scripts (`queue.js`, `db.js`, `search.js`, `export.js`).
- **Icons:** Automatically built using vanilla Python via `icons/generate_icons.py`.

---
*Built with love by competitive programmer, for competitive programmers.*

it will look like this after installing:-
<img width="1236" height="635" alt="image" src="https://github.com/user-attachments/assets/200aa526-27fc-4b92-9ba4-1f5a159cd1d7" />
click on list 
<img width="1069" height="920" alt="image" src="https://github.com/user-attachments/assets/884ed66b-cec2-4d6d-b482-3f75a1f5e2b0" />
this is what you will see , hope you take a good use of it 

