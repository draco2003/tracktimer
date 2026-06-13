/**
 * Alert state determination logic extracted from the HTML files.
 * Computes the visual state for rider panes and event cards.
 */

/**
 * Determines the alert state for a rider pane in index.html (v24).
 *
 * @param {object} params
 * @param {Date} params.now - Current time
 * @param {Date[]} params.schedule - Array of session start Date objects
 * @param {number} params.rotationLength - Session length in minutes
 * @param {object} params.alerts - Alert configuration
 * @param {boolean} params.alerts.mtg - Meeting alert enabled
 * @param {boolean} params.alerts.wu - Warmup alert enabled
 * @param {number} params.alerts.wuMins - Warmup lead time in minutes
 * @param {boolean} params.alerts.gu - Gear up alert enabled
 * @param {number} params.alerts.guMins - Gear up lead time in minutes
 * @param {boolean} params.alerts.sp - Stand prep alert enabled
 * @param {number} params.alerts.spMins - Stand prep lead time in minutes
 * @param {Date|null} params.meetingTime - Meeting time (or null if disabled)
 * @returns {{state: string, status: string, timerText: string, subText: string, sessionTag: string|null}}
 */
function determineRiderState({ now, schedule, rotationLength, alerts, meetingTime }) {
  const len = rotationLength;

  const earliest = (alerts.mtg && meetingTime)
    ? Math.min(meetingTime.getTime(), schedule[0].getTime())
    : schedule[0].getTime();
  const oneHourPrior = earliest - 3600000;

  if (now < oneHourPrior) {
    return {
      state: 'sleep',
      status: 'STANDBY',
      timerText: '--:--',
      subText: `Awakening at ${new Date(oneHourPrior).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      sessionTag: null,
    };
  }

  if (alerts.mtg && meetingTime && now < meetingTime) {
    const diff = meetingTime - now;
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return {
      state: 'meeting',
      status: 'RIDERS MEETING',
      timerText: `${m}:${s.toString().padStart(2, '0')}`,
      subText: `Briefing at ${meetingTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      sessionTag: null,
    };
  }

  const idx = schedule.findIndex(s => (s.getTime() + len * 60000) > now.getTime());
  if (idx === -1) {
    return {
      state: 'ready',
      status: 'DAY COMPLETE',
      timerText: '--:--',
      subText: '',
      sessionTag: null,
    };
  }

  const start = schedule[idx];
  const end = new Date(start.getTime() + len * 60000);
  const sessionTag = `SESSION ${idx + 1} OF ${schedule.length}`;

  if (now < start) {
    const diff = start - now;
    const diffMin = diff / 60000;
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const timerText = `${m}:${s.toString().padStart(2, '0')}`;
    const subText = `Starts at ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    if (alerts.gu && diffMin < alerts.guMins) {
      return { state: 'gearup', status: 'GEAR UP', timerText, subText, sessionTag };
    } else if (alerts.wu && diffMin < alerts.wuMins) {
      return { state: 'warmup', status: 'WARM UP', timerText, subText, sessionTag };
    } else {
      return { state: 'ready', status: 'READY', timerText, subText, sessionTag };
    }
  } else {
    const diffEnd = end - now;
    const diffEndMin = diffEnd / 60000;
    const m = Math.floor(diffEnd / 60000);
    const s = Math.floor((diffEnd % 60000) / 1000);
    const timerText = `${m}:${s.toString().padStart(2, '0')}`;

    if (alerts.sp && diffEndMin < alerts.spMins) {
      return { state: 'ending', status: 'GET STANDS', timerText, subText: 'ON TRACK', sessionTag };
    } else {
      return { state: 'ready', status: 'HOT SESSION', timerText, subText: 'ON TRACK', sessionTag };
    }
  }
}

/**
 * Determines the state for an event card in adhoc.html.
 *
 * @param {number} delta - Seconds until event (negative = past)
 * @param {number} yellowMinutes - Yellow alert lead time in minutes
 * @param {number} redMinutes - Red alert lead time in minutes
 * @returns {{stateClass: string, statusText: string}}
 */
function determineEventCardState(delta, yellowMinutes, redMinutes) {
  const yellowSecs = (yellowMinutes || 0) * 60;
  const redSecs = (redMinutes || 0) * 60;

  if (delta <= 0) {
    return { stateClass: 'state-completed', statusText: 'COMPLETED' };
  } else if (redSecs > 0 && delta <= redSecs) {
    return { stateClass: 'state-gearup', statusText: 'GEAR UP - FINAL CALL' };
  } else if (yellowSecs > 0 && delta <= yellowSecs) {
    return { stateClass: 'state-warmup', statusText: 'WARMUP / PREP' };
  } else {
    return { stateClass: 'state-waiting', statusText: 'WAITING' };
  }
}

/**
 * Filters and sorts events for the adhoc.html tick loop.
 * Returns up to 4 upcoming events within the grace period.
 *
 * @param {Array<{name: string, time: string, yellow: number, red: number}>} events
 * @param {number} nowSeconds - Current time in seconds since midnight
 * @param {number} gracePeriodMinutes - Minutes to keep completed events visible
 * @returns {Array<{name: string, time: string, yellow: number, red: number, targetSecs: number, delta: number}>}
 */
function filterUpcomingEvents(events, nowSeconds, gracePeriodMinutes) {
  const { timeToSeconds } = require('./timeUtils');
  const gracePeriodSecs = (gracePeriodMinutes || 0) * 60;

  return events
    .map(ev => {
      const targetSecs = timeToSeconds(ev.time);
      return { ...ev, targetSecs, delta: targetSecs - nowSeconds };
    })
    .filter(ev => ev.delta > -gracePeriodSecs)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 4);
}

/**
 * Determines the global status text for index2.html.
 *
 * @param {number} now - Current time in seconds
 * @param {number} meetingTime - Meeting time in seconds
 * @param {number} lunchStart - Lunch start in seconds
 * @param {number} lunchEnd - Lunch end in seconds
 * @param {number} trackStart - Track hot start in seconds
 * @param {number} lastSessionEnd - Last session end time in seconds
 * @returns {string}
 */
function determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd) {
  if (now >= lastSessionEnd && lastSessionEnd > 0) {
    return "TRACK CLOSED - DAY COMPLETE";
  } else if (now >= lunchStart && now < lunchEnd) {
    return "LUNCH BREAK";
  } else if (now < trackStart) {
    return "MORNING PREP / MEETINGS";
  } else {
    return "TRACK IS HOT";
  }
}

/**
 * Determines the rider card state in index2.html for a single rider.
 *
 * @param {object} params
 * @param {number} params.now - Current time in seconds
 * @param {number} params.group - Rider's group number
 * @param {Array<{sessionNum: number, groupNum: number, start: number, end: number}>} params.masterSchedule
 * @param {number} params.warmupMins - Warmup alert minutes
 * @param {number} params.gearupMins - Gear up alert minutes
 * @param {number} params.meetingTime - Meeting time in seconds
 * @param {number} params.lunchStart - Lunch start in seconds
 * @param {number} params.lunchEnd - Lunch end in seconds
 * @param {number} params.lastSessionEnd - Last session end time in seconds
 * @returns {{state: string, statusText: string, timerText: string}}
 */
function determineRiderCardState({ now, group, masterSchedule, warmupMins, gearupMins, meetingTime, lunchStart, lunchEnd, lastSessionEnd }) {
  const { formatCountdownClamped } = require('./timeUtils');

  if (now >= lastSessionEnd && lastSessionEnd > 0) {
    return { state: 'done', statusText: 'DONE FOR THE DAY', timerText: '🏁' };
  }

  const isMeeting = (now < meetingTime && meetingTime - now <= 3600);
  const isLunch = (now >= lunchStart && now < lunchEnd);

  if (isMeeting) {
    return {
      state: 'global',
      statusText: 'RIDERS MEETING',
      timerText: formatCountdownClamped(meetingTime - now),
    };
  }

  if (isLunch) {
    const nextSession = masterSchedule.find(s => s.groupNum === group && s.start >= lunchEnd);
    return {
      state: 'global',
      statusText: 'LUNCH - NEXT SESSION',
      timerText: nextSession ? formatCountdownClamped(nextSession.start - now) : '--:--',
    };
  }

  const currentOrNextSession = masterSchedule.find(s => s.groupNum === group && s.end > now);

  if (!currentOrNextSession) {
    return { state: 'done', statusText: 'DONE FOR THE DAY', timerText: '🏁' };
  }

  if (now >= currentOrNextSession.start && now < currentOrNextSession.end) {
    return {
      state: 'hot',
      statusText: `SESSION ${currentOrNextSession.sessionNum} - ON TRACK`,
      timerText: formatCountdownClamped(currentOrNextSession.end - now),
    };
  }

  const delta = currentOrNextSession.start - now;
  const warmupSecs = warmupMins * 60;
  const gearupSecs = gearupMins * 60;

  if (delta <= gearupSecs) {
    return {
      state: 'gearup',
      statusText: 'GEAR UP - HELMET ON!',
      timerText: formatCountdownClamped(delta),
    };
  } else if (delta <= warmupSecs) {
    return {
      state: 'warmup',
      statusText: 'WARMUP - CHECK BIKE',
      timerText: formatCountdownClamped(delta),
    };
  } else {
    return {
      state: 'waiting',
      statusText: `SESSION ${currentOrNextSession.sessionNum} STARTS IN`,
      timerText: formatCountdownClamped(delta),
    };
  }
}

module.exports = {
  determineRiderState,
  determineEventCardState,
  filterUpcomingEvents,
  determineGlobalStatus,
  determineRiderCardState,
};
