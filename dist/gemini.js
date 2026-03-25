/**
 * gemini.ts
 * Google の AI「Gemini API」と連携するためのファイルです。
 * 現在はプレースホルダー（空の枠組み）になっています。
 * APIキーを設定すれば、より高精度な契約書解析ができるようになります。
 *
 * 【使い方】
 * 1. Google AI Studio (https://aistudio.google.com/) でAPIキーを取得する
 * 2. index.html の <input id="gemini-api-key"> にAPIキーを入力する
 * 3. analyzeWithGemini() 関数が自動的にGemini APIを使って解析します
 */
// Gemini API のエンドポイント（接続先URL）
// gemini-2.0-flash モデルを使用（高速・低コスト）
const GEMINI_API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
/**
 * Gemini API を使って音声テキストを解析する関数。
 *
 * @param request APIキーと解析したいテキスト
 * @returns 解析結果の契約情報（失敗した場合はエラーメッセージ）
 */
export async function analyzeWithGemini(request) {
    // APIキーが設定されていない場合は使用しない
    if (!request.apiKey || request.apiKey.trim() === '') {
        return {
            success: false,
            error: 'APIキーが設定されていません。',
        };
    }
    // Gemini API に送るプロンプト（指示文）を作成
    const prompt = `
以下の音声テキストから契約書の情報を抽出してください。
JSON形式で返してください。存在しない項目は null にしてください。

音声テキスト:
${request.text}

返答形式（JSONのみ。説明文は不要）:
{
  "companyName": "会社名（文字列 or null）",
  "address": "住所（文字列 or null）",
  "amount": "契約金額（文字列 or null）",
  "contractDate": "契約日（文字列 or null）",
  "period": "契約期間（文字列 or null）",
  "counterparty": "契約相手（文字列 or null）",
  "notes": "備考（文字列 or null）"
}
`;
    try {
        // Gemini API にリクエストを送る
        const response = await fetch(`${GEMINI_API_ENDPOINT}?key=${request.apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [{ text: prompt }],
                    },
                ],
                generationConfig: {
                    temperature: 0.1, // 応答の「ランダム性」を低くして安定させる
                    maxOutputTokens: 512, // 最大出力トークン数
                },
            }),
        });
        // HTTPエラーの場合
        if (!response.ok) {
            const errorData = await response.json();
            return {
                success: false,
                error: `Gemini APIエラー: ${errorData?.error?.message || response.statusText}`,
            };
        }
        // レスポンスを取得
        const data = await response.json();
        // Gemini のレスポンスからテキスト部分を取り出す
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        // JSON部分だけを抽出（マークダウンの```json...```を除去）
        const jsonText = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        // JSON をパース（解析）して ContractInfo に変換
        const parsed = JSON.parse(jsonText);
        // null を undefined に変換して ContractInfo 型に合わせる
        const contractInfo = {
            companyName: parsed.companyName ?? undefined,
            address: parsed.address ?? undefined,
            amount: parsed.amount ?? undefined,
            contractDate: parsed.contractDate ?? undefined,
            period: parsed.period ?? undefined,
            counterparty: parsed.counterparty ?? undefined,
            notes: parsed.notes ?? undefined,
        };
        return { success: true, data: contractInfo };
    }
    catch (error) {
        // ネットワークエラーやJSONパースエラーの場合
        return {
            success: false,
            error: `解析中にエラーが発生しました: ${error.message}`,
        };
    }
}
//# sourceMappingURL=gemini.js.map