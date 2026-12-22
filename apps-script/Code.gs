// Качалка: скрипт Google Таблицы, версия 3.
// Вставьте вместо старого кода (Расширения -> Apps Script), сохраните, затем:
// Начать развертывание -> Управление развертываниями -> карандаш -> Версия: Новая версия -> Развернуть.
// Так адрес веб-приложения останется прежним.
//
// Приложение присылает только свои изменения, скрипт применяет их по одному под блокировкой.
// Поэтому записи с разных телефонов не затирают друг друга.

const SPREADSHEET_ID = "1XbAN6Chyb5cAEbehf5pNcGmg4Fd_UG1vBGgTG5Xmha8";
const VERSION = 3;

const HEADERS = {
  Logs: ["id", "date", "workoutId", "exerciseId", "athleteId", "weight", "reps", "sets"],
  Exercises: ["id", "name", "defaultWeight", "defaultReps", "defaultSets", "unit"],
  Workouts: ["id", "name", "exerciseIds"],
  Closed: ["athleteId", "exerciseId", "closedAt"],
  Pay: ["sessionKey", "date", "athleteId", "status", "amount"]
};

function doGet(e) {
  return handleLoad(e && e.parameter);
}

function doPost(e) {
  let request;
  try {
    request = JSON.parse(e.postData.contents);
  } catch (err) {
    return createJSONResponse({ error: String(err) });
  }

  if (request.action === "load") return handleLoad(request);
  if (request.action === "version") return createJSONResponse({ success: true, version: VERSION });

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    const ss = getSS(request);
    if (request.action === "applyChange") {
      applyChange(ss, request.change);
    } else if (request.action === "setupAndSeed") {
      seedEmptySpreadsheet(ss, request);
    } else {
      throw new Error("Неизвестная команда. Обновите страницу приложения.");
    }
    SpreadsheetApp.flush();
    return createJSONResponse({ success: true, version: VERSION });
  } catch (err) {
    return createJSONResponse({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Повторная отправка того же изменения ничего не портит: строки заменяются, а не дублируются
function applyChange(ss, change) {
  const timeZone = getTimeZone(ss);
  const text = cell => toText(cell, timeZone);

  if (change.addExercises.length > 0) {
    const sheet = getSheet(ss, "Exercises");
    const rows = readRows(sheet);
    const known = new Set(rows.map(row => text(row[0])));
    const added = change.addExercises.filter(ex => !known.has(ex.id)).map(ex => toRow("Exercises", ex));
    if (added.length > 0) writeRows(sheet, "Exercises", rows.concat(added), rows.length);
  }

  if (change.closed.length > 0) {
    const sheet = getSheet(ss, "Closed");
    const rows = readRows(sheet);
    const touched = new Set(change.closed.map(c => c.athleteId + "|" + c.exerciseId));
    const kept = rows.filter(row => !touched.has(text(row[0]) + "|" + text(row[1])));
    const added = change.closed.filter(c => c.closedAt).map(c => toRow("Closed", c));
    writeRows(sheet, "Closed", kept.concat(added), rows.length);
  }

  let logs = null;
  const logKey = log => log.date + "|" + log.athleteId + "|" + log.exerciseId;
  if (change.saveLogs.length > 0 || change.removeLogs.length > 0) {
    const sheet = getSheet(ss, "Logs");
    const rows = readRows(sheet);
    const touched = new Set(change.saveLogs.concat(change.removeLogs).map(logKey));
    logs = rows
      .filter(row => !touched.has(text(row[1]) + "|" + text(row[4]) + "|" + text(row[3])))
      .concat(change.saveLogs.map(log => toRow("Logs", log)));
    writeRows(sheet, "Logs", logs, rows.length);
  }

  if (change.sessions.length > 0 || change.removeLogs.length > 0) {
    const sheet = getSheet(ss, "Pay");
    let rows = readRows(sheet);
    const before = rows.length;
    change.sessions.forEach(session => {
      let row = rows.find(r => text(r[0]) === session.sessionKey);
      if (!row) {
        row = toRow("Pay", Object.assign({}, session, { status: "Не оплачено" }));
        rows.push(row);
      }
      // paid не указан, если тренировку просто записали: отметку об оплате тогда не трогаем
      if (session.paid === true) row[3] = "Оплачено";
      if (session.paid === false) row[3] = "Не оплачено";
    });
    if (logs && change.removeLogs.length > 0) {
      const trained = new Set(logs.map(row => text(row[1]) + "_" + text(row[4])));
      const removed = new Set(change.removeLogs.map(log => log.date + "_" + log.athleteId));
      rows = rows.filter(row => {
        const key = text(row[0]);
        return !(removed.has(key) && !trained.has(key) && text(row[3]) === "Не оплачено");
      });
    }
    writeRows(sheet, "Pay", rows, before);
  }
}

// Старая версия приложения переписывала таблицу целиком. Теперь это разрешено только для пустой таблицы.
function seedEmptySpreadsheet(ss, request) {
  if (readRows(getSheet(ss, "Logs")).length > 0 || readRows(getSheet(ss, "Exercises")).length > 0) {
    throw new Error("Открыта старая версия приложения. Обновите страницу.");
  }
  const data = {
    Logs: request.logs,
    Exercises: request.exercises,
    Workouts: request.workouts,
    Closed: request.closed,
    Pay: request.payRows || []
  };
  Object.keys(data).forEach(name => {
    writeRows(getSheet(ss, name), name, data[name].map(item => toRow(name, item)), 0);
  });
}

function handleLoad(params) {
  try {
    const ss = getSS(params);
    const timeZone = getTimeZone(ss);
    const load = name => readRows(getSheet(ss, name)).map(row => {
      const item = {};
      HEADERS[name].forEach((key, i) => {
        const cell = row[i];
        if (key === "exerciseIds") item[key] = String(cell).split(",").filter(Boolean);
        else if (typeof cell === "number") item[key] = cell;
        else item[key] = toText(cell, timeZone);
      });
      return item;
    });
    return createJSONResponse({
      version: VERSION,
      logs: load("Logs"),
      exercises: load("Exercises"),
      workouts: load("Workouts"),
      closed: load("Closed"),
      pay: load("Pay")
    });
  } catch (err) {
    return createJSONResponse({ error: String(err) });
  }
}

function getSS(params) {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  return active || SpreadsheetApp.openById((params && params.spreadsheetId) || SPREADSHEET_ID);
}

// У таблицы может не быть часового пояса (null). Даты в ней тогда хранятся по Гринвичу.
function getTimeZone(ss) {
  return ss.getSpreadsheetTimeZone() || "GMT";
}

function getSheet(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function toRow(name, item) {
  return HEADERS[name].map(key => {
    const value = item[key];
    if (Array.isArray(value)) return value.join(",");
    return value === undefined || value === null ? "" : value;
  });
}

// Таблица сама превращает "2026-12-22" в дату, поэтому для сравнения приводим её обратно к тексту
function toText(cell, timeZone) {
  if (cell instanceof Date) return Utilities.formatDate(cell, timeZone, "yyyy-MM-dd");
  const value = String(cell === undefined || cell === null ? "" : cell).trim();
  const dotted = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return dotted ? dotted[3] + "-" + dotted[2].padStart(2, "0") + "-" + dotted[1].padStart(2, "0") : value;
}

function readRows(sheet) {
  return sheet.getDataRange().getValues().slice(1).filter(row => row.some(cell => cell !== ""));
}

// Сначала пишем новые строки и только потом чистим лишние: таблица ни на миг не остаётся пустой
function writeRows(sheet, name, rows, previousCount) {
  const width = HEADERS[name].length;
  const values = [HEADERS[name]].concat(rows.map(row => HEADERS[name].map((_, i) => row[i] === undefined ? "" : row[i])));
  sheet.getRange(1, 1, values.length, width).setValues(values);
  const extra = Math.max(sheet.getLastRow(), previousCount + 1) - values.length;
  if (extra > 0) sheet.getRange(values.length + 1, 1, extra, width).clearContent();
}

function createJSONResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
