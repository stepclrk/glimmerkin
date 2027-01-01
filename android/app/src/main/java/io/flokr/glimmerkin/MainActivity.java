package io.flokr.glimmerkin;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Collections;

/**
 * The whole app: one screen holding a WebView that shows the game (assets/index.html, put there by page.sh).
 *
 * The page is served from the app itself at https://appassets.androidplatform.net/, a secure address that stays the
 * same from one version to the next, so the game's own storage survives updates. Every other address is refused,
 * and the app has no INTERNET permission, so nothing is ever fetched or sent. window.GlimmerkinApp (Bridge below) does
 * what a WebView cannot do by itself; src/app.js is the game's side of it.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/index.html";
    static final String SAVE_FILE = "save.json";        // the save copy, the only thing in Android's backup
    private static final int ASK_NOTES = 1;
    private WebView web;

    @Override
    @SuppressWarnings("deprecation")   // the Android 10 half of the edge-to-edge set-up
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.ink));
        // Drawn edge to edge on every version (Android 15 and later insist), with the game laid out for the screen
        // between the system bars and any camera cut-out, over the game's own night colour.
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else root.setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets bars = Build.VERSION.SDK_INT >= 30
                ? insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout())
                : insets.getSystemWindowInsets();
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : insets.consumeSystemWindowInsets();
        });
        // A debug build can be looked into from a computer (test/android.mjs drives it that way in CI). Never a release build.
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.ink));
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                    // the game's save (localStorage)
        s.setMediaPlaybackRequiresUserGesture(false);    // the game's sounds start from its own taps
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);                              // the game sizes its own text; a larger phone font would spill out of the sheets
        web.addJavascriptInterface(new Bridge(), "GlimmerkinApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) { return serve(req.getUrl()); }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) { return !HOST.equals(req.getUrl().getHost()); }   // never leaves the game
        });

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    /** A file of the game from inside the app, or a refusal for anything else. */
    private WebResourceResponse serve(Uri url) {
        String path = url.getPath();
        if (!"https".equals(url.getScheme()) || !HOST.equals(url.getHost()) || path == null || path.contains("..")) return refused();
        String name = path.equals("/") ? "index.html" : path.substring(1);
        try {
            InputStream in = getAssets().open(name);
            WebResourceResponse r = new WebResourceResponse(mime(name), name.endsWith(".html") || name.endsWith(".css") ? "utf-8" : null, in);
            r.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-cache"));
            return r;
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
    }
    private static WebResourceResponse refused() {
        return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private static String mime(String name) {
        if (name.endsWith(".html")) return "text/html";
        if (name.endsWith(".css")) return "text/css";
        if (name.endsWith(".woff2")) return "font/woff2";
        if (name.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    /** The back button: one step back through the game; out of the app only from the bare nest (src/app.js, appBack). */
    private void back() {
        web.evaluateJavascript("typeof appBack === 'function' && appBack()", answer -> { if (!"true".equals(answer)) moveTaskToBack(true); });
    }
    @Override
    @SuppressWarnings("deprecation")
    @android.annotation.SuppressLint("GestureBackNavigation")   // only reached on Android 10 to 12: later ones use the callback
    public void onBackPressed() { back(); }   // Android 12 and earlier; later ones use the callback above

    @Override
    protected void onPause() {
        web.evaluateJavascript("typeof appKeepNow === 'function' && appKeepNow()", null);
        web.onPause();
        super.onPause();
    }
    @Override
    protected void onResume() { super.onResume(); web.onResume(); }
    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (code != ASK_NOTES) return;
        boolean yes = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        web.evaluateJavascript("typeof appNotesAnswer === 'function' && appNotesAnswer(" + yes + ")", null);
    }

    /** window.GlimmerkinApp. Called by the page on a background thread; each method says what the game expects back. */
    class Bridge {
        /** Writes the save copy, whole or not at all. */
        @JavascriptInterface
        public void saveCopy(String json) {
            if (json == null || json.isEmpty()) return;
            synchronized (MainActivity.this) {
                File dir = getFilesDir(), tmp = new File(dir, SAVE_FILE + ".new");
                try (OutputStream out = new FileOutputStream(tmp)) {
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                } catch (IOException e) { tmp.delete(); return; }
                if (!tmp.renameTo(new File(dir, SAVE_FILE))) tmp.delete();
            }
        }
        /** The save copy, or null when there is none. */
        @JavascriptInterface
        public String loadCopy() {
            synchronized (MainActivity.this) {
                File f = new File(getFilesDir(), SAVE_FILE);
                if (!f.isFile()) return null;
                try { return new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8); } catch (IOException e) { return null; }
            }
        }
        /** A PNG into the phone's photos, in Pictures/Glimmerkin. "ok" when it is there. No permission is needed for this. */
        @JavascriptInterface
        public String savePicture(String base64, String name) {
            ContentResolver cr = getContentResolver();
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, name == null || name.isEmpty() ? "glimmerkin.png" : name);
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Glimmerkin");
            v.put(MediaStore.Images.Media.IS_PENDING, 1);
            Uri item = null;
            try {
                byte[] png = Base64.decode(base64, Base64.DEFAULT);
                item = cr.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
                if (item == null) return "";
                try (OutputStream out = cr.openOutputStream(item)) { if (out == null) throw new IOException("no stream"); out.write(png); }
                v.clear(); v.put(MediaStore.Images.Media.IS_PENDING, 0);
                cr.update(item, v, null, null);
                return "ok";
            } catch (Exception e) {
                if (item != null) cr.delete(item, null, null);
                return "";
            }
        }
        /** What is coming, for notes from the nest: { prefs, name, events: [{ kind, at, title, body }] }. */
        @JavascriptInterface
        public void setNotes(String json) { Notes.store(MainActivity.this, json); }
        /** "granted" when notes can be shown, "asking" while Android asks (answered through appNotesAnswer), else "denied". */
        @JavascriptInterface
        public String askNotes() {
            if (Build.VERSION.SDK_INT < 33) return getSystemService(NotificationManager.class).areNotificationsEnabled() ? "granted" : "denied";
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return "granted";
            runOnUiThread(() -> requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, ASK_NOTES));
            return "asking";
        }
    }
}
