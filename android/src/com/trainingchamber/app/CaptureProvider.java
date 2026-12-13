package com.trainingchamber.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

// Only a camera app receiving the temporary URI grant can write a capture.
public final class CaptureProvider extends ContentProvider {
    @Override public boolean onCreate() { return true; }
    static File image(android.content.Context context) { return new File(context.getCacheDir(), "meal-capture.jpg"); }
    private File file(Uri uri) {
        if (!"/photo".equals(uri.getPath())) throw new IllegalArgumentException("Unknown capture");
        return image(getContext());
    }
    @Override public String getType(Uri uri) { file(uri); return "image/jpeg"; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(file(uri), ParcelFileDescriptor.parseMode(mode));
    }
    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] args, String order) {
        File image=file(uri);
        String[] cols=projection==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:projection;
        MatrixCursor cursor=new MatrixCursor(cols);MatrixCursor.RowBuilder row=cursor.newRow();
        for(String col:cols)row.add(OpenableColumns.SIZE.equals(col)?image.length():OpenableColumns.DISPLAY_NAME.equals(col)?image.getName():null);
        return cursor;
    }
    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException(); }
}
