package com.self.shizi;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;

/**
 * 识字识数 —— 本地 WebView 外壳
 * 页面资源全部打包在 assets 里，完全离线运行，不需要任何权限。
 */
public class MainActivity extends Activity {

    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);

        WebSettings s = web.getSettings();
        // 允许执行 JS（页面逻辑全靠 JS）
        s.setJavaScriptEnabled(true);
        // 允许访问 file:// 下的本地资源
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        // 让文字跟随系统字号不会把布局撑坏
        s.setTextZoom(100);
        // 支持 localStorage（记录学习进度）
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        // 关闭缩放，避免误触
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        // 让页面宽度自适应屏幕
        s.setUseWideViewPort(false);
        s.setLoadWithOverviewMode(false);
        // 缓存策略：本地资源无需网络
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.setBackgroundColor(0xFFF7F3E8);

        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** 返回键：如果 WebView 还能后退就后退，否则退出 */
    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
