const {
  timeToSeconds,
  formatCountdownClamped,
  formatCountdownSigned,
  formatDisplayClock,
  formatTime,
  formatTime12Hr,
} = require('../src/timeUtils');

describe('timeToSeconds', () => {
  test('converts HH:MM format', () => {
    expect(timeToSeconds('09:00')).toBe(32400);
    expect(timeToSeconds('12:30')).toBe(45000);
    expect(timeToSeconds('00:00')).toBe(0);
    expect(timeToSeconds('23:59')).toBe(86340);
  });

  test('converts HH:MM:SS format', () => {
    expect(timeToSeconds('09:00:00')).toBe(32400);
    expect(timeToSeconds('08:52:00')).toBe(31920);
    expect(timeToSeconds('00:00:01')).toBe(1);
    expect(timeToSeconds('23:59:59')).toBe(86399);
  });

  test('returns 0 for empty or falsy input', () => {
    expect(timeToSeconds('')).toBe(0);
    expect(timeToSeconds(null)).toBe(0);
    expect(timeToSeconds(undefined)).toBe(0);
  });

  test('handles partial time strings', () => {
    expect(timeToSeconds('9:00')).toBe(32400);
    expect(timeToSeconds('0:0')).toBe(0);
  });

  test('handles midnight', () => {
    expect(timeToSeconds('00:00:00')).toBe(0);
  });

  test('handles noon', () => {
    expect(timeToSeconds('12:00')).toBe(43200);
  });
});

describe('formatCountdownClamped (index2 version)', () => {
  test('formats seconds under an hour as MM:SS', () => {
    expect(formatCountdownClamped(0)).toBe('00:00');
    expect(formatCountdownClamped(59)).toBe('00:59');
    expect(formatCountdownClamped(60)).toBe('01:00');
    expect(formatCountdownClamped(600)).toBe('10:00');
    expect(formatCountdownClamped(3599)).toBe('59:59');
  });

  test('formats seconds over an hour as HH:MM:SS', () => {
    expect(formatCountdownClamped(3600)).toBe('01:00:00');
    expect(formatCountdownClamped(3661)).toBe('01:01:01');
    expect(formatCountdownClamped(7200)).toBe('02:00:00');
  });

  test('clamps negative values to 00:00', () => {
    expect(formatCountdownClamped(-1)).toBe('00:00');
    expect(formatCountdownClamped(-100)).toBe('00:00');
    expect(formatCountdownClamped(-999999)).toBe('00:00');
  });

  test('pads single digits', () => {
    expect(formatCountdownClamped(5)).toBe('00:05');
    expect(formatCountdownClamped(65)).toBe('01:05');
  });
});

describe('formatCountdownSigned (adhoc version)', () => {
  test('formats positive seconds as countdown', () => {
    expect(formatCountdownSigned(0)).toBe('00:00');
    expect(formatCountdownSigned(59)).toBe('00:59');
    expect(formatCountdownSigned(600)).toBe('10:00');
    expect(formatCountdownSigned(3600)).toBe('01:00:00');
  });

  test('formats negative seconds with + prefix (elapsed)', () => {
    expect(formatCountdownSigned(-1)).toBe('+00:01');
    expect(formatCountdownSigned(-60)).toBe('+01:00');
    expect(formatCountdownSigned(-3661)).toBe('+01:01:01');
  });

  test('pads single digits', () => {
    expect(formatCountdownSigned(5)).toBe('00:05');
    expect(formatCountdownSigned(-5)).toBe('+00:05');
  });
});

describe('formatDisplayClock', () => {
  test('formats AM times correctly', () => {
    const result = formatDisplayClock(timeToSeconds('09:30'));
    expect(result.hours).toBe(9);
    expect(result.minutes).toBe('30');
    expect(result.ampm).toBe('AM');
  });

  test('formats PM times correctly', () => {
    const result = formatDisplayClock(timeToSeconds('14:15'));
    expect(result.hours).toBe(2);
    expect(result.minutes).toBe('15');
    expect(result.ampm).toBe('PM');
  });

  test('formats midnight as 12 AM', () => {
    const result = formatDisplayClock(0);
    expect(result.hours).toBe(12);
    expect(result.minutes).toBe('00');
    expect(result.ampm).toBe('AM');
  });

  test('formats noon as 12 PM', () => {
    const result = formatDisplayClock(timeToSeconds('12:00'));
    expect(result.hours).toBe(12);
    expect(result.minutes).toBe('00');
    expect(result.ampm).toBe('PM');
  });

  test('formats 11:59 PM', () => {
    const result = formatDisplayClock(timeToSeconds('23:59'));
    expect(result.hours).toBe(11);
    expect(result.minutes).toBe('59');
    expect(result.ampm).toBe('PM');
  });

  test('formats 1 AM', () => {
    const result = formatDisplayClock(timeToSeconds('01:00'));
    expect(result.hours).toBe(1);
    expect(result.minutes).toBe('00');
    expect(result.ampm).toBe('AM');
  });
});

describe('formatTime (index.html v24 - ms to m:ss)', () => {
  test('formats milliseconds to m:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(1000)).toBe('0:01');
    expect(formatTime(60000)).toBe('1:00');
    expect(formatTime(90000)).toBe('1:30');
    expect(formatTime(600000)).toBe('10:00');
  });

  test('truncates sub-second precision', () => {
    expect(formatTime(1500)).toBe('0:01');
    expect(formatTime(59999)).toBe('0:59');
  });

  test('handles large values', () => {
    expect(formatTime(3600000)).toBe('60:00');
  });

  test('pads seconds to 2 digits', () => {
    expect(formatTime(5000)).toBe('0:05');
    expect(formatTime(65000)).toBe('1:05');
  });
});

describe('formatTime12Hr (adhoc.html)', () => {
  test('formats morning times', () => {
    expect(formatTime12Hr('09:00')).toBe('9:00 AM');
    expect(formatTime12Hr('08:30')).toBe('8:30 AM');
    expect(formatTime12Hr('11:45')).toBe('11:45 AM');
  });

  test('formats afternoon times', () => {
    expect(formatTime12Hr('13:00')).toBe('1:00 PM');
    expect(formatTime12Hr('14:30')).toBe('2:30 PM');
    expect(formatTime12Hr('17:00')).toBe('5:00 PM');
  });

  test('formats noon', () => {
    expect(formatTime12Hr('12:00')).toBe('12:00 PM');
  });

  test('formats midnight', () => {
    expect(formatTime12Hr('00:00')).toBe('12:00 AM');
  });

  test('formats 12:30 PM', () => {
    expect(formatTime12Hr('12:30')).toBe('12:30 PM');
  });

  test('formats 23:59', () => {
    expect(formatTime12Hr('23:59')).toBe('11:59 PM');
  });
});
