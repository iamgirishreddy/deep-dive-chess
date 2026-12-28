package com.girish.deepdivechess;

import java.io.*;
import java.util.UUID;

/** Private, short-lived document spool. Only the token crosses activity boundaries. */
final class DocumentStore82 {
    interface Destination {
        OutputStream write() throws IOException;
        InputStream read() throws IOException;
    }

    static File locate(File parent, String token) throws IOException {
        if (token == null || !token.matches("[a-f0-9-]{36}")) throw new IOException("Invalid export");
        return new File(parent, "export-" + token);
    }

    static String begin(File parent) throws IOException {
        String token = UUID.randomUUID().toString();
        if (!locate(parent, token).createNewFile()) throw new IOException("Unable to create export");
        return token;
    }

    static void prune(File parent) {
        File[] files = parent.listFiles();
        if (files == null) return;
        for (File file : files) {
            if (file.getName().matches("export-[a-f0-9-]{36}") &&
                file.lastModified() < System.currentTimeMillis() - 86400000L) file.delete();
        }
    }

    static void append(File file, long offset, byte[] part) throws IOException {
        if (!file.isFile() || file.length()!=offset || part.length==0 || part.length>65536)
            throw new IOException("Incomplete export");
        try (OutputStream out = new FileOutputStream(file,true)) { out.write(part); }
    }

    static void check(File file, long size, boolean pdf) throws IOException {
        if (size<=0 || file.length()!=size) throw new IOException("Unexpected file size");
        if (pdf) try (RandomAccessFile in = new RandomAccessFile(file,"r")) {
            if (size<12 || !in.readLine().startsWith("%PDF-")) throw new IOException("Invalid PDF");
            in.seek(size-6);
            if (!"%%EOF".equals(in.readLine())) throw new IOException("Incomplete PDF");
        }
    }

    static void copyVerified(File file, long size, Destination dest) throws IOException {
        check(file,size,false);
        byte[] buf = new byte[32768];
        long count=0;
        try (InputStream src = new FileInputStream(file); OutputStream out = dest.write()) {
            if (out==null) throw new IOException("No output stream");
            int n;
            while ((n=src.read(buf))!=-1) { out.write(buf,0,n); count+=n; }
            out.flush();
        }
        if (count!=size) throw new IOException("Incomplete write");
        // Reopen only after the provider has closed and committed the destination.
        try (InputStream src = new BufferedInputStream(new FileInputStream(file)); InputStream in = dest.read()) {
            if (in==null) throw new IOException("Could not verify saved bytes");
            int n;
            while ((n=in.read(buf))!=-1) {
                for (int i=0;i<n;i++) if (src.read()!=(buf[i]&255)) throw new IOException("Saved data differs");
            }
            if (src.read()!=-1) throw new IOException("Truncated export");
        }
    }
}
