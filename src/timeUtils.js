/**
 * Shared time utility functions used across Track Command pages.
 * Extracted from docs/index.html, docs/index2.html, and docs/adhoc.html.
 */

/**
 * Converts a "HH:MM" or "HH:MM:SS" time string to total seconds since midnight.
 * Used in index2.html and adhoc.html.
 */
function timeToSeconds(timeStr) {
  if (!timeStr) return 0;
  let parts = timeStr.split(':');
  return (parseInt(parts[0] || 0) * 3600) + (parseInt(parts[1] || 0) * 60) + parseInt(parts[2] || 0);
}

/**
 * Formats a countdown in seconds to a display string.
 * index2.html version: clamps negatives to "00:00".
 */
function formatCountdownClamped(seconds) {
  if (seconds < 0) return "00:00";
  let h = Math.floor(seconds / 3600);
  let m = Math.floor((seconds % 3600) / 60);
  let s = seconds % 60;
  if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/**
 * Formats a countdown in seconds to a display string.
 * adhoc.html version: negatives show with a "+" prefix (time elapsed past target).
 */
function formatCountdownSigned(seconds) {
  let isNeg = seconds < 0;
  let absSecs = Math.abs(seconds);
  let h = Math.floor(absSecs / 3600);
  let m = Math.floor((absSecs % 3600) / 60);
  let s = absSecs % 60;
  let timeStr = h > 0
    ? `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    : `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return isNeg ? `+${timeStr}` : timeStr;
}

/**
 * Formats total seconds since midnight as a 12-hour display clock.
 * Used in index2.html and adhoc.html.
 */
function formatDisplayClock(seconds) {
  let h = Math.floor(seconds / 3600);
  let m = Math.floor((seconds % 3600) / 60);
  let ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h ? h : 12;
  return { hours: h, minutes: m.toString().padStart(2, '0'), ampm };
}

/**
 * Formats milliseconds to "m:ss" countdown string.
 * Used in index.html (v24).
 */
function formatTime(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Formats a "HH:MM" time string to "h:MM AM/PM".
 * Used in adhoc.html.
 */
function formatTime12Hr(timeStr) {
  let h = parseInt(timeStr.split(':')[0]);
  let m = timeStr.split(':')[1];
  let ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h ? h : 12;
  return `${h}:${m} ${ampm}`;
}

module.exports = {
  timeToSeconds,
  formatCountdownClamped,
  formatCountdownSigned,
  formatDisplayClock,
  formatTime,
  formatTime12Hr,
};
