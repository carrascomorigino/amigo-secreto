package app.amigo;
import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.*;
import android.view.Window;

public class Main extends Activity {
  WebView w;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setStatusBarColor(Color.parseColor("#f6f1ea"));
    getWindow().setNavigationBarColor(Color.parseColor("#f6f1ea"));
    w = new WebView(this);
    w.setBackgroundColor(Color.parseColor("#f6f1ea"));
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    w.setWebViewClient(new WebViewClient() {
      boolean ext(String u) {
        if (u.startsWith("file:")) return false;
        try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(u))); } catch (Exception e) {}
        return true;
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return ext(u); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return ext(r.getUrl().toString()); }
    });
    w.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onJsConfirm(WebView v, String u, String m, final JsResult r) {
        new AlertDialog.Builder(Main.this).setMessage(m)
          .setPositiveButton("OK", (d, i) -> r.confirm())
          .setNegativeButton("Cancelar", (d, i) -> r.cancel())
          .setOnCancelListener(d -> r.cancel()).show();
        return true;
      }
    });
    setContentView(w);
    w.loadUrl("file:///android_asset/index.html");
  }
  @Override public void onBackPressed() { finish(); }
}
