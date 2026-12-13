package com.trainingchamber.app;

import android.Manifest;
import android.app.*;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import android.widget.*;
import java.util.*;

final class HeartPicker {
    static final int PERMISSIONS=28;
    private final Activity activity;
    private String session;
    private boolean automatic;
    private AlertDialog dialog;
    private BluetoothLeScanner scanner;
    private ScanCallback scan;
    HeartPicker(Activity activity){this.activity=activity;}
    private void message(String text){Toast.makeText(activity,text,Toast.LENGTH_LONG).show();}
    private String[] permissions(){return Build.VERSION.SDK_INT>=31?
        new String[]{Manifest.permission.BLUETOOTH_SCAN,Manifest.permission.BLUETOOTH_CONNECT}:new String[]{Manifest.permission.ACCESS_FINE_LOCATION};}
    void pick(String id){
        if(id==null||id.length()>80||id.isEmpty())return;
        automatic=false;session=id;
        for(String p:permissions())if(activity.checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED){activity.requestPermissions(permissions(),PERMISSIONS);return;}
        discover();
    }
    void autoConnect(String id){
        if(id==null || id.isEmpty() || id.length()>80)return;
        close();automatic=true;session=id;
        for(String permission:permissions())if(activity.checkSelfPermission(permission)!=PackageManager.PERMISSION_GRANTED){
            SharedPreferences prefs=activity.getSharedPreferences("cardio-bluetooth",Context.MODE_PRIVATE);
            if(!prefs.getBoolean("asked",false)){
                prefs.edit().putBoolean("asked",true).apply();
                activity.requestPermissions(permissions(),PERMISSIONS);
            }
            return;
        }
        findPaired();
    }
    void result(){
        for(String p:permissions())if(activity.checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED){
            if(!automatic)message("Allow nearby-device access to use a heart-rate monitor.");
            return;
        }
        if(session!=null){if(automatic)findPaired();else discover();}
    }
    private void capture(BluetoothDevice device,boolean remember){
        if(remember)activity.getSharedPreferences("cardio-bluetooth",Context.MODE_PRIVATE).edit().putString("monitor",device.getAddress()).apply();
        activity.startForegroundService(new Intent(activity,HeartMonitor.class).putExtra("session",session).putExtra("address",device.getAddress()));
    }
    private void findPaired(){
        try{
            BluetoothManager manager=activity.getSystemService(BluetoothManager.class);
            BluetoothAdapter adapter=manager==null?null:manager.getAdapter();
            if(adapter==null || !adapter.isEnabled())return;
            String known=activity.getSharedPreferences("cardio-bluetooth",Context.MODE_PRIVATE).getString("monitor","");
            Set<BluetoothDevice> trusted=new HashSet<>(adapter.getBondedDevices());
            trusted.addAll(manager.getConnectedDevices(BluetoothProfile.GATT));
            final ParcelUuid heartService=new ParcelUuid(HeartMonitor.SERVICE);
            Set<BluetoothDevice> candidates=new HashSet<>();
            for(BluetoothDevice device:trusted){
                if(device.getAddress().equals(known)){capture(device,false);return;}
                ParcelUuid[] services=device.getUuids();
                if(services!=null && Arrays.asList(services).contains(heartService))candidates.add(device);
            }
            if(candidates.size()==1){capture(candidates.iterator().next(),false);return;}
            scanner=adapter.getBluetoothLeScanner();
            if(scanner==null || (trusted.isEmpty() && known.isEmpty()))return;
            final ScanCallback lookup=new ScanCallback(){
                @Override public void onScanResult(int type,ScanResult result){
                    if(scan!=this)return;
                    BluetoothDevice device=result.getDevice();
                    if(device.getAddress().equals(known)){stopScan();capture(device,false);}
                    else if(trusted.contains(device))candidates.add(device);
                }
            };
            scan=lookup;
            scanner.startScan(Collections.singletonList(new ScanFilter.Builder().setServiceUuid(heartService).build()),
                new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),lookup);
            new Handler(Looper.getMainLooper()).postDelayed(()->{
                if(scan!=lookup)return;
                stopScan();
                if(candidates.size()==1)capture(candidates.iterator().next(),false);
            },5000);
        }catch(RuntimeException e){stopScan();}
    }
    private void discover(){
        stopScan();if(dialog!=null)dialog.dismiss();
        try{
            BluetoothManager manager=activity.getSystemService(BluetoothManager.class);
            BluetoothAdapter adapter=manager==null?null:manager.getAdapter();
            scanner=adapter==null?null:adapter.getBluetoothLeScanner();
            if(scanner==null){message("Turn on Bluetooth, then select Heart-rate monitor again.");return;}
            ArrayList<BluetoothDevice> devices=new ArrayList<>();
            ArrayAdapter<String> names=new ArrayAdapter<>(activity,android.R.layout.simple_list_item_1);
            AlertDialog picker=new AlertDialog.Builder(activity).setTitle("Searching for heart-rate monitors…")
                .setAdapter(names,(d,index)->{
                    capture(devices.get(index),true);
                }).setNegativeButton("Cancel",null).create();
            dialog=picker;picker.setOnDismissListener(d->stopScan());picker.show();
            scan=new ScanCallback(){
                @Override public void onScanResult(int type,ScanResult result){
                    BluetoothDevice device=result.getDevice();
                    if(!picker.isShowing()||devices.contains(device))return;
                    devices.add(device);String name=device.getName();
                    names.add(name==null?"Heart-rate monitor "+devices.size():name);
                    picker.setTitle("Choose a heart-rate monitor");
                }
                @Override public void onScanFailed(int error){picker.setTitle("Scan failed. Check Bluetooth and try again.");}
            };
            scanner.startScan(Collections.singletonList(new ScanFilter.Builder().setServiceUuid(new ParcelUuid(HeartMonitor.SERVICE)).build()),
                new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),scan);
            new Handler(Looper.getMainLooper()).postDelayed(()->{
                if(dialog==picker && picker.isShowing()){stopScan();if(devices.isEmpty())picker.setTitle("No monitor found. Enable heart-rate broadcast on your watch or strap.");}
            },18000);
        }catch(RuntimeException e){close();message("Bluetooth scan unavailable. Check nearby-device access.");}
    }
    private void stopScan(){if(scan!=null && scanner!=null)try{scanner.stopScan(scan);}catch(RuntimeException ignored){}scan=null;}
    void close(){if(dialog!=null)dialog.dismiss();stopScan();dialog=null;session=null;}
}
