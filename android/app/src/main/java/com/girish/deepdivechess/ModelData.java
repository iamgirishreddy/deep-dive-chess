package com.girish.deepdivechess;

import java.io.*;
import java.security.*;
import java.util.function.IntConsumer;

final class ModelData {
    static final int SIZE=99169054;
    static final String NETWORK="1a298aa575a085434d29027978dc36867fe9c5bcea9376654b7a8eba1e52dfc2";
    static final String ENGINE="991bede2f253ebb08ff01fcc48270f4b9c8e66b12d5bd5f8d6f52eb3e3b3a740";
    private static String hex(byte[] b){
        StringBuilder s=new StringBuilder();
        for(byte v:b)s.append(Integer.toHexString(256+(v&255)).substring(1));
        return s.toString();
    }
    static void build(InputStream layout, InputStream network, File target, IntConsumer progress) throws Exception {
        MessageDigest net=MessageDigest.getInstance("SHA-256"), engine=MessageDigest.getInstance("SHA-256");
        try(DataInputStream map=new DataInputStream(new BufferedInputStream(layout));
            DigestInputStream input=new DigestInputStream(new BufferedInputStream(network,65536),net);
            DigestOutputStream out=new DigestOutputStream(new BufferedOutputStream(new FileOutputStream(target),65536),engine)){
            byte[] buf=new byte[65536];
            int done=0;
            while(true){
                for(int left=map.readInt();left>0;){
                    int n=Math.min(left,buf.length);map.readFully(buf,0,n);out.write(buf,0,n);left-=n;
                }
                int zeros=map.readInt(), bytes=map.readInt();
                for(int left=zeros+bytes;left>0;){
                    int n=input.read(buf,0,Math.min(left,buf.length));
                    if(n<0)throw new EOFException();
                    int skip=Math.min(zeros,n);
                    out.write(buf,skip,n-skip);zeros-=skip;left-=n;done+=n;
                    progress.accept(done/985112);
                }
                if(bytes==0)break;
            }
            if(input.read()!=-1 || !NETWORK.equals(hex(net.digest())))throw new IOException("Network mismatch");
        }
        if(target.length()!=SIZE || !ENGINE.equals(hex(engine.digest())))throw new IOException("Engine mismatch");
    }
}
