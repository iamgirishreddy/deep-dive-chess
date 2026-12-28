package com.girish.deepdivechess;
import android.content.pm.*;
import android.os.Build;
import java.io.*;
import java.security.MessageDigest;
import java.util.*;

final class ProgramCheck {
 interface Reader { InputStream open(String path) throws IOException; }
 static String hash(InputStream source) throws Exception {
  MessageDigest digest=MessageDigest.getInstance("SHA-256");
  try(InputStream in=source){byte[] buffer=new byte[32768];int n;
   while((n=in.read(buffer))!=-1)digest.update(buffer,0,n);
  }
  StringBuilder out=new StringBuilder();
  for(byte b:digest.digest())out.append(String.format(Locale.US,"%02x",b&255));
  return out.toString();
 }
 static boolean intact(String checks,Reader reader) throws Exception {
  for(String line:checks.split("[|]")){
   int cut=line.lastIndexOf('=');
   if(cut<1||!hash(reader.open(line.substring(0,cut))).equals(line.substring(cut+1)))return false;
  }
  return !checks.isEmpty();
 }
 @SuppressWarnings("deprecation")
 private static boolean trusted(MainActivity a)throws Exception{
  if(BuildConfig.DEBUG||BuildConfig.PLAY_CERTS.isEmpty())return true;
  PackageManager pm=a.getPackageManager();
  Signature[] signatures=Build.VERSION.SDK_INT>=28?
    pm.getPackageInfo(a.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES).signingInfo.getApkContentsSigners():
    pm.getPackageInfo(a.getPackageName(),PackageManager.GET_SIGNATURES).signatures;
  return signatures.length==1 && Arrays.asList(BuildConfig.PLAY_CERTS.split(",")).contains(hash(new ByteArrayInputStream(signatures[0].toByteArray())));
 }
 static void start(MainActivity a){
  new Thread(()->{
   String reason;
   try{
    if(trusted(a)&&intact(BuildConfig.PROGRAM_CHECKS,path->a.getAssets().open("public/"+path)))return;
    reason="The app files or signature differ from the expected build.";
   }catch(Exception e){reason="The installation could not be verified.";}
   String detail=reason+" Avoid signing in. Back up your games before reinstalling from a trusted source.";
   a.runOnUiThread(()->{
    if(!a.isFinishing()&&!a.isDestroyed())new android.app.AlertDialog.Builder(a).setTitle("Check this installation").setMessage(detail)
     .setPositiveButton("Close app",(d,i)->a.finish()).setNegativeButton("Continue for backup",null).show();
   });
  },"ProgramCheck").start();
 }
}
