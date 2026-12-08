package dev.aleksei.vibecoder;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.widget.Toast;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.View;
import android.view.Window;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;

public class MainActivity extends Activity {
  static final String GAME_URL = "file:///android_asset/index.html";
  private static final String CREATOR_PAGE = "https://github.com/Emoculture";
  private WebView web;
  private GeminiBridge gemini;

  @SuppressWarnings("deprecation") @Override public void onCreate(Bundle b) {
    super.onCreate(b);
    Window w=getWindow();
    w.setStatusBarColor(0xff101e1c);
    w.setNavigationBarColor(0xff101e1c);
    FrameLayout root=new FrameLayout(this);
    root.setBackgroundColor(0xff101e1c);
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View view, WindowInsets insets) {
        view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
            insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
        return insets.consumeSystemWindowInsets();
      }
    });
    web=new WebView(this);
    web.setBackgroundColor(0xff101e1c);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.getSettings().setAllowFileAccess(false);
    web.getSettings().setAllowFileAccessFromFileURLs(false);
    web.getSettings().setAllowUniversalAccessFromFileURLs(false);
    web.getSettings().setAllowContentAccess(false);
    web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
    web.getSettings().setSupportMultipleWindows(false);
    web.getSettings().setBlockNetworkLoads(true);
    web.getSettings().setSaveFormData(false);
    web.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
        if (r.isForMainFrame() && r.hasGesture() && CREATOR_PAGE.equals(r.getUrl().toString())) {
          try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(CREATOR_PAGE)).addCategory(Intent.CATEGORY_BROWSABLE));
          } catch (ActivityNotFoundException e) {
            Toast.makeText(MainActivity.this, "Не найден браузер для ссылки GitHub", Toast.LENGTH_SHORT).show();
          }
        }
        // Never allow any web navigation inside the bridge-enabled game view.
        return true;
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
        Uri uri=r.getUrl();
        if (r.isForMainFrame() && GAME_URL.equals(uri.toString())) return null;
        if (!r.isForMainFrame() &&
            uri.toString().matches("file:///android_asset/[A-Za-z0-9_-]+\\.(js|css|png|jpg|webp|woff2)"))
          return null;
        return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
      }
    });
    gemini=new GeminiBridge(this,web);
    web.addJavascriptInterface(gemini,"VibeGemini");
    root.addView(web,new FrameLayout.LayoutParams(-1,-1));
    setContentView(root); root.requestApplyInsets();
    web.loadUrl(GAME_URL);
  }

  @Override protected void onDestroy() {
    if (gemini != null) gemini.destroy();
    if (web != null) {
      web.removeJavascriptInterface("VibeGemini");
      android.view.ViewParent parent=web.getParent();
      if (parent instanceof android.view.ViewGroup) ((android.view.ViewGroup) parent).removeView(web);
      web.destroy();
    }
    super.onDestroy();
  }
}
