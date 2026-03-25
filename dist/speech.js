/**
 * speech.ts
 * ブラウザの「音声認識機能（Web Speech API）」を使うためのファイルです。
 * マイクから話した言葉をテキストに変換します。
 */
/**
 * SpeechRecognitionクラスはブラウザによって名前が違うため、
 * どちらでも使えるように対応しています（ChromeはwebkitSpeechRecognition）。
 */
const SpeechRecognitionAPI = window.SpeechRecognition ||
    window.webkitSpeechRecognition;
/**
 * 音声認識を管理するクラス。
 * 「開始」「停止」「テキスト取得」などの機能をまとめています。
 */
export class SpeechRecognizer {
    constructor() {
        // 現在の状態（録音中 or 待機中 or エラー）
        this.state = 'idle';
        // 音声認識の結果テキストが変わったときに呼ばれる関数
        this.onResultCallback = null;
        // 確定済みテキストのみ受け取るコールバック（コマンド検知などに使う）
        this.onFinalResultCallback = null;
        // 状態が変わったときに呼ばれる関数
        this.onStateChangeCallback = null;
        // ブラウザが音声認識に対応していない場合はエラーを出す
        if (!SpeechRecognitionAPI) {
            console.error('このブラウザは音声認識に対応していません。Google Chromeを使ってください。');
            return;
        }
        // 音声認識の設定
        this.recognition = new SpeechRecognitionAPI();
        this.recognition.lang = 'ja-JP'; // 日本語を認識する
        this.recognition.interimResults = true; // 途中経過も表示する
        this.recognition.continuous = true; // 話し続けても認識し続ける
        // 音声認識の結果を受け取ったときの処理
        this.recognition.onresult = (event) => {
            let finalText = '';
            let interimText = '';
            // 認識結果を「確定済み」と「途中」に分けて取得
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalText += transcript; // 確定したテキスト
                }
                else {
                    interimText += transcript; // まだ確定していないテキスト
                }
            }
            // 確定テキストがあればonFinalResultCallbackを呼ぶ
            if (finalText && this.onFinalResultCallback) {
                this.onFinalResultCallback(finalText);
            }
            // コールバック関数があれば呼び出す（テキストを画面に渡す）
            if (this.onResultCallback) {
                this.onResultCallback(finalText || interimText);
            }
        };
        // 音声認識が終わったとき（自動停止）
        this.recognition.onend = () => {
            // 録音中だった場合は再開する（continousモードでも自動停止することがあるため）
            if (this.state === 'recording') {
                this.recognition.start();
            }
        };
        // エラーが起きたとき
        this.recognition.onerror = (event) => {
            console.error('音声認識エラー:', event.error);
            this.setState('error');
        };
    }
    /**
     * 音声認識を開始する
     */
    start() {
        if (!this.recognition) {
            alert('音声認識が使えません。Google Chromeを使ってください。');
            return;
        }
        if (this.state === 'recording')
            return; // すでに録音中なら何もしない
        this.recognition.start();
        this.setState('recording');
    }
    /**
     * 音声認識を停止する
     */
    stop() {
        if (!this.recognition)
            return;
        this.recognition.stop();
        this.setState('idle');
    }
    /**
     * 現在の状態を取得する
     */
    getState() {
        return this.state;
    }
    /**
     * 音声認識の結果を受け取るコールバック関数を登録する
     * @param callback テキストを受け取る関数
     */
    onResult(callback) {
        this.onResultCallback = callback;
    }
    /**
     * 確定済みテキストのみを受け取るコールバック関数を登録する
     * 途中経過（interim）は含まず、認識が確定したテキストだけが届く
     * @param callback 確定テキストを受け取る関数
     */
    onFinalResult(callback) {
        this.onFinalResultCallback = callback;
    }
    /**
     * 状態変化を受け取るコールバック関数を登録する
     * @param callback 状態を受け取る関数
     */
    onStateChange(callback) {
        this.onStateChangeCallback = callback;
    }
    /**
     * 状態を変更して、コールバックを呼ぶ（内部用）
     */
    setState(state) {
        this.state = state;
        if (this.onStateChangeCallback) {
            this.onStateChangeCallback(state);
        }
    }
}
//# sourceMappingURL=speech.js.map