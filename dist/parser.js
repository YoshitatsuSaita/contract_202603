/**
 * parser.ts
 * 音声で入力されたテキストを解析して、契約書の各項目に振り分けるファイルです。
 * キーワードや正規表現（文字のパターンマッチング）を使って情報を取り出します。
 * 将来的にはGemini APIに置き換えることができます。
 */
/**
 * テキストから契約書の情報を抽出する関数。
 * 例：「株式会社サンプルと契約金額100万円で...」→ 各フィールドに分ける
 *
 * @param text 音声認識で取得したテキスト
 * @returns ContractInfo 整理された契約情報
 */
export function parseContractText(text) {
    const result = {};
    // ---- 会社名の抽出 ----
    // 「株式会社〇〇」「〇〇株式会社」「有限会社〇〇」などのパターンを探す
    // 末尾の「と」「が」「の」「へ」「は」「を」などの助詞を除去する
    const companyMatch = text.match(/([^\s、。,と]+(?:株式会社|有限会社|合同会社|合資会社|一般社団法人|公益財団法人))/) ||
        text.match(/(株式会社|有限会社|合同会社|合資会社)[^\s、。,と（(]+/);
    if (companyMatch) {
        // 末尾の助詞（と/が/の/は/を/へ/に/で）を取り除く
        result.companyName = companyMatch[0].replace(/[とがのはをへにで]$/, '').trim();
    }
    // ---- 住所の抽出 ----
    // 「〇〇県〇〇市」「〇〇区」「〇〇丁目」などのパターンを探す
    const addressMatch = text.match(/(?:東京都|大阪府|京都府|北海道|[^\s]{2,3}県)[^\s。、]{5,50}/);
    if (addressMatch) {
        result.address = addressMatch[0].trim();
    }
    // ---- 契約金額の抽出 ----
    // 「100万円」「50,000円」「¥100000」などのパターンを探す
    const amountMatch = text.match(/[¥￥]?\d[\d,]*(?:万|千|百)?円/) ||
        text.match(/\d+(?:\.\d+)?万円/) ||
        text.match(/金額[はが]?\s*([¥￥]?\d[\d,]*(?:万|千|百)?円)/);
    if (amountMatch) {
        result.amount = amountMatch[0].replace(/金額[はが]?\s*/, '').trim();
    }
    // ---- 契約日の抽出 ----
    // 「2024年1月15日」「令和6年3月1日」「2024/01/15」などのパターンを探す
    const dateMatch = text.match(/(?:令和|昭和|平成)\d+年\d+月\d+日/) ||
        text.match(/\d{4}年\d{1,2}月\d{1,2}日/) ||
        text.match(/\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}/);
    if (dateMatch) {
        result.contractDate = dateMatch[0].trim();
    }
    // ---- 契約期間の抽出 ----
    // 「1年間」「6ヶ月」「2024年4月から2025年3月まで」などのパターンを探す
    const periodMatch = text.match(/\d+[年月週日]間/) ||
        text.match(/\d+ヶ?月/) ||
        text.match(/(?:から|〜).{2,20}(?:まで|迄)/);
    if (periodMatch) {
        result.period = periodMatch[0].trim();
    }
    // ---- 契約相手の抽出 ----
    // 「山田太郎様」「田中部長」「〇〇担当者」などのパターンを探す
    const counterpartyMatch = text.match(/(?:担当者?|相手方?|契約先)[はが]?\s*([^\s、。,]{2,20}(?:様|さん|氏)?)/) ||
        text.match(/([^\s]{2,8}(?:様|さん|氏))/);
    if (counterpartyMatch) {
        result.counterparty = (counterpartyMatch[1] || counterpartyMatch[0]).trim();
    }
    // ---- 備考の抽出 ----
    // 「備考」「その他」「特記事項」に続くテキストを探す
    const notesMatch = text.match(/(?:備考|その他|特記事項|注意事項)[はが:：]?\s*([^。]{5,})/);
    if (notesMatch) {
        result.notes = notesMatch[1].trim();
    }
    return result;
}
/**
 * ダミーデータを生成する関数（テスト用）。
 * 実際のAPIが使えない環境でも動作確認ができます。
 *
 * @returns ContractInfo サンプルの契約情報
 */
export function getDummyContractData() {
    return {
        companyName: '株式会社サンプルテック',
        address: '東京都渋谷区渋谷1-2-3 サンプルビル5F',
        amount: '500,000円（税別）',
        contractDate: '2026年4月1日',
        period: '1年間（自動更新あり）',
        counterparty: '山田太郎様',
        notes: '支払いは月末締め翌月末払い。変更が生じた場合は事前に連絡すること。',
    };
}
//# sourceMappingURL=parser.js.map