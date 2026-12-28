package com.girish.deepdivechess;

import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name="Leela")
public class Leela extends Plugin {
    private static final long SIZE=18648209;
    private static final String HASH="b1c7047582a8ad37620849bf328935cb46f2ccbbecb7f2696c30c6b913ed690d";
    private static final String URL_NET="https://data.lczero.org/files/networks/f404e156ceb2882470fd8c032b8754af0fa0b71168328912eaef14671a256e34";
    private final AtomicBoolean downloading=new AtomicBoolean();
    private volatile boolean cancelled;
    private volatile int percent;
    private volatile HttpsURLConnection connection;
    private volatile Process engine;
    private volatile String session="";
    private BufferedWriter writer;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private File net(){return new File(getContext().getNoBackupFilesDir(),"lc0-791556.pb.gz");}
    private boolean verifiedExecutable;
    private File executable(){return new File(getContext().getApplicationInfo().nativeLibraryDir,"liblc0.so");}
    private boolean supported(){long page=android.system.Os.sysconf(android.system.OsConstants._SC_PAGESIZE);
        return executable().canExecute() && (page==4096 || (page==16384 && android.os.Process.is64Bit()));}
    @PluginMethod public void status(PluginCall call){
        JSObject o=new JSObject();
        o.put("available",supported());o.put("installed",net().length()==SIZE);
        o.put("busy",downloading.get());o.put("percent",percent);call.resolve(o);
    }
    @PluginMethod public void cancel(PluginCall call){
        cancelled=true;
        HttpsURLConnection c=connection;
        if(c!=null)new Thread(c::disconnect).start();
        call.resolve();
    }
    @PluginMethod public void install(PluginCall call){
        if(!supported()||!downloading.compareAndSet(false,true)){call.reject("Leela is unavailable or already downloading.");return;}
        cancelled=false;percent=0;
        new Thread(()->{
            File temp=new File(getContext().getNoBackupFilesDir(),"leela.part");
            String error=null;
            try{
                HttpsURLConnection c=(HttpsURLConnection)new URL(URL_NET).openConnection();
                connection=c;c.setConnectTimeout(18000);c.setReadTimeout(30000);c.setInstanceFollowRedirects(false);
                c.setRequestProperty("Accept-Encoding","identity");
                if(c.getResponseCode()!=200)throw new IOException();
                MessageDigest hash=MessageDigest.getInstance("SHA-256");
                long total=0;
                try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(temp)){
                    byte[] bytes=new byte[65536];int n;
                    while((n=in.read(bytes))!=-1){
                        total+=n;if(cancelled||total>SIZE)throw new IOException();
                        hash.update(bytes,0,n);out.write(bytes,0,n);percent=(int)(total*100/SIZE);
                    }
                    out.getFD().sync();
                }
                StringBuilder hex=new StringBuilder();
                for(byte v:hash.digest())hex.append(String.format(java.util.Locale.ROOT,"%02x",v&255));
                if(cancelled||total!=SIZE||!HASH.equals(hex.toString())||!temp.renameTo(net()))throw new IOException();
            }catch(Exception e){error=cancelled?"Download cancelled.":"Download failed. Check your connection and free space, then retry. Stockfish is still available.";}
            finally{
                temp.delete();if(connection!=null)connection.disconnect();connection=null;downloading.set(false);
            }
            if(error==null)call.resolve();else call.reject(error);
        },"LeelaData").start();
    }
    private synchronized void stopEngine(){
        Process p=engine;engine=null;session="";writer=null;
        if(p!=null){p.destroy();if(android.os.Build.VERSION.SDK_INT>=26&&p.isAlive())p.destroyForcibly();}
    }
    @PluginMethod public void remove(PluginCall call){
        if(downloading.get()){call.reject("Cancel the download first.");return;}
        stopEngine();
        if(net().exists()&&!net().delete())call.reject("Unable to remove the network.");else call.resolve();
    }
    private void emit(String id,String text){
        JSObject o=new JSObject();o.put("id",id);o.put("line",text);notifyListeners("output",o);
    }
    private synchronized void start(String id) throws IOException {
        stopEngine();
        if(!supported()||net().length()!=SIZE)throw new IOException();
        if(!verifiedExecutable){
            try{
                String digest=ProgramCheck.hash(new FileInputStream(executable()));
                if(!java.util.Arrays.asList(BuildConfig.ENGINE_DIGESTS.split(",")).contains(digest))
                    throw new IOException("Engine verification failed");
                verifiedExecutable=true;
            }catch(Exception e){throw new IOException("Unable to verify engine",e);}
        }
        ProcessBuilder pb=new ProcessBuilder(executable().getPath(),"--weights="+net().getPath(),"--threads=1");
        pb.directory(getContext().getFilesDir());pb.redirectErrorStream(true);
        pb.environment().put("OPENBLAS_NUM_THREADS","1");
        Process p=pb.start();engine=p;session=id;
        writer=new BufferedWriter(new OutputStreamWriter(p.getOutputStream()));
        new Thread(()->{
            try(BufferedReader reader=new BufferedReader(new InputStreamReader(p.getInputStream()))){
                String s;
                while((s=reader.readLine())!=null && engine==p){
                    if(s.equals("uciok")||s.equals("readyok")||s.startsWith("bestmove ")||s.startsWith("info depth "))emit(id,s);
                }
            }catch(IOException ignored){}
            finally{ synchronized(Leela.this){if(engine==p){stopEngine();emit(id,"failed");}} }
        },"LeelaOutput").start();
    }
    @PluginMethod public void command(PluginCall call){
        String id=call.getString("id",""),s=call.getString("text","");
        if(!id.matches("[a-zA-Z0-9-]{1,64}")||!s.matches("uci|isready|stop|quit|ucinewgame|position fen [a-zA-Z0-9 /-]{10,140}|go (infinite|movetime [0-9]{1,7}|depth [0-9]{1,2})|setoption name MultiPV value [1-5]")){
            call.reject("Unsupported engine command.");return;
        }
        io.execute(()->{
            try{
                synchronized(Leela.this){
                    if(s.equals("uci"))start(id);
                    if(id.equals(session)){
                        if(s.equals("quit"))stopEngine();
                        else{writer.write(s);writer.newLine();writer.flush();}
                    }
                }
                call.resolve();
            }catch(Exception ex){if(id.equals(session))stopEngine();call.reject("Leela could not start. Try Stockfish Lite.");}
        });
    }
    @Override protected void handleOnDestroy(){cancelled=true;io.shutdownNow();stopEngine();}
}
