/**
 * Shared utility functions for Track Command applications.
 * Used by index.html, index2.html, and adhoc.html.
 */

/** Parse "HH:MM" or "HH:MM:SS" to total seconds since midnight. */
function timeToSeconds(timeStr) {
    if (!timeStr) return 0;
    const parts = timeStr.split(':');
    return (parseInt(parts[0] || 0) * 3600) + (parseInt(parts[1] || 0) * 60) + parseInt(parts[2] || 0);
}

/**
 * Format a duration in seconds as "MM:SS" or "HH:MM:SS".
 * Negative values render with a "+" prefix (e.g. "+01:30" = 1m30s past).
 */
function formatCountdown(seconds) {
    const isNeg = seconds < 0;
    const abs = Math.abs(seconds);
    const h = Math.floor(abs / 3600);
    const m = Math.floor((abs % 3600) / 60);
    const s = abs % 60;
    const str = h > 0
        ? `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
        : `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return isNeg ? `+${str}` : str;
}

/** Format milliseconds as "M:SS". */
function formatTimeMs(ms) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Get current time-of-day in seconds since midnight.
 * @param {string} [debugTime] - Override time string (e.g. "08:30").
 * @param {number} [offset=0] - Additional seconds offset (for debug tick advancement).
 */
function getCurrentTimeSeconds(debugTime, offset) {
    if (debugTime) return timeToSeconds(debugTime) + (offset || 0);
    const d = new Date();
    return (d.getHours() * 3600) + (d.getMinutes() * 60) + d.getSeconds();
}

/**
 * Format seconds-since-midnight as a 12-hour display clock.
 * @param {number} seconds
 * @param {boolean} [useHtml=false] - Wrap AM/PM in a styled <span>.
 */
function formatDisplayClock(seconds, useHtml) {
    let h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    const mStr = m.toString().padStart(2, '0');
    if (useHtml) {
        return `${h}:${mStr} <span style="font-size: 0.5em; color: #64748b;">${ampm}</span>`;
    }
    return `${h}:${mStr} ${ampm}`;
}

/** Format "HH:MM" as 12-hour string like "9:20 AM". */
function formatTime12Hr(timeStr) {
    let h = parseInt(timeStr.split(':')[0]);
    const m = timeStr.split(':')[1];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
}

/** Apply grid-N layout class to an element based on item count. */
function applyGridClass(gridEl, count) {
    gridEl.className = '';
    if (count <= 1) gridEl.classList.add('grid-1');
    else if (count === 2) gridEl.classList.add('grid-2');
    else gridEl.classList.add('grid-4');
}
