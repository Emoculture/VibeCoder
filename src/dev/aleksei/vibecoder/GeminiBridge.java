package dev.aleksei.vibecoder;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.text.InputFilter;
import android.text.InputType;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

/** Opt-in text-only Gemini client. Never exposes the API key to the game page. */
final class GeminiBridge {
  private static final String ENDPOINT =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
  private static final int PROMPT_LIMIT = 1600;
  private static final int ANSWER_LIMIT = 2400;
  private static final int RESPONSE_BYTES = 65536;
  private static final int TOTAL_TIMEOUT_MS = 35000;
  private final Activity activity;
  private final WebView web;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private final ExecutorService worker = Executors.newSingleThreadExecutor();
  private final GeminiKeyStore keyStore;
  private volatile String apiKey;
  private boolean closed;
  private AlertDialog configDialog;
  private Request active;

  private static final class Request {
    final String id;
    volatile HttpsURLConnection connection;
    volatile boolean cancelled;
    Runnable timeout;
    Request(String id) { this.id = id; }
    void cancel() {
      cancelled = true;
      HttpsURLConnection conn = connection;
      if (conn != null) new Thread(new Runnable() {
        @Override public void run() { conn.disconnect(); }
      }, "Gemini-cancel").start();
    }
  }

  GeminiBridge(Activity activity, WebView web) {
    this.activity = activity;
    this.web = web;
    this.keyStore = new GeminiKeyStore(activity);
    this.apiKey = keyStore.load();
  }

  @JavascriptInterface public boolean isConfigured() {
    return apiKey != null;
  }

  @JavascriptInterface public void configure() {
    ui.post(new Runnable() { @Override public void run() {
      if (closed || configDialog != null || activity.isFinishing()) return;
      final EditText keyInput = new EditText(activity);
      keyInput.setSingleLine(true);
      keyInput.setHint("Ключ Gemini API");
      keyInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
      keyInput.setImeOptions(EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
      keyInput.setSaveEnabled(false);
      if (Build.VERSION.SDK_INT >= 26) keyInput.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
      keyInput.setFilters(new InputFilter[] { new InputFilter.LengthFilter(256) });
      FrameLayout container = new FrameLayout(activity);
      int pad = Math.round(24 * activity.getResources().getDisplayMetrics().density);
      container.setPadding(pad, 0, pad, 0);
      container.addView(keyInput, new FrameLayout.LayoutParams(-1, -2));
      final AlertDialog dialog = new AlertDialog.Builder(activity)
          .setTitle("Gemini 3.5 Flash-Lite")
          .setMessage("Только когда ты сам отправишь сообщение в режиме Gemini, его текст уйдёт Google. "
              + "Запросы расходуют квоту твоего ключа и могут быть платными. Не отправляй личные данные. "
              + "Ключ хранится зашифрованным на этом устройстве. Удалить его можно через настройки Gemini.")
          .setView(container)
          .setPositiveButton("Подключить", null)
          .setNegativeButton("Отмена", null)
          .setNeutralButton("Удалить ключ", null)
          .create();
      configDialog = dialog;
      dialog.setOnDismissListener(new DialogInterface.OnDismissListener() {
        @Override public void onDismiss(DialogInterface d) {
        keyInput.getText().clear();
        if (configDialog == dialog) configDialog = null;
      }});
      Window window = dialog.getWindow();
      if (window != null) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE);
      dialog.show();
      dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(new View.OnClickListener() {
        @Override public void onClick(View v) {
        if (!keyStore.clear()) { keyInput.setError("Не получилось удалить ключ. Попробуй ещё раз."); return; }
        apiKey = null;
        finishActive("Gemini отключён.", true);
        dialog.dismiss();
      }});
      dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(new View.OnClickListener() {
        @Override public void onClick(View v) {
        String candidate = keyInput.getText().toString().trim();
        if (!candidate.matches("[A-Za-z0-9_-]{20,256}")) {
          keyInput.setError("Проверь ключ: вставь только сам ключ Gemini API.");
          return;
        }
        if (!keyStore.save(candidate)) { keyInput.setError("Телефон не смог защитить ключ. Ключ не сохранён."); return; }
        finishActive("Ключ Gemini изменён.", true);
        apiKey = candidate;
        dialog.dismiss();
      }});
    }});
  }

  @JavascriptInterface public void reply(String requestId, String prompt) {
    if (requestId == null || !requestId.matches("[A-Za-z0-9_.:-]{1,96}")) return;
    ui.post(new Runnable() { @Override public void run() {
      if (closed) return;
      final String key = apiKey;
      if (key == null) { deliver(requestId, null, "Сначала подключи ключ Gemini."); return; }
      if (prompt == null || prompt.length() > PROMPT_LIMIT || prompt.trim().isEmpty()) {
        deliver(requestId, null, "Введи сообщение от 1 до " + PROMPT_LIMIT + " символов.");
        return;
      }
      if (prompt.contains(key)) { deliver(requestId, null, "Не отправляй API-ключ в чат."); return; }
      if (active != null) { deliver(requestId, null, "Дождись ответа на предыдущий запрос."); return; }
      final Request req = new Request(requestId);
      active = req;
      req.timeout = new Runnable() { @Override public void run() {
        if (active == req) finishActive("Gemini не ответил вовремя. Попробуй ещё раз.", true);
      }};
      ui.postDelayed(req.timeout, TOTAL_TIMEOUT_MS);
      worker.execute(new Runnable() { @Override public void run() {
        if (req.cancelled) return;
        String answer = null, error = null;
        try {
          answer = send(req, key, prompt);
        } catch (GeminiError e) {
          error = e.getMessage();
        } catch (SocketTimeoutException e) {
          error = "Gemini не ответил вовремя. Попробуй ещё раз.";
        } catch (IOException e) {
          error = "Не удалось связаться с Google. Проверь интернет.";
        } catch (Exception e) {
          error = "Gemini вернул ответ в неожиданном формате.";
        }
        final String text = answer, message = error;
        ui.post(new Runnable() { @Override public void run() {
          if (closed || active != req) return;
          ui.removeCallbacks(req.timeout);
          active = null;
          deliver(req.id, text, message);
        }});
      }});
    }});
  }

  private void finishActive(String error, boolean notify) {
    Request req = active;
    if (req == null) return;
    active = null;
    ui.removeCallbacks(req.timeout);
    req.cancel();
    if (notify) deliver(req.id, null, error);
  }

  void destroy() {
    closed = true;
    apiKey = null;
    if (configDialog != null) configDialog.dismiss();
    finishActive(null, false);
    ui.removeCallbacksAndMessages(null);
    worker.shutdownNow();
  }

  private void deliver(String id, String text, String error) {
    if (closed || !MainActivity.GAME_URL.equals(web.getUrl())) return;
    // Quote all arguments; even a model reply containing JS remains inert text.
    web.evaluateJavascript("if (typeof window.vibeGeminiResult === 'function') window.vibeGeminiResult("
        + js(id) + "," + js(text) + "," + js(error) + ");", null);
  }

  private static String js(String value) {
    return value == null ? "null" : JSONObject.quote(value).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
  }

  private static String send(Request req, String key, String prompt) throws Exception {
    JSONObject parameters = new JSONObject().put("maxOutputTokens", 640)
        .put("thinkingConfig", new JSONObject().put("thinkingLevel", "MINIMAL"));
    JSONObject content = new JSONObject().put("role", "user")
        .put("parts", new JSONArray().put(new JSONObject().put("text", prompt)));
    byte[] body = new JSONObject().put("contents", new JSONArray().put(content))
        .put("generationConfig", parameters).toString().getBytes(StandardCharsets.UTF_8);
    HttpsURLConnection conn = (HttpsURLConnection) new URL(ENDPOINT).openConnection();
    req.connection = conn;
    try {
      if (req.cancelled) throw new IOException("Cancelled");
      conn.setInstanceFollowRedirects(false);
      conn.setConnectTimeout(10000);
      conn.setReadTimeout(20000);
      conn.setUseCaches(false);
      conn.setRequestMethod("POST");
      conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
      conn.setRequestProperty("Accept", "application/json");
      conn.setRequestProperty("x-goog-api-key", key);
      conn.setDoOutput(true);
      conn.setFixedLengthStreamingMode(body.length);
      try (OutputStream out = conn.getOutputStream()) { out.write(body); }
      int status = conn.getResponseCode();
      if (status != 200) throw new GeminiError(errorForStatus(status));
      int declared = conn.getContentLength();
      if (declared > RESPONSE_BYTES) throw new GeminiError("Ответ Gemini слишком большой.");
      byte[] buffer = new byte[4096];
      try (InputStream in = conn.getInputStream(); ByteArrayOutputStream response = new ByteArrayOutputStream()) {
        int n;
        while ((n = in.read(buffer)) != -1) {
          if (req.cancelled) throw new IOException("Cancelled");
          if (response.size() + n > RESPONSE_BYTES) throw new GeminiError("Ответ Gemini слишком большой.");
          response.write(buffer, 0, n);
        }
        return parse(response.toString(StandardCharsets.UTF_8.name())).replace(key, "[ключ скрыт]");
      }
    } finally {
      req.connection = null;
      conn.disconnect();
    }
  }

  private static String parse(String response) throws Exception {
    JSONObject parsed = new JSONObject(response);
    JSONArray candidates = parsed.optJSONArray("candidates");
    JSONObject first = candidates != null ? candidates.optJSONObject(0) : null;
    JSONObject content = first != null ? first.optJSONObject("content") : null;
    JSONArray parts = content != null ? content.optJSONArray("parts") : null;
    StringBuilder result = new StringBuilder();
    if (parts != null) for (int i = 0; i < parts.length() && result.length() < ANSWER_LIMIT; i++) {
      JSONObject part = parts.optJSONObject(i);
      if (part != null && !part.optBoolean("thought")) {
        String text = part.optString("text", "");
        result.append(text, 0, Math.min(ANSWER_LIMIT - result.length(), text.length()));
      }
    }
    if (result.length() > 0 && Character.isHighSurrogate(result.charAt(result.length() - 1)))
      result.setLength(result.length() - 1);
    String text = result.toString().trim();
    if (text.isEmpty()) throw new GeminiError("Gemini не прислал текстовый ответ.");
    return text;
  }

  private static String errorForStatus(int status) {
    if (status == 400 || status == 401 || status == 403)
      return "Google отклонил запрос. Проверь ключ и доступ к модели в Google AI Studio.";
    if (status == 404) return "Google не нашёл модель Gemini 3.5 Flash-Lite для этого ключа.";
    if (status == 429) return "Исчерпан лимит Gemini. Попробуй позже или проверь квоту ключа.";
    if (status >= 500) return "Gemini временно недоступен. Попробуй позже.";
    return "Google не принял запрос.";
  }

  private static final class GeminiError extends Exception {
    private static final long serialVersionUID = 1L;
    GeminiError(String message) { super(message); }
  }
}
