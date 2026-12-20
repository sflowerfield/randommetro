// ===== 表示履歴の保存先（Googleスプレッドシート＋GAS） =====
// GASを「ウェブアプリ」としてデプロイしたURLをここに貼ります。
const HISTORY_API_URL = 'https://script.google.com/macros/s/AKfycbyfDNKtlQKMEQiboU52PO6NCuJAEar5KnNykXRdGVZKBm37jEjgiXy9W_8-wBGmPswauw/exec';

// 最新の履歴（新しい順。[0] が今の駅）を取得します。
async function fetchHistory() {
    if (!HISTORY_API_URL) throw new Error('HISTORY_API_URL が未設定です');
    const res = await fetch(HISTORY_API_URL, { cache: 'no-store' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || '履歴を取得できませんでした');
    return data.history;
}

// 引いた駅を1件追加し、追加後の最新履歴を返します。
// Content-Type を text/plain にして、GASが受け付けられる形で送ります。
async function postHistory(station) {
    if (!HISTORY_API_URL) throw new Error('HISTORY_API_URL が未設定です');
    const res = await fetch(HISTORY_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ name: station.name, ruby: station.ruby, line: station.line })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || '履歴を保存できませんでした');
    return data.history;
}
