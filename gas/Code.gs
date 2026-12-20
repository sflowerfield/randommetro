/**
 * 東京の地下鉄駅名くじ引き：表示履歴API
 *
 * スプレッドシートに「引いた駅」を記録し、新しい順に返します。
 * - GET  … 最新101件（今の駅＋過去100件）をJSONで返す
 * - POST … 1件追加して、最新101件を返す
 *
 * シート「history」の列：A=日時 / B=駅名 / C=よみ / D=路線
 */

const SHEET_NAME = 'history';
const RETURN_LIMIT = 101;   // 返す件数（今の駅＋過去100件）
const KEEP_LIMIT = 1000;    // シートに残す最大件数（超えたら古い順に削除）
const MAX_TEXT = 60;        // 1項目の最大文字数（いたずら対策）

function doGet() {
  return json_({ ok: true, history: readLatest_() });
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'invalid json' });
  }

  const name = clean_(data.name);
  const ruby = clean_(data.ruby);
  const line = clean_(data.line);
  if (!name) return json_({ ok: false, error: 'name is required' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    sheet.appendRow([new Date(), name, ruby, line]);

    // 古い行を削除して、シートが増えすぎないようにする
    const rows = sheet.getLastRow() - 1; // 見出し行を除く
    if (rows > KEEP_LIMIT) sheet.deleteRows(2, rows - KEEP_LIMIT);
  } finally {
    lock.releaseLock();
  }

  return json_({ ok: true, history: readLatest_() });
}

// 最新から RETURN_LIMIT 件を、新しい順で返す
function readLatest_() {
  const sheet = getSheet_();
  const rows = sheet.getLastRow() - 1;
  if (rows <= 0) return [];
  const count = Math.min(rows, RETURN_LIMIT);
  const values = sheet.getRange(sheet.getLastRow() - count + 1, 1, count, 4).getValues();
  return values.reverse().map(([time, name, ruby, line]) => ({
    time: time instanceof Date ? time.toISOString() : String(time),
    name: String(name),
    ruby: String(ruby),
    line: String(line)
  }));
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['日時', '駅名', 'よみ', '路線']);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function clean_(value) {
  return String(value == null ? '' : value).trim().slice(0, MAX_TEXT);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
