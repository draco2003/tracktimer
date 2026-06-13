const {
  determineRiderState,
  determineEventCardState,
  filterUpcomingEvents,
  determineGlobalStatus,
  determineRiderCardState,
} = require('../src/alertState');
const { timeToSeconds } = require('../src/timeUtils');

describe('determineRiderState (index.html v24)', () => {
  const baseDate = new Date(2025, 5, 15);

  function makeSchedule(hours, slotOffset) {
    return hours.map(h => {
      const d = new Date(baseDate);
      d.setHours(h, slotOffset, 0, 0);
      return d;
    });
  }

  function makeNow(h, m, s) {
    const d = new Date(baseDate);
    d.setHours(h, m, s || 0, 0);
    return d;
  }

  const defaultAlerts = {
    mtg: true,
    wu: true,
    wuMins: 10,
    gu: true,
    guMins: 5,
    sp: true,
    spMins: 3,
  };

  const schedule = makeSchedule([9, 10, 11, 12, 13, 14, 15, 16, 17], 0);
  const meetingTime = makeNow(8, 0);

  test('returns sleep state when more than 1 hour before earliest event', () => {
    const now = makeNow(6, 0);
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('sleep');
    expect(result.status).toBe('STANDBY');
    expect(result.timerText).toBe('--:--');
  });

  test('returns meeting state when before meeting time and within 1 hour', () => {
    const now = makeNow(7, 30);
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('meeting');
    expect(result.status).toBe('RIDERS MEETING');
  });

  test('returns ready state when waiting for session (far out)', () => {
    const now = makeNow(8, 30);
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('ready');
    expect(result.status).toBe('READY');
    expect(result.sessionTag).toBe('SESSION 1 OF 9');
  });

  test('returns warmup state within warmup window', () => {
    const now = makeNow(8, 52); // 8 minutes before 9:00, within 10min warmup
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('warmup');
    expect(result.status).toBe('WARM UP');
  });

  test('returns gearup state within gearup window', () => {
    const now = makeNow(8, 56); // 4 minutes before 9:00, within 5min gearup
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('gearup');
    expect(result.status).toBe('GEAR UP');
  });

  test('returns hot session state during active session', () => {
    const now = makeNow(9, 5); // 5 minutes into session
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('ready');
    expect(result.status).toBe('HOT SESSION');
    expect(result.subText).toBe('ON TRACK');
  });

  test('returns ending/stand prep state near end of session', () => {
    const now = makeNow(9, 18); // 2 minutes before end of 20min session
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('ending');
    expect(result.status).toBe('GET STANDS');
  });

  test('returns day complete when all sessions finished', () => {
    const now = makeNow(17, 25); // past last session end (17:00 + 20min)
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.state).toBe('ready');
    expect(result.status).toBe('DAY COMPLETE');
    expect(result.timerText).toBe('--:--');
  });

  test('skips meeting state when meeting alert is disabled', () => {
    const now = makeNow(7, 50);
    const result = determineRiderState({
      now, schedule, rotationLength: 20,
      alerts: { ...defaultAlerts, mtg: false },
      meetingTime,
    });
    // Without meeting, should be sleep (more than 1hr before 9:00 session)
    expect(result.state).toBe('sleep');
  });

  test('skips warmup when warmup alert is disabled', () => {
    const now = makeNow(8, 52);
    const result = determineRiderState({
      now, schedule, rotationLength: 20,
      alerts: { ...defaultAlerts, wu: false },
      meetingTime,
    });
    // Without warmup, 8 minutes out should just be ready (not within 5min gearup)
    expect(result.state).toBe('ready');
    expect(result.status).toBe('READY');
  });

  test('skips stand prep when sp alert is disabled', () => {
    const now = makeNow(9, 18);
    const result = determineRiderState({
      now, schedule, rotationLength: 20,
      alerts: { ...defaultAlerts, sp: false },
      meetingTime,
    });
    expect(result.state).toBe('ready');
    expect(result.status).toBe('HOT SESSION');
  });

  test('handles null meetingTime', () => {
    const now = makeNow(8, 30);
    const result = determineRiderState({
      now, schedule, rotationLength: 20,
      alerts: { ...defaultAlerts, mtg: false },
      meetingTime: null,
    });
    expect(result.state).toBe('ready');
  });

  test('timer text shows countdown to session start', () => {
    const now = makeNow(8, 55); // 5 minutes before session
    const result = determineRiderState({
      now, schedule, rotationLength: 20, alerts: defaultAlerts, meetingTime,
    });
    expect(result.timerText).toBe('5:00');
  });
});

describe('determineEventCardState (adhoc.html)', () => {
  test('returns waiting when delta is far from alerts', () => {
    const result = determineEventCardState(1800, 15, 5);
    expect(result.stateClass).toBe('state-waiting');
    expect(result.statusText).toBe('WAITING');
  });

  test('returns warmup when within yellow alert window', () => {
    const result = determineEventCardState(600, 15, 5); // 10min, within 15min yellow
    expect(result.stateClass).toBe('state-warmup');
    expect(result.statusText).toBe('WARMUP / PREP');
  });

  test('returns gearup when within red alert window', () => {
    const result = determineEventCardState(120, 15, 5); // 2min, within 5min red
    expect(result.stateClass).toBe('state-gearup');
    expect(result.statusText).toBe('GEAR UP - FINAL CALL');
  });

  test('returns completed when delta is 0 or negative', () => {
    expect(determineEventCardState(0, 15, 5).stateClass).toBe('state-completed');
    expect(determineEventCardState(-60, 15, 5).stateClass).toBe('state-completed');
  });

  test('gearup takes priority over warmup at boundary', () => {
    const result = determineEventCardState(300, 15, 5); // exactly at 5min red boundary
    expect(result.stateClass).toBe('state-gearup');
  });

  test('handles zero alert times', () => {
    const result = determineEventCardState(60, 0, 0);
    expect(result.stateClass).toBe('state-waiting');
  });

  test('handles no red alert but has yellow', () => {
    const result = determineEventCardState(60, 5, 0);
    expect(result.stateClass).toBe('state-warmup');
  });

  test('handles no yellow alert but has red', () => {
    const result = determineEventCardState(60, 0, 5);
    expect(result.stateClass).toBe('state-gearup');
  });
});

describe('filterUpcomingEvents (adhoc.html)', () => {
  const events = [
    { name: 'Session 1', time: '09:00', yellow: 15, red: 5 },
    { name: 'Session 2', time: '10:00', yellow: 15, red: 5 },
    { name: 'Session 3', time: '11:00', yellow: 15, red: 5 },
    { name: 'Session 4', time: '12:00', yellow: 15, red: 5 },
    { name: 'Session 5', time: '13:00', yellow: 15, red: 5 },
  ];

  test('returns up to 4 upcoming events', () => {
    const now = timeToSeconds('08:00');
    const result = filterUpcomingEvents(events, now, 15);
    expect(result).toHaveLength(4);
    expect(result[0].name).toBe('Session 1');
    expect(result[3].name).toBe('Session 4');
  });

  test('filters out events past grace period', () => {
    const now = timeToSeconds('10:30'); // 30 min past Session 2
    const result = filterUpcomingEvents(events, now, 15);
    // Session 1 is 90min past (filtered out), Session 2 is 30min past (filtered out with 15min grace)
    expect(result.every(e => e.name !== 'Session 1')).toBe(true);
  });

  test('keeps recently completed events within grace period', () => {
    const now = timeToSeconds('09:10'); // 10 min past Session 1
    const result = filterUpcomingEvents(events, now, 15);
    // Session 1 is 10min past, within 15min grace → kept
    expect(result.some(e => e.name === 'Session 1')).toBe(true);
  });

  test('sorts by delta (nearest first)', () => {
    const now = timeToSeconds('10:30');
    const result = filterUpcomingEvents(events, now, 0);
    for (let i = 1; i < result.length; i++) {
      expect(result[i].delta).toBeGreaterThanOrEqual(result[i - 1].delta);
    }
  });

  test('returns empty for no events', () => {
    const result = filterUpcomingEvents([], timeToSeconds('09:00'), 15);
    expect(result).toHaveLength(0);
  });

  test('returns all events when fewer than 4 remain', () => {
    const now = timeToSeconds('12:30');
    const result = filterUpcomingEvents(events, now, 0);
    // Only Session 5 (13:00) is ahead
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Session 5');
  });

  test('calculates correct delta values', () => {
    const now = timeToSeconds('08:50');
    const result = filterUpcomingEvents(events, now, 0);
    expect(result[0].delta).toBe(timeToSeconds('09:00') - now); // 10 minutes = 600
    expect(result[0].delta).toBe(600);
  });

  test('grace period of 0 excludes all past events', () => {
    const now = timeToSeconds('09:01');
    const result = filterUpcomingEvents(events, now, 0);
    expect(result.every(e => e.delta > 0)).toBe(true);
  });
});

describe('determineGlobalStatus (index2.html)', () => {
  const meetingTime = timeToSeconds('08:00');
  const lunchStart = timeToSeconds('12:00');
  const lunchEnd = timeToSeconds('13:00');
  const trackStart = timeToSeconds('09:00');
  const lastSessionEnd = timeToSeconds('17:00');

  test('returns morning prep before track start', () => {
    const now = timeToSeconds('08:30');
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('MORNING PREP / MEETINGS');
  });

  test('returns track is hot during sessions', () => {
    const now = timeToSeconds('10:00');
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('TRACK IS HOT');
  });

  test('returns lunch break during lunch', () => {
    const now = timeToSeconds('12:30');
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('LUNCH BREAK');
  });

  test('returns day complete after last session', () => {
    const now = timeToSeconds('17:30');
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('TRACK CLOSED - DAY COMPLETE');
  });

  test('returns day complete exactly at last session end', () => {
    const now = timeToSeconds('17:00');
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('TRACK CLOSED - DAY COMPLETE');
  });

  test('returns track hot at exact track start', () => {
    const now = trackStart;
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('TRACK IS HOT');
  });

  test('returns lunch break at exact lunch start', () => {
    const now = lunchStart;
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('LUNCH BREAK');
  });

  test('returns track hot at exact lunch end', () => {
    const now = lunchEnd;
    expect(determineGlobalStatus(now, meetingTime, lunchStart, lunchEnd, trackStart, lastSessionEnd))
      .toBe('TRACK IS HOT');
  });
});

describe('determineRiderCardState (index2.html)', () => {
  const { generateSchedule } = require('../src/scheduleGenerator');

  const masterSchedule = generateSchedule({
    start: '09:00',
    format: '15x4',
    lunchStart: '12:00',
    lunchEnd: '13:00',
    sessions: 7,
  });

  const meetingTime = timeToSeconds('08:00');
  const lunchStart = timeToSeconds('12:00');
  const lunchEnd = timeToSeconds('13:00');
  const lastSessionEnd = masterSchedule[masterSchedule.length - 1].end;

  const baseParams = {
    group: 1,
    masterSchedule,
    warmupMins: 10,
    gearupMins: 5,
    meetingTime,
    lunchStart,
    lunchEnd,
    lastSessionEnd,
  };

  test('returns done state after all sessions end', () => {
    const result = determineRiderCardState({ ...baseParams, now: lastSessionEnd + 60 });
    expect(result.state).toBe('done');
    expect(result.statusText).toBe('DONE FOR THE DAY');
  });

  test('returns meeting state before meeting within 1 hour', () => {
    const now = timeToSeconds('07:30');
    const result = determineRiderCardState({ ...baseParams, now });
    expect(result.state).toBe('global');
    expect(result.statusText).toBe('RIDERS MEETING');
  });

  test('returns lunch state during lunch break', () => {
    const now = timeToSeconds('12:30');
    const result = determineRiderCardState({ ...baseParams, now });
    expect(result.state).toBe('global');
    expect(result.statusText).toBe('LUNCH - NEXT SESSION');
  });

  test('returns hot state when on track', () => {
    const now = timeToSeconds('09:05'); // 5 min into first session for group 1
    const result = determineRiderCardState({ ...baseParams, now });
    expect(result.state).toBe('hot');
    expect(result.statusText).toContain('ON TRACK');
  });

  test('returns warmup state within warmup window', () => {
    // Group 1 first session starts at 09:00. 8 minutes before = 08:52.
    const now = timeToSeconds('08:52');
    const result = determineRiderCardState({ ...baseParams, now });
    expect(result.state).toBe('warmup');
    expect(result.statusText).toBe('WARMUP - CHECK BIKE');
  });

  test('returns gearup state within gearup window', () => {
    // Group 1 first session starts at 09:00. 3 minutes before = 08:57.
    const now = timeToSeconds('08:57');
    const result = determineRiderCardState({ ...baseParams, now });
    expect(result.state).toBe('gearup');
    expect(result.statusText).toBe('GEAR UP - HELMET ON!');
  });

  test('returns waiting state when far from session', () => {
    const now = timeToSeconds('08:30');
    const result = determineRiderCardState({ ...baseParams, now });
    expect(result.state).toBe('waiting');
    expect(result.statusText).toContain('STARTS IN');
  });

  test('different group sees different timing', () => {
    // Group 2 first session starts at 09:15 (15min format)
    const now = timeToSeconds('09:10'); // 5 min before group 2 starts → within gearup
    const result = determineRiderCardState({ ...baseParams, group: 2, now });
    expect(result.state).toBe('gearup');
  });

  test('returns done when no more sessions for this group', () => {
    // Compute group 1's last session end
    const group1Sessions = masterSchedule.filter(s => s.groupNum === 1);
    const lastGroup1End = group1Sessions[group1Sessions.length - 1].end;
    const now = lastGroup1End + 1;
    // If other groups still have sessions, lastSessionEnd may not be reached
    // but this group is done
    const result = determineRiderCardState({ ...baseParams, now, lastSessionEnd: lastSessionEnd + 3600 });
    expect(result.state).toBe('done');
    expect(result.statusText).toBe('DONE FOR THE DAY');
  });

  test('lunch state shows countdown to next post-lunch session', () => {
    const now = timeToSeconds('12:30');
    const result = determineRiderCardState({ ...baseParams, now });
    expect(result.timerText).not.toBe('--:--');
  });
});
