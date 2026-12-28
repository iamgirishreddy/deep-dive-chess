package com.girish.deepdivechess;
import android.content.Intent;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
@CapacitorPlugin(name="BatchAnalysis",permissions={@com.getcapacitor.annotation.Permission(alias="notifications",strings={"android.permission.POST_NOTIFICATIONS"})})
public class BatchAnalysisPlugin extends Plugin {
 @PluginMethod public void start(PluginCall call){
  if(android.os.Build.VERSION.SDK_INT>=33 && getPermissionState("notifications")==PermissionState.PROMPT){
   requestPermissionForAlias("notifications",call,"launch");return;
  }
  launch(call);
 }
 @com.getcapacitor.annotation.PermissionCallback private void launch(PluginCall call){
  try{
   ContextCompat.startForegroundService(getContext(),new Intent(getContext(),AnalysisService.class));
   call.resolve();
  }catch(RuntimeException e){call.reject("Android could not start background analysis",e);}
 }
 @Override protected void handleOnNewIntent(Intent intent){
  super.handleOnNewIntent(intent);
  if("com.girish.deepdivechess.REPORT".equals(intent.getAction())){
   getActivity().setIntent(intent);notifyListeners("reportTap",new JSObject(),true);
  }
 }
 @PluginMethod public void consumeReport(PluginCall call){
  getActivity().runOnUiThread(()->{
   Intent intent=getActivity().getIntent();JSObject result=new JSObject();
   if("com.girish.deepdivechess.REPORT".equals(intent.getAction())&&intent.getData()!=null){
    String id=intent.getData().getLastPathSegment();
    if(id!=null&&id.matches("[a-fA-F0-9-]{36}"))result.put("id",id);
    intent.setAction(null);intent.setData(null);
   }
   call.resolve(result);
  });
 }
 @PluginMethod public void status(PluginCall call){
  JSObject response=new JSObject();response.put("alive",AnalysisService.active);call.resolve(response);
 }
}
