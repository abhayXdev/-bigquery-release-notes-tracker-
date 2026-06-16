# BigQuery Release Notes Tracker

A sleek, premium web application built with Python Flask and plain vanilla HTML, JavaScript, and CSS. It fetches the Google Cloud BigQuery Release Notes feed in real-time, displays them in a gorgeous timeline interface, allows filtering and searching, and enables you to customize and share any release note directly to X / Twitter.

## Features

- **Real-Time XML Parsing**: Connects to the official Google Cloud BigQuery Release Notes feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) and parses it on-demand.
- **Smart Caching**: Implements a local file-based cache to minimize network overhead and ensure fast load times, with manual force-refresh functionality.
- **Dynamic Stats Dashboard**: Showcases current counts for different types of releases (Features, Issues, Breaking changes, General changes).
- **Search & Filters**: Quickly search release notes by keyword or filter them by category (Features, Issues, Breaking changes, General changes, Announcements).
- **Tweet Composer Modal**: A customized social-sharing composer containing:
  - Auto-drafted and pre-truncated tweet content with official release links and hashtags.
  - An interactive textarea for custom edits.
  - A real-time circular character counter matching X's layout, complete with warning states and sharing intent links.
- **High-End UI / Design**:
  - Beautiful glassmorphic components using a custom dark theme.
  - Custom timeline and scrollbars.
  - Subtle interactive micro-animations and hover transitions.
  - Mobile-responsive layout.

## Tech Stack

- **Backend**: Python Flask, Requests, BeautifulSoup4 (for parsing XML/HTML).
- **Frontend**: Vanilla HTML5, Vanilla CSS3 (custom variables, keyframes, transitions), Vanilla JavaScript (ES6+).
- **Icons**: Inline SVG graphics for instant rendering.

## Setup and Running

1. **Navigate to the project directory**:
   ```bash
   cd bq-releases-notes
   ```

2. **Create and activate a virtual environment**:
   - **Windows (PowerShell)**:
     ```powershell
     python -m venv .venv
     .venv\Scripts\Activate.ps1
     ```
   - **macOS/Linux**:
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the Flask application**:
   ```bash
   python app.py
   ```

5. **Access the application**:
   Open your browser and navigate to: [http://127.0.0.1:5000](http://127.0.0.1:5000)

## Project Structure

- `app.py`: Contains the Flask server, caching logic, XML parsing, and the REST API endpoints.
- `requirements.txt`: Lists Python dependencies.
- `templates/`:
  - `index.html`: Main page layout, HTML layout, and modal components.
- `static/`:
  - `css/style.css`: Design theme, variables, responsiveness, and animations.
  - `js/main.js`: Main frontend logic, DOM rendering, search/filters, and Twitter Web Intent integration.
