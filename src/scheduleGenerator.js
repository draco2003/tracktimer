/**
 * Schedule generation logic extracted from docs/index2.html.
 * Builds a master schedule of session time slots based on configuration.
 */

const { timeToSeconds } = require('./timeUtils');

/**
 * Generates a master schedule array of session time slots.
 *
 * @param {object} scheduleConfig
 * @param {string} scheduleConfig.start - Track hot start time "HH:MM"
 * @param {string} scheduleConfig.format - "15x4" (15 min, 4 groups) or "20x3" (20 min, 3 groups)
 * @param {string} scheduleConfig.lunchStart - Lunch break start "HH:MM"
 * @param {string} scheduleConfig.lunchEnd - Lunch break end "HH:MM"
 * @param {number} scheduleConfig.sessions - Total sessions per group
 * @returns {Array<{sessionNum: number, groupNum: number, start: number, end: number}>}
 */
function generateSchedule(scheduleConfig) {
  const masterSchedule = [];
  const groups = scheduleConfig.format === "15x4" ? 4 : 3;
  const durationMins = scheduleConfig.format === "15x4" ? 15 : 20;
  const durationSecs = durationMins * 60;

  let currentPointer = timeToSeconds(scheduleConfig.start);
  const lunchStart = timeToSeconds(scheduleConfig.lunchStart);
  const lunchEnd = timeToSeconds(scheduleConfig.lunchEnd);

  for (let s = 1; s <= scheduleConfig.sessions; s++) {
    for (let g = 1; g <= groups; g++) {
      if (currentPointer >= lunchStart && currentPointer < lunchEnd) {
        currentPointer = lunchEnd;
      }

      masterSchedule.push({
        sessionNum: s,
        groupNum: g,
        start: currentPointer,
        end: currentPointer + durationSecs,
      });
      currentPointer += durationSecs;
    }
  }

  return masterSchedule;
}

/**
 * Generates the slot options for the rotation-based schedule in index.html (v24).
 *
 * @param {number} rotationLength - 20 or 15 minute rotations
 * @returns {number[]} - Array of minute offsets (e.g., [0, 20, 40] for 20m)
 */
function getSlotOptions(rotationLength) {
  return rotationLength === 20 ? [0, 20, 40] : [0, 15, 30, 45];
}

/**
 * Builds the session schedule for a single rider in index.html (v24).
 * Returns an array of Date objects representing session start times.
 *
 * @param {number} startHour - First session hour (e.g. 9)
 * @param {number} slotOffset - Minute offset within the hour (e.g. 0, 20, 40)
 * @param {Date} [baseDate] - Base date to use (defaults to today)
 * @returns {Date[]}
 */
function buildRiderSchedule(startHour, slotOffset, baseDate) {
  const schedule = [];
  const base = baseDate || new Date();
  for (let h = startHour; h <= 17; h++) {
    const d = new Date(base);
    d.setHours(h, slotOffset, 0, 0);
    schedule.push(d);
  }
  return schedule;
}

module.exports = {
  generateSchedule,
  getSlotOptions,
  buildRiderSchedule,
};
