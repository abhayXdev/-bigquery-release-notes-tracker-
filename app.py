import os
import json
import xml.etree.ElementTree as ET
from datetime import datetime
import requests
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)
CACHE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "releases_cache.json")
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    print(f"Fetching feed from {FEED_URL}...")
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    response = requests.get(FEED_URL, headers=headers, timeout=15)
    response.raise_for_status()
    
    root = ET.fromstring(response.content)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = root.findall('atom:entry', ns)
    parsed_entries = []
    
    # Track stats
    stats = {
        'total_entries': len(entries),
        'total_updates': 0,
        'types': {}
    }
    
    for entry in entries:
        title = entry.find('atom:title', ns)
        date_text = title.text if title is not None else "Unknown Date"
        
        updated = entry.find('atom:updated', ns)
        updated_text = updated.text if updated is not None else ""
        
        link_elem = entry.find('atom:link', ns)
        link_href = link_elem.get('href') if link_elem is not None else ""
        
        content_elem = entry.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ""
        
        # Parse content HTML with BeautifulSoup
        soup = BeautifulSoup(content_html, 'html.parser')
        h3_elements = soup.find_all('h3')
        
        updates = []
        if not h3_elements:
            text_content = " ".join(soup.get_text().split()).strip()
            if text_content:
                update_type = "Announcement"  # Default fallback
                updates.append({
                    'type': update_type,
                    'html': content_html,
                    'text': text_content
                })
                stats['types'][update_type] = stats['types'].get(update_type, 0) + 1
                stats['total_updates'] += 1
        else:
            for h3 in h3_elements:
                update_type = h3.get_text().strip()
                sibling_htmls = []
                for sibling in h3.next_siblings:
                    if sibling.name == 'h3':
                        break
                    sibling_htmls.append(str(sibling))
                
                html_content = "".join(sibling_htmls).strip()
                text_content = BeautifulSoup(html_content, 'html.parser').get_text().strip()
                text_content = " ".join(text_content.split())
                
                updates.append({
                    'type': update_type,
                    'html': html_content,
                    'text': text_content
                })
                stats['types'][update_type] = stats['types'].get(update_type, 0) + 1
                stats['total_updates'] += 1
        
        # Try to parse and format date for sorting
        sort_date = ""
        try:
            # e.g., June 15, 2026
            dt = datetime.strptime(date_text, "%B %d, %Y")
            sort_date = dt.strftime("%Y-%m-%d")
        except Exception:
            try:
                # Fallback to updated timestamp
                # 2026-06-15T00:00:00-07:00
                dt = datetime.fromisoformat(updated_text)
                sort_date = dt.strftime("%Y-%m-%d")
            except Exception:
                sort_date = date_text

        parsed_entries.append({
            'date': date_text,
            'sort_date': sort_date,
            'updated': updated_text,
            'link': link_href,
            'updates': updates
        })
        
    # Sort entries by sort_date descending
    parsed_entries.sort(key=lambda x: x['sort_date'], reverse=True)
    
    cache_data = {
        'last_updated': datetime.now().isoformat(),
        'stats': stats,
        'releases': parsed_entries
    }
    
    # Save cache to file
    with open(CACHE_FILE, 'w', encoding='utf-8') as f:
        json.dump(cache_data, f, ensure_ascii=False, indent=2)
        
    return cache_data

def get_releases(force_refresh=False):
    if not force_refresh and os.path.exists(CACHE_FILE):
        try:
            # Check cache age - serve cached data if user didn't request a manual refresh
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                cache_data = json.load(f)
                
            # Parse cached date and check if it's too old (e.g. 1 hour)
            cached_time_str = cache_data.get('last_updated')
            if cached_time_str:
                cached_time = datetime.fromisoformat(cached_time_str)
                age = datetime.now() - cached_time
                if age.total_seconds() < 3600:  # 1 hour auto-cache
                    print("Serving from fresh cache...")
                    return cache_data
            
            # Try to fetch fresh feed, but fall back to cache on failure
            try:
                return fetch_and_parse_feed()
            except Exception as e:
                print(f"Failed to refresh feed automatically, serving older cache. Error: {e}")
                return cache_data
        except Exception as e:
            print(f"Error reading cache, refetching: {e}")
            
    return fetch_and_parse_feed()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def api_releases():
    refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        data = get_releases(force_refresh=refresh)
        return jsonify(data)
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
