package com.moviehouse.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** Copies a video from app storage into the phone gallery (Movies/Moviehouse). Android 10+. */
@CapacitorPlugin(name = "Gallery")
public class GalleryPlugin extends Plugin {

    private static String mime(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".webm")) return "video/webm";
        if (n.endsWith(".mkv")) return "video/x-matroska";
        if (n.endsWith(".mov")) return "video/quicktime";
        if (n.endsWith(".ogv")) return "video/ogg";
        return "video/mp4";
    }

    @PluginMethod
    public void saveVideo(final PluginCall call) {
        String p = call.getString("path");
        final String name = call.getString("name");
        if (p == null || name == null) { call.reject("path and name are required"); return; }
        if (p.startsWith("file://")) p = p.substring(7);
        final File src = new File(p);
        if (!src.exists()) { call.reject("File not found"); return; }

        new Thread(() -> {
            ContentResolver r = getContext().getContentResolver();
            ContentValues v = new ContentValues();
            v.put(MediaStore.Video.Media.DISPLAY_NAME, name);
            v.put(MediaStore.Video.Media.MIME_TYPE, mime(name));
            v.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Moviehouse");
            v.put(MediaStore.Video.Media.IS_PENDING, 1);
            Uri uri = r.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v);
            if (uri == null) { call.reject("Could not create the gallery entry"); return; }
            try (InputStream in = new FileInputStream(src); OutputStream out = r.openOutputStream(uri)) {
                byte[] buf = new byte[1 << 16];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            } catch (Exception e) {
                r.delete(uri, null, null);
                call.reject(String.valueOf(e.getMessage()));
                return;
            }
            v.clear();
            v.put(MediaStore.Video.Media.IS_PENDING, 0);
            r.update(uri, v, null, null);
            JSObject o = new JSObject();
            o.put("location", "Movies/Moviehouse/" + name);
            call.resolve(o);
        }).start();
    }
}
