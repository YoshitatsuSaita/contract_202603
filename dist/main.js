/**
 * main.ts
 * アプリのメインファイルです。
 * 画面の操作（ボタンを押したときの処理など）をここで管理します。
 * speech.ts、parser.ts、gemini.ts をつなぎ合わせる「司令塔」の役割です。
 */
import { SpeechRecognizer } from './speech.js';
import { parseContractText, getDummyContractData } from './parser.js';
import { analyzeWithGemini } from './gemini.js';
// ---- DOM要素の取得 ----
// HTML上のボタンや入力欄を取得します。
// 「!」は「この要素は必ず存在する」とTypeScriptに伝えるための記号です。
const voiceBtn = document.getElementById('voice-btn');
const voiceStatus = document.getElementById('voice-status');
const transcriptArea = document.getElementById('transcript');
const analyzeBtn = document.getElementById('analyze-btn');
const dummyBtn = document.getElementById('dummy-btn');
const clearBtn = document.getElementById('clear-btn');
const saveBtn = document.getElementById('save-btn');
const geminiApiKeyInput = document.getElementById('gemini-api-key');
const useGeminiCheckbox = document.getElementById('use-gemini');
const geminiStatus = document.getElementById('gemini-status');
// フォームの各入力欄
const formFields = {
    companyName: document.getElementById('form-company-name'),
    address: document.getElementById('form-address'),
    amount: document.getElementById('form-amount'),
    contractDate: document.getElementById('form-contract-date'),
    period: document.getElementById('form-period'),
    counterparty: document.getElementById('form-counterparty'),
    notes: document.getElementById('form-notes'),
};
// ---- 音声認識の初期化 ----
const recognizer = new SpeechRecognizer();
// 音声認識の結果テキストを画面に表示する
let finalizedText = ''; // 確定済みテキストの累積（interim以外）
recognizer.onResult((text) => {
    // テキストエリアに表示（確定済み + 途中経過）
    transcriptArea.value = finalizedText + text;
});
// 確定テキストが届いたとき：累積 & コマンド検知
recognizer.onFinalResult((text) => {
    // 保存コマンドを検知してから累積（コマンド自体はテキストから除去）
    const cleaned = detectAndHandleSaveCommand(text);
    finalizedText += cleaned;
    transcriptArea.value = finalizedText;
});
// 音声認識の状態が変わったときにボタンの見た目を変える
recognizer.onStateChange((state) => {
    updateVoiceButton(state);
});
// ---- 音声入力ボタンの処理 ----
voiceBtn.addEventListener('click', () => {
    const currentState = recognizer.getState();
    if (currentState === 'recording') {
        // 録音中なら停止
        recognizer.stop();
    }
    else {
        // 停止中なら録音開始
        recognizer.start();
    }
});
/**
 * 音声ボタンの見た目を状態に合わせて変更する
 */
function updateVoiceButton(state) {
    if (state === 'recording') {
        voiceBtn.textContent = '⏹ 音声入力を停止';
        voiceBtn.classList.add('recording');
        voiceStatus.textContent = '録音中...';
        voiceStatus.className = 'status-badge recording';
    }
    else if (state === 'error') {
        voiceBtn.textContent = '🎤 音声入力を開始';
        voiceBtn.classList.remove('recording');
        voiceStatus.textContent = 'エラーが発生しました';
        voiceStatus.className = 'status-badge error';
    }
    else {
        voiceBtn.textContent = '🎤 音声入力を開始';
        voiceBtn.classList.remove('recording');
        voiceStatus.textContent = '待機中';
        voiceStatus.className = 'status-badge idle';
    }
}
// ---- 解析ボタンの処理 ----
analyzeBtn.addEventListener('click', async () => {
    const text = transcriptArea.value.trim();
    if (!text) {
        showToast('テキストがありません。音声入力かテキスト入力をしてください。', 'error');
        return;
    }
    // Gemini API を使うかどうか確認
    if (useGeminiCheckbox.checked) {
        const apiKey = geminiApiKeyInput.value.trim();
        if (!apiKey) {
            showToast('Gemini APIキーを入力してください。', 'error');
            return;
        }
        // Gemini API で解析
        geminiStatus.textContent = '解析中...';
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = '解析中...';
        const result = await analyzeWithGemini({ text, apiKey });
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = '📋 テキストを解析';
        if (result.success && result.data) {
            fillForm(result.data);
            geminiStatus.textContent = '✅ Gemini APIで解析完了';
            showToast('Gemini APIで解析しました！', 'success');
        }
        else {
            geminiStatus.textContent = `❌ エラー: ${result.error}`;
            showToast(`Gemini APIエラー: ${result.error}`, 'error');
            // フォールバック：ローカル解析を使う
            const localResult = parseContractText(text);
            fillForm(localResult);
        }
    }
    else {
        // ローカルのルールベース解析を使う
        const contractInfo = parseContractText(text);
        fillForm(contractInfo);
        showToast('テキストを解析してフォームに反映しました！', 'success');
    }
});
// ---- ダミーデータボタンの処理 ----
dummyBtn.addEventListener('click', () => {
    const dummy = getDummyContractData();
    fillForm(dummy);
    // ダミーテキストも表示する
    transcriptArea.value =
        '株式会社サンプルテックと契約金額500,000円で2026年4月1日から1年間の契約を締結します。' +
            '住所は東京都渋谷区渋谷1-2-3 サンプルビル5Fです。' +
            '担当者は山田太郎様。備考として支払いは月末締め翌月末払いで、' +
            '変更が生じた場合は事前に連絡することとします。';
    showToast('ダミーデータを読み込みました！', 'success');
});
// ---- クリアボタンの処理 ----
clearBtn.addEventListener('click', () => {
    if (!confirm('入力内容をすべてクリアしますか？'))
        return;
    transcriptArea.value = '';
    finalizedText = '';
    clearForm();
    showToast('クリアしました。', 'info');
});
// ---- 保存ボタンの処理 ----
saveBtn.addEventListener('click', () => {
    const contractInfo = getFormValues();
    // 入力チェック（会社名は必須）
    if (!contractInfo.companyName) {
        showToast('会社名は必ず入力してください。', 'error');
        formFields.companyName.focus();
        return;
    }
    // JSON形式で保存（実際のシステムではAPIに送ります）
    const json = JSON.stringify(contractInfo, null, 2);
    console.log('保存データ:', json);
    // ダウンロードとして保存する
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contract_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('保存しました！JSONファイルをダウンロードしました。', 'success');
});
// ---- Gemini APIキー入力フィールドの表示切り替え ----
const geminiSettings = document.getElementById('gemini-settings');
useGeminiCheckbox.addEventListener('change', () => {
    geminiSettings.style.display = useGeminiCheckbox.checked ? 'block' : 'none';
});
// ---- ヘルパー関数 ----
/**
 * 解析結果をフォームの各入力欄に入れる
 * @param info 契約情報
 */
function fillForm(info) {
    if (info.companyName)
        formFields.companyName.value = info.companyName;
    if (info.address)
        formFields.address.value = info.address;
    if (info.amount)
        formFields.amount.value = info.amount;
    if (info.contractDate)
        formFields.contractDate.value = info.contractDate;
    if (info.period)
        formFields.period.value = info.period;
    if (info.counterparty)
        formFields.counterparty.value = info.counterparty;
    if (info.notes)
        formFields.notes.value = info.notes;
    // 解析結果カードも更新する
    updateResultCard(info);
}
/**
 * フォームの値を読み取って ContractInfo オブジェクトを作る
 */
function getFormValues() {
    return {
        companyName: formFields.companyName.value || undefined,
        address: formFields.address.value || undefined,
        amount: formFields.amount.value || undefined,
        contractDate: formFields.contractDate.value || undefined,
        period: formFields.period.value || undefined,
        counterparty: formFields.counterparty.value || undefined,
        notes: formFields.notes.value || undefined,
    };
}
/**
 * フォームをすべて空にする
 */
function clearForm() {
    Object.values(formFields).forEach((field) => {
        field.value = '';
    });
    updateResultCard({});
}
/**
 * 解析結果カード（読み取り専用の表示欄）を更新する
 */
function updateResultCard(info) {
    const fields = [
        { key: 'companyName', id: 'result-company-name' },
        { key: 'address', id: 'result-address' },
        { key: 'amount', id: 'result-amount' },
        { key: 'contractDate', id: 'result-contract-date' },
        { key: 'period', id: 'result-period' },
        { key: 'counterparty', id: 'result-counterparty' },
        { key: 'notes', id: 'result-notes' },
    ];
    fields.forEach(({ key, id }) => {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = info[key] || '—（未入力）';
            el.className = info[key] ? 'result-value filled' : 'result-value empty';
        }
    });
}
/**
 * 画面右下にトースト通知（一時的なメッセージ）を表示する
 * @param message 表示するメッセージ
 * @param type メッセージの種類（success/error/info）
 */
function showToast(message, type) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    // 3秒後に自動で消える
    setTimeout(() => {
        toast.className = 'toast';
    }, 3000);
}
// ============================================================
// ---- 音声コマンド検知・自動保存 ----
// ============================================================
/** localStorage のキー */
const STORAGE_KEY = 'saved_contracts';
/**
 * 確定テキスト中に保存コマンドが含まれているか調べ、
 * 含まれていれば自動保存を実行してコマンド部分を除いた文字列を返す。
 * コマンドがなければテキストをそのまま返す。
 */
function detectAndHandleSaveCommand(text) {
    // 検知対象: 「追加して」「登録して」「保存して」「保存する」「登録する」「追加する」など
    const SAVE_REGEX = /(?:契約を?)?(?:追加|登録|保存)(?:して(?:ください)?|する(?:ね|よ)?|お願いします?)?/g;
    if (SAVE_REGEX.test(text)) {
        // コマンド部分を除去したテキストを保存対象にする
        const cleanedText = text.replace(SAVE_REGEX, '').trim();
        // 自動保存を非同期で実行（現在のtranscriptArea内容 + 新テキスト）
        const sourceText = (finalizedText + cleanedText).trim();
        void autoSaveContract(sourceText);
        return cleanedText;
    }
    return text;
}
/**
 * テキストを解析してフォームに反映し、localStorageに保存する
 */
async function autoSaveContract(text) {
    if (!text.trim()) {
        showToast('保存するテキストがありません。', 'error');
        return;
    }
    showToast('🔍 解析中...', 'info');
    let contractInfo;
    // Gemini が有効なら Gemini で解析、そうでなければローカル解析
    if (useGeminiCheckbox.checked) {
        const apiKey = geminiApiKeyInput.value.trim();
        if (apiKey) {
            const result = await analyzeWithGemini({ text, apiKey });
            contractInfo = result.success && result.data ? result.data : parseContractText(text);
        }
        else {
            contractInfo = parseContractText(text);
        }
    }
    else {
        contractInfo = parseContractText(text);
    }
    // フォームを更新
    fillForm(contractInfo);
    // localStorageに保存
    const saved = saveToLocalStorage(contractInfo);
    renderSavedContracts();
    const count = loadFromLocalStorage().length;
    showToast(`✅ 契約を保存しました！（合計 ${count} 件）`, 'success');
    // 次の入力のためにテキストエリアをリセット
    finalizedText = '';
    transcriptArea.value = '';
}
// ---- localStorage 操作 ----
/**
 * 契約情報を localStorage に追加保存する
 */
function saveToLocalStorage(contract) {
    const entry = {
        id: Date.now().toString(),
        savedAt: new Date().toISOString(),
        contract,
    };
    const existing = loadFromLocalStorage();
    existing.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    return entry;
}
/**
 * localStorage から保存済み契約一覧を読み込む
 */
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    }
    catch {
        return [];
    }
}
/**
 * localStorage から指定 ID の契約を削除する
 */
function deleteFromLocalStorage(id) {
    const updated = loadFromLocalStorage().filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}
// ---- 保存済み一覧の描画 ----
/**
 * 保存済み契約一覧セクションを更新する
 */
function renderSavedContracts() {
    const listEl = document.getElementById('saved-contracts-list');
    if (!listEl)
        return;
    const contracts = loadFromLocalStorage();
    if (contracts.length === 0) {
        listEl.innerHTML = '<p class="empty-list">まだ保存された契約はありません。</p>';
        return;
    }
    // 新しい順に表示
    const sorted = [...contracts].reverse();
    listEl.innerHTML = sorted
        .map((item) => {
        const date = new Date(item.savedAt);
        const label = date.toLocaleString('ja-JP', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });
        const c = item.contract;
        const summary = [
            c.companyName && `🏢 ${c.companyName}`,
            c.amount && `💰 ${c.amount}`,
            c.contractDate && `📅 ${c.contractDate}`,
            c.counterparty && `🤝 ${c.counterparty}`,
        ]
            .filter(Boolean)
            .join('　');
        return `
        <div class="saved-contract-item" data-id="${item.id}">
          <div class="saved-contract-meta">
            <span class="saved-contract-date">${label}</span>
            <button class="btn-icon delete-btn" data-id="${item.id}" title="削除">🗑</button>
          </div>
          <div class="saved-contract-summary">${summary || '（情報なし）'}</div>
          <button class="btn btn-secondary load-btn" data-id="${item.id}">📋 フォームに読み込む</button>
        </div>
      `;
    })
        .join('');
    // 削除ボタン
    listEl.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            if (confirm('この契約を削除しますか？')) {
                deleteFromLocalStorage(id);
                renderSavedContracts();
                showToast('削除しました。', 'info');
            }
        });
    });
    // フォームに読み込むボタン
    listEl.querySelectorAll('.load-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            const found = loadFromLocalStorage().find((s) => s.id === id);
            if (found) {
                fillForm(found.contract);
                showToast('フォームに読み込みました。', 'success');
            }
        });
    });
}
// ---- 初期化処理 ----
// ページが読み込まれたときに最初の状態を設定する
document.addEventListener('DOMContentLoaded', () => {
    updateVoiceButton('idle');
    updateResultCard({});
    geminiSettings.style.display = 'none'; // Gemini設定は最初は非表示
    renderSavedContracts(); // 保存済み一覧を表示
});
//# sourceMappingURL=main.js.map