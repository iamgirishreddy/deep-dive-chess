package com.girish.deepdivechess;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.net.URL;
import java.io.*;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name="PgnMentor")
public class PgnMentor extends Plugin {
    private volatile Thread worker;
    private volatile HttpsURLConnection current;
    private volatile String active="";
    @PluginMethod public synchronized void request(PluginCall call){
        String path=call.getString("path",""),id=call.getString("id","");
        boolean catalog=path.equals("files.html");
        if(!id.matches("[a-zA-Z0-9-]{1,64}")||(!catalog&&!MentorData.allowed(path))){call.reject("Unknown PGN Mentor file.");return;}
        if(worker!=null){call.reject("Please wait for the previous request to finish.");return;}
        active=id;
        worker=new Thread(()->{
            File temp=null; JSObject result=new JSObject();
            String error=null;
            try{
                HttpsURLConnection conn=(HttpsURLConnection)new URL("https://www.pgnmentor.com/"+path).openConnection();
                current=conn;
                conn.setInstanceFollowRedirects(false);conn.setUseCaches(false);conn.setConnectTimeout(16000);conn.setReadTimeout(30000);
                conn.setRequestProperty("Accept-Encoding","identity");
                conn.setRequestProperty("User-Agent","DeepDiveChess/1.0 (Android PGN import)");
                if(Thread.currentThread().isInterrupted()||conn.getResponseCode()!=200||conn.getContentLengthLong()>(catalog?2000000:MentorData.LIMIT))throw new IOException();
                try(InputStream in=new BufferedInputStream(conn.getInputStream())){
                    if(catalog){
                        ByteArrayOutputStream out=new ByteArrayOutputStream();
                        MentorData.transfer(in,out,2000000);
                        result.put("html",out.toString("UTF-8"));
                    }else{
                        temp=File.createTempFile("incoming-pgn-",".pgn",getContext().getCacheDir());
                        MentorData.extract(in,temp,path.endsWith(".zip"));
                        result.put("path",temp.getAbsolutePath());
                    }
                }
                if(Thread.currentThread().isInterrupted())throw new InterruptedIOException();
            }catch(Exception e){
                error=catalog?"Cannot load PGN Mentor. Check your connection and retry.":"Could not download a valid game file. Retry or open PGN Mentor.";
                if(temp!=null)temp.delete();
            }finally{
                if(current!=null)current.disconnect();
                synchronized(PgnMentor.this){worker=null;current=null;active="";}
            }
            if(error==null)call.resolve(result);else call.reject(error);
        },"PGNMentor");
        worker.start();
    }
    private synchronized void stopCurrent(){
        Thread t=worker;if(t!=null)t.interrupt();
        HttpsURLConnection c=current;if(c!=null)new Thread(c::disconnect).start();
    }
    @PluginMethod public synchronized void cancel(PluginCall call){
        if(active.equals(call.getString("id","")))stopCurrent();
        call.resolve();
    }
    @Override protected void handleOnDestroy(){stopCurrent();}
}
