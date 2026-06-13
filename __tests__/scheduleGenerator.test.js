const { generateSchedule, getSlotOptions, buildRiderSchedule } = require('../src/scheduleGenerator');
const { timeToSeconds } = require('../src/timeUtils');

describe('generateSchedule', () => {
  test('generates correct number of slots for 15x4 format', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 3,
    });
    // 3 sessions × 4 groups = 12 slots
    expect(schedule).toHaveLength(12);
  });

  test('generates correct number of slots for 20x3 format', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '20x3',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 3,
    });
    // 3 sessions × 3 groups = 9 slots
    expect(schedule).toHaveLength(9);
  });

  test('15x4 slots have 15-minute durations', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 1,
    });
    schedule.forEach(slot => {
      expect(slot.end - slot.start).toBe(900); // 15 * 60
    });
  });

  test('20x3 slots have 20-minute durations', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '20x3',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 1,
    });
    schedule.forEach(slot => {
      expect(slot.end - slot.start).toBe(1200); // 20 * 60
    });
  });

  test('first slot starts at the configured start time', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 1,
    });
    expect(schedule[0].start).toBe(timeToSeconds('09:00'));
  });

  test('slots are sequential within a session', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 1,
    });
    for (let i = 1; i < schedule.length; i++) {
      expect(schedule[i].start).toBe(schedule[i - 1].end);
    }
  });

  test('lunch break causes a gap in the schedule', () => {
    const schedule = generateSchedule({
      start: '11:30',
      format: '20x3',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 2,
    });
    // Session 1: groups start at 11:30, 11:50, 12:10 → but 12:10 >= lunchStart
    // So group 3 of session 1 jumps to 13:00
    const lunchStart = timeToSeconds('12:00');
    const lunchEnd = timeToSeconds('13:00');

    const slotsCrossingLunch = schedule.filter(
      s => s.start >= lunchStart && s.start < lunchEnd
    );
    expect(slotsCrossingLunch).toHaveLength(0);
  });

  test('session and group numbers are correctly assigned', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 2,
    });
    // First 4 slots should be session 1, groups 1-4
    expect(schedule[0]).toMatchObject({ sessionNum: 1, groupNum: 1 });
    expect(schedule[1]).toMatchObject({ sessionNum: 1, groupNum: 2 });
    expect(schedule[2]).toMatchObject({ sessionNum: 1, groupNum: 3 });
    expect(schedule[3]).toMatchObject({ sessionNum: 1, groupNum: 4 });
    // Next 4 should be session 2, groups 1-4
    expect(schedule[4]).toMatchObject({ sessionNum: 2, groupNum: 1 });
    expect(schedule[7]).toMatchObject({ sessionNum: 2, groupNum: 4 });
  });

  test('handles zero sessions', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 0,
    });
    expect(schedule).toHaveLength(0);
  });

  test('full day schedule (7 sessions, 15x4) generates correct total', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 7,
    });
    expect(schedule).toHaveLength(28); // 7 × 4
  });

  test('no slot starts during lunch period', () => {
    const schedule = generateSchedule({
      start: '09:00',
      format: '15x4',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      sessions: 7,
    });
    const lunchStart = timeToSeconds('12:00');
    const lunchEnd = timeToSeconds('13:00');

    schedule.forEach(slot => {
      const startsDuringLunch = slot.start >= lunchStart && slot.start < lunchEnd;
      expect(startsDuringLunch).toBe(false);
    });
  });
});

describe('getSlotOptions', () => {
  test('returns 3 slots for 20-minute rotation', () => {
    expect(getSlotOptions(20)).toEqual([0, 20, 40]);
  });

  test('returns 4 slots for 15-minute rotation', () => {
    expect(getSlotOptions(15)).toEqual([0, 15, 30, 45]);
  });

  test('defaults to 15-minute slots for other values', () => {
    expect(getSlotOptions(10)).toEqual([0, 15, 30, 45]);
    expect(getSlotOptions(30)).toEqual([0, 15, 30, 45]);
  });
});

describe('buildRiderSchedule', () => {
  const baseDate = new Date(2025, 5, 15, 0, 0, 0); // June 15, 2025

  test('builds schedule from startHour to 17 (5 PM)', () => {
    const schedule = buildRiderSchedule(9, 0, baseDate);
    // Hours 9-17 inclusive = 9 sessions
    expect(schedule).toHaveLength(9);
  });

  test('first session starts at the configured hour and slot offset', () => {
    const schedule = buildRiderSchedule(9, 20, baseDate);
    expect(schedule[0].getHours()).toBe(9);
    expect(schedule[0].getMinutes()).toBe(20);
    expect(schedule[0].getSeconds()).toBe(0);
  });

  test('sessions are one hour apart', () => {
    const schedule = buildRiderSchedule(9, 0, baseDate);
    for (let i = 1; i < schedule.length; i++) {
      const hourDiff = schedule[i].getHours() - schedule[i - 1].getHours();
      expect(hourDiff).toBe(1);
    }
  });

  test('last session is at 17:XX', () => {
    const schedule = buildRiderSchedule(9, 30, baseDate);
    const last = schedule[schedule.length - 1];
    expect(last.getHours()).toBe(17);
    expect(last.getMinutes()).toBe(30);
  });

  test('late start produces fewer sessions', () => {
    const schedule = buildRiderSchedule(15, 0, baseDate);
    // Hours 15-17 = 3 sessions
    expect(schedule).toHaveLength(3);
  });

  test('starting at 17 produces single session', () => {
    const schedule = buildRiderSchedule(17, 0, baseDate);
    expect(schedule).toHaveLength(1);
    expect(schedule[0].getHours()).toBe(17);
  });
});
