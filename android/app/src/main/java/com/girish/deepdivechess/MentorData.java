package com.girish.deepdivechess;
import java.io.*;
import java.util.zip.*;

final class MentorData {
    static final int LIMIT=96*1024*1024;
    static boolean allowed(String path) {
        return path!=null && path.matches("(?:(?:players|openings)/[A-Za-z0-9_-]{1,150}\\.zip|events/[A-Za-z0-9_-]{1,150}\\.pgn)");
    }
    static void transfer(InputStream in,OutputStream out,int max) throws IOException {
        byte[] b=new byte[32768];int n,total=0;
        while((n=in.read(b))!=-1){
            if(Thread.currentThread().isInterrupted())throw new InterruptedIOException();
            total+=n;if(total>max)throw new IOException("Too large");
            out.write(b,0,n);
        }
        if(total==0)throw new EOFException();
    }
    static void extract(InputStream input,File target,boolean zipped) throws IOException {
        try(OutputStream out=new BufferedOutputStream(new FileOutputStream(target))){
            if(zipped){
                try(ZipInputStream zip=new ZipInputStream(input)){
                    ZipEntry f=zip.getNextEntry();
                    if(f==null||f.isDirectory()||!f.getName().toLowerCase(java.util.Locale.ROOT).endsWith(".pgn")||f.getSize()>LIMIT)throw new IOException();
                    transfer(zip,out,LIMIT);
                    if(zip.getNextEntry()!=null)throw new IOException();
                }
            }else transfer(input,out,LIMIT);
        }
        try(InputStream in=new FileInputStream(target)){
            byte[] b=new byte[4096];int n=in.read(b);
            if(n<=0||!new String(b,0,n,java.nio.charset.StandardCharsets.UTF_8).replace("\ufeff","").trim().startsWith("[Event "))throw new IOException();
        }
    }
}
