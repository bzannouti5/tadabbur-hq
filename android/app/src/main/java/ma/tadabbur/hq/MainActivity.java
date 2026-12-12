package ma.tadabbur.hq;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Mqar Tadabbur launcher.
 *
 * The HQ site signs teachers in with Google. Google refuses OAuth inside an embedded WebView
 * (error: disallowed_useragent), so this app has no WebView at all: it hands the site to Chrome
 * through a Custom Tab, and asks for Trusted Web Activity mode so Chrome can run it full screen
 * once Digital Asset Links are verified at the site. Because the page then runs in Chrome's engine,
 * Google sign-in and its session cookie behave exactly as they do in the browser.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://bzannouti5.github.io/tadabbur-hq/";
    private static final int TOOLBAR_COLOR = 0xFF0B5C3A;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#f7f6f1"));
        root.setPadding(48, 48, 48, 48);

        TextView title = new TextView(this);
        title.setText("مقر تَدَبُّر");
        title.setTextSize(24);
        title.setGravity(Gravity.CENTER);
        title.setTextColor(Color.parseColor("#0b5c3a"));
        root.addView(title, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        TextView note = new TextView(this);
        note.setText("يفتح المقر داخل Chrome حتى يعمل تسجيل الدخول بحساب Google.");
        note.setTextSize(14);
        note.setGravity(Gravity.CENTER);
        note.setTextColor(Color.parseColor("#444444"));
        LinearLayout.LayoutParams noteParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        noteParams.topMargin = 16;
        root.addView(note, noteParams);

        Button open = new Button(this);
        open.setText("افتح المقر");
        open.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                openSite();
            }
        });
        LinearLayout.LayoutParams openParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        openParams.topMargin = 32;
        root.addView(open, openParams);

        setContentView(root);

        if (savedInstanceState == null) openSite();
    }

    private void openSite() {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(START_URL));

        // A Custom Tabs session key must be present for Chrome to honour the extras below.
        Bundle extras = new Bundle();
        extras.putBinder("android.support.customtabs.extra.SESSION", null);
        intent.putExtras(extras);

        intent.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", TOOLBAR_COLOR);
        intent.putExtra("com.android.browser.application_id", getPackageName());
        // Ask for full screen once /.well-known/assetlinks.json verifies this signing certificate.
        intent.putExtra("android.support.customtabs.extra.LAUNCH_AS_TRUSTED_WEB_ACTIVITY", true);

        try {
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            // No browser at all: fall back to a plain intent, which still opens whatever can handle it.
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(START_URL)));
            } catch (Exception ignored) { }
        }
    }
}
