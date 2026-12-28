package com.girish.deepdivechess;

import android.content.Context;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name="FullModel")
public class FullModel extends Plugin {
    private static final String[] SOURCES={
        "https://data.stockfishchess.org/nn/nn-1a298aa575a0.nnue",
        "https://media.githubusercontent.com/media/official-stockfish/networks/master/nn-1a298aa575a0.nnue"
    };
    private static volatile boolean busy, cancel;
    private static volatile int percent;
    private static volatile String error="";
    static File file(Context c){return new File(c.getNoBackupFilesDir(),"sf19-991bede2.wasm");}
    static boolean ready(Context c){return file(c).length()==ModelData.SIZE;}

    @PluginMethod public void status(PluginCall call){
        JSObject o=new JSObject();
        o.put("busy",busy);o.put("ready",ready(getContext()));o.put("percent",percent);o.put("error",error);
        call.resolve(o);
    }
    @PluginMethod public void stop(PluginCall call){cancel=true;call.resolve();}
    @PluginMethod public void download(PluginCall call){
        Context c=getContext().getApplicationContext();
        synchronized(FullModel.class){
            if(!busy&&!ready(c)){
                cancel=false;percent=0;error="";busy=true;
                new Thread(()->fetch(c),"Stockfish model").start();
            }
        }
        status(call);
    }
    private static void fetch(Context c){
        File part=new File(c.getNoBackupFilesDir(),"sf19.part");
        try{
            part.delete();
            if(c.getNoBackupFilesDir().getUsableSpace()<115000000L){
                error="Free at least 115 MB and retry.";return;
            }
            for(String source:SOURCES){
                if(cancel)return;
                percent=0;
                HttpsURLConnection conn=null;
                try{
                    conn=(HttpsURLConnection)new URL(source).openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);conn.setReadTimeout(30000);
                    conn.setUseCaches(false);
                    if(conn.getResponseCode()!=200)continue;
                    try(InputStream net=conn.getInputStream();InputStream layout=c.getAssets().open("public/engine/full.layout")){
                        ModelData.build(layout,net,part,p->{
                            if(cancel)throw new java.util.concurrent.CancellationException();
                            percent=p;
                        });
                    }
                    if(cancel)return;
                    if(part.renameTo(file(c))){percent=100;return;}
                }catch(Exception e){if(cancel)return;}
                finally{if(conn!=null)conn.disconnect();}
            }
            error="Download or verification failed. Check your connection and storage, then retry. Lite still works.";
        }finally{part.delete();busy=false;}
    }
}
