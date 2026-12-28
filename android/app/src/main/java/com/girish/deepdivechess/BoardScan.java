package com.girish.deepdivechess;
import android.app.Activity;
import android.content.Intent;
import android.graphics.*;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.*;

@CapacitorPlugin(name="BoardScan")
public class BoardScan extends Plugin {
 private File photo;
 private Uri document;
 @PluginMethod public void camera(PluginCall call){
  try {
   photo=File.createTempFile("board-", ".jpg", getContext().getCacheDir());
   Uri uri=FileProvider.getUriForFile(getContext(),getContext().getPackageName()+".fileprovider",photo);
   Intent intent=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,uri)
    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
   intent.setClipData(android.content.ClipData.newRawUri("Board",uri));
   startActivityForResult(call,intent,"taken");
  }catch(Exception e){clean();call.reject("Camera unavailable. Take a photo and choose Image.");}
 }
 private void clean(){if(photo!=null){photo.delete();photo=null;}}
 @ActivityCallback private void taken(PluginCall call,ActivityResult result){
  if(call==null||result.getResultCode()!=Activity.RESULT_OK||photo==null){
   clean(); if(call!=null)call.resolve(); return;
  }
  File shot=photo;photo=null;
  getBridge().execute(()->{
   try{
    long size=shot.length();if(size==0||size>24000000)throw new IOException();
    byte[] bytes=new byte[(int)size];
    try(DataInputStream in=new DataInputStream(new FileInputStream(shot))){in.readFully(bytes);}
    call.resolve(new JSObject().put("image","data:image/jpeg;base64,"+android.util.Base64.encodeToString(bytes,2)));
   }catch(Exception e){call.reject("Try a smaller photo.");}finally{shot.delete();}
  });
 }
 @PluginMethod public void pick(PluginCall call){
  try{startActivityForResult(call,new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/pdf"),"selected");}
  catch(Exception ex){call.reject("No PDF picker available.");}
 }
 @ActivityCallback private void selected(PluginCall call,ActivityResult r){
  if(call==null)return;
  if(r.getResultCode()!=Activity.RESULT_OK||r.getData()==null){call.resolve();return;}
  document=r.getData().getData();render(call,1);
 }
 @PluginMethod public void page(PluginCall call){render(call,call.getInt("number",1));}
 @PluginMethod public void clear(PluginCall call){document=null;call.resolve();}
 private void render(PluginCall call,int number){
  Uri uri=document;
  getBridge().execute(()->{
   try{
    if(uri==null||!"content".equals(uri.getScheme()))throw new IOException();
    try(ParcelFileDescriptor fd=getContext().getContentResolver().openFileDescriptor(uri,"r");
        PdfRenderer pdf=new PdfRenderer(fd);PdfRenderer.Page page=pdf.openPage(number-1)){
     float scale=2200f/Math.max(page.getWidth(),page.getHeight());
     Bitmap bitmap=Bitmap.createBitmap(Math.round(page.getWidth()*scale),Math.round(page.getHeight()*scale),Bitmap.Config.ARGB_8888);
     try{
      bitmap.eraseColor(Color.WHITE);
      page.render(bitmap,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
      ByteArrayOutputStream out=new ByteArrayOutputStream();bitmap.compress(Bitmap.CompressFormat.JPEG,95,out);
      JSObject data=new JSObject();data.put("pages",pdf.getPageCount());data.put("image","data:image/jpeg;base64,"+android.util.Base64.encodeToString(out.toByteArray(),2));call.resolve(data);
     }finally{bitmap.recycle();}
    }
   }catch(Exception e){call.reject("Cannot open that page. Save an unlocked PDF locally or choose a screenshot.");}
  });
 }
 @Override protected void handleOnDestroy(){clean();document=null;}
}
