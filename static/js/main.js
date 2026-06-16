// Global State
let appState = {
    releases: [],
    stats: {},
    lastUpdated: '',
    currentFilter: 'all',
    searchQuery: '',
    activeTweet: {
        text: '',
        date: '',
        type: '',
        link: ''
    }
};

// SVG Icons
const tweetIconSvg = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
</svg>`;

const linkIconSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
    <polyline points="15 3 21 3 21 9"></polyline>
    <line x1="10" y1="14" x2="21" y2="3"></line>
</svg>`;

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    spinnerIcon: document.getElementById('spinner-icon'),
    lastUpdatedBadge: document.getElementById('last-updated-badge'),
    searchInput: document.getElementById('search-input'),
    filterContainer: document.getElementById('filter-container'),
    releasesTimeline: document.getElementById('releases-timeline'),
    loadingState: document.getElementById('loading-state'),
    emptyState: document.getElementById('empty-state'),
    
    // Stats elements
    statTotal: document.getElementById('stat-total'),
    statFeature: document.getElementById('stat-feature'),
    statIssue: document.getElementById('stat-issue'),
    statBreaking: document.getElementById('stat-breaking'),
    statChange: document.getElementById('stat-change'),
    statCards: document.querySelectorAll('.stat-card'),
    
    // Modal elements
    tweetModal: document.getElementById('tweet-modal'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCounter: document.getElementById('char-counter'),
    progressCircle: document.getElementById('progress-circle'),
    copyTweetBtn: document.getElementById('copy-tweet-btn'),
    postTweetBtn: document.getElementById('post-tweet-btn'),
    
    // Toast Container
    toastContainer: document.getElementById('toast-container')
};

// Circular Progress Configuration
const progressRadius = 14;
const progressCircumference = 2 * Math.PI * progressRadius;

// Initialize circular progress bar
if (elements.progressCircle) {
    elements.progressCircle.style.strokeDasharray = `${progressCircumference} ${progressCircumference}`;
    elements.progressCircle.style.strokeDashoffset = progressCircumference;
}

// App Initialization
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
    // Refresh action
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search input typing
    elements.searchInput.addEventListener('input', (e) => {
        appState.searchQuery = e.target.value.toLowerCase();
        renderTimeline();
    });
    
    // Category pills filter
    elements.filterContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');
        
        appState.currentFilter = pill.getAttribute('data-filter');
        updateStatsCardSelection(appState.currentFilter);
        renderTimeline();
    });
    
    // Stats dashboard cards acting as filters too!
    elements.statCards.forEach(card => {
        card.addEventListener('click', () => {
            const filterType = card.getAttribute('data-type');
            let targetFilter = 'all';
            if (filterType === 'Total') targetFilter = 'all';
            else targetFilter = filterType;
            
            // Sync with pill active classes
            document.querySelectorAll('.filter-pill').forEach(btn => {
                if (btn.getAttribute('data-filter') === targetFilter) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
            
            appState.currentFilter = targetFilter;
            updateStatsCardSelection(targetFilter);
            renderTimeline();
        });
    });
    
    // Modal close actions
    elements.modalCloseBtn.addEventListener('click', closeTweetModal);
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) closeTweetModal();
    });
    
    // Modal text changes & progress ring updates
    elements.tweetTextarea.addEventListener('input', updateCharCount);
    
    // Tweet composer copy & share
    elements.copyTweetBtn.addEventListener('click', copyTweetToClipboard);
    elements.postTweetBtn.addEventListener('click', shareToX);
}

// Update active selection highlighting on stats cards
function updateStatsCardSelection(filter) {
    elements.statCards.forEach(card => {
        const type = card.getAttribute('data-type');
        if ((filter === 'all' && type === 'Total') || (filter === type)) {
            card.classList.add('active-filter');
        } else {
            card.classList.remove('active-filter');
        }
    });
}

// Fetch Release Notes
async function fetchReleases(forceRefresh = false) {
    setLoading(true);
    if (forceRefresh) {
        elements.spinnerIcon.classList.add('spinning');
        elements.refreshBtn.disabled = true;
    }
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch release notes from API');
        
        const data = await response.json();
        
        appState.releases = data.releases || [];
        appState.stats = data.stats || {};
        appState.lastUpdated = data.last_updated || '';
        
        updateStatsDashboard();
        updateLastUpdatedTime();
        renderTimeline();
        
        if (forceRefresh) {
            showToast('Successfully refreshed release notes from Google Cloud!', 'success');
        }
    } catch (error) {
        console.error(error);
        showToast(`Error: ${error.message}`, 'error');
    } finally {
        setLoading(false);
        elements.spinnerIcon.classList.remove('spinning');
        elements.refreshBtn.disabled = false;
    }
}

// Toggle loading state visibility
function setLoading(isLoading) {
    if (isLoading) {
        elements.loadingState.classList.remove('hidden');
        elements.releasesTimeline.classList.add('hidden');
        elements.emptyState.classList.add('hidden');
    } else {
        elements.loadingState.classList.add('hidden');
    }
}

// Update stats count elements
function updateStatsDashboard() {
    const counts = appState.stats.types || {};
    
    elements.statTotal.innerText = appState.stats.total_updates || 0;
    elements.statFeature.innerText = counts['Feature'] || 0;
    elements.statIssue.innerText = counts['Issue'] || 0;
    elements.statBreaking.innerText = counts['Breaking'] || counts['Deprecation'] || 0;
    
    // Combine Change, Changed, etc.
    const changeCounts = (counts['Change'] || 0) + (counts['Changed'] || 0);
    elements.statChange.innerText = changeCounts;
}

// Update header "last updated" badge
function updateLastUpdatedTime() {
    if (!appState.lastUpdated) return;
    
    try {
        const date = new Date(appState.lastUpdated);
        const formatted = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        elements.lastUpdatedBadge.innerText = `Last Refreshed: ${formatted}`;
    } catch (e) {
        elements.lastUpdatedBadge.innerText = 'Updated Just Now';
    }
}

// Render filtered release list
function renderTimeline() {
    const timeline = elements.releasesTimeline;
    timeline.innerHTML = '';
    
    let renderedCount = 0;
    
    appState.releases.forEach(release => {
        // Filter updates in this entry
        const filteredUpdates = release.updates.filter(update => {
            const matchesFilter = appState.currentFilter === 'all' || update.type === appState.currentFilter;
            const matchesSearch = update.text.toLowerCase().includes(appState.searchQuery) || 
                                  update.type.toLowerCase().includes(appState.searchQuery) ||
                                  release.date.toLowerCase().includes(appState.searchQuery);
            return matchesFilter && matchesSearch;
        });
        
        if (filteredUpdates.length === 0) return;
        
        renderedCount++;
        
        // Create timeline item
        const item = document.createElement('div');
        item.className = 'timeline-item';
        
        // Header
        const header = document.createElement('div');
        header.className = 'timeline-date-header';
        header.innerHTML = `
            <span>${release.date}</span>
            <a href="${release.link}" target="_blank" rel="noopener noreferrer" class="timeline-link" title="Open official release notes page">
                ${linkIconSvg}
            </a>
        `;
        
        const marker = document.createElement('div');
        marker.className = 'timeline-marker';
        
        const cardsContainer = document.createElement('div');
        cardsContainer.className = 'timeline-cards';
        
        // Individual update cards
        filteredUpdates.forEach(update => {
            const card = document.createElement('div');
            card.className = 'release-card';
            
            // Add custom color property based on category
            const typeLower = update.type.toLowerCase();
            let typeColor = 'var(--color-fallback)';
            if (typeLower.includes('feature')) typeColor = 'var(--color-feature)';
            else if (typeLower.includes('issue')) typeColor = 'var(--color-issue)';
            else if (typeLower.includes('breaking') || typeLower.includes('deprecat')) typeColor = 'var(--color-breaking)';
            else if (typeLower.includes('change')) typeColor = 'var(--color-change)';
            else if (typeLower.includes('announce')) typeColor = 'var(--color-announcement)';
            
            card.style.setProperty('--type-color', typeColor);
            
            const badgeClass = `badge-${update.type.toLowerCase().includes('feature') ? 'feature' : 
                               update.type.toLowerCase().includes('issue') ? 'issue' : 
                               (update.type.toLowerCase().includes('breaking') || update.type.toLowerCase().includes('deprecat')) ? 'breaking' : 
                               update.type.toLowerCase().includes('change') ? 'change' : 
                               update.type.toLowerCase().includes('announce') ? 'announcement' : 'fallback'}`;
            
            // Assemble card layout
            card.innerHTML = `
                <div class="card-header">
                    <span class="badge ${badgeClass}">${update.type}</span>
                </div>
                <div class="card-content">${update.html}</div>
                <div class="card-actions">
                    <button class="btn btn-secondary btn-icon tweet-btn" data-type="${update.type}" data-date="${release.date}" data-link="${release.link}">
                        ${tweetIconSvg}
                        <span>Tweet Update</span>
                    </button>
                </div>
            `;
            
            // Add tweet click listener
            const tweetBtn = card.querySelector('.tweet-btn');
            tweetBtn.addEventListener('click', () => {
                openTweetComposer(update.text, release.date, update.type, release.link);
            });
            
            cardsContainer.appendChild(card);
        });
        
        item.appendChild(marker);
        item.appendChild(header);
        item.appendChild(cardsContainer);
        timeline.appendChild(item);
    });
    
    if (renderedCount === 0) {
        timeline.classList.add('hidden');
        elements.emptyState.classList.remove('hidden');
    } else {
        timeline.classList.remove('hidden');
        elements.emptyState.classList.add('hidden');
    }
}

// Open Tweet Composer Modal
function openTweetComposer(text, date, type, link) {
    appState.activeTweet = { text, date, type, link };
    
    // Create draft tweet
    const formattedDate = date;
    const cleanType = type;
    const hashtagStr = " #BigQuery #GoogleCloud";
    
    // Twitter/X shortens all links to 23 characters, so budget 23 chars for the link
    const linkLength = 23;
    const overhead = `BigQuery Update (${formattedDate}) - ${cleanType}:\n\n\n${hashtagStr}`.length + linkLength;
    const maxTextLength = 280 - overhead;
    
    // Truncate original description text if it goes over
    let draftText = text;
    if (draftText.length > maxTextLength) {
        draftText = draftText.substring(0, maxTextLength - 3) + "...";
    }
    
    const draftTweetText = `BigQuery Update (${formattedDate}) - ${cleanType}:\n${draftText}\n\nLink: ${link}${hashtagStr}`;
    
    elements.tweetTextarea.value = draftTweetText;
    updateCharCount();
    
    elements.tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Lock background scrolling
}

// Close Tweet Composer Modal
function closeTweetModal() {
    elements.tweetModal.classList.add('hidden');
    document.body.style.overflow = '';
}

// Update Character count & Circular progress
function updateCharCount() {
    const text = elements.tweetTextarea.value;
    const len = text.length;
    const remaining = 280 - len;
    
    elements.charCounter.innerText = remaining;
    
    if (remaining < 0) {
        elements.charCounter.style.color = '#ef4444';
        elements.postTweetBtn.disabled = true;
    } else if (remaining <= 20) {
        elements.charCounter.style.color = '#f59e0b';
        elements.postTweetBtn.disabled = false;
    } else {
        elements.charCounter.style.color = 'var(--text-secondary)';
        elements.postTweetBtn.disabled = false;
    }
    
    // Update progress ring
    const percent = Math.min(len / 280, 1);
    const strokeDashoffset = progressCircumference - (percent * progressCircumference);
    elements.progressCircle.style.strokeDashoffset = strokeDashoffset;
    
    // Update ring color dynamically
    if (remaining < 0) {
        elements.progressCircle.style.stroke = '#ef4444'; // Red
    } else if (remaining <= 20) {
        elements.progressCircle.style.stroke = '#f59e0b'; // Orange/Amber
    } else {
        elements.progressCircle.style.stroke = '#1d9bf0'; // Twitter Blue
    }
}

// Copy Tweet text to Clipboard
async function copyTweetToClipboard() {
    const text = elements.tweetTextarea.value;
    try {
        await navigator.clipboard.writeText(text);
        showToast('Tweet copied to clipboard!', 'success');
    } catch (err) {
        // Fallback for older browsers
        try {
            elements.tweetTextarea.select();
            document.execCommand('copy');
            showToast('Tweet copied to clipboard!', 'success');
        } catch (e) {
            showToast('Failed to copy text', 'error');
        }
    }
}

// Open Twitter web intent
function shareToX() {
    const text = elements.tweetTextarea.value;
    const urlEncoded = encodeURIComponent(text);
    const xShareUrl = `https://twitter.com/intent/tweet?text=${urlEncoded}`;
    window.open(xShareUrl, '_blank', 'noopener,noreferrer');
}

// Toast Notifications
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerText = message;
    
    elements.toastContainer.appendChild(toast);
    
    // Auto remove toast after 3.5s
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease-out forwards';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3500);
}
