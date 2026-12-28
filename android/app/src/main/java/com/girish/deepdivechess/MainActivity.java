package com.girish.deepdivechess;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private long backDeadline, lastBack;
    @Override public void onPause(){ backDeadline=0; super.onPause(); }

    @Override
    public void onCreate(Bundle state) {
        registerPlugin(PgnFilesPlugin.class);
        registerPlugin(ExplorerLogin.class);
        registerPlugin(BatchAnalysisPlugin.class);
        registerPlugin(FullModel.class);
        registerPlugin(PgnMentor.class);
        registerPlugin(Leela.class);
        registerPlugin(PlayRating.class);
        registerPlugin(BoardScan.class);
        super.onCreate(state);
        ProgramCheck.start(this);
        getBridge().setWebViewClient(new com.getcapacitor.BridgeWebViewClient(getBridge()){
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(android.webkit.WebView view, android.webkit.WebResourceRequest request){
                if ("https://localhost/engine/stockfish-19-single.wasm".equals(request.getUrl().toString())) {
                    try {
                        if(FullModel.ready(MainActivity.this))return new android.webkit.WebResourceResponse("application/wasm",null,200,"OK",java.util.Collections.singletonMap("Cache-Control","no-store"),new java.io.FileInputStream(FullModel.file(MainActivity.this)));
                    }catch(java.io.IOException ignored){}
                    return new android.webkit.WebResourceResponse("application/wasm",null,404,"Unavailable",null,null);
                }
                return super.shouldInterceptRequest(view,request);
            }
        });
        android.webkit.WebSettings web = getBridge().getWebView().getSettings();
        web.setSupportZoom(false);
        web.setBuiltInZoomControls(false);
        web.setDisplayZoomControls(false);
        web.setUserAgentString(web.getUserAgentString()+" DeepDiveChess/1.0 (usermahen13@gmail.com)");
        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                long pressed = android.os.SystemClock.elapsedRealtime();
                if (pressed - lastBack < 300) return;
                lastBack = pressed;
                getBridge().getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('deep-dive-back',{cancelable:true}))", result -> {
                        if (!"true".equals(result)) { backDeadline=0; return; }
                        long now = android.os.SystemClock.elapsedRealtime();
                        if (now >= backDeadline) {
                            backDeadline = now + 2000;
                            android.widget.Toast.makeText(MainActivity.this, "Press Back again to exit", android.widget.Toast.LENGTH_SHORT).show();
                            return;
                        }
                        backDeadline = 0;
                        getBridge().getWebView().evaluateJavascript(
                            "window.dispatchEvent(new Event('deep-dive-exit',{cancelable:true}))",
                            allowed -> { if ("true".equals(allowed)) finish(); });
                    });
            }
        });
    }
}
