package com.sensotech.otg;
import android.app.*;
import android.content.*;
import android.hardware.usb.*;
import android.os.*;
import android.text.InputType;
import android.view.WindowManager;
import android.widget.*;
import com.hoho.android.usbserial.driver.*;
import java.util.*;

public class MainActivity extends Activity {
 private static final String PERMISSION="com.sensotech.otg.USB_PERMISSION";
 private UsbManager usb;private TextView status,output,uploadStatus;
 private EditText baud,slave,base,count,email,password;private final EditText[] map=new EditText[8];private CheckBox verified;
 private Button start,stop,upload,grant;private UsbDevice selected;private boolean pendingReconnect=false,starting=false,updating=false;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final Runnable refreshTask=new Runnable(){public void run(){refresh();handler.postDelayed(this,700);}};
 private final BroadcastReceiver receiver=new BroadcastReceiver(){public void onReceive(Context c,Intent i){if(PERMISSION.equals(i.getAction())){
  if(selected==null||!usb.hasPermission(selected)){status.setText("USB permission denied.");starting=false;return;}
  if(pendingReconnect){pendingReconnect=false;status.setText("Permission granted; service will reconnect.");}else launch(selected);
 }}};
 @Override public void onCreate(Bundle b){
  super.onCreate(b);usb=(UsbManager)getSystemService(USB_SERVICE);
  IntentFilter f=new IntentFilter(PERMISSION);if(Build.VERSION.SDK_INT>=33)registerReceiver(receiver,f,Context.RECEIVER_NOT_EXPORTED);else registerReceiver(receiver,f);
  ScrollView scroll=new ScrollView(this);LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(28,40,28,40);scroll.addView(root);setContentView(scroll);
  // Brand artwork from the existing BHOOMIPLUSE identity.
  float density=getResources().getDisplayMetrics().density;
  ImageView logo=new ImageView(this);
  logo.setImageResource(R.drawable.bhoomipluse_logo);
  logo.setContentDescription("BHOOMIPLUSE");
  logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
  logo.setPadding((int)(12*density),(int)(8*density),(int)(12*density),(int)(8*density));
  android.graphics.drawable.GradientDrawable brandBg=new android.graphics.drawable.GradientDrawable();
  brandBg.setColor(android.graphics.Color.parseColor("#102B22"));
  brandBg.setCornerRadius(12*density);
  logo.setBackground(brandBg);
  LinearLayout.LayoutParams logoParams=new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT,(int)(100*density));
  logoParams.bottomMargin=(int)(16*density);
  root.addView(logo,logoParams);
  TextView title=new TextView(this);title.setText("SENSOTECH OTG V3\nMauli Farm | Background bridge");title.setTextSize(23);root.addView(title);
  status=new TextView(this);status.setTextSize(16);root.addView(status);
  uploadStatus=new TextView(this);root.addView(uploadStatus);
  start=button(root,"1. Start USB preview");stop=button(root,"Stop background service");grant=button(root,"Grant USB / reconnect");
  verified=new CheckBox(this);verified.setText("I verified all eight register values and units against the original app, and can update Mauli Farm.");root.addView(verified);
  upload=button(root,"2. Enable live upload");
  output=new TextView(this);output.setTextIsSelectable(true);output.setTextSize(15);root.addView(output);
  TextView settings=new TextView(this);settings.setText("\nUSB settings (9600 confirmed by prior CRC test)\nProvisional register map: offset, divisor. Verify against original app.");root.addView(settings);
  baud=field(root,"Baud","9600",false);slave=field(root,"Slave ID","1",false);base=field(root,"First holding register","0",false);count=field(root,"Register count","8",false);
  String[] defaults={"0,10","1,10","2,1","3,10","4,1","5,1","6,1","7,1"};
  for(int j=0;j<8;j++)map[j]=field(root,BridgeService.LABELS[j],defaults[j],false);
  email=field(root,"Firebase device email","sensor@bhoomipluse.com",false);email.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
  password=field(root,"Firebase device password (not stored)","",true);
  start.setOnClickListener(v->connect(false));grant.setOnClickListener(v->connect(true));
  stop.setOnClickListener(v->{if(BridgeService.active)startService(new Intent(this,BridgeService.class).setAction(BridgeService.STOP));refresh();});
  verified.setOnCheckedChangeListener((v,checked)->{if(!updating){BridgeService.gate.verify(checked&&BridgeService.active&&(BridgeService.connected||BridgeService.gate.isVerified()));if(!BridgeService.gate.isVerified())BridgeService.uploadNote="Preview only; verify readings before uploading.";}});
  upload.setOnClickListener(v->{
   if(BridgeService.gate.isEnabled()){BridgeService.gate.disable();BridgeService.uploadNote="Upload disabled; preview continues";}
   else if(BridgeService.active&&BridgeService.connected&&BridgeService.canUpload&&BridgeService.gate.enable()){BridgeService.uploadNote="Upload requested; authenticating";}
   else if(!BridgeService.canUpload)BridgeService.uploadNote="Stop and enter Firebase credentials before starting.";
   else BridgeService.uploadNote="Verify the register map and units first.";
   refresh();
  });
  if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},12);
  refresh();
 }
 private EditText field(LinearLayout r,String label,String val,boolean secret){TextView t=new TextView(this);t.setText(label);r.addView(t);EditText e=new EditText(this);e.setSingleLine(true);e.setText(val);if(secret){e.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);e.setSaveEnabled(false);}r.addView(e);return e;}
 private Button button(LinearLayout r,String text){Button b=new Button(this);b.setText(text);r.addView(b);return b;}
 private void connect(boolean reconnect){
  if(starting||(!reconnect&&BridgeService.active)|| (reconnect&&!BridgeService.active))return;
  List<UsbSerialDriver> list=UsbSerialProber.getDefaultProber().findAllDrivers(usb);List<UsbDevice> matches=new ArrayList<>();
  for(UsbSerialDriver d:list){UsbDevice x=d.getDevice();if(!reconnect||(x.getVendorId()==BridgeService.vid&&x.getProductId()==BridgeService.pid))matches.add(x);}
  if(matches.size()!=1){BridgeService.status=matches.isEmpty()?"No matching USB device. Enable OTG and close vendor app.":"Connect only one matching sensor.";refresh();return;}
  selected=matches.get(0);pendingReconnect=reconnect;
  if(usb.hasPermission(selected)){if(reconnect){BridgeService.status="USB permission available; reconnecting.";}else launch(selected);return;}
  PendingIntent pi=PendingIntent.getBroadcast(this,0,new Intent(PERMISSION).setPackage(getPackageName()),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  usb.requestPermission(selected,pi);
 }
 private void launch(UsbDevice d){
  if(starting||BridgeService.active)return;
  try{
   int br=Integer.parseInt(baud.getText().toString().trim()),id=Integer.parseInt(slave.getText().toString().trim()),first=Integer.parseInt(base.getText().toString().trim()),n=Integer.parseInt(count.getText().toString().trim());
   if(br<1200||br>115200||id<1||id>247||first<0||n<1||n>32||first+n>65536)throw new IllegalArgumentException();
   int[] idx=new int[8];double[] div=new double[8];Set<Integer> seen=new HashSet<>();
   for(int j=0;j<8;j++){String[] a=map[j].getText().toString().split(",");idx[j]=Integer.parseInt(a[0].trim());div[j]=Double.parseDouble(a[1].trim());if(idx[j]<0||idx[j]>=n||!seen.add(idx[j])||Double.isNaN(div[j])||Double.isInfinite(div[j])||div[j]<=0)throw new IllegalArgumentException();}
   Intent i=new Intent(this,BridgeService.class).setAction(BridgeService.START).putExtra("device",d).putExtra("baud",br).putExtra("id",id).putExtra("first",first).putExtra("count",n).putExtra("idx",idx).putExtra("div",div).putExtra("email",email.getText().toString().trim()).putExtra("pass",password.getText().toString());
   starting=true;BridgeService.status="Starting background service...";
   if(Build.VERSION.SDK_INT>=26)startForegroundService(i);else startService(i);
   handler.postDelayed(()->{starting=false;refresh();},2500);
  }catch(Exception e){starting=false;BridgeService.status="Invalid settings or unable to start: "+BridgeService.safeMessage(e);}
  refresh();
 }
 private void refresh(){
  boolean busy=BridgeService.active||starting;
  status.setText(BridgeService.status);uploadStatus.setText((BridgeService.gate.isEnabled()?"Live upload ON":"Live upload OFF")+"\n"+BridgeService.uploadNote+"\n"+BridgeService.lastUpload);output.setText(BridgeService.output);
  start.setEnabled(!busy);stop.setEnabled(BridgeService.active&&!BridgeService.stopping);grant.setEnabled(BridgeService.active&&!BridgeService.connected&&!BridgeService.stopping);
  verified.setEnabled(BridgeService.active&&!BridgeService.stopping&&(BridgeService.gate.isFresh()||BridgeService.gate.isVerified()));
  updating=true;verified.setChecked(BridgeService.gate.isVerified());updating=false;
  upload.setEnabled(BridgeService.active&&!BridgeService.stopping&&(BridgeService.gate.isEnabled()||(BridgeService.connected&&BridgeService.gate.isFresh())));
  upload.setText(BridgeService.gate.isEnabled()?"Disable live upload":"2. Enable live upload");
  baud.setEnabled(!busy);slave.setEnabled(!busy);base.setEnabled(!busy);count.setEnabled(!busy);email.setEnabled(!busy);password.setEnabled(!busy);for(EditText e:map)e.setEnabled(!busy);
 }
 @Override protected void onResume(){super.onResume();handler.removeCallbacks(refreshTask);handler.post(refreshTask);}
 @Override protected void onPause(){handler.removeCallbacks(refreshTask);super.onPause();}
 @Override protected void onDestroy(){handler.removeCallbacksAndMessages(null);unregisterReceiver(receiver);super.onDestroy();}
}

