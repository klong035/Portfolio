# Dynamic Spreadsheet-Powered Portfolio Website

This is a single-page portfolio website designed with a **minimalist, premium designer aesthetic** matching your visual guide (`imagestyle.png`). 

It is fully powered by **Google Sheets** (or any Excel/spreadsheet API). When you update your spreadsheet, the website's content, titles, dates, descriptions, links, and images update **instantly** without needing to write any code or redeploy!

---

## 🚀 How to Setup and Connect Your Google Sheet

Follow these simple steps to link your Google Sheet:

### Step 1: Prepare Your Google Sheet
1. Create a new **Google Sheet**.
2. Set up the exact column headers in the **first row** (Column A through F):
   
   | Column A | Column B | Column C | Column D | Column E | Column F |
   | :--- | :--- | :--- | :--- | :--- | :--- |
   | **Title** | **Year** | **Description** | **ImageUrl** | **Featured** | **Link** |
   
3. Fill in your projects below the headers. 
   - **Title**: The name of the project (e.g. `Embrace the Itch`).
   - **Year**: The project year (e.g. `2026`).
   - **Description**: Sponsoring institution, client, or details (e.g. `Nanyang Technological University, School of Art Design and Media`).
   - **ImageUrl**: Public link to an image. You can upload images to Google Drive (get direct link), Unsplash, Imgur, or use local paths.
   - **Featured**: Type `TRUE` for exactly **one** project (this will put it in the big Hero section at the top). Type `FALSE` for all other projects (they will be displayed in the 2-column grid).
   - **Link**: Any URL where visitors should go when clicking on the project (e.g. your Behance, Medium, or GitHub project page). Use `#` if you don't have a link yet.
   - **Optional Advanced Accordion Columns (Up to 3 Sections)**:
     To display interactive detail dropdowns (like multiple devices or process phases), you can add up to 3 accordion sections by creating these columns:
     - `Section1Title`, `Section1Text`, `Section1Image`
     - `Section2Title`, `Section2Text`, `Section2Image`
     - `Section3Title`, `Section3Text`, `Section3Image`

---

### Step 2: Publish Your Sheet to the Web
To make Google Sheet data readable by JavaScript without requiring complex API credentials or passwords, publish it as a public CSV:

1. In your Google Sheet, click **File** (top left) ➔ **Share** ➔ **Publish to the web**.
2. Under the **Link** tab:
   - Change "Entire Document" to your specific sheet (e.g., **Sheet1**).
   - Change "Web page" to **Comma-separated values (.csv)**.
3. Click **Publish** and confirm.
4. **Copy the generated link** (it looks like `https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?output=csv`).

---

### Step 3: Insert Your Link in the Code
1. Open the **`main.js`** file.
2. Find the placeholder variable at the top:
   ```javascript
   const apiEndpoint = "";
   ```
3. Paste your copied URL inside the double quotes:
   ```javascript
   const apiEndpoint = "https://docs.google.com/spreadsheets/d/e/2PACX-1v.../pub?output=csv";
   ```
4. Save the file and refresh your browser. Your website is now fully connected! 🎉

---

## 🎨 Visual Features & Aesthetics
- **Branding Header:** Elegant left-aligned box matching the `Klong` signature card style.
- **Dynamic Grid Cards:** Minimal sand/beige background containers (`#d1cfc9`) that house your project artwork and titles.
- **Interactive Feedback:** Fine-tuned hover animations where cards lift and zoom smoothly.
- **Pulsing Loading Skeletons:** Premium CSS-animated loading states display while your spreadsheet is being fetched.
- **Zero-Dependency Fallbacks:** If the spreadsheet link is empty, or if your spreadsheet goes offline, the website automatically loads a stunning offline preview containing the exact projects from your reference image (`imagestyle.png`) with beautiful procedurally generated minimal SVGs!

The spreadsheet data connection is successful, but we need to restructure the architecture and fix a few data-mapping bugs. Please update index.html, style.css, and main.js based on these exact rules:

1. HOMEPAGE GRID CLEANUP: The project grid cards on the main page should ONLY show the project Title (e.g., "Objects for the Moment") and nothing else. Remove the Year and Description from the preview cards entirely.
2. TITLE BUG: Fix the card text mapping. Currently, it is pulling a random sentence from the description paragraph and using it as the title header. Make sure the large text strictly maps to the 'Title' column string from our CSV.
3. DETAILED SUB-PAGES: Modify main.js so that clicking on a project card opens a clean, full-screen detail view (or a dedicated section/modal) that houses the comprehensive project breakdown: Title, Year, and the full Description text.
4. IMAGE FIX: The images are showing "Image Unavailable". This is because standard Google Drive sharing links (drive.google.com/file/d/...) don't point directly to the raw image data file. Update the main.js file to automatically detect Google Drive sharing URLs and convert them into direct-download endpoints (replacing '/file/d/[ID]/view?usp=sharing' with '/uc?export=view&id=[ID]') so the browser can load them natively.
