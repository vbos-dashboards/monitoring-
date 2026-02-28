# Household Income & Expenditure Survey Dashboard

Static dashboard for **Survey Solutions** household income and expenditure data. Shows **surveys conducted** (national, by province, headquarters, supervisor, team, interviewer, EA) and **income/expenditure** charts. All processing runs in the browser; no server required.

## Run locally

Open `index.html` in a browser, or serve the folder locally:

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .

# Then open http://localhost:8080
```

If you open `index.html` as a file (`file:///...`), the sample data will load from `data/sample_export.csv`. For uploads and “Load sample data” everything works without a server.

## Configuration

Edit **`js/config.js`** to customize behavior.

| Option | Description |
|--------|-------------|
| `appTitle` | Page title (optional). |
| `sampleDataUrl` | URL (relative to `index.html`) of CSV/TAB to load on first visit. Set to `''` to disable auto-load. |
| `columnOverrides` | Force which column to use for each dimension. Use when your export uses different variable names. |

### Column overrides

If your Survey Solutions export uses different column names, set them in `config.js`:

```javascript
columnOverrides: {
  province: 'Province_Name',      // exact column header in your file
  headquarters: 'HQ',
  supervisor: '__supervisor__Id',
  team: '__team__Id',
  interviewer: '__interviewer__Id',
  ea: 'ea_code'
}
```

Leave a value as `''` to use auto-detection. Auto-detection looks for names like `province`, `supervisor`, `team`, `interviewer`, `ea_code`, `headquarters`, etc.

## Data format

- **TAB**: Survey Solutions tab-delimited export (`.tab` or `.txt`).
- **CSV**: Comma-separated (`.csv`).

Expected structure: one row per completed interview/household. Columns can include:

- **Surveys conducted**: `province`, `headquarters`, `supervisor`, `team`, `interviewer`, `ea_code` (or similar).
- **Income/expenditure**: numeric columns such as `total_income`, `total_expenditure`, `food_expenditure`, etc.

## Publish to GitHub Pages

1. **Clone the repo**
   ```bash
   git clone https://github.com/vbos-dashboards/monitoring-.git
   cd monitoring-
   ```

2. **Ensure the repo contains** (this project already has these):
   ```
   monitoring-/
   ├── index.html
   ├── css/style.css
   ├── js/app.js
   ├── js/config.js
   ├── data/sample_export.csv
   ├── .nojekyll
   └── README.md
   ```

3. **Commit and push**
   ```bash
   git add .
   git commit -m "Household survey dashboard"
   git push origin main
   ```

4. **Enable GitHub Pages**  
   **Settings → Pages** → Source: **Deploy from a branch** → Branch: **main** → Folder: **/ (root)** → Save.

5. **Open**  
   **https://vbos-dashboards.github.io/monitoring-**/

## Usage

- **Upload** one or more TAB or CSV files via the sidebar (or drag and drop).
- **Load sample data** to explore without your own file.
- If `sampleDataUrl` is set in `config.js`, that file is loaded automatically on first visit.
- In the sidebar, choose **income**, **expenditure**, and **group by** columns, then click **Apply**.

## Hierarchy (Surveys conducted)

- **National total**: all surveys.
- **By province**: geographic breakdown.
- **By headquarters** → **By supervisor** (oversees 1+ teams of interviewers) → **By team** → **By interviewer** → **By EA**.

Breakdowns appear only when the dashboard finds a matching column in your data (or when you set `columnOverrides` in `config.js`).
