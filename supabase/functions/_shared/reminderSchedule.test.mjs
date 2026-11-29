import test from "node:test";
import assert from "node:assert/strict";
import { daysUntil, localDateTime, medicineTimes, normalizeTime } from "./reminderSchedule.ts";

test("formats local date and time across a timezone boundary", () => {
  assert.deepEqual(localDateTime(new Date("2026-11-29T02:00:00Z"), "Asia/Jakarta"), {
    date: "2026-11-29",
    time: "09:00",
  });
  assert.deepEqual(localDateTime(new Date("2026-11-29T02:00:00Z"), "America/Los_Angeles"), {
    date: "2026-11-28",
    time: "18:00",
  });
});

test("normalizes valid times and rejects values outside the clock", () => {
  assert.equal(normalizeTime("9.05"), "09:05");
  assert.equal(normalizeTime("23:59:59"), "23:59");
  assert.equal(normalizeTime("24:00"), "");
  assert.equal(normalizeTime("12:60"), "");
});

test("deduplicates schedule times and respects inclusive start and end dates", () => {
  const medicine = {
    id: "r1", namaSuplemen: "Zat besi", waktu: "08:00", statusAktif: true,
    waktuList: ["8:00", "08.00", "20:00"], tanggalMulai: "2026-11-29", tanggalSelesai: "2026-11-30",
  };
  assert.deepEqual(medicineTimes(medicine, "2026-11-28"), []);
  assert.deepEqual(medicineTimes(medicine, "2026-11-29"), ["08:00", "20:00"]);
  assert.deepEqual(medicineTimes(medicine, "2026-11-30"), ["08:00", "20:00"]);
  assert.deepEqual(medicineTimes(medicine, "2026-12-01"), []);
});

test("weekly schedules use the UTC weekday of the local calendar date", () => {
  const medicine = { id: "r1", namaSuplemen: "Zat besi", waktu: "08:00", statusAktif: true, frekuensi: "mingguan", hari: [0, 1] };
  assert.deepEqual(medicineTimes(medicine, "2026-11-29"), ["08:00"]);
  assert.deepEqual(medicineTimes(medicine, "2026-11-30"), ["08:00"]);
  assert.deepEqual(medicineTimes(medicine, "2026-12-01"), []);
});

test("calculates reminder-day boundaries without timezone drift", () => {
  assert.equal(daysUntil("2026-11-29", "2026-11-29"), 0);
  assert.equal(daysUntil("2026-11-29", "2026-11-30"), 1);
  assert.equal(daysUntil("2026-11-29", "2026-12-01"), 2);
  assert.equal(daysUntil("2026-11-29", "2026-12-02"), 3);
});
