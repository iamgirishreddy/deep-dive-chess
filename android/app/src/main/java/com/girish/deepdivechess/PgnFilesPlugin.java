package com.girish.deepdivechess;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "PgnFiles")
public class PgnFilesPlugin extends Plugin {
    private static final String PGN_MIME = "application/x-chess-pgn";
    private volatile Intent incoming;


    @PluginMethod
    public void readClipboard(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                android.content.ClipboardManager manager = (android.content.ClipboardManager)
                    getActivity().getSystemService(android.content.Context.CLIPBOARD_SERVICE);
                android.content.ClipData clip = manager == null ? null : manager.getPrimaryClip();
                CharSequence text = clip == null || clip.getItemCount() == 0 ? null : clip.getItemAt(0).getText();
                JSObject result = new JSObject();
                result.put("text", text == null ? "" : text.toString());
                call.resolve(result);
            } catch (RuntimeException error) {
                call.reject("Clipboard unavailable", error);
            }
        });
    }

    @Override
    public void load() {
        incoming = getActivity().getIntent();
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        incoming = intent;
        notifyListeners("incoming", new JSObject(), true);
    }

    @PluginMethod
    public void fullscreen(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled"));
        getActivity().runOnUiThread(() -> {
            android.view.Window window = getActivity().getWindow();
            androidx.core.view.WindowInsetsControllerCompat controller =
                androidx.core.view.WindowCompat.getInsetsController(window, window.getDecorView());
            int bars = androidx.core.view.WindowInsetsCompat.Type.systemBars();
            if (enabled) {
                controller.setSystemBarsBehavior(androidx.core.view.WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(bars);
            } else controller.show(bars);
            call.resolve();
        });
    }

    @PluginMethod
    public void openInstagram(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.instagram.com/deepdivechess/")));
            call.resolve();
        } catch (android.content.ActivityNotFoundException | SecurityException error) {
            call.reject("Instagram could not open.");
        }
    }

    @PluginMethod
    public void openPgnMentor(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.pgnmentor.com/files.html")));
            call.resolve();
        } catch (android.content.ActivityNotFoundException error) { call.reject("No browser available."); }
    }

    @PluginMethod
    public void exitStudy(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> getActivity().finish());
    }

    @PluginMethod
    public void feedback(PluginCall call) {
        String body = "What happened?\n\nSteps to reproduce:\n\nExpected result:\n\nDeep Dive Chess "
            + BuildConfig.VERSION_NAME + " (" + BuildConfig.VERSION_CODE + ")\nAndroid " + android.os.Build.VERSION.RELEASE;
        Intent email = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:usermahen13@gmail.com?subject=Deep%20Dive%20Chess%20feedback&body=" + Uri.encode(body)));
        try { getActivity().startActivity(email); call.resolve(); }
        catch (android.content.ActivityNotFoundException error) { call.reject("No email app available."); }
    }

    @PluginMethod
    public void takeIncoming(PluginCall call) {
        Intent intent = incoming;
        incoming = null;
        Uri uri = null;
        if (intent != null && Intent.ACTION_VIEW.equals(intent.getAction())) uri = intent.getData();
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri == null || !"content".equals(uri.getScheme())) {
            call.resolve();
            return;
        }
        File cacheFile = null;
        try {
            String name = "shared-game.pgn";
            try (Cursor cursor = getContext().getContentResolver().query(uri,
                    new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (cursor != null && cursor.moveToFirst() && cursor.getString(0) != null) name = cursor.getString(0);
            }
            cacheFile = File.createTempFile("incoming-pgn-", ".pgn", getContext().getCacheDir());
            try (InputStream input = getContext().getContentResolver().openInputStream(uri);
                 OutputStream output = new FileOutputStream(cacheFile)) {
                if (input == null) throw new IOException("Unable to open the selected document");
                byte[] buffer = new byte[64 * 1024];
                for (int length; (length = input.read(buffer)) != -1;) output.write(buffer, 0, length);
            }
            JSObject result = new JSObject();
            result.put("name", name);
            result.put("path", cacheFile.getAbsolutePath());
            call.resolve(result);
        } catch (Exception error) {
            if (cacheFile != null) cacheFile.delete();
            call.reject("Unable to read the shared PGN.", error);
        }
    }

    @PluginMethod
    public void release(PluginCall call) {
        String path = call.getString("path");
        if (path != null) {
            File file = new File(path);
            if (getContext().getCacheDir().equals(file.getParentFile())
                    && file.getName().matches("incoming-pgn-[a-zA-Z0-9_-]+\\.pgn")) file.delete();
        }
        call.resolve();
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        android.content.Intent intent = new android.content.Intent(android.content.Intent.ACTION_SEND);
        intent.setType("text/plain");
        intent.putExtra(android.content.Intent.EXTRA_TEXT, call.getString("text", ""));
        try { getActivity().startActivity(android.content.Intent.createChooser(intent, "Share player insights")); call.resolve(); }
        catch (RuntimeException e) { call.reject("Unable to open share menu", e); }
    }

    @PluginMethod
    public void share(PluginCall call) {
        try {
            File directory = new File(getContext().getCacheDir(), "shared-" + java.util.UUID.randomUUID());
            if (!directory.mkdir()) throw new IOException("Cannot prepare shared game");
            String name = new File(call.getString("name", "game.pgn")).getName();
            boolean gif = name.endsWith(".gif");
            boolean png = name.endsWith(".png");
            File file = new File(directory, png ? "Deep-Dive.png" : gif ? "Deep-Dive-game.gif" : name.endsWith(".pgn") ? name : "game.pgn");
            try (FileOutputStream out = new FileOutputStream(file)) {
                if(gif && call.getString("token")!=null){
                    File staged=exportFile(call);
                    DocumentStore82.check(staged,call.getInt("size",-1),false);
                    try(InputStream in=new FileInputStream(staged)){byte[] buf=new byte[32768];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);}
                }else if(gif || png) out.write(android.util.Base64.decode(call.getString("content",""),android.util.Base64.DEFAULT));
                else out.write(call.getString("content", "").getBytes(java.nio.charset.StandardCharsets.UTF_8));
            }
            Uri uri = androidx.core.content.FileProvider.getUriForFile(getContext(),
                getContext().getPackageName() + ".fileprovider", file);
            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setType(png ? "image/png" : gif ? "image/gif" : PGN_MIME);
            intent.putExtra(Intent.EXTRA_STREAM, uri);
            intent.setClipData(android.content.ClipData.newRawUri("PGN", uri));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(intent, png ? "Share board" : gif ? "Share game GIF" : "Share PGN"));
            call.resolve();
        } catch (Exception error) {
            call.reject("Unable to share PGN.", error);
        }
    }

    private final java.util.concurrent.atomic.AtomicBoolean saving = new java.util.concurrent.atomic.AtomicBoolean();
    private volatile Uri verifiedPdf;
    private volatile String verifiedId;
    private File exportFile(PluginCall call) throws IOException {
        return DocumentStore82.locate(getContext().getNoBackupFilesDir(),call.getString("token"));
    }

    @PluginMethod
    public void beginExport(PluginCall call) {
        try {
            File dir=getContext().getNoBackupFilesDir();
            DocumentStore82.prune(dir);
            JSObject result=new JSObject();
            result.put("token",DocumentStore82.begin(dir));
            call.resolve(result);
        } catch(Exception e){call.reject("Unable to prepare export.",e);}
    }

    @PluginMethod
    public void appendExport(PluginCall call) {
        try {
            DocumentStore82.append(exportFile(call),call.getInt("offset",-1),
                Base64.decode(call.getString("content",""),Base64.DEFAULT));
            call.resolve();
        } catch(Exception e){call.reject("Unable to prepare document.",e);}
    }

    @PluginMethod
    public void discardExport(PluginCall call) {
        try {exportFile(call).delete();call.resolve();}
        catch(Exception e){call.reject("Unable to discard document.",e);}
    }

    @PluginMethod
    public void save(PluginCall call) {
        if (!saving.compareAndSet(false,true)){call.reject("Another save is active.");return;}
        try {
            String name = new File(call.getString("name","game.pgn")).getName();
            DocumentStore82.check(exportFile(call),call.getInt("size",-1),name.endsWith(".pdf"));
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(name.endsWith(".pdf")?"application/pdf":name.endsWith(".json")?"application/json":PGN_MIME);
            intent.putExtra(Intent.EXTRA_TITLE,name);
            startActivityForResult(call,intent,"writeDocument");
        } catch(Exception e){saving.set(false);call.reject("Cannot start document save.",e);}
    }

    @ActivityCallback
    private void writeDocument(PluginCall call, ActivityResult result) {
        if (call==null){saving.set(false);return;}
        Intent data=result.getData();
        if (result.getResultCode()!=Activity.RESULT_OK||data==null||data.getData()==null){
            saving.set(false);
            try{exportFile(call).delete();}catch(IOException ignored){}
            JSObject reply=new JSObject();reply.put("cancelled",true);call.resolve(reply);return;
        }
        final Uri uri=data.getData();
        final android.content.ContentResolver resolver=getContext().getContentResolver();
        new Thread(()->{
            File file=null;
            try {
                file=exportFile(call);
                int size=call.getInt("size",-1);
                boolean pdf=call.getString("name","").endsWith(".pdf");
                DocumentStore82.check(file,size,pdf);
                DocumentStore82.Destination destination=new DocumentStore82.Destination(){
                    public OutputStream write() throws IOException {
                        try{return resolver.openOutputStream(uri,"wt");}
                        catch(java.io.FileNotFoundException|IllegalArgumentException unsupported){
                            return resolver.openOutputStream(uri,"w");
                        }
                    }
                    public InputStream read() throws IOException{return resolver.openInputStream(uri);}
                };
                DocumentStore82.copyVerified(file,size,destination);
                JSObject reply=new JSObject();
                reply.put("bytes",size);
                if(pdf){
                    verifiedPdf=uri;
                    verifiedId=call.getString("token");
                    reply.put("id",verifiedId);
                }
                call.resolve(reply);
            } catch(Exception e){call.reject("Could not verify the saved file. Try Downloads.",e);}
            finally{if(file!=null)file.delete();saving.set(false);}
        },"document-writer").start();
    }

    @PluginMethod
    public void pdfAction(PluginCall call){
        Uri uri=verifiedPdf;
        if(uri==null || !call.getString("id","").equals(verifiedId)){call.reject("Save the PDF first.");return;}
        boolean share=Boolean.TRUE.equals(call.getBoolean("share"));
        try{
            Intent intent=new Intent(share?Intent.ACTION_SEND:Intent.ACTION_VIEW);
            if(share){
                intent.setType("application/pdf");
                intent.putExtra(Intent.EXTRA_STREAM,uri);
                intent.setClipData(android.content.ClipData.newRawUri("PDF",uri));
            }else intent.setDataAndType(uri,"application/pdf");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(share?Intent.createChooser(intent,"Share PDF"):intent);
            call.resolve();
        }catch(RuntimeException e){call.reject("Open the PDF from Files.",e);}
    }

    @PluginMethod public void powerState(PluginCall call) {
        Intent i=getContext().registerReceiver(null,new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        int level=i==null?-1:i.getIntExtra("level",-1), scale=i==null?100:i.getIntExtra("scale",100);
        boolean low=level>=0 && scale>0 && level*100<=15*scale && i.getIntExtra("plugged",0)==0;
        JSObject o=new JSObject();o.put("low",low);call.resolve(o);
    }
}
