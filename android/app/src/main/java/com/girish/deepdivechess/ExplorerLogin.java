package com.girish.deepdivechess;

import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

@CapacitorPlugin(name="ExplorerLogin")
public class ExplorerLogin extends Plugin {
    private static final String CLIENT="deep-dive-chess";
    private static final String KEY="explorer-login";
    private SharedPreferences prefs(){return getContext().getSharedPreferences(KEY,0);}
    private String redirect(){return getContext().getPackageName()+"://lichess-callback";}
    private String encode(byte[] bytes){return Base64.encodeToString(bytes,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
    private String random(){byte[] bytes=new byte[32];new SecureRandom().nextBytes(bytes);return encode(bytes);}
    private synchronized SecretKey key() throws Exception {
        KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
        if(store.containsAlias(KEY))return (SecretKey)store.getKey(KEY,null);
        KeyGenerator gen=KeyGenerator.getInstance("AES","AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
        return gen.generateKey();
    }
    private void saveToken(String token) throws Exception {
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
        prefs().edit().putString("token",encode(c.getIV())+"."+encode(c.doFinal(token.getBytes(StandardCharsets.UTF_8)))).commit();
    }
    @PluginMethod public void session(PluginCall call){
        JSObject result=new JSObject();String saved=prefs().getString("token",null);
        if(saved!=null)try{
            String[] parts=saved.split("\\.");Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(parts[0],Base64.URL_SAFE)));
            result.put("token",new String(c.doFinal(Base64.decode(parts[1],Base64.URL_SAFE)),StandardCharsets.UTF_8));
        }catch(Exception error){prefs().edit().remove("token").apply();}
        call.resolve(result);
    }
    @PluginMethod public void disconnect(PluginCall call){prefs().edit().clear().commit();call.resolve();}
    @PluginMethod public void connect(PluginCall call){
        try{
            String verifier=random(),state=random();
            prefs().edit().putString("verifier",verifier).putString("state",state).putLong("started",System.currentTimeMillis()).commit();
            String challenge=encode(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII)));
            Uri uri=Uri.parse("https://lichess.org/oauth").buildUpon().appendQueryParameter("response_type","code")
                .appendQueryParameter("client_id",CLIENT).appendQueryParameter("redirect_uri",redirect()).appendQueryParameter("scope","")
                .appendQueryParameter("state",state).appendQueryParameter("code_challenge_method","S256").appendQueryParameter("code_challenge",challenge).build();
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW,uri));call.resolve();
        }catch(Exception e){call.reject("Could not open the sign-in page.");}
    }
    @Override public void load(){callback(getActivity().getIntent());}
    @Override protected void handleOnNewIntent(Intent intent){callback(intent);}
    private synchronized void callback(Intent intent){
        Uri uri=intent==null?null:intent.getData();
        if(uri==null||!uri.isHierarchical()||!redirect().equals(uri.buildUpon().clearQuery().fragment(null).build().toString()))return;
        String state=prefs().getString("state",null);
        if(state==null||!state.equals(uri.getQueryParameter("state")))return;
        String verifier=prefs().getString("verifier",""),code=uri.getQueryParameter("code");
        long age=System.currentTimeMillis()-prefs().getLong("started",0);
        prefs().edit().remove("state").remove("verifier").remove("started").commit();
        if(code==null||age<0||age>900000){finished(false);return;}
        new Thread(()->{
            HttpURLConnection conn=null;
            try{
                conn=(HttpURLConnection)new URL("https://lichess.org/api/token").openConnection();
                conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(12000);conn.setReadTimeout(15000);
                conn.setRequestMethod("POST");conn.setDoOutput(true);conn.setRequestProperty("Content-Type","application/x-www-form-urlencoded");
                String form=new Uri.Builder().appendQueryParameter("grant_type","authorization_code").appendQueryParameter("code",code)
                    .appendQueryParameter("code_verifier",verifier).appendQueryParameter("redirect_uri",redirect()).appendQueryParameter("client_id",CLIENT).build().getEncodedQuery();
                try(OutputStream out=conn.getOutputStream()){out.write(form.getBytes(StandardCharsets.UTF_8));}
                StringBuilder body=new StringBuilder();
                try(BufferedReader in=new BufferedReader(new InputStreamReader(conn.getInputStream(),StandardCharsets.UTF_8))){
                    String line;while((line=in.readLine())!=null && body.length()<32768)body.append(line);
                }
                saveToken(new JSONObject(body.toString()).getString("access_token"));finished(true);
            }catch(Exception e){finished(false);}finally{if(conn!=null)conn.disconnect();}
        },"lichess-sign-in").start();
    }
    private void finished(boolean ok){JSObject result=new JSObject();result.put("ok",ok);notifyListeners("complete",result,true);}
}
