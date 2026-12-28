package com.girish.deepdivechess;
import java.io.*;
import java.nio.file.*;
import java.util.Arrays;
public class DocumentStore82Test {
 interface Action {void run() throws IOException;}
 static void reject(Action a)throws IOException{try{a.run();throw new AssertionError();}catch(IOException expected){}}
 public static void main(String[] args)throws Exception {
  File root=Files.createTempDirectory("documents82").toFile();
  for(String path:args){
   byte[] data=Files.readAllBytes(Path.of(path));
   File f=DocumentStore82.locate(root,DocumentStore82.begin(root));
   reject(()->DocumentStore82.check(f,0,true));
   reject(()->DocumentStore82.append(f,1,data));
   for(int i=0;i<data.length;i+=49152)DocumentStore82.append(f,i,Arrays.copyOfRange(data,i,Math.min(i+49152,data.length)));
   DocumentStore82.check(f,data.length,true);
   reject(()->DocumentStore82.check(f,data.length+1,true));
   File out=new File(root,"result.pdf");
   for(int mode:new int[]{0,1,2,3}){
    Action save=()->DocumentStore82.copyVerified(f,data.length,new DocumentStore82.Destination(){
     public OutputStream write()throws IOException{return new FileOutputStream(out);}
     public InputStream read()throws IOException{
      if(mode==0)return new FileInputStream(out);
      byte[] bad=Arrays.copyOf(data,mode==1?0:mode==2?data.length-1:data.length);
      if(mode==3)bad[33]^=1;
      return new ByteArrayInputStream(bad);
     }
    });
    if(mode==0){save.run();if(!Arrays.equals(data,Files.readAllBytes(out.toPath())))throw new AssertionError();}else reject(save);
   }
   out.delete();f.delete();System.out.println(path+" verified "+data.length);
  }
  root.delete();
 }
}
