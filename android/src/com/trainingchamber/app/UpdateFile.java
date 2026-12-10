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

/** Read-only URI grant for the Android package installer's verified local copy. */
public final class UpdateFile extends ContentProvider {
    public boolean onCreate(){return true;}
    private File archive(Uri uri){
        String name=uri.getLastPathSegment();
        if(uri.getPathSegments().size()!=1 || name==null || !name.matches("[a-f0-9]{64}\\.apk"))
            throw new IllegalArgumentException("Invalid update file");
        return new File(new File(getContext().getCacheDir(),"updates"),name);
    }
    public String getType(Uri uri){archive(uri);return "application/vnd.android.package-archive";}
    public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException{
        if(!"r".equals(mode))throw new FileNotFoundException("Read only");
        return ParcelFileDescriptor.open(archive(uri),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    public Cursor query(Uri uri,String[] columns,String selection,String[] args,String order){
        File file=archive(uri);
        if(columns==null)columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor result=new MatrixCursor(columns);
        MatrixCursor.RowBuilder row=result.newRow();
        for(String column:columns)row.add(OpenableColumns.SIZE.equals(column)?file.length():
            OpenableColumns.DISPLAY_NAME.equals(column)?"Training Chamber update.apk":null);
        return result;
    }
    public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
    public int update(Uri uri,ContentValues values,String where,String[] args){throw new UnsupportedOperationException();}
    public int delete(Uri uri,String where,String[] args){throw new UnsupportedOperationException();}
}
