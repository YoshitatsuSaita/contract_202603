/**
 * types.ts
 * アプリ全体で使う「型（Type）」を定義するファイルです。
 * 型とは「このデータはこういう形をしていますよ」という設計図のようなものです。
 */

/**
 * 契約書の情報をまとめる型。
 * 各フィールドが「?」になっているのは「なくてもいい（省略可能）」という意味です。
 */
export interface ContractInfo {
  companyName?: string;   // 会社名
  address?: string;       // 住所
  amount?: string;        // 契約金額
  contractDate?: string;  // 契約日
  period?: string;        // 契約期間
  counterparty?: string;  // 契約相手
  notes?: string;         // 備考
}

/**
 * Gemini API に送るリクエストの型。
 * 将来的にAI連携を追加するときに使います。
 */
export interface GeminiRequest {
  text: string;           // 解析したい音声テキスト
  apiKey: string;         // Gemini API キー
}

/**
 * Gemini API から返ってくるレスポンスの型。
 */
export interface GeminiResponse {
  success: boolean;       // 成功したかどうか
  data?: ContractInfo;    // 解析結果の契約情報
  error?: string;         // エラーメッセージ（失敗したとき）
}

/**
 * 音声認識の状態を表す型。
 * 「recording」=録音中、「idle」=待機中、「error」=エラー
 */
export type RecognitionState = 'idle' | 'recording' | 'error';

/**
 * localStorageに保存する契約データの型。
 * ContractInfo に ID と保存日時を加えたものです。
 */
export interface SavedContract {
  id: string;         // ユニークID（保存時刻ベース）
  savedAt: string;    // 保存日時（ISO 8601形式）
  contract: ContractInfo;
}
