package com.girish.deepdivechess;

import android.app.*;
import android.content.Intent;
import android.os.*;
import android.webkit.*;
import androidx.core.app.NotificationCompat;
import java.io.*;
import java.util.Collections;

public class AnalysisService extends Service {
 static volatile boolean active;
 private WebView runner;
 private PowerManager.WakeLock wake;
 private final Handler main=new Handler(Looper.getMainLooper());
 private final Runnable stalled=()->stopSelf();
 private int generation;
 private String message="Starting analysis";
 private Notification notification(){
  PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
  PendingIntent pause=PendingIntent.getService(this,1,new Intent(this,AnalysisService.class).setAction("pause"),PendingIntent.FLAG_IMMUTABLE);
  return new NotificationCompat.Builder(this,"insights").setSmallIcon(android.R.drawable.ic_popup_sync)
   .setContentTitle("Deep Dive Insights").setContentText(message).setOngoing(true).setOnlyAlertOnce(true)
   .setContentIntent(open).addAction(android.R.drawable.ic_media_pause,"Pause",pause).build();
 }
 @Override public int onStartCommand(Intent intent,int flags,int id){
  if("pause".equals(intent==null?null:intent.getAction())){
   if(runner!=null)runner.evaluateJavascript("window.dispatchEvent(new Event('pause-service'))",null);
   else stopSelf();
   return START_NOT_STICKY;
  }
  NotificationManager nm=getSystemService(NotificationManager.class);
  if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel("insights","Game analysis",NotificationManager.IMPORTANCE_LOW));
  startForeground(518,notification());
  final int currentGeneration=++generation;
  if(runner!=null){runner.destroy();runner=null;}
  main.removeCallbacks(stalled);main.postDelayed(stalled,180000);
  active=true;
  if(wake!=null&&wake.isHeld())wake.release();
  wake=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"DeepDive:Analysis");wake.acquire(6*60*60*1000L);
  runner=new WebView(this);
  runner.getSettings().setJavaScriptEnabled(true);runner.getSettings().setDomStorageEnabled(true);
  runner.getSettings().setAllowFileAccess(false);runner.getSettings().setAllowContentAccess(false);
  runner.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest r){
    String path=r.getUrl().getPath();
    if("https".equals(r.getUrl().getScheme())&&"localhost".equals(r.getUrl().getAuthority())&&path!=null&&!path.contains("..")){
     if(path.equals("/"))path="/index.html";
     String type=path.endsWith(".wasm")?"application/wasm":path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":path.endsWith(".html")?"text/html":"application/octet-stream";
     try{return new WebResourceResponse(type,null,getAssets().open("public"+path));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","utf-8",404,"Missing",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
   }
   @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){stopSelf();return true;}
  });
  runner.addJavascriptInterface(new Object(){
   @JavascriptInterface public void ready(String id){main.post(()->{
    if(generation!=currentGeneration || !active || id==null || !id.matches("[a-fA-F0-9-]{36}"))return;
    if(!androidx.core.app.NotificationManagerCompat.from(AnalysisService.this).areNotificationsEnabled())return;
    if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel("reports","Completed reports",NotificationManager.IMPORTANCE_DEFAULT));
    Intent target=new Intent(AnalysisService.this,MainActivity.class)
     .setAction("com.girish.deepdivechess.REPORT").setData(android.net.Uri.parse("deepdive-report://assessment/"+id))
     .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent tap=PendingIntent.getActivity(AnalysisService.this,0,target,PendingIntent.FLAG_IMMUTABLE);
    Notification result=new NotificationCompat.Builder(AnalysisService.this,"reports")
     .setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Your Deep Dive report is ready")
     .setContentText("Tap to view your game insights.").setAutoCancel(true).setContentIntent(tap).build();
    try{nm.notify(id,519,result);}catch(SecurityException ignored){}
   });}
   @JavascriptInterface public void finish(){main.post(()->{if(generation==currentGeneration)stopSelf();});}
   @JavascriptInterface public void progress(String text){main.post(()->{if(active&&generation==currentGeneration){main.removeCallbacks(stalled);main.postDelayed(stalled,180000);message=text;nm.notify(518,notification());}});}
  },"AnalysisHost");
  runner.loadUrl("https://localhost/#batch-service");
  return START_NOT_STICKY;
 }
 @Override public void onTimeout(int startId,int type){stopSelf();}
 @Override public IBinder onBind(Intent i){return null;}
 @Override public void onDestroy(){
  main.removeCallbacksAndMessages(null);active=false;if(runner!=null){runner.destroy();runner=null;}if(wake!=null&&wake.isHeld())wake.release();stopForeground(true);super.onDestroy();
 }
}
