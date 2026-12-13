package com.trainingchamber.app;

import android.Manifest;
import android.app.*;
import android.bluetooth.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import org.json.JSONObject;
import java.util.UUID;

// Standard Bluetooth Heart Rate Service and Measurement characteristic.
public final class HeartMonitor extends Service {
    static final UUID SERVICE=uuid("180d"), MEASUREMENT=uuid("2a37"), CLIENT_CONFIG=uuid("2902");
    static final String CHANNEL="cardio-heart-rate";
    private BluetoothGatt connection;
    private String session="";
    private static UUID uuid(String value){return UUID.fromString("0000"+value+"-0000-1000-8000-00805f9b34fb");}
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("workout-heart-rate",MODE_PRIVATE);}
    static String snapshot(Context c,String id){
        SharedPreferences p=prefs(c);
        try{
            if(id.isEmpty()||!id.equals(p.getString("session","")))return "{}";
            long n=p.getLong("samples",0);
            JSONObject result=new JSONObject().put("status",p.getString("status","")).put("last",p.getLong("last",0));
            if(n>0)result.put("bpm",p.getInt("bpm",0)).put("avgHr",Math.round((double)p.getLong("sum",0)/n)).put("maxHr",p.getInt("max",0));
            return result.toString();
        }catch(Exception e){return "{}";}
    }
    static int bpm(byte[] data) {
        if(data==null||data.length<2)return 0;
        int flags=data[0]&255;
        if((flags&6)==4)return 0; // supported sensor contact but no skin contact
        if((flags&1)==0)return data[1]&255;
        return data.length>=3?(data[1]&255)|((data[2]&255)<<8):0;
    }
    private void status(String value){prefs(this).edit().putString("status",value).apply();}
    private synchronized void sample(BluetoothGatt gatt,BluetoothGattCharacteristic ch){
        if(gatt!=connection || !MEASUREMENT.equals(ch.getUuid()))return;
        int v=bpm(ch.getValue());
        if(v<=0)return;
        SharedPreferences p=prefs(this);
        p.edit().putString("status","Connected").putLong("last",System.currentTimeMillis()).putInt("bpm",v)
            .putLong("samples",p.getLong("samples",0)+1).putLong("sum",p.getLong("sum",0)+v)
            .putInt("max",Math.max(p.getInt("max",0),v)).apply();
    }
    private void end(BluetoothGatt gatt,String reason){
        synchronized(this){if(gatt!=connection)return;status(reason);stopSelf();}
    }
    private final BluetoothGattCallback callback=new BluetoothGattCallback(){
        public void onConnectionStateChange(BluetoothGatt gatt,int result,int state){
            if(result!=BluetoothGatt.GATT_SUCCESS||state==BluetoothProfile.STATE_DISCONNECTED){end(gatt,"Disconnected");return;}
            if(state==BluetoothProfile.STATE_CONNECTED)try{if(!gatt.discoverServices())end(gatt,"Reconnect monitor");}
            catch(SecurityException e){end(gatt,"Bluetooth permission needed");}
        }
        public void onServicesDiscovered(BluetoothGatt gatt,int result){
            try{
                BluetoothGattService service=gatt.getService(SERVICE);
                BluetoothGattCharacteristic ch=service==null?null:service.getCharacteristic(MEASUREMENT);
                BluetoothGattDescriptor cfg=ch==null?null:ch.getDescriptor(CLIENT_CONFIG);
                if(result!=BluetoothGatt.GATT_SUCCESS||cfg==null||!gatt.setCharacteristicNotification(ch,true)){end(gatt,"Heart-rate broadcast unavailable");return;}
                cfg.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                if(!gatt.writeDescriptor(cfg))end(gatt,"Reconnect monitor");
            }catch(SecurityException e){end(gatt,"Bluetooth permission needed");}
        }
        public void onDescriptorWrite(BluetoothGatt gatt,BluetoothGattDescriptor d,int result){
            if(result!=BluetoothGatt.GATT_SUCCESS)end(gatt,"Reconnect monitor");
        }
        public void onCharacteristicChanged(BluetoothGatt gatt,BluetoothGattCharacteristic ch){sample(gatt,ch);}
    };
    @Override public synchronized int onStartCommand(Intent intent,int flags,int startId){
        if(intent==null){stopSelf();return START_NOT_STICKY;}
        String id=intent.getStringExtra("session"),mac=intent.getStringExtra("address");
        if(id==null||!BluetoothAdapter.checkBluetoothAddress(mac)){stopSelf();return START_NOT_STICKY;}
        session=id;SharedPreferences p=prefs(this);
        if(!session.equals(p.getString("session","")))p.edit().clear().putString("session",session).apply();
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CHANNEL,"Workout heart rate",NotificationManager.IMPORTANCE_LOW));
        startForeground(415,new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_compass)
            .setContentTitle("Recording workout heart rate").setContentText("Finish your activity in Training Chamber to stop.").setOngoing(true)
            .setContentIntent(PendingIntent.getActivity(this,413,new Intent(this,ChamberActivity.class).setAction("com.trainingchamber.CARDIO").setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE)).build());
        try{
            if(connection!=null)connection.close();
            status("Connecting");BluetoothDevice device=getSystemService(BluetoothManager.class).getAdapter().getRemoteDevice(mac);
            connection=device.connectGatt(this,false,callback,BluetoothDevice.TRANSPORT_LE);
            if(connection==null){status("Reconnect monitor");stopSelf();}
        }catch(RuntimeException e){status("Bluetooth unavailable");stopSelf();}
        return START_NOT_STICKY;
    }
    @Override public synchronized void onDestroy(){
        BluetoothGatt old=connection;connection=null;
        if(old!=null)try{old.disconnect();old.close();}catch(SecurityException ignored){}
        if("Connected".equals(prefs(this).getString("status",""))||"Connecting".equals(prefs(this).getString("status","")))status("Disconnected");
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i){return null;}
}
