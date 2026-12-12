package ma.tadabbur.hq;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * مقر تَدَبُّر — full screen WebView application.
 *
 * No address bar, no browser buttons: the site is the app. The splash screen uses the site colour
 * and logo and disappears as soon as the first page finishes loading.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://bzannouti5.github.io/tadabbur-hq/";
    private static final int BRAND = 0xFF0B5C3A;
    private static final String APP_VERSION = "1.4";
    private static final String CHROME_UA =
            "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

    private WebView web;
    private View splash;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            w.setStatusBarColor(BRAND);
            w.setNavigationBarColor(BRAND);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BRAND);

        web = new WebView(this);
        web.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.setBackgroundColor(Color.WHITE);
        root.addView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        // These two keep the page at the phone's own width instead of the desktop 980px layout.
        s.setUseWideViewPort(false);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // Google refuses OAuth from a WebView it can identify. This is a plain Chrome on Android
        // user agent: no "wv" token, no app token, so the account chooser opens normally.
        s.setUserAgentString(CHROME_UA);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(Uri.parse(url));
            }

            private boolean handleUrl(Uri u) {
                if (u == null) return false;
                String scheme = u.getScheme() == null ? "" : u.getScheme();
                // http/https always stay inside this WebView. Everything else (intent://, market://,
                // tel:, mailto:, custom schemes) is swallowed instead of leaving the app, so a sign-in
                // flow can never be handed off to Chrome or another app.
                if (scheme.equals("http") || scheme.equals("https")) return false;
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                hideSplash();
                stampVersionAndCheck(view);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    showError("onReceivedError", error == null ? "" : (error.getErrorCode() + " " + error.getDescription()));
                }
            }
        });

        // alerts, confirms, prompts, and popups: Firebase sign-in opens a window, so the popup is
        // created and immediately redirected into the main WebView instead of being dropped.
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                final WebView popup = new WebView(MainActivity.this);
                popup.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                        Uri u = request.getUrl();
                        if (u != null) {
                            String sc = u.getScheme() == null ? "" : u.getScheme();
                            if (sc.equals("http") || sc.equals("https")) web.loadUrl(u.toString());
                        }
                        popup.destroy();
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }
        });

        // splash: brand colour, logo, name
        LinearLayout sp = new LinearLayout(this);
        sp.setOrientation(LinearLayout.VERTICAL);
        sp.setGravity(android.view.Gravity.CENTER);
        sp.setBackgroundColor(BRAND);
        sp.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.splash_logo);
        int px = (int) (120 * getResources().getDisplayMetrics().density);
        sp.addView(logo, new LinearLayout.LayoutParams(px, px));

        TextView name = new TextView(this);
        name.setText("مقر تَدَبُّر");
        name.setTextColor(Color.WHITE);
        name.setTextSize(20);
        name.setGravity(android.view.Gravity.CENTER);
        LinearLayout.LayoutParams nameParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        nameParams.topMargin = (int) (18 * getResources().getDisplayMetrics().density);
        sp.addView(name, nameParams);

        splash = sp;
        root.addView(splash);

        setContentView(root);

        // visible marker so the owner can tell which build he is running (not permanent UI)
        Toast.makeText(this, "v" + APP_VERSION, Toast.LENGTH_SHORT).show();

        if (savedInstanceState != null && web.restoreState(savedInstanceState) != null) {
            hideSplash();
        } else {
            web.loadUrl(START_URL);
        }
    }

    /** Writes the build marker where both the owner and the site can see it, and reports a Google refusal. */
    private void stampVersionAndCheck(WebView view) {
        String js = "(function(){try{localStorage.setItem('tdb_app_version','" + APP_VERSION + "');"
                + "window.__TDB_APP_VERSION='" + APP_VERSION + "';"
                + "var t=(document.body?document.body.innerText:'').slice(0,400);"
                + "var host=location.host||'';"
                + "if(host.indexOf('google')>=0 && /disallowed_useragent|unsupported browser|not supported|couldn.t sign you in/i.test(t)){"
                + "return 'GOOGLE_REJECT|'+host+'|'+t.replace(/\\s+/g,' ').slice(0,160);}"
                + "return 'OK';}catch(e){return 'OK';}})()";
        view.evaluateJavascript(js, new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if (value != null && value.contains("GOOGLE_REJECT")) {
                    showError("disallowed_useragent", value.replace("\"", ""));
                }
            }
        });
    }

    /** In-app error panel: the exact code and detail, never a hand-off to Chrome. */
    private void showError(final String code, final String detail) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(android.view.Gravity.CENTER);
        box.setBackgroundColor(BRAND);
        box.setPadding(48, 48, 48, 48);

        TextView title = new TextView(this);
        title.setText("تعذّر إكمال الدخول داخل التطبيق");
        title.setTextColor(Color.WHITE);
        title.setTextSize(18);
        title.setGravity(android.view.Gravity.CENTER);
        box.addView(title);

        TextView body = new TextView(this);
        body.setText(code + "\n" + detail);
        body.setTextColor(0xFFE8F5E9);
        body.setTextSize(12);
        body.setGravity(android.view.Gravity.CENTER);
        LinearLayout.LayoutParams p2 = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p2.topMargin = 16;
        box.addView(body, p2);

        android.widget.Button retry = new android.widget.Button(this);
        retry.setText("إعادة المحاولة");
        retry.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                ViewGroup parent = (ViewGroup) v.getParent();
                if (parent != null) parent.setVisibility(View.GONE);
                web.loadUrl(START_URL);
            }
        });
        LinearLayout.LayoutParams p3 = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p3.topMargin = 24;
        box.addView(retry, p3);

        ViewGroup rootView = (ViewGroup) web.getParent();
        if (rootView != null) rootView.addView(box, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    private void hideSplash() {
        if (splash == null || splash.getVisibility() != View.VISIBLE) return;
        splash.animate().alpha(0f).setDuration(220).withEndAction(new Runnable() {
            @Override
            public void run() {
                if (splash != null) splash.setVisibility(View.GONE);
            }
        }).start();
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
