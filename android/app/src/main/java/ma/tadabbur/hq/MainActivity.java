package ma.tadabbur.hq;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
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

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import java.util.concurrent.Executors;

/**
 * مقر تَدَبُّر — full screen WebView app with native Google sign-in.
 *
 * Google refuses OAuth from a WebView it can identify, and a WebView has none of the phone's
 * accounts, so the account picker is opened natively through Credential Manager. The resulting
 * Google ID token is handed to the page and exchanged with
 * firebase.auth().signInWithCredential(GoogleAuthProvider.credential(idToken)),
 * so the teacher lands inside the HQ already signed in.
 */
public class MainActivity extends Activity {

    private static final String TAG = "TadabburHQ";
    private static final String START_URL = "https://bzannouti5.github.io/tadabbur-hq/";
    private static final String CH_EVENTS = "hq_events";
    private static final int NOTIF_EVENT = 7301;
    private static final int REQ_NOTIFICATIONS = 7311;
    private static final int BRAND = 0xFF0F5C3A;
    private static final String APP_VERSION = "1.8";
    private static final String CHROME_UA =
            "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

    private WebView web;
    private View splash;
    private String idToken = null;
    private boolean pageLoaded = false;

    private static final String HQ_ORIGIN = "https://bzannouti5.github.io";
    private static final int MIC_PERMISSION = 4016;
    private android.webkit.PermissionRequest pendingMic;
    private boolean micPermissionInFlight;
    private android.speech.tts.TextToSpeech tts;
    private boolean arabicVoiceReady;
    private androidx.webkit.JavaScriptReplyProxy voiceStatusReply;
    private String liveUtterance;
    private androidx.webkit.JavaScriptReplyProxy liveUtteranceReply;

    private void signalVoice(String id, boolean ok) {
        runOnUiThread(() -> {
            if (id == null || !id.equals(liveUtterance)) return;
            androidx.webkit.JavaScriptReplyProxy dest = liveUtteranceReply;
            liveUtterance = null;
            liveUtteranceReply = null;
            if (dest != null && web != null && isHQPage(web.getUrl())) {
                dest.postMessage((ok ? "done:" : "error:") + id);
            }
        });
    }

    private boolean isHQOrigin(Uri uri) {
        return uri != null && "https".equals(uri.getScheme())
                && "bzannouti5.github.io".equals(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private boolean isHQPage(String url) {
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        String path = uri.getPath();
        return isHQOrigin(uri) && ("/tadabbur-hq/".equals(path) || "/tadabbur-hq/index.html".equals(path));
    }

    private boolean mayGrantMic(android.webkit.PermissionRequest request) {
        return web != null && isHQPage(web.getUrl()) && isHQOrigin(request.getOrigin())
                && java.util.Arrays.asList(request.getResources()).contains(android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE);
    }

    private void handleMicRequest(android.webkit.PermissionRequest request) {
        if (!mayGrantMic(request)) { request.deny(); return; }
        if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[] { android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        } else if (!micPermissionInFlight) {
            pendingMic = request;
            micPermissionInFlight = true;
            requestPermissions(new String[] { android.Manifest.permission.RECORD_AUDIO }, MIC_PERMISSION);
        } else {
            request.deny();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode != MIC_PERMISSION) return;
        micPermissionInFlight = false;
        android.webkit.PermissionRequest request = pendingMic;
        pendingMic = null;
        if (request == null) return;
        if (results.length > 0 && results[0] == android.content.pm.PackageManager.PERMISSION_GRANTED && mayGrantMic(request)) {
            request.grant(new String[] { android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        } else request.deny();
    }

    /** قناة إشعارات المقر + طلب الإذن على أندرويد 13+. */
    private void setupNotifications() {
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                android.app.NotificationManager nm =
                        (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) {
                    android.app.NotificationChannel ch = new android.app.NotificationChannel(
                            CH_EVENTS, "إشعارات المقر", android.app.NotificationManager.IMPORTANCE_DEFAULT);
                    nm.createNotificationChannel(ch);
                }
            }
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIFICATIONS);
            }
        } catch (Exception e) {
            android.util.Log.w(TAG, "setupNotifications", e);
        }
    }

    private boolean notificationsAllowed() {
        try {
            if (Build.VERSION.SDK_INT >= 24) {
                android.app.NotificationManager nm =
                        (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                return nm != null && nm.areNotificationsEnabled();
            }
            return true;
        } catch (Exception e) {
            return true;
        }
    }

    /** إشعار واحد لحدث من الصفحة. الضغط عليه كيحل التطبيق. */
    private void postEvent(String title, String body) {
        try {
            if (!notificationsAllowed()) return;
            android.app.Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) b = new android.app.Notification.Builder(this, CH_EVENTS);
            else b = new android.app.Notification.Builder(this);
            String t = (title == null || title.trim().isEmpty()) ? "المقر" : title.trim();
            String d = body == null ? "" : body;
            b.setSmallIcon(android.R.drawable.stat_notify_sync_noanim)
                    .setContentTitle(t)
                    .setContentText(d)
                    .setAutoCancel(true);
            if (Build.VERSION.SDK_INT >= 21) {
                android.content.Intent open = new android.content.Intent(this, MainActivity.class);
                open.setFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK
                        | android.content.Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP);
                android.app.PendingIntent pi = android.app.PendingIntent.getActivity(this, NOTIF_EVENT, open,
                        android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
                b.setContentIntent(pi);
            }
            if (Build.VERSION.SDK_INT >= 16) {
                b.setStyle(new android.app.Notification.BigTextStyle().bigText(d));
            }
            android.app.NotificationManager nm =
                    (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_EVENT, b.build());
        } catch (Exception e) {
            android.util.Log.w(TAG, "postEvent", e);
        }
    }

    /** الجسر اللي كتستعملو الصفحة: window.TadabburNotify.notifyEvent(...) */
    public class NotifyBridge {
        @android.webkit.JavascriptInterface
        public void notifyEvent(String type, String title, String body) {
            postEvent(title, body);
        }

        @android.webkit.JavascriptInterface
        public void notifyEvent(String type, String title, String body, String route) {
            postEvent(title, body);
        }

        @android.webkit.JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try {
                        android.content.Intent i;
                        if (Build.VERSION.SDK_INT >= 26) {
                            i = new android.content.Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                            i.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                        } else {
                            i = new android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                            i.setData(Uri.parse("package:" + getPackageName()));
                        }
                        startActivity(i);
                    } catch (Exception e) {
                        android.util.Log.w(TAG, "openNotificationSettings", e);
                    }
                }
            });
        }
    }

    private void setupNativeVoice() {
        if (!androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        androidx.webkit.WebViewCompat.addWebMessageListener(web, "TadabburNative",
                java.util.Collections.singleton(HQ_ORIGIN), (view, message, origin, mainFrame, reply) -> {
            if (view != web || !mainFrame || !isHQOrigin(origin) || !isHQPage(view.getUrl())) return;
            String data = message.getData();
            if (data == null || data.length() > 24000) return;
            try {
                org.json.JSONObject value = new org.json.JSONObject(data);
                String action = value.optString("action");
                if ("status".equals(action)) {
                    voiceStatusReply = reply;
                    reply.postMessage(arabicVoiceReady ? "ready" : "unavailable");
                    reply.postMessage(arabicVoiceReady ? "sequence-ready" : "sequence-unavailable");
                } else if ("stop".equals(action) && tts != null) {
                    tts.stop();
                } else if ("notify".equals(action)) {
                    postEvent(value.optString("title"), value.optString("body"));
                } else if ("speak".equals(action)) {
                    String text = value.optString("text").trim();
                    String id = value.optString("id");
                    boolean live = id.matches("live-[0-9]{1,12}");
                    if (!arabicVoiceReady || tts == null || text.isEmpty()
                            || text.length() > android.speech.tts.TextToSpeech.getMaxSpeechInputLength()) {
                        if (live) reply.postMessage("error:" + id);
                        return;
                    }
                    if (live) { liveUtterance = id; liveUtteranceReply = reply; }
                    if (tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, live ? id : "hq-delivery")
                            != android.speech.tts.TextToSpeech.SUCCESS) {
                        if (live) signalVoice(id, false);
                        else reply.postMessage("sequence-unavailable");
                    }
                }
            } catch (org.json.JSONException ignored) { }
        });
        tts = new android.speech.tts.TextToSpeech(this, result -> getWindow().getDecorView().post(() -> {
            if (isDestroyed() || tts == null || result != android.speech.tts.TextToSpeech.SUCCESS) return;
            tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { signalVoice(id, true); }
                @Override public void onError(String id) { signalVoice(id, false); }
                @Override public void onError(String id, int errorCode) { signalVoice(id, false); }
                @Override public void onStop(String id, boolean interrupted) { signalVoice(id, false); }
            });
            java.util.Locale ar = new java.util.Locale("ar");
            if (tts.isLanguageAvailable(ar) >= android.speech.tts.TextToSpeech.LANG_AVAILABLE) {
                java.util.Set<android.speech.tts.Voice> voices = tts.getVoices();
                if (voices != null) for (android.speech.tts.Voice v : voices) {
                    if ("ar".equals(v.getLocale().getLanguage()) && !v.isNetworkConnectionRequired()
                            && (v.getFeatures() == null || !v.getFeatures().contains(android.speech.tts.TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))
                            && tts.setVoice(v) == android.speech.tts.TextToSpeech.SUCCESS) {
                        arabicVoiceReady = true;
                        break;
                    }
                }
            }
            if (voiceStatusReply != null && web != null && isHQPage(web.getUrl())) {
                voiceStatusReply.postMessage(arabicVoiceReady ? "ready" : "unavailable");
                voiceStatusReply.postMessage(arabicVoiceReady ? "sequence-ready" : "sequence-unavailable");
            }
        }));
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window w = getWindow();
        w.setStatusBarColor(BRAND);
        w.setNavigationBarColor(BRAND);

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
        s.setUserAgentString(CHROME_UA);

        setupNativeVoice();
        setupNotifications();
        web.addJavascriptInterface(new NotifyBridge(), "TadabburNotify");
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
                // only http/https ever load, and always inside this WebView
                return !(scheme.equals("http") || scheme.equals("https"));
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                voiceStatusReply = null;
                liveUtterance = null;
                liveUtteranceReply = null;
                if (tts != null) tts.stop();
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                hideSplash();
                pageLoaded = true;
                stampVersion(view);
                if (idToken != null && isHQPage(url)) injectToken(view, idToken);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    showError("onReceivedError",
                            error == null ? "" : (error.getErrorCode() + " " + error.getDescription()));
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(android.webkit.PermissionRequest request) {
                handleMicRequest(request);
            }

            @Override
            public void onPermissionRequestCanceled(android.webkit.PermissionRequest request) {
                if (pendingMic == request) pendingMic = null;
            }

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
        LinearLayout.LayoutParams np = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        np.topMargin = (int) (18 * getResources().getDisplayMetrics().density);
        sp.addView(name, np);

        splash = sp;
        root.addView(splash);

        setContentView(root);
        android.content.SharedPreferences appPrefs = getSharedPreferences("hq_app", MODE_PRIVATE);
        if (!APP_VERSION.equals(appPrefs.getString("seen_version", ""))) {
            web.clearCache(true);
            web.clearHistory();
            web.clearFormData();
            appPrefs.edit().putString("seen_version", APP_VERSION).apply();
        }
        Toast.makeText(this, "v" + APP_VERSION, Toast.LENGTH_SHORT).show();

        if (BuildConfig.WEB_CLIENT_ID == null || BuildConfig.WEB_CLIENT_ID.trim().isEmpty()) {
            // no OAuth client configured yet: open the site exactly as v1.4 did
            Log.w(TAG, "WEB_CLIENT_ID is empty: native sign-in disabled");
            web.loadUrl(START_URL);
        } else {
            startNativeSignIn();
        }
    }

    /** Opens the phone's own account picker and returns a Google ID token. */
    private void startNativeSignIn() {
        GetGoogleIdOption option = new GetGoogleIdOption.Builder()
                .setServerClientId(BuildConfig.WEB_CLIENT_ID)
                .setFilterByAuthorizedAccounts(false)
                .setAutoSelectEnabled(false)
                .build();

        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(option)
                .build();

        CredentialManager cm = CredentialManager.create(this);
        cm.getCredentialAsync(
                this,
                request,
                null,
                Executors.newSingleThreadExecutor(),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse response) {
                        Credential cred = response.getCredential();
                        if (cred instanceof CustomCredential
                                && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(cred.getType())) {
                            try {
                                GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(cred.getData());
                                idToken = g.getIdToken();
                                Log.i(TAG, "native sign-in ok for " + g.getId());
                                runOnUiThread(new Runnable() {
                                    @Override
                                    public void run() {
                                        web.loadUrl(START_URL);
                                    }
                                });
                                return;
                            } catch (Exception e) {
                                fail("GoogleIdToken parse", String.valueOf(e));
                                return;
                            }
                        }
                        fail("unexpected credential", String.valueOf(cred.getType()));
                    }

                    @Override
                    public void onError(GetCredentialException e) {
                        String kind = e instanceof NoCredentialException ? "NoCredential" : e.getClass().getSimpleName();
                        fail(kind, e.getMessage() == null ? "" : e.getMessage());
                    }
                });
    }

    private void fail(final String code, final String detail) {
        Log.e(TAG, "native sign-in failed: " + code + " " + detail);
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                // still let him in to the site, but say exactly what stopped the native sign-in
                showError("native_signin:" + code, detail);
                web.loadUrl(START_URL);
            }
        });
    }

    /** Hands the Google ID token to the page and exchanges it for a Firebase session. */
    private void injectToken(WebView view, String token) {
        if (view != web || !isHQPage(view.getUrl())) return;
        idToken = null;
        String js = "(function(){var tok=" + org.json.JSONObject.quote(token) + ";var tries=0;function go(){if(location.origin!=='https://bzannouti5.github.io'||!/^\\/tadabbur-hq\\/(index\\.html)?$/.test(location.pathname))return;"
                + "try{if(window.firebase&&firebase.auth&&firebase.apps&&firebase.apps.length){"
                + "firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(tok))"
                + ".then(function(){window.__TDB_NATIVE_SIGNIN='ok';})"
                + ".catch(function(e){window.__TDB_NATIVE_SIGNIN='error:'+(e&&e.code);});return;}}catch(e){}"
                + "if(++tries<40){setTimeout(go,250);}else{window.__TDB_NATIVE_SIGNIN='error:no-firebase';}}go();})()";
        view.evaluateJavascript(js, null);
    }

    private void stampVersion(WebView view) {
        String js = "(function(){try{localStorage.setItem('tdb_app_version','" + APP_VERSION + "');"
                + "window.__TDB_APP_VERSION='" + APP_VERSION + "';}catch(e){}})()";
        view.evaluateJavascript(js, null);
    }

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
                if (BuildConfig.WEB_CLIENT_ID != null && !BuildConfig.WEB_CLIENT_ID.trim().isEmpty()) {
                    startNativeSignIn();
                } else {
                    web.loadUrl(START_URL);
                }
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
        if (pendingMic != null) { pendingMic.deny(); pendingMic = null; }
        voiceStatusReply = null;
        liveUtterance = null;
        liveUtteranceReply = null;
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
